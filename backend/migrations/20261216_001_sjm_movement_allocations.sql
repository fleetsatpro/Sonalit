BEGIN;

-- A programme event is a movement/meeting record, not a single-passenger appointment.
-- Preserve the legacy traveller_id column while adding version-safe many-to-many
-- allocations for parties and their movement resources.
ALTER TABLE public.sjm_itinerary_items
  ADD COLUMN IF NOT EXISTS host_name TEXT,
  ADD COLUMN IF NOT EXISTS host_organisation TEXT,
  ADD COLUMN IF NOT EXISTS expected_outcome TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname='sjm_itinerary_items_host_name_length'
      AND conrelid='public.sjm_itinerary_items'::regclass
  ) THEN
    ALTER TABLE public.sjm_itinerary_items
      ADD CONSTRAINT sjm_itinerary_items_host_name_length
      CHECK (host_name IS NULL OR length(host_name)<=160);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname='sjm_itinerary_items_host_organisation_length'
      AND conrelid='public.sjm_itinerary_items'::regclass
  ) THEN
    ALTER TABLE public.sjm_itinerary_items
      ADD CONSTRAINT sjm_itinerary_items_host_organisation_length
      CHECK (host_organisation IS NULL OR length(host_organisation)<=160);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname='sjm_itinerary_items_expected_outcome_length'
      AND conrelid='public.sjm_itinerary_items'::regclass
  ) THEN
    ALTER TABLE public.sjm_itinerary_items
      ADD CONSTRAINT sjm_itinerary_items_expected_outcome_length
      CHECK (expected_outcome IS NULL OR length(expected_outcome)<=2000);
  END IF;
END $$;

-- Needed for same-tenant/same-journey composite references from allocation records.
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_journey_assets_tenant_journey_id
  ON public.sjm_journey_assets(org_id,journey_id,id);

CREATE TABLE IF NOT EXISTS public.sjm_itinerary_item_travellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  day_id UUID NOT NULL,
  item_id UUID NOT NULL,
  traveller_id UUID NOT NULL,
  assignment_role TEXT NOT NULL DEFAULT 'traveller'
    CHECK (assignment_role IN ('principal','accompanying','assistant','dependent','other','traveller')),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 999),
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  removed_at TIMESTAMPTZ,
  UNIQUE (org_id,journey_id,id),
  FOREIGN KEY (org_id,journey_id,day_id,item_id)
    REFERENCES public.sjm_itinerary_items(org_id,journey_id,day_id,id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id,journey_id,traveller_id)
    REFERENCES public.sjm_travellers(org_id,journey_id,id) ON DELETE RESTRICT,
  CHECK (removed_at IS NULL OR removed_at>=assigned_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_item_traveller_active
  ON public.sjm_itinerary_item_travellers(org_id,journey_id,item_id,traveller_id)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_travellers_item
  ON public.sjm_itinerary_item_travellers(org_id,journey_id,item_id,sort_order)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_travellers_traveller
  ON public.sjm_itinerary_item_travellers(org_id,journey_id,traveller_id,item_id)
  WHERE removed_at IS NULL;

CREATE TABLE IF NOT EXISTS public.sjm_itinerary_item_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  day_id UUID NOT NULL,
  item_id UUID NOT NULL,
  journey_asset_id UUID NOT NULL,
  assignment_role TEXT NOT NULL DEFAULT 'assigned'
    CHECK (assignment_role IN ('primary_vehicle','support_vehicle','backup_vehicle','tracking_device','assigned')),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 999),
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  removed_at TIMESTAMPTZ,
  UNIQUE (org_id,journey_id,id),
  FOREIGN KEY (org_id,journey_id,day_id,item_id)
    REFERENCES public.sjm_itinerary_items(org_id,journey_id,day_id,id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id,journey_id,journey_asset_id)
    REFERENCES public.sjm_journey_assets(org_id,journey_id,id) ON DELETE RESTRICT,
  CHECK (removed_at IS NULL OR removed_at>=assigned_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_item_asset_active
  ON public.sjm_itinerary_item_assets(org_id,journey_id,item_id,journey_asset_id)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_assets_item
  ON public.sjm_itinerary_item_assets(org_id,journey_id,item_id,sort_order)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_assets_asset
  ON public.sjm_itinerary_item_assets(org_id,journey_id,journey_asset_id,item_id)
  WHERE removed_at IS NULL;

-- Named crew are allocated per movement; a journey-wide roster alone cannot
-- express who is assigned to the airport transfer versus the meeting convoy.
CREATE TABLE IF NOT EXISTS public.sjm_itinerary_item_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  day_id UUID NOT NULL,
  item_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  assignment_role TEXT NOT NULL
    CHECK (assignment_role IN ('driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher')),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 999),
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  removed_at TIMESTAMPTZ,
  UNIQUE (org_id,journey_id,id),
  FOREIGN KEY (org_id,journey_id,day_id,item_id)
    REFERENCES public.sjm_itinerary_items(org_id,journey_id,day_id,id) ON DELETE RESTRICT,
  CHECK (removed_at IS NULL OR removed_at>=assigned_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_item_staff_active
  ON public.sjm_itinerary_item_staff(org_id,journey_id,item_id,user_id,assignment_role)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_staff_item
  ON public.sjm_itinerary_item_staff(org_id,journey_id,item_id,sort_order)
  WHERE removed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sjm_item_staff_user
  ON public.sjm_itinerary_item_staff(org_id,journey_id,user_id,item_id)
  WHERE removed_at IS NULL;

-- Preserve previously selected accountable people when their active mission
-- roster assignment can still be proven. The legacy role-only assignment remains
-- a valid accountability control when no individual user was selected.
INSERT INTO public.sjm_itinerary_item_staff
  (org_id,journey_id,day_id,item_id,user_id,assignment_role,sort_order,assigned_by)
SELECT i.org_id,i.journey_id,i.day_id,i.id,i.responsible_user_id,i.responsible_role,0,i.created_by
FROM public.sjm_itinerary_items i
JOIN public.sjm_journey_participants p
  ON p.org_id=i.org_id AND p.journey_id=i.journey_id
 AND p.user_id=i.responsible_user_id AND p.duty_role=i.responsible_role
 AND p.removed_at IS NULL
JOIN public.users u
  ON u.id=p.user_id AND u.org_id=p.org_id AND u.deleted_at IS NULL AND u.status='active'
WHERE i.deleted_at IS NULL
  AND i.responsible_user_id IS NOT NULL
  AND i.responsible_role IS NOT NULL
  AND i.responsible_role IN ('driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher')
ON CONFLICT DO NOTHING;

ALTER TABLE public.sjm_itinerary_item_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sjm_itinerary_item_staff FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sjm_org_isolation ON public.sjm_itinerary_item_staff;
CREATE POLICY sjm_org_isolation ON public.sjm_itinerary_item_staff
  USING (org_id=current_setting('app.current_org_id',true)::uuid)
  WITH CHECK (org_id=current_setting('app.current_org_id',true)::uuid);
DROP POLICY IF EXISTS tenant_isolation_hardening ON public.sjm_itinerary_item_staff;
CREATE POLICY tenant_isolation_hardening ON public.sjm_itinerary_item_staff AS RESTRICTIVE FOR ALL
  USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
  WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));
GRANT SELECT,INSERT,UPDATE ON public.sjm_itinerary_item_staff TO sonalit_app;

-- Backfill the existing single-traveller field so previously authored programmes
-- retain their party association after the move to the many-to-many model.
INSERT INTO public.sjm_itinerary_item_travellers
  (org_id,journey_id,day_id,item_id,traveller_id,assignment_role,sort_order,assigned_by)
SELECT i.org_id,i.journey_id,i.day_id,i.id,i.traveller_id,
       CASE WHEN t.traveller_type IN ('principal','accompanying','assistant','dependent','other')
            THEN t.traveller_type ELSE 'traveller' END,
       0,i.created_by
FROM public.sjm_itinerary_items i
JOIN public.sjm_travellers t
  ON t.id=i.traveller_id AND t.org_id=i.org_id AND t.journey_id=i.journey_id
WHERE i.deleted_at IS NULL AND t.deleted_at IS NULL AND i.traveller_id IS NOT NULL
ON CONFLICT DO NOTHING;

ALTER TABLE public.sjm_itinerary_item_travellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sjm_itinerary_item_travellers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sjm_org_isolation ON public.sjm_itinerary_item_travellers;
CREATE POLICY sjm_org_isolation ON public.sjm_itinerary_item_travellers
  USING (org_id=current_setting('app.current_org_id',true)::uuid)
  WITH CHECK (org_id=current_setting('app.current_org_id',true)::uuid);
DROP POLICY IF EXISTS tenant_isolation_hardening ON public.sjm_itinerary_item_travellers;
CREATE POLICY tenant_isolation_hardening ON public.sjm_itinerary_item_travellers AS RESTRICTIVE FOR ALL
  USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
  WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));
GRANT SELECT,INSERT,UPDATE ON public.sjm_itinerary_item_travellers TO sonalit_app;

ALTER TABLE public.sjm_itinerary_item_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sjm_itinerary_item_assets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sjm_org_isolation ON public.sjm_itinerary_item_assets;
CREATE POLICY sjm_org_isolation ON public.sjm_itinerary_item_assets
  USING (org_id=current_setting('app.current_org_id',true)::uuid)
  WITH CHECK (org_id=current_setting('app.current_org_id',true)::uuid);
DROP POLICY IF EXISTS tenant_isolation_hardening ON public.sjm_itinerary_item_assets;
CREATE POLICY tenant_isolation_hardening ON public.sjm_itinerary_item_assets AS RESTRICTIVE FOR ALL
  USING (org_id::text=NULLIF(current_setting('app.current_org_id',true),''))
  WITH CHECK (org_id::text=NULLIF(current_setting('app.current_org_id',true),''));
GRANT SELECT,INSERT,UPDATE ON public.sjm_itinerary_item_assets TO sonalit_app;

COMMIT;
