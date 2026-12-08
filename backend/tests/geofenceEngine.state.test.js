'use strict';

describe('geofence state persistence without Redis', () => {
  let db;
  let lastTransition;
  let inserted;
  let published;
  let queuedAlerts;
  let engine;

  const orgId = '11111111-1111-4111-8111-111111111111';
  const vehicleId = '22222222-2222-4222-8222-222222222222';
  const fence = {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Depot',
    type: 'circle',
    coordinates: { lat: 0, lng: 0 },
    radius: 1000,
    active: true,
    dwell_alert_min: 1,
  };

  beforeEach(() => {
    jest.resetModules();
    lastTransition = null;
    inserted = [];
    published = [];
    queuedAlerts = [];

    db = {
      query: jest.fn(async (sql, params = []) => {
        if (/SELECT id, name, type, coordinates, radius, active/i.test(sql)) {
          return { rows: [fence] };
        }
        if (/pg_advisory_xact_lock\(hashtextextended/i.test(sql)) return { rows: [] };
        if (/SELECT event_type, created_at/i.test(sql)) {
          return { rows: lastTransition ? [lastTransition] : [] };
        }
        if (/INSERT INTO public\.geofence_events/i.test(sql)) {
          const type = sql.includes("'exit'") ? 'exit' : sql.includes("'dwell_exceeded'") ? 'dwell_exceeded' : params[5];
          const createdAt = new Date().toISOString();
          inserted.push({ type, params });
          if (['enter', 'checkpoint_signin', 'exit'].includes(type)) {
            lastTransition = { event_type: type, created_at: createdAt };
          }
          return { rows: [{ created_at: createdAt }], rowCount: 1 };
        }
        throw new Error('Unexpected SQL in geofence state test: ' + sql);
      }),
    };

    jest.doMock('../src/utils/orgScopedDb', () => ({
      withOrg: jest.fn(async (_org, callback) => callback(db)),
    }));
    jest.doMock('../src/realtime/centrifugo', () => ({
      publish: jest.fn(async (_channel, event) => { published.push(event); }),
    }));
    jest.doMock('../src/config/queue', () => ({
      getQueues: () => ({
        alertQueue: {
          add: jest.fn(async (...args) => { queuedAlerts.push(args); }),
        },
      }),
    }));
    jest.doMock('../src/utils/logger', () => ({
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    }));

    engine = require('../src/utils/geofenceEngine');
  });

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test('persists one enter transition and suppresses duplicate inside fixes', async () => {
    await engine.evaluateVehiclePosition(orgId, vehicleId, null, null, { lat: 0, lng: 0 });
    await engine.evaluateVehiclePosition(orgId, vehicleId, null, null, { lat: 0, lng: 0 });

    expect(inserted.filter(x => ['enter', 'checkpoint_signin', 'exit'].includes(x.type))).toHaveLength(1);
    expect(inserted[0].type).toBe('enter');
    expect(published.filter(x => x.event_type === 'enter')).toHaveLength(1);
    expect(db.query).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`geofence-state:${orgId}:${vehicleId}:none:${fence.id}`],
    );
  });

  test('persists one exit and dwell alert when the latest ledger state is inside', async () => {
    lastTransition = {
      event_type: 'enter',
      created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    };

    await engine.evaluateVehiclePosition(orgId, vehicleId, null, null, { lat: 1, lng: 1 });
    await engine.evaluateVehiclePosition(orgId, vehicleId, null, null, { lat: 1, lng: 1 });

    expect(inserted.filter(x => x.type === 'exit')).toHaveLength(1);
    expect(inserted.filter(x => x.type === 'dwell_exceeded')).toHaveLength(1);
    expect(queuedAlerts).toHaveLength(1);
    expect(queuedAlerts[0][0]).toBe('geofence-alert');
    expect(queuedAlerts[0][1].type).toBe('dwell_exceeded');
    expect(published.filter(x => x.event_type === 'exit')).toHaveLength(1);
  });

  test('treats checkpoint sign-in as an active inside state', async () => {
    lastTransition = {
      event_type: 'checkpoint_signin',
      created_at: new Date().toISOString(),
    };

    await engine.evaluateVehiclePosition(orgId, vehicleId, null, null, { lat: 0, lng: 0 });

    expect(inserted.filter(x => ['enter', 'checkpoint_signin'].includes(x.type))).toHaveLength(0);
  });
});
