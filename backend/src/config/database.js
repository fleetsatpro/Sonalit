require('dotenv').config();
const { Pool, types } = require('pg');
const logger = require('../utils/logger');
const { getOrgId, getTenantDbClient } = require('../utils/tenantContext');

// pg returns NUMERIC/DECIMAL columns (type OID 1700) as strings to preserve
// arbitrary precision. This app treats those columns (speed, fuel_level,
// coordinates, monetary amounts) as numbers throughout the frontend, so parse
// them as floats at the driver level — otherwise e.g. `vehicle.speed.toFixed()`
// throws "not a function" because speed is the string "0.00".
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));

if (!process.env.DATABASE_URL) {
  require('../utils/logger').warn('DATABASE_URL not set — database queries will fail');
}

// Background workers that operate on behalf of a tenant need an explicit RLS
// context before they can see tenant rows. HTTP requests use withOrg()/req.db;
// the intelligence worker supplies INTEL_ORG_ID and therefore gets the same
// fail-closed isolation without leaking a session-level tenant between users.
const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers';
const statementTimeout = isCloudflareRuntime ? null : '-c statement_timeout=30000';
const rlsOrgOption = process.env.INTEL_ORG_ID
  ? `-c app.current_org_id=${process.env.INTEL_ORG_ID}`
  : null;
const pgStartupOptions = [statementTimeout, rlsOrgOption].filter(Boolean).join(' ');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://invalid:invalid@localhost/invalid',
  max: Math.max(1, Number(process.env.PG_POOL_MAX || 20)),
  idleTimeoutMillis: Math.max(1000, Number(process.env.PG_IDLE_TIMEOUT_MS || 30000)),
  connectionTimeoutMillis: Math.max(1000, Number(process.env.PG_CONNECTION_TIMEOUT_MS || 5000)),
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  ...(pgStartupOptions ? { options: pgStartupOptions } : {}),
  ...(isCloudflareRuntime ? { query_timeout: 30000 } : {}),
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', err);
});

pool.on('connect', () => {
  logger.info(`New PostgreSQL client connected${process.env.INTEL_ORG_ID ? `; RLS org=${process.env.INTEL_ORG_ID}` : ''}`);
});

async function tenantQuery(orgId, text, params) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE sonalit_app');
    await client.query('SELECT set_config($1, $2, true)', ['app.current_org_id', orgId]);
    const result = await client.query(text, params);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw err;
  } finally {
    client.release();
  }
}

async function query(text, params) {
  const start = Date.now();
  const orgId = getOrgId();
  const activeClient = getTenantDbClient();
  if (!orgId) {
    throw new Error('tenant_scope_required: use globalQuery() only for explicit global/bootstrap operations');
  }
  try {
    // If already inside withOrg(), reuse that transaction instead of opening a
    // second connection. This preserves transaction atomicity and prevents a
    // nested legacy helper from observing pre-commit state on another client.
    const result = activeClient
      ? await activeClient.query(text, params)
      : await tenantQuery(orgId, text, params);
    const duration = Date.now() - start;
    if (duration > 1000) {
      logger.warn(`Slow query detected (${duration}ms): ${text.substring(0, 100)}`);
    }
    return result;
  } catch (err) {
    logger.error(`Database query error: ${err.message}\nQuery: ${text}`);
    throw err;
  }
}

async function healthCheck() {
  const result = await globalQuery('SELECT NOW() AS now');
  return result.rows[0].now;
}

async function globalQuery(text, params) {
  if (getOrgId()) throw new Error('global_query_forbidden_inside_tenant_context');
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    if (duration > 1000) logger.warn(`Slow global query detected (${duration}ms): ${text.substring(0, 100)}`);
    return result;
  } catch (err) {
    logger.error(`Global database query error: ${err.message}\nQuery: ${text}`);
    throw err;
  }
}

module.exports = { pool, query, globalQuery, healthCheck };
