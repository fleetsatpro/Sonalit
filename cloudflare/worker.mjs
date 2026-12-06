import { DurableObject } from "cloudflare:workers";

const INACTIVITY_TIMEOUT_MS = 6 * 60 * 60 * 1000;
const API_PORT = 5000;
const CENTRIFUGO_PORT = 8000;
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
  return secretStore(env).getSecret(name);
}

class ContainerProxy extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.starting = undefined;
    this.monitoring = undefined;
    if (ctx.container?.running) {
      void ctx.blockConcurrencyWhile(() =>
        ctx.container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS)
      );
      this.observeExit();
    }
  }

  get port() { throw new Error("Container port not configured"); }
  get instance() { return "lite"; }
  async getContainerEnvironment() { return {}; }
  get entrypoint() { return undefined; }

  async fetch(request) {
    this.starting ??= this.startAndWaitForPort().finally(() => {
      this.starting = undefined;
    });
    await this.starting;

    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    const forwarded = new Request(url, request);
    forwarded.headers.delete("host");
    return this.ctx.container.getTcpPort(this.port).fetch(forwarded);
  }

  async startAndWaitForPort() {
    const container = this.ctx.container;
    if (!container.running) {
      const options = {
        image: container.images.base,
        instance: this.instance,
        enableInternet: true,
        env: await this.getContainerEnvironment(),
      };
      if (this.entrypoint) options.entrypoint = this.entrypoint;
      container.start(options);
    }
    this.observeExit();
    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);

    const port = container.getTcpPort(this.port);
    let lastError;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const response = await port.fetch("http://container/health", {
          signal: AbortSignal.timeout(1000),
        });
        await response.body?.cancel();
        if (response.ok) return;
        lastError = new Error("Health probe returned " + response.status);
      } catch (error) {
        lastError = error;
      }
      await scheduler.wait(200);
    }
    throw new Error("Sonalit container did not become ready on port " + this.port, {
      cause: lastError,
    });
  }

  observeExit() {
    if (this.monitoring) return;
    this.monitoring = this.ctx.container.monitor()
      .then(() => console.log("Sonalit container exited"))
      .catch((error) => console.error("Sonalit container failed", error))
      .finally(() => { this.monitoring = undefined; });
    this.ctx.waitUntil(this.monitoring);
  }
}

async function apiEnvironment(env) {
  const base = env.WORKER_BASE_URL || "";
  const [jwt, queueSecret, centrifugoApiKey, centrifugoTokenSecret, metricsToken, r2ProxySecret] = await Promise.all([
    getSecret(env, "JWT_SECRET"),
    getSecret(env, "QUEUE_INGEST_SECRET"),
    getSecret(env, "CENTRIFUGO_API_KEY"),
    getSecret(env, "CENTRIFUGO_TOKEN_HMAC_SECRET"),
    getSecret(env, "METRICS_TOKEN"),
    getSecret(env, "R2_PROXY_SECRET"),
  ]);
  return {
    NODE_ENV: "production",
    PORT: String(API_PORT),
    NODE_OPTIONS: "-r ./src/utils/productionRiskIntelligencePatches.cjs -r ./src/utils/r2ProxyBootstrap.cjs",
    DATABASE_URL: env.DATABASE_URL || "",
    JWT_SECRET: jwt,
    METRICS_TOKEN: metricsToken,
    CORS_ORIGINS: env.CORS_ORIGINS || "https://sonalit.com,https://www.sonalit.com",
    FRONTEND_URL: env.FRONTEND_URL || "https://sonalit.com",
    SONALIT_STANDBY: env.SONALIT_STANDBY || "true",
    SONALIT_QUEUE_PROVIDER: "cloudflare",
    SONALIT_QUEUE_INGEST_URL: base ? base + "/__internal/queue" : "",
    SONALIT_QUEUE_INGEST_SECRET: queueSecret,
    DISABLE_REDIS: "true",
    ENABLE_INPROCESS_WORKERS: "false",
    CENTRIFUGO_API_URL: base,
    CENTRIFUGO_URL: base,
    CENTRIFUGO_API_KEY: centrifugoApiKey,
    CENTRIFUGO_TOKEN_HMAC_SECRET: centrifugoTokenSecret,
    RESEND_API_KEY: env.RESEND_API_KEY || "",
    RESEND_FROM_EMAIL: env.RESEND_FROM_EMAIL || "",
    RESEND_REPLY_TO: env.RESEND_REPLY_TO || "",
    R2_ACCOUNT_ID: env.R2_ACCOUNT_ID || "",
    R2_BUCKET: env.R2_BUCKET || "sonalit-convoy-photos",
    R2_ACCESS_KEY: env.R2_ACCESS_KEY || "sonalit-r2-proxy",
    R2_SECRET_KEY: env.R2_SECRET_KEY || "proxy-managed-not-a-real-s3-key",
    R2_PUBLIC_URL: env.R2_PUBLIC_URL || "",
    R2_PROXY_URL: base ? base + "/__internal/r2" : "",
    R2_PROXY_SECRET: r2ProxySecret,
    SJM_R2_ACCOUNT_ID: env.R2_ACCOUNT_ID || "",
    SJM_R2_BUCKET: env.SJM_R2_BUCKET || "sonalit-sjm-private-evidence",
    INTEL_ALLOW_FREE_OPEN_WEIGHT: env.INTEL_ALLOW_FREE_OPEN_WEIGHT || "true",
    INTEL_COLLECTION_INTERVAL_MINUTES: env.INTEL_COLLECTION_INTERVAL_MINUTES || "30",
    INTEL_PUBLICATION_DATA_CLASSIFICATION: env.INTEL_PUBLICATION_DATA_CLASSIFICATION || "public",
    AIRHEX_API_KEY: env.AIRHEX_API_KEY || "",
    MAPBOX_TOKEN: env.MAPBOX_TOKEN || "",
    TOMTOM_API_KEY: env.TOMTOM_API_KEY || "",
    TELEGRAM_ENABLE_MTPROTO: "false",
  };
}

export class SonalitApiContainer extends ContainerProxy {
  get port() { return API_PORT; }
  get instance() { return "basic"; }
  async getContainerEnvironment() { return apiEnvironment(this.env); }
}

export class SonalitCentrifugoContainer extends ContainerProxy {
  get port() { return CENTRIFUGO_PORT; }
  get instance() { return "lite"; }
  async getContainerEnvironment() {
    const [apiKey, tokenSecret] = await Promise.all([
      getSecret(this.env, "CENTRIFUGO_API_KEY"),
      getSecret(this.env, "CENTRIFUGO_TOKEN_HMAC_SECRET"),
    ]);
    return {
      CENTRIFUGO_HTTP_API_KEY: apiKey,
      CENTRIFUGO_CLIENT_TOKEN_HMAC_SECRET_KEY: tokenSecret,
      CENTRIFUGO_ALLOWED_ORIGINS: this.env.CENTRIFUGO_ALLOWED_ORIGINS || "https://sonalit.com,https://www.sonalit.com,https://get.sonalit.com",
      PORT: String(CENTRIFUGO_PORT),
    };
  }
}

export class SonalitSecrets extends DurableObject {
  async getSecret(name) {
    if (typeof name !== "string" || !/^[A-Z0-9_]{1,64}$/.test(name)) {
      throw new Error("Invalid Sonalit secret name");
    }
    let value = await this.ctx.storage.get(name);
    if (!value) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
      await this.ctx.storage.put(name, value);
    }
    return value;
  }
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
  if (!["sjm", "convoy"].includes(payload.bucket) || typeof payload.key !== "string" || !payload.key || payload.key.startsWith("/") || payload.key.split("/").includes("..")) return null;
  return payload;
}

function getR2Bucket(env, name) {
  if (name === "sjm") return env.SJM_EVIDENCE;
  if (name === "convoy") return env.CONVOY_PHOTOS;
  return null;
}

function r2CorsHeaders(origin = "https://sonalit.com") {
  const allowed = ["https://sonalit.com", "https://www.sonalit.com", "https://get.sonalit.com"];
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
    if (!["sjm", "convoy"].includes(bucketName)) return Response.json({ error: "bucket_not_allowed" }, { status: 403 });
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
      return Response.json({ url: base.replace(/\\/+$/, "") + "/" + key, expires_at: null });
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
    if (!["sjm", "convoy"].includes(bucketName) || !key || key.length > 1024 || key.startsWith("/") || key.split("/").includes("..")) {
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
      Name: bucketName === "convoy" ? "sonalit-convoy-photos" : "sonalit-sjm-private-evidence",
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
      httpMetadata: { contentType: payload.contentType || contentType || "application/octet-stream", cacheControl: payload.bucket === "sjm" ? "private, no-store" : "public, max-age=31536000, immutable" },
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
  headers.set("content-disposition", 'attachment; filename="' + payload.fileName + '"');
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

async function processBatch(batch, env) {
  const api = env.API_CONTAINER.getByName("primary");
  const secret = await getSecret(env, "QUEUE_INGEST_SECRET");
  for (const message of batch.messages) {
    try {
      const response = await api.fetch(new Request("http://container/internal/queue/process", {
        method: "POST",
        headers: { "content-type": "application/json", "x-sonalit-internal-key": secret },
        body: JSON.stringify({ queue: batch.queue, job: message.body }),
      }));
      if (response.ok) {
        await response.body?.cancel();
        message.ack();
      } else {
        const detail = await response.text().catch(() => "");
        console.error("Sonalit queue job failed", batch.queue, message.id, response.status, detail.slice(0, 500));
        message.retry({ delaySeconds: Math.min(300, 5 * (2 ** Math.max(0, message.attempts - 1))) });
      }
    } catch (error) {
      console.error("Sonalit queue delivery failed", batch.queue, message.id, error);
      message.retry({ delaySeconds: Math.min(300, 5 * (2 ** Math.max(0, message.attempts - 1))) });
    }
  }
}

async function scheduled(event, env, ctx) {
  const tasks = [];
  const send = (queue, name, data = {}) => queue.send({
    id: crypto.randomUUID(),
    name,
    data,
    enqueuedAt: new Date().toISOString(),
  }, { contentType: "json" });

  if (event.cron === "*/2 * * * *") {
    tasks.push(send(env.DEVICE_QUEUE, "device:heartbeat_check"));
  }
  if (event.cron === "*/15 * * * *") {
    tasks.push(send(env.CONVOY_REPORT_QUEUE, "scheduledRecount"));
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:publication-recovery"));
  }
  if (event.cron === "*/30 * * * *") {
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:cycle"));
  }
  if (event.cron === "* * * * *") {
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:spatial"));
    tasks.push(send(env.NOTIFICATION_QUEUE, "client-pulse:run"));
  }
  if (event.cron === "*/5 * * * *") {
    tasks.push(send(env.INTELLIGENCE_QUEUE, "intelligence:publication-boundary"));
    tasks.push(env.API_CONTAINER.getByName("primary").fetch(new Request("http://container/health")));
  }
  const settled = Promise.allSettled(tasks).then((results) => {
    for (const result of results) if (result.status === "rejected") console.error("Sonalit scheduled task failed", result.reason);
  });
  ctx.waitUntil(settled);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/__internal/r2/")) return handleR2Internal(request, env);
    if (url.pathname.startsWith("/__r2/upload/")) return handleR2Public(request, env, "upload", url.pathname.slice("/__r2/upload/".length));
    if (url.pathname.startsWith("/__r2/download/")) return handleR2Public(request, env, "download", url.pathname.slice("/__r2/download/".length));
    if (url.pathname.startsWith("/__internal/queue/")) {
      const topic = url.pathname.slice("/__internal/queue/".length).split("/")[0];
      return enqueue(request, env, topic);
    }

    if (url.pathname === "/health") {
      if (!env.DATABASE_URL) {
        return Response.json({
          status: "degraded",
          database: "unconfigured",
          background_jobs: "configured",
          realtime: "not_checked",
          reason: "DATABASE_URL secret is required before the API can start",
        }, { status: 503, headers: { "cache-control": "no-store" } });
      }
      const [apiResponse, realtimeResponse] = await Promise.all([
        env.API_CONTAINER.getByName("primary").fetch(new Request("http://container/health")),
        env.CENTRIFUGO_CONTAINER.getByName("primary").fetch(new Request("http://container/health")),
      ]);
      const api = await apiResponse.json().catch(() => ({}));
      const realtime = realtimeResponse.ok ? "ok" : "unavailable";
      const queueBindingsReady = Object.values(QUEUE_BINDINGS).every((name) => Boolean(env[name]));
      const status = apiResponse.ok && realtimeResponse.ok && queueBindingsReady ? "ok" : "degraded";
      return Response.json({
        ...api,
        status,
        database: api.database || "unknown",
        background_jobs: queueBindingsReady ? "configured" : "unavailable",
        realtime,
        partitions_ok: api.partitions_ok === true,
        timestamp: new Date().toISOString(),
      }, { status: status === "ok" ? 200 : 503, headers: { "cache-control": "no-store" } });
    }

    if (!env.DATABASE_URL && url.pathname !== "/connection/websocket") {
      return Response.json({ error: "database_not_configured" }, { status: 503 });
    }
    const realtimePath = url.pathname === "/connection/websocket"
      || url.pathname === "/api/publish"
      || url.pathname === "/api/history_remove"
      || url.pathname === "/api/unsubscribe";
    if (realtimePath) return env.CENTRIFUGO_CONTAINER.getByName("primary").fetch(request);
    return env.API_CONTAINER.getByName("primary").fetch(request);
  },

  async queue(batch, env) {
    return processBatch(batch, env);
  },

  scheduled,
};
