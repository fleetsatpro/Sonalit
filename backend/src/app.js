require("dotenv").config();
const crypto = require("crypto");
const Sentry = require("./instrument");

// ─── Graceful shutdown ────────────────────────────────────────────────────────
// shutdown(code): stop accepting traffic, drain workers, close pool, then exit.
// Hard-exits after 10 s if normal drain takes too long.
let _shuttingDown = false;
function shutdown(code) {
  if (_shuttingDown) return;
  _shuttingDown = true;
  const log = (() => { try { return require("./utils/logger"); } catch (_) { return console; } })();
  log.info(`Shutdown initiated (code=${code})`);

  const hardExit = setTimeout(() => {
    log.error("Hard-exit: drain timeout exceeded 10 s");
    process.exit(code);
  }, 10_000).unref();

  (async () => {
    try {
      if (global._server) global._server.close();
      const workers = global._workers || [];
      await Promise.all(workers.map(w => w.close().catch(() => {})));
      const { pool } = require("./config/database");
      await pool.end().catch(() => {});
      clearTimeout(hardExit);
      process.exit(code);
    } catch (err) {
      log.error("Error during shutdown: " + err.message);
      process.exit(code);
    }
  })();
}

process.on("uncaughtException", (err) => {
  try { require("./utils/logger").fatal({ err }, "uncaughtException"); } catch (_) { console.error("uncaughtException:", err); }
  shutdown(1);
});
process.on("unhandledRejection", (reason) => {
  try { require("./utils/logger").fatal({ reason }, "unhandledRejection"); } catch (_) { console.error("unhandledRejection:", reason); }
  shutdown(1);
});

const express = require("express");
const http = require("http");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");

const logger = require("./utils/logger");
const { errorHandler } = require("./middleware/error");
const responseEnvelope = require("./middleware/responseEnvelope");
const { createQueues } = require("./config/queue");
const { healthCheck: dbHealth, globalQuery: dbQuery } = require("./config/database");
const { healthCheck: redisHealth } = require("./config/redis");
const requestId = require("./middleware/requestId");
const csrf = require("./middleware/csrf");
const { isFenceActive } = require("./utils/runtimeFenceBootstrap");
const isStandbyRuntime = String(process.env.SONALIT_STANDBY || "").toLowerCase() === "true";

if (!process.env.DATABASE_URL) logger.warn("DATABASE_URL not set — set it in Railway so the database works");
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = require("crypto").randomBytes(32).toString("hex");
  logger.warn("JWT_SECRET not set — generated a random one. Set JWT_SECRET in Railway to persist sessions across restarts.");
}

const app = express();
const server = http.createServer(app);
global._server = server;

// ─── Middleware stack (order matters for security) ────────────────────────────
app.use(requestId);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // MapLibre GL fetches raster tiles via fetch()/XHR (not <img> tags), so
      // connect-src — not img-src — is what actually gates tile loading.
      // server.arcgisonline.com (Esri street + satellite tiles) and
      // demotiles.maplibre.org (glyphs), CARTO raster tiles and Cesium's
      // imagery requests are fetched via connect-src, not only img-src.
      connectSrc: ["'self'", "wss://rt.sonalit.io", "https://api.anthropic.com", "https://*.sentry.io", "https://*.openstreetmap.org", "https://basemaps.cartocdn.com", "https://*.basemaps.cartocdn.com", "https://server.arcgisonline.com", "https://services.arcgisonline.com", "https://demotiles.maplibre.org", "https://tiles.openfreemap.org"],
      imgSrc: ["'self'", "data:", "https://*.r2.cloudflarestorage.com", "https://basemaps.cartocdn.com", "https://demotiles.maplibre.org", "https://*.openstreetmap.org", "https://server.arcgisonline.com", "https://services.arcgisonline.com", "https://tiles.openfreemap.org"],
      // Guardian voice notes play back from a blob: URL (fetched audio bytes
      // wrapped in URL.createObjectURL) — without this, mediaSrc falls back
      // to defaultSrc ('self'), which doesn't cover blob:, and playback fails
      // silently (the <audio> element just errors, no console-visible network issue).
      mediaSrc: ["'self'", "blob:"],
      workerSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // Tailwind CSS requires this
      scriptSrc: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true, preload: true },
}));
const configuredCorsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(origin => origin.trim()).filter(Boolean)
  : ['http://localhost:3000', 'http://localhost:5173'];
// Capacitor runs the packaged Android WebView on these fixed local origins.
// Keep the allowlist exact: never use wildcard CORS for authenticated device APIs.
const mobileAppCorsOrigins = ['https://localhost', 'capacitor://localhost'];
const _corsOrigins = [...new Set([...configuredCorsOrigins, ...mobileAppCorsOrigins])];
app.use(cors({ origin: _corsOrigins, credentials: true }));
app.use(cookieParser());

// ── Global IP rate-limit BEFORE body parsing so large-body attacks are blocked
// before consuming memory (T1.8)
app.use(rateLimit({
  windowMs: 900_000, // 15 min
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  skip: (req) => process.env.SONALIT_QUEUE_PROVIDER === "cloudflare" && req.path === "/internal/queue/process",
  message: { error: "Too many requests" },
}));

// Per-route tighter limits mounted on specific paths (T1.8)
const authLoginLimiter = rateLimit({ windowMs: 900_000, max: 10, standardHeaders: true, legacyHeaders: false, validate: { xForwardedForHeader: false }, message: { error: "Too many login attempts" } });
const authRefreshLimiter = rateLimit({ windowMs: 900_000, max: 30, standardHeaders: true, legacyHeaders: false, validate: { xForwardedForHeader: false }, message: { error: "Too many refresh attempts" } });

app.use("/api/v1/auth/login", authLoginLimiter);
app.use("/api/v1/auth/refresh", authRefreshLimiter);

// Cloudflare's Node compatibility layer currently trips iconv-lite's
// CommonJS stream loader when Express lazily loads body-parser. Use a small
// IncomingMessage event-based parser only on Workers; conventional Node hosts
// retain Express/body-parser's full parser implementation.
const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === "true"
  || process.env.RUNTIME_PROVIDER === "cloudflare-workers"
  || process.env.SONALIT_RUNTIME_PROVIDER === "cloudflare-workers";

function cloudflareBodyParser(req, res, next) {
  const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  const isJson = contentType === "application/json" || contentType.endsWith("+json");
  const isForm = contentType === "application/x-www-form-urlencoded";
  if (!isJson && !isForm) return next();

  const extractionPath = req.path === "/api/v1/cds/bookings/extract";
  const limit = extractionPath ? 20 * 1024 * 1024 : 64 * 1024;
  const chunks = [];
  let total = 0;
  let settled = false;
  const fail = (error) => {
    if (settled) return;
    settled = true;
    next(error);
  };
  req.on("data", (chunk) => {
    if (settled) return;
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += part.length;
    if (total > limit) {
      const error = new Error("request entity too large");
      error.status = 413;
      fail(error);
      return;
    }
    chunks.push(part);
  });
  req.on("error", fail);
  req.on("aborted", () => {
    const error = new Error("request aborted");
    error.status = 400;
    fail(error);
  });
  req.on("end", () => {
    if (settled) return;
    settled = true;
    const raw = Buffer.concat(chunks, total);
    req.rawBody = raw;
    try {
      const source = raw.toString("utf8");
      req.body = isJson ? (source.length ? JSON.parse(source) : {}) : Object.fromEntries(new URLSearchParams(source));
      next();
    } catch (error) {
      error.status = 400;
      next(error);
    }
  });
}

// CDS document extraction has a larger body allowance; the general API remains
// capped at 64 KiB. Preserve raw bytes for webhook HMAC verification.
if (isCloudflareRuntime) {
  app.use(cloudflareBodyParser);
  app.use(responseEnvelope);
} else {
  app.use("/api/v1/cds/bookings/extract", express.json({
    limit: "20mb",
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(express.json({
    limit: "64kb",
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(responseEnvelope);
  app.use(express.urlencoded({ extended: true }));
}

// Authenticated internal queue ingress. This route is mounted before CSRF and
// user-session middleware because only the Cloudflare Queue consumer may call it.
app.post("/internal/queue/process", async (req, res) => {
  const configured = String(process.env.SONALIT_QUEUE_INGEST_SECRET || "");
  const supplied = String(req.headers["x-sonalit-internal-key"] || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(configured);
  if (!configured || !a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "internal_queue_auth_required" });
  }
  if (process.env.SONALIT_QUEUE_PROVIDER !== "cloudflare") {
    return res.status(404).json({ error: "queue_transport_not_enabled" });
  }
  const { queue, job } = req.body || {};
  if (typeof queue !== "string" || !job || typeof job.name !== "string") {
    return res.status(400).json({ error: "invalid_queue_job" });
  }
  try {
    const { processQueueJob } = require("./workers/cloudflareQueueProcessor");
    await processQueueJob(queue, job);
    return res.status(204).end();
  } catch (error) {
    logger.error({ queue, jobId: job.id, jobName: job.name, err: error }, "Cloudflare queue job processing failed");
    return res.status(500).json({ error: "queue_job_processing_failed" });
  }
});

app.use(csrf);
app.use(morgan((tokens, req, res) => [
  tokens.method(req, res),
  tokens.url(req, res),
  tokens.status(req, res),
  tokens.res(req, res, "content-length") || "-",
  "-",
  tokens["response-time"](req, res),
  "ms reqId=" + (req.get("x-request-id") || "-"),
].join(" "), { stream: { write: m => logger.info(m.trim()) } }));

// During a Railway zero-downtime replacement, the new deployment boots before
// it is routed. It may answer the platform health probe, but it must not expose
// operational mutations while it is still waiting for the database runtime fence.
app.use((req, res, next) => {
  if (req.path === "/health" || isFenceActive()) return next();
  return res.status(503).json({ status: "warming", error: "runtime handover in progress" });
});

// ─── Health & metrics ─────────────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  try {
    const cloudflareQueues = process.env.SONALIT_QUEUE_PROVIDER === "cloudflare"
      && Boolean(process.env.SONALIT_QUEUE_INGEST_URL)
      && Boolean(process.env.SONALIT_QUEUE_INGEST_SECRET);
    const [db, redis] = await Promise.all([
      dbHealth(),
      cloudflareQueues ? Promise.resolve("replaced_by_cloudflare_queues") : redisHealth(),
    ]);
    let partitions_ok = true;
    try {
      const ph = await dbQuery(`SELECT partitions_ok FROM partition_health WHERE partitions_ok = false LIMIT 1`);
      if (ph.rows.length) partitions_ok = false;
    } catch (_) {}
    const mem = process.memoryUsage();
    if (!db || (!cloudflareQueues && !redis)) {
      return res.status(503).json({
        status: "error",
        database: db ? "ok" : "error",
        redis: cloudflareQueues ? "replaced_by_cloudflare_queues" : redis,
        background_jobs: cloudflareQueues ? "configured" : "disabled",
      });
    }
    const status = partitions_ok ? "ok" : "degraded";
    return res.status(status === "ok" ? 200 : 503).json({
      status,
      database: db ? "ok" : "error",
      redis: cloudflareQueues ? "replaced_by_cloudflare_queues" : redis,
      background_jobs: cloudflareQueues ? "configured" : (redis ? "bullmq" : "disabled"),
      partitions_ok,
      uptime_seconds: Math.floor(process.uptime()),
      version: "2.1.0-enterprise",
      memory: { heap_used_mb: Math.round(mem.heapUsed / 1024 / 1024), heap_total_mb: Math.round(mem.heapTotal / 1024 / 1024), rss_mb: Math.round(mem.rss / 1024 / 1024) },
      node_version: process.version,
      pid: process.pid,
      timestamp: new Date().toISOString(),
    });
  } catch (e) { res.status(503).json({ status: "error", error: e.message }); }
});

function requireMetricsAuth(req, res, next) {
  const configured = String(process.env.METRICS_TOKEN || '');
  if (!configured) {
    return res.status(503).json({ error: 'metrics_auth_not_configured' });
  }
  const header = String(req.headers.authorization || '');
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  const a = Buffer.from(supplied);
  const b = Buffer.from(configured);
  if (!a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'metrics_auth_required' });
  }
  next();
}

app.get("/metrics", requireMetricsAuth, async (req, res) => {
  try {
    const mem = process.memoryUsage();
    const uptime = Math.floor(process.uptime());
    let guardianLines = [];
    try {
      const [devices, panics] = await Promise.all([
        dbQuery("SELECT COUNT(*) AS n FROM guardian_devices WHERE deleted_at IS NULL AND status='active'"),
        dbQuery("SELECT COUNT(*) AS n FROM panic_events WHERE resolved_at IS NULL"),
      ]);
      guardianLines = [
        "# HELP guardian_devices_active Active guardian devices", "# TYPE guardian_devices_active gauge",
        "guardian_devices_active " + devices.rows[0].n,
        "# HELP guardian_panics_active Unresolved panic events", "# TYPE guardian_panics_active gauge",
        "guardian_panics_active " + panics.rows[0].n,
      ];
    } catch (_) {}
    let queueLines = [];
    try {
      const { getQueues } = require("./config/queue");
      const queues = getQueues();
      if (process.env.SONALIT_QUEUE_PROVIDER !== "cloudflare") {
        for (const [name, q] of Object.entries(queues)) {
          if (!q) continue;
          const dead = await q.getFailedCount();
          queueLines.push(
            `# HELP bullmq_dead_jobs Dead jobs in ${name} queue`, `# TYPE bullmq_dead_jobs gauge`,
            `bullmq_dead_jobs{queue="${name}"} ${dead}`
          );
        }
      }    } catch (_) {}
    const lines = [
      "# HELP process_uptime_seconds Process uptime", "# TYPE process_uptime_seconds counter", "process_uptime_seconds " + uptime,
      "# HELP process_heap_used_bytes V8 heap used", "# TYPE process_heap_used_bytes gauge", "process_heap_used_bytes " + mem.heapUsed,
      "# HELP process_rss_bytes Resident set size", "# TYPE process_rss_bytes gauge", "process_rss_bytes " + mem.rss,
      ...guardianLines,
      ...queueLines,
    ];
    res.set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
    res.send(lines.join("\n") + "\n");
  } catch (e) { res.status(500).send("# error: " + e.message); }
});

// ─── Routes ───────────────────────────────────────────────────────────────────
try { app.use("/api/v1/auth", require("./routes/auth")); }
catch (e) { logger.warn("Route failed: auth — " + e.message); }
try { app.use("/api/v1/vehicles", require("./routes/vehicles")); }
catch (e) { logger.warn("Route failed: vehicles — " + e.message); }
try { app.use("/api/v1/convoys", require("./routes/convoys")); }
catch (e) { logger.warn("Route failed: convoys — " + e.message); }
try { app.use("/api/v1/alerts", require("./routes/alerts")); }
catch (e) { logger.warn("Route failed: alerts — " + e.message); }
try { app.use("/api/v1/messages", require("./routes/messages")); }
catch (e) { logger.warn("Route failed: messages — " + e.message); }
try { app.use("/api/v1/analytics", require("./routes/analytics")); }
catch (e) { logger.warn("Route failed: analytics — " + e.message); }
try { app.use("/api/v1/geofences", require("./routes/geofences")); }
catch (e) { logger.warn("Route failed: geofences — " + e.message); }
try { app.use("/api/v1/devices", require("./routes/devices")); }
catch (e) { logger.warn("Route failed: devices — " + e.message); }
try { app.use("/api/v1/incidents", require("./routes/incidents")); }
catch (e) { logger.warn("Route failed: incidents — " + e.message); }
try { app.use("/api/v1/rules", require("./routes/rules")); }
catch (e) { logger.warn("Route failed: rules — " + e.message); }
try { app.use("/api/v1/gps", require("./routes/gps")); }
catch (e) { logger.warn("Route failed: gps — " + e.message); }
try { app.use("/api/v1/sensors", require("./routes/sensors")); }
catch (e) { logger.warn("Route failed: sensors — " + e.message); }
try { app.use("/api/v1/ai", require("./routes/ai")); }
catch (e) { logger.warn("Route failed: ai — " + e.message); }
try { app.use("/api/v1/apikeys", require("./routes/apikeys")); }
catch (e) { logger.warn("Route failed: apikeys — " + e.message); }
try { app.use("/api/v1/reports", require("./routes/reports")); }
catch (e) { logger.warn("Route failed: reports — " + e.message); }
try { app.use("/api/v1/documents", require("./routes/documents")); }
catch (e) { logger.warn("Route failed: documents — " + e.message); }
try { app.use("/api/v1/webhooks", require("./routes/webhooks")); }
catch (e) { logger.warn("Route failed: webhooks — " + e.message); }
try { app.use("/api/v1/guardian", require("./routes/guardian")); }
catch (e) { logger.warn("Route failed: guardian — " + e.message); }
try { app.use("/api/v1/realtime", require("./routes/realtime")); }
catch (e) { logger.warn("Route failed: realtime — " + e.message); }
try { app.use("/api/v1/admin", require("./routes/admin")); }
catch (e) { logger.warn("Route failed: admin — " + e.message); }
try { app.use("/api/v1/fuel", require("./routes/fuel")); }
catch (e) { logger.warn("Route failed: fuel — " + e.message); }
try { app.use("/api/v1/shifts", require("./routes/shifts")); }
catch (e) { logger.warn("Route failed: shifts — " + e.message); }
try { app.use("/api/v1/traffic", require("./routes/traffic")); }
catch (e) { logger.warn("Route failed: traffic — " + e.message); }
try { app.use("/api/v1/spatial", require("./routes/spatial")); }
catch (e) { logger.warn("Route failed: spatial — " + e.message); }
try { app.use("/api/v1/satellites", require("./routes/satellites")); }
catch (e) { logger.warn("Route failed: satellites — " + e.message); }
try { app.use("/api/v1/cctv", require("./routes/cctv")); }
catch (e) { logger.warn("Route failed: cctv — " + e.message); }

// Secure Journey Management: tenant-scoped itinerary, safety gates and reports.
try { app.use("/api/v1/sjm", require("./routes/secureJourneyManagement")); logger.info("Route loaded: /api/v1/sjm"); }
catch (e) { logger.warn("Secure Journey Management route failed: " + e.message); }

// 4D-geofence corridor writes: POST /api/v1/convoys/:id/corridor (the "Plan
// corridor" button) and GET /api/v1/convoys/:id/corridor/deviations. This router
// was written but never mounted, so planning a corridor 404'd. It MUST stay
// after routes/convoys above, which owns GET /:id/corridor (the live per-device
// evaluation the 4D Geofence page reads); this one only serves the paths
// convoys.js does not define.
try { app.use("/api/v1/convoys", require("./routes/corridors")); logger.info("Route loaded: /api/v1/convoys (corridors)"); }
catch (e) { logger.warn("Corridors route failed: " + e.message); }

try { app.use("/api/v1/guardian/cfo", require("./routes/guardianCfo")); logger.info("Route loaded: /api/v1/guardian/cfo"); }
catch (e) { logger.warn("Guardian CFO route failed: " + e.message); }

try { app.use("/api/v1/guardian/convoy", require("./routes/guardianConvoy")); logger.info("Route loaded: /api/v1/guardian/convoy"); }
catch (err) { logger.error("Failed to load route /api/v1/guardian/convoy: " + err.message); }

// Field app auth (device pairing + per-worker PIN). Entirely separate from
// /api/v1/auth — see routes/field.js and middleware/fieldAuth.js.
try { app.use("/api/v1/field", require("./routes/field")); logger.info("Route loaded: /api/v1/field"); }
catch (e) { logger.warn("Field auth route failed: " + e.message); }

try { app.use("/api/v1/telemetry", require("./routes/telemetry")); logger.info("Route loaded: /api/v1/telemetry (legacy Guardian sync compat)"); }
catch (e) { logger.warn("Telemetry compat route failed: " + e.message); }

try { app.use("/api/v1/guardian/convoy", require("./routes/guardianDayPlan")); logger.info("Route loaded: /api/v1/guardian/convoy (day plans)"); }
catch (err) { logger.error("Failed to load route guardianDayPlan: " + err.message); }

try { app.use("/api/v1/gdpr", require("./routes/gdpr")); logger.info("Route loaded: /api/v1/gdpr"); }
catch (e) { logger.warn("GDPR route failed: " + e.message); }

try { app.use("/api/v1/drivers", require("./routes/drivers")); logger.info("Route loaded: /api/v1/drivers"); }
catch (e) { logger.warn("Route failed: drivers — " + e.message); }
try { app.use("/api/v1/shipments", require("./routes/shipments")); logger.info("Route loaded: /api/v1/shipments"); }
catch (e) { logger.warn("Route failed: shipments — " + e.message); }
try { app.use("/api/v1/finance", require("./routes/finance")); logger.info("Route loaded: /api/v1/finance"); }
catch (e) { logger.warn("Route failed: finance — " + e.message); }
try { app.use("/api/v1/maintenance", require("./routes/maintenance")); logger.info("Route loaded: /api/v1/maintenance"); }
catch (e) { logger.warn("Route failed: maintenance — " + e.message); }
try { app.use("/api/v1/riskzones", require("./routes/riskzones")); logger.info("Route loaded: /api/v1/riskzones"); }
catch (e) { logger.warn("Route failed: riskzones — " + e.message); }
try { app.use("/api/v1/field-officers", require("./routes/field-officers")); logger.info("Route loaded: /api/v1/field-officers"); }
catch (e) { logger.warn("Route failed: field-officers — " + e.message); }

try { app.use("/api/v1/guardian", require("./routes/guardian-ops")); logger.info("Route loaded: guardian-ops"); }
catch (e) { logger.warn("guardian-ops route failed: " + e.message); }

try { app.use("/api/v1/guardian", require("./routes/guardian-knox")); logger.info("Route loaded: guardian-knox"); }
catch (e) { logger.warn("guardian-knox route failed: " + e.message); }

try { app.use("/api/v1/response-crew", require("./routes/response-crew")); logger.info("Route loaded: /api/v1/response-crew"); 
  app.use("/api/v1/convoy-resilience", require("./routes/convoyResilience")); logger.info("Route loaded: /api/v1/convoy-resilience"); }
catch (e) { logger.warn("Response crew / convoy resilience route failed: " + e.message); }

try { app.use("/api/v1/convoy-handovers", require("./routes/convoyHandover")); logger.info("Route loaded: /api/v1/convoy-handovers"); }
catch (e) { logger.warn("Convoy handover route failed: " + e.message); }

try { app.use("/api/v1/handover-auth", require("./routes/handoverPin")); logger.info("Route loaded: /api/v1/handover-auth"); }
catch (e) { logger.warn("Handover PIN auth route failed: " + e.message); }

try { app.use("/api/v1/risk", require("./routes/risk")); logger.info("Route loaded: /api/v1/risk"); }
catch (e) { logger.warn("Risk route failed: " + e.message); }

try { app.use("/api/v1/routes", require("./routes/routes")); logger.info("Route loaded: /api/v1/routes"); }
catch (e) { logger.warn("Routes route failed: " + e.message); }

try { app.use("/api/v1/portal/auth", require("./routes/portalAuth")); logger.info("Route loaded: /api/v1/portal/auth"); }
catch(e) { logger.error("Route failed: /api/v1/portal/auth", e); }

try { app.use("/api/v1/portal", require("./routes/portal")); logger.info("Route loaded: /api/v1/portal"); }
catch (e) { logger.warn("Portal route failed: " + e.message); }

try { app.use("/api/v1/dashboard", require("./routes/dashboard")); logger.info("Route loaded: /api/v1/dashboard"); }
catch (e) { logger.warn("Dashboard route failed: " + e.message); }

// Offline replication contract: pull/push/status/device/conflicts.
//
// Mounted BEFORE the legacy no-op below, which answers any path under
// /api/v1/sync and would otherwise shadow every one of these. The stub stays
// as the fall-through so the old frontend/public/sw.js background-sync replay
// (POST /api/v1/sync, no sub-path) keeps getting the response it expects
// instead of a 404 — that service worker ships from a directory outside the
// pnpm workspace and is not ours to change here.
try { app.use("/api/v1/sync", require("./routes/sync")); logger.info("Route loaded: /api/v1/sync"); }
catch (e) { logger.warn("Sync route failed: " + e.message); }

app.use("/api/v1/sync", (req, res) => res.json({ ok: true, processed: 0 }));

// claims.js defines its own routes as /claims, /claims/:id, /incidents/:id/claims
// (not relative to a /claims mount) so it belongs at the API root — mounting it
// under /api/v1/claims would have doubled the path. It must be mounted LAST,
// after every other /api/v1/* router: claims.js applies `router.use(authenticate,
// attachOrgDb)` unconditionally, and because Express matches app.use() mounts by
// path prefix in registration order, mounting this at the bare /api/v1 root
// anywhere earlier made it swallow every request that fell through an
// earlier-mounted router without a matching route (e.g. any /api/v1/guardian/**
// path the base guardian.js router doesn't own, like /guardian/cfo/login) and
// reject it with 401 "Missing or malformed Authorization header" before it
// could ever reach the router that actually owned that path.
// broadcast.js (convoy broadcast + WhatsApp webhook/settings/inbound) defines
// absolute paths (/guardian/whatsapp/webhook, /canned-messages, /settings/whatsapp,
// /convoys/:id/broadcast) so it mounts at the /api/v1 root — but BEFORE claims
// below, whose unconditional authenticate would otherwise 401 the unauthenticated
// webhook. It was previously never mounted at all, so the whole feature (and the
// Meta webhook) was dead. Its own /whatsapp/webhook falls through the earlier
// /api/v1/guardian routers (which don't define it) to here.
// Hybrid Tracking. Two routers on purpose: /track is the public, CSRF-exempt
// driver surface authenticated by opaque QR/session tokens, while /tracking is
// the operator + Guardian management surface behind the normal credential.
// Keeping them apart is what stops a scanned QR from ever reaching fleet data.
try { app.use("/api/v1/track", require("./routes/trackingDriver")); logger.info("Route loaded: /api/v1/track (driver)"); }
catch (e) { logger.warn("Driver tracking route failed: " + e.message); }

// Machine telemetry ingress. Distinct from /track (driver session token) and
// /tracking (operator JWT) because a machine caller has no user and no session:
// its ingest key IS its tenant, which is the only safe place for one. Kept off
// /api/v1/telemetry, which is a legacy Guardian shim.
try { app.use("/api/v1/ingest", require("./routes/telemetryIngest")); logger.info("Route loaded: /api/v1/ingest (telemetry)"); }
catch (e) { logger.warn("Telemetry ingest route failed: " + e.message); }

try { app.use("/api/v1/tracking", require("./routes/tracking")); logger.info("Route loaded: /api/v1/tracking"); }
catch (e) { logger.warn("Tracking route failed: " + e.message); }

try { app.use("/api/v1/cds", require("./routes/cds")); logger.info("Route loaded: /api/v1/cds"); }
catch (e) { logger.warn("CDS route failed: " + e.message); }

// Notifications is a concrete API surface, not a root compatibility route.
// Mount it before /api/v1 root routers so an unmatched root route cannot
// establish a second tenant-authentication context first.
try { app.use("/api/v1/notifications", require("./routes/notifications")); logger.info("Route loaded: /api/v1/notifications"); }
catch (e) { logger.warn("Notifications route failed: " + e.message); }

try { app.use("/api/v1", require("./routes/broadcast")); logger.info("Route loaded: /api/v1 (broadcast/whatsapp)"); }
catch (e) { logger.warn("Broadcast route failed: " + e.message); }

try { app.use("/api/v1", require("./routes/claims")); logger.info("Route loaded: /api/v1 (claims)"); }
catch (e) { logger.warn("Claims route failed: " + e.message); }

// ─── Public APK download page ────────────────────────────────────────────────
// A phone-friendly install page for Sonalit Guardian, reachable from any device
// at /download — no auth, no GitHub. The button hits /api/v1/guardian/apk/download,
// which redirects to the APK on Cloudflare R2 (or a fallback) via APK_REDIRECT_URL.
app.get("/download/apk", (req, res) => res.redirect(302, "/api/v1/guardian/apk/download"));
const { renderDownloadPage, renderDownloadScript } = require("./utils/apkDownloadPage");

app.get("/download/catalog.json", async (req, res) => {
  const { getSonalitApkCatalog, createUnverifiedCatalog } = require("./utils/apkReleaseCatalog");
  try {
    const catalog = await getSonalitApkCatalog({ forceRefresh: req.query.refresh === "1" });
    return res.set("Cache-Control", "no-store").json(catalog);
  } catch (err) {
    logger.warn("Sonalit APK release catalog unavailable: " + (err.message || String(err)));
    return res.set("Cache-Control", "no-store").json(createUnverifiedCatalog());
  }
});

app.get("/download/release.js", (req, res) => res.type("application/javascript").set("Cache-Control", "no-store").send(renderDownloadScript()));
app.get(["/download", "/get"], (req, res) => res.type("html").send(renderDownloadPage()));

// Dedicated download host (get.sonalit.com): serve the install page at the bare
// root so the short link works with no path. Any other host keeps its normal
// behaviour (the API domain's "/" still 404s as before). Railway forwards the
// requested Host, so req.headers.host is the real domain here.
app.get("/", (req, res, next) => {
  const host = String(req.headers.host || "").toLowerCase().split(":")[0];
  const apkHost = (process.env.APK_DOWNLOAD_HOST || "get.sonalit.com").toLowerCase();
  if (host === apkHost || host.startsWith("get.")) return res.type("html").send(renderDownloadPage());
  next();
});

app.use((req, res) => res.status(404).json({ error: req.method + " " + req.path + " not found" }));
if (process.env.SENTRY_DSN) Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

// ─── Cron jobs ────────────────────────────────────────────────────────────────
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  const PARTITION_TABLES = ["gps_logs", "audit_logs", "outbox"];
  async function rollPartitions() {
    for (const t of PARTITION_TABLES) {
      try {
        await dbQuery(`SELECT ensure_future_partitions($1, 3)`, [t]);
        await dbQuery(
          `INSERT INTO partition_health (table_name, checked_at, partitions_ok)
           VALUES ($1, NOW(), true)
           ON CONFLICT (table_name) DO UPDATE SET checked_at = NOW(), partitions_ok = true`,
          [t]
        );
      } catch (err) {
        logger.warn(`Partition roll failed for ${t}: ${err.message}`);
        try {
          await dbQuery(
            `INSERT INTO partition_health (table_name, checked_at, partitions_ok)
             VALUES ($1, NOW(), false)
             ON CONFLICT (table_name) DO UPDATE SET checked_at = NOW(), partitions_ok = false`,
            [t]
          );
        } catch (_) {}
      }
    }
  }
  async function archiveOldPartitions() {
    const { rows } = await dbQuery(`SELECT table_name, retain_months FROM partition_retention`).catch(() => ({ rows: [] }));
    for (const { table_name, retain_months } of rows) {
      try {
        const r = await dbQuery(`SELECT drop_old_partitions($1, $2)`, [table_name, retain_months]);
        const dropped = r.rows[0]?.drop_old_partitions ?? 0;
        if (dropped > 0) logger.info(`Partition archival: dropped ${dropped} old partition(s) for ${table_name}`);
      } catch (err) {
        logger.warn(`Partition archival failed for ${table_name}: ${err.message}`);
      }
    }
  }
  cron.schedule("0 * * * *", () => rollPartitions().catch(err => logger.error("Partition roller error: " + err.message)));
  cron.schedule("0 3 * * *", () => archiveOldPartitions().catch(err => logger.error("Partition archival error: " + err.message)));
  if (!isStandbyRuntime && isFenceActive()) rollPartitions().catch(err => logger.warn("Partition roller startup run: " + err.message));
  logger.info("Partition roller scheduled (hourly, T3.2) + archival (daily 03:00, T6.5)");
} catch (e) { logger.warn("Partition roller not started: " + e.message); }

// T3.7: Photo backfill cron removed — data URI writes are now blocked at the
// boundary and a DB CHECK constraint is in migration 008. Run the backfill
// script manually (node scripts/backfill-base64-photos.js) if legacy rows remain.

if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  cron.schedule("*/15 * * * *", async () => {
    try {
      const { isCfoModuleEnabled } = require("./utils/cfoFlag");
      if (!await isCfoModuleEnabled()) return;
      const { getQueues } = require("./config/queue");
      const { convoyReportQueue } = getQueues();
      if (!convoyReportQueue) return;
      const result = await dbQuery(
        `SELECT cdr.convoy_id, cdr.report_date::text, c.timezone
         FROM convoy_daily_reports cdr JOIN convoys c ON c.id = cdr.convoy_id
         WHERE c.status = 'active' AND c.deleted_at IS NULL
           AND cdr.status IN ('complete', 'partial') AND cdr.pdf_url IS NULL
           AND (cdr.report_date < CURRENT_DATE
             OR (cdr.report_date = CURRENT_DATE
               AND NOW() AT TIME ZONE COALESCE(c.timezone,'UTC') > (cdr.report_date + INTERVAL '1 day')::timestamptz AT TIME ZONE COALESCE(c.timezone,'UTC')))`,
        []
      );
      for (const row of result.rows) {
        await convoyReportQueue.add("generateReport", { convoy_id: row.convoy_id, report_date: row.report_date },
          { jobId: `genReport:${row.convoy_id}:${row.report_date}`, removeOnComplete: { count: 200 } });
      }
      if (result.rows.length) logger.info(`EOD sweep: queued ${result.rows.length} generateReport jobs`);
    } catch (err) { logger.error("EOD finalization sweep error: " + err.message); }
  });
  logger.info("CFO EOD finalization sweep scheduled (*/15 * * * *)");
} catch (e) { logger.warn("CFO EOD sweep not scheduled: " + e.message); }

// Risk Intel: refresh risk_zone_stats (materialized view backing GET /api/v1/risk/zones'
// events/events_24h/week_data columns). Postgres never auto-refreshes materialized views,
// and worker.risk.js — written to do exactly this — was never wired to an actual queue or
// started as a process, so the view (and the dashboard reading it) was frozen at whatever
// it computed on creation. Running it in-process here needs no new worker deployment.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  async function refreshRiskZoneStats() {
    await dbQuery("REFRESH MATERIALIZED VIEW CONCURRENTLY risk_zone_stats");
  }
  cron.schedule("*/10 * * * *", () => refreshRiskZoneStats().catch(err => logger.error("Risk zone stats refresh error: " + err.message)));
  if (!isStandbyRuntime && isFenceActive()) refreshRiskZoneStats().catch(err => logger.warn("Risk zone stats startup refresh: " + err.message));
  logger.info("Risk zone stats refresh scheduled (every 10 min)");
} catch (e) { logger.warn("Risk zone stats refresh not scheduled: " + e.message); }

// Risk Intel OSINT sweep: populates risk_events from real-world sources
// (GDELT, ReliefWeb, Claude web search) instead of only manual admin
// entries — see backend/src/utils/riskOsint.js for source details.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  const { runOsintSweep } = require("./utils/riskOsint");
  cron.schedule("0 */2 * * *", () => runOsintSweep().catch(err => logger.error("Risk Intel OSINT sweep error: " + err.message)));
  if (!isStandbyRuntime && isFenceActive()) runOsintSweep().catch(err => logger.warn("Risk Intel OSINT startup sweep: " + err.message));
  logger.info("Risk Intel OSINT sweep scheduled (every 2 hours)");
} catch (e) { logger.warn("Risk Intel OSINT sweep not scheduled: " + e.message); }



// Intelligence Collection Fabric: durable, source-aware ingestion into intel_observations.
// Adapters are independently optional and activate only when configured credentials/sources exist.
// Failures are isolated per provider so one upstream cannot stop the intelligence pipeline.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  const { runCollectionFabric } = require("./utils/collectionFabric");
  cron.schedule("*/30 * * * *", () => runCollectionFabric().catch(err => logger.error("Intelligence Collection Fabric error: " + err.message)));
  if (!isStandbyRuntime && isFenceActive()) runCollectionFabric().catch(err => logger.warn("Intelligence Collection Fabric startup run: " + err.message));
  logger.info("Intelligence Collection Fabric scheduled (every 30 minutes)");
} catch (e) { logger.warn("Intelligence Collection Fabric not scheduled: " + e.message); }

// BL-010: GDPR scheduled purge — weekly at 04:00 UTC Sunday
// Executes pending erasure requests older than 30 days.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  cron.schedule("0 4 * * 0", async () => {
    try {
      const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const pending = await dbQuery(
        `SELECT id FROM users WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at < $1 LIMIT 100`,
        [cutoff]
      );
      for (const { id } of pending.rows) {
        await dbQuery(
          `UPDATE users SET
             email = 'deleted-' || id || '@purged.invalid',
             name  = '[deleted]',
             deletion_requested_at = NULL,
             deleted_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL`,
          [id]
        );
        await dbQuery(`SELECT public.sonalit_revoke_user_refresh_tokens($1)`, [id]);
        logger.info(`GDPR purge: anonymised user ${id}`);
      }
      if (pending.rows.length) logger.info(`GDPR weekly purge: processed ${pending.rows.length} user(s)`);
    } catch (err) { logger.error("GDPR purge cron error: " + err.message); }
  });
  logger.info("GDPR weekly purge scheduled (Sundays 04:00 UTC, BL-010)");
} catch (e) { logger.warn("GDPR purge cron not started: " + e.message); }

// Sync retention — the change log is a cursor index, not a record, and grows by
// one row per write to a replicated entity. Nightly at 03:40 UTC, offset from
// the 03:00 partition archival so the two are not competing for the same locks.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  const { runRetention } = require("./sync/retention");
  cron.schedule("40 3 * * *", () => {
    runRetention().catch(err => logger.error("Sync retention error: " + err.message));
  });
  logger.info("Sync retention scheduled (daily 03:40 UTC)");
} catch (e) { logger.warn("Sync retention cron not started: " + e.message); }

// SJM scheduled report generation is opt-in and generation-only. The allowlist is
// explicit because this legacy backend has no authoritative organisation registry;
// discovering tenants via global business-table queries would breach RLS boundaries.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime) {
  try {
    const { startSjmDailyReportScheduler } = require('./services/sjmDailyReportScheduler');
    startSjmDailyReportScheduler({isActive:()=>!isStandbyRuntime&&isFenceActive()});
  } catch (e) { logger.warn('SJM scheduled report generation not started: '+e.message); }
}

// CDS Operations Intelligence: Groq/Llama scans live operational data every 15 min
// and writes alerts for overdue trips, stalled bookings, capacity gaps, etc.
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test' && !isCloudflareRuntime)
try {
  const cron = require("node-cron");
  const { runIntelligenceScan } = require("./utils/cdsIntelligence");
  cron.schedule("*/15 * * * *", async () => {
    try {
      const { rows } = await dbQuery(
        `SELECT org_id FROM public.sonalit_list_active_cds_org_ids() LIMIT 50`
      );
      for (const { org_id } of rows) {
        await runIntelligenceScan(dbQuery, org_id);
      }
    } catch (err) { logger.error("CDS intelligence scan error: " + err.message); }
  });
  logger.info("CDS operations intelligence scheduled (*/15 * * * *)");
} catch (e) { logger.warn("CDS intelligence scan not scheduled: " + e.message); }

// ─── Start server ─────────────────────────────────────────────────────────────
// GENERATE_OPENAPI=1 skips server.listen so the script can introspect routes safely
// NODE_ENV=test skips listen/queues/cron so integration tests don't collide on port 5000
if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test') {
  const PORT = parseInt(process.env.PORT) || 5000;
  createQueues();
  server.listen(PORT, () => {
    logger.info("FleetOps Enterprise v2.1 running on port " + PORT + " [" + (process.env.NODE_ENV || "development") + "]");
    // Startup schema check — every column touched by POST /auth/login
    dbQuery(`
      SELECT
        (SELECT COUNT(*) FROM information_schema.tables
          WHERE table_name = 'refresh_tokens') AS has_refresh_tokens,
        (SELECT COUNT(*) FROM information_schema.tables
          WHERE table_name = 'partition_health') AS has_partition_health,
        (SELECT COUNT(*) FROM information_schema.routines
          WHERE routine_name = 'ensure_future_partitions') AS has_partition_fn,
        (SELECT COUNT(*) FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'org_id') AS has_org_id,
        (SELECT COUNT(*) FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'status') AS has_status,
        (SELECT COUNT(*) FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'deleted_at') AS has_deleted_at,
        (SELECT COUNT(*) FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'password_hash') AS has_password_hash,
        (SELECT COUNT(*) FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'deletion_requested_at') AS has_deletion_requested_at
    `).then(r => {
      const c = r.rows[0];
      const missing = [];
      if (c.has_refresh_tokens    === '0') missing.push('refresh_tokens TABLE');
      if (c.has_partition_health  === '0') missing.push('partition_health TABLE');
      if (c.has_partition_fn      === '0') missing.push('ensure_future_partitions FUNCTION');
      if (c.has_org_id            === '0') missing.push('users.org_id');
      if (c.has_status            === '0') missing.push('users.status');
      if (c.has_deleted_at        === '0') missing.push('users.deleted_at');
      if (c.has_password_hash     === '0') missing.push('users.password_hash');
      if (c.has_deletion_requested_at === '0') missing.push('users.deletion_requested_at (GDPR cron)');
      if (missing.length) {
        logger.error('SCHEMA MISSING — login will 500: ' + missing.join(', '));
      } else {
        logger.info('Schema check OK: all login-critical objects present');
      }
    }).catch(e => logger.warn('Startup schema check failed: ' + e.message));
  });
}

if (!process.env.GENERATE_OPENAPI && !isStandbyRuntime && isFenceActive() && typeof dbQuery === 'function')
  dbQuery(
    `INSERT INTO guardian_config (key, value_int, updated_at) VALUES ('cfo_module_enabled', 1, NOW())
     ON CONFLICT (key) DO UPDATE SET value_int = 1, updated_at = NOW()`
  ).then(() => logger.info("CFO module enabled in DB")).catch(e => logger.warn("CFO module DB flag skipped: " + e.message));

// ─── Workers (in-process only when ENABLE_INPROCESS_WORKERS=true, T3.1) ──────
// In production, workers run as separate processes via worker.*.js entrypoints.
if (!isStandbyRuntime && isFenceActive() && process.env.ENABLE_INPROCESS_WORKERS === "true" && process.env.REDIS_URL && process.env.DISABLE_REDIS !== "true") {
  try {
    const { startGPSWorker } = require("./workers/gpsWorker");
    const { startAlertWorker } = require("./workers/alertWorker");
    const { startNotificationWorker } = require("./workers/notificationWorker");
    const { startConvoyReportWorker } = require("./workers/convoyReportWorker");
    const workers = [startGPSWorker(), startAlertWorker(), startNotificationWorker(), ...startConvoyReportWorker()];
    try {
      const { startGuardianWorkers } = require("./workers/worker.guardian");
      const guardianWorkers = startGuardianWorkers();
      workers.push(...guardianWorkers);
    } catch(e) { logger.warn("Guardian workers not started: " + e.message); }
    global._workers = workers;
    logger.info(`Workers started in-process: ${workers.length} active`);
  } catch (e) {
    logger.warn("Worker startup failed: " + e.message + " — continuing without workers");
  }
} else if (process.env.NODE_ENV !== 'test' && !process.env.GENERATE_OPENAPI && (!process.env.ENABLE_INPROCESS_WORKERS || process.env.ENABLE_INPROCESS_WORKERS !== "true")) {
  logger.info("Workers not started in-process — run standalone worker processes (T3.1)");
}

// ─── Convoy report worker — default-on, independent of the gate above ───────
// Runtime deployment descriptors are maintained separately from application startup; 
// Dockerfile) all deploy a single `npm start` service with no separate
// worker process/service defined anywhere. That means the convoyReport
// BullMQ queue's jobs (checkProgress, generateReport, scheduledRecount) were
// never being consumed at all in that topology — CFO photo uploads worked
// (they write synchronously) and convoy_daily_reports.status correctly
// advanced to 'complete', but it never advanced to 'generated' and pdf_url
// never populated, because that step only happens inside this worker.
//
// Unlike the GPS/alert/notification/guardian workers above (higher-frequency
// or heavier workloads the original design deliberately isolated), this one
// is bursty and lightweight — PDF generation uses pdfkit (no headless
// browser, no image embedding), triggered only on photo upload or an explicit
// regenerate click. Safe to run in the same process by default so a stock
// single-service deploy actually finishes report generation without any
// Railway dashboard changes. Opt out with DISABLE_INPROCESS_CONVOY_REPORT_WORKER=true
// once/if a dedicated worker service is deployed (npm run start:worker:report).
if (
  !isStandbyRuntime &&
  isFenceActive() &&
  !global._workers?.length &&
  process.env.REDIS_URL &&
  process.env.DISABLE_REDIS !== "true" &&
  process.env.DISABLE_INPROCESS_CONVOY_REPORT_WORKER !== "true" &&
  process.env.NODE_ENV !== 'test' &&
  !process.env.GENERATE_OPENAPI
) {
  try {
    const { startConvoyReportWorker } = require("./workers/convoyReportWorker");
    global._workers = [...(global._workers || []), ...startConvoyReportWorker()];
    logger.info("Convoy report worker started in-process (default-on; set DISABLE_INPROCESS_CONVOY_REPORT_WORKER=true to opt out)");
  } catch (e) {
    logger.warn("Convoy report worker startup failed: " + e.message + " — reports will not auto-generate");
  }
}

process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));

module.exports = { app, server };
