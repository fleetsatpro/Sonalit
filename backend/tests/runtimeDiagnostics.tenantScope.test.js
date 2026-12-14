const mockQuery = jest.fn();
const mockGetOrgId = jest.fn();
const mockRunWithOrgContext = jest.fn((_orgId, callback) => callback());

jest.mock('../src/config/database', () => ({ query: mockQuery }));
jest.mock('../src/utils/tenantContext', () => ({
  getOrgId: mockGetOrgId,
  runWithOrgContext: mockRunWithOrgContext,
}));

const {
  recordRuntimeDiagnostic,
  purgeRuntimeDiagnostics,
} = require('../src/utils/runtimeDiagnostics');

describe('runtime diagnostics tenant scope', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetOrgId.mockReturnValue(null);
    mockQuery.mockResolvedValue({ rows: [{ id: 42, occurred_at: new Date('2026-12-11T00:00:00.000Z') }] });
  });

  test('does not attempt a global or NULL-org insert without trusted tenant context', async () => {
    await expect(recordRuntimeDiagnostic({
      level: 'error',
      event: 'test.no_tenant',
      message: 'No tenant context',
    })).resolves.toBeNull();

    expect(mockQuery).not.toHaveBeenCalled();
    expect(mockRunWithOrgContext).not.toHaveBeenCalled();
  });

  test('binds inserts to the active tenant and preserves the tenant context', async () => {
    const orgId = '11111111-1111-4111-8111-111111111111';
    mockGetOrgId.mockReturnValue(orgId);

    await expect(recordRuntimeDiagnostic({
      level: 'warn',
      event: 'test.tenant_scoped',
      message: 'Tenant-scoped diagnostic',
    })).resolves.toMatchObject({ id: 42 });

    expect(mockRunWithOrgContext).toHaveBeenCalledWith(orgId, expect.any(Function));
    expect(mockQuery).toHaveBeenCalledTimes(1);
    const [sql, params] = mockQuery.mock.calls[0];
    expect(sql).toMatch(/INSERT INTO runtime_diagnostics/i);
    expect(sql).toMatch(/request_id, org_id/i);
    expect(params[7]).toBe(orgId);
  });

  test('accepts an explicit tenant only through the tenant-context guard', async () => {
    const orgId = '22222222-2222-4222-8222-222222222222';

    await recordRuntimeDiagnostic({
      level: 'info',
      event: 'test.explicit_tenant',
      message: 'Explicitly scoped diagnostic',
      orgId,
    });

    expect(mockRunWithOrgContext).toHaveBeenCalledWith(orgId, expect.any(Function));
    expect(mockQuery.mock.calls[0][1][7]).toBe(orgId);
  });

  test('retention cleanup is a no-op outside tenant context', async () => {
    await expect(purgeRuntimeDiagnostics(30)).resolves.toBeUndefined();
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test('retention cleanup is scoped to the active tenant', async () => {
    const orgId = '33333333-3333-4333-8333-333333333333';
    mockGetOrgId.mockReturnValue(orgId);

    await purgeRuntimeDiagnostics(14);

    const [sql, params] = mockQuery.mock.calls[0];
    expect(sql).toMatch(/DELETE FROM runtime_diagnostics WHERE org_id = \$2/i);
    expect(params).toEqual([14, orgId]);
  });
});
