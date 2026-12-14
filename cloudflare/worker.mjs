import { DurableObject } from "cloudflare:workers";
import { isStandby, isCronStandby } from "./standby.mjs";
import { handleAsNodeRequest } from "cloudflare:node";
import { createSharedInitializer } from "./requestLifecycle.mjs";
export { SonalitRealtime } from "./realtime.mjs";

const API_PORT = 3000;
const WORKER_BUILD_ID = "sonalit-openweight-canary-20261210";
const QUEUE_BINDINGS = {
  gps: "GPS_QUEUE",
  alert: "ALERT_QUEUE",
  notification: "NOTIFICATION_QUEUE",
  email: "EMAIL_QUEUE",
  "convoy-report": "CONVOY_REPORT_QUEUE",
  "convoy-archive": "CONVOY_ARCHIVE_QUEUE",
  device: "DEVICE_QUEUE",
  knox: "KNOX_QUEUE",
  intelligence: "INTELLIGENCE_QUEUE",
};

function secretStore(env) {
  return env.SECRETS.getByName("sonalit");
}
async function getSecret(env, name) {
  const configured = env[name];
  if (typeof configured === "string" && configured.length > 0) return configured;
  return secretStore(env).getSecret(name);
}

function requireWorkerSecret(env, name) {
  const value = env[name];
  // Centrifugo documents http_api.key as an arbitrary non-empty string; only
  // the JWT signing secrets require cryptographic-strength 32-character values.
  const minimumLength = name === "CENTRIFUGO_API_KEY" ? 1 : 32;
  if (typeof value !== "string" || value.trim().length < minimumLength) {
    throw new Error(`Required Cloudflare Worker secret ${name} is missing or shorter than ${minimumLength} characters; refusing to generate a replacement`);
  }
  return value;
}

export class SonalitSecrets extends DurableObject {
  async getSecret(name) {
    if (typeof name !== "string" || !/^[A-Z0-9_]{1,64}$/.test(name)) throw new Error("Invalid Sonalit secret name");
    return this.ctx.storage.transaction(async (txn) => {
      let value = await txn.get(name);
      if (!value) {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        await txn.put(name, value);
      }
      return value;
    });
  }
}

const ensureSharedRuntime = createSharedInitializer();
const ensureSharedApp = createSharedInitializer();

function ensureRuntime(env, context) {
  if (!env.DATABASE_URL) {
    return Promise.reject(new Error("DATABASE_URL secret is not configured"));
  }
  return ensureSharedRuntime(async () => {
    // These three values are identity/control-plane credentials from the
    // existing deployment. Never replace them with new random keys: doing so
    // would invalidate sessions or break the realtime control plane.
    const jwtSecret = requireWorkerSecret(env, "JWT_SECRET");
    const centrifugoApiKey = requireWorkerSecret(env, "CENTRIFUGO_API_KEY");
    const centrifugoTokenSecret = requireWorkerSecret(env, "CENTRIFUGO_TOKEN_HMAC_SECRET");
    const [queueSecret, metricsToken, r2ProxySecret] = await Promise.all([
      getSecret(env, "QUEUE_INGEST_SECRET"),
      getSecret(env, "METRICS_TOKEN"),
      getSecret(env, "R2_PROXY_SECRET"),
    ]);
    const base = env.WORKER_BASE_URL || "https://sonalit-api-container-staging.griffinonyari.workers.dev";
    // Cloudflare Workers cannot use a conventional outbound PostgreSQL TCP
    // pool. Hyperdrive provides the Worker-compatible pooled connection endpoint,
    // backed by the least-privilege Neon runtime role.
    const databaseUrl = env.HYPERDRIVE?.connectionString;
    if (!databaseUrl) throw new Error("HYPERDRIVE binding is required for Cloudflare PostgreSQL access");
    Object.assign(process.env, {
      NODE_ENV: "production",
      SONALIT_RUNTIME_PLATFORM: "cloudflare",
      CLOUDFLARE_WORKERS: "true",
      RUNTIME_PROVIDER: "cloudflare-workers",
      SONALIT_RUNTIME_PROVIDER: "cloudflare-workers",
      PORT: String(API_PORT),
      DATABASE_URL: databaseUrl,
      // Keep only a small per-isolate client pool; Hyperdrive owns the shared
      // regional/origin pool. Short idle retention avoids reusing stale Worker TCP sockets.
      PG_POOL_MAX: "2",
      PG_IDLE_TIMEOUT_MS: "1000",
      PG_CONNECTION_TIMEOUT_MS: "10000",
      JWT_SECRET: jwtSecret,
      GUARDIAN_ORG_TOKEN: env.GUARDIAN_ORG_TOKEN || "",
      GUARDIAN_REQUIRE_ENROLLMENT_CODE: env.GUARDIAN_REQUIRE_ENROLLMENT_CODE || "false",
      SJM_REPORT_SCHEDULER_ORG_IDS: env.SJM_REPORT_SCHEDULER_ORG_IDS || "",
      METRICS_TOKEN: metricsToken,
      CORS_ORIGINS: env.CORS_ORIGINS || "https://sonalit.com,https://www.sonalit.com,https://get.sonalit.com",
      FRONTEND_URL: env.FRONTEND_URL || "https://sonalit.com",
      PORTAL_URL: env.PORTAL_URL || env.FRONTEND_URL || "https://sonalit.com",
      SONALIT_STANDBY: isStandby(env) ? "true" : "false",
      SONALIT_QUEUE_PROVIDER: "cloudflare",
      SONALIT_QUEUE_INGEST_URL: base + "/__internal/queue",
      SONALIT_QUEUE_INGEST_SECRET: queueSecret,
      DISABLE_REDIS: "true",
      REDIS_URL: "",
      ENABLE_INPROCESS_WORKERS: "false",
      CENTRIFUGO_API_URL: base,
      CENTRIFUGO_URL: base,
      CENTRIFUGO_API_KEY: centrifugoApiKey,
      CENTRIFUGO_TOKEN_HMAC_SECRET: centrifugoTokenSecret,
      R2_PROXY_URL: base + "/__internal/r2",
      R2_PROXY_SECRET: r2ProxySecret,
      R2_ACCOUNT_ID: env.R2_ACCOUNT_ID || "",
      R2_BUCKET: env.R2_BUCKET || "sonalit-convoy-photos",
      R2_INTELLIGENCE_BUCKET: env.R2_INTELLIGENCE_BUCKET || "sonalit-intelligence-publications",
      R2_PUBLIC_URL: env.R2_PUBLIC_URL || "https://convoyreports.sonalit.com",
      R2_ACCESS_KEY: "sonalit-r2-proxy",
      R2_SECRET_KEY: "proxy-managed-not-a-real-s3-key",
      SJM_R2_ACCOUNT_ID: env.R2_ACCOUNT_ID || "",
      SJM_R2_BUCKET: env.SJM_R2_BUCKET || "sonalit-sjm-private-evidence",
      SJM_R2_ACCESS_KEY: "sonalit-sjm-proxy",
      SJM_R2_SECRET_KEY: "proxy-managed-not-a-real-s3-key",
      RESEND_API_KEY: env.RESEND_API_KEY || "",
      RESEND_WEBHOOK_SECRET: env.RESEND_WEBHOOK_SECRET || "",
      RESEND_FROM_EMAIL: env.RESEND_FROM_EMAIL || "",
      RESEND_REPLY_TO: env.RESEND_REPLY_TO || "",
      FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID || "",
      FIREBASE_CLIENT_EMAIL: env.FIREBASE_CLIENT_EMAIL || "",
      FIREBASE_PRIVATE_KEY: env.FIREBASE_PRIVATE_KEY || "",
      ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY || "",
      ANTHROPIC_MODEL: env.ANTHROPIC_MODEL || "",
      OPENAI_API_KEY: env.OPENAI_API_KEY || "",
      OPENAI_MODEL: env.OPENAI_MODEL || "",
      OPENROUTER_API_KEY: env.OPENROUTER_API_KEY || "",
      GROQ_API_KEY: env.GROQ_API_KEY || "",
      GROQ_MODEL: env.GROQ_MODEL || "",
      GROQ_MODEL_2: env.GROQ_MODEL_2 || "",
      MISTRAL_API_KEY: env.MISTRAL_API_KEY || "",
      MISTRAL_MODEL: env.MISTRAL_MODEL || "",
      GOOGLE_AI_API_KEY: env.GOOGLE_AI_API_KEY || "",
      GEMINI_PROVIDER_KEY: env.GEMINI_PROVIDER_KEY || "",
      GOOGLE_GEMINI_MODEL: env.GOOGLE_GEMINI_MODEL || "",
      GOOGLE_GEMINI_REASONING_EFFORT: env.GOOGLE_GEMINI_REASONING_EFFORT || "",
      AI_REQUEST_TIMEOUT_MS: env.AI_REQUEST_TIMEOUT_MS || "",
      SONALIT_AI_GATEWAY_URL: env.SONALIT_AI_GATEWAY_URL || "https://sonalit-intel-ai-gateway.griffinonyari.workers.dev",
      SONALIT_AI_GATEWAY_TOKEN: env.SONALIT_AI_GATEWAY_TOKEN || "",
      INTEL_ALLOW_FREE_CONFIDENTIAL: env.INTEL_ALLOW_FREE_CONFIDENTIAL || "false",
      INTEL_DEFAULT_DATA_CLASSIFICATION: env.INTEL_DEFAULT_DATA_CLASSIFICATION || "restricted",
      INTEL_OPENROUTER_CONCURRENCY: env.INTEL_OPENROUTER_CONCURRENCY || "",
      INTEL_OPENROUTER_HALF_OPEN_INTERVAL_MS: env.INTEL_OPENROUTER_HALF_OPEN_INTERVAL_MS || "",
      INTEL_PERSIST_PROVIDER_CIRCUITS: env.INTEL_PERSIST_PROVIDER_CIRCUITS || "",
      INTEL_PROVIDER_CIRCUIT_HYDRATION_TIMEOUT_MS: env.INTEL_PROVIDER_CIRCUIT_HYDRATION_TIMEOUT_MS || "",
      INTEL_PROVIDER_WAIT_MAX_MS: env.INTEL_PROVIDER_WAIT_MAX_MS || "",
      OPEN_SOURCE_ALLOW_UNAUTH: env.OPEN_SOURCE_ALLOW_UNAUTH || "false",
      INTEL_ALLOW_FREE_OPEN_WEIGHT: env.INTEL_ALLOW_FREE_OPEN_WEIGHT || "true",
      INTEL_COLLECTION_INTERVAL_MINUTES: env.INTEL_COLLECTION_INTERVAL_MINUTES || "30",
      INTEL_PUBLICATION_DATA_CLASSIFICATION: env.INTEL_PUBLICATION_DATA_CLASSIFICATION || "public",
      AIRHEX_API_KEY: env.AIRHEX_API_KEY || "",
      MAPBOX_TOKEN: env.MAPBOX_TOKEN || "",
      TOMTOM_API_KEY: env.TOMTOM_API_KEY || "",
      CDS_CLIENT_PULSE_ENABLED: env.CDS_CLIENT_PULSE_ENABLED || "true",
      CENTRIFUGO_ALLOWED_ORIGINS: env.CENTRIFUGO_ALLOWED_ORIGINS || "https://sonalit.com,https://www.sonalit.com,https://get.sonalit.com",
      TELEGRAM_ENABLE_MTPROTO: "false",
      SONALIT_REALTIME_PROVIDER: "cloudflare",
    });
    return true;
  }, context);
}

function ensureApp(env, context) {
  if (!env.DATABASE_URL) {
    return Promise.reject(new Error("DATABASE_URL secret is not configured"));
  }
  return ensureSharedApp(async () => {
    // HTTP/API traffic needs the Express application; queue consumers do not.
    // Runtime environment setup is shared, but app startup is an independent
    // initializer so queue processing never pays the cost of loading every API route.
    await ensureRuntime(env, context);
    await import("../backend/src/utils/standbyBootstrap.js");
    await import("../backend/src/utils/runtimeFenceBootstrap.js");
    await import("../backend/src/utils/runtimeDiagnosticsBootstrap.js");
    await import("../backend/src/utils/intelligenceCollectionBootstrap.js");
    await import("../backend/src/utils/productionRiskIntelligencePatches.cjs");
    await import("../backend/src/utils/r2ProxyBootstrap.cjs");
    const loaded = await import("../backend/src/app.js");
    const appModule = loaded.default || loaded;
    if (!appModule.server) throw new Error("Sonalit Express server was not initialized");
    if (!appModule.server.listening) {
      await new Promise((resolve, reject) => {
        appModule.server.once("listening", resolve);
        appModule.server.once("error", reject);
      });
    }
    return true;
  }, context);
}

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length || !left.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replaceAll("+", "-").replaceAll("/", "_");
}

function base64UrlDecode(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function signR2Payload(payload, secret) {
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encoded)));
  return encoded + "." + base64UrlEncode(signature);
}

async function verifyR2Token(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("HMAC", key, base64UrlDecode(parts[1]), new TextEncoder().encode(parts[0]));
  if (!valid) return null;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0]))); } catch { return null; }
  if (!payload || !Number.isFinite(payload.exp) || payload.exp < Date.now()) return null;
  if (!["sjm", "convoy", "intelligence"].includes(payload.bucket) || typeof payload.key !== "string" || !payload.key || payload.key.startsWith("/") || payload.key.split("/").includes("..")) return null;
  return payload;
}

function getR2Bucket(env, name) {
  if (name === "sjm") return env.SJM_EVIDENCE;
  if (name === "convoy") return env.CONVOY_PHOTOS;
  if (name === "intelligence") return env.INTELLIGENCE_PUBLICATIONS;
  return null;
}

function r2CorsHeaders(origin = "https://sonalit.com") {
  const allowed = ["https://sonalit.com", "https://www.sonalit.com", "https://get.sonalit.com", "https://localhost", "capacitor://localhost"];
  return {
    "access-control-allow-origin": allowed.includes(origin) ? origin : "https://sonalit.com",
    "vary": "Origin",
    "access-control-allow-methods": "GET,HEAD,PUT,OPTIONS",
    "access-control-allow-headers": "*",
    "access-control-expose-headers": "ETag,Content-Length,Content-Type",
    "access-control-max-age": "600",
    "cache-control": "private, no-store",
  };
}

async function handleR2Internal(request, env) {
  const secret = await getSecret(env, "R2_PROXY_SECRET");
  if (!constantTimeEqual(request.headers.get("x-sonalit-internal-key"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = new URL(request.url);
  const path = url.pathname.slice("/__internal/r2".length);
  if (path === "/presign-upload" || path === "/presign-download") {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const body = await request.json();
    const bucketName = body.bucket || "convoy";
    if (!["sjm", "convoy", "intelligence"].includes(bucketName)) return Response.json({ error: "bucket_not_allowed" }, { status: 403 });
    const key = String(body.key || "");
    if (!key || key.length > 1024 || key.startsWith("/") || key.split("/").includes("..")) return Response.json({ error: "invalid_object_key" }, { status: 400 });
    const isUpload = path === "/presign-upload";
    const ttl = Math.min(Math.max(Number(body.ttlSeconds || (isUpload ? 300 : 120)), 30), 600);
    const metadata = Object.fromEntries(Object.entries(body.metadata || {}).map(([k, v]) => [String(k).toLowerCase(), String(v)]));
    if (body.evidenceId) metadata["evidence-id"] = String(body.evidenceId);
    if (body.journeyId) metadata["journey-id"] = String(body.journeyId);
    const payload = {
      bucket: bucketName,
      key,
      method: isUpload ? "PUT" : "GET",
      exp: Date.now() + ttl * 1000,
      contentType: String(body.mimeType || ""),
      metadata,
      ifNoneMatch: body.ifNoneMatch === true,
      download: body.download !== false,
      fileName: Array.from(String(body.fileName || "evidence")).map((char) => {
        const code = char.charCodeAt(0);
        return char === "/" || char === "\\" || char === '"' || code < 32 || code === 127 ? "_" : char;
      }).join("").slice(0, 160) || "evidence",
    };
    if (isUpload && bucketName === "sjm" && (!payload.metadata["evidence-id"] || !payload.metadata["journey-id"])) {
      return Response.json({ error: "evidence_identity_required" }, { status: 400 });
    }
    if (!isUpload && bucketName === "convoy") {
      const base = env.R2_PUBLIC_URL || "https://convoyreports.sonalit.com";
      return Response.json({ url: base.replace(/\/+$/, "") + "/" + key, expires_at: null });
    }
    const token = await signR2Payload(payload, secret);
    const base = env.WORKER_BASE_URL || new URL(request.url).origin;
    const capabilityUrl = base + (isUpload ? "/__r2/upload/" : "/__r2/download/") + token;
    const requiredHeaders = isUpload ? {} : undefined;
    if (isUpload && payload.contentType) requiredHeaders["Content-Type"] = payload.contentType;
    if (isUpload && payload.ifNoneMatch) requiredHeaders["If-None-Match"] = "*";
    if (isUpload && bucketName === "sjm") {
      for (const [name, value] of Object.entries(payload.metadata)) requiredHeaders["x-amz-meta-" + name] = value;
    }
    return Response.json({
      url: capabilityUrl,
      expires_at: new Date(payload.exp).toISOString(),
      required_headers: requiredHeaders,
    });
  }

  const isLegacySjmPath = path === "/sjm/object";
  if ((path === "/object" || isLegacySjmPath) && ["PUT", "HEAD", "GET", "DELETE"].includes(request.method)) {
    const bucketName = isLegacySjmPath ? "sjm" : (url.searchParams.get("bucket") || "convoy");
    const key = url.searchParams.get("key") || "";
    if (!["sjm", "convoy", "intelligence"].includes(bucketName) || !key || key.length > 1024 || key.startsWith("/") || key.split("/").includes("..")) {
      return new Response("Invalid bucket or key", { status: 400 });
    }
    const bucket = getR2Bucket(env, bucketName);
    if (request.method === "DELETE") {
      await bucket.delete(key);
      return new Response(null, { status: 204, headers: r2CorsHeaders(request.headers.get("origin")) });
    }
    if (request.method === "PUT") {
      const customMetadata = {};
      for (const [name, value] of request.headers.entries()) {
        if (name.startsWith("x-amz-meta-")) customMetadata[name.slice("x-amz-meta-".length)] = value;
      }
      const httpMetadata = {
        contentType: request.headers.get("content-type") || "application/octet-stream",
        contentDisposition: request.headers.get("content-disposition") || undefined,
        cacheControl: request.headers.get("cache-control") || undefined,
      };
      const object = await bucket.put(key, request.body, { onlyIf: request.headers, httpMetadata, customMetadata });
      if (!object) return new Response("Object precondition failed", { status: 412 });
      const headers = new Headers(r2CorsHeaders(request.headers.get("origin")));
      headers.set("etag", object.httpEtag);
      headers.set("content-length", String(object.size));
      return new Response(null, { status: 201, headers });
    }
    const object = request.method === "HEAD" ? await bucket.head(key) : await bucket.get(key);
    if (!object) return new Response(null, { status: 404, headers: r2CorsHeaders(request.headers.get("origin")) });
    const headers = new Headers(r2CorsHeaders(request.headers.get("origin")));
    headers.set("content-length", String(object.size));
    headers.set("content-type", object.httpMetadata?.contentType || "application/octet-stream");
    headers.set("etag", object.httpEtag);
    if (object.uploaded) headers.set("last-modified", object.uploaded.toUTCString());
    if (object.httpMetadata?.contentDisposition) headers.set("content-disposition", object.httpMetadata.contentDisposition);
    if (object.customMetadata) {
      for (const [name, value] of Object.entries(object.customMetadata)) headers.set("x-amz-meta-" + name, value);
    }
    return new Response(request.method === "HEAD" ? null : object.body, { status: 200, headers });
  }

  if (path === "/list" && request.method === "GET") {
    const bucketName = url.searchParams.get("bucket") || "convoy";
    const bucket = getR2Bucket(env, bucketName);
    if (!bucket) return Response.json({ error: "bucket_not_allowed" }, { status: 403 });
    const prefix = url.searchParams.get("prefix") || undefined;
    const cursor = url.searchParams.get("continuationToken") || undefined;
    const limit = Math.min(Math.max(Number(url.searchParams.get("maxKeys") || 1000), 1), 1000);
    const listed = await bucket.list({ prefix, cursor, limit });
    return Response.json({
      Name: bucketName === "convoy" ? "sonalit-convoy-photos" : (bucketName === "sjm" ? "sonalit-sjm-private-evidence" : "sonalit-intelligence-publications"),
      Prefix: prefix || "",
      MaxKeys: limit,
      KeyCount: listed.objects.length,
      IsTruncated: listed.truncated,
      NextContinuationToken: listed.cursor || undefined,
      Contents: listed.objects.map((object) => ({
        Key: object.key,
        Size: object.size,
        ETag: object.httpEtag,
        LastModified: object.uploaded,
      })),
    });
  }
  return new Response("Not Found", { status: 404 });
}

async function handleR2Public(request, env, operation, token) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: r2CorsHeaders(request.headers.get("origin")) });
  const secret = await getSecret(env, "R2_PROXY_SECRET");
  const payload = await verifyR2Token(token, secret);
  if (!payload || payload.method !== (operation === "upload" ? "PUT" : "GET")) {
    return new Response("Invalid or expired upload capability", { status: 403, headers: r2CorsHeaders(request.headers.get("origin")) });
  }
  const bucket = getR2Bucket(env, payload.bucket);
  if (!bucket) return new Response("Bucket unavailable", { status: 503, headers: r2CorsHeaders(request.headers.get("origin")) });

  if (operation === "upload") {
    const contentType = request.headers.get("content-type") || "";
    if (payload.contentType && contentType.toLowerCase() !== payload.contentType.toLowerCase()) {
      return new Response("Content-Type does not match upload capability", { status: 400, headers: r2CorsHeaders(request.headers.get("origin")) });
    }
    if (payload.ifNoneMatch && request.headers.get("if-none-match") !== "*") {
      return new Response("If-None-Match is required", { status: 400, headers: r2CorsHeaders(request.headers.get("origin")) });
    }
    if (payload.bucket === "sjm") {
      for (const [name, value] of Object.entries(payload.metadata || {})) {
        if (request.headers.get("x-amz-meta-" + name) !== value) {
          return new Response("Object metadata does not match upload capability", { status: 400, headers: r2CorsHeaders(request.headers.get("origin")) });
        }
      }
    }
    const object = await bucket.put(payload.key, request.body, {
      onlyIf: request.headers,
      httpMetadata: { contentType: payload.contentType || contentType || "application/octet-stream", cacheControl: payload.bucket === "sjm" || payload.bucket === "intelligence" ? "private, no-store" : "public, max-age=31536000, immutable" },
      customMetadata: payload.metadata || {},
    });
    if (!object) return new Response("Object already exists or precondition failed", { status: 412, headers: r2CorsHeaders(request.headers.get("origin")) });
    const headers = new Headers(r2CorsHeaders(request.headers.get("origin")));
    headers.set("etag", object.httpEtag);
    headers.set("content-length", String(object.size));
    return new Response(null, { status: 201, headers });
  }

  const object = await bucket.get(payload.key);
  if (!object) return new Response("Evidence not found", { status: 404, headers: r2CorsHeaders(request.headers.get("origin")) });
  const headers = new Headers(r2CorsHeaders(request.headers.get("origin")));
  headers.set("content-type", payload.contentType || object.httpMetadata?.contentType || "application/octet-stream");
  headers.set("content-disposition", (payload.download === false ? "inline" : "attachment") + '; filename="' + payload.fileName + '"');
  headers.set("content-length", String(object.size));
  headers.set("etag", object.httpEtag);
  return new Response(object.body, { status: 200, headers });
}

async function enqueue(request, env, topic) {
  const secret = await getSecret(env, "QUEUE_INGEST_SECRET");
  if (!constantTimeEqual(request.headers.get("x-sonalit-internal-key"), secret)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const bindingName = QUEUE_BINDINGS[topic];
  const queue = bindingName ? env[bindingName] : null;
  if (!queue) return Response.json({ error: "queue_not_configured" }, { status: 503 });

  const body = await request.json();
  if (!body || typeof body.name !== "string" || !body.name) {
    return Response.json({ error: "invalid_job_envelope" }, { status: 400 });
  }
  const id = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
  const delayMs = Number(body.options?.delay || 0);
  if (delayMs > 12 * 60 * 60 * 1000) {
    return Response.json({ error: "delay_exceeds_cloudflare_queue_limit" }, { status: 422 });
  }
  const sendOptions = { contentType: "json" };
  if (delayMs > 0) sendOptions.delaySeconds = Math.max(1, Math.ceil(delayMs / 1000));
  await queue.send({
    id,
    name: body.name,
    data: body.data ?? {},
    enqueuedAt: new Date().toISOString(),
  }, sendOptions);
  return Response.json({ accepted: true, id, topic });
}

async function handleCentrifugoApi(request, env, path) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  const apiKey = await getSecret(env, "CENTRIFUGO_API_KEY");
  if (!constantTimeEqual(request.headers.get("X-API-Key") || "", apiKey)) {
    return Response.json({ error: { code: 101, message: "unauthorized" } }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const realtime = env.REALTIME.getByName("global");
  if (path === "/api/publish") return Response.json(await realtime.publish(body.channel, body.data));
  if (path === "/api/history_remove") return Response.json(await realtime.historyRemove(body.channel));
  if (path === "/api/unsubscribe") return Response.json(await realtime.unsubscribeUser(body.user, body.channel));
  return Response.json({ error: { code: 103, message: "unsupported realtime API method" } }, { status: 404 });
}

async function processBatch(batch, env, context) {
  if (isStandby(env)) {
    for (const message of batch.messages) message.retry({ delaySeconds: 300 });
    console.info("[Sonalit] Standby mode: queue batch deferred", batch.queue, batch.messages.length);
    return;
  }
  if (!env.DATABASE_URL) {
    for (const message of batch.messages) message.retry({ delaySeconds: 60 });
    return;
  }

  // Queue events need the configured database/secrets/realtime/R2 runtime, not
  // the Express server and its complete route tree. Keep this path deliberately
  // small so a Free-plan CPU budget is spent on the job rather than API startup.
  let processQueueJob;
  try {
    await ensureRuntime(env, context);
    const loaded = await import("../backend/src/workers/cloudflareQueueProcessor.js");
    processQueueJob = loaded.processQueueJob || loaded.default?.processQueueJob;
    if (typeof processQueueJob !== "function") {
      throw new Error("Cloudflare queue processor export is unavailable");
    }
  } catch (error) {
    console.error("[Sonalit] Queue runtime initialization failed", batch.queue, error?.stack || error);
    for (const message of batch.messages) message.retry({ delaySeconds: 60 });
    return;
  }

  for (const message of batch.messages) {
    try {
      await processQueueJob(batch.queue, message.body, env);
      message.ack();
    } catch (error) {
      console.error("[Sonalit] Queue job processing failed", {
        queue: batch.queue,
        messageId: message.id,
        jobName: message.body?.name || null,
        error: String(error?.stack || error?.message || error).slice(0, 2000),
      });
      message.retry({ delaySeconds: Math.min(300, 5 * (2 ** Math.max(0, message.attempts - 1))) });
    }
  }
}

async function scheduled(event, env, ctx) {
  if (isStandby(env) || isCronStandby(env)) {
    console.info("[Sonalit] Queue standby or cron standby: scheduled jobs intentionally paused");
    return;
  }
  if (!env.DATABASE_URL) {
    console.warn("Sonalit scheduled jobs remain paused until DATABASE_URL is configured");
    return;
  }
  const tasks = [];
  const send = (queue, name, data = {}) => queue.send({
    id: crypto.randomUUID(),
    name,
    data,
    enqueuedAt: new Date().toISOString(),
  }, { contentType: "json" });

  if (event.cron === "*/2 * * * *") {
    const now = new Date(event.scheduledTime);
    const minute = now.getUTCMinutes();
    const hour = now.getUTCHours();
    const weekday = now.getUTCDay();

    tasks.push(send(env.DEVICE_QUEUE, "device:heartbeat_check"));
    tasks.push(send(env.DEVICE_QUEUE, "guardian:dms-monitor"));
    if (minute % 10 === 0) {
      tasks.push(send(env.DEVICE_QUEUE, "guardian:command-expiry"));
      tasks.push(send(env.INTELLIGENCE_QUEUE, "system:risk-zone-refresh"));
    }
    if (minute === 0) tasks.push(send(env.INTELLIGENCE_QUEUE, "system:partition-roll"));
    if (minute === 0 && hour % 2 === 0) tasks.push(send(env.INTELLIGENCE_QUEUE, "system:risk-osint"));
    if (hour === 3 && minute === 0) tasks.push(send(env.INTELLIGENCE_QUEUE, "system:partition-archive"));
    if (hour === 3 && minute === 40) tasks.push(send(env.INTELLIGENCE_QUEUE, "system:sync-retention"));
    if (weekday === 0 && hour === 4 && minute === 0) tasks.push(send(env.INTELLIGENCE_QUEUE, "system:gdpr-purge"));
  }
  if (event.cron === "*/15 * * * *") {
    tasks.push(send(env.CONVOY_REPORT_QUEUE, "scheduledRecount"));
    tasks.push(send(env.CONVOY_REPORT_QUEUE, "convoy:eod-finalization"));
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:publication-recovery"));
    tasks.push(send(env.INTELLIGENCE_QUEUE, "system:cds-intelligence-scan"));
    tasks.push(send(env.INTELLIGENCE_QUEUE, "system:sjm-daily-reports"));
    // Client Pulse dispatch is operator-triggered; this generic maintenance cron never emits report emails.
  }
  if (event.cron === "*/30 * * * *") tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:cycle"));
  if (event.cron === "* * * * *") {
    tasks.push(send(env.DEVICE_QUEUE, "guardian:panic-escalation"));
  }
  if (event.cron === "*/5 * * * *") {
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:publication-boundary"));
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:spatial"));
  }
  ctx.waitUntil(Promise.allSettled(tasks).then((results) => {
    for (const result of results) if (result.status === "rejected") console.error("Sonalit scheduled task failed", result.reason);
  }));
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/__internal/r2/")) return handleR2Internal(request, env);
    if (url.pathname.startsWith("/__r2/upload/")) return handleR2Public(request, env, "upload", url.pathname.slice("/__r2/upload/".length));
    if (url.pathname.startsWith("/__r2/download/")) return handleR2Public(request, env, "download", url.pathname.slice("/__r2/download/".length));
    if (url.pathname.startsWith("/__internal/queue/")) {
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      const topic = url.pathname.slice("/__internal/queue/".length).split("/")[0];
      return enqueue(request, env, topic);
    }
    if (url.pathname === "/connection/websocket") {
      return env.REALTIME.getByName("global").fetch(request);
    }
    if (["/api/publish", "/api/history_remove", "/api/unsubscribe"].includes(url.pathname)) {
      return handleCentrifugoApi(request, env, url.pathname);
    }
    if (url.pathname === "/health") {
      if (!env.DATABASE_URL) {
        return Response.json({
          status: "degraded",
          database: "unconfigured",
          redis: "disabled",
          background_jobs: "configured",
          realtime: "not_checked",
          partitions_ok: false,
          reason: "DATABASE_URL secret is required before the API can start",
        }, { status: 503, headers: { "cache-control": "no-store", "x-sonalit-worker-build": WORKER_BUILD_ID } });
      }
      try {
        await ensureApp(env, ctx);
        const apiResponse = await handleAsNodeRequest(API_PORT, new Request("http://sonalit.internal/health"));
        const api = await apiResponse.json().catch(() => ({}));
        const realtimeResponse = await env.REALTIME.getByName("global").fetch(new Request("https://realtime/health"));
        const queueBindingsReady = Object.values(QUEUE_BINDINGS).every((name) => Boolean(env[name]));
        const healthy = apiResponse.ok && api.status === "ok" && api.database === "ok"
          && api.partitions_ok === true && realtimeResponse.ok && queueBindingsReady;
        return Response.json({
          ...api,
          status: healthy ? "ok" : "degraded",
          background_jobs: !queueBindingsReady ? "unavailable" : (isStandby(env) ? "configured_standby" : "configured"),
          realtime: realtimeResponse.ok ? "ok" : "unavailable",
          timestamp: new Date().toISOString(),
        }, { status: healthy ? 200 : 503, headers: { "cache-control": "no-store", "x-sonalit-worker-build": WORKER_BUILD_ID } });
      } catch (error) {
        return Response.json({
          status: "degraded",
          database: "unavailable",
          redis: "disabled",
          background_jobs: "configured",
          realtime: "not_checked",
          error: String(error?.message || error),
          diagnostic_stack: String(error?.stack || "").slice(0, 4000),
        }, { status: 503, headers: { "cache-control": "no-store", "x-sonalit-worker-build": WORKER_BUILD_ID } });
      }
    }
    if (!env.DATABASE_URL) return Response.json({ error: "database_not_configured" }, { status: 503 });
    try {
      await ensureApp(env, ctx);
      return handleAsNodeRequest(API_PORT, request);
    } catch (error) {
      console.error("Sonalit API initialization failed", error);
      return Response.json({ error: "api_initialization_failed", message: String(error?.message || error) }, { status: 503 });
    }
  },

  async queue(batch, env, context) {
    return processBatch(batch, env, context);
  },

  scheduled,
};
