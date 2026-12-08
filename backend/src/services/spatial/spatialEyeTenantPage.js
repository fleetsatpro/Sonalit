'use strict';

async function getSpatialEyeTenantPage({ globalQuery, query, withOrg, limit, cursor = null }) {
  if (typeof globalQuery !== 'function' || typeof query !== 'function' || typeof withOrg !== 'function') {
    throw new TypeError('globalQuery, query and withOrg are required');
  }
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer');

  // The registry is SECURITY DEFINER and returns tenant IDs only. Actual convoy
  // records are then read under each tenant's transaction-scoped RLS context.
  const { rows: tenants = [] } = await globalQuery(
    'SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id'
  );
  const orgIds = tenants
    .map(row => String(row?.org_id || '').trim().toLowerCase())
    .filter(Boolean);

  if (!orgIds.length) return { rows: [] };

  let startIndex = 0;
  if (cursor?.orgId) {
    const cursorIndex = orgIds.indexOf(String(cursor.orgId).toLowerCase());
    if (cursorIndex >= 0) startIndex = cursorIndex;
  }

  const pageRows = [];
  for (let index = startIndex; index < orgIds.length && pageRows.length < limit; index += 1) {
    const orgId = orgIds[index];
    const afterId = cursor && orgId === String(cursor.orgId).toLowerCase()
      ? cursor.convoyId
      : null;
    const remaining = limit - pageRows.length;
    const result = await withOrg(orgId, () => query(
      `SELECT id, org_id
         FROM convoys
        WHERE org_id = $1
          AND status = 'active'
          AND deleted_at IS NULL
          AND ($2::uuid IS NULL OR id > $2::uuid)
        ORDER BY id
        LIMIT $3`,
      [orgId, afterId || null, remaining]
    ));
    pageRows.push(...(result.rows || []));
  }

  return { rows: pageRows.slice(0, limit) };
}

module.exports = { getSpatialEyeTenantPage };
