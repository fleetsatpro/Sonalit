-- Narrow owner-controlled maintenance helpers for the Cloudflare runtime.
-- The runtime role does not receive BYPASSRLS, schema CREATE, or object ownership.
-- Every dynamic table operation is constrained to an explicit fixed allowlist.

CREATE OR REPLACE FUNCTION public.sonalit_cf_run_partition_roll()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_tables text[] := ARRAY['gps_logs', 'audit_logs', 'outbox'];
  v_table text;
  v_ok integer := 0;
  v_failed text[] := ARRAY[]::text[];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    BEGIN
      PERFORM public.ensure_future_partitions(v_table, 3);
      INSERT INTO public.partition_health(table_name, checked_at, partitions_ok)
      VALUES (v_table, NOW(), true)
      ON CONFLICT (table_name)
      DO UPDATE SET checked_at = NOW(), partitions_ok = true;
      v_ok := v_ok + 1;
    EXCEPTION WHEN OTHERS THEN
      v_failed := array_append(v_failed, v_table);
      BEGIN
        INSERT INTO public.partition_health(table_name, checked_at, partitions_ok)
        VALUES (v_table, NOW(), false)
        ON CONFLICT (table_name)
        DO UPDATE SET checked_at = NOW(), partitions_ok = false;
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'tables_checked', cardinality(v_tables),
    'tables_ok', v_ok,
    'failed_tables', to_jsonb(v_failed)
  );
END;
$function$;

ALTER FUNCTION public.sonalit_cf_run_partition_roll() OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_cf_run_partition_roll() FROM PUBLIC;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_cf_run_partition_roll() TO sonalit_cf_runtime;';
  END IF;
END $grant$;

CREATE OR REPLACE FUNCTION public.sonalit_cf_run_partition_archive()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_tables text[] := ARRAY['gps_logs', 'audit_logs', 'outbox'];
  v_policy record;
  v_dropped integer := 0;
  v_failed text[] := ARRAY[]::text[];
  v_count integer;
BEGIN
  FOR v_policy IN
    SELECT table_name, retain_months
      FROM public.partition_retention
     WHERE table_name = ANY(v_tables)
     ORDER BY table_name
  LOOP
    BEGIN
      SELECT public.drop_old_partitions(v_policy.table_name, v_policy.retain_months)
        INTO v_count;
      v_dropped := v_dropped + COALESCE(v_count, 0);
    EXCEPTION WHEN OTHERS THEN
      v_failed := array_append(v_failed, v_policy.table_name);
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'policies_checked', (SELECT count(*) FROM public.partition_retention WHERE table_name = ANY(v_tables)),
    'partitions_dropped', v_dropped,
    'failed_tables', to_jsonb(v_failed)
  );
END;
$function$;

ALTER FUNCTION public.sonalit_cf_run_partition_archive() OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_cf_run_partition_archive() FROM PUBLIC;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_cf_run_partition_archive() TO sonalit_cf_runtime;';
  END IF;
END $grant$;

CREATE OR REPLACE FUNCTION public.sonalit_cf_refresh_risk_zone_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtextextended('sonalit:risk_zone_stats_refresh', 0)) THEN
    RETURN jsonb_build_object('refreshed', false, 'reason', 'refresh_already_running');
  END IF;

  REFRESH MATERIALIZED VIEW CONCURRENTLY public.risk_zone_stats;
  RETURN jsonb_build_object('refreshed', true);
END;
$function$;

ALTER FUNCTION public.sonalit_cf_refresh_risk_zone_stats() OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.sonalit_cf_refresh_risk_zone_stats() FROM PUBLIC;
DO $grant$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.sonalit_cf_refresh_risk_zone_stats() TO sonalit_cf_runtime;';
  END IF;
END $grant$;
