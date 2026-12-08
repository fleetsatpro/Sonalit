-- Cloudflare runtime tenant lookups; isolated validation branch first.
-- SECURITY DEFINER functions are owned by sonalit. Runtime roles do not bypass RLS.

CREATE OR REPLACE FUNCTION public.sonalit_list_active_org_ids()
RETURNS TABLE (org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$ SELECT DISTINCT u.org_id FROM public.users u WHERE u.org_id IS NOT NULL AND u.deleted_at IS NULL $$;

CREATE OR REPLACE FUNCTION public.sonalit_resolve_org_id(p_resource_type text,p_resource_id uuid)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$
DECLARE v_org_id uuid;
BEGIN
 IF p_resource_id IS NULL THEN RETURN NULL; END IF;
 CASE lower(coalesce(p_resource_type,''))
  WHEN 'vehicle' THEN SELECT v.org_id INTO v_org_id FROM public.vehicles v WHERE v.id=p_resource_id AND v.deleted_at IS NULL LIMIT 1;
  WHEN 'convoy' THEN SELECT c.org_id INTO v_org_id FROM public.convoys c WHERE c.id=p_resource_id AND c.deleted_at IS NULL LIMIT 1;
  WHEN 'alert' THEN SELECT a.org_id INTO v_org_id FROM public.alerts a WHERE a.id=p_resource_id AND a.deleted_at IS NULL LIMIT 1;
  WHEN 'email_notification' THEN SELECT e.org_id INTO v_org_id FROM public.email_notifications e WHERE e.id=p_resource_id LIMIT 1;
  WHEN 'device' THEN SELECT d.org_id INTO v_org_id FROM public.guardian_devices d WHERE d.id=p_resource_id AND d.deleted_at IS NULL LIMIT 1;
  WHEN 'knox_session' THEN SELECT k.org_id INTO v_org_id FROM public.knox_remote_sessions k WHERE k.id=p_resource_id LIMIT 1;
  WHEN 'panic_event' THEN SELECT p.org_id INTO v_org_id FROM public.panic_events p WHERE p.id=p_resource_id LIMIT 1;
  WHEN 'field_officer' THEN SELECT f.org_id INTO v_org_id FROM public.field_officers f WHERE f.id=p_resource_id LIMIT 1;
  ELSE RAISE EXCEPTION 'Unsupported Sonalit resource type: %',p_resource_type USING ERRCODE='22023';
 END CASE;
 RETURN v_org_id;
END $$;

CREATE OR REPLACE FUNCTION public.sonalit_resolve_vehicle_context(p_vehicle_id uuid)
RETURNS TABLE(vehicle_org_id uuid,convoy_org_id uuid,active_convoy_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$ SELECT v.org_id,c.org_id,c.id FROM public.vehicles v LEFT JOIN public.convoys c ON c.id=v.assigned_convoy_id AND c.deleted_at IS NULL WHERE v.id=p_vehicle_id AND v.deleted_at IS NULL LIMIT 1 $$;

CREATE OR REPLACE VIEW public.sonalit_active_convoys WITH (security_barrier=true) AS
 SELECT c.id,c.org_id,c.status,c.deleted_at FROM public.convoys c WHERE c.org_id IS NOT NULL AND c.status='active' AND c.deleted_at IS NULL;

CREATE OR REPLACE FUNCTION public.sonalit_list_active_convoys(p_after_org uuid DEFAULT NULL,p_after_id uuid DEFAULT NULL,p_limit integer DEFAULT 25)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$
 SELECT c.id,c.org_id FROM public.sonalit_active_convoys c
 WHERE p_after_org IS NULL OR c.org_id>p_after_org OR (c.org_id=p_after_org AND c.id>COALESCE(p_after_id,'00000000-0000-0000-0000-000000000000'::uuid))
 ORDER BY c.org_id,c.id LIMIT GREATEST(1,LEAST(COALESCE(p_limit,25),100))
$$;

CREATE OR REPLACE FUNCTION public.sonalit_guardian_device_by_token(p_token text)
RETURNS SETOF public.guardian_devices
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$ SELECT d.* FROM public.guardian_devices d WHERE d.token::text=btrim(p_token) AND d.deleted_at IS NULL LIMIT 1 $$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_guardian_device_token(p_token text)
RETURNS TABLE(id uuid,org_id uuid,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$ SELECT d.id,d.org_id,d.status FROM public.guardian_devices d WHERE d.token::text=btrim(p_token) AND d.deleted_at IS NULL LIMIT 1 $$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_field_officer_badge(p_badge text,p_org_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$ SELECT f.id,f.org_id FROM public.field_officers f WHERE btrim(f.badge_number)=btrim(p_badge) AND (p_org_id IS NULL OR f.org_id=p_org_id) ORDER BY f.org_id,f.id LIMIT 2 $$;

CREATE OR REPLACE FUNCTION public.sonalit_recover_guardian_device(p_badge text,p_android_id text)
RETURNS TABLE(device_id uuid,org_id uuid,officer_id uuid,status text,enrolled_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$
 WITH matches AS (
  SELECT d.id AS device_id,d.org_id,f.id AS officer_id,d.status,d.enrolled_at
  FROM public.field_officers f JOIN public.guardian_devices d ON d.id=f.device_id AND d.org_id=f.org_id
  WHERE btrim(f.badge_number)=btrim(p_badge) AND btrim(d.android_id)=btrim(p_android_id) AND d.deleted_at IS NULL
  ORDER BY d.id LIMIT 2
 )
 SELECT m.device_id,m.org_id,m.officer_id,m.status,m.enrolled_at FROM matches m WHERE (SELECT count(*) FROM matches)=1
$$;

CREATE OR REPLACE FUNCTION public.sonalit_claim_enrollment_code(p_code text)
RETURNS TABLE(id uuid,org_id uuid)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,public
AS $$
 UPDATE public.enrollment_codes e SET used_at=NOW()
 WHERE upper(btrim(e.code))=upper(btrim(p_code)) AND e.used_at IS NULL AND e.expires_at>NOW() AND e.org_id IS NOT NULL
 RETURNING e.id,e.org_id
$$;

ALTER FUNCTION public.sonalit_list_active_org_ids() OWNER TO sonalit;
ALTER FUNCTION public.sonalit_resolve_org_id(text,uuid) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_resolve_vehicle_context(uuid) OWNER TO sonalit;
ALTER VIEW public.sonalit_active_convoys OWNER TO sonalit;
ALTER FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_guardian_device_by_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_guardian_device_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_recover_guardian_device(text,text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_claim_enrollment_code(text) OWNER TO sonalit;

REVOKE ALL ON FUNCTION public.sonalit_list_active_org_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_resolve_org_id(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_resolve_vehicle_context(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_guardian_device_by_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_guardian_device_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_recover_guardian_device(text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_claim_enrollment_code(text) FROM PUBLIC;
REVOKE ALL ON public.sonalit_active_convoys FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.sonalit_list_active_org_ids() TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_list_active_org_ids() TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_id(text,uuid) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_id(text,uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_resolve_vehicle_context(uuid) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_vehicle_context(uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT SELECT ON public.sonalit_active_convoys TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT SELECT ON public.sonalit_active_convoys TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_guardian_device_by_token(text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_guardian_device_by_token(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_guardian_device_token(text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_guardian_device_token(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device(text,text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device(text,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
GRANT EXECUTE ON FUNCTION public.sonalit_claim_enrollment_code(text) TO sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_claim_enrollment_code(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;

-- The db-migrate.js runner records this migration after its transaction commits.
