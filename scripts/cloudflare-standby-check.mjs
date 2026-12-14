import fs from 'node:fs';
import { createRequire } from 'node:module';
import { isStandby, isCronStandby } from '../cloudflare/standby.mjs';

const require = createRequire(import.meta.url);

const worker = fs.readFileSync(new URL('../cloudflare/worker.mjs', import.meta.url), 'utf8');
const config = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
requireMatch(
  'Worker outbound fetch is restricted to strictly public Internet destinations',
  /global_fetch_strictly_public/.test(config)
);

const runtimeFence = fs.readFileSync(new URL('../backend/src/utils/runtimeFenceBootstrap.js', import.meta.url), 'utf8');
const database = fs.readFileSync(new URL('../backend/src/config/database.js', import.meta.url), 'utf8');
const orgScopedDb = fs.readFileSync(new URL('../backend/src/utils/orgScopedDb.js', import.meta.url), 'utf8');
const portalAuth = fs.readFileSync(new URL('../backend/src/routes/portalAuth.js', import.meta.url), 'utf8');

function requireMatch(label, condition) {
  if (!condition) {
    console.error(`FAIL: ${label}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: ${label}`);
  }
}

requireMatch('standby defaults closed when no setting exists', isStandby({}) === true);
requireMatch('legacy standby=true remains closed', isStandby({ SONALIT_STANDBY: 'true' }) === true);
requireMatch('legacy standby=false releases only when explicitly configured', isStandby({ SONALIT_STANDBY: 'false' }) === false);
requireMatch('override=true always holds standby', isStandby({ SONALIT_STANDBY: 'false', SONALIT_STANDBY_OVERRIDE: 'true' }) === true);
requireMatch('override=false releases the legacy standby binding', isStandby({ SONALIT_STANDBY: 'true', SONALIT_STANDBY_OVERRIDE: 'false' }) === false);
requireMatch('malformed override fails closed', isStandby({ SONALIT_STANDBY: 'false', SONALIT_STANDBY_OVERRIDE: 'invalid' }) === true);
requireMatch('cron standby defaults closed independently', isCronStandby({}) === true);
requireMatch('cron standby explicit true remains closed', isCronStandby({ SONALIT_CRON_STANDBY: 'true' }) === true);
requireMatch('cron standby opens only when explicitly false', isCronStandby({ SONALIT_CRON_STANDBY: 'false' }) === false);
requireMatch('malformed cron standby fails closed', isCronStandby({ SONALIT_CRON_STANDBY: 'invalid' }) === true);

const queueStart = worker.indexOf('async function processBatch(batch, env, context) {');
const queueGuard = worker.indexOf('if (isStandby(env))', queueStart);
const queueStandby = worker.indexOf('Standby mode: queue batch deferred', queueStart);
const queueDbCheck = worker.indexOf('if (!env.DATABASE_URL)', queueStart);
requireMatch(
  'queue batch resolves standby before touching the application or database',
  queueStart >= 0 && queueGuard > queueStart && queueStandby > queueGuard && queueDbCheck > queueStandby
);

const scheduledStart = worker.indexOf('async function scheduled(event, env, ctx) {');
const scheduledGuard = worker.indexOf('if (isStandby(env) || isCronStandby(env))', scheduledStart);
const scheduledStandby = worker.indexOf('scheduled jobs intentionally paused', scheduledStart);
const scheduledDbCheck = worker.indexOf('if (!env.DATABASE_URL)', scheduledStart);
requireMatch(
  'cron handler resolves queue standby and independent cron standby before enqueueing jobs',
  scheduledStart >= 0 && scheduledGuard > scheduledStart && scheduledStandby > scheduledGuard && scheduledDbCheck > scheduledStandby
);

const cronStart = config.indexOf("crons = [");
const cronEnd = cronStart >= 0 ? config.indexOf("]", cronStart) : -1;
const cronBlock = cronStart >= 0 && cronEnd > cronStart ? config.slice(cronStart, cronEnd + 1) : "";
const configuredCrons = [...cronBlock.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const expectedCrons = ["* * * * *", "*/2 * * * *", "*/5 * * * *", "*/15 * * * *", "*/30 * * * *"];
requireMatch(
  'validated Cloudflare config explicitly releases operational cron after Guardian and publication preflight',
  /SONALIT_CRON_STANDBY = "false"/.test(config) && isCronStandby({ SONALIT_CRON_STANDBY: "false" }) === false
);

requireMatch(
  'wrangler config declares only the five cron triggers guarded by standby',
  configuredCrons.length === expectedCrons.length &&
    expectedCrons.every((cron) => configuredCrons.includes(cron))
);

const maintenanceCronStart = worker.indexOf('if (event.cron === "*/15 * * * *")');
const maintenanceCronEnd = worker.indexOf('if (event.cron === "*/30 * * * *")', maintenanceCronStart);
requireMatch(
  '15-minute maintenance cron does not enqueue historical Client Pulse sends',
  maintenanceCronStart >= 0 && maintenanceCronEnd > maintenanceCronStart &&
    !worker.slice(maintenanceCronStart, maintenanceCronEnd).includes('"client-pulse:run"')
);

requireMatch(
  'Worker imports the tested fail-closed standby resolver',
  worker.includes('import { isStandby, isCronStandby } from "./standby.mjs";')
);

requireMatch(
  'Cloudflare portal magic-link origin falls back to the trusted HTTPS frontend origin',
  worker.includes('PORTAL_URL: env.PORTAL_URL || env.FRONTEND_URL || "https://sonalit.com"')
);

requireMatch(
  'portal magic-link origin falls back to the already configured HTTPS frontend origin',
  portalAuth.includes("process.env.PORTAL_URL || process.env.FRONTEND_URL || ''")
);

requireMatch(
  'portal transactional sender uses the verified sonalit.com domain',
  portalAuth.includes("SONALIT <noreply@sonalit.com>")
);

requireMatch(
  'Cloudflare database layer uses request-scoped pg.Client instead of a process-global Pool',
  database.includes("const { Pool, Client, types } = require('pg')") &&
    database.includes("function createCloudflareClient()") &&
    database.includes("function createCloudflarePoolAdapter()") &&
    database.includes("const pool = isCloudflareRuntime") &&
    database.includes("? createCloudflarePoolAdapter()") &&
    database.includes(": new Pool(")
);

requireMatch(
  'Cloudflare adapter closes every Hyperdrive Client after a query or transaction',
  database.includes("await client.release()") &&
    database.includes("client.end().catch") &&
    orgScopedDb.includes("await client.release();")
);

requireMatch(
  'Cloudflare backend environment is explicitly identified',
  worker.includes('SONALIT_RUNTIME_PLATFORM: "cloudflare"')
);

requireMatch(
  'Cloudflare PostgreSQL uses the bound Hyperdrive connection string, never direct Neon TCP',
  worker.includes('const databaseUrl = env.HYPERDRIVE?.connectionString;') &&
    worker.includes('DATABASE_URL: databaseUrl,') &&
    !worker.includes('new URL(env.DATABASE_URL)')
);

requireMatch(
  'Cloudflare uses a bounded pg client pool and short idle retention for Hyperdrive',
  worker.includes('PG_POOL_MAX: "2"') &&
    worker.includes('PG_IDLE_TIMEOUT_MS: "1000"') &&
    worker.includes('PG_CONNECTION_TIMEOUT_MS: "10000"')
);

requireMatch(
  'new Cloudflare Worker deployments remain in standby until explicit activation',
  /SONALIT_STANDBY\s*=\s*"true"/.test(config)
);

requireMatch(
  'queue consumers activate only through an explicit false override',
  /SONALIT_STANDBY_OVERRIDE\s*=\s*"false"/.test(config)
);

requireMatch(
  'queue consumers and scheduled dispatch are explicitly released after safety preflight',
  /SONALIT_STANDBY_OVERRIDE\s*=\s*"false"/.test(config) &&
    /SONALIT_CRON_STANDBY\s*=\s*"false"/.test(config)
);

requireMatch(
  'Cloudflare database driver receives the Workers runtime indicators',
  worker.includes('CLOUDFLARE_WORKERS: "true"') &&
    worker.includes('RUNTIME_PROVIDER: "cloudflare-workers"')
);

requireMatch(
  'Wrangler binds the named least-privilege Neon Hyperdrive configuration',
  config.includes('binding = "HYPERDRIVE"') &&
    config.includes('id = "f035b64f1b7e45b4b5522cb5e8767d1f"')
);

requireMatch(
  'Cloudflare runtime bypasses Node-only child-process fence bootstrap',
  runtimeFence.includes('const isCloudflareRuntime') &&
    runtimeFence.includes('isCloudflareRuntime || isStandby')
);

const previousRuntimeEnv = {
  NODE_ENV: process.env.NODE_ENV,
  SONALIT_STANDBY: process.env.SONALIT_STANDBY,
  SONALIT_RUNTIME_PLATFORM: process.env.SONALIT_RUNTIME_PLATFORM,
};
process.env.NODE_ENV = 'production';
process.env.SONALIT_STANDBY = 'false';
process.env.SONALIT_RUNTIME_PLATFORM = 'cloudflare';
const cloudflareFence = require('../backend/src/utils/runtimeFenceBootstrap.js');
requireMatch(
  'Cloudflare runtime fence bypasses Node-only spawnSync startup path',
  cloudflareFence.enabled === false && cloudflareFence.cloudflare === true
);
for (const [key, value] of Object.entries(previousRuntimeEnv)) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

requireMatch(
  'queue consumer entrypoint forwards its ExecutionContext to the guarded batch processor',
  worker.includes("async queue(batch, env, context) {") &&
    worker.includes("return processBatch(batch, env, context);")
);

const fetchHandlerStart = worker.indexOf("async fetch(request, env, ctx) {");
const fetchHandlerEnd = worker.indexOf("async queue(batch, env, context)", fetchHandlerStart);
const fetchHandlerSource = fetchHandlerStart >= 0 && fetchHandlerEnd > fetchHandlerStart
  ? worker.slice(fetchHandlerStart, fetchHandlerEnd)
  : "";
requireMatch(
  'HTTP fetch handler forwards its actual ctx parameter into shared initialization',
  fetchHandlerSource.includes("await ensureApp(env, ctx);") &&
    (fetchHandlerSource.split("await ensureApp(env, ctx);").length - 1) === 2 &&
    !fetchHandlerSource.includes("await ensureApp(env, context);")
);

for (const secretName of ['JWT_SECRET', 'CENTRIFUGO_API_KEY', 'CENTRIFUGO_TOKEN_HMAC_SECRET']) {
  requireMatch(
    `identity secret ${secretName} must be explicitly configured (not generated)`,
    worker.includes(`requireWorkerSecret(env, "${secretName}")`)
  );
}

for (const optionalServiceSecret of [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
  'RESEND_API_KEY',
  'OPENAI_API_KEY',
  'OPENROUTER_API_KEY',
  'ANTHROPIC_API_KEY',
  'MISTRAL_API_KEY',
  'GROQ_API_KEY',
  'GOOGLE_AI_API_KEY',
]) {
  requireMatch(
    `service credential ${optionalServiceSecret} is forwarded only when explicitly configured`,
    worker.includes(`${optionalServiceSecret}: env.${optionalServiceSecret} || ""`) ||
      worker.includes(`${optionalServiceSecret}: env.${optionalServiceSecret} || "false"`)
  );
}

if (process.exitCode) process.exit(process.exitCode);
