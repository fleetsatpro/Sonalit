-- Append-only command, notification and evacuation events for SJM incidents.
BEGIN;

CREATE TABLE IF NOT EXISTS public.sjm_incident_command_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  incident_id UUID NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'NOTIFICATION_SENT',
    'CONTACT_UNREACHABLE',
    'ACKNOWLEDGEMENT_RECEIVED',
    'DECISION_RECORDED',
    'MEDICAL_DESTINATION_CONFIRMED',
    'EVACUATION_ACTIVATED',
    'EVACUATION_COMPLETED'
  )),
  recipient_role TEXT CHECK (recipient_role IS NULL OR recipient_role IN (
    'SOC','SOC_MANAGER','TEAM_LEADER','CLIENT_SECURITY_POC','DUTY_MANAGER',
    'POLICE','MEDICAL_PROVIDER','AIR_AMBULANCE','ROC','OTHER'
  )),
  recipient_reference TEXT CHECK (recipient_reference IS NULL OR length(trim(recipient_reference))<=160),
  contact_method TEXT CHECK (contact_method IS NULL OR contact_method IN (
    'PHONE','RADIO','SMS','EMAIL','WHATSAPP','IN_PERSON','OTHER'
  )),
  related_event_id UUID,
  decision_owner_role TEXT CHECK (decision_owner_role IS NULL OR decision_owner_role IN (
    'TEAM_LEADER','SOC_MANAGER','DUTY_MANAGER','CLIENT_SECURITY_POC','DISPATCHER','OTHER'
  )),
  decision_owner_reference TEXT CHECK (decision_owner_reference IS NULL OR length(trim(decision_owner_reference))<=160),
  decision_summary TEXT CHECK (decision_summary IS NULL OR length(trim(decision_summary))<=1500),
  destination_type TEXT CHECK (destination_type IS NULL OR destination_type IN (
    'PRIMARY_MEDICAL_PROVIDER','ALTERNATIVE_MEDICAL_PROVIDER','AIR_AMBULANCE',
    'MEDICAL_FACILITY','AIRSTRIP','OTHER'
  )),
  destination_reference TEXT CHECK (destination_reference IS NULL OR length(trim(destination_reference))<=180),
  occurred_at TIMESTAMPTZ NOT NULL,
  note TEXT NOT NULL CHECK (length(trim(note)) BETWEEN 5 AND 1500),
  recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (org_id,journey_id,incident_id,id),
  FOREIGN KEY (org_id,journey_id,incident_id)
    REFERENCES public.sjm_operational_incidents(org_id,journey_id,id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id,journey_id,incident_id,related_event_id)
    REFERENCES public.sjm_incident_command_events(org_id,journey_id,incident_id,id) ON DELETE RESTRICT,

  CHECK (
    (event_type IN ('NOTIFICATION_SENT','CONTACT_UNREACHABLE')
      AND recipient_role IS NOT NULL
      AND recipient_reference IS NOT NULL
      AND contact_method IS NOT NULL
      AND related_event_id IS NULL
      AND decision_owner_role IS NULL
      AND destination_type IS NULL)
    OR
    (event_type='ACKNOWLEDGEMENT_RECEIVED'
      AND related_event_id IS NOT NULL
      AND recipient_role IS NOT NULL
      AND recipient_reference IS NOT NULL
      AND contact_method IS NOT NULL
      AND decision_owner_role IS NULL
      AND destination_type IS NULL)
    OR
    (event_type='DECISION_RECORDED'
      AND decision_owner_role IS NOT NULL
      AND decision_owner_reference IS NOT NULL
      AND length(trim(decision_owner_reference))>=2
      AND decision_summary IS NOT NULL
      AND length(trim(decision_summary))>=10
      AND related_event_id IS NULL
      AND recipient_role IS NULL
      AND destination_type IS NULL)
    OR
    (event_type IN ('MEDICAL_DESTINATION_CONFIRMED','EVACUATION_ACTIVATED','EVACUATION_COMPLETED')
      AND destination_type IS NOT NULL
      AND destination_reference IS NOT NULL
      AND length(trim(destination_reference))>=2
      AND related_event_id IS NULL
      AND recipient_role IS NULL
      AND decision_owner_role IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_sjm_incident_command_events_incident
  ON public.sjm_incident_command_events(org_id,journey_id,incident_id,occurred_at DESC,created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_incident_command_acknowledgement
  ON public.sjm_incident_command_events(org_id,journey_id,incident_id,related_event_id)
  WHERE event_type='ACKNOWLEDGEMENT_RECEIVED';

DROP TRIGGER IF EXISTS trg_sjm_incident_command_events_append_only ON public.sjm_incident_command_events;
CREATE TRIGGER trg_sjm_incident_command_events_append_only
BEFORE UPDATE OR DELETE ON public.sjm_incident_command_events
FOR EACH ROW EXECUTE FUNCTION public.sjm_mission_ledger_append_only();

ALTER TABLE public.sjm_incident_command_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sjm_incident_command_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sjm_org_isolation ON public.sjm_incident_command_events;
CREATE POLICY sjm_org_isolation ON public.sjm_incident_command_events
  USING (org_id=current_setting('app.current_org_id',true)::uuid)
  WITH CHECK (org_id=current_setting('app.current_org_id',true)::uuid);
DROP POLICY IF EXISTS tenant_isolation_hardening ON public.sjm_incident_command_events;
CREATE POLICY tenant_isolation_hardening ON public.sjm_incident_command_events AS RESTRICTIVE FOR ALL
  USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
  WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));

GRANT SELECT,INSERT ON public.sjm_incident_command_events TO sonalit_app;

COMMIT;
