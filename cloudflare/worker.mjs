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
    NODE_OPTIONS: "-r ./src/utils/productionRiskIntelligencePatches.cjs",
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
    R2_ACCESS_KEY: env.R2_ACCESS_KEY || "",
    R2_SECRET_KEY: env.R2_SECRET_KEY || "",
    R2_PUBLIC_URL: env.R2_PUBLIC_URL || "",
    R2_PROXY_URL: base ? base + "/__internal/r2" : "",
    R2_PROXY_SECRET: r2ProxySecret,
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
