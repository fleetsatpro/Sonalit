-- Add a tenant-safe Guardian officer fallback for legacy device identities.
-- Device org_id is authoritative. Name/badge recovery is tenant-local whenever
-- the device has an org; tenantless recovery requires one unique global match.

CREATE OR REPLACE FUNCTION public.sonalit_resolve_org_officer(p_device_id uuid,p_badge text)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE
  v_id uuid;
  v_device_org uuid;
  v_org_id uuid;
  v_count integer;
BEGIN
  IF p_device_id IS NOT NULL THEN
    SELECT d.org_id INTO v_device_org
      FROM public.guardian_devices d
     WHERE d.id = p_device_id AND d.deleted_at IS NULL
     LIMIT 1;

    IF v_device_org IS NOT NULL THEN
      SELECT f.id INTO v_id
        FROM public.field_officers f
       WHERE f.device_id = p_device_id
         AND f.org_id = v_device_org
       ORDER BY f.id
       LIMIT 1;

      IF v_id IS NULL AND NULLIF(btrim(p_badge), '') IS NOT NULL THEN
        SELECT count(*) INTO v_count
          FROM public.field_officers f
         WHERE f.org_id = v_device_org
           AND (
             lower(btrim(f.badge_number)) = lower(btrim(p_badge))
             OR lower(btrim(f.name)) = lower(btrim(p_badge))
           );

        IF v_count = 1 THEN
          SELECT f.id INTO v_id
            FROM public.field_officers f
           WHERE f.org_id = v_device_org
             AND (
               lower(btrim(f.badge_number)) = lower(btrim(p_badge))
               OR lower(btrim(f.name)) = lower(btrim(p_badge))
             )
           ORDER BY f.id
           LIMIT 1;
        END IF;
      END IF;

      -- The tenant is retained even when no officer can be resolved.
      RETURN QUERY SELECT v_id, v_device_org;
      RETURN;
    END IF;
  END IF;

  IF NULLIF(btrim(p_badge), '') IS NULL THEN
    RETURN;
  END IF;

  -- If no device tenant is available, derive one only from a globally unique
  -- badge/name match. Ambiguous identities fail closed.
  SELECT count(*) INTO v_count
    FROM public.field_officers f
   WHERE f.org_id IS NOT NULL
     AND (
       lower(btrim(f.badge_number)) = lower(btrim(p_badge))
       OR lower(btrim(f.name)) = lower(btrim(p_badge))
     );

  IF v_count <> 1 THEN RETURN; END IF;

  SELECT f.id, f.org_id INTO v_id, v_org_id
    FROM public.field_officers f
   WHERE f.org_id IS NOT NULL
     AND (
       lower(btrim(f.badge_number)) = lower(btrim(p_badge))
       OR lower(btrim(f.name)) = lower(btrim(p_badge))
     )
   ORDER BY f.org_id, f.id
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
