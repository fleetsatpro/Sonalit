'use strict';

const { QueueClient } = require('@vercel/queue');
const { createQueues } = require('../config/queue');
const logger = require('../utils/logger');

// Queue consumers run as independent Vercel Functions. They use the same
// processor modules as the legacy BullMQ workers, preserving business rules.
createQueues();
const client = new QueueClient();

function createConsumer(processor) {
  return client.handleNodeCallback(async (message, metadata) => {
    if (!message || typeof message !== 'object' || !message.name) {
      throw new Error('Invalid Sonalit queue envelope');
    }
    const job = {
      id: metadata.messageId,
      name: message.name,
      data: message.data ?? {},
    };
    logger.info(`Managed queue delivery: topic=${metadata.topicName} job=${job.name} id=${job.id} delivery=${metadata.deliveryCount}`);
    await processor(job, metadata);
  }, {
    visibilityTimeoutSeconds: 300,
    retry: (_error, metadata) => ({
      afterSeconds: Math.min(300, 5 * (2 ** Math.min(6, Math.max(0, metadata.deliveryCount - 1)))),
    }),
  });
}

module.exports = { createConsumer };
