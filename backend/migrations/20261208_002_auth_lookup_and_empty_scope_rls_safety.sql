-- Repair empty-tenant UUID casts without relaxing tenant isolation.
-- Add a narrow pre-authentication user lookup for the Cloudflare runtime role.
--
-- The legacy permissive policies remain in place for valid tenant contexts,
-- but an absent/empty app.current_org_id now becomes NULL and matches no rows
-- rather than raising PostgreSQL SQLSTATE 22P02.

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
