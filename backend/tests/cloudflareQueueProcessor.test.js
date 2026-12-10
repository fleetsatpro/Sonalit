const mockGlobalQuery = jest.fn();
const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

jest.doMock('../src/config/database.js', () => ({ globalQuery: mockGlobalQuery }));
jest.doMock('../src/utils/logger.js', () => mockLogger);

const {
  dispatchIntelligenceCycle,
  processQueueJob,
} = require('../src/workers/cloudflareQueueProcessor.js');

describe('Cloudflare queue processor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('dispatches each active tenant through bounded batches with an explicit first stage', async () => {
    const rows = Array.from({ length: 101 }, (_, index) => ({ org_id: 'org-' + index }));
    mockGlobalQuery.mockResolvedValueOnce({ rows });
    const sendBatch = jest.fn().mockResolvedValue(undefined);
    const result = await dispatchIntelligenceCycle({ INTELLIGENCE_QUEUE: { sendBatch } });

    expect(result).toEqual({ organizations: 101, dispatched: 101 });
    expect(sendBatch).toHaveBeenCalledTimes(2);
    expect(sendBatch.mock.calls[0][0]).toHaveLength(100);
    expect(sendBatch.mock.calls[1][0]).toHaveLength(1);
    expect(sendBatch.mock.calls[0][0][0].body).toMatchObject({
      name: 'intelligence:tenant-cycle',
      data: { org_id: 'org-0', stage: 'news-mesh', stage_index: 0 },
    });
  });

  test('fails closed when the intelligence queue producer is unavailable', async () => {
    await expect(dispatchIntelligenceCycle({})).rejects.toThrow(
      'Intelligence queue producer is unavailable',
    );
    expect(mockGlobalQuery).not.toHaveBeenCalled();
  });

  test('rejects unknown queue names rather than acknowledging unsupported work', async () => {
    await expect(processQueueJob('unregistered-queue', { name: 'unknown' })).rejects.toThrow(
      'Unknown Sonalit queue: unregistered-queue',
    );
  });
});
