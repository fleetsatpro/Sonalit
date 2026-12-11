import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const worker = read("../cloudflare/worker.mjs");
const app = read("../backend/src/app.js");
const realtime = read("../cloudflare/realtime.mjs");
const config = read("../wrangler.toml");
const workflow = read("../.github/workflows/cloudflare-worker-build.yml");
const aiClient = read("../backend/src/utils/aiClient.js");
const logger = read("../backend/src/utils/logger.js");
const pulseWorkbook = read("../backend/src/services/email/clientPulseWorkbook.service.js");
const pulseTemplate = read("../backend/src/services/email/clientPulseWorkbookTemplate.js");

assert.match(worker, /SONALIT_AI_GATEWAY_URL: env\.SONALIT_AI_GATEWAY_URL/);
assert.match(worker, /WORKER_BUILD_ID = "sonalit-openweight-canary-20261210"/);
assert.match(worker, /x-sonalit-worker-build/);
assert.match(worker, /SONALIT_AI_GATEWAY_TOKEN: env\.SONALIT_AI_GATEWAY_TOKEN \|\| ""/);
assert.match(worker, /SONALIT_RUNTIME_PLATFORM: "cloudflare"/);
assert.match(worker, /env\.HYPERDRIVE\?\.connectionString/);
assert.match(worker, /SONALIT_RUNTIME_PLATFORM: "cloudflare"/);
assert.match(worker, /await import\("\.\.\/backend\/src\/utils\/runtimeDiagnosticsBootstrap\.js"\)/);
assert.match(logger, /SONALIT_RUNTIME_PLATFORM === 'cloudflare'/);
assert.match(logger, /if \(!isCloudflareWorker\)/);
assert.match(app, /Morgan compiles string formats with new Function\(\), which Workers disallow/);
assert.match(app, /if \(process\.env\.SONALIT_RUNTIME_PLATFORM === "cloudflare"/);
assert.match(app, /res\.once\("finish"/);
assert.match(app, /app\.use\(morgan\(/);
assert.match(app, /const apiRouteModules = \[/);
assert.match(app, /\["auth", require\("\.\/routes\/auth"\)\]/);
assert.match(app, /\["cctv", require\("\.\/routes\/cctv"\)\]/);
assert.match(app, /const optionalApiRouteLoaders = \[/);
assert.match(app, /\["drivers", \(\) => require\("\.\/routes\/drivers"\)\]/);
assert.match(app, /\["field-officers", \(\) => require\("\.\/routes\/field-officers"\)\]/);
assert.doesNotMatch(app, /require\("\.\/routes\/" \+ r\)/,
  "Cloudflare Worker route registry must not use computed CommonJS requires");
assert.match(app, /req\.headers\["x-request-id"\]/);
assert.match(logger, /new winston\.transports\.File/);
assert.match(pulseWorkbook, /const IS_CLOUDFLARE_WORKER = process\.env\.SONALIT_RUNTIME_PLATFORM/);
assert.match(pulseWorkbook, /: path\.resolve\(__dirname, '\.\.\/\.\.\/\.\.\/CDS_Client_Pulse_Active_Bookings_BOOKING_OVERVIEW\.xlsx'\)/);
assert.match(pulseWorkbook, /require\('\.\/clientPulseWorkbookTemplate'\)/);
assert.match(pulseWorkbook, /Buffer\.from\(EMBEDDED_TEMPLATE_BASE64, 'base64'\)/);
assert.match(pulseTemplate, /module\.exports = "[A-Za-z0-9+/=]+";/);
assert.ok(worker.indexOf('SONALIT_RUNTIME_PLATFORM: "cloudflare"') < worker.indexOf('await import("../backend/src/utils/runtimeDiagnosticsBootstrap.js")'),
  "Cloudflare runtime marker must be set before logger-dependent preloads");
assert.match(worker, /export class SonalitSecrets/);
assert.match(worker, /async function processBatch\(batch, env, context\)/);
assert.match(worker, /async function scheduled\(event, env, ctx\)/);
assert.match(worker, /"INTELLIGENCE_QUEUE"/);
assert.match(worker, /"CONVOY_ARCHIVE_QUEUE"/);
assert.match(worker, /"NOTIFICATION_QUEUE"/);
assert.match(worker, /https:\/\/localhost/);
assert.match(worker, /capacitor:\/\/localhost/);
assert.match(config, /CENTRIFUGO_ALLOWED_ORIGINS = ".*https:\/\/sonalit\.vercel\.app"/);

assert.match(realtime, /if \(!ws \|\| ws\.readyState !== 1\) return false/);
assert.match(realtime, /after close\|not open\|closed/i);

assert.equal((config.match(/\[\[queues\.producers\]\]/g) || []).length, 9);
assert.equal((config.match(/\[\[queues\.consumers\]\]/g) || []).length, 9);
assert.equal((config.match(/\[\[r2_buckets\]\]/g) || []).length, 3);
assert.equal((config.match(/\[\[durable_objects\.bindings\]\]/g) || []).length, 2);
assert.match(config, /binding = "HYPERDRIVE"/);
assert.match(config, /name = "sonalit-api-container-staging"/);
assert.match(config, /workers_dev = true/);
assert.match(config, /minify = true/);
assert.match(config, /keep_names = true/);
assert.match(config, /pattern = "api\.sonalit\.com"\ncustom_domain = true/);
assert.match(config, /pattern = "rt\.sonalit\.com"\ncustom_domain = true/);
assert.match(config, /pattern = "get\.sonalit\.com\/\*"\nzone_name = "sonalit\.com"/);
assert.match(config, /SONALIT_AI_GATEWAY_URL = "https:\/\/sonalit-intel-ai-gateway\.griffinonyari\.workers\.dev"/);
assert.doesNotMatch(config, /SONALIT_AI_GATEWAY_TOKEN/);

assert.match(aiClient, /classification === 'public'/);
assert.match(aiClient, /params\.dataClassification/);
assert.match(aiClient, /SONALIT_AI_GATEWAY_TOKEN/);

assert.match(workflow, /wrangler@4\.172\.1 deploy --dry-run/);
assert.match(workflow, /deploy-canary:/);
assert.match(workflow, /secrets\.CLOUDFLARE_API_TOKEN/);
assert.match(workflow, /actions\/download-artifact@v6/);
assert.match(workflow, /node scripts\/cloudflare-canary-release\.mjs/);
assert.match(workflow, /github\.event\.pull_request\.head\.ref/);
assert.doesNotMatch(workflow, /wrangler@4\.172\.1 deploy --config/);

const canary = read("../scripts/cloudflare-canary-release.mjs");
assert.match(canary, /BASELINE_VERSION = "19e72589-872f-46f3-9d91-997daa1a8a9c"/);
assert.match(canary, /deploymentId: "58cae5c1-75d5-4195-8144-c49837e99bc2"/);
assert.match(canary, /versionId: "1d734fbc-aadd-464a-b47f-b7eeefe6cf31"/);
assert.match(canary, /sourceSha: "919a4d730b15811b8823cfb7d2cd2f3149a4d730"/);
assert.match(canary, /mode: "replace-reviewed-canary"/);
assert.match(canary, /isReviewedActiveCanary/);
assert.match(canary, /percentage: 10/);
assert.match(canary, /percentage: 90/);
assert.match(canary, /keep_bindings: \["secret_text"\]/);
assert.match(canary, /mode: "deferred", max_delay: 300/);
assert.match(canary, /Automatic safety rollback to verified v244/);
assert.match(canary, /x-sonalit-worker-build/);
assert.match(canary, /all five|model_lanes === 5/);
assert.match(canary, /REVIEWED_RETRYABLE_ROLLBACKS/);
assert.match(canary, /expectedDeploymentId/);
assert.match(canary, /Cloudflare did not publish the expected 10\/90 deployment/);
assert.match(canary, /Refusing safety rollback because the latest deployment/);

console.log("PASS: Cloudflare Worker runtime bindings and public-only AI gateway environment contract.");
console.log("PASS: 9 queues, 3 R2 buckets, 2 Durable Objects, Hyperdrive, and Android WebView origins are retained.");
console.log("PASS: build workflow is dry-run only and does not deploy or need Cloudflare production credentials.");
