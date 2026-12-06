'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processDeviceJob } = require('../../backend/src/workers/worker.guardian');
module.exports = createConsumer(processDeviceJob);
