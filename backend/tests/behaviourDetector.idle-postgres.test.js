'use strict';

describe('driver behaviour idle state without Redis', () => {
  let db;
  let detector;

  const orgId = '11111111-1111-4111-8111-111111111111';
  const vehicleId = '22222222-2222-4222-8222-222222222222';

  beforeEach(() => {
    jest.resetModules();
    db = {
      query: jest.fn(async (sql) => {
        if (/SELECT speed_limit_kmh/i.test(sql)) return { rows: [{ speed_limit_kmh: 100 }] };
        if (/WITH last_motion AS/i.test(sql)) {
          return { rows: [{ idle_started_at: new Date(Date.now() - 11 * 60_000).toISOString() }] };
        }
        throw new Error('Unexpected SQL in behaviour idle test: ' + sql);
      }),
    };
    jest.doMock('../src/utils/orgScopedDb', () => ({
      withOrg: jest.fn(async (_org, callback) => callback(db)),
    }));
    detector = require('../src/utils/behaviourDetector');
  });

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test('emits prolonged_idle when durable GPS history crosses the threshold', async () => {
    const now = Date.now();
    const events = await detector.detectBehaviourEvents(
      orgId,
      null,
      vehicleId,
      { lat: 0, lng: 0, speed: 0, heading: null, timestamp: new Date(now).toISOString() },
      { lat: 0, lng: 0, speed: 0, heading: null, timestamp: new Date(now - 20_000).toISOString() },
    );

    expect(events.some(x => x.event_type === 'prolonged_idle')).toBe(true);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('MIN(g.timestamp) AS idle_started_at'),
      [orgId, vehicleId, 3, new Date(now).toISOString()],
    );
  });

  test('does not require a Redis module or client', async () => {
    const now = Date.now();
    await expect(detector.detectBehaviourEvents(
      orgId,
      null,
      vehicleId,
      { lat: 0, lng: 0, speed: 0, timestamp: new Date(now).toISOString() },
      { lat: 0, lng: 0, speed: 0, timestamp: new Date(now - 20_000).toISOString() },
    )).resolves.toEqual(expect.any(Array));
  });
});
