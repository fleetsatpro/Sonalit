'use strict';

function deriveHealthStatus({ databaseHealthy, redisStatus, partitionsOk, realtimeReady }) {
  const redisReady = redisStatus === 'ok';
  return {
    httpStatus: databaseHealthy ? 200 : 503,
    status: !databaseHealthy ? 'error' : partitionsOk && redisReady && realtimeReady ? 'ok' : 'degraded',
    database: databaseHealthy ? 'ok' : 'error',
    backgroundJobs: !databaseHealthy ? 'unavailable' : redisReady ? 'available' : redisStatus === 'disabled' ? 'disabled' : 'unavailable',
    realtime: realtimeReady ? 'available' : 'unavailable',
  };
}

module.exports = { deriveHealthStatus };
