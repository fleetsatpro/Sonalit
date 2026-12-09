'use strict';

async function getSpatialEyeTenantPage({ globalQuery, limit, cursor = null }) {
  if (typeof globalQuery !== 'function') throw new TypeError('globalQuery is required');
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer');

  // The SECURITY DEFINER function exposes only the bounded active-convoy
  // identity page needed by Spatial Eye. It does not expose tenant payload data.
  const result = await globalQuery(
    'SELECT id, org_id FROM public.sonalit_list_active_convoys($1, $2, $3)',
    [cursor?.orgId || null, cursor?.convoyId || null, limit]
  );
  return { rows: result.rows || [] };
}

module.exports = { getSpatialEyeTenantPage };
