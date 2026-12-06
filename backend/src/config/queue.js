require('dotenv').config();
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
let initialized = false;

function makeVercelQueue(client, topic) {
  return {
    add: async (name, data, options = {}) => {
      const sendOptions = {};
      if (options.jobId) sendOptions.idempotencyKey = `${topic}:${String(options.jobId)}`;
      if (Number.isFinite(options.delay) && options.delay > 0) {
        sendOptions.delaySeconds = Math.ceil(options.delay / 1000);
      }
      if (Number.isFinite(options.retentionSeconds)) sendOptions.retentionSeconds = options.retentionSeconds;
      const result = await client.send(topic, { name, data }, sendOptions);
      return { id: result.messageId || null, name, data };
    },
  };
}

function createQueues() {
  if (initialized) return;
  initialized = true;

  // Vercel replaces the Railway-hosted Redis/BullMQ broker with its managed,
  // durable Queues service. Queue names and job envelopes remain stable so
  // application producers do not need to know which runtime is active.
  if (process.env.VERCEL === '1') {
    const { QueueClient } = require('@vercel/queue');
    const client = new QueueClient();
    gpsQueue = makeVercelQueue(client, 'sonalit-gps');
    alertQueue = makeVercelQueue(client, 'sonalit-alert');
    notificationQueue = makeVercelQueue(client, 'sonalit-notification');
    emailQueue = makeVercelQueue(client, 'sonalit-email');
    convoyReportQueue = makeVercelQueue(client, 'sonalit-convoy-report');
    convoyArchiveQueue = makeVercelQueue(client, 'sonalit-convoy-archive');
    deviceQueue = makeVercelQueue(client, 'sonalit-device');
    knoxQueue = makeVercelQueue(client, 'sonalit-knox');
    logger.info('Vercel Queues client configured for all eight Sonalit job topics');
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
  return { gpsQueue, alertQueue, notificationQueue, emailQueue, convoyReportQueue, convoyArchiveQueue, deviceQueue, knoxQueue };
}

module.exports = { createQueues, getQueues };
