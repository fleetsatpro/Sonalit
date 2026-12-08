'use strict';

const fs = require('fs');
const path = require('path');
const source = relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');

describe('Cloudflare worker tenant discovery is RLS-safe', () => {
  test.each([
    ['src/workers/notificationWorker.js', 'public.sonalit_resolve_org_id($1,$2)'],
    ['src/workers/resendEmailWorker.js', 'public.sonalit_resolve_org_id($1,$2)'],
    ['src/workers/alertWorker.js', 'public.sonalit_resolve_vehicle_context($1)'],
    ['src/workers/gpsWorker.js', 'public.sonalit_resolve_org_id($1,$2)'],
    ['src/workers/convoyReportWorker.js', 'public.sonalit_resolve_org_id($1,$2)'],
  ])('%s resolves the tenant using a narrow security-definer lookup', (file, expected) => {
    const text = source(file);
    expect(text).toContain(expected);
  });

  test('Resend panic context resolves the tenant first, then performs joined reads under withOrg', () => {
    const text = source('src/workers/resendEmailWorker.js');
    const owner = text.indexOf("['panic_event', panicId]");
    const scopedRead = text.indexOf('return withOrg(orgId, async () => {', owner);
    const panicRead = text.indexOf('FROM panic_events p', scopedRead);
    expect(owner).toBeGreaterThan(-1);
    expect(scopedRead).toBeGreaterThan(owner);
    expect(panicRead).toBeGreaterThan(scopedRead);
    expect(text.slice(scopedRead, panicRead)).not.toContain('globalQuery(');
  });

  test('scheduled recounts enumerate tenant IDs globally and read daily reports inside each tenant', () => {
    const text = source('src/workers/convoyReportWorker.js');
    expect(text).toContain('public.sonalit_list_active_org_ids()');
    expect(text).toContain('withOrg(orgId, () => query(');
    expect(text).toContain('FROM convoy_daily_reports cdr');
    expect(text).toContain('cdr.report_date >= CURRENT_DATE');
    expect(text).not.toMatch(/globalQuery\s*\(\s*`SELECT DISTINCT cdr\.convoy_id/s);
  });

  test.each([
    'src/utils/intelligenceAgents.js',
    'src/utils/aggressiveIntelligenceAgents.js',
    'src/utils/riskOsint.js',
    'src/utils/regionalIncidentFabric.js',
    'src/utils/intelligenceNewsMesh.js',
    'src/workers/worker.notification.js',
    'src/workers/worker.intelligence.js',
  ])('%s enumerates tenants through the RLS-safe registry', file => {
    const text = source(file);
    expect(text).toContain('public.sonalit_list_active_org_ids()');
    expect(text).not.toMatch(/globalQuery\s*\(\s*`?SELECT DISTINCT org_id FROM users/i);
  });

  test('Spatial Eye uses the bounded security-definer convoy page instead of a raw global convoy query', () => {
    const helper = source('src/services/spatial/spatialEyeTenantPage.js');
    const worker = source('src/workers/worker.intelligence.js');
    expect(helper).toContain('public.sonalit_list_active_convoys($1, $2, $3)');
    expect(helper).not.toMatch(/FROM convoys/i);
    expect(worker).toContain('getSpatialEyeTenantPage');
    expect(worker).not.toMatch(/globalQuery\s*\(\s*baseSql/s);
  });

  test('the tracked Cloudflare RLS migration defines and grants the runtime tenant resolver', () => {
    const migration = fs.readFileSync(
      path.join(__dirname, '../migrations/20261207_001_cloudflare_rls_service_lookups.sql'),
      'utf8'
    );
    expect(migration).toContain('CREATE OR REPLACE FUNCTION public.sonalit_resolve_org_id');
    expect(migration).toContain('SECURITY DEFINER');
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_id');
    for (const resource of ['vehicle', 'convoy', 'alert', 'email_notification', 'panic_event']) {
      expect(migration).toContain(`WHEN '${resource}'`);
    }
  });

  test('Cloudflare runtime does not start a duplicate in-process intelligence mesh timer', () => {
    const text = source('src/utils/aggressiveIntelligenceAgents.js');
    expect(text).toContain("process.env.SONALIT_RUNTIME_PROVIDER");
    expect(text).toContain("process.env.RUNTIME_PROVIDER");
    expect(text).toContain("=== 'cloudflare-workers'");
    expect(text).toContain('Cloudflare Queues own scheduled collection');
    expect(text).toContain("setInterval(() => runAggressiveMesh");
  });
});
