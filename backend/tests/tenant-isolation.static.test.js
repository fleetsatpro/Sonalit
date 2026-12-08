const fs = require('fs');
const path = require('path');

const ROOTS = [
  path.join(__dirname, '../src/routes'),
  path.join(__dirname, '../src/controllers'),
  path.join(__dirname, '../src/workers'),
];
const SERVICE_ROOT = path.join(__dirname, '../../services');

function filesUnder(root, extensions = ['.js']) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const p = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(p, extensions));
    else if (extensions.includes(path.extname(entry.name))) out.push(p);
  }
  return out;
}

describe('tenant isolation regression guards', () => {
  test('query() fails closed without tenant context and globalQuery() cannot run inside one', async () => {
    const { query, globalQuery } = require('../src/config/database');
    const { runWithOrgContext } = require('../src/utils/tenantContext');
    await expect(query('SELECT 1')).rejects.toThrow('tenant_scope_required');
    await expect(
      runWithOrgContext('11111111-1111-4111-8111-111111111111', () => globalQuery('SELECT 1'))
    ).rejects.toThrow('global_query_forbidden_inside_tenant_context');
  });


  test('no request path has a fail-open req.db fallback', () => {
    const violations = [];
    for (const root of ROOTS) {
      for (const file of filesUnder(root)) {
        const source = fs.readFileSync(file, 'utf8');
        if (/req\.db\s*\|\|\s*query|query\s*\|\|\s*req\.db/.test(source)) {
          violations.push(path.relative(path.join(__dirname, '..'), file));
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('no HTTP route/controller directly uses the pool query API', () => {
    const violations = [];
    for (const root of ROOTS.slice(0, 2)) {
      for (const file of filesUnder(root)) {
        const source = fs.readFileSync(file, 'utf8');
        for (const line of source.split(/\r?\n/)) {
          if (!/\bpool\.query\s*\(/.test(line)) continue;
          if (!/pool\.query\s*\(\s*['\`][^'\`]*REFRESH MATERIALIZED VIEW/i.test(line)) {
            violations.push(path.relative(path.join(__dirname, '..'), file));
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('tenant-bearing realtime publishes do not fall back to global channels', () => {
    const risky = [
      path.join(__dirname, '../src/workers/gpsWorker.js'),
      path.join(__dirname, '../src/workers/alertWorker.js'),
      path.join(__dirname, '../src/routes/guardian.js'),
    ];
    const violations = [];
    for (const file of risky) {
      const source = fs.readFileSync(file, 'utf8');
      const forbiddenSubjects = ['vehicle:update', 'alert:new', 'device:panic', 'geofence:violation'];
      const callerSuppliedSubject = forbiddenSubjects.some(subject => [
        `publish('${subject}'`,
        `publish("${subject}"`,
      ].some(pattern => source.includes(pattern)));
      if (callerSuppliedSubject) {
        violations.push(path.basename(file));
      }
    }
    expect(violations).toEqual([]);
  });


  test('tenant UUID validation accepts PostgreSQL UUIDs without RFC version bits', () => {
    const { normalizeOrgId } = require('../src/utils/tenantContext');
    expect(normalizeOrgId('00000000-0000-0000-0000-000000000001')).toBe('00000000-0000-0000-0000-000000000001');
    expect(normalizeOrgId('aaaaaaaa-0000-4000-a000-000000000001')).toBe('aaaaaaaa-0000-4000-a000-000000000001');
    expect(normalizeOrgId('not-a-uuid')).toBeNull();
    expect(normalizeOrgId('aaaaaaaa-0000-0000-0000-00000000000')).toBeNull();
  });

  test('background intelligence establishes tenant context before tenant queries', () => {
    const collection = fs.readFileSync(path.join(__dirname, '../src/utils/collectionFabric.js'), 'utf8');
    const regional = fs.readFileSync(path.join(__dirname, '../src/utils/regionalIncidentFabric.js'), 'utf8');
    expect(collection).toContain('runWithOrgContext(org_id');
    expect(regional).toContain('globalQuery(`SELECT org_id FROM public.sonalit_list_active_org_ids()');
    expect(regional).toContain('runWithOrgContext(orgId');
  });

  test('tenant DB helper is fail-closed and RLS-aware', () => {
    const scoped = fs.readFileSync(path.join(__dirname, '../src/utils/orgScopedDb.js'), 'utf8');
    const database = fs.readFileSync(path.join(__dirname, '../src/config/database.js'), 'utf8');
    expect(scoped).toMatch(/SET LOCAL ROLE sonalit_app/);
    expect(scoped).toMatch(/tenant_scope_required/);
    expect(database).toMatch(/getOrgId/);
    expect(database).toMatch(/tenantQuery/);
    expect(database).toMatch(/SET LOCAL ROLE sonalit_app/);
    expect(database).toMatch(/app\.current_org_id/);
  });

  test('v4 HTTP routes never trust x-org-id or x-user-id headers as tenant identity', () => {
    const violations = [];
    for (const service of fs.existsSync(SERVICE_ROOT) ? fs.readdirSync(SERVICE_ROOT, { withFileTypes: true }) : []) {
      if (!service.isDirectory()) continue;
      const routesRoot = path.join(SERVICE_ROOT, service.name, 'src', 'routes');
      for (const file of filesUnder(routesRoot).map(f => f.replace(/\\/g, '/'))) {
        const source = fs.readFileSync(file, 'utf8');
        if (/headers\[['"]x-org-id['"]\]|headers\[['"]x-user-id['"]\]/i.test(source)) {
          violations.push(path.relative(path.join(__dirname, '../..'), file));
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('tenant hardening migration is structurally fail-closed', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../migrations/20261002_120_tenant_isolation_hardening.sql'), 'utf8');
    expect(sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(sql).toContain('AS RESTRICTIVE');
    expect(sql).toContain('WITH CHECK');
    expect(sql).not.toMatch(/FULL OUTER JOIN\s+[^\n]+\bON\s+false/i);
    expect(sql).not.toMatch(/AS \$\s*\n/);

  });

  test('v4 service HTTP surfaces cannot trust caller-supplied tenant headers', () => {
    const serviceRoots = [
      path.join(__dirname, '../../services'),
    ];
    const violations = [];
    for (const serviceRoot of serviceRoots) {
      if (!fs.existsSync(serviceRoot)) continue;
      for (const service of fs.readdirSync(serviceRoot, { withFileTypes: true })) {
        if (!service.isDirectory()) continue;
        const routesRoot = path.join(serviceRoot, service.name, 'src');
        for (const scopeRoot of ['routes', 'middleware']) {
          for (const file of filesUnder(path.join(routesRoot, scopeRoot), ['.js', '.ts'])) {
            const source = fs.readFileSync(file, 'utf8');
            if (/req\s*\.\s*headers\[['"]x-org-id['"]\]|request\s*\.\s*headers\[['"]x-org-id['"]\]|x-org-id header required/i.test(source)) {
              violations.push(path.relative(path.join(__dirname, '../..'), file));
            }
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('v4 service DB contexts use the canonical tenant GUC', () => {
    const serviceRoots = [
      path.join(__dirname, '../../services'),
    ];
    const violations = [];
    for (const serviceRoot of serviceRoots) {
      if (!fs.existsSync(serviceRoot)) continue;
      for (const service of fs.readdirSync(serviceRoot, { withFileTypes: true })) {
        if (!service.isDirectory()) continue;
        const file = path.join(serviceRoot, service.name, 'src/db.ts');
        if (!fs.existsSync(file)) continue;
        const source = fs.readFileSync(file, 'utf8');
        if (/withOrgContext/.test(source) && !/app\.current_org_id/.test(source)) {
          violations.push(path.relative(path.join(__dirname, '../..'), file));
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('telemetry ingestion authenticates the device and never derives tenant from request body', () => {
    const file = path.join(__dirname, '../../services/telemetry-ingest-svc/src/routes/ingest.ts');
    const source = fs.readFileSync(file, 'utf8');
    expect(source).toMatch(/preHandler:\s*deviceAuth/);
    expect(source).toMatch(/authenticatedDevice\.org_id/);
    expect(source).toMatch(/DEVICE_SCOPE_MISMATCH/);
    expect(source).toMatch(/withOrgContext\(org_id/);
  });


  test('rule notification NATS subject is tenant-qualified', () => {
    const source = fs.readFileSync(path.join(__dirname, '../../services/alerts-svc/src/consumers/gps.ts'), 'utf8');
    expect(source).toContain('notifications.${orgId}.${action.channel}');
    expect(source).not.toContain('notifications.${action.channel}');
  });
  test('Guardian Convoy report realtime channel is tenant-qualified', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/routes/guardianConvoy.js'), 'utf8');
    expect(source).not.toContain('publish(`convoy:${report.convoy_id}:report`');
    expect(source).toContain('org:${req.cfo.org_id}:convoy:${report.convoy_id}:report');
  });
  test('realtime tokens require tenant scope and bind Centrifugo identity to the authenticated user', () => {
    const realtime = fs.readFileSync(path.join(__dirname, '../src/routes/realtime.js'), 'utf8');
    expect(realtime).toContain("if (!req.user?.id || !req.user?.org_id)");
    expect(realtime).toContain("{ sub: String(req.user.id) }");
    expect(realtime).toContain("{ sub: String(req.user.id), channel }");
    expect(realtime).not.toContain("req.user.org_id ?? req.user.id");
  });


  test('v4 service routes do not call raw pool.query directly', () => {
    const violations = [];
    const servicesRoot = path.join(__dirname, '../../services');
    if (!fs.existsSync(servicesRoot)) return;
    for (const service of fs.readdirSync(servicesRoot, { withFileTypes: true })) {
      if (!service.isDirectory()) continue;
      for (const scope of ['routes', 'middleware']) {
        for (const file of filesUnder(path.join(servicesRoot, service.name, 'src', scope), ['.js', '.ts'])) {
          const source = fs.readFileSync(file, 'utf8');
          const isHealthRoute = /(^|\/)health\.[jt]s$/.test(file);
          if (!isHealthRoute && /\bpool\.query\s*\(/.test(source)) {
            violations.push(path.relative(path.join(__dirname, '../..'), file));
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('offline mutation creation cannot override active tenant identity', () => {
    const source = fs.readFileSync(path.join(__dirname, '../../apps/web/src/lib/offline/index.ts'), 'utf8');
    expect(source).toContain('offline_identity_mismatch');
    expect(source).toContain('input.ownerUserId !== identity.userId');
    expect(source).toContain('input.ownerOrgId !== identity.orgId');
  });



  test('publication PDF service establishes tenant context for tenant DB work', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/services/intelligencePublicationPdf.js'), 'utf8');
    expect(source).toContain("const { runWithOrgContext } = require('../utils/tenantContext');");
    expect(source).toContain('renderAndStorePublicationPdfUnsafe');
    expect(source).toContain('return runWithOrgContext(orgId, () => renderAndStorePublicationPdfUnsafe(orgId, publicationId));');
    expect(source).toContain('getPublicationPdfAccessUrlUnsafe');
    expect(source).toContain('return runWithOrgContext(orgId, () => getPublicationPdfAccessUrlUnsafe(orgId, publicationId, options));');
  });

  test('publication PDF batch discovery establishes tenant context before its first DB query', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/services/intelligencePublicationPdf.js'), 'utf8');
    expect(source).toContain('async function generateMissingPublicationPdfsUnsafe');
    expect(source).toContain('return runWithOrgContext(orgId, () => generateMissingPublicationPdfsUnsafe(orgId, limit));');
  });

  test('Intelligence worker discovery establishes tenant context before tenant work', () => {
    const news = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceNewsMesh.js'), 'utf8');
    const agents = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceAgents.js'), 'utf8');

    for (const source of [news, agents]) {
      expect(source).toContain('globalQuery');
      expect(source).toContain('runWithOrgContext');
      expect(source).not.toMatch(/const \{rows:orgs\}=await query\(/);
    }
  });

  test('nested Intelligence routers do not re-authenticate inside a tenant scope', () => {
    const risk = fs.readFileSync(path.join(__dirname, '../src/routes/risk.js'), 'utf8');
    const intelligence = fs.readFileSync(path.join(__dirname, '../src/routes/intelligence.js'), 'utf8');
    const intelligenceAlerts = fs.readFileSync(path.join(__dirname, '../src/routes/intelligenceAlerts.js'), 'utf8');

    expect(risk).toContain("router.use(authenticate);");
    expect(risk).not.toContain("router.use(attachOrgDb);");
    expect(risk).toContain("const intelligenceAdminAccess = (req, res, next) => {");
    expect(risk).toContain("!['admin', 'super_admin'].includes(String(req.user?.role || ''))");
    expect(risk).toContain("router.use('/intelligence', intelligenceAdminAccess, intelligenceRouter);");
    expect(risk).toContain("router.use('/intelligence/alerts', intelligenceAdminAccess, intelligenceAlertsRouter);");
    expect(intelligence).not.toContain("router.use(authenticate);");
    expect(intelligence).not.toContain("router.use(attachOrgDb);");
    expect(intelligenceAlerts).not.toContain("router.use(authenticate, attachOrgDb);");
  });

  test('GEV global camera fitting ignores orbital geometry and uses a safe camera range', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '../../apps/web/src/components/geofences/CorridorWorldScene.tsx'),
      'utf8'
    );
    expect(source).toContain('function globalCameraEntities(worldEntities: SpatialWorldEntity[])');
    expect(source).toContain("if (type === 'satellite') return false;");
    expect(source).toContain('altitude <= 50_000');
    expect(source).toContain('points.length < 2');
    expect(source).toContain('Math.max(3_500_000, sphere.radius * 3.2)');
  });

  test('Guardian bootstrap retrofits legacy enrollment and convoy tenant columns', () => {
    const migration = fs.readFileSync(
      path.join(__dirname, '../migrations/20261002_122_guardian_bootstrap_tenant_schema.sql'),
      'utf8'
    );
    const guardian = fs.readFileSync(path.join(__dirname, '../src/routes/guardian.js'), 'utf8');

    for (const table of ['enrollment_codes', 'convoy_codes']) {
      expect(migration).toContain(`ALTER TABLE IF EXISTS public.${table}`);
      expect(migration).toContain('ADD COLUMN IF NOT EXISTS org_id UUID');
      expect(guardian).toContain(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS org_id UUID`);
    }
  });
  test('authentication re-entry becomes tenant-scoped instead of invoking globalQuery inside a tenant', () => {
    const auth = fs.readFileSync(path.join(__dirname, '../src/middleware/auth.js'), 'utf8');
    expect(auth).toContain("const { globalQuery, query } = require('../config/database');");
    expect(auth).toContain("const { getOrgId } = require('../utils/tenantContext');");
    expect(auth).toContain('const tenantOrgId = getOrgId();');
    expect(auth).toContain("WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL");
  });

  test('notifications are mounted before root compatibility routers and do not self-mount asynchronously', () => {
    const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
    const rules = fs.readFileSync(path.join(__dirname, '../src/routes/rules.js'), 'utf8');
    const notificationsAt = app.indexOf('app.use("/api/v1/notifications"');
    const claimsAt = app.indexOf('app.use("/api/v1", require("./routes/claims"))');
    expect(notificationsAt).toBeGreaterThan(-1);
    expect(claimsAt).toBeGreaterThan(-1);
    expect(notificationsAt).toBeLessThan(claimsAt);
    expect(rules).not.toContain('__sonalitNotificationsMounted');
    expect(rules).not.toContain('process.nextTick');
  });

  test('intelligence overview is a real tenant-scoped route contract', () => {
    const intelligence = fs.readFileSync(path.join(__dirname, '../src/routes/intelligenceOperations.js'), 'utf8');
    expect(intelligence).toContain("router.get('/overview'");
    expect(intelligence).toContain('FROM intel_events e');
    expect(intelligence).toContain('e.org_id=$1');
    expect(intelligence).toContain('const s=scope(req);');
  });


  test('Guardian tenant lookup preserves device tenant scope when no officer is linked', () => {
    const migration = fs.readFileSync(
      path.join(__dirname, '../migrations/20261207_010_guardian_unlinked_device_tenant_lookup.sql'),
      'utf8'
    );
    expect(migration).toContain('FROM public.guardian_devices d');
    expect(migration).toContain('d.id = p_device_id AND d.deleted_at IS NULL');
    expect(migration).toContain('f.device_id = p_device_id');
    expect(migration).toContain('f.org_id = v_org_id');
    expect(migration).toContain('RETURN QUERY SELECT v_id, v_org_id;');
    expect(migration).toContain('REVOKE ALL ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) FROM PUBLIC;');
    expect(migration).toContain('GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_cf_runtime,sonalit_app;');
  });

  test('legacy Guardian enrollment keeps the one-time tenant code mandatory and the shared token optional', () => {
    const guardian = fs.readFileSync(path.join(__dirname, '../src/routes/guardian.js'), 'utf8');
    expect(guardian).toContain("const expectedToken = String(process.env.GUARDIAN_ORG_TOKEN || '').trim();");
    expect(guardian).toContain('if (expectedToken && org_token !== expectedToken)');
    expect(guardian).toContain('enrollment_code is required for tenant-scoped enrollment');
    const start = guardian.indexOf('const codeClaim = await globalQuery(');
    const end = guardian.indexOf('const orgId = codeClaim.rows[0].org_id;', start);
    const codeClaim = guardian.slice(start, end);
    expect(codeClaim).toContain('AND used_at IS NULL');
    expect(codeClaim).toContain('AND expires_at > NOW()');
    expect(codeClaim).toContain('AND org_id IS NOT NULL');
  });

  test('Worker forwards the optional Guardian shared-token binding without a hard-coded default', () => {
    const worker = fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.mjs'), 'utf8');
    expect(worker).toContain('GUARDIAN_ORG_TOKEN: env.GUARDIAN_ORG_TOKEN || ""');
    expect(worker).not.toContain('GUARDIAN_ORG_TOKEN: "fleet-guardian-2024"');
  });

  test('scheduled dispatch is explicitly released after Guardian and publication preflight', () => {
    const config = fs.readFileSync(path.join(__dirname, '../../wrangler.toml'), 'utf8');
    expect(config).toContain('SONALIT_CRON_STANDBY = "false"');
    const standby = fs.readFileSync(path.join(__dirname, '../../cloudflare/standby.mjs'), 'utf8');
    expect(standby).toContain('env.SONALIT_CRON_STANDBY ?? "true"');
  });

  test('Guardian console issues tenant-scoped one-time codes and QR payload matches Android deep-link contract', () => {
    const page = fs.readFileSync(path.join(__dirname, '../../frontend/src/pages/GuardianPage.jsx'), 'utf8');
    const api = fs.readFileSync(path.join(__dirname, '../../frontend/src/services/api.js'), 'utf8');
    const android = fs.readFileSync(path.join(__dirname, '../../guardian-agent-apk/src/com/fleetops/guardian/EnrollmentActivity.java'), 'utf8');
    const manifest = fs.readFileSync(path.join(__dirname, '../../guardian-agent-apk/AndroidManifest.xml'), 'utf8');
    expect(api).toContain("api.post('/guardian/enrollment-codes', d)");
    expect(page).toContain('guardianAPI.enrollmentCodeCreate({ expires_in_minutes: 60 })');
    expect(page).toContain('navigator.clipboard.writeText(enrollment.code)');
    expect(page).toContain("const enrollmentUrl = 'sonalit://guardian/enroll'");
    expect(page).toContain('COPY ONE-TIME CODE');
    expect(android).toContain('getQueryParameter("enrollment_code")');
    expect(android).toContain('applyEnrollmentDeepLink(getIntent())');
    expect(manifest).toContain('android:scheme="fleetops" android:host="enroll"');
  });

  test('Guardian officer recovery stays within the device tenant and only uses unique badge/name fallback', () => {
    const migration = fs.readFileSync(path.join(__dirname, '../migrations/20261207_011_guardian_officer_badge_fallback.sql'), 'utf8');
    expect(migration).toContain('f.device_id = p_device_id');
    expect(migration).toContain('f.org_id = v_device_org');
    expect(migration).toContain('lower(btrim(f.badge_number)) = lower(btrim(p_badge))');
    expect(migration).toContain('lower(btrim(f.name)) = lower(btrim(p_badge))');
    expect(migration).toContain('IF v_count <> 1 THEN RETURN; END IF;');
    expect(migration).toContain('RETURN QUERY SELECT v_id, v_device_org;');
  });


  test('v4 Guardian enrollment atomically consumes a same-tenant one-time code and binds it to one Android ID', () => {
    const route = fs.readFileSync(path.join(__dirname, '../src/routes/guardian.js'), 'utf8');
    const migration = fs.readFileSync(path.join(__dirname, '../migrations/20261207_012_guardian_enrollment_code_device_binding.sql'), 'utf8');
    expect(route).toContain('used_device_id = $2');
    expect(route).toContain('WHERE badge_number = $1 AND org_id = $2');
    expect(route).toContain('SET used_at = COALESCE(used_at, NOW()), used_device_id = $2');
    expect(route).toContain('A valid, unused organisation enrollment code is required for a new device');
    expect(route).toContain('A valid one-time code is required to move Guardian enrollment to different hardware.');
    expect(route).toContain("process.env.GUARDIAN_REQUIRE_ENROLLMENT_CODE || ''");
    expect(route).toContain('requireEnrollmentCode && !enrollmentCredential');
    expect(route).toContain('requireEnrollmentCode || enrollmentCredential');
    const wrangler = fs.readFileSync(path.join(__dirname, '../../wrangler.toml'), 'utf8');
    expect(wrangler).toContain('GUARDIAN_REQUIRE_ENROLLMENT_CODE = "false"');
    expect(route).toContain('const linkedDevice = await globalQuery(');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS used_device_id text');
  });

  test('the shipped Kotlin Guardian app sends badge and one-time code, with the console QR opening its installed scheme', () => {
    const api = fs.readFileSync(path.join(__dirname, '../../apps/guardian-android/app/src/main/kotlin/io/sonalit/guardian/data/remote/GuardianApi.kt'), 'utf8');
    const vm = fs.readFileSync(path.join(__dirname, '../../apps/guardian-android/app/src/main/kotlin/io/sonalit/guardian/ui/enrollment/EnrollmentViewModel.kt'), 'utf8');
    const screen = fs.readFileSync(path.join(__dirname, '../../apps/guardian-android/app/src/main/kotlin/io/sonalit/guardian/ui/enrollment/EnrollmentScreen.kt'), 'utf8');
    const manifest = fs.readFileSync(path.join(__dirname, '../../apps/guardian-android/app/src/main/AndroidManifest.xml'), 'utf8');
    const page = fs.readFileSync(path.join(__dirname, '../../frontend/src/pages/GuardianPage.jsx'), 'utf8');
    expect(api).toContain('val enrollment_code: String? = null');
    expect(vm).toContain('enrollment_code = enrollmentCode');
    expect(screen).toContain('One-time Enrollment Code');
    expect(page).toContain("const enrollmentUrl = 'sonalit://guardian/enroll'");
    expect(manifest).toContain('android:scheme="sonalit" android:host="guardian"');
  });


  test('Client Pulse history reconciliation marks only runs whose correlated emails were sent or delivered', () => {
    const migration = fs.readFileSync(
      path.join(__dirname, '../migrations/20261207_013_reconcile_client_pulse_delivery_state.sql'),
      'utf8'
    );
    expect(migration).toContain("en.notification_type = 'cds_client_pulse'");
    expect(migration).toContain("en.correlation_id = 'cds-client-pulse:' || r.id::text");
    expect(migration).toMatch(/BOOL_AND\(en\.status IN \('sent', 'delivered'\)\)/i);
    expect(migration).toContain("WHERE r.status = 'queued'");
    expect(migration).toContain("SET status = 'sent'");
    expect(migration).not.toContain('UPDATE public.email_notifications');
  });


  test('automatic intelligence publication recovery excludes historical periods older than 48 hours', () => {
    const agents = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceAgents.js'), 'utf8');
    expect(agents).toContain("period_end >= NOW()-($5::int*INTERVAL '1 hour')");
    expect(agents).toContain('const maxPeriodAgeHours=Math.max(24,Math.min(720,Number(options.maxPeriodAgeHours||process.env.INTEL_PUBLICATION_RECOVERY_MAX_AGE_HOURS)||48));');
  });


  test('Cloudflare Worker runs backend schedules through native Cron and Queues, not node-cron', () => {
    const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
    const worker = fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.mjs'), 'utf8');
    const processor = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareQueueProcessor.js'), 'utf8');
    const jobs = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareScheduledJobs.js'), 'utf8');
    expect(app).toContain("process.env.NODE_ENV !== 'test' && !isCloudflareRuntime");
    expect(app).not.toMatch(/if \(!process\.env\.GENERATE_OPENAPI && process\.env\.NODE_ENV !== 'test'\)\s*\ntry\s*\{\s*const cron = require\(["']node-cron/);
    for (const name of [
      'system:partition-roll', 'system:partition-archive', 'system:risk-zone-refresh',
      'system:risk-osint', 'system:gdpr-purge', 'system:sync-retention',
      'system:sjm-daily-reports', 'system:cds-intelligence-scan'
    ]) {
      expect(worker).toContain(name);
      expect(processor).toContain(name);
    }
    expect(processor).toContain("job.name === 'convoy:eod-finalization'");
    for (const fn of [
      'runPartitionRoll', 'runPartitionArchive', 'runCfoEodFinalization',
      'runRiskZoneStatsRefresh', 'runRiskOsintSweep', 'runGdprPurge',
      'runSyncRetention', 'runSjmDailyReports', 'runCdsIntelligenceScan'
    ]) expect(jobs).toContain(fn);
    expect(worker).toContain('SJM_REPORT_SCHEDULER_ORG_IDS: env.SJM_REPORT_SCHEDULER_ORG_IDS || ""');
  });


  test('Cloudflare at-least-once scheduled jobs claim panic escalations before emitting side effects', () => {
    const guardian = fs.readFileSync(path.join(__dirname, '../src/routes/guardian.js'), 'utf8');
    const jobs = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareScheduledJobs.js'), 'utf8');
    expect(guardian).toContain('AND escalation_level = $4');
    expect(guardian).toContain('AND resolved_at IS NULL');
    expect(guardian).toContain('AND acknowledged_at IS NULL');
    expect(guardian).toContain('if (!claim.rows.length) continue;');
    const sjm = jobs.slice(jobs.indexOf('async function runSjmDailyReports'), jobs.indexOf('async function runCdsIntelligenceScan'));
    expect(sjm).toContain("if (!String(process.env.SJM_REPORT_SCHEDULER_ORG_IDS || '').trim())");
    expect(sjm.indexOf('SJM_REPORT_SCHEDULER_ORG_IDS')).toBeLessThan(sjm.indexOf("require('../services/sjmDailyReportScheduler')"));
  });

  test('private intelligence PDF uploads set the signed content-type header through Fetch Headers', () => {
    const pdf = fs.readFileSync(path.join(__dirname, '../src/services/intelligencePublicationPdf.js'), 'utf8');
    expect(pdf).toContain("const headers=new Headers(capability.required_headers||{});");
    expect(pdf).toContain("headers.set('content-type','application/pdf');");
    expect(pdf).toContain("method:'PUT',headers,body:pdf");
  });


  test('Cloudflare convoy EOD jobs use a transaction-scoped tenant report lock before PDF side effects', () => {
    const worker = fs.readFileSync(path.join(__dirname, '../src/workers/convoyReportWorker.js'), 'utf8');
    const start = worker.indexOf('async function handleGenerateReport');
    const end = worker.indexOf('async function handleGenerateArchive', start);
    const generation = worker.slice(start, end);
    expect(generation).toContain('pg_try_advisory_xact_lock(hashtextextended($1, 0))');
    expect(generation).toContain('convoy-report:${orgId}:${convoy_id}:${report_date}');
    expect(generation).toContain("reason: 'generation_in_progress'");
    expect(generation.indexOf('pg_try_advisory_xact_lock')).toBeLessThan(generation.indexOf('fetchReportData(convoy_id, report_date)'));
  });


  test('Cloudflare system maintenance uses narrow owner helpers without granting runtime DDL or BYPASSRLS', () => {
    const migration = fs.readFileSync(path.join(__dirname, '../migrations/20261207_014_cloudflare_system_maintenance_helpers.sql'), 'utf8');
    const jobs = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareScheduledJobs.js'), 'utf8');
    for (const name of [
      'sonalit_cf_run_partition_roll',
      'sonalit_cf_run_partition_archive',
      'sonalit_cf_refresh_risk_zone_stats',
    ]) {
      expect(migration).toContain(`FUNCTION public.${name}()`);
      expect(migration).toContain(`ALTER FUNCTION public.${name}() OWNER TO sonalit`);
      expect(migration).toContain(`GRANT EXECUTE ON FUNCTION public.${name}() TO sonalit_cf_runtime`);
      expect(migration).toContain(`REVOKE ALL ON FUNCTION public.${name}() FROM PUBLIC`);
      expect(jobs).toContain(`public.${name}()`);
    }
    expect(migration).toContain("ARRAY['gps_logs', 'audit_logs', 'outbox']");
    expect(migration).toContain('SECURITY DEFINER');
    expect(jobs).not.toContain('ensure_future_partitions(');
    expect(jobs).not.toContain('drop_old_partitions(');
    expect(jobs).not.toContain('REFRESH MATERIALIZED VIEW');
  });

  test('Cloudflare GDPR, CFO and sync retention use explicit tenant contexts under FORCE RLS', () => {
    const jobs = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareScheduledJobs.js'), 'utf8');
    const cfo = jobs.slice(jobs.indexOf('async function runCfoEodFinalization'), jobs.indexOf('async function runRiskZoneStatsRefresh'));
    const gdpr = jobs.slice(jobs.indexOf('async function runGdprPurge'), jobs.indexOf('async function runSyncRetention'));
    const retention = jobs.slice(jobs.indexOf('async function runSyncRetention'), jobs.indexOf('async function runSjmDailyReports'));
    expect(cfo).toContain('SELECT org_id FROM public.sonalit_list_active_org_ids()');
    expect(cfo).toContain('withOrg(orgId');
    expect(cfo).toContain('cdr.org_id = $1');
    expect(gdpr).toContain('withOrg(orgId');
    expect(gdpr).toContain('WHERE org_id = $1');
    expect(gdpr).toContain('public.sonalit_revoke_user_refresh_tokens($1)');
    expect(retention).toContain('withOrg(orgId');
    expect(retention).toContain('target.org_id = $1');
    expect(retention).not.toContain("require('../sync/retention')");
  });


  test('CDS intelligence scheduled queue deliveries acquire a per-tenant transaction advisory lock', () => {
    const jobs = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareScheduledJobs.js'), 'utf8');
    const start = jobs.indexOf('async function runCdsIntelligenceScan');
    const end = jobs.indexOf('module.exports', start);
    const scan = jobs.slice(start, end);
    expect(scan).toContain('pg_try_advisory_xact_lock(hashtextextended($1, 0))');
    expect(scan).toContain('cds-intelligence-scan:${orgId}');
    expect(scan.indexOf('pg_try_advisory_xact_lock')).toBeLessThan(scan.indexOf('runIntelligenceScan('));
  });


  test('Cloudflare imports of the Intelligence queue processor do not start request-owned leader loops or timers', () => {
    const worker = fs.readFileSync(path.join(__dirname, '../src/workers/worker.intelligence.js'), 'utf8');
    expect(worker).toContain("if (require.main === module && !isCloudflareRuntime)");
    expect(worker).toContain("process.env.CLOUDFLARE_WORKERS === 'true'");
    expect(worker).toContain("module.exports = { cycle, evaluateSpatialEye, runPublicationRecovery, runPublicationBoundary }");
    expect(worker).toContain('startFabricHydration } = require');
    // Standalone Node workers retain the leader bootstrap; Worker requests use
    // exported one-shot handlers called by Cloudflare Cron/Queue events.
  });


  test('Cloudflare Node HTTP adapter has a listening Express server and initialized Queue adapters', () => {
    const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
    const worker = fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.mjs'), 'utf8');
    const start = app.indexOf('// ─── Start server');
    const startBlock = app.slice(start);
    expect(startBlock).toContain("if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test')");
    expect(startBlock).toContain('createQueues();');
    expect(startBlock).toContain('server.listen(PORT');
    expect(startBlock).not.toContain("&& !isCloudflareRuntime");
    expect(worker).toContain('handleAsNodeRequest(API_PORT, request)');
    expect(worker).toContain('appModule.server.listening');
    expect(worker).toContain('appModule.server.once("listening", resolve)');
  });


  test('Cloudflare intelligence collection rotates bounded external source batches per Worker invocation', () => {
    const regional = fs.readFileSync(path.join(__dirname, '../src/utils/regionalIncidentFabric.js'), 'utf8');
    const collection = fs.readFileSync(path.join(__dirname, '../src/utils/collectionFabric.js'), 'utf8');
    const mesh = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceNewsMesh.js'), 'utf8');
    const wrangler = fs.readFileSync(path.join(__dirname, '../../wrangler.toml'), 'utf8');

    expect(regional).toContain("rotateSources(EA_CODES,isCloudflareRuntime?1:EA_CODES.length,'x')");
    expect(regional).toContain("rotateSources(RSS_FEEDS,isCloudflareRuntime?1:RSS_FEEDS.length,'rss')");
    expect(regional).toContain("rotateSources(channels,isCloudflareRuntime?1:40,'telegram')");
    expect(regional).toContain("isCloudflareRuntime?1:30,'whatsapp'");
    expect(collection).toContain("rotateProviders(defaultRssFeeds(),isCloudflareRuntime?1:3,'default-rss')");
    expect(collection).toContain("rotateProviders(Array.isArray(pages)?pages:[],isCloudflareRuntime?1:20,'facebook-pages')");
    expect(collection).toContain("isCloudflareRuntime?2:30,'configured-rss'");
    expect(mesh).toContain('const countryBatchSize=isCloudflareRuntime?2:6;');
    expect(mesh).toContain('const familyLimit=isCloudflareRuntime?1:2;');
    expect(mesh).toContain('const domainLimit=isCloudflareRuntime?1:2;');
    expect(regional).toContain('Math.floor(Date.now()/(30*60*1000))');
    expect(collection).toContain('Math.floor(Date.now()/(30*60*1000))');
    expect(mesh).toContain('Math.floor(Date.now()/(30*60*1000))');
    expect(collection).toContain("!isCloudflareRuntime&&String(process.env.SONALIT_STANDBY");

    const consumer = wrangler.slice(wrangler.indexOf('queue = "sonalit-intelligence"'));
    expect(consumer).toContain('max_batch_size = 1');
  });


  test('Cloudflare Worker runtime indicators are defined once without duplicate object keys', () => {
    const worker = fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.mjs'), 'utf8');
    expect((worker.match(/^\s*CLOUDFLARE_WORKERS:\s*"true",\s*$/gm) || [])).toHaveLength(1);
    expect((worker.match(/^\s*RUNTIME_PROVIDER:\s*"cloudflare-workers",\s*$/gm) || [])).toHaveLength(1);
    expect(worker).toContain('SONALIT_RUNTIME_PROVIDER: "cloudflare-workers"');
  });

  test('API CORS preserves configured origins and allows only the fixed Capacitor WebView origins', () => {
    const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
    expect(app).toContain("const mobileAppCorsOrigins = ['https://localhost', 'capacitor://localhost'];");
    expect(app).toContain('const _corsOrigins = [...new Set([...configuredCorsOrigins, ...mobileAppCorsOrigins])];');
    expect(app).toContain('app.use(cors({ origin: _corsOrigins, credentials: true }));');
    expect(app).not.toContain('origin: true');
  });

  test('realtime Durable Object accepts only the exact Capacitor local origins in addition to configured production origins', () => {
    const realtime = fs.readFileSync(path.join(__dirname, '../../cloudflare/realtime.mjs'), 'utf8');
    expect(realtime).toContain('"https://localhost"');
    expect(realtime).toContain('"capacitor://localhost"');
    expect(realtime).toContain('const allowedOrigins = new Set([');
    expect(realtime).toContain('if (origin && configuredOrigins.length && !allowedOrigins.has(origin))');
  });

  test('Cloudflare intelligence jobs run as bounded tenant-scoped queue stages', () => {
    const processor = fs.readFileSync(path.join(__dirname, '../src/workers/cloudflareQueueProcessor.js'), 'utf8');
    const worker = fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.mjs'), 'utf8');
    const fusion = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceFusionRuntime.js'), 'utf8');
    const advanced = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceAdvancedRuntime.js'), 'utf8');
    const providers = fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceExtendedProviders.js'), 'utf8');

    expect(processor).toContain("['news-mesh', 'collection', 'extended', 'fusion', 'regional', 'agents', 'enrichment']");
    expect(processor).toContain('processQueueJob(queueName, message, env = {})');
    expect(processor).toContain("name: 'intelligence:tenant-cycle'");
    expect(processor).toContain('runWithOrgContext(orgId, () =>');
    expect(processor).toContain("fuseOrg(orgId, { skipExtendedProviders: true })");
    expect(processor).toContain('Intelligence enrichment failed for tenant');
    expect(worker).toContain('await processQueueJob(batch.queue, message.body, env);');

    expect(fusion).toContain('options.skipExtendedProviders?[]:await collectExtendedProviders(orgId)');
    expect(fusion).toContain('LIMIT $2');
    expect(fusion).toContain('groups_processed:selectedGroups.length');
    expect(advanced).toContain('IS_CLOUDFLARE_RUNTIME?2:800');
    expect(providers).toContain('const batchSize = 1;');
  });


  test('Cloudflare does not start a second regional sweep timer during module import', () => {
    const collection = fs.readFileSync(path.join(__dirname, '../src/utils/collectionFabric.js'), 'utf8');
    const timerGuard = collection.slice(collection.indexOf('// Regional Incident Fabric scheduler'));
    expect(timerGuard).toContain("!isCloudflareRuntime");
    expect(timerGuard).toContain("setInterval(()=>regionalSweep('scheduled')");
  });

});