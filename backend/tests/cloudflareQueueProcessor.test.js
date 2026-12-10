describe('Cloudflare queue processor recovery', () => {
  const mockGlobalQuery = jest.fn();
  const mockCollectForOrg = jest.fn().mockResolvedValue({ inserted: 2 });
  const mockCollectGPS = jest.fn().mockResolvedValue({ accepted: true });
  const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.doMock('../src/config/database', () => ({ globalQuery: mockGlobalQuery, query: jest.fn() }));
    jest.doMock('../src/utils/orgScopedDb', () => ({ withOrg: jest.fn((orgId, callback) => callback({ query: jest.fn() })) }));
    jest.doMock('../src/utils/tenantContext', () => ({ runWithOrgContext: jest.fn((orgId, callback) => callback()) }));
    jest.doMock('../src/utils/logger', () => mockLogger);
    jest.doMock('../src/utils/collectionFabric', () => ({ collectForOrg: mockCollectForOrg }));
    jest.doMock('../src/workers/gpsWorker', () => ({ processGPS: mockCollectGPS }));
  });

  afterEach(() => jest.resetModules());

  test('dispatches one intelligence pipeline per unique active tenant', async () => {
    mockGlobalQuery.mockResolvedValue({ rows: [
      { org_id: '00000000-0000-0000-0000-000000000001' },
      { org_id: '00000000-0000-0000-0000-000000000002' },
      { org_id: '00000000-0000-0000-0000-000000000001' },
    ] });
    const queue = { sendBatch: jest.fn().mockResolvedValue(undefined) };
    const processor = require('../src/workers/cloudflareQueueProcessor');
    await expect(processor.dispatchIntelligenceCycle({ INTELLIGENCE_QUEUE: queue }))
      .resolves.toEqual({ organizations: 2, dispatched: 2 });
    const messages = queue.sendBatch.mock.calls[0][0];
    expect(messages).toHaveLength(2);
    expect(messages.map((m) => m.body.data.org_id)).toEqual([
      '00000000-0000-0000-0000-000000000001',
      '00000000-0000-0000-0000-000000000002',
    ]);
    expect(messages.every((m) => m.body.data.stage === 'news-mesh')).toBe(true);
  });

  test('validates tenant identity and stage before touching collection adapters', async () => {
    const processor = require('../src/workers/cloudflareQueueProcessor');
    await expect(processor.processIntelligenceTenantStage({
      data: { org_id: 'not-a-tenant', stage: 'collection' },
    }, {})).rejects.toThrow('valid org_id');
    await expect(processor.processIntelligenceTenantStage({
      data: { org_id: '00000000-0000-0000-0000-000000000001', stage: 'unknown' },
    }, {})).rejects.toThrow('Unsupported intelligence tenant stage');
    expect(mockCollectForOrg).not.toHaveBeenCalled();
  });

  test('runs the collection stage for its tenant and enqueues only the next tenant stage', async () => {
    const orgId = '00000000-0000-0000-0000-000000000001';
    const queue = { send: jest.fn().mockResolvedValue(undefined) };
    const processor = require('../src/workers/cloudflareQueueProcessor');
    const result = await processor.processIntelligenceTenantStage({
      data: { org_id: orgId, stage: 'collection', stage_index: 1 },
    }, { INTELLIGENCE_QUEUE: queue });
    expect(mockCollectForOrg).toHaveBeenCalledWith(orgId);
    expect(result).toMatchObject({ org_id: orgId, stage: 'collection', next_stage: 'extended', result: { inserted: 2 } });
    expect(queue.send).toHaveBeenCalledWith(expect.objectContaining({
      name: 'intelligence:tenant-cycle',
      data: { org_id: orgId, stage: 'extended', stage_index: 2 },
    }), { contentType: 'json' });
  });

  test('dispatches GPS messages to the GPS worker and rejects malformed envelopes', async () => {
    const processor = require('../src/workers/cloudflareQueueProcessor');
    await expect(processor.processQueueJob('sonalit-gps', {
      id: 'job-1', name: 'gps:ingest', data: { org_id: '00000000-0000-0000-0000-000000000001' },
    })).resolves.toEqual({ accepted: true });
    expect(mockCollectGPS).toHaveBeenCalledWith(expect.objectContaining({ id: 'job-1', name: 'gps:ingest' }));
    await expect(processor.processQueueJob('sonalit-gps', { data: {} })).rejects.toThrow('Invalid queue job envelope');
    await expect(processor.processQueueJob('unknown', { name: 'x' })).rejects.toThrow('Unknown Sonalit queue');
  });
});
