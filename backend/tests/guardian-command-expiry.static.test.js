'use strict';

const fs = require('node:fs');
const path = require('node:path');

const guardianSource = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'routes', 'guardian.js'),
  'utf8',
);

describe('Guardian command expiry queue job', () => {
  const start = guardianSource.indexOf('async function runCommandExpiryJob() {');
  const end = guardianSource.indexOf('// ─── Dead Man\'s Switch Monitor', start);
  const job = guardianSource.slice(start, end);

  test('resolves active tenant scope before both expiry and nonce-cleanup passes', () => {
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const tenantLookup = job.indexOf('const orgs = await globalQuery(');
    const expiryLoop = job.indexOf('for (const { org_id: orgId } of orgs.rows)');
    const nonceLoop = job.lastIndexOf('for (const { org_id: orgId } of orgs.rows)');

    expect(tenantLookup).toBeGreaterThanOrEqual(0);
    expect(expiryLoop).toBeGreaterThan(tenantLookup);
    expect(nonceLoop).toBeGreaterThan(expiryLoop);
    expect(job).toContain('if (!Array.isArray(orgs.rows))');
  });

  test('propagates tenant maintenance failures so Cloudflare Queues can retry idempotently', () => {
    expect(job).toContain('logger.error(`Command expiry job error org=${orgId}: ${err.message}`)');
    expect(job).toContain('logger.error(`Nonce cleanup job error org=${orgId}: ${err.message}`)');
    expect(job.match(/throw err;/g)).toHaveLength(2);
    expect(job).toContain("SET status = 'expired'");
    expect(job).toContain('DELETE FROM guardian_command_nonces');
  });

  test('returns auditable counts after all tenant scopes complete', () => {
    expect(job).toContain('return { tenantsProcessed: orgs.rows.length, commandsExpired: expired, noncesPurged };');
  });
});
