'use strict';

const fs = require('fs');
const path = require('path');

const guardian = fs.readFileSync(
  path.join(__dirname, '../src/routes/guardian.js'),
  'utf8',
);

describe('Guardian Cloudflare tenant/RLS boundary', () => {
  test('Cloudflare uses migrations and queues rather than runtime DDL or in-process timers', () => {
    const guard = guardian.indexOf("if (process.env.CLOUDFLARE_WORKERS === 'true')");
    const fallback = guardian.indexOf('ensureTables().then', guard);
    expect(guard).toBeGreaterThan(-1);
    expect(fallback).toBeGreaterThan(guard);
    expect(guardian.slice(guard, fallback)).toContain('schema bootstrap and in-process timers skipped');
  });

  test('device authentication uses the SECURITY DEFINER device-token resolver then enters tenant context', () => {
    const start = guardian.indexOf('async function deviceAuth');
    const end = guardian.indexOf('\n}\n', start);
    const block = guardian.slice(start, end);
    expect(block).toContain('sonalit_guardian_device_by_token($1)');
    expect(block).toContain('return runWithOrgContext(device.org_id, next)');
    expect(block).not.toMatch(/FROM guardian_devices/i);
  });

  test('device link, recovery and enrollment use scoped tenant queries after identity resolution', () => {
    const linkStart = guardian.indexOf('async function linkOfficerDevice');
    const recoverStart = guardian.indexOf("router.post('/recover'");
    const enrollStart = guardian.indexOf("router.post('/enroll'");
    const legacyStart = guardian.indexOf('// ── legacy format', enrollStart);
    const link = guardian.slice(linkStart, guardian.indexOf('\n}\n', linkStart));
    const recover = guardian.slice(recoverStart, enrollStart);
    const v4 = guardian.slice(enrollStart, legacyStart);
    const legacy = guardian.slice(legacyStart, guardian.indexOf('\n/**\n * POST /api/v1/guardian/heartbeat', legacyStart));

    expect(guardian).toContain('async function scopedQuery(orgId, sql, params)');
    expect(link).toContain('scopedQuery(orgId');
    expect(link).not.toContain('globalQuery(');

    expect(recover).toContain('sonalit_lookup_field_officer_badge($1, NULL)');
    expect(recover).toContain('scopedQuery(');
    expect(recover).toContain('FROM guardian_devices');
    expect(recover).not.toMatch(/globalQuery\s*\(\s*`SELECT[^;`]*FROM guardian_devices/i);

    expect(v4).toContain('sonalit_lookup_enrollment_code($1, $2)');
    expect(v4).toContain('sonalit_lookup_field_officer_badge($1, NULL)');
    expect(v4).toContain('scopedQuery(orgId');
    expect(v4).not.toMatch(/globalQuery\s*\(\s*`SELECT[^;`]*FROM (?:field_officers|guardian_devices|enrollment_codes)/i);

    expect(legacy).toContain('sonalit_lookup_enrollment_code($1, NULL)');
    expect(legacy).toContain('scopedQuery(orgId');
    expect(legacy).not.toMatch(/globalQuery\s*\(\s*`UPDATE enrollment_codes/i);
  });

  test('queue-dispatched Guardian maintenance jobs remain exported', () => {
    expect(guardian).toContain('module.exports.runCommandExpiryJob = runCommandExpiryJob');
    expect(guardian).toContain('module.exports.runDmsMonitorJob = runDmsMonitorJob');
    expect(guardian).toContain('module.exports.runPanicEscalationJob = runPanicEscalationJob');
  });

  test('Guardian location ingestion commits the canonical GPS ledger and marker before realtime publish', () => {
    const start = guardian.indexOf('async function processLocationBatch(device, points)');
    const end = guardian.indexOf("\nrouter.post('/location/batch'", start);
    const batch = guardian.slice(start, end);
    expect(start).toBeGreaterThan(-1);
    expect(batch).toContain('const persisted = await withOrg(device.org_id, async (client) =>');
    expect(batch).toContain('INSERT INTO device_locations');
    expect(batch).toContain('UPDATE guardian_devices');
    expect(batch).toContain('await withOrg(device.org_id, async (client) =>');
    expect(batch).not.toMatch(/\bawait query\s*\(/);
    expect(batch.indexOf('const persisted = await withOrg')).toBeLessThan(batch.indexOf('publish(\u0060org#'));
    expect(batch).toContain("publish('device:location'");
  });

  test('Guardian heartbeat version gate, health writes and command claim share one tenant transaction', () => {
    const start = guardian.indexOf("router.post('/heartbeat'");
    const end = guardian.indexOf("router.post('/commands/poll'", start);
    const heartbeat = guardian.slice(start, end);
    expect(heartbeat).toContain('withOrg(req.device.org_id, async (client) =>');
    expect(heartbeat).toContain('const minCode = await getMinApkVersionCode()');
    expect(heartbeat).toContain('INSERT INTO device_health');
    expect(heartbeat).toContain('UPDATE guardian_devices');
    expect(heartbeat).toContain('FOR UPDATE SKIP LOCKED');
    expect(heartbeat).toContain('INSERT INTO device_command_events');
    expect(heartbeat).toContain('last_checkin_at = NOW()');
    expect(heartbeat).toContain('telemetry_at = NOW()');
    expect(heartbeat).toContain('GUARDIAN_SIGNAL_LOST');
    expect(heartbeat).toContain('UPDATE alerts');
    expect(heartbeat).not.toMatch(/\bawait query\s*\(/);
    expect(heartbeat.indexOf('upgradeRequired: true')).toBeLessThan(heartbeat.indexOf('INSERT INTO device_health'));
  });

  test('Guardian point location preserves the legacy unscoped realtime fallback after commit', () => {
    const start = guardian.indexOf("router.post('/location'");
    const end = guardian.indexOf('// Auto-burst on panic:', start);
    const location = guardian.slice(start, end);
    expect(location).toContain('withOrg(req.device.org_id, async (client) =>');
    expect(location).toContain("publish('device:location'");
    expect(location.indexOf('const result = await withOrg')).toBeLessThan(location.indexOf('publish('));
  });

  test('Guardian command polling records delivered events in the same transaction as its atomic claim', () => {
    const start = guardian.indexOf("router.post('/commands/poll'");
    const end = guardian.indexOf('function serializeCommandPayload', start);
    const poll = guardian.slice(start, end);
    expect(poll).toContain('withOrg(req.device.org_id, async (client) =>');
    expect(poll).toContain('FOR UPDATE SKIP LOCKED');
    expect(poll).toContain('INSERT INTO device_command_events');
    expect(poll).not.toMatch(/\bawait query\s*\(/);
  });


});
