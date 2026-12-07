import fs from 'node:fs';

const worker = fs.readFileSync(new URL('../cloudflare/worker.mjs', import.meta.url), 'utf8');
const config = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');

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

requireMatch(
  'standby staging config has no active cron trigger declaration',
  !/^\s*crons\s*=\s*\[/m.test(config)
);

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

if (process.exitCode) process.exit(process.exitCode);
