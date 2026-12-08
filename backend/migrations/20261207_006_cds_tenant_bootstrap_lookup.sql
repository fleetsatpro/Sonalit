-- Background bootstrap needs a tenant list before app.current_org_id exists.
-- Expose only organization IDs to the Cloudflare runtime; never grant table bypass.

CREATE OR REPLACE FUNCTION public.sonalit_list_active_cds_org_ids()
RETURNS TABLE(org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
 SELECT org_id FROM public.cds_trips WHERE org_id IS NOT NULL AND deleted_at IS NULL
 UNION
 SELECT org_id FROM public.cds_bookings WHERE org_id IS NOT NULL AND deleted_at IS NULL
$$;

ALTER FUNCTION public.sonalit_list_active_cds_org_ids() OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_list_active_cds_org_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_list_active_cds_org_ids() FROM sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_list_active_cds_org_ids() TO sonalit_cf_runtime;';
  END IF;
END $grant$;
-- The db-migrate.js runner records this migration after its transaction commits.
