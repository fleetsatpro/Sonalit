require('dotenv').config();
const { Pool, Client, types } = require('pg');
const logger = require('../utils/logger');
const { getOrgId, getTenantDbClient } = require('../utils/tenantContext');

// pg returns NUMERIC/DECIMAL columns (type OID 1700) as strings to preserve
// arbitrary precision. This app treats those columns (speed, fuel_level,
// coordinates, monetary amounts) as numbers throughout the frontend, so parse
// them as floats at the driver level — otherwise e.g. `vehicle.speed.toFixed()`
// throws "not a function" because speed is the string "0.00".
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));

if (!process.env.DATABASE_URL) {
  require('../utils/logger').warn('DATABASE_URL not set — database queries will fai// Cloudflare Workers use Hyperdrive as the shared regional connection pool.
// A process-global node-postgres Pool is not safe for request-scoped Worker
// execution: its clients can be retained across isolates/request lifetimes and
// pool.connect() can time out before a query reaches Hyperdrive. Use one
// short-lived pg Client per operation; Hyperdrive pools the origin connections.
// Node/Railway continues to use the conventional long-lived Pool.
const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers';
const statementTimeout = isCloudflareRuntime ? null : '-c statement_timeout=30000';
const rlsOrgOption = process.env.INTEL_ORG_ID
  ? `-c app.current_org_id=${process.env.INTEL_ORG_ID}`
  : null;
const pgStartupOptions = [statementTimeout, rlsOrgOption].filter(Boolean).join(' ');

const connectionConfig = {
  connectionString: process.env.DATABASE_URL || 'postgresql://invalid:invalid@localhost/invalid',
  connectionTimeoutMillis: Math.max(1000, Number(process.env.PG_CONNECTION_TIMEOUT_MS || 5000)),
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  ...(pgStartupOptions ? { options: pgStartupOptions } : {}),
  ...(isCloudflareRuntime ? { query_timeout: 30000 } : {}),
};

function createCloudflareClient() {
  const client = new Client(connectionConfig);
  let connectPromise = null;
  let endPromise = null;

  client.on('error', (err) => {
    logger.error('Unexpected Hyperdrive PostgreSQL client error', err);
  });

  // Retain the pg.PoolClient-shaped release method for existing transaction
  // helpers. It is idempotent, and ends only this request's Client.
  client.release = () => {
    if (!endPromise) {
      endPromise = client.end().catch((err) => {
        logger.warn(`Hyperdrive PostgreSQL client close failed: ${err.message}`);
      });
    }
    return endPromise;
  };

  client.connectForSonalit = () => {
    if (!connectPromise) {
      connectPromise = client.connect().then(() => {
        logger.info('New Hyperdrive PostgreSQL client connected');
        return client;
      });
    }
    return connectPromise;
  };

  return client;
}

function createCloudflarePoolAdapter() {
  return {
    async connect() {
      const client = createCloudflareClient();
      await client.connectForSonalit();
      return client;
    },

    async query(text, params) {
      const client = await this.connect();
      try {
        return await client.query(text, params);
      } finally {
        await client.release();
      }
    },

    // The adapter owns no idle clients; each operation closes its Client.
    async end() {},
    on() { return this; },
  };
}

const pool = isCloudflareRuntime
  ? createCloudflarePoolAdapter()
  : new Pool({
    ...connectionConfig,
    max: Math.max(1, Number(process.env.PG_POOL_MAX || 20)),
    idleTimeoutMillis: Math.max(1000, Number(process.env.PG_IDLE_TIMEOUT_MS || 30000)),
  });

if (!isCloudflareRuntime) {
  pool.on('error', (err) => {
    logger.error('Unexpected PostgreSQL pool error', err);
  });

  pool.on('connect', () => {
    logger.info(`New PostgreSQL client connected${process.env.INTEL_ORG_ID ? `; RLS org=${process.env.INTEL_ORG_ID}` : ''}`);
  });
}

// Background workers that operate on behalf of a tenant need an explicit RLS
// context before they can see tenant rows. HTTP requests use withOrg()/req.db;
// the intelligence worker supplies INTEL_ORG_ID and therefore gets the same
// fail-closed isolation without leaking a session-level tenant between users.

);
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
    await client.release();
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

module.exports = { pool, query, globalQuery, healthCheck, isCloudflareRuntime };
