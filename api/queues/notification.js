'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processNotification } = require('../../backend/src/workers/notificationWorker');
module.exports = createConsumer(processNotification);
