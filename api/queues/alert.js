'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { processAlert } = require('../../backend/src/workers/alertWorker');
const logger = require('../../backend/src/utils/logger');
module.exports = createConsumer(async (job) => {
  if (job.name === 'alert:battery_low') {
    const { device_id, battery_pct, org_id } = job.data;
    logger.info(`Battery low alert: device ${device_id} at ${battery_pct}% for org ${org_id}`);
    return;
  }
  return processAlert(job);
});
