'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processGPS } = require('../../backend/src/workers/gpsWorker');
module.exports = createConsumer(processGPS);
