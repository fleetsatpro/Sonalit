-- The live schema has one declaratively partitioned operational history table:
-- cds_gps_history (RANGE(created_at)). gps_logs, audit_logs and outbox are ordinary
-- RLS-protected tables in this database and must never be treated as partition parents.
-- Use owner-controlled functions with a single fixed allowlist; do not grant CREATE,
-- DROP, MAINTAIN or BYPASSRLS to the Cloudflare runtime role.

BEGIN;

CREATE OR REPLACE FUNCTION public.ensure_future_partitions(
  p_table text,
  months_ahead integer DEFAULT 3
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  parent_kind "char";
  i integer;
  partition_name text;
  start_date date;
  end_date date;
BEGIN
  IF p_table IS DISTINCT FROM 'cds_gps_history' THEN
    RAISE EXCEPTION 'partition parent is not allowlisted: %', p_table USING ERRCODE = '42501';
  END IF;
  IF months_ahead < 0 OR months_ahead > 12 THEN
    RAISE EXCEPTION 'months_ahead must be between 0 and 12';
  END IF;

  SELECT c.relkind
    INTO parent_kind
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = p_table;

  IF parent_kind IS DISTINCT FROM 'p' THEN
    RAISE EXCEPTION 'public.% is not a partitioned table', p_table USING ERRCODE = '55000';
  END IF;

  FOR i IN 0..months_ahead LOOP
    start_date := date_trunc('month', now() + (i || ' months')::interval)::date;
    end_date := (start_date + interval '1 month')::date;
    partition_name := p_table || '_' || to_char(start_date, 'YYYY_MM');

    IF NOT EXISTS (
      SELECT 1
        FROM pg_inherits i
        JOIN pg_class child ON child.oid = i.inhrelid
        JOIN pg_namespace n ON n.oid = child.relnamespace
        JOIN pg_class parent ON parent.oid = i.inhparent
       WHERE n.nspname = 'public'
         AND parent.relname = p_table
         AND child.relname = partition_name
    ) THEN
      EXECUTE format(
        'CREATE TABLE public.%I PARTITION OF public.%I FOR VALUES FROM (%L) TO (%L)',
        partition_name, p_table, start_date::text, end_date::text
      );
    END IF;
  END LOOP;
END;
$function$;

ALTER FUNCTION public.ensure_future_partitions(text, integer) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.ensure_future_partitions(text, integer) FROM PUBLIC;
DO $grant$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_app') THEN
    GRANT EXECUTE ON FUNCTION public.ensure_future_partitions(text, integer) TO sonalit_app;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    GRANT EXECUTE ON FUNCTION public.ensure_future_partitions(text, integer) TO sonalit_cf_runtime;
  END IF;
END;
$grant$;

CREATE OR REPLACE FUNCTION public.drop_old_partitions(
  p_table text,
  retain_months integer DEFAULT 12
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  parent_oid oid;
  parent_kind "char";
  cutoff date;
  child_name text;
  suffix text;
  part_date date;
  dropped integer := 0;
BEGIN
  IF p_table IS DISTINCT FROM 'cds_gps_history' THEN
    RAISE EXCEPTION 'partition parent is not allowlisted: %', p_table USING ERRCODE = '42501';
  END IF;
  IF retain_months < 1 OR retain_months > 120 THEN
    RAISE EXCEPTION 'retain_months must be between 1 and 120';
  END IF;

  SELECT c.oid, c.relkind
    INTO parent_oid, parent_kind
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = p_table;

  IF parent_oid IS NULL OR parent_kind IS DISTINCT FROM 'p' THEN
    RAISE EXCEPTION 'public.% is not a partitioned table', p_table USING ERRCODE = '55000';
  END IF;

  cutoff := date_trunc('month', now() - (retain_months || ' months')::interval)::date;

  FOR child_name IN
    SELECT child.relname
      FROM pg_inherits i
      JOIN pg_class child ON child.oid = i.inhrelid
      JOIN pg_namespace n ON n.oid = child.relnamespace
     WHERE i.inhparent = parent_oid
       AND n.nspname = 'public'
       AND child.relname ~ '^cds_gps_history_[0-9]{4}_[0-9]{2}$'
  LOOP
    suffix := substring(child_name FROM length(p_table) + 2);
    part_date := to_date(suffix, 'YYYY_MM');
    IF part_date < cutoff THEN
      EXECUTE format('DROP TABLE public.%I', child_name);
      dropped := dropped + 1;
    END IF;
  END LOOP;

  RETURN dropped;
END;
$function$;

ALTER FUNCTION public.drop_old_partitions(text, integer) OWNER TO sonalit;
REVOKE ALL ON FUNCTION public.drop_old_partitions(text, integer) FROM PUBLIC;
DO $grant$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_app') THEN
    GRANT EXECUTE ON FUNCTION public.drop_old_partitions(text, integer) TO sonalit_app;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sonalit_cf_runtime') THEN
    GRANT EXECUTE ON FUNCTION public.drop_old_partitions(text, integer) TO sonalit_cf_runtime;
  END IF;
END;
$grant$;

-- Correct the retention/health registry: the old entries referred to non-partitioned
-- relations and were being counted healthy after their DDL errors were swallowed.
DELETE FROM public.partition_retention
 WHERE table_name IN ('gps_logs', 'audit_logs', 'outbox');
INSERT INTO public.partition_retention(table_name, retain_months)
VALUES ('cds_gps_history', 6)
ON CONFLICT (table_name) DO UPDATE SET retain_months = EXCLUDED.retain_months;

DELETE FROM public.partition_health
 WHERE table_name IN ('gps_logs', 'audit_logs', 'outbox');

DO $health$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'cds_gps_history' AND c.relkind = 'p'
  ) THEN
    PERFORM public.ensure_future_partitions('cds_gps_history', 3);
    INSERT INTO public.partition_health(table_name, checked_at, partitions_ok)
    VALUES ('cds_gps_history', NOW(), true)
    ON CONFLICT (table_name)
    DO UPDATE SET checked_at = NOW(), partitions_ok = true;
  END IF;
END;
$health$;

COMMIT;
