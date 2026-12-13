-- SJM commercial quotation, authorised service order and append-only fulfilment ledger.
-- Quote rates remain management-only; service-order lines carry authorised scope, not prices.
-- No tax, foreign-exchange or supplier pass-through assumptions are calculated here.
BEGIN;

CREATE TABLE IF NOT EXISTS public.sjm_commercial_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  client_id UUID NOT NULL REFERENCES public.cargo_clients(id) ON DELETE RESTRICT,
  quote_reference TEXT NOT NULL CHECK (length(trim(quote_reference)) BETWEEN 3 AND 80),
  revision INTEGER NOT NULL CHECK (revision > 0),
  valid_until_date DATE NOT NULL,
  currency_code CHAR(3) NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
  currency_decimal_places SMALLINT NOT NULL CHECK (currency_decimal_places BETWEEN 0 AND 4),
  commercial_terms TEXT NOT NULL CHECK (length(trim(commercial_terms)) BETWEEN 5 AND 4000),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','ISSUED','ACCEPTED','REJECTED','EXPIRED','SUPERSEDED','VOID')),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  issued_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ,
  accepted_by_name TEXT,
  accepted_by_position TEXT,
  acceptance_reference TEXT,
  accepted_recorded_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  accepted_at TIMESTAMPTZ,
  rejected_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  rejected_at TIMESTAMPTZ,
  UNIQUE (org_id, journey_id, id),
  UNIQUE (org_id, quote_reference, revision),
  FOREIGN KEY (org_id, journey_id)
    REFERENCES public.sjm_journeys(org_id, id) ON DELETE RESTRICT,
  CHECK (
    (status='ACCEPTED' AND accepted_by_name IS NOT NULL AND accepted_by_position IS NOT NULL
      AND acceptance_reference IS NOT NULL AND accepted_recorded_by IS NOT NULL AND accepted_at IS NOT NULL)
    OR status<>'ACCEPTED'
  ),
  CHECK (
    (status IN ('ISSUED','ACCEPTED','REJECTED','EXPIRED')
      AND issued_by IS NOT NULL AND issued_at IS NOT NULL)
    OR (status IN ('DRAFT','VOID','SUPERSEDED') AND (issued_by IS NULL OR issued_at IS NOT NULL))
  )
);

CREATE OR REPLACE FUNCTION public.sjm_commercial_quote_client_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.sjm_journeys
     WHERE id=NEW.journey_id AND org_id=NEW.org_id AND client_id=NEW.client_id
  ) THEN
    RAISE EXCEPTION 'The quotation client must match the journey client';
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_commercial_quote_client_guard ON public.sjm_commercial_quotes;
CREATE TRIGGER trg_sjm_commercial_quote_client_guard
BEFORE INSERT ON public.sjm_commercial_quotes
FOR EACH ROW EXECUTE FUNCTION public.sjm_commercial_quote_client_guard();

CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_commercial_quote_one_issued
  ON public.sjm_commercial_quotes(org_id,quote_reference)
  WHERE status='ISSUED';
CREATE INDEX IF NOT EXISTS idx_sjm_commercial_quotes_journey
  ON public.sjm_commercial_quotes(org_id, journey_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_sjm_commercial_quote_draft
  ON public.sjm_commercial_quotes(org_id, quote_reference)
  WHERE status='DRAFT';

CREATE TABLE IF NOT EXISTS public.sjm_commercial_quote_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  quote_id UUID NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number BETWEEN 1 AND 40),
  service_code TEXT NOT NULL CHECK (service_code ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 3 AND 600),
  quantity NUMERIC(12,4) NOT NULL CHECK (quantity > 0 AND quantity <= 999999999),
  unit TEXT NOT NULL CHECK (length(trim(unit)) BETWEEN 1 AND 32),
  unit_rate NUMERIC(18,4) NOT NULL CHECK (unit_rate >= 0 AND unit_rate <= 999999999999),
  is_optional BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT CHECK (notes IS NULL OR length(notes)<=1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, journey_id, quote_id, id),
  UNIQUE (org_id, journey_id, quote_id, line_number),
  FOREIGN KEY (org_id, journey_id, quote_id)
    REFERENCES public.sjm_commercial_quotes(org_id, journey_id, id) ON DELETE RESTRICT
);

CREATE OR REPLACE FUNCTION public.sjm_commercial_quote_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
DECLARE line_count INTEGER;
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'SJM commercial quotations are retained as an audit record';
  END IF;
  IF ROW(
    NEW.id,NEW.org_id,NEW.journey_id,NEW.client_id,NEW.quote_reference,NEW.revision,
    NEW.created_by,NEW.created_at
  ) IS DISTINCT FROM ROW(
    OLD.id,OLD.org_id,OLD.journey_id,OLD.client_id,OLD.quote_reference,OLD.revision,
    OLD.created_by,OLD.created_at
  ) THEN
    RAISE EXCEPTION 'SJM quotation identity and revision are immutable';
  END IF;
  IF OLD.status<>'DRAFT' AND ROW(
    NEW.valid_until_date,NEW.currency_code,NEW.currency_decimal_places,NEW.commercial_terms,
    NEW.issued_by,NEW.issued_at
  ) IS DISTINCT FROM ROW(
    OLD.valid_until_date,OLD.currency_code,OLD.currency_decimal_places,OLD.commercial_terms,
    OLD.issued_by,OLD.issued_at
  ) THEN
    RAISE EXCEPTION 'Issued SJM quotation content and issue authority are immutable';
  END IF;
  IF OLD.status='ACCEPTED' AND ROW(
    NEW.accepted_by_name,NEW.accepted_by_position,NEW.acceptance_reference,
    NEW.accepted_recorded_by,NEW.accepted_at
  ) IS DISTINCT FROM ROW(
    OLD.accepted_by_name,OLD.accepted_by_position,OLD.acceptance_reference,
    OLD.accepted_recorded_by,OLD.accepted_at
  ) THEN
    RAISE EXCEPTION 'Accepted SJM quotation authority is immutable';
  END IF;
  IF NEW.status<>'ACCEPTED' AND (
    NEW.accepted_by_name IS NOT NULL OR NEW.accepted_by_position IS NOT NULL
    OR NEW.acceptance_reference IS NOT NULL OR NEW.accepted_recorded_by IS NOT NULL
    OR NEW.accepted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Client acceptance metadata is only valid for an accepted SJM quotation';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status='DRAFT' AND NEW.status='ISSUED' THEN
      SELECT COUNT(*)::int INTO line_count FROM public.sjm_commercial_quote_lines
       WHERE org_id=NEW.org_id AND journey_id=NEW.journey_id AND quote_id=NEW.id;
      IF line_count<1 THEN RAISE EXCEPTION 'An SJM quotation must have at least one service line before issue'; END IF;
      IF NEW.issued_by IS NULL OR NEW.issued_at IS NULL THEN
        RAISE EXCEPTION 'Issuing an SJM quotation requires an issuing user and timestamp';
      END IF;
    ELSIF OLD.status='DRAFT' AND NEW.status IN ('VOID','SUPERSEDED') THEN
      IF NEW.issued_by IS NOT NULL OR NEW.issued_at IS NOT NULL THEN
        RAISE EXCEPTION 'An unissued SJM quotation cannot acquire issue metadata';
      END IF;
    ELSIF OLD.status='ISSUED' AND NEW.status IN ('ACCEPTED','REJECTED','EXPIRED','VOID','SUPERSEDED') THEN
      IF NEW.issued_by IS DISTINCT FROM OLD.issued_by OR NEW.issued_at IS DISTINCT FROM OLD.issued_at THEN
        RAISE EXCEPTION 'Closing an issued SJM quotation must preserve issue metadata';
      END IF;
      IF NEW.status='ACCEPTED' AND (
        NEW.accepted_by_name IS NULL OR NEW.accepted_by_position IS NULL
        OR NEW.acceptance_reference IS NULL OR NEW.accepted_recorded_by IS NULL
        OR NEW.accepted_at IS NULL
      ) THEN
        RAISE EXCEPTION 'Accepting an SJM quotation requires recorded client authority';
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid SJM quotation state transition: % -> %',OLD.status,NEW.status;
    END IF;
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_commercial_quote_guard ON public.sjm_commercial_quotes;
CREATE TRIGGER trg_sjm_commercial_quote_guard
BEFORE UPDATE OR DELETE ON public.sjm_commercial_quotes
FOR EACH ROW EXECUTE FUNCTION public.sjm_commercial_quote_guard();

CREATE OR REPLACE FUNCTION public.sjm_commercial_quote_line_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
DECLARE q_status TEXT; q_decimals SMALLINT;
BEGIN
  SELECT status,currency_decimal_places INTO q_status,q_decimals
    FROM public.sjm_commercial_quotes
   WHERE id=COALESCE(NEW.quote_id,OLD.quote_id)
     AND org_id=COALESCE(NEW.org_id,OLD.org_id)
     AND journey_id=COALESCE(NEW.journey_id,OLD.journey_id)
   FOR UPDATE;
  IF q_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'SJM quotation lines can only be changed while the quotation is a draft';
  END IF;
  IF TG_OP='UPDATE' AND ROW(NEW.org_id,NEW.journey_id,NEW.quote_id,NEW.id)
       IS DISTINCT FROM ROW(OLD.org_id,OLD.journey_id,OLD.quote_id,OLD.id) THEN
    RAISE EXCEPTION 'SJM quotation line identity and parent are immutable';
  END IF;
  IF TG_OP<>'DELETE' AND NEW.unit_rate IS DISTINCT FROM ROUND(NEW.unit_rate,q_decimals) THEN
    RAISE EXCEPTION 'SJM unit rates cannot exceed the quotation currency decimal scale';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_commercial_quote_line_guard ON public.sjm_commercial_quote_lines;
CREATE TRIGGER trg_sjm_commercial_quote_line_guard
BEFORE INSERT OR UPDATE OR DELETE ON public.sjm_commercial_quote_lines
FOR EACH ROW EXECUTE FUNCTION public.sjm_commercial_quote_line_guard();

CREATE TABLE IF NOT EXISTS public.sjm_authorised_service_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  client_id UUID NOT NULL REFERENCES public.cargo_clients(id) ON DELETE RESTRICT,
  quote_id UUID NOT NULL,
  order_reference TEXT NOT NULL CHECK (length(trim(order_reference)) BETWEEN 4 AND 120),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','CLOSED','CANCELLED')),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  closed_at TIMESTAMPTZ,
  UNIQUE (org_id, journey_id, id),
  UNIQUE (org_id, quote_id),
  UNIQUE (org_id, order_reference),
  FOREIGN KEY (org_id, journey_id)
    REFERENCES public.sjm_journeys(org_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id, journey_id, quote_id)
    REFERENCES public.sjm_commercial_quotes(org_id, journey_id, id) ON DELETE RESTRICT,
  CHECK ((status='ACTIVE' AND closed_by IS NULL AND closed_at IS NULL)
      OR (status IN ('CLOSED','CANCELLED') AND closed_by IS NOT NULL AND closed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_sjm_service_orders_journey
  ON public.sjm_authorised_service_orders(org_id, journey_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.sjm_authorised_service_order_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'SJM authorised service orders are retained'; END IF;
  IF ROW(NEW.id,NEW.org_id,NEW.journey_id,NEW.client_id,NEW.quote_id,NEW.order_reference,NEW.created_by,NEW.created_at)
     IS DISTINCT FROM
     ROW(OLD.id,OLD.org_id,OLD.journey_id,OLD.client_id,OLD.quote_id,OLD.order_reference,OLD.created_by,OLD.created_at) THEN
    RAISE EXCEPTION 'SJM authorised service order identity is immutable';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status<>'ACTIVE' OR NEW.status NOT IN ('CLOSED','CANCELLED')
       OR NEW.closed_by IS NULL OR NEW.closed_at IS NULL THEN
      RAISE EXCEPTION 'Invalid SJM service-order state transition';
    END IF;
  END IF;
  RETURN NEW;
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_authorised_service_order_guard ON public.sjm_authorised_service_orders;
CREATE TRIGGER trg_sjm_authorised_service_order_guard
BEFORE UPDATE OR DELETE ON public.sjm_authorised_service_orders
FOR EACH ROW EXECUTE FUNCTION public.sjm_authorised_service_order_guard();

CREATE TABLE IF NOT EXISTS public.sjm_service_order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  service_order_id UUID NOT NULL,
  quote_id UUID NOT NULL,
  quote_line_id UUID NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number BETWEEN 1 AND 40),
  service_code TEXT NOT NULL CHECK (service_code ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 3 AND 600),
  authorised_quantity NUMERIC(12,4) NOT NULL CHECK (authorised_quantity > 0),
  unit TEXT NOT NULL CHECK (length(trim(unit)) BETWEEN 1 AND 32),
  is_optional BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, journey_id, service_order_id, id),
  UNIQUE (org_id, journey_id, service_order_id, quote_line_id),
  FOREIGN KEY (org_id, journey_id, service_order_id)
    REFERENCES public.sjm_authorised_service_orders(org_id, journey_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id, journey_id, quote_id, quote_line_id)
    REFERENCES public.sjm_commercial_quote_lines(org_id, journey_id, quote_id, id) ON DELETE RESTRICT
);

CREATE OR REPLACE FUNCTION public.sjm_service_order_line_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  RAISE EXCEPTION 'SJM authorised service-order lines are immutable';
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_service_order_line_guard ON public.sjm_service_order_lines;
CREATE TRIGGER trg_sjm_service_order_line_guard
BEFORE UPDATE OR DELETE ON public.sjm_service_order_lines
FOR EACH ROW EXECUTE FUNCTION public.sjm_service_order_line_guard();

CREATE TABLE IF NOT EXISTS public.sjm_service_fulfilment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL,
  journey_id UUID NOT NULL,
  service_order_id UUID NOT NULL,
  service_order_line_id UUID NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'ASSIGNED','HANDOFF','STARTED','PROGRESS_REPORTED','FULFILLED',
    'VARIANCE_RECORDED','WAIVED','CANCELLED'
  )),
  assignee_user_id UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  assignee_reference TEXT CHECK (assignee_reference IS NULL OR length(assignee_reference)<=160),
  assignee_role TEXT CHECK (assignee_role IS NULL OR assignee_role IN (
    'driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer'
  )),
  quantity_completed NUMERIC(12,4) CHECK (quantity_completed IS NULL OR quantity_completed BETWEEN 0 AND 999999999),
  evidence_id UUID,
  note TEXT NOT NULL CHECK (length(trim(note)) BETWEEN 5 AND 2000),
  occurred_at TIMESTAMPTZ NOT NULL,
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, journey_id, service_order_id, id),
  FOREIGN KEY (org_id, journey_id, service_order_id, service_order_line_id)
    REFERENCES public.sjm_service_order_lines(org_id, journey_id, service_order_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (org_id, journey_id, evidence_id)
    REFERENCES public.sjm_evidence(org_id, journey_id, id) ON DELETE RESTRICT,
  CHECK (
    (event_type IN ('ASSIGNED','HANDOFF') AND assignee_user_id IS NOT NULL
      AND assignee_reference IS NOT NULL AND assignee_role IS NOT NULL)
    OR event_type NOT IN ('ASSIGNED','HANDOFF')
  ),
  CHECK (
    (event_type IN ('PROGRESS_REPORTED','FULFILLED') AND quantity_completed IS NOT NULL)
    OR event_type NOT IN ('PROGRESS_REPORTED','FULFILLED')
  )
);
CREATE INDEX IF NOT EXISTS idx_sjm_service_fulfilment_line
  ON public.sjm_service_fulfilment_events(org_id, journey_id, service_order_line_id, occurred_at, created_at);
CREATE INDEX IF NOT EXISTS idx_sjm_service_fulfilment_order
  ON public.sjm_service_fulfilment_events(org_id, journey_id, service_order_id, occurred_at DESC);

CREATE OR REPLACE FUNCTION public.sjm_service_fulfilment_event_guard()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  RAISE EXCEPTION 'SJM service fulfilment events are append-only';
END
$function$;
DROP TRIGGER IF EXISTS trg_sjm_service_fulfilment_event_guard ON public.sjm_service_fulfilment_events;
CREATE TRIGGER trg_sjm_service_fulfilment_event_guard
BEFORE UPDATE OR DELETE ON public.sjm_service_fulfilment_events
FOR EACH ROW EXECUTE FUNCTION public.sjm_service_fulfilment_event_guard();

DO $sjm_service_delivery$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'sjm_commercial_quotes','sjm_commercial_quote_lines',
    'sjm_authorised_service_orders','sjm_service_order_lines',
    'sjm_service_fulfilment_events'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('DROP POLICY IF EXISTS sjm_org_isolation ON public.%I',t);
    EXECUTE format('CREATE POLICY sjm_org_isolation ON public.%I USING (org_id=current_setting(''app.current_org_id'',true)::uuid) WITH CHECK (org_id=current_setting(''app.current_org_id'',true)::uuid)',t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_hardening ON public.%I',t);
    EXECUTE format('CREATE POLICY tenant_isolation_hardening ON public.%I AS RESTRICTIVE FOR ALL USING (org_id::text=NULLIF(current_setting(''app.current_org_id'',true),'''')) WITH CHECK (org_id::text=NULLIF(current_setting(''app.current_org_id'',true),''''))',t);
  END LOOP;
END
$sjm_service_delivery$;

GRANT SELECT,INSERT,UPDATE ON public.sjm_commercial_quotes TO sonalit_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.sjm_commercial_quote_lines TO sonalit_app;
GRANT SELECT,INSERT,UPDATE ON public.sjm_authorised_service_orders TO sonalit_app;
GRANT SELECT,INSERT ON public.sjm_service_order_lines TO sonalit_app;
GRANT SELECT,INSERT ON public.sjm_service_fulfilment_events TO sonalit_app;

COMMIT;
