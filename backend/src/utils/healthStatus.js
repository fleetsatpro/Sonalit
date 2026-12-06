'use strict';

function deriveHealthStatus({ databaseHealthy, redisStatus, partitionsOk }) {
  const redisReady = redisStatus === 'ok';
  return {
    httpStatus: databaseHealthy ? 200 : 503,
    status: !databaseHealthy ? 'error' : partitionsOk && redisReady ? 'ok' : 'degraded',
    database: databaseHealthy ? 'ok' : 'error',
    backgroundJobs: !databaseHealthy ? 'unavailable' : redisReady ? 'available' : redisStatus === 'disabled' ? 'disabled' : 'unavailable',
  };
}

module.exports = { deriveHealthStatus };
