-- Global SECURITY DEFINER lookup functions are reserved for the Cloudflare
-- background runtime. Tenant-scoped application sessions must use RLS-scoped
-- tables after SET LOCAL ROLE sonalit_app and app.current_org_id is established.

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
  WHEN 'knox_session' THEN
   SELECT gd.org_id INTO v_org_id
     FROM public.knox_remote_sessions k
     JOIN public.guardian_devices gd ON gd.id=k.device_id AND gd.deleted_at IS NULL
    WHERE k.id=p_resource_id LIMIT 1;
  WHEN 'panic_event' THEN SELECT p.org_id INTO v_org_id FROM public.panic_events p WHERE p.id=p_resource_id LIMIT 1;
  WHEN 'field_officer' THEN SELECT f.org_id INTO v_org_id FROM public.field_officers f WHERE f.id=p_resource_id LIMIT 1;
  ELSE RAISE EXCEPTION 'Unsupported Sonalit resource type: %',p_resource_type USING ERRCODE='22023';
 END CASE;
 RETURN v_org_id;
END $$;

REVOKE ALL ON FUNCTION public.sonalit_list_active_org_ids() FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_resolve_org_id(text,uuid) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_resolve_vehicle_context(uuid) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_guardian_device_by_token(text) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_lookup_guardian_device_token(text) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_recover_guardian_device(text,text) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_claim_enrollment_code(text) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) FROM sonalit_app;
REVOKE ALL ON FUNCTION public.sonalit_recover_guardian_device_token(text,text) FROM sonalit_app;
REVOKE ALL ON public.sonalit_active_convoys FROM sonalit_app;

DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_list_active_org_ids() TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_id(text,uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_vehicle_context(uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_list_active_convoys(uuid,uuid,integer) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_guardian_device_by_token(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_guardian_device_token(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device(text,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_claim_enrollment_code(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_resolve_org_officer(uuid,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_recover_guardian_device_token(text,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT SELECT ON public.sonalit_active_convoys TO sonalit_cf_runtime;';
  END IF;
END $grant$;
-- The db-migrate.js runner records this migration after its transaction commits.
