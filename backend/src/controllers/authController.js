const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Joi = require('joi');
const { query, globalQuery, pool } = require('../config/database');
const { asyncHandler } = require('../middleware/error');
const logger = require('../utils/logger');
const { withOrg } = require('../utils/orgScopedDb');

// Refresh token TTL: 30 days
const REFRESH_TTL_DAYS = 30;
const RT_COOKIE = 'sonalit_rt';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth',
  maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
};

async function ensureRefreshTable() { /* no-op — handled by migration */ }

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function issueRefreshToken() {
  return crypto.randomBytes(40).toString('hex');
}

async function setRefreshCookie(res, userId, orgId, reuseToken, req) {
  const raw = reuseToken || issueRefreshToken();
  const hash = hashToken(raw);
  await withOrg(orgId, async () => {
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, ip_address, user_agent, last_seen_at)
       VALUES ($1, $2, NOW() + INTERVAL '${REFRESH_TTL_DAYS} days', $3, $4, NOW())`,
      [userId, hash, req ? (req.ip || null) : null, req ? (String(req.headers['user-agent'] || '').slice(0, 1000) || null) : null]
    );
  });
  res.cookie(RT_COOKIE, raw, COOKIE_OPTS);
  return raw;
}

/** Roles whose only sign-in path is the Field app's device + PIN flow. */
const FIELD_ONLY_ROLES = ['yard_agent', 'port_agent'];

const loginSchema = Joi.object({
  email: Joi.string().required(),
  password: Joi.string().min(6).required(),
});

const login = asyncHandler(async (req, res) => {
  const { error, value } = loginSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  const { email, password } = value;
  await ensureRefreshTable();

  const result = await globalQuery(
    'SELECT * FROM public.sonalit_lookup_user_for_login($1)',
    [email]
  );
  const user = result.rows[0];
  // Valid bcrypt hash of a fixed dummy value: malformed dummy hashes throw in bcryptjs,
  // turning an unknown email into HTTP 500 instead of the intended constant-work 401.
  const hashToCompare = user ? user.password_hash : '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  const valid = await bcrypt.compare(password, hashToCompare);
  if (!user || !valid) return res.status(401).json({ error: 'Invalid credentials' });
  if (user.status !== 'active') return res.status(403).json({ error: 'Account is suspended' });

  if (FIELD_ONLY_ROLES.includes(user.role)) {
    return res.status(403).json({
      error: 'field_account',
      message: 'Field accounts sign in on the Sonalit Field app with a PIN, not here.',
    });
  }

  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );

  await setRefreshCookie(res, user.id, user.org_id, undefined, req);

  logger.info(`Login: ${user.email} (${user.role})`);
  res.json({
    token: accessToken,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, org_id: user.org_id },
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, email, name, role, status, org_id, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  res.json({ user: result.rows[0] });
});

const logout = asyncHandler(async (req, res) => {
  const raw = req.cookies && req.cookies[RT_COOKIE];
  if (raw) {
    await query('UPDATE refresh_tokens SET used_at = NOW(), revoked_at = NOW(), last_seen_at = NOW() WHERE token_hash = $1', [hashToken(raw)]).catch(() => {});
  }
  res.clearCookie(RT_COOKIE, { ...COOKIE_OPTS, maxAge: 0 });
  logger.info(`Logout: ${req.user.email}`);
  res.json({ message: 'Logged out successfully' });
});

const changePassword = asyncHandler(async (req, res) => {
  const schema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).required(),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  const valid = await bcrypt.compare(value.currentPassword, result.rows[0].password_hash);
  if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

  const newHash = await bcrypt.hash(value.newPassword, 10);
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user.id]);

  req.auditAction = 'UPDATE';
  req.auditRecordId = req.user.id;
  req.auditBefore = { password_hash: '[REDACTED]' };
  req.auditAfter = { password_hash: '[REDACTED]' };

  res.json({ message: 'Password updated successfully' });
});

module.exports = { login, getCurrentUser, logout, changePassword, hashToken, COOKIE_OPTS, RT_COOKIE, ensureRefreshTable };
