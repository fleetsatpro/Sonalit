-- Apply tenant isolation to intelligence relationship tables whose parent rows carry org_id.
-- Policies follow both sides of each relationship so a cross-tenant edge cannot be inserted.

ALTER TABLE public.intel_event_entities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_event_entities_tenant_scope ON public.intel_event_entities;
CREATE POLICY intel_event_entities_tenant_scope ON public.intel_event_entities FOR ALL
USING (
 EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_event_entities.event_id)
 AND EXISTS (SELECT 1 FROM public.intel_entities n WHERE n.id=intel_event_entities.entity_id)
)
WITH CHECK (
 EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_event_entities.event_id)
 AND EXISTS (SELECT 1 FROM public.intel_entities n WHERE n.id=intel_event_entities.entity_id)
);

ALTER TABLE public.intel_event_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_event_links_tenant_scope ON public.intel_event_links;
CREATE POLICY intel_event_links_tenant_scope ON public.intel_event_links FOR ALL
USING (
 EXISTS (SELECT 1 FROM public.intel_events a WHERE a.id=intel_event_links.from_event_id)
 AND EXISTS (SELECT 1 FROM public.intel_events b WHERE b.id=intel_event_links.to_event_id)
)
WITH CHECK (
 EXISTS (SELECT 1 FROM public.intel_events a WHERE a.id=intel_event_links.from_event_id)
 AND EXISTS (SELECT 1 FROM public.intel_events b WHERE b.id=intel_event_links.to_event_id)
);

ALTER TABLE public.intel_event_observations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_event_observations_tenant_scope ON public.intel_event_observations;
CREATE POLICY intel_event_observations_tenant_scope ON public.intel_event_observations FOR ALL
USING (
 EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_event_observations.event_id)
 AND EXISTS (SELECT 1 FROM public.intel_observations o WHERE o.id=intel_event_observations.observation_id)
)
WITH CHECK (
 EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_event_observations.event_id)
 AND EXISTS (SELECT 1 FROM public.intel_observations o WHERE o.id=intel_event_observations.observation_id)
);

ALTER TABLE public.intel_observation_entities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_observation_entities_tenant_scope ON public.intel_observation_entities;
CREATE POLICY intel_observation_entities_tenant_scope ON public.intel_observation_entities FOR ALL
USING (
 EXISTS (SELECT 1 FROM public.intel_observations o WHERE o.id=intel_observation_entities.observation_id)
 AND EXISTS (SELECT 1 FROM public.intel_entities n WHERE n.id=intel_observation_entities.entity_id)
)
WITH CHECK (
 EXISTS (SELECT 1 FROM public.intel_observations o WHERE o.id=intel_observation_entities.observation_id)
 AND EXISTS (SELECT 1 FROM public.intel_entities n WHERE n.id=intel_observation_entities.entity_id)
);

ALTER TABLE public.intel_storyline_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_storyline_events_tenant_scope ON public.intel_storyline_events;
CREATE POLICY intel_storyline_events_tenant_scope ON public.intel_storyline_events FOR ALL
USING (
 EXISTS (SELECT 1 FROM public.intel_storylines s WHERE s.id=intel_storyline_events.storyline_id)
 AND EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_storyline_events.event_id)
)
WITH CHECK (
 EXISTS (SELECT 1 FROM public.intel_storylines s WHERE s.id=intel_storyline_events.storyline_id)
 AND EXISTS (SELECT 1 FROM public.intel_events e WHERE e.id=intel_storyline_events.event_id)
);

ALTER TABLE public.intel_source_cursors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intel_source_cursors_tenant_scope ON public.intel_source_cursors;
CREATE POLICY intel_source_cursors_tenant_scope ON public.intel_source_cursors FOR ALL
USING (EXISTS (SELECT 1 FROM public.intel_sources s WHERE s.id=intel_source_cursors.source_id))
WITH CHECK (EXISTS (SELECT 1 FROM public.intel_sources s WHERE s.id=intel_source_cursors.source_id));

INSERT INTO public.schema_migrations(filename)
VALUES ('20261207_004_intelligence_link_table_rls.sql')
ON CONFLICT(filename) DO NOTHING;
