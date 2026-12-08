'use strict';

const { getSpatialEyeTenantPage } = require('../src/services/spatial/spatialEyeTenantPage');

const orgA = '00000000-0000-0000-0000-000000000001';
const convoyA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('Spatial Eye convoy paging under tenant RLS', () => {
  test('delegates to the bounded security-definer convoy registry', async () => {
    const rows = [{ id: convoyA, org_id: orgA }];
    const globalQuery = jest.fn().mockResolvedValue({ rows });

    const page = await getSpatialEyeTenantPage({
      globalQuery,
      limit: 25,
      cursor: { orgId: orgA, convoyId: convoyA },
    });

    expect(globalQuery).toHaveBeenCalledWith(
      'SELECT id, org_id FROM public.sonalit_list_active_convoys($1, $2, $3)',
      [orgA, convoyA, 25],
    );
    expect(page.rows).toEqual(rows);
  });

  test('starts from the beginning and returns an empty array when no active convoys exist', async () => {
    const globalQuery = jest.fn().mockResolvedValue({ rows: null });

    const page = await getSpatialEyeTenantPage({ globalQuery, limit: 25 });

    expect(globalQuery).toHaveBeenCalledWith(
      'SELECT id, org_id FROM public.sonalit_list_active_convoys($1, $2, $3)',
      [null, null, 25],
    );
    expect(page.rows).toEqual([]);
  });

  test('rejects invalid limits and missing privileged query access', async () => {
    await expect(getSpatialEyeTenantPage({ limit: 25 })).rejects.toThrow('globalQuery is required');
    await expect(getSpatialEyeTenantPage({ globalQuery: jest.fn(), limit: 0 })).rejects.toThrow('limit must be a positive integer');
  });
});
