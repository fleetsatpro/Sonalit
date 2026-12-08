'use strict';

const fs = require('fs');
const path = require('path');
const read = relative => fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');

describe('authentication bootstrap lookups respect tenant RLS', () => {
  test('operator login and refresh use narrowly scoped security-definer lookups', () => {
    const controller = read('src/controllers/authController.js');
    const auth = read('src/routes/auth.js');
    expect(controller).toContain('public.sonalit_lookup_user_for_login($1)');
    expect(controller).toContain('public.sonalit_insert_refresh_token(');
    expect(controller).not.toMatch(/globalQuery\s*\(\s*['"`]SELECT[^'`]*FROM users/i);
    expect(auth).toContain('public.sonalit_lookup_refresh_token($1)');
    expect(auth).not.toMatch(/globalQuery\s*\(\s*`SELECT rt\.\*/i);
  });

  test('portal magic-link bootstrap consumes single-use tokens and scopes linked-data reads', () => {
    const routes = read('src/routes/portalAuth.js');
    const middleware = read('src/middleware/portalAuth.js');
    expect(routes).toContain('sonalit_lookup_cargo_client_for_magic_link($1)');
    expect(routes).toContain('sonalit_consume_client_magic_link($1)');
    expect(routes).toContain('withOrg(org_id');
    expect(routes).toContain('withOrg(link.org_id');
    expect(routes).not.toMatch(/globalQuery\s*\(\s*`SELECT ccl\.convoy_id/s);
    expect(middleware).toContain('sonalit_lookup_portal_token($1)');
  });

  test('client and publication PDF sessions read their rows inside the signed tenant', () => {
    const client = read('src/middleware/clientAuth.js');
    const pdf = read('src/middleware/publicationPdfCapability.js');
    expect(client).toContain('runWithOrgContext(claims.org_id, () => query(');
    expect(client).not.toContain('globalQuery(');
    expect(pdf).toContain('runWithOrgContext(orgId, () => query(');
    expect(pdf).not.toContain('globalQuery(');
  });

  test('Resend webhook and tracking QR/session bootstrap use approved resolvers', () => {
    const resend = read('src/routes/resendWebhook.js');
    const tracking = read('src/routes/trackingDriver.js');
    expect(resend).toContain('sonalit_lookup_email_notification_by_provider_id($1)');
    expect(tracking).toContain('sonalit_lookup_tracking_qr($1)');
    expect(tracking).toContain('sonalit_lookup_tracking_session($1)');
  });

  test('Guardian and Field devices bootstrap through their approved lookup functions', () => {
    const guardian = read('src/routes/guardianCfo.js');
    const fieldAuth = read('src/middleware/fieldAuth.js');
    const fieldRoutes = read('src/routes/field.js');
    expect(guardian).toContain('sonalit_lookup_guardian_device_token($1)');
    expect(guardian).toContain('runWithOrgContext(identity.org_id, () => query(');
    expect(fieldAuth).toContain('sonalit_lookup_field_device_by_token($1)');
    expect(fieldRoutes).toContain('sonalit_lookup_field_device_by_pairing_code($1)');
  });

  test('Guardian Convoy authenticates through the CFO/convoy resolver and reads payload under RLS', () => {
    const source = read('src/routes/guardianConvoy.js');
    expect(source).toContain('sonalit_lookup_cfo_for_convoy($1,$2)');
    expect(source).toContain('withOrg(orgId');
    expect(source).toContain('withOrg(convoy.org_id');
    expect(source).not.toMatch(/globalQuery\s*\(\s*`SELECT u\.id, u\.name, u\.email/s);
  });
});
