'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { handleGenerateArchive } = require('../../backend/src/workers/convoyReportWorker');
module.exports = createConsumer(async (job) => {
  if (job.name !== 'generateArchive') throw new Error(`Unsupported convoy archive job: ${job.name}`);
  return handleGenerateArchive(job.data);
});
