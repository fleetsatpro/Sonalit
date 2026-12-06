'use strict';

const { deriveHealthStatus } = require('../src/utils/healthStatus');

describe('deriveHealthStatus', () => {
  test('reports full health only when database, Redis, partitions and realtime are healthy', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'ok',
      partitionsOk: true,
      realtimeReady: true,
    })).toEqual({
      httpStatus: 200,
      status: 'ok',
      database: 'ok',
      backgroundJobs: 'available',
      realtime: 'available',
    });
  });

  test('keeps database-backed API available but marks intentional Redis-disabled failover degraded', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'disabled',
      partitionsOk: true,
      realtimeReady: true,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'disabled',
      realtime: 'available',
    });
  });

  test('marks Redis connectivity failures degraded and queue processing unavailable', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'unreachable',
      partitionsOk: true,
      realtimeReady: true,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'unavailable',
      realtime: 'available',
    });
  });

  test('marks partition failures degraded without falsely disabling healthy queues', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'ok',
      partitionsOk: false,
      realtimeReady: true,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'available',
      realtime: 'available',
    });
  });

  test('marks realtime unavailable when endpoint or credentials are absent', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'ok',
      partitionsOk: true,
      realtimeReady: false,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'available',
      realtime: 'unavailable',
    });
  });

  test('returns 503 when the primary database is unavailable', () => {
    expect(deriveHealthStatus({
      databaseHealthy: false,
      redisStatus: 'ok',
      partitionsOk: true,
      realtimeReady: true,
    })).toEqual({
      httpStatus: 503,
      status: 'error',
      database: 'error',
      backgroundJobs: 'unavailable',
      realtime: 'available',
    });
  });
});
