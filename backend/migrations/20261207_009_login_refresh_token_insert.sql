-- Narrow insert path for the existing login bootstrap while the source branch
-- moves to tenant-scoped withOrg insertion. Only the trusted runtime role can call it.
CREATE OR REPLACE FUNCTION public.sonalit_insert_refresh_token(
  p_user_id uuid,
  p_token_hash text,
  p_expires_at timestamptz,
  p_ip inet,
  p_user_agent text
)
RETURNS uuid
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE v_id uuid;
BEGIN
 INSERT INTO public.refresh_tokens(user_id,token_hash,expires_at,ip_address,user_agent,last_seen_at)
 SELECT u.id,p_token_hash,p_expires_at,p_ip,p_user_agent,NOW()
   FROM public.users u
  WHERE u.id=p_user_id AND u.deleted_at IS NULL AND u.status='active'
 RETURNING id INTO v_id;
 IF v_id IS NULL THEN
  RAISE EXCEPTION 'Cannot create refresh token for inactive or missing user' USING ERRCODE='23503';
 END IF;
 RETURN v_id;
END $$;

ALTER FUNCTION public.sonalit_insert_refresh_token(uuid,text,timestamptz,inet,text) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_insert_refresh_token(uuid,text,timestamptz,inet,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sonalit_insert_refresh_token(uuid,text,timestamptz,inet,text) FROM sonalit_app;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_insert_refresh_token(uuid,text,timestamptz,inet,text) TO sonalit_cf_runtime;';
  END IF;
END $grant$;
-- The db-migrate.js runner records this migration after its transaction commits.
