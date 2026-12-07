describe('Cloudflare Hyperdrive PostgreSQL adapter', () => {
  const originalEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    CLOUDFLARE_WORKERS: process.env.CLOUDFLARE_WORKERS,
    RUNTIME_PROVIDER: process.env.RUNTIME_PROVIDER,
    PG_CONNECTION_TIMEOUT_MS: process.env.PG_CONNECTION_TIMEOUT_MS,
  };

  afterEach(() => {
    jest.resetModules();
    jest.dontMock('pg');
    jest.dontMock('dotenv');
    jest.dontMock('../src/utils/logger');
    jest.dontMock('../src/utils/tenantContext');
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test('creates a fresh pg.Client for global queries and tenant transactions, never a global Pool', async () => {
    const clients = [];
    const poolConstructor = jest.fn(() => {
      throw new Error('Cloudflare runtime must not instantiate pg.Pool');
    });

    class MockClient {
      constructor(config) {
        this.config = config;
        this.connected = false;
        this.ended = false;
        this.statements = [];
        clients.push(this);
      }

      on() { return this; }

      async connect() {
        if (this.ended) throw new Error('client already ended');
        this.connected = true;
        return this;
      }

      async query(sql, params) {
        if (!this.connected || this.ended) throw new Error('client is not connected');
        this.statements.push({ sql, params });
        return { rows: [{ ok: true }], rowCount: 1 };
      }

      async end() {
        this.ended = true;
        return undefined;
      }
    }

    const tenantState = { orgId: null, dbClient: null };
    jest.doMock('pg', () => ({
      Pool: poolConstructor,
      Client: MockClient,
      types: { setTypeParser: jest.fn() },
    }));
    jest.doMock('dotenv', () => ({ config: jest.fn() }));
    jest.doMock('../src/utils/logger', () => ({
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    }));
    jest.doMock('../src/utils/tenantContext', () => ({
      getOrgId: () => tenantState.orgId,
      getTenantDbClient: () => tenantState.dbClient,
      normalizeOrgId: (value) => /^[0-9a-f-]{36}$/i.test(String(value)) ? String(value).toLowerCase() : null,
      runWithOrgContext: (orgId, fn, dbClient = null) => {
        const previous = { ...tenantState };
        tenantState.orgId = orgId;
        tenantState.dbClient = dbClient;
        return Promise.resolve().then(fn).finally(() => {
          tenantState.orgId = previous.orgId;
          tenantState.dbClient = previous.dbClient;
        });
      },
    }));

    process.env.DATABASE_URL = 'postgresql://hyperdrive.test/sonalit';
    process.env.NODE_ENV = 'production';
    process.env.CLOUDFLARE_WORKERS = 'true';
    process.env.RUNTIME_PROVIDER = 'cloudflare-workers';
    process.env.PG_CONNECTION_TIMEOUT_MS = '10000';

    const database = require('../src/config/database');
    expect(database.isCloudflareRuntime).toBe(true);
    expect(poolConstructor).not.toHaveBeenCalled();

    const globalResult = await database.globalQuery('SELECT 1');
    expect(globalResult.rows[0].ok).toBe(true);
    expect(clients).toHaveLength(1);
    expect(clients[0].ended).toBe(true);
    expect(clients[0].config.connectionString).toBe(process.env.DATABASE_URL);

    const { withOrg } = require('../src/utils/orgScopedDb');
    const orgId = '00000000-0000-0000-0000-000000000001';
    const tenantResult = await withOrg(orgId, async (client) => {
      expect(client.connected).toBe(true);
      await client.query('SELECT tenant-scoped data');
      return { ok: true };
    });

    expect(tenantResult).toEqual({ ok: true });
    expect(clients).toHaveLength(2);
    expect(clients[1].statements.map((entry) => entry.sql)).toEqual([
      'BEGIN',
      'SET LOCAL ROLE sonalit_app',
      'SELECT set_config($1, $2, true)',
      'SELECT tenant-scoped data',
      'COMMIT',
    ]);
    expect(clients[1].ended).toBe(true);
    expect(poolConstructor).not.toHaveBeenCalled();
  });
});
