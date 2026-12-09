-- Restore the applied auth/bootstrap and empty-context RLS safety migration.
-- This file is reconstructed from the live schema definition and grants. It is
-- deliberately idempotent so a clean migration replay reaches the same safe
-- lookup surface as the production database.

CREATE OR REPLACE FUNCTION public.sonalit_consume_client_magic_link(p_token_hash text)
RETURNS TABLE(id uuid, client_id uuid, org_id uuid, expires_at timestamptz, used_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  UPDATE public.client_magic_links m
     SET used_at = NOW()
   WHERE m.token_hash = p_token_hash
     AND m.used_at IS NULL
     AND m.expires_at > NOW()
  RETURNING m.id, m.client_id, m.org_id, m.expires_at, m.used_at
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(p_email text)
RETURNS TABLE(id uuid, org_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  WITH matches AS (
    SELECT c.id, c.org_id
      FROM public.cargo_clients c
     WHERE lower(c.email) = lower(p_email)
       AND c.deleted_at IS NULL
     ORDER BY c.org_id, c.id
     LIMIT 2
  )
  SELECT m.id, m.org_id
    FROM matches m
   WHERE (SELECT count(*) FROM matches) = 1
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_cfo_for_convoy(p_email text, p_convoy_identifier text)
RETURNS TABLE(
  id uuid,
  name varchar,
  email varchar,
  org_id uuid,
  status varchar,
  password_hash varchar,
  convoy_id uuid,
  convoy_name varchar,
  route_origin varchar,
  route_destination varchar,
  convoy_status varchar
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  WITH matches AS (
    SELECT
      u.id, u.name, u.email, u.org_id, u.status, u.password_hash,
      c.id AS convoy_id, c.name AS convoy_name,
      c.route_origin, c.route_destination, c.status AS convoy_status
    FROM public.users u
    JOIN public.convoy_cfos cc
      ON cc.cfo_user_id = u.id
     AND cc.org_id = u.org_id
    JOIN public.convoys c
      ON c.id = cc.convoy_id
     AND c.org_id = u.org_id
    WHERE lower(u.email) = lower(p_email)
      AND (c.id::text = p_convoy_identifier OR lower(c.name) = lower(p_convoy_identifier))
      AND u.role = 'cfo'
      AND u.deleted_at IS NULL
      AND c.deleted_at IS NULL
    LIMIT 2
  )
  SELECT m.*
    FROM matches m
   WHERE (SELECT count(*) FROM matches) = 1
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_email_notification_by_provider_id(p_provider_email_id text)
RETURNS TABLE(id uuid, org_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT e.id, e.org_id
    FROM public.email_notifications e
   WHERE e.provider_email_id = p_provider_email_id
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_enrollment_code(p_code text, p_device_id text)
RETURNS TABLE(id uuid, org_id uuid, used_at timestamptz, used_device_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT e.id, e.org_id, e.used_at, e.used_device_id
    FROM public.enrollment_codes e
   WHERE e.code = p_code
     AND e.org_id IS NOT NULL
     AND (
       (e.used_at IS NULL AND e.expires_at > NOW())
       OR e.used_device_id = p_device_id
     )
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_field_device_by_pairing_code(p_code_hash text)
RETURNS SETOF public.field_devices
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT d.* FROM public.field_devices d
   WHERE d.pairing_code_hash::text = p_code_hash
     AND d.status <> 'revoked'
     AND d.pairing_expires_at > NOW()
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_field_device_by_token(p_token_hash text)
RETURNS SETOF public.field_devices
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT d.* FROM public.field_devices d
   WHERE d.token_hash::text = p_token_hash
     AND d.status = 'active'
     AND d.revoked_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_portal_token(p_token_hash text)
RETURNS TABLE(
  id uuid,
  org_id uuid,
  convoy_id uuid,
  cargo_owner_ref varchar,
  expires_at timestamptz,
  revoked_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT p.id, p.org_id, p.convoy_id, p.cargo_owner_ref, p.expires_at, p.revoked_at
    FROM public.portal_tokens p
   WHERE p.token_hash = p_token_hash
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_tracking_qr(p_token_hash text)
RETURNS SETOF public.tracking_qr_codes
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT q.* FROM public.tracking_qr_codes q
   WHERE q.token_hash::text = p_token_hash
     AND q.deleted_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_tracking_session(p_token_hash text)
RETURNS SETOF public.tracking_sessions
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT s.* FROM public.tracking_sessions s
   WHERE s.session_token_hash::text = p_token_hash
     AND s.deleted_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_user_for_auth(p_user_id uuid)
RETURNS TABLE(id uuid, email varchar, name varchar, role varchar, status varchar, org_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT u.id, u.email, u.name, u.role, u.status, u.org_id
    FROM public.users AS u
   WHERE u.id = p_user_id
     AND u.deleted_at IS NULL
   LIMIT 1
$function$;

ALTER FUNCTION public.sonalit_consume_client_magic_link(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_cfo_for_convoy(text, text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_enrollment_code(text, text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_field_device_by_pairing_code(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_field_device_by_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_portal_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_tracking_qr(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_tracking_session(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_user_for_auth(uuid) OWNER TO sonalit;

REVOKE ALL ON FUNCTION public.sonalit_consume_client_magic_link(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_cfo_for_convoy(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_enrollment_code(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_field_device_by_pairing_code(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_field_device_by_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_portal_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_tracking_qr(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_tracking_session(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) FROM PUBLIC;

DO $grant$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_consume_client_magic_link(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_cfo_for_convoy(text, text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_enrollment_code(text, text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_device_by_pairing_code(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_device_by_token(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_portal_token(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_tracking_qr(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_tracking_session(text) TO sonalit_cf_runtime';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) TO sonalit_cf_runtime';
  END IF;
END
$grant$;

-- Most tenant tables share the same fail-closed policy. It compares text
-- values to NULLIF(current_setting(...), '') so absent/empty context never
-- triggers an invalid UUID cast or widens access.
DO $tenant_policies$
DECLARE
  v_table record;
BEGIN
  FOR v_table IN
    SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a
        ON a.attrelid = c.oid
       AND a.attname = 'org_id'
       AND a.attnum > 0
       AND NOT a.attisdropped
     WHERE n.nspname = 'public'
       AND c.relkind IN ('r', 'p')
       AND c.relrowsecurity
       AND c.relname <> 'runtime_diagnostics'
     ORDER BY c.relname
  LOOP
    IF NOT EXISTS (
      SELECT 1
        FROM pg_policy p
       WHERE p.polrelid = format('public.%I', v_table.relname)::regclass
         AND p.polname = 'tenant_isolation_hardening'
    ) THEN
      EXECUTE format(
        'CREATE POLICY tenant_isolation_hardening ON public.%I FOR ALL TO PUBLIC ' ||
        'USING ((org_id)::text = NULLIF(current_setting(''app.current_org_id'', true), '''')) ' ||
        'WITH CHECK ((org_id)::text = NULLIF(current_setting(''app.current_org_id'', true), ''''))',
        v_table.relname
      );
    END IF;
  END LOOP;
END
$tenant_policies$;

-- The runtime diagnostics table deliberately retains its narrower app-role
-- policy rather than receiving the general PUBLIC tenant policy.
DO $runtime_diagnostics$
BEGIN
  IF to_regclass('public.runtime_diagnostics') IS NOT NULL
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_app') THEN
    EXECUTE 'ALTER TABLE public.runtime_diagnostics ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS runtime_diagnostics_tenant_scope ON public.runtime_diagnostics';
    EXECUTE
      'CREATE POLICY runtime_diagnostics_tenant_scope ON public.runtime_diagnostics FOR ALL TO sonalit_app ' ||
      'USING ((org_id)::text = NULLIF(current_setting(''app.current_org_id'', true), '''')) ' ||
      'WITH CHECK ((org_id)::text = NULLIF(current_setting(''app.current_org_id'', true), ''''))';
  END IF;
END
$runtime_diagnostics$;
