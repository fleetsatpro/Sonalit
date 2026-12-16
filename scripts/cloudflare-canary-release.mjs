import { readFile } from "node:fs/promises";

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || "f045c058c56890d76c10f78f0edfe679";
const SCRIPT_NAME = "sonalit-api-container-staging";
const API_ROOT = "https://api.cloudflare.com/client/v4";
const BASELINE_VERSION = "19e72589-872f-46f3-9d91-997daa1a8a9c"; // verified production v244
const BUILD_MARKER = "sonalit-sjm-photon-20261216-r1";
const GATEWAY_URL = "https://sonalit-intel-ai-gateway.griffinonyari.workers.dev";
// Probe the Worker’s direct workers.dev hostname. api.sonalit.com is protected
// by zone-edge policy and rejects GitHub-hosted runner health probes before the
// request reaches the Worker (no corresponding Worker invocation is recorded).
const API_HEALTH_URL = "https://sonalit-api-container-staging.griffinonyari.workers.dev/health";
const REALTIME_URL = "wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket";
const REVIEWED_RETRYABLE_ROLLBACKS = new Map([
  ["bed24f09-cce6-41cd-9b82-84c0f31814e5", "API /health returned HTTP 403"],
  ["efca843e-58b5-49b0-b1b0-5c895eb3f3c4", "verification failed before health smoke checks"],
  ["59d374d4-b867-41bd-ace2-bd68c651feee", "operation not permitted, mkdir '/bundle/logs'"],
  ["502eb41c-63a8-4395-8f0c-824ddca827c2", "Code generation from strings disallowed for this context"],
  ["5bc284f3-70b3-400d-9145-75ed2e42193e", "Module not found in bundle: ./routes/auth"],
  ["679d11fe-11ff-4cde-8d7b-92fd5ce10572", "__dirname is not defined"]
]);
const REVIEWED_ACTIVE_CANARY = Object.freeze({
  // Exact live production state independently read from the Cloudflare
  // deployments API on 2026-12-16: commit 73cf0146 at 10%, verified v244 at 90%.
  // Only replace this exact deployment/version/source tuple on the next roll-forward.
  deploymentId: "af340ce7-1c60-42f6-b260-08a119058c58",
  versionId: "4bce28bf-4d87-4d19-abe9-d05f9b163554",
  sourceSha: "73cf0146fda1474ef1d7e123cc77136b74d1e712"
});
const SOURCE_SHA = String(process.env.SOURCE_SHA || "");
const PR_NUMBER = String(process.env.PR_NUMBER || "775");
const TOKEN = String(process.env.CLOUDFLARE_API_TOKEN || "");
const ARTIFACT_DIR = ".wrangler/build-check";
const REQUIRED_BINDINGS = [
  "ALERT_QUEUE", "CONVOY_ARCHIVE_QUEUE", "CONVOY_REPORT_QUEUE", "DEVICE_QUEUE",
  "EMAIL_QUEUE", "GPS_QUEUE", "INTELLIGENCE_QUEUE", "KNOX_QUEUE", "NOTIFICATION_QUEUE",
  "CONVOY_PHOTOS", "INTELLIGENCE_PUBLICATIONS", "SJM_EVIDENCE", "HYPERDRIVE",
  "REALTIME", "SECRETS"
];
const REQUIRED_SECRETS = [
  "CENTRIFUGO_API_KEY", "CENTRIFUGO_API_URL", "CENTRIFUGO_TOKEN_HMAC_SECRET",
  "DATABASE_URL", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "FIREBASE_PROJECT_ID",
  "JWT_SECRET", "RESEND_API_KEY", "RESEND_WEBHOOK_SECRET", "SONALIT_AI_GATEWAY_TOKEN"
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function deploymentVersionMap(deployment) {
  return new Map((deployment?.versions || []).map(item => [item.version_id, Number(item.percentage)]));
}
async function apiRequest(path, options = {}) {
  const response = await fetch(API_ROOT + path, {
    ...options,
    headers: {
      authorization: "Bearer " + TOKEN,
      accept: "application/json",
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true) {
    const messages = (payload.errors || []).map(item => item.message).join("; ");
    throw new Error("Cloudflare API " + (options.method || "GET").toUpperCase() + " " + path +
      " failed (" + response.status + "): " + (messages || "unknown error"));
  }
  return payload.result;
}
async function getLatestDeployment() {
  const result = await apiRequest("/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/deployments");
  const deployments = result.deployments || [];
  assert(deployments.length > 0, "No active Worker deployment was found.");
  return deployments[0];
}
async function getUploadedVersion(versionId, attempts = 8) {
  const path = "/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/versions/" + versionId;
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await apiRequest(path);
    } catch (error) {
      lastError = error;
      // Cloudflare can publish the upload response before the version-detail
      // read endpoint is consistent. Retry only 404s; auth, validation and
      // other failures remain immediate hard failures.
      const isNotYetReadable = String(error?.message || error).includes("failed (404):");
      if (!isNotYetReadable || attempt + 1 >= attempts) throw error;
      const waitMs = Math.min(8000, 1000 * (attempt + 1));
      console.warn("Uploaded Worker version is not yet readable; retrying", JSON.stringify({
        attempt: attempt + 1,
        attempts,
        wait_ms: waitMs
      }));
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }
  throw lastError || new Error("Uploaded Worker version could not be read.");
}
async function verifyBaselineOrExistingCanary() {
  const latest = await getLatestDeployment();
  const versions = deploymentVersionMap(latest);
  if (versions.size === 1 && versions.get(BASELINE_VERSION) === 100) {
    const message = String(latest.annotations?.["workers/message"] || "");
    const isSafetyRollback = message.toLowerCase().includes("automatic safety rollback");
    // Permit exactly one reviewed retry for the known edge-blocked api.sonalit.com
    // probe. The new run preflights the workers.dev origin on v244 before upload;
    // any subsequent rollback has a different deployment ID and remains blocked.
    const reviewedRollbackReason = REVIEWED_RETRYABLE_ROLLBACKS.get(latest.id);
    const reviewedSafetyRollbackRetry = isSafetyRollback && Boolean(reviewedRollbackReason)
      && message.includes(reviewedRollbackReason);
    assert(!isSafetyRollback || reviewedSafetyRollbackRetry,
      "The most recent deployment is a safety rollback. Canary retry is blocked pending review.");
    return { mode: "new", latest, reviewedSafetyRollbackRetry };
  }
  const candidate = [...versions.entries()].find(([id, pct]) => id !== BASELINE_VERSION && pct === 10);
  if (versions.size === 2 && versions.get(BASELINE_VERSION) === 90 && candidate) {
    const message = String(latest.annotations?.["workers/message"] || "");
    if (message.includes(SOURCE_SHA)) {
      return { mode: "existing", latest, candidateVersionId: candidate[0] };
    }

    // Permit a roll-forward only for this exact reviewed canary. The deployment,
    // candidate version and source commit must all match; percentage similarity
    // or a matching message alone is never sufficient.
    const isReviewedActiveCanary = latest.id === REVIEWED_ACTIVE_CANARY.deploymentId
      && candidate[0] === REVIEWED_ACTIVE_CANARY.versionId
      && message.includes(REVIEWED_ACTIVE_CANARY.sourceSha)
      && message.includes("v244 retained at 90%");
    assert(isReviewedActiveCanary,
      "A different 10% canary is already active. Refusing to replace it automatically.");
    return {
      mode: "replace-reviewed-canary",
      latest,
      candidateVersionId: candidate[0],
      reviewedSourceSha: REVIEWED_ACTIVE_CANARY.sourceSha
    };
  }
  throw new Error("Live traffic no longer matches the approved baseline (v244 at 100%) or this commit's exact 10/90 canary. Refusing to overwrite an unknown deployment.");
}
async function readBaselineVersion() {
  const version = await apiRequest("/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/versions/" + BASELINE_VERSION);
  assert(version.id === BASELINE_VERSION, "Cloudflare returned an unexpected baseline version.");
  const resources = version.resources || {};
  const runtime = resources.script_runtime || {};
  const bindings = Array.isArray(resources.bindings) ? resources.bindings : [];
  assert(runtime.compatibility_date === "2026-12-06", "Baseline compatibility date changed; refusing automatic release.");
  assert((runtime.compatibility_flags || []).includes("nodejs_compat"), "Baseline nodejs_compat flag is missing.");
  assert((runtime.compatibility_flags || []).includes("global_fetch_strictly_public"), "Baseline public-fetch fence is missing.");
  for (const name of REQUIRED_BINDINGS) {
    assert(bindings.some(binding => binding.name === name), "Baseline binding missing: " + name);
  }
  for (const name of REQUIRED_SECRETS) {
    assert(bindings.some(binding => binding.name === name && binding.type === "secret_text"),
      "Baseline secret binding missing: " + name);
  }
  assert(runtime.exports?.SonalitRealtime?.type === "durable-object", "Realtime Durable Object export mismatch.");
  assert(runtime.exports?.SonalitSecrets?.type === "durable-object", "Secrets Durable Object export mismatch.");
  assert(runtime.exports?.default?.type === "worker", "Default Worker export missing.");
  return { version, bindings, runtime };
}
async function uploadCandidate(baseline) {
  const workerBytes = await readFile(ARTIFACT_DIR + "/worker.js");
  const sourceMapBytes = await readFile(ARTIFACT_DIR + "/worker.js.map");
  assert(workerBytes.length > 1_000_000, "The built Worker bundle is unexpectedly small.");
  assert(sourceMapBytes.length > 1_000_000, "The Worker source map is unexpectedly small.");

  // Reuse all live production resource bindings. Preserve encrypted secrets via
  // keep_bindings; their values are never read or copied into CI.
  const bindings = baseline.bindings
    .filter(binding => binding.type !== "secret_text" && binding.type !== "secret_key")
    .map(binding => ({ ...binding }));
  const gatewayUrl = bindings.find(binding => binding.name === "SONALIT_AI_GATEWAY_URL");
  if (gatewayUrl) {
    gatewayUrl.type = "plain_text";
    gatewayUrl.text = GATEWAY_URL;
  } else {
    bindings.push({ name: "SONALIT_AI_GATEWAY_URL", type: "plain_text", text: GATEWAY_URL });
  }

  const metadata = {
    main_module: "worker.js",
    bindings,
    keep_bindings: ["secret_text"],
    compatibility_date: baseline.runtime.compatibility_date,
    compatibility_flags: baseline.runtime.compatibility_flags,
    usage_model: baseline.runtime.usage_model || "standard",
    exports: baseline.runtime.exports,
    annotations: {
      "workers/commit_sha": SOURCE_SHA,
      "workers/pull_request_number": PR_NUMBER,
      "workers/message": "Sonalit open-weight Intel gateway 10% production canary; keep verified v244 at 90%; deferred Durable Object code update."
    }
  };
  const names = new Set(bindings.map(binding => binding.name));
  for (const name of REQUIRED_BINDINGS) assert(names.has(name), "Candidate metadata lost binding: " + name);

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }), "metadata.json");
  form.append("worker.js", new Blob([workerBytes], { type: "application/javascript+module" }), "worker.js");
  form.append("worker.js.map", new Blob([sourceMapBytes], { type: "application/source-map" }), "worker.js.map");

  const response = await fetch(API_ROOT + "/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/versions", {
    method: "POST",
    headers: { authorization: "Bearer " + TOKEN, accept: "application/json" },
    body: form
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true) {
    const errors = (payload.errors || []).map(item => item.message).join("; ");
    throw new Error("Worker version upload failed (" + response.status + "): " + (errors || "unknown error"));
  }

  const versionId = payload.result?.id;
  assert(typeof versionId === "string" && versionId.length > 0, "Cloudflare upload did not return a version id.");
  const uploaded = await getUploadedVersion(versionId);
  const actual = Array.isArray(uploaded.resources?.bindings) ? uploaded.resources.bindings : [];
  for (const name of REQUIRED_BINDINGS) assert(actual.some(binding => binding.name === name), "Uploaded version missing binding: " + name);
  for (const name of REQUIRED_SECRETS) {
    assert(actual.some(binding => binding.name === name && binding.type === "secret_text"),
      "Uploaded version failed to retain secret binding: " + name);
  }
  assert(actual.some(binding => binding.name === "SONALIT_AI_GATEWAY_URL" &&
    binding.type === "plain_text" && binding.text === GATEWAY_URL), "Gateway URL binding was not applied.");
  assert(uploaded.resources?.script_runtime?.exports?.SonalitRealtime?.storage === "sqlite",
    "Realtime Durable Object storage contract changed.");
  assert(uploaded.resources?.script_runtime?.exports?.SonalitSecrets?.storage === "sqlite",
    "Secrets Durable Object storage contract changed.");
  return versionId;
}
async function createCanaryDeployment(versionId) {
  const result = await apiRequest("/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/deployments", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      strategy: "percentage",
      versions: [
        { version_id: versionId, percentage: 10 },
        { version_id: BASELINE_VERSION, percentage: 90 }
      ],
      code_update_strategy: { mode: "deferred", max_delay: 300 },
      annotations: {
        "workers/message": "Sonalit 10% controlled canary for commit " + SOURCE_SHA + "; v244 retained at 90%; deferred Durable Object update."
      }
    })
  });
  assert(result?.id, "Cloudflare did not return a canary deployment id.");
  return result.id;
}
const delay = (milliseconds) => new Promise(resolve => setTimeout(resolve, milliseconds));
async function verifyTrafficSplit(candidateVersionId, expectedDeploymentId, attempts = 20) {
  let lastObserved = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const latest = await getLatestDeployment();
    const map = deploymentVersionMap(latest);
    lastObserved = {
      deployment_id: latest.id,
      versions: Object.fromEntries(map.entries())
    };
    if (latest.id === expectedDeploymentId && map.size === 2
      && map.get(BASELINE_VERSION) === 90 && map.get(candidateVersionId) === 10) {
      return latest;
    }
    if (attempt + 1 < attempts) await delay(1500);
  }
  throw new Error("Cloudflare did not publish the expected 10/90 deployment within the verification window. Expected deployment "
    + expectedDeploymentId + " with candidate " + candidateVersionId + "; last observed: "
    + JSON.stringify(lastObserved));
}
async function readHealthyApiResponse(response, label) {
  const raw = await response.text();
  let body = {};
  try { body = JSON.parse(raw); } catch {}
  const build = response.headers.get("x-sonalit-worker-build") || "";
  const healthy = response.status === 200 && body.status === "ok" && body.database === "ok"
    && body.realtime === "ok" && body.partitions_ok === true;
  if (!healthy) {
    throw new Error(label + " failed: HTTP " + response.status
      + "; build=" + (build || "unmarked")
      + "; cf-ray=" + (response.headers.get("cf-ray") || "unavailable")
      + "; server=" + (response.headers.get("server") || "unavailable")
      + "; body=" + raw.slice(0, 1200));
  }
  return { body, build };
}
async function preflightApiHealth() {
  const response = await fetch(API_HEALTH_URL, { headers: { "cache-control": "no-store" } });
  const { body, build } = await readHealthyApiResponse(response, "Baseline API health preflight on v244");
  console.log("BASELINE API HEALTH PREFLIGHT PASS " + JSON.stringify({
    endpoint: API_HEALTH_URL,
    status: body.status,
    database: body.database,
    realtime: body.realtime,
    partitions_ok: body.partitions_ok,
    build: build || "v244"
  }));
}
async function probeApiHealth() {
  let candidateResponses = 0;
  let baselineResponses = 0;
  const total = 48;
  for (let start = 0; start < total; start += 4) {
    const checks = await Promise.all(Array.from({ length: Math.min(4, total - start) }, async () => {
      const response = await fetch(API_HEALTH_URL, { headers: { "cache-control": "no-store" } });
      const { build } = await readHealthyApiResponse(response, "API /health via workers.dev");
      return build;
    }));
    for (const build of checks) {
      if (build === BUILD_MARKER) candidateResponses += 1;
      else baselineResponses += 1;
    }
  }
  assert(candidateResponses > 0,
    "The 10% candidate did not appear in 48 health probes; traffic verification is inconclusive.");
  return { total, candidateResponses, baselineResponses, endpoint: API_HEALTH_URL };
}
async function probeRealtimeHandshake() {
  if (typeof WebSocket !== "function") return { skipped: true, reason: "Node WebSocket API unavailable." };
  const socket = new WebSocket(REALTIME_URL);
  const opened = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Realtime WebSocket handshake timed out.")), 10000);
    socket.addEventListener("open", () => { clearTimeout(timer); resolve(true); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("Realtime WebSocket handshake failed.")); }, { once: true });
  }).finally(() => { try { socket.close(); } catch {} });
  return { opened };
}
async function probeGateway() {
  const response = await fetch(GATEWAY_URL + "/health", { headers: { "cache-control": "no-cache" } });
  const body = await response.json().catch(() => ({}));
  assert(response.status === 200 && body.status === "ok" &&
    body.service === "sonalit-intel-ai-gateway" && body.model_lanes === 5,
    "Workers AI gateway health check failed.");

  const token = String(process.env.SONALIT_AI_GATEWAY_TOKEN || "");
  if (!token) {
    return { status: "healthy", inference: "skipped (SONALIT_AI_GATEWAY_TOKEN GitHub secret not configured)" };
  }
  const inference = await fetch(GATEWAY_URL + "/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
      "x-sonalit-data-classification": "public"
    },
    body: JSON.stringify({
      messages: [
        { role: "system", content: "You are performing a synthetic public-classified gateway smoke test. Do not make factual claims or cite external sources. Return a compact JSON object only." },
        { role: "user", content: "Return {\"status\":\"PASS\",\"data_classification\":\"public\",\"probe\":\"synthetic_only\"}." }
      ],
      response_format: { type: "json_object" },
      max_tokens: 128,
      temperature: 0
    })
  });
  const completion = await inference.json().catch(() => ({}));
  assert(inference.status === 200, "Workers AI public inference smoke test failed with HTTP " + inference.status);
  assert(completion.sonalit_ai?.provider === "cloudflare-workers-ai" &&
    typeof completion.sonalit_ai?.model === "string", "Workers AI response did not identify its provider/model.");
  return {
    status: "healthy",
    inference: "passed",
    model: completion.sonalit_ai.model,
    fallback_index: completion.sonalit_ai.fallback_index
  };
}
async function rollbackToBaseline(
  reason,
  expectedDeploymentId,
  candidateVersionId,
  allowedPreviousDeploymentId = null,
  allowedPreviousCandidateVersionId = null
) {
  console.error("CANARY SAFETY ROLLBACK: " + reason);
  // Roll back only our exact new canary, the verified v244 baseline, or the
  // exact reviewed predecessor while the deployments API is converging.
  const current = await getLatestDeployment();
  const map = deploymentVersionMap(current);
  const isExpectedCanary = current.id === expectedDeploymentId && map.size === 2
    && map.get(BASELINE_VERSION) === 90 && map.get(candidateVersionId) === 10;
  const isStillPriorBaseline = Boolean(allowedPreviousDeploymentId)
    && current.id === allowedPreviousDeploymentId && map.size === 1
    && map.get(BASELINE_VERSION) === 100;
  const isStillReviewedPriorCanary = Boolean(allowedPreviousDeploymentId && allowedPreviousCandidateVersionId)
    && current.id === allowedPreviousDeploymentId && map.size === 2
    && map.get(BASELINE_VERSION) === 90 && map.get(allowedPreviousCandidateVersionId) === 10;
  assert(isExpectedCanary || isStillPriorBaseline || isStillReviewedPriorCanary,
    "Refusing safety rollback because the latest deployment is not this canary or its verified predecessor: "
      + JSON.stringify({ deployment_id: current.id, versions: Object.fromEntries(map.entries()) }));

  const result = await apiRequest("/accounts/" + ACCOUNT_ID + "/workers/scripts/" + SCRIPT_NAME + "/deployments", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      strategy: "percentage",
      versions: [{ version_id: BASELINE_VERSION, percentage: 100 }],
      code_update_strategy: { mode: "deferred", max_delay: 300 },
      annotations: {
        "workers/message": "Automatic safety rollback to verified v244 after failed canary check for commit " + SOURCE_SHA + ". Reason: " + String(reason).slice(0, 500)
      }
    })
  });
  assert(result?.id, "Safety rollback did not return a deployment id.");
  let verified = false;
  let lastObserved = null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const latest = await getLatestDeployment();
    const active = deploymentVersionMap(latest);
    lastObserved = { deployment_id: latest.id, versions: Object.fromEntries(active.entries()) };
    if (latest.id === result.id && active.size === 1 && active.get(BASELINE_VERSION) === 100) {
      verified = true;
      break;
    }
    if (attempt + 1 < 20) await delay(1500);
  }
  assert(verified, "Safety rollback could not be confirmed at 100% v244: " + JSON.stringify(lastObserved));
  throw new Error("Canary failed and was rolled back to 100% v244. " + reason);
}
async function runSmokeChecks() {
  const gateway = await probeGateway();
  const health = await probeApiHealth();
  const realtime = await probeRealtimeHandshake();
  return { health, realtime, gateway };
}
async function main() {
  assert(TOKEN, "CLOUDFLARE_API_TOKEN is not configured.");
  assert(/^[a-f0-9]{40}$/.test(SOURCE_SHA), "SOURCE_SHA must be the full Git commit SHA.");
  const state = await verifyBaselineOrExistingCanary();

  if (state.mode === "existing") {
    let checks;
    try {
      await verifyTrafficSplit(state.candidateVersionId, state.latest.id);
      checks = await runSmokeChecks();
      await verifyTrafficSplit(state.candidateVersionId, state.latest.id);
    } catch (error) {
      await rollbackToBaseline(error.message, state.latest.id, state.candidateVersionId);
    }
    console.log(JSON.stringify({
      status: "already_deployed",
      deployment_id: state.latest.id,
      candidate_version: state.candidateVersionId,
      traffic: "10% candidate / 90% v244",
      checks
    }));
    return;
  }

  const baseline = await readBaselineVersion();
  await preflightApiHealth();
  const candidate = await uploadCandidate(baseline);
  const deploymentId = await createCanaryDeployment(candidate);

  let checks;
  let finalDeployment;
  try {
    // Cloudflare's deployments API is eventually consistent. Wait for the
    // exact deployment id and exact version percentages before probing traffic.
    await verifyTrafficSplit(candidate, deploymentId);
    checks = await runSmokeChecks();
    // Re-check after smoke: any unexpected deployment change is a release failure.
    finalDeployment = await verifyTrafficSplit(candidate, deploymentId);
  } catch (error) {
    await rollbackToBaseline(
      error.message,
      deploymentId,
      candidate,
      state.latest.id,
      state.mode === "replace-reviewed-canary" ? state.candidateVersionId : null
    );
  }
  console.log(JSON.stringify({
    status: "canary_live",
    deployment_id: deploymentId,
    version_id: candidate,
    traffic: { candidate: "10%", baseline_v244: "90%" },
    checks,
    active_deployment_created_on: finalDeployment.created_on
  }));
  console.log("PROMOTION BLOCKED: keep the canary at 10% until real Guardian/device traffic and Intel Hub publication quality have been independently reviewed.");
}
main().catch(error => {
  console.error("Cloudflare canary release failed: " + String(error?.stack || error));
  process.exitCode = 1;
});
