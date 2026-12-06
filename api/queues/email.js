'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processEmail } = require('../../backend/src/workers/resendEmailWorker');
module.exports = createConsumer(processEmail);
