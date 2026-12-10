const mockDispatchClientPulse = jest.fn();
const mockGlobalQuery = jest.fn();
const mockWithAdvisoryLock = jest.fn();
const mockLogger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

jest.doMock('../src/services/email/clientPulseDispatch.service.js', () => ({
  dispatchClientPulse: mockDispatchClientPulse,
}));
jest.doMock('../src/config/database.js', () => ({ globalQuery: mockGlobalQuery }));
jest.doMock('../src/utils/workerExecutionGuard.js', () => ({
  withAdvisoryLock: mockWithAdvisoryLock,
}));
jest.doMock('../src/utils/logger.js', () => mockLogger);

const { getEatSlot, runScheduledClientPulse } = require('../src/workers/clientPulseScheduler.js');

describe('Cloudflare CDS Client Pulse scheduler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWithAdvisoryLock.mockImplementation(async (_key, run) => ({
      locked: true,
      value: await run(),
    }));
    mockGlobalQuery.mockResolvedValue({
      rows: [{ org_id: 'org-1' }, { org_id: 'org-2' }],
    });
    mockDispatchClientPulse.mockResolvedValue({ queued: 2, skipped: 0, failed: 0 });
  });

  test('calculates East Africa Time slots across UTC day boundaries', () => {
    expect(getEatSlot(new Date('2026-12-09T21:00:00.000Z'))).toEqual({
      hour: 0,
      minute: 0,
      date: '2026-12-10',
    });
    expect(getEatSlot(new Date('2026-12-10T01:00:00.000Z'))).toEqual({
      hour: 4,
      minute: 0,
      date: '2026-12-10',
    });
  });

  test('dispatches once per active organisation at a configured four-hour EAT slot', async () => {
    const result = await runScheduledClientPulse(new Date('2026-12-10T01:00:00.000Z'));
    expect(result).toMatchObject({
      slotKey: '2026-12-10:04:00 EAT',
      organizations: 2,
      queued: 4,
      skipped: 0,
      failed: 0,
    });
    expect(mockWithAdvisoryLock).toHaveBeenCalledWith(
      'sonalit:notification:client-pulse-leader',
      expect.any(Function),
    );
    expect(mockDispatchClientPulse).toHaveBeenCalledTimes(2);
  });

  test('does not query or dispatch outside an approved pulse slot', async () => {
    const result = await runScheduledClientPulse(new Date('2026-12-10T00:00:00.000Z'));
    expect(result).toEqual({ skipped: true, reason: 'not_pulse_slot' });
    expect(mockGlobalQuery).not.toHaveBeenCalled();
    expect(mockDispatchClientPulse).not.toHaveBeenCalled();
  });

  test('does not start a second scheduler when advisory leadership is unavailable', async () => {
    mockWithAdvisoryLock.mockResolvedValue({ locked: false });
    const result = await runScheduledClientPulse(new Date('2026-12-10T05:00:00.000Z'));
    expect(result).toEqual({ skipped: true, reason: 'cluster_run_in_progress' });
    expect(mockDispatchClientPulse).not.toHaveBeenCalled();
  });
});
