'use strict';

const { getSpatialEyeTenantPage } = require('../src/services/spatial/spatialEyeTenantPage');

const orgA = '00000000-0000-0000-0000-000000000001';
const orgB = '11111111-1111-1111-1111-111111111111';
const convoyA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const convoyB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const convoyC = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('Spatial Eye convoy paging under tenant RLS', () => {
  test('uses the security-definer registry and scopes convoy reads one tenant at a time', async () => {
    const globalQuery = jest.fn().mockResolvedValue({ rows: [{ org_id: orgA }, { org_id: orgB }] });
    const scopeCalls = [];
    const queryCalls = [];
    const withOrg = jest.fn(async (orgId, callback) => {
      scopeCalls.push(orgId);
      return callback();
    });
    const query = jest.fn(async (sql, params) => {
      queryCalls.push({ sql, params });
      if (params[0] === orgA) return { rows: [{ id: convoyB, org_id: orgA }] };
      return { rows: [{ id: convoyC, org_id: orgB }, { id: convoyA, org_id: orgB }] };
    });

    const page = await getSpatialEyeTenantPage({
      globalQuery, query, withOrg, limit: 3,
      cursor: { orgId: orgA, convoyId: convoyA },
    });

    expect(globalQuery).toHaveBeenCalledTimes(1);
    expect(globalQuery.mock.calls[0][0]).toContain('public.sonalit_list_active_org_ids()');
    expect(globalQuery.mock.calls[0][0]).not.toContain('FROM convoys');
    expect(scopeCalls).toEqual([orgA, orgB]);
    expect(queryCalls).toHaveLength(2);
    expect(queryCalls[0].sql).toContain('FROM convoys');
    expect(queryCalls[0].sql).toContain("status = 'active'");
    expect(queryCalls[0].params).toEqual([orgA, convoyA, 3]);
    expect(queryCalls[1].params).toEqual([orgB, null, 2]);
    expect(page.rows.map(row => row.id)).toEqual([convoyB, convoyC, convoyA]);
  });

  test('starts from the first tenant when there is no cursor', async () => {
    const globalQuery = jest.fn().mockResolvedValue({ rows: [{ org_id: orgA }, { org_id: orgB }] });
    const query = jest.fn().mockResolvedValue({ rows: [] });
    const withOrg = jest.fn((_orgId, callback) => callback());

    const page = await getSpatialEyeTenantPage({ globalQuery, query, withOrg, limit: 5 });

    expect(query.mock.calls.map(call => call[1])).toEqual([[orgA, null, 5], [orgB, null, 5]]);
    expect(page.rows).toEqual([]);
  });

  test('moves to the first registry tenant if the cursor tenant is no longer active', async () => {
    const globalQuery = jest.fn().mockResolvedValue({ rows: [{ org_id: orgA }, { org_id: orgB }] });
    const query = jest.fn().mockResolvedValue({ rows: [] });
    const withOrg = jest.fn((_orgId, callback) => callback());

    await getSpatialEyeTenantPage({
      globalQuery, query, withOrg, limit: 2,
      cursor: { orgId: '22222222-2222-4222-8222-222222222222', convoyId: convoyA },
    });

    expect(query.mock.calls[0][1]).toEqual([orgA, null, 2]);
  });

  test('rejects missing tenant-scoping dependencies and invalid limits', async () => {
    await expect(getSpatialEyeTenantPage({ limit: 2 })).rejects.toThrow('globalQuery, query and withOrg are required');
    await expect(getSpatialEyeTenantPage({
      globalQuery: jest.fn(), query: jest.fn(), withOrg: jest.fn(), limit: 0,
    })).rejects.toThrow('limit must be a positive integer');
  });
});
