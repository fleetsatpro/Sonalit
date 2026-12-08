-- Keep Guardian identity resolution anchored to the device's persisted tenant.
-- An unlinked device still has an authoritative org_id; lack of a field-officer
-- link must not erase that tenant or cause a cross-tenant badge fallback.

CREATE OR REPLACE FUNCTION public.sonalit_resolve_org_officer(p_device_id uuid,p_badge text)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE v_id uuid; v_org_id uuid; v_count integer;
BEGIN
 IF p_device_id IS NOT NULL THEN
   SELECT d.org_id INTO v_org_id
     FROM public.guardian_devices d
    WHERE d.id = p_device_id AND d.deleted_at IS NULL
    LIMIT 1;

   IF v_org_id IS NULL THEN
     RETURN;
   END IF;

   SELECT f.id INTO v_id
     FROM public.field_officers f
    WHERE f.device_id = p_device_id
      AND f.org_id = v_org_id
    ORDER BY f.id
    LIMIT 1;

   -- Return the device tenant even when no officer is currently linked.
   RETURN QUERY SELECT v_id, v_org_id;
   RETURN;
 END IF;

 IF NULLIF(btrim(p_badge),'') IS NULL THEN
   RETURN;
 END IF;

 -- Badge-only recovery is allowed only when it resolves to one tenant-owned row.
 SELECT count(*) INTO v_count
   FROM public.field_officers f
  WHERE btrim(f.badge_number) = btrim(p_badge)
    AND f.org_id IS NOT NULL;

 IF v_count <> 1 THEN
   RETURN;
 END IF;

 SELECT f.id, f.org_id INTO v_id, v_org_id
   FROM public.field_officers f
  WHERE btrim(f.badge_number) = btrim(p_badge)
    AND f.org_id IS NOT NULL
  LIMIT 1;

 IF v_id IS NOT NULL AND v_org_id IS NOT NULL THEN
   RETURN QUERY SELECT v_id, v_org_id;
 END IF;
END
$$;

ALTER FUNCTION public.sonalit_resolve_org_officer(uuid,text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;

-- The db-migrate.js runner records this migration after its transaction commits.
