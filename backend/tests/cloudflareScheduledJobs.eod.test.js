'use strict';

const mockGlobalQuery = jest.fn();
const mockWithOrg = jest.fn();
const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
const mockIsCfoModuleEnabled = jest.fn();
const mockGetQueues = jest.fn();

jest.mock('../src/config/database', () => ({ globalQuery: (...args) => mockGlobalQuery(...args) }));
jest.mock('../src/utils/orgScopedDb', () => ({ withOrg: (...args) => mockWithOrg(...args) }));
jest.mock('../src/utils/logger', () => mockLogger);
jest.mock('../src/utils/cfoFlag', () => ({ isCfoModuleEnabled: (...args) => mockIsCfoModuleEnabled(...args) }));
jest.mock('../src/config/queue', () => ({ getQueues: (...args) => mockGetQueues(...args) }));

const { processQueueJob } = require('../src/workers/cloudflareQueueProcessor');

describe('Cloudflare CFO EOD report dispatch', () => {
  const orgId = '11111111-1111-4111-8111-111111111111';
  const convoyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const reportDate = '2026-12-13';
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    mockIsCfoModuleEnabled.mockResolvedValue(true);
    mockGlobalQuery.mockResolvedValue({ rows: [{ org_id: orgId }] });
    mockWithOrg.mockImplementation(async (_org, callback) => callback({ query: jest.fn().mockResolvedValue({
      rows: [{ convoy_id: convoyId, report_date: reportDate, timezone: 'Africa/Nairobi' }],
    }) }));
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('Cloudflare sends EOD reports through the native CONVOY_REPORT_QUEUE binding', async () => {
    process.env.SONALIT_RUNTIME_PLATFORM = 'cloudflare';
    process.env.DISABLE_REDIS = 'true';
    delete process.env.REDIS_URL;
    const send = jest.fn().mockResolvedValue(undefined);
    const env = { CONVOY_REPORT_QUEUE: { send } };

    await processQueueJob('sonalit-convoy-report', {
      name: 'convoy:eod-finalization',
      data: {},
    }, env);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      id: `genReport:${orgId}:${convoyId}:${reportDate}`,
      name: 'generateReport',
      data: { convoy_id: convoyId, report_date: reportDate },
      enqueuedAt: expect.any(String),
    }), { contentType: 'json' });
    expect(mockGetQueues).not.toHaveBeenCalled();
    expect(mockWithOrg).toHaveBeenCalledWith(orgId, expect.any(Function));
  });

  test('Node deployments retain BullMQ EOD report dispatch', async () => {
    delete process.env.SONALIT_RUNTIME_PLATFORM;
    delete process.env.CLOUDFLARE_WORKERS;
    delete process.env.RUNTIME_PROVIDER;
    const add = jest.fn().mockResolvedValue(undefined);
    mockGetQueues.mockReturnValue({ convoyReportQueue: { add } });

    await processQueueJob('sonalit-convoy-report', {
      name: 'convoy:eod-finalization',
      data: {},
    }, {});

    expect(add).toHaveBeenCalledWith(
      'generateReport',
      { convoy_id: convoyId, report_date: reportDate },
      { jobId: `genReport:${orgId}:${convoyId}:${reportDate}`, removeOnComplete: { count: 200 } },
    );
    expect(mockGetQueues).toHaveBeenCalledTimes(1);
  });

  test('Cloudflare queue absence is reported without falling back to BullMQ', async () => {
    process.env.SONALIT_RUNTIME_PLATFORM = 'cloudflare';
    await expect(processQueueJob('sonalit-convoy-report', {
      name: 'convoy:eod-finalization',
      data: {},
    }, {})).resolves.toMatchObject({ skipped: true, reason: 'cloudflare_convoy_report_queue_unavailable', queued: 0 });
    expect(mockGetQueues).not.toHaveBeenCalled();
    expect(mockGlobalQuery).not.toHaveBeenCalled();
  });
});
