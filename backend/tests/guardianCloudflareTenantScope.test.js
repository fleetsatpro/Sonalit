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
});
