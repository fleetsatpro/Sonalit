'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processKnoxJob } = require('../../backend/src/workers/worker.guardian');
module.exports = createConsumer(processKnoxJob);
