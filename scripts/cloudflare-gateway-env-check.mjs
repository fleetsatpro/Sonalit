import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const worker = read("../cloudflare/worker.mjs");
const realtime = read("../cloudflare/realtime.mjs");
const config = read("../wrangler.toml");
const workflow = read("../.github/workflows/cloudflare-worker-build.yml");
const aiClient = read("../backend/src/utils/aiClient.js");

assert.match(worker, /SONALIT_AI_GATEWAY_URL: env\.SONALIT_AI_GATEWAY_URL/);
assert.match(worker, /SONALIT_AI_GATEWAY_TOKEN: env\.SONALIT_AI_GATEWAY_TOKEN \|\| ""/);
assert.match(worker, /SONALIT_RUNTIME_PLATFORM: "cloudflare"/);
assert.match(worker, /env\.HYPERDRIVE\?\.connectionString/);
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
assert.match(config, /pattern = "api\.sonalit\.com"\ncustom_domain = true/);
assert.match(config, /pattern = "rt\.sonalit\.com"\ncustom_domain = true/);
assert.match(config, /pattern = "get\.sonalit\.com\/\*"\nzone_name = "sonalit\.com"/);
assert.match(config, /SONALIT_AI_GATEWAY_URL = "https:\/\/sonalit-intel-ai-gateway\.griffinonyari\.workers\.dev"/);
assert.doesNotMatch(config, /SONALIT_AI_GATEWAY_TOKEN/);

assert.match(aiClient, /classification === 'public'/);
assert.match(aiClient, /params\.dataClassification/);
assert.match(aiClient, /SONALIT_AI_GATEWAY_TOKEN/);

assert.match(workflow, /wrangler@4\.172\.1 deploy --dry-run/);
assert.doesNotMatch(workflow, /CLOUDFLARE_API_TOKEN/);
assert.doesNotMatch(workflow, /wrangler@4\.172\.1 deploy --config/);

console.log("PASS: Cloudflare Worker runtime bindings and public-only AI gateway environment contract.");
console.log("PASS: 9 queues, 3 R2 buckets, 2 Durable Objects, Hyperdrive, and Android WebView origins are retained.");
console.log("PASS: build workflow is dry-run only and does not deploy or need Cloudflare production credentials.");
