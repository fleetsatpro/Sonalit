const { processSignalLostRule } = require('../src/workers/guardianSignalLoss');

const orgId = '00000000-0000-0000-0000-000000000001';
const device = {
  id: '039c3138-8080-4a3c-bee3-7c8acfd62f0c',
  name: 'FO-01',
  last_seen: '2026-10-19T12:27:49.245Z',
};
const rule = { id: '7b6c9cb5-a112-4b6f-8d5d-91f155f4d12f', action: 'notify_admins' };

function makeQuery({ existingAlert = false, recentCommand = false } = {}) {
  const calls = [];
  const query = jest.fn(async (sql, params) => {
    calls.push({ sql, params });
    if (/SELECT id[\s\S]*FROM alerts/i.test(sql)) {
      return { rows: existingAlert ? [{ id: 'alert-existing' }] : [] };
    }
    if (/SELECT id[\s\S]*FROM device_commands/i.test(sql)) {
      return { rows: recentCommand ? [{ id: 'command-existing' }] : [] };
    }
    if (/INSERT INTO alerts/i.test(sql)) return { rows: [{ id: 'alert-new' }] };
    if (/INSERT INTO device_commands/i.test(sql)) return { rows: [{ id: 'command-new', issued_at: '2026-12-08T00:00:00.000Z', expires_at: '2026-12-08T01:00:00.000Z' }] };
    if (/UPDATE device_commands SET signature/i.test(sql)) return { rowCount: 1, rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  return { query, calls };
}

describe('Guardian signal-loss action safety', () => {
  test('notify creates an operator alert and never inserts a physical command', async () => {
    const { query, calls } = makeQuery();

    const notifyAdmins = jest.fn(async () => ({ queued: true }));
    const publishAlert = jest.fn(async () => true);
    const result = await processSignalLostRule({ query, orgId, device, rule, notifyAdmins, publishAlert, logger: { info: jest.fn(), warn: jest.fn() } });

    expect(result).toMatchObject({ kind: 'alert', alertId: 'alert-new', created: true, notificationQueued: true });
    expect(calls.some(call => /INSERT INTO alerts/i.test(call.sql))).toBe(true);
    expect(calls.some(call => /INSERT INTO device_commands/i.test(call.sql))).toBe(false);
    expect(notifyAdmins).toHaveBeenCalledWith(expect.objectContaining({ alertId: 'alert-new', orgId, severity: 'medium' }));
    expect(publishAlert).toHaveBeenCalledWith(expect.objectContaining({ alertId: 'alert-new', orgId, deviceId: device.id }));
  });

  test('deduplicates an unresolved operator alert', async () => {
    const { query, calls } = makeQuery({ existingAlert: true });

    const notifyAdmins = jest.fn(async () => ({ queued: true }));
    const publishAlert = jest.fn(async () => true);
    const result = await processSignalLostRule({ query, orgId, device, rule, notifyAdmins, publishAlert, logger: { info: jest.fn(), warn: jest.fn() } });

    expect(result).toMatchObject({ kind: 'deduped', alertId: 'alert-existing', notificationQueued: true });
    expect(calls).toHaveLength(1);
    expect(notifyAdmins).toHaveBeenCalledWith(expect.objectContaining({ alertId: 'alert-existing', orgId }));
    expect(publishAlert).not.toHaveBeenCalled();
  });

  test('issues a siren only when the configured action explicitly requests it', async () => {
    const { query, calls } = makeQuery();

    const result = await processSignalLostRule({
      query, orgId, device, rule: { ...rule, action: 'trigger_siren' },
      logger: { info: jest.fn(), warn: jest.fn() },
    });

    expect(result).toMatchObject({ kind: 'siren', commandId: 'command-new', created: true, signed: true });
    expect(calls.some(call => /UPDATE device_commands SET signature/i.test(call.sql))).toBe(true);
    expect(calls.some(call => /INSERT INTO device_commands/i.test(call.sql))).toBe(true);
    expect(calls.some(call => /INSERT INTO alerts/i.test(call.sql))).toBe(false);
  });

  test('does not issue a second siren inside the cooldown period', async () => {
    const { query, calls } = makeQuery({ recentCommand: true });

    const result = await processSignalLostRule({
      query, orgId, device, rule: { ...rule, action: 'siren' },
      logger: { info: jest.fn(), warn: jest.fn() },
    });

    expect(result).toMatchObject({ kind: 'deduped', commandId: 'command-existing' });
    expect(calls).toHaveLength(1);
  });

  test('unknown action fails closed without creating a command', async () => {
    const { query, calls } = makeQuery();

    const result = await processSignalLostRule({
      query, orgId, device, rule: { ...rule, action: 'remote_wipe' },
      logger: { info: jest.fn(), warn: jest.fn() },
    });

    expect(result).toMatchObject({ kind: 'skipped', reason: 'unsupported_action' });
    expect(calls).toHaveLength(0);
  });
});
