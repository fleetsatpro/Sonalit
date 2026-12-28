/**
 * 4D geofence corridor HTTP routes.
 *
 * Regression cover for the bug where "Plan corridor" on the 4D Geofence page
 * failed with `POST /api/v1/convoys/:id/corridor not found`: routes/corridors.js
 * existed but was never mounted in app.js, and the live GET read only
 * convoy_route_waypoints, so even a saved corridor still reported "no planned
 * route". These mount the two routers in the same order app.js does and drive
 * them over HTTP with the DB stubbed.
 */
'use strict';

process.env.JWT_SECRET = 'test-jwt-secret';

const fs = require('fs');
const path = require('path');

jest.mock('../src/utils/logger', () => ({
  info: jest.fn(), warn: jest.fn(), error: jest.fn(), fatal: jest.fn(), debug: jest.fn(),
}));

const mockQuery = jest.fn();
jest.mock('../src/config/database', () => ({
  pool: { connect: jest.fn() },
  query: (...args) => mockQuery(...args),
  healthCheck: jest.fn().mockResolvedValue(true),
}));

const mockOrgQuery = jest.fn();
jest.mock('../src/utils/orgScopedDb', () => ({
  withOrg: jest.fn(),
  attachOrgDb: (req, _res, next) => { req.db = (...args) => mockOrgQuery(...args); next(); },
}));

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { id: 'user-1', org_id: '11111111-1111-1111-1111-111111111111', role: 'admin' };
    next();
  },
  authorize: () => (_req, _res, next) => next(),
}));
jest.mock('../src/middleware/audit', () => ({ auditLog: () => (_req, _res, next) => next() }));
jest.mock('../src/middleware/idempotency', () => (_req, _res, next) => next());
jest.mock('../src/realtime/centrifugo', () => ({ publish: jest.fn() }));

// The road geometry a routing engine would return for Malaba → Mombasa.
const ROAD = [
  { lat: 0.63, lng: 34.28 }, { lat: 0.28, lng: 34.75 }, { lat: -1.29, lng: 36.82 },
  { lat: -2.36, lng: 37.66 }, { lat: -4.04, lng: 39.67 },
];
jest.mock('../src/services/geo/geocode', () => ({ geocode: jest.fn() }));
jest.mock('../src/services/geo/routePlan', () => ({
  planRouteAlternatives: jest.fn(),
  planRoute: jest.fn(async () => ({
    route: [
      { lat: 0.63, lng: 34.28 }, { lat: 0.28, lng: 34.75 }, { lat: -1.29, lng: 36.82 },
      { lat: -2.36, lng: 37.66 }, { lat: -4.04, lng: 39.67 },
    ],
    routed: true, provider: 'osrm', distance_km: 1203.4, duration_min: 1180,
  })),
}));

const express = require('express');
const request = require('supertest');

const ORG = '11111111-1111-1111-1111-111111111111';
const CONVOY = '7993c3d7-4c5d-4247-a255-b40c6078d9ec';

function buildApp() {
  const app = express();
  app.use(express.json());
  // Same order as app.js: convoys.js owns GET /:id/corridor, corridors.js owns
  // the POST. Swapping these silently breaks the live view.
  app.use('/api/v1/convoys', require('../src/routes/convoys'));
  app.use('/api/v1/convoys', require('../src/routes/corridors'));
  app.use((req, res) => res.status(404).json({ error: `${req.method} ${req.originalUrl} not found` }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }));
  return app;
}

// Route the stubbed queries by the table they touch, so the tests don't depend
// on call order.
function stubQueries({ corridor = [], waypoints = [], members = [] } = {}) {
  mockQuery.mockImplementation(async (sql) => {
    if (/FROM convoys\b/.test(sql)) {
      return { rows: [{ id: CONVOY, name: 'PE13', departure_time: null, status: 'planned' }] };
    }
    if (/convoy_route_corridors/.test(sql)) return { rows: corridor };
    if (/convoy_route_waypoints/.test(sql)) return { rows: waypoints };
    if (/convoy_cfos/.test(sql)) return { rows: members };
    return { rows: [] };
  });
}

beforeEach(() => { mockQuery.mockReset(); mockOrgQuery.mockReset(); });

describe('POST /api/v1/convoys/:id/corridor', () => {
  test('plans and stores a corridor from origin + destination (the route must be mounted)', async () => {
    mockOrgQuery.mockImplementation(async (sql) => {
      if (/FROM convoys\b/.test(sql)) return { rows: [{ id: CONVOY }] };
      return { rows: [{ id: 'corr-1', org_id: ORG, convoy_id: CONVOY, route_line: ROAD, width_km: '1.0', active: true }] };
    });

    const res = await request(buildApp())
      .post(`/api/v1/convoys/${CONVOY}/corridor`)
      .send({ origin: { lat: 0.63, lng: 34.28 }, destination: { lat: -4.04, lng: 39.67 }, width_km: 1 });

    expect(res.status).toBe(201);
    expect(res.body.data.planned).toBe(true);
    expect(res.body.data.routing_provider).toBe('osrm');
    expect(res.body.data.waypoint_count).toBe(ROAD.length);
  });

  test('404s for a convoy outside the caller org before any routing happens', async () => {
    const { planRoute } = require('../src/services/geo/routePlan');
    planRoute.mockClear();
    mockOrgQuery.mockResolvedValue({ rows: [] });

    const res = await request(buildApp())
      .post(`/api/v1/convoys/${CONVOY}/corridor`)
      .send({ origin: { lat: 0.63, lng: 34.28 }, destination: { lat: -4.04, lng: 39.67 } });

    expect(res.status).toBe(404);
    expect(planRoute).not.toHaveBeenCalled();
  });

  test('rejects a body with neither a line nor endpoints', async () => {
    mockOrgQuery.mockResolvedValue({ rows: [{ id: CONVOY }] });
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor`).send({ width_km: 2 });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/v1/convoys/:id/corridor', () => {
  test('evaluates against the planned corridor and adopts its width', async () => {
    stubQueries({ corridor: [{ route_line: ROAD, width_km: '1.5' }] });

    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);

    expect(res.status).toBe(200);
    expect(res.body.data.route).toHaveLength(ROAD.length);
    expect(res.body.data.config.corridor_km).toBe(1.5);
    expect(res.body.data.risk.available).toBe(true);
    expect(res.body.data.risk.exposed_km).toBe(0);
  });

  test('does not infer ahead-of-schedule when departure time is not recorded', async () => {
    const at = new Date().toISOString();
    stubQueries({
      corridor: [{ route_line: ROAD, width_km: '1.5' }],
      members: [{
        id: 'device-schedule-unknown',
        name: 'LK-SCHEDULE',
        officer_name: 'Officer Schedule',
        history_lat: 0.28,
        history_lng: 34.75,
        live_heading: 90,
        live_speed: 42,
        live_accuracy: 12,
        live_ts: at,
        prev_lat: null,
        prev_lng: null,
        prev_heading: null,
        prev_speed: null,
        prev_ts: null,
        cache_lat: null,
        cache_lng: null,
        cache_speed: null,
        cache_fix_at: null,
        cache_seen: null,
      }],
    });

    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);

    expect(res.status).toBe(200);
    expect(res.body.data.config.schedule_known).toBe(false);
    expect(res.body.data.members[0].status).toBe('schedule_unknown');
    expect(res.body.data.members[0].expected_along_km).toBeNull();
    expect(res.body.data.members[0].schedule_delta_km).toBeNull();
    expect(res.body.data.members[0].schedule_delta_min).toBeNull();
  });

  test('an explicit ?corridor_km still overrides the stored width', async () => {
    stubQueries({ corridor: [{ route_line: ROAD, width_km: '1.5' }] });
    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor?corridor_km=5`);
    expect(res.body.data.config.corridor_km).toBe(5);
  });

  test('reports unavailable risk scoring instead of inventing zero route exposure', async () => {
    mockQuery.mockImplementation(async (sql) => {
      if (/FROM convoys\b/.test(sql)) return { rows: [{ id: CONVOY, name: 'PE13', departure_time: null, status: 'planned' }] };
      if (/convoy_route_corridors/.test(sql)) return { rows: [{ route_line: ROAD, width_km: '1.5' }] };
      if (/convoy_route_waypoints/.test(sql)) return { rows: [] };
      if (/convoy_cfos/.test(sql)) return { rows: [] };
      if (/risk_zones/.test(sql)) throw new Error('risk-zone store unavailable');
      return { rows: [] };
    });

    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);

    expect(res.status).toBe(200);
    expect(res.body.data.risk.available).toBe(false);
    expect(res.body.data.risk.exposed_km).toBeNull();
    expect(res.body.data.risk.blocked).toBeNull();
  });


  test('falls back to dispatcher route waypoints when no corridor is planned', async () => {
    stubQueries({
      corridor: [],
      waypoints: [
        { seq: 0, name: 'Malaba', lat: 0.63, lng: 34.28 },
        { seq: 1, name: 'Mombasa', lat: -4.04, lng: 39.67 },
      ],
    });

    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);

    expect(res.status).toBe(200);
    expect(res.body.data.route.map(r => r.name)).toEqual(['Malaba', 'Mombasa']);
    expect(res.body.data.config.corridor_km).toBe(2); // default when nothing is stored
  });

  test('returns live device state when no corridor is planned', async () => {
    stubQueries({
      corridor: [],
      waypoints: [],
      members: [{
        id: 'device-1',
        name: 'LK001',
        officer_name: 'Officer One',
        history_lat: -1.29,
        history_lng: 36.82,
        live_heading: 90,
        live_speed: 42,
        live_accuracy: 12,
        live_ts: new Date().toISOString(),
        prev_lat: null,
        prev_lng: null,
        prev_heading: null,
        prev_speed: null,
        prev_ts: null,
        cache_lat: null,
        cache_lng: null,
        cache_speed: null,
        cache_fix_at: null,
        cache_seen: null,
      }],
    });

    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);

    expect(res.status).toBe(200);
    expect(res.body.data.route).toEqual([]);
    expect(res.body.data.members).toHaveLength(1);
    expect(res.body.data.members[0].status).toBe('no_route');
    expect(res.body.data.members[0].position_reason).toMatch(/route corridor analysis/i);
  });

  test('survives a corridor row whose route_line is unusable', async () => {
    stubQueries({
      corridor: [{ route_line: 'not json', width_km: '2.0' }],
      waypoints: [
        { seq: 0, name: 'Malaba', lat: 0.63, lng: 34.28 },
        { seq: 1, name: 'Mombasa', lat: -4.04, lng: 39.67 },
      ],
    });
    const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor`);
    expect(res.status).toBe(200);
    expect(res.body.data.route).toHaveLength(2);
  });
});

test('historical replay keeps pace unknown when convoy departure time is absent', async () => {
  const at = new Date(Date.now() - 60_000).toISOString();
  mockOrgQuery.mockImplementation(async (sql) => {
    if (/SELECT id, departure_time FROM convoys/.test(sql)) {
      return { rows: [{ id: CONVOY, departure_time: null }] };
    }
    if (/FROM convoy_route_corridors/.test(sql)) {
      return { rows: [{ route_line: ROAD, width_km: '1.5' }] };
    }
    if (/FROM device_locations dl/.test(sql)) {
      return { rows: [{
        device_id: 'device-replay-unknown',
        lat: 0.28,
        lng: 34.75,
        heading: 90,
        speed: 42,
        accuracy: 12,
        timestamp: at,
        name: 'LK-REPLAY',
        officer_name: 'Officer Replay',
      }] };
    }
    return { rows: [] };
  });

  const res = await request(buildApp()).get(`/api/v1/convoys/${CONVOY}/corridor/replay?hours=6&frames=24`);

  expect(res.status).toBe(200);
  expect(res.body.data.schedule_known).toBe(false);
  const lastFrame = res.body.data.frames.at(-1);
  expect(lastFrame.members).toHaveLength(1);
  expect(lastFrame.members[0].status).toBe('schedule_unknown');
  expect(lastFrame.members[0].schedule_delta_km).toBeNull();
});

// The original failure was purely a missing mount, which no router-level test
// can see. Requiring app.js here would boot the queues and the pool, so assert
// on the wiring itself.
test('app.js mounts the corridors router under /api/v1/convoys', () => {
  const appSrc = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
  expect(appSrc).toMatch(/app\.use\(\s*["']\/api\/v1\/convoys["']\s*,\s*require\(["']\.\/routes\/corridors["']\)/);
});

// ── Auto-plan from convoy details ────────────────────────────────────────────
// The convoy already knows where it is going, so the operator should not have
// to retype it — and the system, not the router, should pick which road.
describe('POST /api/v1/convoys/:id/corridor/auto', () => {
  const SAFE = { route: [{ lat: 0.5, lng: 0 }, { lat: 0.5, lng: 1 }], distance_km: 150, duration_min: 130, provider: 'osrm' };
  const FAST = { route: [{ lat: 0, lng: 0 }, { lat: 0, lng: 1 }], distance_km: 111, duration_min: 90, provider: 'osrm' };
  const HOTSPOT = { id: 'z1', name: 'Bandit stretch', risk_level: 'critical', zone_type: 'theft_hotspot', lat: 0, lng: 0.5, radius_km: 10 };

  function stubOrg({ convoy, zones = [] }) {
    mockOrgQuery.mockImplementation(async (sql) => {
      if (/FROM convoys\b/.test(sql)) return { rows: convoy ? [convoy] : [] };
      if (/risk_zones/.test(sql)) return { rows: zones };
      return { rows: [{ id: 'corr-1', width_km: '2.0' }] };
    });
  }

  beforeEach(() => {
    const { planRouteAlternatives } = require('../src/services/geo/routePlan');
    planRouteAlternatives.mockReset();
    planRouteAlternatives.mockResolvedValue([FAST, SAFE]);
    const { geocode } = require('../src/services/geo/geocode');
    geocode.mockReset();
    geocode.mockImplementation(async (q) => ({
      provider: 'mapbox',
      results: [{ name: `${q} (resolved)`, lat: /Kisumu/.test(q) ? 0 : 0, lng: /Kisumu/.test(q) ? 0 : 1 }],
    }));
  });

  test('routes around a critical hotspot rather than taking the fastest road', async () => {
    stubOrg({
      convoy: { id: CONVOY, name: 'PE13', route_origin: 'Kisumu', route_destination: 'Mombasa' },
      zones: [HOTSPOT],
    });

    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({ width_km: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.chosen.index).toBe(1);          // the detour, not the fast road
    expect(res.body.data.chosen.exposed_km).toBe(0);
    expect(res.body.data.candidates).toHaveLength(2);
    // The rejected road is still reported, with the reason it lost.
    const rejected = res.body.data.candidates.find(c => c.index === 0);
    expect(rejected.worst_risk).toBe('critical');
    expect(rejected.exposures[0].name).toBe('Bandit stretch');
  });

  test('takes the fastest road when nothing is in the way', async () => {
    stubOrg({ convoy: { id: CONVOY, route_origin: 'Kisumu', route_destination: 'Mombasa' }, zones: [] });
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(201);
    expect(res.body.data.chosen.index).toBe(0);
    expect(res.body.data.zones_considered).toBe(0);
  });

  test('422s with a usable message when the convoy has no endpoints set', async () => {
    stubOrg({ convoy: { id: CONVOY, route_origin: null, route_destination: null } });
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(422);
    expect(res.body.missing).toEqual({ origin: true, destination: true });
  });

  test('422s when a place name cannot be geocoded', async () => {
    stubOrg({ convoy: { id: CONVOY, route_origin: 'Xyzzy', route_destination: 'Mombasa' } });
    const { geocode } = require('../src/services/geo/geocode');
    geocode.mockImplementation(async (q) => ({
      provider: 'mapbox',
      results: /Xyzzy/.test(q) ? [] : [{ name: q, lat: 0, lng: 1 }],
    }));
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/Xyzzy/);
  });

  test('502s rather than storing a straight line when no router answers', async () => {
    stubOrg({ convoy: { id: CONVOY, route_origin: 'Kisumu', route_destination: 'Mombasa' } });
    const { planRouteAlternatives } = require('../src/services/geo/routePlan');
    planRouteAlternatives.mockResolvedValue([]);
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(502);
  });

  test('flags it when every available road is blocked', async () => {
    stubOrg({
      convoy: { id: CONVOY, route_origin: 'Kisumu', route_destination: 'Mombasa' },
      zones: [{ ...HOTSPOT, risk_level: 'no_go', lat: 0.25, radius_km: 200 }],
    });
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(201);
    expect(res.body.data.all_blocked).toBe(true);
    expect(res.body.data.chosen.blocked).toBe(true);
  });

  test('404s for a convoy in another org', async () => {
    stubOrg({ convoy: null });
    const res = await request(buildApp()).post(`/api/v1/convoys/${CONVOY}/corridor/auto`).send({});
    expect(res.status).toBe(404);
  });
});
