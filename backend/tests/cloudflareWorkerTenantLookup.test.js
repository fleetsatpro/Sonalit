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

  test('Cloudflare agents stage uses its supplied tenant ID and runs the aggressive mesh durably', () => {
    const agents = source('src/utils/intelligenceAgents.js');
    const mesh = source('src/utils/aggressiveIntelligenceAgents.js');
    expect(agents).toContain('Array.isArray(options.orgIds)');
    expect(agents).toContain('requestedOrgIds.map(org_id=>({org_id}))');
    expect(agents).toContain("require('./aggressiveIntelligenceAgents')");
    expect(agents).toContain('result.aggressive_mesh=await sweepOrg(org_id)');
    expect(mesh).toContain("SONALIT_QUEUE_PROVIDER || '').trim().toLowerCase() === 'cloudflare'");
    expect(mesh).toContain('if (!CLOUDFlare_QUEUE_RUNTIME');
    expect(mesh).toContain('setInterval(() => runAggressiveMesh');
  });

  test('the restored applied auth/empty-scope migration defines all live bootstrap helpers and RLS guards', () => {
    const migration = fs.readFileSync(
      path.join(__dirname, '../migrations/20261208_002_auth_lookup_and_empty_scope_rls_safety.sql'),
      'utf8'
    );
    for (const fn of [
      'sonalit_consume_client_magic_link',
      'sonalit_lookup_cargo_client_for_magic_link',
      'sonalit_lookup_cfo_for_convoy',
      'sonalit_lookup_email_notification_by_provider_id',
      'sonalit_lookup_enrollment_code',
      'sonalit_lookup_field_device_by_pairing_code',
      'sonalit_lookup_field_device_by_token',
      'sonalit_lookup_portal_token',
      'sonalit_lookup_tracking_qr',
      'sonalit_lookup_tracking_session',
      'sonalit_lookup_user_for_auth',
    ]) {
      expect(migration).toContain('FUNCTION public.' + fn);
    }
    expect(migration).toContain('tenant_isolation_hardening');
    expect(migration).toContain('runtime_diagnostics_tenant_scope');
    expect(migration).toContain("NULLIF(current_setting(''app.current_org_id'', true), '''')");
    expect(migration).toContain("rolname = 'sonalit_cf_runtime'");
  });
});
