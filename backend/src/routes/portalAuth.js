/**
 * Portal client auth routes.
 *
 * POST /api/v1/portal/auth/request-link  — send magic-link email
 * POST /api/v1/portal/auth/verify        — exchange token for session JWT
 * POST /api/v1/portal/auth/logout        — clear session cookie
 * GET  /api/v1/portal/auth/rt-token      — Centrifugo connection token (clientAuth)
 */
const router = require('express').Router();
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { globalQuery } = require('../config/database');
const { withOrg } = require('../utils/orgScopedDb');
const { asyncHandler } = require('../middleware/error');
const { clientAuth } = require('../middleware/clientAuth');
const logger = require('../utils/logger');

// Rate limit: 5 requests / 15 min / IP for magic-link requests
const requestLinkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: 'Too many login attempts, please try again later.' },
});

// Returns true if email was sent, false if no provider configured, throws on send failure.
async function sendMagicLinkEmail(to, magicLink) {
  const from = process.env.SMTP_FROM || 'SONALIT <noreply@sonalit.com>';
  const subject = 'Your SONALIT portal login link';
  const text = `Click the link below to log in to your SONALIT cargo portal.\nThis link expires in 15 minutes.\n\n${magicLink}\n\nIf you did not request this, ignore this email.`;

  // ── Resend (preferred — just set RESEND_API_KEY) ──────────────────────────
  if (process.env.RESEND_API_KEY) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(`Resend: ${err.message || resp.status}`);
    }
    return true;
  }

  // ── nodemailer SMTP fallback ───────────────────────────────────────────────
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
    await transporter.sendMail({ from, to, subject, text });
    return true;
  }

  // No email provider configured
  return false;
}

// POST /portal/auth/request-link
router.post('/request-link', requestLinkLimiter, asyncHandler(async (req, res) => {
  const email = (req.body.email ?? '').toLowerCase().trim();
  if (!email) return res.status(400).json({ error: 'email required' });

  // Always return 200 — no account enumeration
  const clientResult = await globalQuery(
    'SELECT id, org_id FROM public.sonalit_lookup_cargo_client_for_magic_link($1)',
    [email],
  );

  if (clientResult.rows.length) {
    const { id: client_id, org_id } = clientResult.rows[0];

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await withOrg(org_id, client => client.query(
      `INSERT INTO client_magic_links (org_id, client_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [org_id, client_id, tokenHash, expiresAt],
    ));

    // Never derive an authentication URL from the request Host header. A hostile
    // Host value could turn the emailed credential into a link to an attacker
    // controlled origin. Production therefore requires an explicit trusted origin.
    const configuredPortalUrl = String(process.env.PORTAL_URL || process.env.FRONTEND_URL || '').trim().replace(/\/$/, '');
    if (!configuredPortalUrl) {
      logger.error('Portal magic-link delivery skipped: PORTAL_URL is not configured');
      return res.json({ message: 'If that email is registered, a login link has been sent.' });
    }
    let portalUrl;
    try {
      const parsed = new URL(configuredPortalUrl);
      if (parsed.protocol !== 'https:' && process.env.NODE_ENV === 'production') throw new Error('PORTAL_URL must use HTTPS in production');
      portalUrl = parsed.toString().replace(/\/$/, '');
    } catch (err) {
      logger.error('Portal magic-link delivery skipped: invalid PORTAL_URL');
      return res.json({ message: 'If that email is registered, a login link has been sent.' });
    }
    const magicLink = `${portalUrl}/portal/login?token=${rawToken}`;

    const sent = await sendMagicLinkEmail(email, magicLink).catch(() => false);

    if (!sent) {
      // Never return a live authentication token to the requester. Doing so would
      // turn a temporary email-provider outage/misconfiguration into an account
      // takeover primitive: anyone could request another person's email and receive
      // their login credential in the HTTP response.
      logger.warn(`Portal magic-link delivery unavailable for configured client ${client_id}`);
    }
  }

  res.json({ message: 'If that email is registered, a login link has been sent.' });
}));

// POST /portal/auth/verify
router.post('/verify', asyncHandler(async (req, res) => {
  const rawToken = (req.body.token ?? '').trim();
  if (!rawToken) return res.status(400).json({ error: 'token required' });

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  // Consume the credential atomically. A SELECT followed by UPDATE is raceable:
  // two concurrent verifications could both observe an unused token. The single
  // conditional UPDATE makes the magic link genuinely one-time.
  const linkResult = await globalQuery(
    'SELECT * FROM public.sonalit_consume_client_magic_link($1)',
    [tokenHash],
  );

  if (!linkResult.rows.length) {
    return res.status(401).json({ error: 'Invalid or expired link' });
  }

  const link = linkResult.rows[0];

  // Load linked convoy_ids
  const convoy_ids = await withOrg(link.org_id, async (client) => {
    const linksResult = await client.query(
      `SELECT ccl.convoy_id
         FROM cargo_client_links ccl
         JOIN convoys c ON c.id = ccl.convoy_id
        WHERE ccl.client_id = $1
          AND ccl.org_id = $2
          AND c.org_id = $2
          AND c.deleted_at IS NULL`,
      [link.client_id, link.org_id],
    );
    try {
      await client.query(
        'UPDATE cargo_clients SET last_login_at = NOW() WHERE id = $1 AND org_id = $2',
        [link.client_id, link.org_id],
      );
    } catch (_) {}
    return linksResult.rows.map(r => r.convoy_id);
  });

  const secret = process.env.CLIENT_JWT_SECRET ?? process.env.JWT_SECRET;
  if (!secret) return res.status(503).json({ error: 'Auth not configured' });

  const token = jwt.sign(
    { client_id: link.client_id, org_id: link.org_id, convoy_ids },
    secret,
    { expiresIn: '24h', algorithm: 'HS256' },
  );

  // Remove the legacy default-path cookie first. Older builds created it
  // without an explicit Path, which can otherwise leave two same-name cookies
  // alive during rollout.
  res.clearCookie('sonalit_client', { path: '/api/v1/portal/auth' });

  // Scope the portal session to the entire portal API, not /portal/auth.
  // Without an explicit Path, browsers default the cookie to the request
  // directory (/api/v1/portal/auth), so /shipments and /convoy/* requests
  // silently omit the session and bounce the user back to login.
  res.cookie('sonalit_client', token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/v1/portal',
    maxAge: 86400000,
  });

  res.json({ data: { client_id: link.client_id, org_id: link.org_id, convoy_ids } });
}));

// POST /portal/auth/logout
router.post('/logout', asyncHandler(async (req, res) => {
  res.clearCookie('sonalit_client', { path: '/api/v1/portal' });
  res.clearCookie('sonalit_client', { path: '/api/v1/portal/auth' });
  res.json({ ok: true });
}));

// GET /portal/auth/rt-token — Centrifugo connection token for portal clients
router.get('/rt-token', clientAuth, asyncHandler(async (req, res) => {
  const secret = process.env.CENTRIFUGO_TOKEN_HMAC_SECRET;
  if (!secret) return res.status(503).json({ error: 'Realtime not configured' });
  const cfToken = jwt.sign(
    { sub: `portal_client:${req.client.client_id}` },
    secret,
    { expiresIn: '1h', algorithm: 'HS256' },
  );
  res.json({ data: { token: cfToken } });
}));

// POST /portal/auth/rt-sub-token — Centrifugo subscription token for a specific channel
//
// Centrifugo trusts whatever channel this token names, so signing an arbitrary
// one hands the caller that channel's stream. A portal client has exactly one
// legitimate channel shape: portal#<convoy_id>, published by gpsWorker.js and
// portalSecurity.js, and read by the three components under components/portal.
//
// So the channel is checked against the same link set every portal data route
// enforces — the §00 guard in portalConvoy.js and portalClients.js. Without it a
// signed-in client could name portal#<any-convoy>, or an operator channel such
// as org#<org_id>, and Centrifugo would honour it.
router.post('/rt-sub-token', clientAuth, asyncHandler(async (req, res) => {
  const secret = process.env.CENTRIFUGO_TOKEN_HMAC_SECRET;
  if (!secret) return res.status(503).json({ error: 'Realtime not configured' });

  const { channel } = req.body;
  if (!channel || typeof channel !== 'string') {
    return res.status(400).json({ error: 'channel required' });
  }

  // Match the prefix exactly rather than parsing loosely: anything that is not
  // portal#<id> is not a channel this client has any business subscribing to.
  const convoyId = channel.startsWith('portal#') ? channel.slice('portal#'.length) : null;
  if (!convoyId || !req.client.convoy_ids.includes(convoyId)) {
    return res.status(403).json({ error: 'Not authorised for this channel' });
  }

  const sub = `portal_client:${req.client.client_id}`;
  const token = jwt.sign(
    { sub, channel },
    secret,
    { expiresIn: '1h', algorithm: 'HS256' },
  );
  res.json({ data: { token } });
}));

module.exports = router;
