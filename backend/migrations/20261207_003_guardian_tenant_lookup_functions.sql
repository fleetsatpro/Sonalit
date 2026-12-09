-- Narrow SECURITY DEFINER functions for Guardian device recovery and officer resolution.
-- They expose identifiers and one authenticated device token only after a badge + Android ID
-- pair resolves to exactly one active device. Runtime/app roles never receive BYPASSRLS.

CREATE OR REPLACE FUNCTION public.sonalit_resolve_org_officer(p_device_id uuid,p_badge text)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE v_id uuid; v_org_id uuid; v_count integer;
BEGIN
 IF p_device_id IS NOT NULL THEN
   SELECT f.id,f.org_id INTO v_id,v_org_id
     FROM public.field_officers f
    WHERE f.device_id=p_device_id
    ORDER BY f.org_id,f.id LIMIT 1;
 ELSE
   IF NULLIF(btrim(p_badge),'') IS NULL THEN RETURN; END IF;
   SELECT count(*) INTO v_count
     FROM public.field_officers f
    WHERE btrim(f.badge_number)=btrim(p_badge);
   IF v_count <> 1 THEN RETURN; END IF;
   SELECT f.id,f.org_id INTO v_id,v_org_id
     FROM public.field_officers f
    WHERE btrim(f.badge_number)=btrim(p_badge)
    LIMIT 1;
 END IF;
 IF v_id IS NOT NULL THEN RETURN QUERY SELECT v_id,v_org_id; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.sonalit_recover_guardian_device_token(p_badge text,p_android_id text)
RETURNS TABLE(id uuid,org_id uuid,officer_id uuid,token uuid,status text,enrolled_at timestamptz,android_id text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
 WITH matches AS (
   SELECT d.id,d.org_id,f.id AS officer_id,d.token,d.status,d.enrolled_at,d.android_id
     FROM public.field_officers f
     JOIN public.guardian_devices d ON d.id=f.device_id AND d.org_id=f.org_id
    WHERE btrim(f.badge_number)=btrim(p_badge)
      AND btrim(d.android_id)=btrim(p_android_id)
      AND d.deleted_at IS NULL
    ORDER BY d.id
    LIMIT 2
 )
 SELECT m.id,m.org_id,m.officer_id,m.token,m.status,m.enrolled_at,m.android_id
   FROM matches m
  WHERE (SELECT count(*) FROM matches)=1
$$;

ALTER FUNCTION public.sonalit_resolve_org_officer(uuid,text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_recover_guardian_device_token(text,text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_recover_guardian_device_token(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device_token(text,text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device_token(text,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
-- The db-migrate.js runner records this migration after its transaction commits.
