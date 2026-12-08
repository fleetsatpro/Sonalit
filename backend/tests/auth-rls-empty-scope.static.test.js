'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const authSource = fs.readFileSync(path.join(ROOT, 'src/middleware/auth.js'), 'utf8');
const migration = fs.readFileSync(
  path.join(ROOT, 'migrations/20261208_002_auth_lookup_and_empty_scope_rls_safety.sql'),
  'utf8',
);
const source = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
const fieldAuth = source('src/middleware/fieldAuth.js');
const fieldRoutes = source('src/routes/field.js');
const trackingRoutes = source('src/routes/trackingDriver.js');
const clientAuth = source('src/middleware/clientAuth.js');
const portalAuth = source('src/middleware/portalAuth.js');
const portalRoutes = source('src/routes/portalAuth.js');
const pdfCapability = source('src/middleware/publicationPdfCapability.js');
const cfoRoutes = source('src/routes/guardianConvoy.js');
const resendWebhook = source('src/routes/resendWebhook.js');
const guardianRoutes = source('src/routes/guardian.js');
const guardianCfoRoutes = source('src/routes/guardianConvoy.js');

describe('Cloudflare pre-authentication lookup and empty tenant context safety', () => {
  test('auth resolves a signed user UUID through the narrow database lookup', () => {
    expect(authSource).toContain(
      'SELECT id, email, name, role, status, org_id FROM public.sonalit_lookup_user_for_auth($1)',
    );
    expect(authSource).toContain('if (!UUID_RE.test(userId))');
  });

  test('the identity lookup is SECURITY DEFINER with a fixed search path', () => {
    expect(migration).toContain('CREATE OR REPLACE FUNCTION public.sonalit_lookup_user_for_auth(p_user_id uuid)');
    expect(migration).toContain('SECURITY DEFINER');
    expect(migration).toContain('SET search_path = pg_catalog, public');
    expect(migration).toContain('ALTER FUNCTION public.sonalit_lookup_user_for_auth(uuid) OWNER TO sonalit');
    expect(migration).toContain('REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) FROM PUBLIC');
    expect(migration).toContain('REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) FROM sonalit_app');
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) TO sonalit_cf_runtime');
  });

  test('pre-tenant lookups are narrow SECURITY DEFINER functions', () => {
    for (const fn of [
      'sonalit_lookup_field_device_by_token',
      'sonalit_lookup_field_device_by_pairing_code',
      'sonalit_lookup_tracking_qr',
      'sonalit_lookup_tracking_session',
      'sonalit_lookup_portal_token',
      'sonalit_lookup_cargo_client_for_magic_link',
      'sonalit_consume_client_magic_link',
      'sonalit_lookup_cfo_for_convoy',
      'sonalit_lookup_email_notification_by_provider_id',
    ]) {
      expect(migration).toContain(`CREATE OR REPLACE FUNCTION public.${fn}`);
      expect(migration).toContain(`GRANT EXECUTE ON FUNCTION public.${fn}`);
    }
  });

  test('Field tablet and driver bootstrap lookups use least-privilege functions', () => {
    expect(fieldAuth).toContain('sonalit_lookup_field_device_by_token($1)');
    expect(fieldRoutes).toContain('sonalit_lookup_field_device_by_pairing_code($1)');
    expect(trackingRoutes).toContain('sonalit_lookup_tracking_qr($1)');
    expect(trackingRoutes).toContain('sonalit_lookup_tracking_session($1)');
  });

  test('client and cargo-owner sessions never query RLS tables globally', () => {
    expect(clientAuth).toContain('withOrg(claims.org_id');
    expect(clientAuth).not.toContain('globalQuery(');
    expect(portalAuth).toContain('sonalit_lookup_portal_token($1)');
    expect(portalAuth).toContain('withOrg(row.org_id');
    expect(portalRoutes).toContain('sonalit_lookup_cargo_client_for_magic_link($1)');
    expect(portalRoutes).toContain('sonalit_consume_client_magic_link($1)');
    expect(portalRoutes).toContain('withOrg(link.org_id');
  });

  test('Guardian enrollment paths use tenant-scoped writes and do not run DDL at Cloudflare startup', () => {
    expect(guardianRoutes).toContain('if (isCloudflareRuntime)');
    expect(guardianRoutes).toContain('Guardian runtime DDL bootstrap skipped');
    expect(guardianRoutes).toContain('sonalit_lookup_enrollment_code($1, $2)');
    expect(guardianRoutes).toContain('sonalit_claim_enrollment_code($1)');
    expect(guardianRoutes).toContain('sonalit_lookup_field_officer_badge($1, NULL)');
    expect(guardianRoutes).toContain('async function scopedQuery(orgId, text, params)');
    expect(guardianRoutes).toContain('DELETE FROM guardian_command_nonces');
    expect(guardianRoutes).not.toContain("globalQuery('SELECT cleanup_command_nonces()')");
  });

  test('CFO invalid-login path uses the known-valid shared dummy bcrypt hash', () => {
    expect(guardianCfoRoutes).toContain(
      "const dummyHash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';",
    );
  });

  test('PDF capability and CFO convoy endpoints validate identity and tenant scope', () => {
    expect(pdfCapability).toContain('UUID_RE.test(userId)');
    expect(pdfCapability).toContain('withOrg(orgId');
    expect(cfoRoutes).toContain('sonalit_lookup_cfo_for_convoy($1, $2)');
    expect(cfoRoutes).toContain('withOrg(orgId');
    expect(cfoRoutes).toContain('withOrg(convoy.org_id');
    expect(cfoRoutes).toContain('normalizeOrgId(payload.id)');
    expect(resendWebhook).toContain('sonalit_lookup_email_notification_by_provider_id($1)');
  });

  test('legacy direct tenant UUID casts are rewritten with NULLIF', () => {
    expect(migration).toContain('NULLIF(current_setting(');
    expect(migration).toContain('ALTER POLICY');
    expect(migration).toContain('pg_get_expr(p.polqual, p.polrelid)');
    expect(migration).toContain('pg_get_expr(p.polwithcheck, p.polrelid)');
    expect(migration).not.toMatch(/DROP POLICY|BYPASSRLS|ALTER ROLE/i);
  });
});
