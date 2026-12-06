-- Tenant-scope sensitive operational tables. Keep runtime roles NO BYPASSRLS.
ALTER TABLE public.runtime_diagnostics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS runtime_diagnostics_tenant_scope ON public.runtime_diagnostics;
CREATE POLICY runtime_diagnostics_tenant_scope ON public.runtime_diagnostics FOR ALL TO sonalit_app
USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));

ALTER TABLE public.handover_officer_pins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS handover_officer_pins_tenant_scope ON public.handover_officer_pins;
CREATE POLICY handover_officer_pins_tenant_scope ON public.handover_officer_pins FOR ALL TO sonalit_app
USING (EXISTS(SELECT 1 FROM public.users u WHERE u.id=handover_officer_pins.user_id AND u.org_id::text=NULLIF(current_setting('app.current_org_id',true),'')))
WITH CHECK (EXISTS(SELECT 1 FROM public.users u WHERE u.id=handover_officer_pins.user_id AND u.org_id::text=NULLIF(current_setting('app.current_org_id',true),'')));

ALTER TABLE public.convoy_risk_zones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS convoy_risk_zones_tenant_scope ON public.convoy_risk_zones;
CREATE POLICY convoy_risk_zones_tenant_scope ON public.convoy_risk_zones FOR ALL TO sonalit_app
USING (EXISTS(SELECT 1 FROM public.convoys c WHERE c.id=convoy_risk_zones.convoy_id AND c.org_id::text=NULLIF(current_setting('app.current_org_id',true),'') AND c.deleted_at IS NULL))
WITH CHECK (EXISTS(SELECT 1 FROM public.convoys c WHERE c.id=convoy_risk_zones.convoy_id AND c.org_id::text=NULLIF(current_setting('app.current_org_id',true),'') AND c.deleted_at IS NULL));

INSERT INTO public.schema_migrations(filename) VALUES ('20261207_002_rls_tenant_scoping_for_ops_tables.sql') ON CONFLICT(filename) DO NOTHING;
