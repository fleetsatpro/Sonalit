const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../..');
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8');

describe('Cloudflare queue runtime CPU safety', () => {
  test('queue consumers do not initialize the full Express app or make an internal HTTP round-trip', () => {
    const worker = read('cloudflare/worker.mjs');
    const start = worker.indexOf('async function processBatch');
    const end = worker.indexOf('async function scheduled', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const batch = worker.slice(start, end);
    expect(batch).toContain('await ensureRuntime(env, context)');
    expect(batch).toContain('processQueueJob(batch.queue, message.body, env)');
    expect(batch).toContain('for (const message of batch.messages)');
    expect(batch).not.toContain('ensureApp(');
    expect(batch).not.toContain('handleAsNodeRequest');
  });

  test('queue processors lazy-load each queue family rather than importing all workers at module load', () => {
    const processor = read('backend/src/workers/cloudflareQueueProcessor.js');
    const header = processor.slice(0, processor.indexOf('async function processDeviceJob'));
    expect(header).not.toContain('./worker.intelligence');
    expect(header).not.toContain('../routes/guardian');
    expect(header).not.toContain('./convoyReportWorker');
    expect(header).toContain('../utils/logger');
  });

  test('Cloudflare Spatial Eye defaults to one resumable convoy and one worker at a time', () => {
    const intelligence = read('backend/src/workers/worker.intelligence.js');
    expect(intelligence).toContain('(isCloudflareRuntime ? 1 : 25)');
    expect(intelligence).toContain('(isCloudflareRuntime ? 1 : 3)');
    expect(intelligence).toContain('maxEntitiesPerLayer: isCloudflareRuntime ? 40 : 100');
    expect(intelligence.split('const isCloudflareRuntime =').length - 1).toBe(1);
    expect(intelligence).toContain('INTEL_PUBLICATION_PDF_BATCH||(isCloudflareRuntime ? 1 : 8)');
  });

  test('Cloudflare intelligence queue consumes one message per invocation', () => {
    const wrangler = read('wrangler.toml');
    expect(wrangler).toMatch(/\[\[queues\.consumers\]\]\s*queue = "sonalit-intelligence"\s*max_batch_size = 1/);
  });
});

describe('Resend webhook runtime wiring', () => {
  test('Cloudflare forwards the webhook signing secret to the production verifier', () => {
    const worker = read('cloudflare/worker.mjs');
    expect(worker).toContain('RESEND_WEBHOOK_SECRET: env.RESEND_WEBHOOK_SECRET || ""');
  });

  test('Cloudflare preserves raw request bytes for Svix signature verification', () => {
    const app = read('backend/src/app.js');
    const route = read('backend/src/routes/resendWebhook.js');
    const webhookRouter = read('backend/src/routes/webhooks.js');
    expect(app).toContain('req.rawBody = raw');
    expect(app).toContain('app.use(cloudflareBodyParser)');
    expect(webhookRouter).toContain("router.use('/resend', require('./resendWebhook'))");
    expect(route).toContain('process.env.RESEND_WEBHOOK_SECRET');
    expect(route).toContain('req.rawBody');
    expect(route).toContain('crypto.createHmac');
  });
});

describe('Cloudflare geofence state durability', () => {
  test('geofence transitions use the tenant-scoped Postgres ledger rather than Redis', () => {
    const source = read('backend/src/utils/geofenceEngine.js');
    expect(source).not.toContain("require('../config/redis')");
    expect(source).toContain('pg_advisory_xact_lock(hashtextextended($1, 0))');
    expect(source).toContain('FROM public.geofence_events');
    expect(source).toContain("event_type IN ('enter', 'checkpoint_signin', 'exit')");
    expect(source).toContain('ORDER BY created_at DESC, id DESC');
  });

  test('GPS geofence evaluation starts after its vehicle transaction commits', () => {
    const gps = read('backend/src/workers/gpsWorker.js');
    expect(gps).toContain('const acceptedResult = await withOrg(orgId');
    expect(gps).toContain('if (acceptedResult?.accepted)');
    expect(gps).toContain('await evaluateVehiclePosition(orgId, vehicle_id, null, acceptedResult.convoyId');
  });
});

describe('Cloudflare GPS post-commit behaviour work', () => {
  test('driver behaviour reads and writes happen after the main GPS tenant transaction', () => {
    const gps = read('backend/src/workers/gpsWorker.js');
    expect(gps).toContain('const acceptedResult = await withOrg(orgId');
    expect(gps).toContain('const events = await detectBehaviourEvents(');
    expect(gps).toContain('await storeBehaviourEvents(orgId, events)');
    expect(gps).toContain('FROM public.gps_logs');
  });

  test('idle detection uses the tenant GPS ledger rather than Redis', () => {
    const detector = read('backend/src/utils/behaviourDetector.js');
    expect(detector).not.toContain("require('../config/redis')");
    expect(detector).toContain('FROM public.gps_logs g');
    expect(detector).toContain('MAX(timestamp) AS last_motion_at');
    expect(detector).toContain('MIN(g.timestamp) AS idle_started_at');
  });
});
