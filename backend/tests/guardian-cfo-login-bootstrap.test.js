'use strict';

process.env.JWT_SECRET = 'test-jwt-secret-guardian-cfo';
process.env.DATABASE_URL = 'postgresql://localhost/test_placeholder';

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  globalQuery: jest.fn(),
}));

jest.mock('../src/utils/tenantContext', () => ({
  getOrgId: jest.fn(() => null),
  runWithOrgContext: jest.fn(async (_orgId, callback) => callback()),
}));

jest.mock('../src/utils/cfoFlag', () => ({
  isCfoModuleEnabled: jest.fn().mockResolvedValue(true),
}));

jest.mock('../src/utils/logger', () => ({
  info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const db = require('../src/config/database');
const { isCfoModuleEnabled } = require('../src/utils/cfoFlag');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/guardian/cfo', require('../src/routes/guardianCfo'));
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }));
  return app;
}

const app = buildApp();
const device = {
  id: '11111111-1111-4111-8111-111111111111',
  org_id: '22222222-2222-4222-8222-222222222222',
  status: 'active',
};

describe('Guardian CFO login tenant bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.query.mockResolvedValue({ rows: [] });
    db.globalQuery.mockResolvedValue({ rows: [] });
    isCfoModuleEnabled.mockResolvedValue(true);
  });

  test('resolves a device token through the identity helper and then loads the device in its tenant', async () => {
    db.globalQuery.mockResolvedValueOnce({ rows: [{ id: device.id, org_id: device.org_id, status: device.status }] });
    db.query.mockResolvedValueOnce({ rows: [device] });

    const response = await request(app)
      .post('/api/v1/guardian/cfo/login')
      .set('X-Device-Token', 'valid-device-token')
      .send({ email: 'cfo@example.com', password: 'not-the-password' });

    expect(db.globalQuery).toHaveBeenCalledWith(
      'SELECT id, org_id, status FROM public.sonalit_lookup_guardian_device_token($1)',
      ['valid-device-token'],
    );
    expect(db.query.mock.calls[0][0]).toContain('FROM guardian_devices');
    expect(db.query.mock.calls[0][1]).toEqual([device.id, device.org_id]);
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid credentials' });
  });

  test('without a recognized device token, CFO login uses the approved user identity resolver', async () => {
    db.globalQuery.mockResolvedValueOnce({
      rows: [{
        id: '99999999-9999-4999-8999-999999999999',
        email: 'cfo@example.com',
        name: 'Test CFO',
        role: 'cfo',
        status: 'active',
        org_id: device.org_id,
        password_hash: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
      }],
    });

    const response = await request(app)
      .post('/api/v1/guardian/cfo/login')
      .send({ email: 'cfo@example.com', password: 'not-the-password' });

    expect(db.globalQuery).toHaveBeenCalledWith(
      expect.stringContaining('public.sonalit_lookup_user_for_login($1)'),
      ['cfo@example.com'],
    );
    expect(db.globalQuery.mock.calls[0][0]).not.toContain('FROM users');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid credentials' });
  });
});
