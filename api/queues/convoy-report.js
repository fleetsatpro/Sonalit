'use strict';
const { createConsumer } = require('../../backend/src/queue-consumers/handler');
const { handleCheckProgress, handleGenerateReport, handleScheduledRecount } = require('../../backend/src/workers/convoyReportWorker');
module.exports = createConsumer(async (job) => {
  if (job.name === 'checkProgress') return handleCheckProgress(job.data);
  if (job.name === 'generateReport') return handleGenerateReport(job.data);
  if (job.name === 'scheduledRecount') return handleScheduledRecount();
  throw new Error(`Unsupported convoy report job: ${job.name}`);
});
