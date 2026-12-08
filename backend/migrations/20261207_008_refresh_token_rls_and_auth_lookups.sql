-- Tenant-scope refresh tokens while retaining narrow pre-authentication lookups.
-- The runtime role can resolve a login by email and a refresh cookie by its hash;
-- it cannot directly scan or mutate the refresh_tokens table.

CREATE OR REPLACE FUNCTION public.sonalit_lookup_user_for_login(p_email text)
RETURNS TABLE(id uuid,email text,name text,role text,status text,org_id uuid,password_hash text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
 SELECT u.id,u.email,u.name,u.role,u.status,u.org_id,u.password_hash
   FROM public.users u
  WHERE u.email=p_email AND u.deleted_at IS NULL
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.sonalit_lookup_refresh_token(p_token_hash text)
RETURNS TABLE(id uuid,uid uuid,email text,name text,role text,org_id uuid,status text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
 SELECT rt.id,u.id,u.email,u.name,u.role,u.org_id,u.status
   FROM public.refresh_tokens rt
   JOIN public.users u ON u.id=rt.user_id
  WHERE rt.token_hash=p_token_hash
    AND rt.used_at IS NULL
    AND rt.revoked_at IS NULL
    AND rt.expires_at>NOW()
    AND u.deleted_at IS NULL
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.sonalit_revoke_user_refresh_tokens(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE v_count integer;
BEGIN
 DELETE FROM public.refresh_tokens WHERE user_id=p_user_id;
 GET DIAGNOSTICS v_count = ROW_COUNT;
 RETURN v_count;
END $$;

ALTER FUNCTION public.sonalit_lookup_user_for_login(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_lookup_refresh_token(text) OWNER TO sonalit;
ALTER FUNCTION public.sonalit_revoke_user_refresh_tokens(uuid) OWNER TO sonalit;

REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_login(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_user_for_login(text) FROM sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_user_for_login(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;

REVOKE ALL ON FUNCTION public.sonalit_lookup_refresh_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_lookup_refresh_token(text) FROM sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_lookup_refresh_token(text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;

REVOKE ALL ON FUNCTION public.sonalit_revoke_user_refresh_tokens(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_revoke_user_refresh_tokens(uuid) FROM sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_revoke_user_refresh_tokens(uuid) TO sonalit_cf_runtime;';
  END IF;
END $grant$;

ALTER TABLE public.refresh_tokens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS refresh_tokens_tenant_scope ON public.refresh_tokens;
CREATE POLICY refresh_tokens_tenant_scope ON public.refresh_tokens FOR ALL TO sonalit_app
USING (
 EXISTS (
  SELECT 1 FROM public.users u
   WHERE u.id=refresh_tokens.user_id
     AND u.org_id::text=NULLIF(current_setting('app.current_org_id',true),'')
     AND u.deleted_at IS NULL
 )
)
WITH CHECK (
 EXISTS (
  SELECT 1 FROM public.users u
   WHERE u.id=refresh_tokens.user_id
     AND u.org_id::text=NULLIF(current_setting('app.current_org_id',true),'')
     AND u.deleted_at IS NULL
 )
);
-- The db-migrate.js runner records this migration after its transaction commits.
