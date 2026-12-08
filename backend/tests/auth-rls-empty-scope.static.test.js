'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const authSource = fs.readFileSync(path.join(ROOT, 'src/middleware/auth.js'), 'utf8');
const migration = fs.readFileSync(
  path.join(ROOT, 'migrations/20261208_002_auth_lookup_and_empty_scope_rls_safety.sql'),
  'utf8',
);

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

  test('legacy direct tenant UUID casts are rewritten with NULLIF', () => {
    expect(migration).toContain('NULLIF(current_setting(');
    expect(migration).toContain('ALTER POLICY');
    expect(migration).toContain('pg_get_expr(p.polqual, p.polrelid)');
    expect(migration).toContain('pg_get_expr(p.polwithcheck, p.polrelid)');
    expect(migration).not.toMatch(/DROP POLICY|BYPASSRLS|ALTER ROLE/i);
  });
});
