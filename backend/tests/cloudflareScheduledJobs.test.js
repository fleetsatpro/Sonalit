const mockGlobalQuery = jest.fn();
const mockWithOrg = jest.fn();
const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

jest.doMock('../src/config/database.js', () => ({ globalQuery: mockGlobalQuery }));
jest.doMock('../src/utils/orgScopedDb.js', () => ({ withOrg: mockWithOrg }));
jest.doMock('../src/utils/logger.js', () => mockLogger);

const {
  runPartitionRoll,
  runPartitionArchive,
  runRiskZoneStatsRefresh,
  runSjmDailyReports,
} = require('../src/workers/cloudflareScheduledJobs.js');

describe('Cloudflare scheduled-job handlers', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns the partition-roll database result and reports failed partitions', async () => {
    const summary = { rolled: 4, failed_tables: ['intel_observations_2024'] };
    mockGlobalQuery.mockResolvedValueOnce({ rows: [{ result: summary }] });
    await expect(runPartitionRoll()).resolves.toBe(summary);
    expect(mockGlobalQuery).toHaveBeenCalledWith(
      'SELECT public.sonalit_cf_run_partition_roll() AS result',
    );
    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Partition roll failed for: intel_observations_2024',
    );
  });

  test('returns archive and risk-zone refresh results without inventing success', async () => {
    const archive = { archived: 2, failed_tables: [] };
    const risk = { refreshed: true, zones: 14 };
    mockGlobalQuery
      .mockResolvedValueOnce({ rows: [{ result: archive }] })
      .mockResolvedValueOnce({ rows: [{ result: risk }] });
    await expect(runPartitionArchive()).resolves.toBe(archive);
    await expect(runRiskZoneStatsRefresh()).resolves.toBe(risk);
  });

  test('keeps SJM scheduled reports disabled unless explicit organisation IDs are configured', async () => {
    const previous = process.env.SJM_REPORT_SCHEDULER_ORG_IDS;
    process.env.SJM_REPORT_SCHEDULER_ORG_IDS = '';
    try {
      await expect(runSjmDailyReports()).resolves.toEqual({
        organisations: 0,
        generated: 0,
        skipped: 0,
        errors: 0,
        disabled: true,
      });
    } finally {
      if (previous === undefined) delete process.env.SJM_REPORT_SCHEDULER_ORG_IDS;
      else process.env.SJM_REPORT_SCHEDULER_ORG_IDS = previous;
    }
  });
});
