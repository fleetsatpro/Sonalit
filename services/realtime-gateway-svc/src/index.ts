import './otel.js';
import Fastify from 'fastify';
import { StringCodec, type JetStreamClient } from 'nats';
import { config } from './config.js';
import { connectNats, getJs, getNc, closeNats, isNatsReady, AckPolicy, DeliverPolicy } from './nats.js';
import pino from 'pino';

const log = pino({ level: config.LOG_LEVEL });
const sc = StringCodec();

async function publishToCentrifugo(channel: string, data: unknown): Promise<void> {
  const res = await fetch(`${config.CENTRIFUGO_API_URL}/api/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `apikey ${config.CENTRIFUGO_API_KEY}`,
    },
    body: JSON.stringify({ channel, data }),
    signal: AbortSignal.timeout(5_000),
  });
  let payload: { error?: { code?: number; message?: string } } | null = null;
  try {
    payload = await res.json() as { error?: { code?: number; message?: string } };
  } catch {
    // A successful HTTP response must still have a valid Centrifugo response body.
  }
  if (!res.ok || !payload || payload.error) {
    const detail = payload?.error
      ? `Centrifugo error ${payload.error.code ?? 'unknown'}: ${payload.error.message ?? 'unknown error'}`
      : 'invalid or missing Centrifugo response';
    throw new Error(`Publish to channel ${channel} failed (HTTP ${res.status}): ${detail}`);
  }
}

async function startTelemetryConsumer(js: JetStreamClient): Promise<void> {
  const consumer = await js.consumers.get('TELEMETRY', 'realtime-telemetry');
  const messages = await consumer.consume();
  log.info('Telemetry consumer started');
  void (async () => {
    for await (const msg of messages) {
      try {
        const fix = JSON.parse(sc.decode(msg.data)) as { org_id: string; device_id: string };
        await publishToCentrifugo(`org:${fix.org_id}:telemetry`, fix);
        msg.ack();
      } catch (err) {
        log.warn({ err }, 'Telemetry fan-out error');
        msg.nak();
      }
    }
  })();
}

async function startEventsConsumer(js: JetStreamClient): Promise<void> {
  const consumer = await js.consumers.get('EVENTS', 'realtime-events');
  const messages = await consumer.consume();
  log.info('Events consumer started');
  void (async () => {
    for await (const msg of messages) {
      try {
        const event = JSON.parse(sc.decode(msg.data)) as { org_id: string; type?: string };
        const channel = event.type === 'panic'
          ? `org:${event.org_id}:panic`
          : `org:${event.org_id}:events`;
        await publishToCentrifugo(channel, event);
        msg.ack();
      } catch (err) {
        log.warn({ err }, 'Events fan-out error');
        msg.nak();
      }
    }
  })();
}

async function startConvoyConsumer(js: JetStreamClient): Promise<void> {
  const consumer = await js.consumers.get('CONVOY', 'realtime-convoy');
  const messages = await consumer.consume();
  log.info('Convoy consumer started');
  void (async () => {
    for await (const msg of messages) {
      try {
        const update = JSON.parse(sc.decode(msg.data)) as { org_id: string };
        await publishToCentrifugo(`org:${update.org_id}:convoy`, update);
        msg.ack();
      } catch (err) {
        log.warn({ err }, 'Convoy fan-out error');
        msg.nak();
      }
    }
  })();
}

async function ensureConsumers(js: JetStreamClient): Promise<void> {
  const jsm = await getNc().jetstreamManager();

  const ensureDurable = async (stream: string, name: string, filterSubject: string): Promise<void> => {
    try {
      await jsm.consumers.info(stream, name);
      return;
    } catch {
      // Create only when the durable is absent. If creation fails, fail startup
      // rather than masking permissions, connectivity, or configuration errors.
    }
    await jsm.consumers.add(stream, {
      durable_name: name,
      ack_policy: AckPolicy.Explicit,
      deliver_policy: DeliverPolicy.New,
      filter_subject: filterSubject,
    });
  };

  await ensureDurable('TELEMETRY', 'realtime-telemetry', 'telemetry.gps.>');
  await ensureDurable('EVENTS', 'realtime-events', 'events.>');
  await ensureDurable('CONVOY', 'realtime-convoy', 'convoy.updated.*');

  await startTelemetryConsumer(js);
  await startEventsConsumer(js);
  await startConvoyConsumer(js);
}

async function start(): Promise<void> {
  await connectNats();
  const js = getJs();
  await ensureConsumers(js);

  const app = Fastify({ logger: { level: config.LOG_LEVEL } });

  app.get('/healthz', async (_req, reply) => {
    const natsReady = await isNatsReady();
    if (!natsReady) {
      return reply.code(503).send({ status: 'degraded', service: 'realtime-gateway-svc', dependencies: { nats: 'unavailable' } });
    }
    return reply.send({ status: 'ok', service: 'realtime-gateway-svc', dependencies: { nats: 'connected' } });
  });

  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  log.info({ port: config.PORT }, 'realtime-gateway-svc listening');

  const shutdown = async (signal: string): Promise<void> => {
    log.info({ signal }, 'Graceful shutdown initiated');
    await app.close();
    await closeNats();
    process.exit(0);
  };

  process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
  process.once('SIGINT', () => { void shutdown('SIGINT'); });
}

start().catch((err: Error) => {
  process.stderr.write(`Fatal startup error: ${err.message}\n`);
  process.exit(1);
});
