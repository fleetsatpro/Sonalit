-- Repair empty-tenant UUID casts without relaxing tenant isolation.
-- Add a narrow pre-authentication user lookup for the Cloudflare runtime role.
--
-- The legacy permissive policies remain in place for valid tenant contexts,
-- but an absent/empty app.current_org_id now becomes NULL and matches no rows
-- rather than raising PostgreSQL SQLSTATE 22P02.

-- Fail fast rather than holding long DDL locks on busy tenant tables.
SET LOCAL lock_timeout = '8s';
SET LOCAL statement_timeout = '120s';

CREATE OR REPLACE FUNCTION public.sonalit_lookup_user_for_auth(p_user_id uuid)
RETURNS TABLE(id uuid, email character varying, name character varying, role character varying, status character varying, org_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT u.id, u.email, u.name, u.role, u.status, u.org_id
    FROM public.users AS u
   WHERE u.id = p_user_id
     AND u.deleted_at IS NULL
   LIMIT 1
$function$;

ALTER FUNCTION public.sonalit_lookup_user_for_auth(uuid) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) FROM sonalit_app;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) TO sonalit_cf_runtime;


-- Narrow bootstrap lookups: these credentials are needed before a tenant
-- context exists. Return only the minimum row needed by the caller.

CREATE OR REPLACE FUNCTION public.sonalit_lookup_field_device_by_token(p_token_hash character)
RETURNS SETOF public.field_devices
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT d.* FROM public.field_devices d
   WHERE d.token_hash = p_token_hash
     AND d.status = 'active'
     AND d.revoked_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_field_device_by_pairing_code(p_code_hash character)
RETURNS SETOF public.field_devices
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT d.* FROM public.field_devices d
   WHERE d.pairing_code_hash = p_code_hash
     AND d.status <> 'revoked'
     AND d.pairing_expires_at > NOW()
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_tracking_qr(p_token_hash character)
RETURNS SETOF public.tracking_qr_codes
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT q.* FROM public.tracking_qr_codes q
   WHERE q.token_hash = p_token_hash
     AND q.deleted_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_tracking_session(p_token_hash character)
RETURNS SETOF public.tracking_sessions
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT s.* FROM public.tracking_sessions s
   WHERE s.session_token_hash = p_token_hash
     AND s.deleted_at IS NULL
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_portal_token(p_token_hash text)
RETURNS TABLE(
  id uuid,
  org_id uuid,
  convoy_id uuid,
  cargo_owner_ref character varying,
  expires_at timestamptz,
  revoked_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT p.id, p.org_id, p.convoy_id, p.cargo_owner_ref, p.expires_at, p.revoked_at
    FROM public.portal_tokens p
   WHERE p.token_hash = p_token_hash
   LIMIT 1
$function$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(p_email text)
RETURNS TABLE(id uuid, org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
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

CREATE OR REPLACE FUNCTION public.sonalit_consume_client_magic_link(p_token_hash text)
RETURNS TABLE(id uuid, client_id uuid, org_id uuid, expires_at timestamptz, used_at timestamptz)
LANGUAGE sql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  UPDATE public.client_magic_links m
     SET used_at = NOW()
   WHERE m.token_hash = p_token_hash
     AND m.used_at IS NULL
     AND m.expires_at > NOW()
  RETURNING m.id, m.client_id, m.org_id, m.expires_at, m.used_at
$function$;

ALTER FUNCTION public.sonalit_lookup_field_device_by_token(character) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_field_device_by_pairing_code(character) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_tracking_qr(character) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_tracking_session(character) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_portal_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_consume_client_magic_link(text) OWNER TO sonalit;

REVOKE ALL ON FUNCTION public.sonalit_lookup_field_device_by_token(character) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_field_device_by_pairing_code(character) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_tracking_qr(character) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_tracking_session(character) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_portal_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_consume_client_magic_link(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_device_by_token(character) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_device_by_pairing_code(character) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_tracking_qr(character) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_tracking_session(character) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_portal_token(text) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_cargo_client_for_magic_link(text) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_consume_client_magic_link(text) TO sonalit_cf_runtime;


-- CFO mobile sign-in is another pre-tenant boundary. Resolve one unambiguous
-- email+convoy assignment, and return only the claims/PIN hash required to
-- authenticate that exact pairing.
CREATE OR REPLACE FUNCTION public.sonalit_lookup_cfo_for_convoy(
  p_email text,
  p_convoy_identifier text
)
RETURNS TABLE(
  id uuid,
  name character varying,
  email character varying,
  org_id uuid,
  status character varying,
  password_hash character varying,
  convoy_id uuid,
  convoy_name character varying,
  route_origin character varying,
  route_destination character varying,
  convoy_status character varying
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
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

ALTER FUNCTION public.sonalit_lookup_cfo_for_convoy(text,text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_lookup_cfo_for_convoy(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_cfo_for_convoy(text,text) TO sonalit_cf_runtime;



-- Enrollment codes are the bootstrap credential for legacy/mobile enrollment.
-- Lookup returns a candidate without consuming it; claim is a separate atomic
-- one-time update after the caller has resolved and validated the tenant.
CREATE OR REPLACE FUNCTION public.sonalit_lookup_enrollment_code(
  p_code text,
  p_device_id text
)
RETURNS TABLE(id uuid, org_id uuid, used_at timestamptz, used_device_id text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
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

CREATE OR REPLACE FUNCTION public.sonalit_claim_enrollment_code(p_code text)
RETURNS TABLE(id uuid, org_id uuid)
LANGUAGE sql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  UPDATE public.enrollment_codes e
     SET used_at = NOW()
   WHERE e.code = p_code
     AND e.used_at IS NULL
     AND e.expires_at > NOW()
     AND e.org_id IS NOT NULL
  RETURNING e.id, e.org_id
$function$;

ALTER FUNCTION public.sonalit_lookup_enrollment_code(text,text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_claim_enrollment_code(text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_lookup_enrollment_code(text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_claim_enrollment_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_enrollment_code(text,text) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_claim_enrollment_code(text) TO sonalit_cf_runtime;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_field_officer_badge(text,uuid) TO sonalit_cf_runtime;

-- Resend's webhook is keyed by provider id before the tenant row is known.
-- Resolve only its notification id and tenant, then continue inside withOrg.
CREATE OR REPLACE FUNCTION public.sonalit_lookup_email_notification_by_provider_id(p_provider_email_id text)
RETURNS TABLE(id uuid, org_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT e.id, e.org_id
    FROM public.email_notifications e
   WHERE e.provider_email_id = p_provider_email_id
   LIMIT 1
$function$;

ALTER FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sonalit_lookup_email_notification_by_provider_id(text) TO sonalit_cf_runtime;

-- Preserve each policy's existing roles, permissive/restrictive mode and
-- command scope. Change only legacy direct casts of the tenant GUC.
DO $rls_empty_scope$
DECLARE
  policy_row RECORD;
  using_expr TEXT;
  check_expr TEXT;
  alter_sql TEXT;
  raw_guc CONSTANT TEXT := 'current_setting(''app.current_org_id''::text, true)';
  safe_guc CONSTANT TEXT := 'NULLIF(current_setting(''app.current_org_id''::text, true), ''''::text)';
BEGIN
  FOR policy_row IN
    SELECT
      n.nspname AS schema_name,
      c.relname AS table_name,
      p.polname AS policy_name,
      pg_get_expr(p.polqual, p.polrelid) AS using_expression,
      pg_get_expr(p.polwithcheck, p.polrelid) AS check_expression
    FROM pg_policy AS p
    JOIN pg_class AS c ON c.oid = p.polrelid
    JOIN pg_namespace AS n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND (
        COALESCE(pg_get_expr(p.polqual, p.polrelid), '')
          LIKE '%(current_setting(''app.current_org_id''::text, true))::uuid%'
        OR
        COALESCE(pg_get_expr(p.polwithcheck, p.polrelid), '')
          LIKE '%(current_setting(''app.current_org_id''::text, true))::uuid%'
      )
  LOOP
    using_expr := policy_row.using_expression;
    check_expr := policy_row.check_expression;

    IF using_expr IS NOT NULL THEN
      using_expr := replace(using_expr, raw_guc, safe_guc);
    END IF;
    IF check_expr IS NOT NULL THEN
      check_expr := replace(check_expr, raw_guc, safe_guc);
    END IF;

    alter_sql := format(
      'ALTER POLICY %I ON %I.%I',
      policy_row.policy_name,
      policy_row.schema_name,
      policy_row.table_name
    );
    IF using_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' USING (%s)', using_expr);
    END IF;
    IF check_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' WITH CHECK (%s)', check_expr);
    END IF;

    EXECUTE alter_sql;
  END LOOP;
END
$rls_empty_scope$;

COMMENT ON FUNCTION public.sonalit_lookup_user_for_auth(uuid) IS
  'Narrow pre-authentication identity lookup for sonalit_cf_runtime; tenant scope is derived from the signed JWT user UUID, and direct users-table access is not granted.';
