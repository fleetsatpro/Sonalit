'use strict';

const { deriveHealthStatus } = require('../src/utils/healthStatus');

describe('deriveHealthStatus', () => {
  test('reports full health only when database, Redis and partitions are healthy', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'ok',
      partitionsOk: true,
    })).toEqual({
      httpStatus: 200,
      status: 'ok',
      database: 'ok',
      backgroundJobs: 'available',
    });
  });

  test('keeps database-backed API available but marks intentional Redis-disabled failover degraded', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'disabled',
      partitionsOk: true,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'disabled',
    });
  });

  test('marks Redis connectivity failures degraded and queue processing unavailable', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'unreachable',
      partitionsOk: true,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'unavailable',
    });
  });

  test('marks partition failures degraded without falsely disabling healthy queues', () => {
    expect(deriveHealthStatus({
      databaseHealthy: true,
      redisStatus: 'ok',
      partitionsOk: false,
    })).toEqual({
      httpStatus: 200,
      status: 'degraded',
      database: 'ok',
      backgroundJobs: 'available',
    });
  });

  test('returns 503 when the primary database is unavailable', () => {
    expect(deriveHealthStatus({
      databaseHealthy: false,
      redisStatus: 'ok',
      partitionsOk: true,
    })).toEqual({
      httpStatus: 503,
      status: 'error',
      database: 'error',
      backgroundJobs: 'unavailable',
    });
  });
});
