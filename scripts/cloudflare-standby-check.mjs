import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const worker = fs.readFileSync(new URL('../cloudflare/worker.mjs', import.meta.url), 'utf8');
const config = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
const runtimeFence = fs.readFileSync(new URL('../backend/src/utils/runtimeFenceBootstrap.js', import.meta.url), 'utf8');

function requireMatch(label, condition) {
  if (!condition) {
    console.error(`FAIL: ${label}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: ${label}`);
  }
}

const queueStart = worker.indexOf('async function processBatch(batch, env) {');
const queueStandby = worker.indexOf('Standby mode: queue batch deferred', queueStart);
const queueDbCheck = worker.indexOf('if (!env.DATABASE_URL)', queueStart);
requireMatch(
  'queue batch checks SONALIT_STANDBY before touching the application or database',
  queueStart >= 0 && queueStandby > queueStart && queueDbCheck > queueStandby
);

const scheduledStart = worker.indexOf('async function scheduled(event, env, ctx) {');
const scheduledStandby = worker.indexOf('Standby mode: scheduled jobs intentionally paused', scheduledStart);
const scheduledDbCheck = worker.indexOf('if (!env.DATABASE_URL)', scheduledStart);
requireMatch(
  'cron handler checks SONALIT_STANDBY before enqueueing scheduled jobs',
  scheduledStart >= 0 && scheduledStandby > scheduledStart && scheduledDbCheck > scheduledStandby
);

const cronBlock = config.match(/crons\s*=\s*\[([\s\S]*?)\]/m)?.[1] || "";
const configuredCrons = [...cronBlock.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const expectedCrons = ["* * * * *", "*/2 * * * *", "*/5 * * * *", "*/15 * * * *", "*/30 * * * *"];
requireMatch(
  'wrangler config declares only the five safe operational cron triggers',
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
  'Cloudflare backend environment is explicitly identified',
  worker.includes('SONALIT_RUNTIME_PLATFORM: "cloudflare"')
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
  'queue consumer entrypoint delegates to the guarded batch processor',
  /async queue\(batch, env\)\s*\{\s*return processBatch\(batch, env\);/m.test(worker)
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
