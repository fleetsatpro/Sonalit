-- SJM mission dossier, task-order governance and operational readiness.
-- Existing journeys remain legacy-compatible; new journeys require an approved dossier.
BEGIN;

ALTER TABLE public.sjm_journeys
  ADD COLUMN IF NOT EXISTS mission_dossier_required BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.sjm_journeys
  ALTER COLUMN mission_dossier_required SET DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS public.sjm_mission_dossier_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','APPROVED','SUPERSEDED')),
  dossier JSONB NOT NULL CHECK (jsonb_typeof(dossier)='object'),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  UNIQUE (org_id,journey_id,id),
  UNIQUE (org_id,journey_id,revision),
  FOREIGN KEY (org_id,journey_id)
    REFERENCES public.sjm_journeys(org_id,id) ON DELETE RESTRICT,
  CHECK ((status='APPROVED' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
      OR status<>'APPROVED')
);
CREATE INDEX IF NOT EXISTS idx_sjm_mission_dossier_latest
  ON public.sjm_mission_dossier_revisions(org_id,journey_id,revision DESC);
CREATE INDEX IF NOT EXISTS idx_sjm_mission_dossier_approved
  ON public.sjm_mission_dossier_revisions(org_id,journey_id,approved_at DESC)
  WHERE status='APPROVED';
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_mission_dossier_one_draft
  ON public.sjm_mission_dossier_revisions(org_id,journey_id)
  WHERE status='DRAFT';
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_mission_dossier_one_approved
  ON public.sjm_mission_dossier_revisions(org_id,journey_id)
  WHERE status='APPROVED';

CREATE OR REPLACE FUNCTION public.sjm_mission_dossier_revision_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'SJM mission dossier revisions are retained as an immutable audit history';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.org_id IS DISTINCT FROM OLD.org_id
     OR NEW.journey_id IS DISTINCT FROM OLD.journey_id
     OR NEW.revision IS DISTINCT FROM OLD.revision
     OR NEW.dossier IS DISTINCT FROM OLD.dossier
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'SJM mission dossier content and revision identity are immutable';
  END IF;
  IF OLD.status='DRAFT' AND NEW.status='APPROVED' THEN
    IF NEW.approved_by IS NULL OR NEW.approved_at IS NULL THEN
      RAISE EXCEPTION 'Approving an SJM dossier requires an approving user and timestamp';
    END IF;
  ELSIF OLD.status='DRAFT' AND NEW.status='SUPERSEDED' THEN
    IF NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL THEN
      RAISE EXCEPTION 'A superseded draft cannot acquire approval metadata';
    END IF;
  ELSIF OLD.status='APPROVED' AND NEW.status='SUPERSEDED' THEN
    IF NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at THEN
      RAISE EXCEPTION 'Superseding an approved dossier must preserve its approval record';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid SJM mission dossier revision state transition: % -> %',OLD.status,NEW.status;
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_mission_dossier_revision_guard ON public.sjm_mission_dossier_revisions;
CREATE TRIGGER trg_sjm_mission_dossier_revision_guard
BEFORE UPDATE OR DELETE ON public.sjm_mission_dossier_revisions
FOR EACH ROW EXECUTE FUNCTION public.sjm_mission_dossier_revision_guard();

CREATE TABLE IF NOT EXISTS public.sjm_vehicle_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  inspection_date DATE NOT NULL,
  checklist JSONB NOT NULL CHECK (jsonb_typeof(checklist)='object'),
  not_applicable_reasons JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(not_applicable_reasons)='object'),
  result TEXT NOT NULL CHECK (result IN ('PASS','HOLD')),
  notes TEXT CHECK (notes IS NULL OR length(notes)<=2000),
  checked_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sjm_vehicle_inspection_na_reasons_valid CHECK (
    (not_applicable_reasons - 'stretcher_if_required' - 'satellite_communications' = '{}'::jsonb)
    AND checklist->>'fuel' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'engine_oil' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'coolant' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'brake_fluid' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'electricals' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'tyres' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'spare_tyre_pressure' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'spare_wheel' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'jack_wheel_brace' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'seatbelts' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'vehicle_documents' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'fire_extinguisher' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'first_aid_kit' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'warning_triangles' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'high_visibility_vests' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'towing_equipment' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'communications' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'phone_charger' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'network_coverage' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'tracking_device' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'maps_navigation' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'food_water' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND checklist->>'roadside_safety' IS DISTINCT FROM 'NOT_APPLICABLE'
    AND (checklist->>'stretcher_if_required' IS DISTINCT FROM 'NOT_APPLICABLE' OR not_applicable_reasons ? 'stretcher_if_required')
    AND (checklist->>'satellite_communications' IS DISTINCT FROM 'NOT_APPLICABLE' OR not_applicable_reasons ? 'satellite_communications')
    AND ((not_applicable_reasons ? 'stretcher_if_required') IS FALSE OR (
      checklist->>'stretcher_if_required'='NOT_APPLICABLE'
      AND jsonb_typeof(not_applicable_reasons->'stretcher_if_required')='string'
      AND COALESCE(length(trim(not_applicable_reasons->>'stretcher_if_required')),0) BETWEEN 5 AND 400
    ))
    AND ((not_applicable_reasons ? 'satellite_communications') IS FALSE OR (
      checklist->>'satellite_communications'='NOT_APPLICABLE'
      AND jsonb_typeof(not_applicable_reasons->'satellite_communications')='string'
      AND COALESCE(length(trim(not_applicable_reasons->>'satellite_communications')),0) BETWEEN 5 AND 400
    ))
  ),
  FOREIGN KEY (org_id,journey_id)
    REFERENCES public.sjm_journeys(org_id,id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_sjm_vehicle_inspection_latest
  ON public.sjm_vehicle_inspections(org_id,journey_id,vehicle_id,inspection_date DESC,checked_at DESC);

CREATE TABLE IF NOT EXISTS public.sjm_operational_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  incident_ref TEXT NOT NULL,
  incident_type TEXT NOT NULL CHECK (incident_type IN (
    'vehicle_breakdown','road_traffic_collision','medical_assistance',
    'security_concern','communications_failure','flight_disruption','other'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('LOW','MODERATE','HIGH','CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN','MONITORING','RESOLVED','CLOSED')),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 180),
  occurred_at TIMESTAMPTZ NOT NULL,
  location_label TEXT CHECK (location_label IS NULL OR length(location_label)<=240),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id,journey_id,id),
  UNIQUE (org_id,journey_id,incident_ref),
  FOREIGN KEY (org_id,journey_id)
    REFERENCES public.sjm_journeys(org_id,id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_sjm_operational_incidents_journey
  ON public.sjm_operational_incidents(org_id,journey_id,created_at DESC);

CREATE TABLE IF NOT EXISTS public.sjm_incident_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  incident_id UUID NOT NULL,
  update_type TEXT NOT NULL CHECK (update_type IN ('INITIAL','SITREP','STATUS_CHANGE','RESOLUTION')),
  narrative TEXT NOT NULL CHECK (length(trim(narrative)) BETWEEN 10 AND 4000),
  current_situation TEXT CHECK (current_situation IS NULL OR length(current_situation)<=2000),
  actions_recorded TEXT CHECK (actions_recorded IS NULL OR length(actions_recorded)<=2000),
  assistance_required TEXT CHECK (assistance_required IS NULL OR length(assistance_required)<=1200),
  next_update_at TIMESTAMPTZ,
  status_after_update TEXT NOT NULL
    CHECK (status_after_update IN ('OPEN','MONITORING','RESOLVED','CLOSED')),
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (org_id,journey_id,incident_id)
    REFERENCES public.sjm_operational_incidents(org_id,journey_id,id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_sjm_incident_updates_incident
  ON public.sjm_incident_updates(org_id,journey_id,incident_id,created_at DESC);

CREATE OR REPLACE FUNCTION public.sjm_mission_ledger_append_only()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  RAISE EXCEPTION 'SJM operational inspection and incident update history is append-only';
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_vehicle_inspections_append_only ON public.sjm_vehicle_inspections;
CREATE TRIGGER trg_sjm_vehicle_inspections_append_only
BEFORE UPDATE OR DELETE ON public.sjm_vehicle_inspections
FOR EACH ROW EXECUTE FUNCTION public.sjm_mission_ledger_append_only();
DROP TRIGGER IF EXISTS trg_sjm_incident_updates_append_only ON public.sjm_incident_updates;
CREATE TRIGGER trg_sjm_incident_updates_append_only
BEFORE UPDATE OR DELETE ON public.sjm_incident_updates
FOR EACH ROW EXECUTE FUNCTION public.sjm_mission_ledger_append_only();

DO $sjm$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'sjm_mission_dossier_revisions','sjm_vehicle_inspections',
    'sjm_operational_incidents','sjm_incident_updates'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('DROP POLICY IF EXISTS sjm_org_isolation ON public.%I',t);
    EXECUTE format('CREATE POLICY sjm_org_isolation ON public.%I USING (org_id=current_setting(''app.current_org_id'',true)::uuid) WITH CHECK (org_id=current_setting(''app.current_org_id'',true)::uuid)',t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_hardening ON public.%I',t);
    EXECUTE format('CREATE POLICY tenant_isolation_hardening ON public.%I AS RESTRICTIVE FOR ALL USING (org_id::text=NULLIF(current_setting(''app.current_org_id'',true),'''')) WITH CHECK (org_id::text=NULLIF(current_setting(''app.current_org_id'',true),''''))',t);
  END LOOP;
END
$sjm$;

GRANT SELECT,INSERT,UPDATE ON public.sjm_mission_dossier_revisions TO sonalit_app;
GRANT SELECT,INSERT ON public.sjm_vehicle_inspections TO sonalit_app;
GRANT SELECT,INSERT,UPDATE ON public.sjm_operational_incidents TO sonalit_app;
GRANT SELECT,INSERT ON public.sjm_incident_updates TO sonalit_app;

CREATE TABLE IF NOT EXISTS public.sjm_daily_report_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  report_date DATE NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 999),
  report_reference TEXT NOT NULL CHECK (length(trim(report_reference)) BETWEEN 3 AND 160),
  activity_log JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(activity_log)='array'),
  task_update TEXT NOT NULL CHECK (length(trim(task_update)) BETWEEN 10 AND 5000),
  issues TEXT CHECK (issues IS NULL OR length(issues)<=3000),
  future_intentions TEXT NOT NULL CHECK (length(trim(future_intentions)) BETWEEN 10 AND 3000),
  threat_posture TEXT CHECK (threat_posture IS NULL OR length(threat_posture)<=2500),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','APPROVED','SUPERSEDED')),
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  UNIQUE (org_id,journey_id,report_date,id),
  UNIQUE (org_id,journey_id,report_date,revision),
  UNIQUE (org_id,journey_id,report_reference),
  FOREIGN KEY (org_id,journey_id) REFERENCES public.sjm_journeys(org_id,id) ON DELETE RESTRICT,
  CHECK ((status='APPROVED' AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status<>'APPROVED')
);
CREATE INDEX IF NOT EXISTS idx_sjm_daily_report_latest
  ON public.sjm_daily_report_revisions(org_id,journey_id,report_date DESC,revision DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_daily_report_one_draft
  ON public.sjm_daily_report_revisions(org_id,journey_id,report_date) WHERE status='DRAFT';
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_daily_report_one_approved
  ON public.sjm_daily_report_revisions(org_id,journey_id,report_date) WHERE status='APPROVED';

CREATE OR REPLACE FUNCTION public.sjm_daily_report_revision_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'SJM daily task report revisions are retained as an immutable audit history'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.org_id IS DISTINCT FROM OLD.org_id
     OR NEW.journey_id IS DISTINCT FROM OLD.journey_id OR NEW.report_date IS DISTINCT FROM OLD.report_date
     OR NEW.revision IS DISTINCT FROM OLD.revision OR NEW.day_number IS DISTINCT FROM OLD.day_number
     OR NEW.report_reference IS DISTINCT FROM OLD.report_reference OR NEW.activity_log IS DISTINCT FROM OLD.activity_log
     OR NEW.task_update IS DISTINCT FROM OLD.task_update
     OR NEW.issues IS DISTINCT FROM OLD.issues OR NEW.future_intentions IS DISTINCT FROM OLD.future_intentions
     OR NEW.threat_posture IS DISTINCT FROM OLD.threat_posture OR NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'SJM daily task report content and revision identity are immutable';
  END IF;
  IF OLD.status='DRAFT' AND NEW.status='APPROVED' THEN
    IF NEW.approved_by IS NULL OR NEW.approved_at IS NULL THEN
      RAISE EXCEPTION 'Approving a daily task report requires a supervisor and timestamp';
    END IF;
  ELSIF OLD.status='DRAFT' AND NEW.status='SUPERSEDED' THEN
    IF NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL THEN
      RAISE EXCEPTION 'A superseded daily report draft cannot acquire approval metadata';
    END IF;
  ELSIF OLD.status='APPROVED' AND NEW.status='SUPERSEDED' THEN
    IF NEW.approved_by IS DISTINCT FROM OLD.approved_by OR NEW.approved_at IS DISTINCT FROM OLD.approved_at THEN
      RAISE EXCEPTION 'Superseding an approved daily report must preserve its approval record';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid SJM daily report revision state transition: % -> %',OLD.status,NEW.status;
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_daily_report_revision_guard ON public.sjm_daily_report_revisions;
CREATE TRIGGER trg_sjm_daily_report_revision_guard
BEFORE UPDATE OR DELETE ON public.sjm_daily_report_revisions
FOR EACH ROW EXECUTE FUNCTION public.sjm_daily_report_revision_guard();

ALTER TABLE public.sjm_daily_report_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sjm_daily_report_revisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sjm_org_isolation ON public.sjm_daily_report_revisions;
CREATE POLICY sjm_org_isolation ON public.sjm_daily_report_revisions
  USING (org_id=current_setting('app.current_org_id',true)::uuid)
  WITH CHECK (org_id=current_setting('app.current_org_id',true)::uuid);
DROP POLICY IF EXISTS tenant_isolation_hardening ON public.sjm_daily_report_revisions;
CREATE POLICY tenant_isolation_hardening ON public.sjm_daily_report_revisions AS RESTRICTIVE FOR ALL
  USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
  WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));
GRANT SELECT,INSERT,UPDATE ON public.sjm_daily_report_revisions TO sonalit_app;

COMMIT;
