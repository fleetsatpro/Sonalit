'use strict';

process.env.JWT_SECRET = 'test-jwt-secret-panic-state';

const mockOrgQuery = jest.fn();

jest.mock('../src/middleware/auth', () => ({
  authenticate: (_req, _res, next) => next(),
}));

jest.mock('../src/utils/orgScopedDb', () => ({
  attachOrgDb: (_req, _res, next) => next(),
}));

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
}));

jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const router = require('../src/routes/dashboard');

function panicHandler() {
  const layer = router.stack.find(
    item => item.route && item.route.path === '/panic' && item.route.methods.get,
  );
  if (!layer) throw new Error('GET /panic route was not registered');
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function makeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function callPanic(implementation) {
  mockOrgQuery.mockImplementation(implementation);
  const req = {
    user: { org_id: '11111111-1111-4111-8111-111111111111' },
    db: (...args) => mockOrgQuery(...args),
  };
  const res = makeResponse();
  await panicHandler()(req, res, error => { throw error; });
  return res;
}

function successfulQueries({ active = [], stats = [{ avg_response_s: '30', last_event_at: null }], teams = [] } = {}) {
  return async sql => {
    if (sql.includes('FROM panic_events p')) return { rows: active };
    if (sql.includes('AVG(EXTRACT')) return { rows: stats };
    if (sql.includes('FROM response_teams')) return { rows: teams };
    throw new Error('Unexpected panic dashboard query');
  };
}

describe('GET /dashboard/panic data integrity', () => {
  beforeEach(() => jest.clearAllMocks());

  test('reports clear only when the active-event lookup succeeds and returns no row', async () => {
    const res = await callPanic(successfulQueries());

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('clear');
    expect(res.body.active_event).toBeNull();
    expect(res.body.data_quality).toMatchObject({
      state: 'complete',
      failed_sources: [],
    });
  });

  test('fails closed instead of returning clear when the active-event lookup fails', async () => {
    const res = await callPanic(async sql => {
      if (sql.includes('FROM panic_events p')) throw new Error('database timeout');
      if (sql.includes('AVG(EXTRACT')) return { rows: [{ avg_response_s: '30', last_event_at: null }] };
      if (sql.includes('FROM response_teams')) return { rows: [] };
      throw new Error('Unexpected panic dashboard query');
    });

    expect(res.statusCode).toBe(503);
    expect(res.body.error).toBe('panic_state_unavailable');
    expect(res.body.status).not.toBe('clear');
  });

  test('preserves an active panic and marks supplementary failures as partial', async () => {
    const active = {
      id: 'panic-1',
      device_id: 'device-1',
      mode: 'silent',
      lat: -1.28,
      lng: 36.82,
      triggered_at: '2026-12-09T06:00:00.000Z',
      acknowledged_at: null,
      escalation_level: 1,
      device_name: 'Unit 01',
    };
    const res = await callPanic(async sql => {
      if (sql.includes('FROM panic_events p')) return { rows: [active] };
      if (sql.includes('AVG(EXTRACT')) throw new Error('statistics unavailable');
      if (sql.includes('FROM response_teams')) throw new Error('teams unavailable');
      throw new Error('Unexpected panic dashboard query');
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('active');
    expect(res.body.active_event.id).toBe('panic-1');
    expect(res.body.data_quality).toMatchObject({
      state: 'partial',
      failed_sources: ['response_statistics', 'response_teams'],
    });
  });

  test('does not convert a malformed active-event record into clear', async () => {
    const res = await callPanic(successfulQueries({
      active: [{
        id: 'panic-bad-date',
        device_id: 'device-2',
        mode: 'silent',
        lat: -1,
        lng: 36,
        triggered_at: 'not-a-date',
      }],
    }));

    expect(res.statusCode).toBe(503);
    expect(res.body.error).toBe('panic_state_unavailable');
    expect(res.body.status).not.toBe('clear');
  });
});
