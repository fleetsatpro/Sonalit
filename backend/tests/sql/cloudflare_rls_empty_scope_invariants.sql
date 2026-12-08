\set ON_ERROR_STOP on

-- Reproduce the PostgreSQL/Hyperdrive lifecycle: a transaction-local custom
-- GUC is reset at COMMIT. The next unscoped runtime query must fail closed,
-- not raise SQLSTATE 22P02.
BEGIN;
SET LOCAL ROLE sonalit_cf_runtime;
SELECT set_config('app.current_org_id', '00000000-0000-0000-0000-000000000001', true);
COMMIT;

BEGIN;
SET LOCAL ROLE sonalit_cf_runtime;
DO $rls_empty_context$
DECLARE
  visible_users bigint;
BEGIN
  IF COALESCE(current_setting('app.current_org_id', true), '') <> '' THEN
    RAISE EXCEPTION 'expected blank or absent tenant context after transaction reset';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM pg_policies
     WHERE schemaname = 'public'
       AND (
         (position('(current_setting(''app.current_org_id''::text, true))::uuid' IN coalesce(qual, '')) > 0
          AND position('NULLIF(current_setting' IN coalesce(qual, '')) = 0)
         OR
         (position('(current_setting(''app.current_org_id''::text, true))::uuid' IN coalesce(with_check, '')) > 0
          AND position('NULLIF(current_setting' IN coalesce(with_check, '')) = 0)
       )
  ) THEN
    RAISE EXCEPTION 'unsafe direct tenant UUID cast remains in a public RLS policy';
  END IF;

  SELECT count(*) INTO visible_users FROM public.users;
  IF visible_users <> 0 THEN
    RAISE EXCEPTION 'unscoped runtime unexpectedly saw % users', visible_users;
  END IF;

  -- These functions are intentionally callable before tenant context exists.
  PERFORM 1 FROM public.sonalit_lookup_user_for_auth('00000000-0000-0000-0000-000000000000'::uuid);
  PERFORM 1 FROM public.sonalit_lookup_field_device_by_token(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_field_device_by_pairing_code(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_tracking_qr(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_tracking_session(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_portal_token(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_cargo_client_for_magic_link('not-a-real-client@example.invalid');
  PERFORM 1 FROM public.sonalit_consume_client_magic_link(repeat('0', 64));
  PERFORM 1 FROM public.sonalit_lookup_cfo_for_convoy('not-a-cfo@example.invalid', 'not-a-convoy');
  PERFORM 1 FROM public.sonalit_lookup_email_notification_by_provider_id('not-a-provider-id');
END
$rls_empty_context$;
ROLLBACK;
