'use strict';

const express = require('express');
const { asyncHandler } = require('../middleware/error');

const router = express.Router({ mergeParams: true });
const MANAGER_ROLES = new Set(['admin', 'dispatcher']);
const FIELD_ROLES = new Set(['driver', 'backup_driver', 'cpo', 'meet_greet', 'security_escort', 'business_assurance_officer']);
const FULFILMENT_EVENTS = new Set([
  'ASSIGNED', 'HANDOFF', 'STARTED', 'PROGRESS_REPORTED', 'FULFILLED',
  'VARIANCE_RECORDED', 'WAIVED', 'CANCELLED',
]);
const TERMINAL_LINE_STATES = new Set(['FULFILLED', 'WAIVED', 'CANCELLED']);
const TERMINAL_JOURNEY_STATES = new Set(['closed', 'cancelled', 'aborted']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function clean(value, max = 500) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
}
function isManager(user) {
  return !!user && MANAGER_ROLES.has(String(user.role || '').toLowerCase());
}
function isDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validDateTime(value) {
  return typeof value === 'string'
    && /(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/i.test(value)
    && Number.isFinite(Date.parse(value));
}
function nowInTimezone(timezone) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const read = type => parts.find(part => part.type === type)?.value || '';
    return read('year') + '-' + read('month') + '-' + read('day');
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
function decimalScaled(value) {
  const text = typeof value === 'number' ? String(value) : String(value ?? '');
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,4})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  return BigInt(whole) * 10000n + BigInt((fraction + '0000').slice(0, 4));
}
function decimalText(value) {
  const scaled = decimalScaled(value);
  if (scaled === null) return null;
  const whole = scaled / 10000n;
  const fraction = String(scaled % 10000n).padStart(4, '0').replace(/0+$/, '');
  return fraction ? whole.toString() + '.' + fraction : whole.toString();
}
function validateQuoteDraft(body, existingReference = '') {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalid_quote' };
  const reference = clean(existingReference || body.quote_reference, 80);
  const validUntil = clean(body.valid_until_date, 10);
  const currency = clean(body.currency_code, 3).toUpperCase();
  const scale = Number(body.currency_decimal_places);
  const terms = clean(body.commercial_terms, 4000);
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{2,79}$/.test(reference)
      || !isDateOnly(validUntil)
      || !/^[A-Z]{3}$/.test(currency)
      || !Number.isInteger(scale) || scale < 0 || scale > 4
      || terms.length < 5) return { error: 'invalid_quote_header' };
  if (!Array.isArray(body.lines) || body.lines.length < 1 || body.lines.length > 40) {
    return { error: 'invalid_quote_lines' };
  }
  const lines = [];
  for (let index = 0; index < body.lines.length; index += 1) {
    const item = body.lines[index];
    if (!item || typeof item !== 'object' || Array.isArray(item)) return { error: 'invalid_quote_line', line: index + 1 };
    const serviceCode = clean(item.service_code, 40).toUpperCase();
    const description = clean(item.description, 600);
    const quantity = decimalText(item.quantity);
    const unit = clean(item.unit, 32);
    const unitRate = decimalText(item.unit_rate);
    const unitRateScale = unitRate === null ? null : (unitRate.split('.')[1] || '').length;
    const notes = clean(item.notes, 1000);
    if (!/^[A-Z][A-Z0-9_]{1,39}$/.test(serviceCode) || description.length < 3
        || quantity === null || decimalScaled(quantity) <= 0n
        || !unit || unitRate === null || unitRateScale > scale
        || (item.is_optional !== undefined && typeof item.is_optional !== 'boolean')) {
      return { error: 'invalid_quote_line', line: index + 1 };
    }
    lines.push({
      line_number: index + 1, service_code: serviceCode, description,
      quantity, unit, unit_rate: unitRate, is_optional: item.is_optional === true,
      notes: notes || null,
    });
  }
  return { value: {
    quote_reference: reference, valid_until_date: validUntil,
    currency_code: currency, currency_decimal_places: scale,
    commercial_terms: terms, lines,
  } };
}
function validateFulfilmentEvent(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalid_fulfilment_event' };
  const eventType = clean(body.event_type, 32).toUpperCase();
  const occurredAt = clean(body.occurred_at, 40);
  const note = clean(body.note, 2000);
  const evidenceId = body.evidence_id == null || body.evidence_id === '' ? null : String(body.evidence_id);
  const quantity = body.quantity_completed == null || body.quantity_completed === ''
    ? null : decimalText(body.quantity_completed);
  if (!FULFILMENT_EVENTS.has(eventType) || !validDateTime(occurredAt)
      || note.length < 5 || (evidenceId && !UUID_RE.test(evidenceId))
      || (body.quantity_completed != null && body.quantity_completed !== '' && quantity === null)) {
    return { error: 'invalid_fulfilment_event' };
  }
  const assigneeId = body.assignee_user_id == null || body.assignee_user_id === '' ? null : String(body.assignee_user_id);
  if (['ASSIGNED', 'HANDOFF'].includes(eventType) && (!assigneeId || !UUID_RE.test(assigneeId))) {
    return { error: 'assignee_required' };
  }
  if (['PROGRESS_REPORTED', 'FULFILLED'].includes(eventType) && quantity === null) {
    return { error: 'quantity_required' };
  }
  if (['WAIVED', 'CANCELLED', 'VARIANCE_RECORDED'].includes(eventType) && note.length < 10) {
    return { error: 'variance_reason_required' };
  }
  return { value: {
    event_type: eventType, occurred_at: new Date(occurredAt).toISOString(),
    note, evidence_id: evidenceId, quantity_completed: quantity,
    assignee_user_id: assigneeId,
  } };
}
function canReadServiceLine(manager, userId, line) {
  if (manager) return true;
  const actor = String(userId || '');
  if (!actor) return false;
  if (String(line.assignee_user_id || '') === actor || line.viewer_has_history === true) return true;
  return Array.isArray(line.events) && line.events.some(event =>
    String(event.actor_id || '') === actor || String(event.assignee_user_id || '') === actor
  );
}
function lineStatusForEvent(eventType) {
  switch (eventType) {
    case 'ASSIGNED':
    case 'HANDOFF': return 'ASSIGNED';
    case 'STARTED': return 'IN_PROGRESS';
    case 'PROGRESS_REPORTED': return 'PARTIALLY_FULFILLED';
    case 'FULFILLED': return 'FULFILLED';
    case 'WAIVED': return 'WAIVED';
    case 'CANCELLED': return 'CANCELLED';
    default: return null;
  }
}
function fulfilmentTransition(currentStatus, eventType, context = {}) {
  const state = currentStatus || 'PENDING';
  const manager = context.manager === true;
  const assigned = context.assigned === true || manager;
  const quantity = context.quantity_completed == null ? null : decimalScaled(context.quantity_completed);
  const authorised = context.authorised_quantity == null ? null : decimalScaled(context.authorised_quantity);
  const previousQuantity = context.previous_quantity == null ? 0n : decimalScaled(context.previous_quantity);
  if (TERMINAL_LINE_STATES.has(state)) return { error: 'service_line_terminal' };
  if (eventType === 'ASSIGNED') {
    if (!manager || !['PENDING', 'ASSIGNED'].includes(state)) return { error: 'assignment_not_permitted' };
    return { next_status: 'ASSIGNED' };
  }
  if (eventType === 'HANDOFF') {
    if (!assigned || !['ASSIGNED', 'IN_PROGRESS', 'PARTIALLY_FULFILLED'].includes(state)) return { error: 'handoff_not_permitted' };
    return { next_status: state };
  }
  if (eventType === 'STARTED') {
    if (!assigned || state !== 'ASSIGNED') return { error: 'service_start_requires_assignment' };
    return { next_status: 'IN_PROGRESS' };
  }
  if (eventType === 'PROGRESS_REPORTED') {
    if (!assigned || !['IN_PROGRESS', 'PARTIALLY_FULFILLED'].includes(state)) return { error: 'service_progress_requires_start' };
    if (quantity === null || authorised === null || quantity <= previousQuantity || quantity >= authorised) {
      return { error: 'invalid_partial_quantity' };
    }
    return { next_status: 'PARTIALLY_FULFILLED' };
  }
  if (eventType === 'FULFILLED') {
    if (!assigned || !['IN_PROGRESS', 'PARTIALLY_FULFILLED'].includes(state)) return { error: 'service_fulfilment_requires_start' };
    if (quantity === null || authorised === null || quantity !== authorised) return { error: 'authorised_quantity_mismatch' };
    return { next_status: 'FULFILLED' };
  }
  if (eventType === 'VARIANCE_RECORDED') {
    if (!assigned) return { error: 'service_assignee_required' };
    return { next_status: state };
  }
  if (eventType === 'WAIVED' || eventType === 'CANCELLED') {
    if (!manager || !['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PARTIALLY_FULFILLED'].includes(state)) {
      return { error: 'manager_terminal_decision_required' };
    }
    return { next_status: eventType === 'WAIVED' ? 'WAIVED' : 'CANCELLED' };
  }
  return { error: 'invalid_fulfilment_event' };
}
function inputError(res, code, message, status = 400) {
  return res.status(status).json({ error: code, message });
}
async function journeyAccess(db, req, lock = 'FOR SHARE') {
  const result = await db(
    'SELECT id,org_id,client_id,status,timezone,reference FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL ' + lock,
    [req.params.id, req.user.org_id],
  );
  if (!result.rows.length) return null;
  const journey = result.rows[0];
  const assigned = await db(
    'SELECT duty_role FROM sjm_journey_participants WHERE org_id=$1 AND journey_id=$2 AND user_id=$3 AND removed_at IS NULL',
    [req.user.org_id, journey.id, req.user.id],
  );
  const roles = assigned.rows.map(row => row.duty_role);
  return isManager(req.user) || roles.length ? { journey, roles } : null;
}
async function insertQuoteLines(db, org, journeyId, quoteId, lines) {
  for (const line of lines) {
    await db(
      'INSERT INTO sjm_commercial_quote_lines (org_id,journey_id,quote_id,line_number,service_code,description,quantity,unit,unit_rate,is_optional,notes) VALUES ($1,$2,$3,$4,$5,$6,$7::numeric,$8,$9::numeric,$10,$11)',
      [org, journeyId, quoteId, line.line_number, line.service_code, line.description,
        line.quantity, line.unit, line.unit_rate, line.is_optional, line.notes],
    );
  }
}
async function quoteRows(db, org, journeyId) {
  const result = await db(
    `SELECT q.id,q.quote_reference,q.revision,q.valid_until_date::text AS valid_until_date,
            RTRIM(q.currency_code) AS currency_code,q.currency_decimal_places,q.commercial_terms,
            q.status,q.created_at,q.issued_at,q.accepted_by_name,q.accepted_by_position,
            q.acceptance_reference,q.accepted_at,
            COALESCE(SUM(ROUND(l.quantity*l.unit_rate,q.currency_decimal_places)) FILTER (WHERE l.id IS NOT NULL AND NOT l.is_optional),0)::text AS subtotal,
            COALESCE(SUM(ROUND(l.quantity*l.unit_rate,q.currency_decimal_places)) FILTER (WHERE l.is_optional),0)::text AS optional_subtotal,
            COALESCE(jsonb_agg(jsonb_build_object(
              'id',l.id,'line_number',l.line_number,'service_code',l.service_code,
              'description',l.description,'quantity',l.quantity::text,'unit',l.unit,
              'unit_rate',ROUND(l.unit_rate,q.currency_decimal_places)::text,
              'line_total',ROUND(l.quantity*l.unit_rate,q.currency_decimal_places)::text,
              'is_optional',l.is_optional,'notes',l.notes
            ) ORDER BY l.line_number) FILTER (WHERE l.id IS NOT NULL),'[]'::jsonb) AS lines
       FROM sjm_commercial_quotes q
       LEFT JOIN sjm_commercial_quote_lines l
         ON l.org_id=q.org_id AND l.journey_id=q.journey_id AND l.quote_id=q.id
      WHERE q.org_id=$1 AND q.journey_id=$2
      GROUP BY q.id
      ORDER BY q.created_at DESC,q.revision DESC`,
    [org, journeyId],
  );
  return result.rows;
}
async function serviceOrderRows(db, org, journeyId, manager, userId) {
  const orders = await db(
    'SELECT id,order_reference,status,quote_id,created_at,closed_at FROM sjm_authorised_service_orders WHERE org_id=$1 AND journey_id=$2 ORDER BY created_at DESC LIMIT 20',
    [org, journeyId],
  );
  const output = [];
  for (const order of orders.rows) {
    const [lineResult, eventResult] = await Promise.all([
      db(
        `SELECT l.id,l.line_number,l.service_code,l.description,
                l.authorised_quantity::text AS authorised_quantity,l.unit,l.is_optional,
                EXISTS (
                  SELECT 1 FROM sjm_service_fulfilment_events history
                   WHERE history.org_id=l.org_id AND history.journey_id=l.journey_id
                     AND history.service_order_id=l.service_order_id AND history.service_order_line_id=l.id
                     AND (history.actor_id=$4 OR history.assignee_user_id=$4)
                ) AS viewer_has_history,
                COALESCE(state.current_status,'PENDING') AS current_status,
                assignment.assignee_user_id,assignment.assignee_reference,assignment.assignee_role,
                COALESCE(progress.quantity_completed::text,'0') AS quantity_completed
           FROM sjm_service_order_lines l
           LEFT JOIN LATERAL (
             SELECT CASE e.event_type
               WHEN 'ASSIGNED' THEN 'ASSIGNED' WHEN 'HANDOFF' THEN 'ASSIGNED'
               WHEN 'STARTED' THEN 'IN_PROGRESS' WHEN 'PROGRESS_REPORTED' THEN 'PARTIALLY_FULFILLED'
               WHEN 'FULFILLED' THEN 'FULFILLED' WHEN 'WAIVED' THEN 'WAIVED'
               WHEN 'CANCELLED' THEN 'CANCELLED' END AS current_status
               FROM sjm_service_fulfilment_events e
              WHERE e.org_id=l.org_id AND e.journey_id=l.journey_id
                AND e.service_order_id=l.service_order_id AND e.service_order_line_id=l.id
                AND e.event_type NOT IN ('VARIANCE_RECORDED','HANDOFF')
              ORDER BY e.occurred_at DESC,e.created_at DESC LIMIT 1
           ) state ON true
           LEFT JOIN LATERAL (
             SELECT e.assignee_user_id,e.assignee_reference,e.assignee_role
               FROM sjm_service_fulfilment_events e
              WHERE e.org_id=l.org_id AND e.journey_id=l.journey_id
                AND e.service_order_id=l.service_order_id AND e.service_order_line_id=l.id
                AND e.event_type IN ('ASSIGNED','HANDOFF')
              ORDER BY e.occurred_at DESC,e.created_at DESC LIMIT 1
           ) assignment ON true
           LEFT JOIN LATERAL (
             SELECT e.quantity_completed
               FROM sjm_service_fulfilment_events e
              WHERE e.org_id=l.org_id AND e.journey_id=l.journey_id
                AND e.service_order_id=l.service_order_id AND e.service_order_line_id=l.id
                AND e.event_type IN ('PROGRESS_REPORTED','FULFILLED')
              ORDER BY e.occurred_at DESC,e.created_at DESC LIMIT 1
           ) progress ON true
          WHERE l.org_id=$1 AND l.journey_id=$2 AND l.service_order_id=$3
          ORDER BY l.line_number`,
        [org, journeyId, order.id, userId],
      ),
      db(
        'SELECT id,service_order_line_id,event_type,assignee_user_id,assignee_reference,assignee_role,quantity_completed::text AS quantity_completed,evidence_id,note,occurred_at,actor_id,created_at FROM sjm_service_fulfilment_events WHERE org_id=$1 AND journey_id=$2 AND service_order_id=$3 ORDER BY occurred_at DESC,created_at DESC LIMIT 300',
        [org, journeyId, order.id],
      ),
    ]);
    const events = eventResult.rows;
    const lines = lineResult.rows
      .map(line => ({ ...line, events: events.filter(event => event.service_order_line_id === line.id).slice(0, 20) }))
      .filter(line => canReadServiceLine(manager, userId, line));
    output.push({ ...order, lines });
  }
  return output;
}

router.use((req, res, next) => {
  if (!req.user?.org_id || !req.db || !req.dbTx) return res.status(403).json({ error: 'tenant_scope_required' });
  next();
});

router.get('/', asyncHandler(async (req, res) => {
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req);
    if (!current) return null;
    const org = req.user.org_id;
    const [quotes, orders, personnel] = await Promise.all([
      isManager(req.user) ? quoteRows(db, org, current.journey.id) : Promise.resolve([]),
      serviceOrderRows(db, org, current.journey.id, isManager(req.user), req.user.id),
      isManager(req.user)
        ? db(
          `SELECT p.user_id,u.name,p.duty_role
             FROM sjm_journey_participants p
             JOIN public.users u ON u.id=p.user_id
            WHERE p.org_id=$1 AND p.journey_id=$2 AND p.removed_at IS NULL
              AND p.duty_role=ANY($3::text[])
            ORDER BY u.name,p.duty_role`,
          [org, current.journey.id, [...FIELD_ROLES]],
        )
        : Promise.resolve({ rows: [] }),
    ]);
    return {
      journey: { id: current.journey.id, reference: current.journey.reference, timezone: current.journey.timezone },
      quotes, service_orders: orders, assigned_personnel: personnel.rows,
      commercial_visibility: isManager(req.user) ? 'MANAGEMENT' : 'HIDDEN',
      current_user_id: req.user.id,
    };
  });
  if (!outcome) return res.status(404).json({ error: 'journey_not_found' });
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: outcome });
}));

router.post('/quotes', asyncHandler(async (req, res) => {
  const validated = validateQuoteDraft(req.body);
  if (!validated.value) return inputError(res, validated.error, 'Provide a valid quote reference, validity date, currency, terms and one or more priced service lines.', 422);
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current || !isManager(req.user)) return { error: 'journey_not_found' };
    if (TERMINAL_JOURNEY_STATES.has(current.journey.status)) return { error: 'journey_terminal' };
    if (!current.journey.client_id) return { error: 'client_required' };
    const next = await db(
      'SELECT COALESCE(MAX(revision),0)::int+1 AS revision FROM sjm_commercial_quotes WHERE org_id=$1 AND quote_reference=$2',
      [req.user.org_id, validated.value.quote_reference],
    );
    const inserted = await db(
      `INSERT INTO sjm_commercial_quotes
        (org_id,journey_id,client_id,quote_reference,revision,valid_until_date,currency_code,
         currency_decimal_places,commercial_terms,created_by)
       VALUES ($1,$2,$3,$4,$5,$6::date,$7,$8,$9,$10)
       RETURNING id,quote_reference,revision,status,created_at`,
      [req.user.org_id, current.journey.id, current.journey.client_id, validated.value.quote_reference,
        next.rows[0].revision, validated.value.valid_until_date, validated.value.currency_code,
        validated.value.currency_decimal_places, validated.value.commercial_terms, req.user.id],
    );
    await insertQuoteLines(db, req.user.org_id, current.journey.id, inserted.rows[0].id, validated.value.lines);
    await db(
      `INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source)
       VALUES ($1,$2,$3,'commercial_quote_draft_created',$4,$5,'operator')`,
      [req.user.org_id, current.journey.id, req.user.id,
        'Commercial quote ' + inserted.rows[0].quote_reference + ' R' + inserted.rows[0].revision + ' created',
        JSON.stringify({ quote_id: inserted.rows[0].id, revision: inserted.rows[0].revision, classification: 'INTERNAL_OPERATIONS' })],
    );
    return { quoteId: inserted.rows[0].id };
  });
  if (outcome?.error === 'journey_terminal') return inputError(res, outcome.error, 'A terminal journey cannot receive a new quotation.', 409);
  if (outcome?.error === 'client_required') return inputError(res, outcome.error, 'Link the journey to its client before creating a commercial quotation.', 409);
  if (!outcome || outcome.error) return res.status(404).json({ error: 'journey_not_found' });
  const quote = await req.db(
    'SELECT q.id,q.quote_reference,q.revision,q.status,q.valid_until_date::text AS valid_until_date FROM sjm_commercial_quotes q WHERE q.id=$1 AND q.org_id=$2',
    [outcome.quoteId, req.user.org_id],
  );
  res.status(201).json({ data: quote.rows[0] });
}));

router.patch('/quotes/:quoteId', asyncHandler(async (req, res) => {
  if (!UUID_RE.test(String(req.params.quoteId || ''))) return inputError(res, 'invalid_quote_id', 'Provide a valid quote identifier.');
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current || !isManager(req.user)) return { error: 'journey_not_found' };
    const existing = await db(
      'SELECT id,quote_reference,status FROM sjm_commercial_quotes WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.quoteId, req.user.org_id, current.journey.id],
    );
    if (!existing.rows.length) return { error: 'quote_not_found' };
    if (existing.rows[0].status !== 'DRAFT') return { error: 'quote_not_draft' };
    const validated = validateQuoteDraft(req.body, existing.rows[0].quote_reference);
    if (!validated.value) return { error: validated.error };
    await db(
      'UPDATE sjm_commercial_quotes SET valid_until_date=$1::date,currency_code=$2,currency_decimal_places=$3,commercial_terms=$4 WHERE id=$5 AND org_id=$6 AND journey_id=$7 AND status=\'DRAFT\' ',
      [validated.value.valid_until_date, validated.value.currency_code, validated.value.currency_decimal_places,
        validated.value.commercial_terms, req.params.quoteId, req.user.org_id, current.journey.id],
    );
    await db('DELETE FROM sjm_commercial_quote_lines WHERE org_id=$1 AND journey_id=$2 AND quote_id=$3',
      [req.user.org_id, current.journey.id, req.params.quoteId]);
    await insertQuoteLines(db, req.user.org_id, current.journey.id, req.params.quoteId, validated.value.lines);
    return { ok: true };
  });
  if (outcome?.error === 'quote_not_found') return res.status(404).json({ error: 'quote_not_found' });
  if (outcome?.error === 'quote_not_draft') return inputError(res, outcome.error, 'Only a draft quotation can be edited.', 409);
  if (!outcome || outcome.error === 'journey_not_found') return res.status(404).json({ error: 'journey_not_found' });
  if (outcome.error) return inputError(res, outcome.error, 'The quotation draft is invalid.', 422);
  res.json({ data: { id: req.params.quoteId, status: 'DRAFT', updated: true } });
}));

router.post('/quotes/:quoteId/issue', asyncHandler(async (req, res) => {
  if (!UUID_RE.test(String(req.params.quoteId || ''))) return inputError(res, 'invalid_quote_id', 'Provide a valid quote identifier.');
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current || !isManager(req.user)) return { error: 'journey_not_found' };
    const quote = await db(
      'SELECT id,status,client_id,quote_reference,valid_until_date::text AS valid_until_date FROM sjm_commercial_quotes WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.quoteId, req.user.org_id, current.journey.id],
    );
    if (!quote.rows.length) return { error: 'quote_not_found' };
    if (quote.rows[0].status !== 'DRAFT') return { error: 'quote_not_draft' };
    if (String(quote.rows[0].client_id) !== String(current.journey.client_id)) return { error: 'journey_client_changed' };
    if (String(quote.rows[0].valid_until_date).slice(0, 10) < nowInTimezone(current.journey.timezone)) {
      return { error: 'quote_expired' };
    }
    const count = await db(
      'SELECT COUNT(*)::int AS count FROM sjm_commercial_quote_lines WHERE org_id=$1 AND journey_id=$2 AND quote_id=$3',
      [req.user.org_id, current.journey.id, req.params.quoteId],
    );
    if (count.rows[0].count < 1) return { error: 'quote_lines_required' };
    await db(
      `UPDATE sjm_commercial_quotes SET status='SUPERSEDED'
        WHERE org_id=$1 AND quote_reference=$2 AND status='ISSUED' AND id<>$3`,
      [req.user.org_id, quote.rows[0].quote_reference, req.params.quoteId],
    );
    await db(
      `UPDATE sjm_commercial_quotes SET status='ISSUED',issued_by=$1,issued_at=NOW()
        WHERE id=$2 AND org_id=$3 AND journey_id=$4 AND status='DRAFT'`,
      [req.user.id, req.params.quoteId, req.user.org_id, current.journey.id],
    );
    await db(
      `INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source)
       VALUES ($1,$2,$3,'commercial_quote_issued',$4,$5,'operator')`,
      [req.user.org_id, current.journey.id, req.user.id, 'Commercial quote issued',
        JSON.stringify({ quote_id: req.params.quoteId, classification: 'INTERNAL_OPERATIONS' })],
    );
    return { ok: true };
  });
  if (outcome?.error === 'quote_not_found') return res.status(404).json({ error: 'quote_not_found' });
  if (outcome?.error === 'quote_not_draft') return inputError(res, outcome.error, 'Only a draft quotation can be issued.', 409);
  if (outcome?.error === 'journey_client_changed') return inputError(res, outcome.error, 'The journey client changed after this quote was drafted; create a new quotation for the current client.', 409);
  if (outcome?.error === 'quote_expired') return inputError(res, outcome.error, 'The quote validity date has passed in the journey timezone.', 409);
  if (outcome?.error === 'quote_lines_required') return inputError(res, outcome.error, 'A quote needs at least one service line before issue.', 422);
  if (!outcome || outcome.error === 'journey_not_found') return res.status(404).json({ error: 'journey_not_found' });
  res.json({ data: { id: req.params.quoteId, status: 'ISSUED' } });
}));

router.post('/quotes/:quoteId/accept', asyncHandler(async (req, res) => {
  if (!UUID_RE.test(String(req.params.quoteId || ''))) return inputError(res, 'invalid_quote_id', 'Provide a valid quote identifier.');
  const acceptedBy = clean(req.body?.accepted_by_name, 160);
  const acceptedPosition = clean(req.body?.accepted_by_position, 160);
  const acceptanceReference = clean(req.body?.acceptance_reference, 240);
  const selectedOptionalIds = req.body?.selected_optional_line_ids;
  if (acceptedBy.length < 2 || acceptedPosition.length < 2 || acceptanceReference.length < 3
      || !Array.isArray(selectedOptionalIds) || selectedOptionalIds.length > 40
      || selectedOptionalIds.some(id => !UUID_RE.test(String(id)))
      || new Set(selectedOptionalIds).size !== selectedOptionalIds.length) {
    return inputError(res, 'client_acceptance_record_required', 'Record the client representative, position, acceptance reference and selected optional quote lines.', 422);
  }
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current || !isManager(req.user)) return { error: 'journey_not_found' };
    if (TERMINAL_JOURNEY_STATES.has(current.journey.status)) return { error: 'journey_terminal' };
    const quoteResult = await db(
      'SELECT id,client_id,quote_reference,revision,status,valid_until_date FROM sjm_commercial_quotes WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.quoteId, req.user.org_id, current.journey.id],
    );
    const quote = quoteResult.rows[0];
    if (!quote) return { error: 'quote_not_found' };
    if (quote.status !== 'ISSUED') return { error: 'quote_not_issued' };
    if (String(quote.client_id) !== String(current.journey.client_id)) return { error: 'journey_client_changed' };
    const validUntil = quote.valid_until_date instanceof Date
      ? quote.valid_until_date.toISOString().slice(0, 10)
      : String(quote.valid_until_date).slice(0, 10);
    if (validUntil < nowInTimezone(current.journey.timezone)) return { error: 'quote_expired' };
    const lines = await db(
      'SELECT id,line_number,service_code,description,quantity::text AS quantity,unit,is_optional FROM sjm_commercial_quote_lines WHERE org_id=$1 AND journey_id=$2 AND quote_id=$3 ORDER BY line_number FOR SHARE',
      [req.user.org_id, current.journey.id, quote.id],
    );
    const optionalIds = new Set(lines.rows.filter(line => line.is_optional).map(line => line.id));
    const requiredIds = lines.rows.filter(line => !line.is_optional).map(line => line.id);
    if (selectedOptionalIds.some(id => !optionalIds.has(id))) return { error: 'invalid_optional_selection' };
    const selectedIds = [...requiredIds, ...selectedOptionalIds];
    if (!selectedIds.length) return { error: 'no_authorised_service_lines' };
    await db(
      `UPDATE sjm_commercial_quotes
          SET status='ACCEPTED',accepted_by_name=$1,accepted_by_position=$2,
              acceptance_reference=$3,accepted_recorded_by=$4,accepted_at=NOW()
        WHERE id=$5 AND org_id=$6 AND journey_id=$7 AND status='ISSUED'`,
      [acceptedBy, acceptedPosition, acceptanceReference, req.user.id,
        quote.id, req.user.org_id, current.journey.id],
    );
    const orderReference = ('SO-' + quote.quote_reference + '-R' + quote.revision).slice(0, 120);
    const order = await db(
      `INSERT INTO sjm_authorised_service_orders
        (org_id,journey_id,client_id,quote_id,order_reference,created_by)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id,order_reference,status,created_at`,
      [req.user.org_id, current.journey.id, quote.client_id, quote.id, orderReference, req.user.id],
    );
    for (const line of lines.rows.filter(item => selectedIds.includes(item.id))) {
      await db(
        `INSERT INTO sjm_service_order_lines
          (org_id,journey_id,service_order_id,quote_id,quote_line_id,line_number,service_code,description,authorised_quantity,unit,is_optional)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::numeric,$10,$11)`,
        [req.user.org_id, current.journey.id, order.rows[0].id, quote.id, line.id,
          line.line_number, line.service_code, line.description, line.quantity, line.unit, line.is_optional],
      );
    }
    await db(
      `INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source)
       VALUES ($1,$2,$3,'service_order_authorised',$4,$5,'operator')`,
      [req.user.org_id, current.journey.id, req.user.id, 'Service order ' + orderReference + ' authorised',
        JSON.stringify({ quote_id: quote.id, service_order_id: order.rows[0].id,
          selected_line_count: selectedIds.length, client_acceptance_reference: acceptanceReference,
          classification: 'INTERNAL_OPERATIONS' })],
    );
    return { orderId: order.rows[0].id };
  });
  if (outcome?.error === 'quote_not_found') return res.status(404).json({ error: 'quote_not_found' });
  if (outcome?.error === 'quote_not_issued') return inputError(res, outcome.error, 'Only an issued quote can be accepted.', 409);
  if (outcome?.error === 'journey_client_changed') return inputError(res, outcome.error, 'The journey client changed after the quotation was issued; client acceptance cannot authorise a different party.', 409);
  if (outcome?.error === 'quote_expired') return inputError(res, outcome.error, 'The quote validity period has ended.', 409);
  if (outcome?.error === 'invalid_optional_selection') return inputError(res, outcome.error, 'Optional selections must reference optional lines on this quote.', 422);
  if (outcome?.error === 'no_authorised_service_lines') return inputError(res, outcome.error, 'At least one service line must be authorised.', 422);
  if (outcome?.error === 'journey_terminal') return inputError(res, outcome.error, 'A terminal journey cannot receive a new service order.', 409);
  if (!outcome || outcome.error === 'journey_not_found') return res.status(404).json({ error: 'journey_not_found' });
  const order = await req.db(
    'SELECT id,order_reference,status,created_at FROM sjm_authorised_service_orders WHERE id=$1 AND org_id=$2',
    [outcome.orderId, req.user.org_id],
  );
  res.status(201).json({ data: order.rows[0] });
}));

router.post('/service-orders/:orderId/lines/:lineId/events', asyncHandler(async (req, res) => {
  if (!UUID_RE.test(String(req.params.orderId || '')) || !UUID_RE.test(String(req.params.lineId || ''))) {
    return inputError(res, 'invalid_service_order_reference', 'Provide a valid service-order and line reference.');
  }
  const validated = validateFulfilmentEvent(req.body);
  if (!validated.value) return inputError(res, validated.error, 'Provide a valid service assignment, handoff, progress, fulfilment or variance record.', 422);
  const event = validated.value;
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current) return { error: 'journey_not_found' };
    if (TERMINAL_JOURNEY_STATES.has(current.journey.status)) return { error: 'journey_terminal' };
    const orderResult = await db(
      'SELECT id,status FROM sjm_authorised_service_orders WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.orderId, req.user.org_id, current.journey.id],
    );
    if (!orderResult.rows.length) return { error: 'service_order_not_found' };
    if (orderResult.rows[0].status !== 'ACTIVE') return { error: 'service_order_not_active' };
    const lineResult = await db(
      'SELECT id,authorised_quantity::text AS authorised_quantity FROM sjm_service_order_lines WHERE id=$1 AND org_id=$2 AND journey_id=$3 AND service_order_id=$4 FOR UPDATE',
      [req.params.lineId, req.user.org_id, current.journey.id, req.params.orderId],
    );
    const line = lineResult.rows[0];
    if (!line) return { error: 'service_order_line_not_found' };
    const [latestAny, latestState, assignment, latestProgress] = await Promise.all([
      db(
        'SELECT occurred_at FROM sjm_service_fulfilment_events WHERE org_id=$1 AND journey_id=$2 AND service_order_line_id=$3 ORDER BY occurred_at DESC,created_at DESC LIMIT 1',
        [req.user.org_id, current.journey.id, line.id],
      ),
      db(
        `SELECT event_type FROM sjm_service_fulfilment_events
          WHERE org_id=$1 AND journey_id=$2 AND service_order_line_id=$3
            AND event_type NOT IN ('VARIANCE_RECORDED','HANDOFF')
          ORDER BY occurred_at DESC,created_at DESC LIMIT 1`,
        [req.user.org_id, current.journey.id, line.id],
      ),
      db(
        `SELECT assignee_user_id,assignee_reference,assignee_role
           FROM sjm_service_fulfilment_events
          WHERE org_id=$1 AND journey_id=$2 AND service_order_line_id=$3
            AND event_type IN ('ASSIGNED','HANDOFF')
          ORDER BY occurred_at DESC,created_at DESC LIMIT 1`,
        [req.user.org_id, current.journey.id, line.id],
      ),
      db(
        `SELECT quantity_completed::text AS quantity_completed
           FROM sjm_service_fulfilment_events
          WHERE org_id=$1 AND journey_id=$2 AND service_order_line_id=$3
            AND event_type IN ('PROGRESS_REPORTED','FULFILLED')
          ORDER BY occurred_at DESC,created_at DESC LIMIT 1`,
        [req.user.org_id, current.journey.id, line.id],
      ),
    ]);
    const lastOccurred = latestAny.rows[0]?.occurred_at;
    if (!validDateTime(event.occurred_at) || Date.parse(event.occurred_at) > Date.now() + 5 * 60 * 1000) {
      return { error: 'invalid_event_time' };
    }
    if (lastOccurred && Date.parse(event.occurred_at) < new Date(lastOccurred).getTime()) {
      return { error: 'event_time_precedes_ledger' };
    }
    const latestType = latestState.rows[0]?.event_type || null;
    const currentStatus = latestType ? lineStatusForEvent(latestType) : 'PENDING';
    const currentAssignment = assignment.rows[0] || null;
    const manager = isManager(req.user);
    const assignedToCaller = !!currentAssignment
      && String(currentAssignment.assignee_user_id || '') === String(req.user.id);
    const isAssignedFieldRole = current.roles.some(role => FIELD_ROLES.has(role));
    if (!manager && !isAssignedFieldRole) return { error: 'field_duty_required' };

    let assignee = null;
    if (['ASSIGNED', 'HANDOFF'].includes(event.event_type)) {
      if (event.event_type === 'ASSIGNED' && !manager) return { error: 'manager_assignment_required' };
      if (event.event_type === 'HANDOFF' && !manager && !assignedToCaller) return { error: 'current_assignee_required' };
      const selected = await db(
        `SELECT u.id,u.name,p.duty_role
           FROM sjm_journey_participants p
           JOIN public.users u ON u.id=p.user_id
          WHERE p.org_id=$1 AND p.journey_id=$2 AND p.user_id=$3 AND p.removed_at IS NULL
            AND p.duty_role=ANY($4::text[])
          ORDER BY p.duty_role LIMIT 1`,
        [req.user.org_id, current.journey.id, event.assignee_user_id, [...FIELD_ROLES]],
      );
      if (!selected.rows.length) return { error: 'assignee_not_on_journey' };
      assignee = {
        user_id: selected.rows[0].id,
        reference: clean(selected.rows[0].name, 160) || selected.rows[0].id,
        role: selected.rows[0].duty_role,
      };
    }
    const context = {
      manager,
      assigned: manager || assignedToCaller,
      quantity_completed: event.quantity_completed,
      authorised_quantity: line.authorised_quantity,
      previous_quantity: latestProgress.rows[0]?.quantity_completed || '0',
    };
    const transition = fulfilmentTransition(currentStatus, event.event_type, context);
    if (transition.error) return transition;
    if (event.event_type === 'HANDOFF' && !assignee) return { error: 'assignee_required' };
    if (event.event_type === 'ASSIGNED' && !assignee) return { error: 'assignee_required' };
    if (event.evidence_id) {
      const evidence = await db(
        `SELECT id FROM sjm_evidence
          WHERE id=$1 AND org_id=$2 AND journey_id=$3 AND status='VERIFIED' AND deleted_at IS NULL`,
        [event.evidence_id, req.user.org_id, current.journey.id],
      );
      if (!evidence.rows.length) return { error: 'verified_evidence_required' };
    }
    const insert = await db(
      `INSERT INTO sjm_service_fulfilment_events
        (org_id,journey_id,service_order_id,service_order_line_id,event_type,
         assignee_user_id,assignee_reference,assignee_role,quantity_completed,evidence_id,
         note,occurred_at,actor_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::numeric,$10,$11,$12::timestamptz,$13)
       RETURNING id,event_type,occurred_at,created_at`,
      [req.user.org_id, current.journey.id, req.params.orderId, line.id, event.event_type,
        assignee?.user_id || null, assignee?.reference || null, assignee?.role || null,
        event.quantity_completed, event.evidence_id, event.note, event.occurred_at, req.user.id],
    );
    await db(
      `INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source)
       VALUES ($1,$2,$3,'service_fulfilment_event',$4,$5,'operator')`,
      [req.user.org_id, current.journey.id, req.user.id, 'Service fulfilment: ' + event.event_type,
        JSON.stringify({ service_order_id: req.params.orderId, service_order_line_id: line.id,
          event_id: insert.rows[0].id, evidence_linked: !!event.evidence_id,
          classification: 'INTERNAL_OPERATIONS' })],
    );
    return { data: insert.rows[0] };
  });
  const messages = {
    invalid_event_time: ['The event time is invalid or more than five minutes in the future.', 422],
    event_time_precedes_ledger: ['A fulfilment event cannot precede the last event in the line ledger.', 409],
    manager_assignment_required: ['Only dispatch management can assign a service line.', 403],
    current_assignee_required: ['Only the currently assigned field officer or a manager can hand off this service line.', 403],
    assignee_not_on_journey: ['The selected assignee must be an active participant on this journey.', 422],
    service_line_terminal: ['A fulfilled, waived or cancelled service line is read-only.', 409],
    assignment_not_permitted: ['A new assignment is only permitted before work starts.', 409],
    handoff_not_permitted: ['A handoff requires an assigned or active service line.', 409],
    service_start_requires_assignment: ['Assign the line to an active journey participant before starting work.', 409],
    service_progress_requires_start: ['Record a service start before reporting partial or complete fulfilment.', 409],
    invalid_partial_quantity: ['Partial fulfilment must increase the prior quantity and remain below the authorised quantity.', 422],
    service_fulfilment_requires_start: ['Record a service start before completing the service.', 409],
    authorised_quantity_mismatch: ['The fulfilled quantity must equal the authorised service-order quantity. Record a variance if the actual delivery differs.', 409],
    service_assignee_required: ['Only the current assignee can report progress or a variance.', 403],
    manager_terminal_decision_required: ['Only dispatch management can waive or cancel a service line.', 403],
    verified_evidence_required: ['Evidence references must identify a verified item on this journey.', 422],
    field_duty_required: ['An assigned operational duty is required to record field fulfilment.', 403],
    journey_terminal: ['A terminal journey is read-only.', 409],
    service_order_not_active: ['The service order is no longer active.', 409],
  };
  if (outcome?.error === 'journey_not_found') return res.status(404).json({ error: 'journey_not_found' });
  if (outcome?.error === 'service_order_not_found' || outcome?.error === 'service_order_line_not_found') return res.status(404).json({ error: outcome.error });
  if (outcome?.error && messages[outcome.error]) return inputError(res, outcome.error, messages[outcome.error][0], messages[outcome.error][1]);
  if (outcome?.error) return inputError(res, outcome.error, 'The fulfilment event was not accepted.', 409);
  res.status(201).json({ data: outcome.data });
}));

router.post('/service-orders/:orderId/close', asyncHandler(async (req, res) => {
  if (!UUID_RE.test(String(req.params.orderId || ''))) return inputError(res, 'invalid_service_order_id', 'Provide a valid service-order reference.');
  const outcome = await req.dbTx(async client => {
    const db = (sql, params) => client.query(sql, params);
    const current = await journeyAccess(db, req, 'FOR UPDATE');
    if (!current || !isManager(req.user)) return { error: 'journey_not_found' };
    const orderResult = await db(
      'SELECT id,status,order_reference FROM sjm_authorised_service_orders WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.orderId, req.user.org_id, current.journey.id],
    );
    const order = orderResult.rows[0];
    if (!order) return { error: 'service_order_not_found' };
    if (order.status !== 'ACTIVE') return { error: 'service_order_not_active' };
    const lines = await db(
      `SELECT l.id,l.description,
          COALESCE((
            SELECT CASE e.event_type
              WHEN 'ASSIGNED' THEN 'ASSIGNED' WHEN 'HANDOFF' THEN 'ASSIGNED'
              WHEN 'STARTED' THEN 'IN_PROGRESS' WHEN 'PROGRESS_REPORTED' THEN 'PARTIALLY_FULFILLED'
              WHEN 'FULFILLED' THEN 'FULFILLED' WHEN 'WAIVED' THEN 'WAIVED'
              WHEN 'CANCELLED' THEN 'CANCELLED' END
              FROM sjm_service_fulfilment_events e
             WHERE e.org_id=l.org_id AND e.journey_id=l.journey_id
               AND e.service_order_id=l.service_order_id AND e.service_order_line_id=l.id
               AND e.event_type NOT IN ('VARIANCE_RECORDED','HANDOFF')
             ORDER BY e.occurred_at DESC,e.created_at DESC LIMIT 1
          ),'PENDING') AS current_status
        FROM sjm_service_order_lines l
       WHERE l.org_id=$1 AND l.journey_id=$2 AND l.service_order_id=$3
       ORDER BY l.line_number`,
      [req.user.org_id, current.journey.id, order.id],
    );
    const open = lines.rows.filter(line => !TERMINAL_LINE_STATES.has(line.current_status));
    if (open.length) return { error: 'service_order_lines_open', lines: open.map(line => ({ id: line.id, description: line.description, status: line.current_status })) };
    await db(
      `UPDATE sjm_authorised_service_orders
          SET status='CLOSED',closed_by=$1,closed_at=NOW()
        WHERE id=$2 AND org_id=$3 AND journey_id=$4 AND status='ACTIVE'`,
      [req.user.id, order.id, req.user.org_id, current.journey.id],
    );
    await db(
      `INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source)
       VALUES ($1,$2,$3,'service_order_closed',$4,$5,'operator')`,
      [req.user.org_id, current.journey.id, req.user.id, 'Service order ' + order.order_reference + ' closed',
        JSON.stringify({ service_order_id: order.id, classification: 'INTERNAL_OPERATIONS' })],
    );
    return { ok: true };
  });
  if (outcome?.error === 'service_order_not_found') return res.status(404).json({ error: 'service_order_not_found' });
  if (outcome?.error === 'service_order_not_active') return inputError(res, outcome.error, 'The service order is already closed or cancelled.', 409);
  if (outcome?.error === 'service_order_lines_open') return res.status(409).json({
    error: 'service_order_lines_open',
    message: 'Every authorised line must be fulfilled, waived or cancelled before closing the service order.',
    open_lines: outcome.lines,
  });
  if (!outcome || outcome.error === 'journey_not_found') return res.status(404).json({ error: 'journey_not_found' });
  res.json({ data: { id: req.params.orderId, status: 'CLOSED' } });
}));

module.exports = router;
module.exports.__test = {
  validateQuoteDraft, validateFulfilmentEvent, decimalScaled,
  fulfilmentTransition, lineStatusForEvent, canReadServiceLine, isManager, FIELD_ROLES, FULFILMENT_EVENTS,
};
