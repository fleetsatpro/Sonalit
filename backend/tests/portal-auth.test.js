'use strict';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'portal-auth-test-secret';

jest.mock('../src/config/database', () => ({ globalQuery: jest.fn() }));
jest.mock('../src/utils/orgScopedDb', () => ({ withOrg: jest.fn() }));
jest.mock('../src/middleware/clientAuth', () => ({ clientAuth: (req, _res, next) => next() }));

const { globalQuery } = require('../src/config/database');
const { withOrg } = require('../src/utils/orgScopedDb');
const request = require('supertest');
const express = require('express');
const portalAuth = require('../src/routes/portalAuth');

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const CLIENT_ID = '11111111-1111-4111-8111-111111111111';
const CONVOY_ID = '33333333-3333-4333-8333-333333333333';
const client = { query: jest.fn() };

function app() {
  const a = express();
  a.use(express.json());
  a.use('/portal/auth', portalAuth);
  a.use((err, _req, res, _next) => res.status(500).json({ error: err.message }));
  return a;
}

describe('portal magic-link security', () => {
  beforeEach(() => {
    globalQuery.mockReset();
    client.query.mockReset().mockResolvedValue({ rows: [] });
    withOrg.mockReset().mockImplementation(async (_orgId, callback) => callback(client));
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.PORTAL_URL;
  });

  test('does not return an authentication link when delivery is unavailable', async () => {
    globalQuery.mockResolvedValueOnce({ rows: [{ id: CLIENT_ID, org_id: ORG_ID }] });
    const res = await request(app()).post('/portal/auth/request-link').send({ email: 'client@example.com' });

    expect(res.status).toBe(200);
    expect(res.body._link).toBeUndefined();
    expect(res.body.message).toContain('If that email is registered');
    expect(globalQuery).toHaveBeenCalledWith(
      'SELECT id, org_id FROM public.sonalit_lookup_cargo_client_for_magic_link($1)',
      ['client@example.com'],
    );
    expect(withOrg).toHaveBeenCalledWith(ORG_ID, expect.any(Function));
    expect(client.query.mock.calls[0][0]).toContain('INSERT INTO client_magic_links');
    expect(client.query.mock.calls[0][1]).toEqual(expect.arrayContaining([ORG_ID, CLIENT_ID]));
  });

  test('verification consumes the token through the one-time helper and scopes convoy links to the token organisation', async () => {
    globalQuery.mockResolvedValueOnce({
      rows: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', client_id: CLIENT_ID, org_id: ORG_ID, expires_at: new Date(Date.now() + 60000), used_at: new Date() }],
    });
    client.query
      .mockResolvedValueOnce({ rows: [{ convoy_id: CONVOY_ID }] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app()).post('/portal/auth/verify').send({ token: 'a'.repeat(64) });

    expect(res.status).toBe(200);
    expect(res.body.data.client_id).toBe(CLIENT_ID);
    expect(res.body.data.org_id).toBe(ORG_ID);
    expect(res.body.data.convoy_ids).toEqual([CONVOY_ID]);
    expect(globalQuery.mock.calls[0][0]).toBe('SELECT * FROM public.sonalit_consume_client_magic_link($1)');
    expect(client.query.mock.calls[0][0]).toContain('FROM cargo_client_links ccl');
    expect(client.query.mock.calls[0][1]).toEqual([CLIENT_ID, ORG_ID]);
    expect(withOrg).toHaveBeenCalledWith(ORG_ID, expect.any(Function));
  });

  test('already-used or expired tokens fail closed', async () => {
    globalQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(app()).post('/portal/auth/verify').send({ token: 'b'.repeat(64) });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired link');
    expect(withOrg).not.toHaveBeenCalled();
  });
});
