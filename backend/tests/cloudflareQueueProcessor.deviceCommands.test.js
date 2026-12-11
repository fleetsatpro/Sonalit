const mockQuery = jest.fn();
const mockGlobalQuery = jest.fn();
const mockWithOrg = jest.fn();
const mockProcessSignalLostRule = jest.fn();
const mockSignCommand = jest.fn();
const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

jest.mock('../src/config/database', () => ({
  query: (...args) => mockQuery(...args),
  globalQuery: (...args) => mockGlobalQuery(...args),
}));
jest.mock('../src/utils/orgScopedDb', () => ({
  withOrg: (...args) => mockWithOrg(...args),
}));
jest.mock('../src/workers/guardianSignalLoss', () => ({
  processSignalLostRule: (...args) => mockProcessSignalLostRule(...args),
}));
jest.mock('../src/utils/commandSigning', () => ({
  signCommand: (...args) => mockSignCommand(...args),
}));
jest.mock('../src/utils/logger', () => mockLogger);

const { processQueueJob } = require('../src/workers/cloudflareQueueProcessor');

describe('Cloudflare Guardian device queue command contract', () => {
  const orgId = '11111111-1111-4111-8111-111111111111';
  const deviceId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  beforeEach(() => {
    jest.clearAllMocks();
    mockWithOrg.mockImplementation(async (_org, callback) => callback());
    mockSignCommand.mockReturnValue('signed-command-proof');
  });

  test('device:ping inserts a current-schema request_location command and signs it', async () => {
    const issuedAt = new Date('2026-12-11T00:00:00.000Z');
    const expiresAt = new Date('2026-12-11T01:00:00.000Z');
    mockQuery
      .mockResolvedValueOnce({ rows: [{ id: 'cmd-1', issued_at: issuedAt, expires_at: expiresAt }] })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 });

    await processQueueJob('sonalit-device', {
      name: 'device:ping',
      data: { org_id: orgId, device_id: deviceId },
    });

    expect(mockWithOrg).toHaveBeenCalledWith(orgId, expect.any(Function));
    const [insertSql, insertParams] = mockQuery.mock.calls[0];
    expect(insertSql).toMatch(/command_type/);
    expect(insertSql).toMatch(/'request_location', 'request_location'/);
    expect(insertSql).toMatch(/payload, ttl_hours, issued_at, expires_at/i);
    expect(insertParams).toEqual([orgId, deviceId, JSON.stringify({ reason: 'device_ping' })]);
    expect(mockSignCommand).toHaveBeenCalledWith('cmd-1', 'request_location', { reason: 'device_ping' }, issuedAt, expiresAt);
    expect(mockQuery.mock.calls[1][0]).toMatch(/SET signature = \$1/);
    expect(mockQuery.mock.calls[1][1]).toEqual(['signed-command-proof', 'cmd-1', orgId]);
  });

  test('device:ping rejects missing tenant or device identity before database access', async () => {
    await expect(processQueueJob('sonalit-device', {
      name: 'device:ping',
      data: { device_id: deviceId },
    })).rejects.toThrow('device:ping missing tenant or device identity');

    expect(mockQuery).not.toHaveBeenCalled();
    expect(mockWithOrg).not.toHaveBeenCalled();
  });

  test('heartbeat_check uses the latest Guardian activity and configured signal-loss action', async () => {
    const device = {
      id: deviceId,
      org_id: orgId,
      name: 'Test Guardian',
      telemetry_at: null,
      last_checkin_at: new Date('2026-12-10T23:00:00.000Z'),
      last_seen: null,
      created_at: new Date('2026-12-01T00:00:00.000Z'),
    };
    const rule = { id: 'rule-1', action: 'notify' };
    mockGlobalQuery.mockResolvedValue({ rows: [{ org_id: orgId }] });
    mockQuery
      .mockResolvedValueOnce({ rows: [device] })
      .mockResolvedValueOnce({ rows: [rule] });
    mockProcessSignalLostRule.mockResolvedValue({ kind: 'alert', created: true });

    await processQueueJob('sonalit-device', {
      name: 'device:heartbeat_check',
      data: {},
    });

    expect(mockGlobalQuery).toHaveBeenCalledWith(expect.stringContaining('sonalit_list_active_org_ids'));
    expect(mockWithOrg).toHaveBeenCalledWith(orgId, expect.any(Function));
    expect(mockQuery.mock.calls[0][0]).toMatch(/GREATEST\([\s\S]*telemetry_at[\s\S]*last_checkin_at[\s\S]*last_seen[\s\S]*created_at/i);
    expect(mockQuery.mock.calls[1][0]).toMatch(/SELECT id, action[\s\S]*trigger = 'signal_lost'/i);
    expect(mockProcessSignalLostRule).toHaveBeenCalledWith({
      query: mockQuery,
      orgId,
      device,
      rule,
      logger: mockLogger,
    });
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO device_commands/i.test(sql))).toBe(false);
  });

  test('heartbeat_check does not invent a device command when no signal-loss rule is configured', async () => {
    mockGlobalQuery.mockResolvedValue({ rows: [{ org_id: orgId }] });
    mockQuery
      .mockResolvedValueOnce({ rows: [{ id: deviceId, org_id: orgId }] })
      .mockResolvedValueOnce({ rows: [] });

    await processQueueJob('sonalit-device', {
      name: 'device:heartbeat_check',
      data: {},
    });

    expect(mockProcessSignalLostRule).not.toHaveBeenCalled();
    expect(mockQuery.mock.calls.some(([sql]) => /INSERT INTO device_commands/i.test(sql))).toBe(false);
  });
});
