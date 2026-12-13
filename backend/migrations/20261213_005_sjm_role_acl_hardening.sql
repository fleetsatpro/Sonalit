-- Tighten SJM runtime grants against the database owner's pre-existing default ACL.
-- These objects are created by sonalit, whose default privileges grant broad
-- CRUD access to the app role. Revoke that inherited grant, then apply the
-- least-privilege operations required by each SJM workflow. Runtime roles are
-- explicitly covered because preview and production role membership differs.
BEGIN;

DO $sjm_acl$
DECLARE
  v_role TEXT;
  v_table TEXT;
BEGIN
  FOREACH v_role IN ARRAY ARRAY[
    'sonalit_app',
    'sonalit_cf_runtime',
    'sonalit_preview_runtime'
  ] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_role) THEN
      FOREACH v_table IN ARRAY ARRAY[
        'sjm_mission_dossier_revisions',
        'sjm_vehicle_inspections',
        'sjm_operational_incidents',
        'sjm_incident_updates',
        'sjm_daily_report_revisions',
        'sjm_incident_command_events',
        'sjm_commercial_quotes',
        'sjm_commercial_quote_lines',
        'sjm_authorised_service_orders',
        'sjm_service_order_lines',
        'sjm_service_fulfilment_events'
      ] LOOP
        EXECUTE format(
          'REVOKE ALL PRIVILEGES ON TABLE public.%I FROM %I',
          v_table,
          v_role
        );
      END LOOP;

      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.sjm_mission_dossier_revisions TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT ON TABLE public.sjm_vehicle_inspections TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.sjm_operational_incidents TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT ON TABLE public.sjm_incident_updates TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.sjm_daily_report_revisions TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT ON TABLE public.sjm_incident_command_events TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.sjm_commercial_quotes TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sjm_commercial_quote_lines TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.sjm_authorised_service_orders TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT ON TABLE public.sjm_service_order_lines TO %I', v_role);
      EXECUTE format('GRANT SELECT, INSERT ON TABLE public.sjm_service_fulfilment_events TO %I', v_role);
    END IF;
  END LOOP;
END
$sjm_acl$;

COMMIT;
