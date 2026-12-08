'use strict';

process.env.JWT_SECRET = 'auth-middleware-test-secret';

jest.mock('../src/config/database', () => ({
  globalQuery: jest.fn(),
  query: jest.fn(),
}));

jest.mock('../src/utils/orgScopedDb', () => ({
  attachOrgDb: jest.fn((req, res, next) => next()),
}));

jest.mock('../src/utils/tenantContext', () => ({
  getOrgId: jest.fn(() => null),
}));

jest.mock('../src/utils/logger', () => ({
  error: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const { globalQuery, query } = require('../src/config/database');
const { attachOrgDb } = require('../src/utils/orgScopedDb');
const { authenticate } = require('../src/middleware/auth');

const VALID_USER_ID = '7f5dbf7a-a3b0-4a8f-9ac7-70eb2c7f3a11';

function makeContext(token) {
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const next = jest.fn();
  return { req, res, next };
}

function issueToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2m' });
}

describe('authenticate middleware JWT identity boundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test.each([
    ['empty user id', { id: '' }],
    ['missing user id', {}],
    ['non-UUID user id', { id: 'not-a-uuid' }],
    ['null user id', { id: null }],
  ])('rejects a token with %s before making a database query', async (_label, claims) => {
    const { req, res, next } = makeContext(issueToken(claims));

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
    expect(globalQuery).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
    expect(attachOrgDb).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test('continues to the tenant-independent lookup for a valid UUID claim', async () => {
    globalQuery.mockResolvedValueOnce({
      rows: [{
        id: VALID_USER_ID,
        email: 'active@example.invalid',
        name: 'Active User',
        role: 'admin',
        status: 'active',
        org_id: '00000000-0000-0000-0000-000000000001',
      }],
    });
    const { req, res, next } = makeContext(issueToken({ id: VALID_USER_ID }));

    await authenticate(req, res, next);

    expect(globalQuery).toHaveBeenCalledWith(
      'SELECT id, email, name, role, status, org_id FROM users WHERE id = $1 AND deleted_at IS NULL',
      [VALID_USER_ID],
    );
    expect(attachOrgDb).toHaveBeenCalledWith(req, res, next);
    expect(req.user.id).toBe(VALID_USER_ID);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
