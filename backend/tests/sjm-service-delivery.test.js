'use strict';

const {
  __test: {
    validateQuoteDraft, validateFulfilmentEvent, decimalScaled,
    fulfilmentTransition, lineStatusForEvent, canReadServiceLine, FULFILMENT_EVENTS,
  },
} = require('../src/routes/sjmServiceDelivery');

function validQuote(overrides = {}) {
  return {
    quote_reference: 'SJM-Q-001',
    valid_until_date: '2026-12-31',
    currency_code: 'USD',
    currency_decimal_places: 2,
    commercial_terms: 'Prices exclude taxes and are subject to written client acceptance.',
    lines: [
      { service_code: 'VEHICLE_HIRE_DRIVER', description: 'Dedicated vehicle hire and driver', quantity: '28', unit: 'day', unit_rate: '300.00' },
      { service_code: 'AIRPORT_VIP', description: 'Airport VIP arrival and departure', quantity: '4', unit: 'person', unit_rate: '80', is_optional: false },
      { service_code: 'BAO_COVERAGE', description: 'Business Assurance Officer coverage', quantity: '28', unit: 'day', unit_rate: '400', is_optional: true },
    ],
    ...overrides,
  };
}

describe('SJM commercial quotation validation', () => {
  test('accepts time-based, per-person and optional service lines without embedding sample data', () => {
    const result = validateQuoteDraft(validQuote());
    expect(result.error).toBeUndefined();
    expect(result.value.currency_code).toBe('USD');
    expect(result.value.lines).toHaveLength(3);
    expect(result.value.lines[0]).toMatchObject({ quantity: '28', unit: 'day', unit_rate: '300' });
    expect(result.value.lines[2].is_optional).toBe(true);
  });

  test('requires an explicit currency scale and validity date', () => {
    expect(validateQuoteDraft(validQuote({ currency_code: 'US', currency_decimal_places: 2 })).error)
      .toBe('invalid_quote_header');
    expect(validateQuoteDraft(validQuote({ currency_decimal_places: 7 })).error)
      .toBe('invalid_quote_header');
    expect(validateQuoteDraft(validQuote({ valid_until_date: '2026-02-30' })).error)
      .toBe('invalid_quote_header');
  });

  test('rejects invalid quantities, negative rates, duplicate assumptions and malformed service codes', () => {
    expect(validateQuoteDraft(validQuote({ lines: [{ service_code: 'bad code', description: 'Valid service description', quantity: '1', unit: 'day', unit_rate: '10' }] })).error)
      .toBe('invalid_quote_line');
    expect(validateQuoteDraft(validQuote({ lines: [{ service_code: 'SECURE_TRAVEL', description: 'Valid service description', quantity: '0', unit: 'day', unit_rate: '10' }] })).error)
      .toBe('invalid_quote_line');
    expect(validateQuoteDraft(validQuote({ lines: [{ service_code: 'SECURE_TRAVEL', description: 'Valid service description', quantity: '1', unit: 'day', unit_rate: '-10' }] })).error)
      .toBe('invalid_quote_line');
    expect(validateQuoteDraft(validQuote({ lines: [{ service_code: 'SECURE_TRAVEL', description: 'Valid service description', quantity: '1.00001', unit: 'day', unit_rate: '10' }] })).error)
      .toBe('invalid_quote_line');
  });

  test('requires unit rates to respect the quotation currency decimal scale', () => {
    expect(validateQuoteDraft(validQuote({
      currency_decimal_places:2,
      lines:[{service_code:'VEHICLE_HIRE',description:'Dedicated vehicle hire',quantity:'1',unit:'day',unit_rate:'10.001'}],
    })).error).toBe('invalid_quote_line');
    expect(validateQuoteDraft(validQuote({
      currency_decimal_places:2,
      lines:[{service_code:'VEHICLE_HIRE',description:'Dedicated vehicle hire',quantity:'1',unit:'day',unit_rate:'10.000'}],
    })).value.lines[0].unit_rate).toBe('10');
  });

  test('supports editing a draft without permitting its reference to be renamed', () => {
    const result = validateQuoteDraft(validQuote({ quote_reference: 'RENAMED-QUOTE' }), 'SJM-Q-001');
    expect(result.value.quote_reference).toBe('SJM-Q-001');
  });
});

describe('SJM service fulfilment visibility', () => {
  test('keeps past actors read-only while preserving assigned and management access', () => {
    const line = {
      id:'line-1',assignee_user_id:'new-assignee',
      events:[
        {actor_id:'dispatcher',assignee_user_id:'old-assignee'},
        {actor_id:'old-assignee',assignee_user_id:null},
      ],
    };
    expect(canReadServiceLine(true,'dispatcher',line)).toBe(true);
    expect(canReadServiceLine(false,'new-assignee',line)).toBe(true);
    expect(canReadServiceLine(false,'old-assignee',line)).toBe(true);
    expect(canReadServiceLine(false,'historic-assignee',{id:'line-3',viewer_has_history:true,events:[]})).toBe(true);
    expect(canReadServiceLine(false,'unrelated-user',line)).toBe(false);
    expect(canReadServiceLine(false,'unrelated-user',{id:'line-2',events:[]})).toBe(false);
  });
});

describe('SJM service fulfilment event validation and lifecycle', () => {
  test('accepts well-formed, offset-aware fulfilment events', () => {
    const result = validateFulfilmentEvent({
      event_type: 'PROGRESS_REPORTED',
      occurred_at: '2026-12-13T15:00:00+03:00',
      quantity_completed: '2.5',
      note: 'Two of four authorised device-days have been delivered.',
    });
    expect(result.error).toBeUndefined();
    expect(result.value.quantity_completed).toBe('2.5');
    expect(result.value.occurred_at).toBe('2026-12-13T12:00:00.000Z');
  });

  test('requires a verified evidence identifier shape and meaningful notes for terminal or variance decisions', () => {
    expect(validateFulfilmentEvent({
      event_type: 'FULFILLED', occurred_at: '2026-12-13T12:00:00Z',
      quantity_completed: '1', note: 'Done',
    }).error).toBe('invalid_fulfilment_event');
    expect(validateFulfilmentEvent({
      event_type: 'VARIANCE_RECORDED', occurred_at: '2026-12-13T12:00:00Z',
      note: 'Short.',
    }).error).toBe('variance_reason_required');
    expect(validateFulfilmentEvent({
      event_type: 'STARTED', occurred_at: '2026-12-13T12:00:00',
      note: 'Work commenced at the agreed location.',
    }).error).toBe('invalid_fulfilment_event');
  });

  test('enforces assignment before start, progress before full completion, and exact authorised quantities', () => {
    expect(fulfilmentTransition('PENDING', 'STARTED', { assigned: true }).error)
      .toBe('service_start_requires_assignment');
    expect(fulfilmentTransition('PENDING', 'ASSIGNED', { manager: true }).next_status).toBe('ASSIGNED');
    expect(fulfilmentTransition('ASSIGNED', 'STARTED', { assigned: true }).next_status).toBe('IN_PROGRESS');
    expect(fulfilmentTransition('IN_PROGRESS', 'PROGRESS_REPORTED', {
      assigned: true, quantity_completed: '2', previous_quantity: '1', authorised_quantity: '4',
    }).next_status).toBe('PARTIALLY_FULFILLED');
    expect(fulfilmentTransition('IN_PROGRESS', 'FULFILLED', {
      assigned: true, quantity_completed: '3', authorised_quantity: '4',
    }).error).toBe('authorised_quantity_mismatch');
    expect(fulfilmentTransition('PARTIALLY_FULFILLED', 'FULFILLED', {
      assigned: true, quantity_completed: '4', authorised_quantity: '4',
    }).next_status).toBe('FULFILLED');
  });

  test('restricts assignment, waiver and cancellation to managers and protects terminal lines', () => {
    expect(fulfilmentTransition('PENDING', 'ASSIGNED', { manager: false, assigned: false }).error)
      .toBe('assignment_not_permitted');
    expect(fulfilmentTransition('IN_PROGRESS', 'WAIVED', { manager: false, assigned: true }).error)
      .toBe('manager_terminal_decision_required');
    expect(fulfilmentTransition('IN_PROGRESS', 'WAIVED', { manager: true }).next_status).toBe('WAIVED');
    expect(fulfilmentTransition('FULFILLED', 'VARIANCE_RECORDED', { manager: true }).error)
      .toBe('service_line_terminal');
  });

  test('preserves an in-progress state across a handoff to another assigned officer',()=>{
    expect(fulfilmentTransition('IN_PROGRESS','HANDOFF',{
      manager:true,assigned:true,
    }).next_status).toBe('IN_PROGRESS');
    expect(fulfilmentTransition('PARTIALLY_FULFILLED','HANDOFF',{
      manager:true,assigned:true,
    }).next_status).toBe('PARTIALLY_FULFILLED');
  });

  test('keeps variance events from changing the operational state', () => {
    expect(fulfilmentTransition('PARTIALLY_FULFILLED', 'VARIANCE_RECORDED', { assigned: true }).next_status)
      .toBe('PARTIALLY_FULFILLED');
    expect(lineStatusForEvent('VARIANCE_RECORDED')).toBeNull();
    expect(FULFILMENT_EVENTS.has('HANDOFF')).toBe(true);
    expect(decimalScaled('0.125')).toBe(1250n);
  });
});
