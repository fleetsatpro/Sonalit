require('dotenv').config();
const crypto = require('crypto');
const { Queue } = require('bullmq');
const { getRedis, normalizeRedisUrl } = require('./redis');
const logger = require('../utils/logger');

let gpsQueue = null;
let alertQueue = null;
let notificationQueue = null;
let emailQueue = null;
let convoyReportQueue = null;
let convoyArchiveQueue = null;
let deviceQueue = null;
let knoxQueue = null;
let intelligenceQueue = null;
let initialized = false;

function createCloudflareQueue(topic) {
  const base = String(process.env.SONALIT_QUEUE_INGEST_URL || '').replace(/\/+$/, '');
  const secret = process.env.SONALIT_QUEUE_INGEST_SECRET || '';
  if (!base || !secret) {
    throw new Error('Cloudflare Queues selected but SONALIT_QUEUE_INGEST_URL or SONALIT_QUEUE_INGEST_SECRET is missing');
  }

  return {
    add: async (name, data, options = {}) => {
      if (options.repeat) {
        throw new Error('Repeat jobs are scheduled by Cloudflare Cron and cannot be registered through queue.add');
      }
      const id = options.jobId ? String(options.jobId) : crypto.randomUUID();
      const response = await fetch(`${base}/${topic}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-sonalit-internal-key': secret,
        },
        body: JSON.stringify({
          id,
          name,
          data: data ?? {},
          options: { delay: Number(options.delay || 0) },
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Cloudflare queue enqueue failed topic=${topic} status=${response.status} ${detail.slice(0, 300)}`);
      }
      return { id, name, data: data ?? {}, opts: options };
    },
  };
}

function getConnection() {
  const redis = getRedis();
  if (!redis) return null;
  return { host: redis.options?.host || '127.0.0.1', port: redis.options?.port || 6379, password: redis.options?.password || process.env.REDIS_PASSWORD || undefined };
}

function createQueues() {
  if (initialized) return;
  initialized = true;

  if (process.env.SONALIT_QUEUE_PROVIDER === 'cloudflare') {
    gpsQueue = createCloudflareQueue('gps');
    alertQueue = createCloudflareQueue('alert');
    notificationQueue = createCloudflareQueue('notification');
    emailQueue = createCloudflareQueue('email');
    convoyReportQueue = createCloudflareQueue('convoy-report');
    convoyArchiveQueue = createCloudflareQueue('convoy-archive');
    deviceQueue = createCloudflareQueue('device');
    knoxQueue = createCloudflareQueue('knox');
    intelligenceQueue = createCloudflareQueue('intelligence');
    logger.info('Cloudflare Queues configured: gps, alert, notification, email, convoy-report, convoy-archive, device, knox, intelligence');
    return;
  }

  if (process.env.DISABLE_REDIS === 'true' || !process.env.REDIS_URL) {
    logger.warn('Queues disabled — REDIS_URL not set or DISABLE_REDIS=true');
    return;
  }

  const url = new URL(normalizeRedisUrl(process.env.REDIS_URL));
  const connection = { host: url.hostname, port: parseInt(url.port) || 6379, password: url.password || process.env.REDIS_PASSWORD || undefined };
  const defaultJobOptions = {
    attempts: 5,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: false,
  };
  const onQueueError = (name) => (err) => logger.error(`Queue ${name} error: ${err.message}`);

  gpsQueue = new Queue('gps', { connection, defaultJobOptions });
  gpsQueue.on('error', onQueueError('gps'));
  alertQueue = new Queue('alert', { connection, defaultJobOptions });
  alertQueue.on('error', onQueueError('alert'));
  notificationQueue = new Queue('notification', { connection, defaultJobOptions });
  notificationQueue.on('error', onQueueError('notification'));
  emailQueue = new Queue('email', { connection, defaultJobOptions });
  emailQueue.on('error', onQueueError('email'));
  convoyReportQueue = new Queue('convoyReport', { connection, defaultJobOptions });
  convoyReportQueue.on('error', onQueueError('convoyReport'));
  convoyArchiveQueue = new Queue('convoyArchive', { connection, defaultJobOptions });
  convoyArchiveQueue.on('error', onQueueError('convoyArchive'));
  convoyReportQueue.add('scheduledRecount', {}, {
    repeat: { every: 15 * 60 * 1000 }, jobId: 'scheduledRecount', removeOnComplete: true, removeOnFail: false,
  }).catch((err) => logger.warn(`scheduledRecount repeat registration failed: ${err.message}`));
  deviceQueue = new Queue('device', { connection, defaultJobOptions });
  deviceQueue.on('error', onQueueError('device'));
  knoxQueue = new Queue('knox', { connection, defaultJobOptions });
  knoxQueue.on('error', onQueueError('knox'));
  deviceQueue.add('device:heartbeat_check', {}, {
    repeat: { every: 2 * 60 * 1000 }, jobId: 'device:heartbeat_check', removeOnComplete: true,
  }).catch(err => logger.warn(`heartbeat_check repeat failed: ${err.message}`));
  logger.info('BullMQ queues initialised: gps, alert, notification, email, convoyReport, convoyArchive, device, knox');
}

function getQueues() {
  return { gpsQueue, alertQueue, notificationQueue, emailQueue, convoyReportQueue, convoyArchiveQueue, deviceQueue, knoxQueue, intelligenceQueue };
}

module.exports = { createQueues, getQueues, createCloudflareQueue };
