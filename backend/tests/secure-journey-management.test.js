'use strict';
const fs = require('fs');
const path = require('path');
jest.mock('../src/realtime/centrifugo', () => ({ removeChannelHistory: jest.fn(), unsubscribeUserFromChannel: jest.fn(), publish: jest.fn() }));
const { removeChannelHistory, unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
const sjmRouter = require('../src/routes/secureJourneyManagement');
const { authenticate } = require('../src/middleware/auth');
const { validCoordinate, validateStop, validateJourney, airportLocationCandidates, mergeLocationCandidates, validateServiceDetails, dutyEventAllowed, isMobilityManager, canAccessJourney, canAccessReport, lifecycleAuthorityError, isInternalOperationalEvent, isClientSafeEvent, classificationForGenericEvent, eventVisibleToDuty, journeyForViewer, journeyForDutyViewer, approvalGate, dateInTimezone, validDateOnly, csvCell, toCsv, lifecycleTransition, dailyReportSchedulerAvailable, mutateWithEvent, recordRouteAssessmentFailure, freshnessFor, latestObservedAt, telemetryFor, readinessChecklist, travelReadinessChecklist, changeEventsFor, managementSummaryCounts, lockJourneyForMobility, lockJourneyForMobilityRead, readLockedAssignmentRows, routeAssessmentUsable, syncJourneyCommsChannel, REPORT_TYPES, REPORT_TITLES, eventsForReport, planRequestPolicyError, revisionAcknowledgementError, enabledReportSections, normaliseReportTemplate, TRAVEL_DOSSIER_SECTIONS, reportFocusSections, journeyRegisterFilterSql, journeyRegisterOrderSql, sameRouteReviewSnapshot, reportDossierView } = sjmRouter.__test;
const { configuredOrgIds, shouldGenerateForToday } = require('../src/services/sjmDailyReportScheduler');
const { reportSnapshot, reportTimezoneForJourney } = sjmRouter.__scheduler;
describe('SJM validation and evidence boundaries', () => {
  test('redacts private principal and meet-and-greet details from unassigned viewers', () => {
    const journey={id:'journey-1',principal_reference:'VIP-42',flight_status_note:'Private airline call',meet_greet_instructions:'Use private entrance'};
    const events=[
      {id:'1',detail:{classification:'INTERNAL_OPERATIONS',note:'CPO only'}},
      {id:'2',detail:{classification:'CLIENT_SAFE',note:'Public arrival'}},
      {id:'3',detail:{note:'Unclassified legacy entry must not be published'}}
    ];
    const safe=journeyForViewer(journey,events,false);
    expect(safe.principal_reference).toBeNull();
    expect(safe.flight_status_note).toBeNull();
    expect(safe.meet_greet_instructions).toBeNull();
    expect(safe.events.map(e=>e.id)).toEqual(['2']);
    expect(isClientSafeEvent(events[1])).toBe(true);
    expect(isClientSafeEvent(events[2])).toBe(false);
    expect(journeyForViewer(journey,events,true).events).toHaveLength(3);
    expect(isInternalOperationalEvent(events[0])).toBe(true);
    expect(isInternalOperationalEvent(events[1])).toBe(false);
    expect(isClientSafeEvent(events[1])).toBe(true);
  });
  test('redacts mission details and event notes by assigned duty, while retaining relevant operational context', () => {
    const journey={principal_reference:'PRINCIPAL-17',airport_code:'NBO',terminal:'1A',airline:'KQ',flight_number:'KQ 100',flight_scheduled_at:'2026-10-29T08:00:00Z',flight_status:'delayed',flight_status_source:'operator_entered',flight_status_note:'Sensitive airline and arrival handling note',meet_greet_instructions:'Use the east-side VIP entrance'};
    const internal={id:'e1',detail:{classification:'INTERNAL_OPERATIONS',duty_roles:['meet_greet'],note:'Sensitive pickup detail'}};
    const clientSafe={id:'e2',detail:{classification:'CLIENT_SAFE',note:'Client-safe update'}};
    const unclassified={id:'e3',detail:{note:'Legacy entry without classification'}};
    const driver=journeyForDutyViewer(journey,[internal,clientSafe,unclassified],{role:'operator'},['driver']);
    expect(driver.principal_reference).toBe('PRINCIPAL-17');
    expect(driver.flight_status_note).toBeNull();
    expect(driver.meet_greet_instructions).toBeNull();
    expect(driver.events.map(e=>e.id)).toEqual(['e2']);
    const greeter=journeyForDutyViewer(journey,[internal,clientSafe,unclassified],{role:'operator'},['meet_greet']);
    expect(greeter.meet_greet_instructions).toBe('Use the east-side VIP entrance');
    expect(greeter.flight_status_note).toBe('Sensitive airline and arrival handling note');
    expect(greeter.events.map(e=>e.id)).toEqual(['e1','e2']);
    expect(eventVisibleToDuty(internal,{role:'operator'},['meet_greet'])).toBe(true);
    expect(eventVisibleToDuty(internal,{role:'operator'},['driver'])).toBe(false);
    expect(eventVisibleToDuty(unclassified,{role:'operator'},['driver'])).toBe(false);
    expect(eventVisibleToDuty(unclassified,{role:'dispatcher'},[])).toBe(true);
  });
  test('validates executive mobility metadata and rejects caller-forged flight state', () => {
    expect(validateServiceDetails({service_type:'airport_arrival',airport_code:'NBO',flight_number:'KQ 100'})).toBeNull();
    expect(validateServiceDetails({service_type:'executive_transfer'})).toBeNull();
    expect(validateServiceDetails({service_type:'airport_arrival',airport_code:'Nairobi'})).toMatch(/Airport code/);
    expect(validateServiceDetails({service_type:'unsupported'})).toMatch(/Service type/);
    expect(validateServiceDetails({flight_status:'landed'})).toMatch(/operator-status endpoint/);
    expect(validateServiceDetails({flight_scheduled_at:'not-a-time'})).toMatch(/Scheduled flight time/);
  });
  test('restricts field check-ins to allowed assigned duty roles', () => {
    expect(dutyEventAllowed(['driver'],'driver_at_pickup')).toBe(true);
    expect(dutyEventAllowed(['driver'],'principal_met')).toBe(false);
    expect(dutyEventAllowed(['cpo'],'security_concern')).toBe(true);
    expect(dutyEventAllowed(['meet_greet'],'handover_to_cpo')).toBe(true);
    expect(dutyEventAllowed(['dispatcher'],'incident')).toBe(true);
    expect(dutyEventAllowed(['analyst'],'incident')).toBe(false);
  });
  test('limits mission management to operational roles', () => {
    expect(isMobilityManager({role:'dispatcher'})).toBe(true);
    expect(isMobilityManager({role:'admin'})).toBe(true);
    expect(isMobilityManager({role:'operator'})).toBe(false);
    expect(isMobilityManager({role:'analyst'})).toBe(false);
    expect(isMobilityManager({role:'driver'})).toBe(false);
  });
  test('scopes all itinerary and report snapshots to assigned personnel or dispatch management', () => {
    expect(canAccessJourney({role:'admin'},[])).toBe(true);
    expect(canAccessJourney({role:'dispatcher'},[])).toBe(true);
    expect(canAccessJourney({role:'operator'},[])).toBe(false);
    expect(canAccessJourney({role:'analyst'},[])).toBe(false);
    expect(canAccessJourney({role:'operator'},['driver'])).toBe(true);
    expect(canAccessJourney({role:'analyst'},['cpo'])).toBe(true);
    expect(canAccessReport({role:'operator'},{journey_id:'mission-1'},[])).toBe(false);
    expect(canAccessReport({role:'operator'},{journey_id:'mission-1'},['driver'])).toBe(true);
    expect(canAccessReport({role:'analyst'},{journey_id:null},[])).toBe(false);
    expect(canAccessReport({role:'dispatcher'},{journey_id:null},[])).toBe(true);
    expect(canAccessReport({role:'operator'},null,[])).toBe(false);
  });
  test('enforces lifecycle authority by account role and assigned duty', () => {
    expect(lifecycleAuthorityError({role:'operator'},['driver'],'ready_to_depart')).toMatchObject({error:'dispatcher_authority_required'});
    expect(lifecycleAuthorityError({role:'dispatcher'},[],'ready_to_depart')).toBeNull();
    expect(lifecycleAuthorityError({role:'operator'},['meet_greet'],'start')).toMatchObject({error:'driver_authority_required'});
    expect(lifecycleAuthorityError({role:'operator'},['backup_driver'],'start')).toBeNull();
    expect(lifecycleAuthorityError({role:'operator'},['meet_greet'],'pause')).toMatchObject({error:'field_duty_required'});
    expect(lifecycleAuthorityError({role:'operator'},['cpo'],'raise_exception')).toBeNull();
    expect(lifecycleAuthorityError({role:'operator'},['driver'],'hold')).toMatchObject({error:'dispatcher_authority_required'});
    expect(lifecycleAuthorityError({role:'admin'},[],'hold')).toBeNull();
  });
  test('classifies generic mission log entries before report publication', () => {
    expect(classificationForGenericEvent('operator_note')).toBe('INTERNAL_OPERATIONS');
    expect(classificationForGenericEvent('security_update')).toBe('INTERNAL_OPERATIONS');
    expect(classificationForGenericEvent('delay')).toBe('INTERNAL_OPERATIONS');
    expect(classificationForGenericEvent('incident')).toBe('INTERNAL_OPERATIONS');
    expect(classificationForGenericEvent('client_update')).toBe('CLIENT_SAFE');
  });
  test('serializes assignment-list reads against concurrent roster changes', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/routes/secureJourneyManagement.js'), 'utf8');
    const mineStart = source.indexOf("router.get('/my-assignments'");
    const mineEnd = source.indexOf("\n}));", mineStart);
    const listStart = source.indexOf("router.get('/journeys',");
    const listEnd = source.indexOf("\nrouter.post('/journeys',", listStart);
    expect(mineStart).toBeGreaterThanOrEqual(0);
    expect(mineEnd).toBeGreaterThan(mineStart);
    expect(listStart).toBeGreaterThanOrEqual(0);
    expect(listEnd).toBeGreaterThan(listStart);
    const mine = source.slice(mineStart, mineEnd);
    const list = source.slice(listStart, listEnd);
    expect(mine).toContain('await req.dbTx(async c=>{');
    expect(mine).toContain('FOR SHARE OF j');
    expect(mine.indexOf('FOR SHARE OF j')).toBeLessThan(mine.indexOf('readLockedAssignmentRows('));
    expect(mine).toContain('assignment_roster_changed');
    expect(list).toContain('!isMobilityManager(req.user)?await db(');
    expect(list).toContain('FOR SHARE OF j');
    expect(list.indexOf('FOR SHARE OF j')).toBeLessThan(list.indexOf('readLockedAssignmentRows('));
    expect(list).toContain('assignment_roster_changed');
  });

  test('register filter compiler accepts supported buckets and rejects arbitrary SQL', () => {
    expect(journeyRegisterFilterSql('all')).toBe('TRUE');
    expect(journeyRegisterFilterSql('active')).toMatch(/in_progress/);
    expect(journeyRegisterFilterSql('attention')).toMatch(/HUMAN_REVIEW/);
    expect(journeyRegisterFilterSql('ready_for_review')).toBe('j.status=$4');
    expect(journeyRegisterFilterSql('overdue')).toMatch(/planned_departure_at\s*<\s*NOW\(\)/);
    expect(journeyRegisterFilterSql('overdue')).toMatch(/planned_arrival_at\s*<\s*NOW\(\)/);
    expect(journeyRegisterFilterSql('departure_due_30m')).toMatch(/INTERVAL '30 minutes'/);
    expect(journeyRegisterFilterSql('arrival_verification')).toBe("j.status='arrival_pending_verification'");
    expect(journeyRegisterFilterSql("all' OR 1=1 --")).toBeNull();
  });

  test('route review and approval reject a stale assessment, decision or journey revision', () => {
    const expected={
      id:'journey-1',
      status:'ready_for_review',
      route_assessment:{route_status:'routed',safety_gate:'HUMAN_REVIEW',recommended_route:{blocked:false,waypoints:[{lat:-1.2,lng:36.8}]}},
      human_review_decision:null,
      updated_at:new Date('2026-10-29T10:00:00.000Z'),
      route_review_row_version:'tx-104',
    };
    expect(sameRouteReviewSnapshot({...expected,route_assessment:{recommended_route:{waypoints:[{lng:36.8,lat:-1.2}],blocked:false},safety_gate:'HUMAN_REVIEW',route_status:'routed'}},expected)).toBe(true);
    expect(sameRouteReviewSnapshot({...expected,updated_at:new Date('2026-10-29T10:00:01.000Z')},expected)).toBe(false);
    expect(sameRouteReviewSnapshot({...expected,route_review_row_version:'tx-105'},expected)).toBe(false);
    expect(sameRouteReviewSnapshot({...expected,route_assessment:{...expected.route_assessment,assessment_revision:2}},expected)).toBe(false);
    expect(sameRouteReviewSnapshot({...expected,human_review_decision:'approve_with_controls'},expected)).toBe(false);
    expect(sameRouteReviewSnapshot({...expected,status:'planning'},expected)).toBe(false);
  });

  test('human review and approval evaluate the same snapshot under the journey lock', () => {
    const source=fs.readFileSync(path.join(__dirname, '../src/routes/secureJourneyManagement.js'), 'utf8');
    const reviewStart=source.indexOf("router.post('/journeys/:id/review'");
    const approveStart=source.indexOf("router.post('/journeys/:id/approve'");
    const lifecycleStart=source.indexOf("router.post('/journeys/:id/lifecycle'");
    const review=source.slice(reviewStart,approveStart);
    const approve=source.slice(approveStart,lifecycleStart);
    expect(review).toContain('mutateWithEvent');
    expect(approve).toContain('mutateWithEvent');
    expect(review).toContain('await readLockedRouteReviewSnapshot(db,org,j)');
    expect(approve).toContain('await readLockedRouteReviewSnapshot(db,org,j)');
    expect(review).toContain('journeyForRouteReview(req.db,org,req.params.id)');
    expect(approve).toContain('journeyForRouteReview(req.db,org,req.params.id)');
    expect(source).toContain('async function journeyForRouteReview(db,org,id)');
    expect(source).toContain('j.xmin::text AS route_review_row_version');
    expect(source).toContain('xmin::text AS route_review_row_version');
    expect(review).toContain("route_review_already_recorded");
    expect(approve).toContain('approvalGate(parseJson(snapshot.current?.route_assessment,null),currentDecision,ack)');
  });

  test('register sort compiler exposes operational priority and explicit date alternatives only', () => {
    expect(journeyRegisterOrderSql('priority')).toMatch(/safety_gate/);
    expect(journeyRegisterOrderSql('priority')).toMatch(/j.status='exception'/);
    expect(journeyRegisterOrderSql('priority')).toMatch(/planned_departure_at < NOW\(\)/);
    expect(journeyRegisterOrderSql('priority')).toMatch(/planned_arrival_at < NOW\(\)/);
    expect(journeyRegisterOrderSql('priority')).toMatch(/INTERVAL '30 minutes'/);
    expect(journeyRegisterOrderSql('departure_asc')).toMatch(/planned_departure_at ASC NULLS LAST/);
    expect(journeyRegisterOrderSql('departure_desc')).toMatch(/planned_departure_at DESC NULLS LAST/);
    expect(journeyRegisterOrderSql('updated_desc')).toMatch(/updated_at DESC NULLS LAST/);
    expect(journeyRegisterOrderSql("priority, pg_sleep(10) --")).toBeNull();
  });

  test('journey register uses one server filter, sort and scope for rows, counts and page continuation', () => {
    const source=fs.readFileSync(path.join(__dirname, '../src/routes/secureJourneyManagement.js'), 'utf8');
    const start=source.indexOf("router.get('/journeys',");
    const end=source.indexOf("\nrouter.post('/journeys',",start);
    const route=source.slice(start,end);
    expect(route).toContain('LIMIT $6 OFFSET $7');
    expect(route).toContain('COUNT(*)::int AS total_count');
    expect(route).toContain('has_more:offset+data.length<rows.totalCount');
    expect(route).toContain("concat_ws(' ',j.reference,j.title,c.name,j.origin_label,j.destination_label) ILIKE");
    expect(route).toContain('summary:rows.summary');
    expect(route).toContain('journeyRegisterFilterSql(filter)');
    // Keep the filter bind explicitly typed when the selected bucket compiles to TRUE.
    expect(route.split('AND ($4::text IS NOT NULL)').length - 1).toBe(3);
    expect(route).toContain('journeyRegisterOrderSql(sort)');
    expect(route).toContain('AS overdue');
    expect(route).toContain('AS departures_due_30m');
    expect(route).toContain('AS schedule_urgency');
    expect(route).toContain("THEN 'DEPARTURE_OVERDUE'");
    expect(route).toContain("THEN 'ARRIVAL_OVERDUE'");
    expect(route).toContain("THEN 'DEPARTURE_DUE_30M'");
    expect(route).toContain('ORDER BY ${orderSql}');
    expect(route).toContain('invalid_journey_sort');
  });
  test('keeps direct journey asset read and allocation routes registered', () => {
    const getLayer=sjmRouter.stack.find(entry =>
      entry.route?.path === '/journeys/:id/assets' && entry.route.methods?.get === true
    );
    const putLayer=sjmRouter.stack.find(entry =>
      entry.route?.path === '/journeys/:id/assets' && entry.route.methods?.put === true
    );
    expect(getLayer).toBeDefined();
    expect(putLayer).toBeDefined();
  });
  test('keeps the mission-team assignment write endpoint registered', () => {
    const layer=sjmRouter.stack.find(entry =>
      entry.route?.path === '/journeys/:id/participants' && entry.route.methods?.put === true
    );
    expect(layer).toBeDefined();
  });

  test('keeps SJM autocomplete off public Nominatim and polls airport data without repeating place lookups', () => {
    const source=fs.readFileSync(path.join(__dirname, '../src/routes/secureJourneyManagement.js'), 'utf8');
    const start=source.indexOf("router.get('/journeys/location-search'");
    const end=source.indexOf("\nrouter.post('/journeys',",start);
    const route=source.slice(start,end);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(route).toContain('allowNominatimFallback:false');
    expect(route).toContain('tomtomApiKey:geoEnv.tomtomApiKey()');
    expect(route).toContain('airport_reference_only');
    expect(route).toContain("status:'SKIPPED'");
  });

  test('registers the authenticated location-search route before the dynamic journey detail route', () => {
    const searchIndex=sjmRouter.stack.findIndex(layer => layer.route?.path === '/journeys/location-search' && layer.route.methods?.get === true);
    const detailIndex=sjmRouter.stack.findIndex(layer => layer.route?.path === '/journeys/:id' && layer.route.methods?.get === true);
    expect(searchIndex).toBeGreaterThanOrEqual(0);
    expect(detailIndex).toBeGreaterThan(searchIndex);
  });
  test('authenticates requests before the tenant-scope guard', () => {
    const authIndex = sjmRouter.stack.findIndex(layer => layer.handle === authenticate);
    expect(authIndex).toBeGreaterThanOrEqual(0);
    const firstRouteIndex = sjmRouter.stack.findIndex(layer => Boolean(layer.route));
    expect(firstRouteIndex).toBeGreaterThan(authIndex);
  });
  const valid = { title:'Nairobi to Mombasa security movement', purpose:'Client-approved escorted road movement', origin_label:'Nairobi', origin_lat:-1.286389, origin_lng:36.817223, destination_label:'Mombasa', destination_lat:-4.043477, destination_lng:39.668206, planned_departure_at:'2026-10-28T06:00:00+03:00', planned_arrival_at:'2026-10-28T16:00:00+03:00', transport_mode:'road', stops:[{name:'Voi checkpoint',stop_type:'checkpoint',lat:-3.396,lng:38.556}] };
  test('locks the tenant-scoped journey row before mutation decisions', async () => {
    const calls=[];
    const db=async(sql,params)=>{
      calls.push({sql,params});
      return {rows:[{id:'journey-1',status:'in_progress',flight_number:'KQ 100',flight_status:'scheduled'}]};
    };
    const locked=await lockJourneyForMobility(db,'org-1','journey-1');
    expect(locked).toMatchObject({id:'journey-1',status:'in_progress',flight_number:'KQ 100'});
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain('WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL FOR UPDATE');
    expect(calls[0].params).toEqual(['journey-1','org-1']);
  });

  test('uses a tenant-scoped shared journey lock to protect sensitive read payloads', async () => {
    const calls=[];
    const db=async(sql,params)=>{
      calls.push({sql,params});
      return {rows:[{id:'journey-1'}]};
    };
    const locked=await lockJourneyForMobilityRead(db,'org-1','journey-1');
    expect(locked).toEqual({id:'journey-1'});
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain('WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL FOR SHARE');
    expect(calls[0].params).toEqual(['journey-1','org-1']);
  });

  test('re-reads assignment lists after locking any newly visible journey rows', async () => {
    const calls=[];
    let listReads=0;
    const db=jest.fn(async(sql,params)=>{
      calls.push({sql,params});
      if(sql==='ASSIGNMENT_LIST'){
        listReads+=1;
        return {rows:listReads===1?[{id:'journey-1'},{id:'journey-2'}]:[{id:'journey-2'}]};
      }
      if(sql.includes('id=ANY($2::uuid[])'))return {rows:[{id:'journey-2'}]};
      throw new Error('Unexpected SQL in assignment-list lock test');
    });
    const result=await readLockedAssignmentRows(
      db,'org-1',{rows:[{id:'journey-1'}]},'ASSIGNMENT_LIST',[],
    );
    expect(result).toEqual({rows:[{id:'journey-2'}]});
    expect(listReads).toBe(2);
    expect(calls[1].sql).toContain('ORDER BY id FOR SHARE');
    expect(calls[1].params).toEqual(['org-1',['journey-2']]);
  });

  test('revokes stale mission-channel subscriptions before deleting SJM channel membership', async () => {
    jest.clearAllMocks();
    unsubscribeUserFromChannel.mockResolvedValue(true);
    removeChannelHistory.mockResolvedValue(true);
    const calls=[];
    const channelId='cccccccc-0000-0000-0000-000000000001';
    const removedUser='aaaaaaaa-0000-0000-0000-000000000099';
    const db=async(sql,params)=>{
      calls.push({sql,params});
      if(sql.includes('INSERT INTO channels'))return {rows:[{id:channelId}]};
      if(sql.includes('SELECT cm.user_id FROM channel_members cm'))return {rows:[{user_id:removedUser}]};
      if(/UPDATE sjm_journeys SET comms_epoch/.test(sql))return {rows:[{comms_epoch:1}],rowCount:1};
      if(sql.includes('DELETE FROM channel_members cm')) {
        expect(removeChannelHistory).toHaveBeenCalledWith('org#org-1#comms#'+channelId);
        expect(unsubscribeUserFromChannel).toHaveBeenNthCalledWith(1,'org-1','org#org-1#comms#'+channelId);
        expect(unsubscribeUserFromChannel).toHaveBeenNthCalledWith(2,removedUser,'org#org-1#comms#'+channelId);
      }
      return {rows:[],rowCount:1};
    };
    const result=await syncJourneyCommsChannel(db,'org-1',{id:'journey-1',reference:'SJM-1',comms_epoch:0},'manager-1',true);
    expect(result).toMatchObject({channelId,commsEpoch:1,realtimeChannel:'org#org-1#comms#'+channelId+'#v1',rotated:true});
    expect(calls.findIndex(c=>c.sql.includes('SELECT cm.user_id FROM channel_members cm'))).toBeLessThan(calls.findIndex(c=>c.sql.includes('DELETE FROM channel_members cm')));
    expect(unsubscribeUserFromChannel).toHaveBeenCalledTimes(2);
  });

  test('does not rotate a roster when retired-channel history cannot be cleared', async () => {
    jest.clearAllMocks();
    removeChannelHistory.mockResolvedValue(false);
    unsubscribeUserFromChannel.mockResolvedValue(true);
    const calls=[];
    const db=async(sql,params)=>{
      calls.push({sql,params});
      if(sql.includes('INSERT INTO channels'))return {rows:[{id:'cccccccc-0000-0000-0000-000000000001'}]};
      if(sql.includes('SELECT cm.user_id FROM channel_members cm'))return {rows:[{user_id:'aaaaaaaa-0000-0000-0000-000000000099'}]};
      if(/UPDATE sjm_journeys SET comms_epoch/.test(sql))return {rows:[{comms_epoch:1}],rowCount:1};
      return {rows:[],rowCount:1};
    };
    await expect(syncJourneyCommsChannel(db,'org-1',{id:'journey-1',reference:'SJM-1'},'manager-1',true))
      .rejects.toMatchObject({status:503});
    expect(removeChannelHistory).toHaveBeenCalledWith('org#org-1#comms#cccccccc-0000-0000-0000-000000000001');
    expect(calls.some(c=>c.sql.includes('DELETE FROM channel_members cm'))).toBe(false);
    expect(unsubscribeUserFromChannel).toHaveBeenCalledTimes(2);
  });

  test('fails closed and preserves old roster memberships if live-channel revocation fails', async () => {
    jest.clearAllMocks();
    removeChannelHistory.mockResolvedValue(true);
    unsubscribeUserFromChannel.mockResolvedValue(false);
    const calls=[];
    const db=async(sql,params)=>{
      calls.push({sql,params});
      if(sql.includes('INSERT INTO channels'))return {rows:[{id:'cccccccc-0000-0000-0000-000000000001'}]};
      if(sql.includes('SELECT cm.user_id FROM channel_members cm'))return {rows:[{user_id:'aaaaaaaa-0000-0000-0000-000000000099'}]};
      if(/UPDATE sjm_journeys SET comms_epoch/.test(sql))return {rows:[{comms_epoch:1}],rowCount:1};
      return {rows:[],rowCount:1};
    };
    await expect(syncJourneyCommsChannel(db,'org-1',{id:'journey-1',reference:'SJM-1'},'manager-1',true))
      .rejects.toMatchObject({status:503});
    expect(calls.some(c=>c.sql.includes('DELETE FROM channel_members cm'))).toBe(false);
    expect(unsubscribeUserFromChannel).toHaveBeenCalledTimes(1);
    expect(removeChannelHistory).not.toHaveBeenCalled();
  });

  test('keeps daily report generation tenant-allowlisted and respects task-specific mission-local deadlines', () => {
    const org='12345678-1234-4234-8234-123456789abc';
    expect(configuredOrgIds('')).toEqual([]);
    expect(configuredOrgIds(' '+org.toUpperCase()+', '+org+' ')).toEqual([org]);
    expect(configuredOrgIds('00000000-0000-0000-0000-000000000001')).toEqual(['00000000-0000-0000-0000-000000000001']);
    expect(()=>configuredOrgIds('not-a-uuid')).toThrow(/invalid UUID/);
    expect(dailyReportSchedulerAvailable(org)).toBe(configuredOrgIds().includes(org));
    expect(reportTimezoneForJourney({timezone:'Africa/Nairobi',mission_dossier:{task_order:{}}},'Europe/Paris',true)).toBe('Africa/Nairobi');
    expect(reportTimezoneForJourney({timezone:'Africa/Nairobi',mission_dossier:null},'Europe/Paris',false)).toBe('Europe/Paris');
    expect(reportTimezoneForJourney({timezone:null,mission_dossier:{task_order:{}}},null,true)).toBe('Africa/Nairobi');
    const boundary=new Date('2026-12-14T00:30:00.000Z');
    const dossierTimezone=reportTimezoneForJourney({timezone:'Africa/Nairobi'},'America/Los_Angeles',true);
    const legacyTimezone=reportTimezoneForJourney({timezone:'Africa/Nairobi'},'America/Los_Angeles',false);
    expect(dateInTimezone(boundary,dossierTimezone)).toBe('2026-12-14');
    expect(dateInTimezone(boundary,legacyTimezone)).toBe('2026-12-13');
    expect(shouldGenerateForToday(new Date('2026-10-27T14:59:00Z'),'18:00','Africa/Nairobi')).toBe(false);
    expect(shouldGenerateForToday(new Date('2026-10-27T15:00:00Z'),'18:00','Africa/Nairobi')).toBe(true);
    expect(shouldGenerateForToday(new Date('2026-10-27T16:59:00Z'),'20:00','Africa/Nairobi')).toBe(false);
    expect(shouldGenerateForToday(new Date('2026-10-27T17:00:00Z'),'20:00','Africa/Nairobi')).toBe(true);
    expect(shouldGenerateForToday(new Date('2026-10-27T17:00:00Z'),'25:00','Africa/Nairobi')).toBe(false);
    expect(shouldGenerateForToday(new Date('2026-10-27T15:00:00Z'),'18:00','Mars/Nowhere')).toBe(false);
  });

  test('selects latest telemetry by instant rather than Date.toString() ordering', () => {
    const latest = new Date('2026-10-25T21:00:00.000Z'); // Sunday
    const older = new Date('2026-10-22T23:00:00.000Z'); // Thursday
    expect([latest, older].sort().at(-1)).toBe(older); // documents the default-sort trap
    expect(latestObservedAt([latest, older])).toBe(latest);
    expect(latestObservedAt([null, 'not-a-date', older, latest])).toBe(latest);
    expect(latestObservedAt([null, 'not-a-date'])).toBeNull();
  });
  test('keeps journey mutation and audit event on the same tenant transaction client', async () => {
    const calls=[];
    const req={user:{id:'user-1',org_id:'org-1',role:'dispatcher'},dbTx:async fn=>fn({query:async(sql,params)=>{calls.push({sql,params});return {rows:[{id:'row-1',status:'in_progress'}]};}})};
    const journey={id:'journey-1',org_id:'org-1'};
    const result=await mutateWithEvent(req,journey,'user-1','journey_approved','Journey approved',{},'operator',
      db=>db('UPDATE sjm_journeys SET status=$1 WHERE id=$2 RETURNING id',['approved','journey-1']));
    expect(result.changed).toBe(true);
    expect(calls).toHaveLength(3);
    expect(calls[0].sql).toMatch(/FOR UPDATE/);
    expect(calls[1].sql).toMatch(/UPDATE sjm_journeys/);
    expect(calls[2].sql).toMatch(/INSERT INTO sjm_journey_events/);
  });
  test('rechecks assigned field authority under the locked journey row before mutation', async () => {
    const calls=[];
    const req={user:{id:'former-field-user',org_id:'org-1',role:'operator'},dbTx:async fn=>fn({query:async(sql,params)=>{
      calls.push({sql,params});
      if(sql.includes('FOR UPDATE'))return {rows:[{id:'journey-1',status:'in_progress'}]};
      if(sql.includes('SELECT duty_role'))return {rows:[]};
      return {rows:[{id:'should-not-write'}]};
    }})};
    const mutation=jest.fn(async db=>db("UPDATE sjm_journeys SET status='paused' WHERE id=$1 RETURNING id",['journey-1']));
    const result=await mutateWithEvent(req,{id:'journey-1',org_id:'org-1'},req.user.id,'journey_pause','Journey paused',{},'operator',mutation,async(db,locked)=>{
      expect(locked.status).toBe('in_progress');
      const roles=await db('SELECT duty_role FROM sjm_journey_participants WHERE org_id=$1 AND journey_id=$2 AND user_id=$3 AND removed_at IS NULL',['org-1','journey-1',req.user.id]);
      return canAccessJourney(req.user,roles.rows.map(row=>row.duty_role))?null:{error:'journey_not_found'};
    });
    expect(result).toMatchObject({changed:false,error:'journey_not_found'});
    expect(mutation).not.toHaveBeenCalled();
    expect(calls[0].sql).toMatch(/FOR UPDATE/);
    expect(calls[1].sql).toMatch(/SELECT duty_role/);
  });

  test('does not append an audit event when the guarded mutation changes no row', async () => {
    const calls=[];
    const req={user:{id:'user-1',org_id:'org-1',role:'dispatcher'},dbTx:async fn=>fn({query:async(sql,params)=>{calls.push(sql);if(sql.includes('FOR UPDATE'))return {rows:[{id:'journey-1',status:'in_progress'}]};return {rows:[]};}})};
    const result=await mutateWithEvent(req,{id:'journey-1',org_id:'org-1'},'user-1','journey_approved','Journey approved',{},'operator',
      db=>db('UPDATE sjm_journeys SET status=$1 WHERE id=$2 RETURNING id',['approved','journey-1']));
    expect(result.changed).toBe(false);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatch(/FOR UPDATE/);
    expect(calls[1]).toMatch(/UPDATE sjm_journeys/);
  });
  test('records failed Route Safety assessment as an exception without stale route or approval evidence', async () => {
    const calls=[];
    const req={user:{id:'user-1',org_id:'org-1',role:'dispatcher'},dbTx:async fn=>fn({query:async(sql,params)=>{
      calls.push({sql,params});
      return {rows:[{id:'journey-1',status:'assessment_pending'}]};
    }})};
    const result=await recordRouteAssessmentFailure(req,{id:'journey-1',org_id:'org-1'},'user-1','provider_error');
    expect(result.changed).toBe(true);
    expect(calls).toHaveLength(3);
    expect(calls[0].sql).toMatch(/FOR UPDATE/);
    expect(calls[1].sql).toMatch(/status='exception'/);
    expect(calls[1].sql).toMatch(/status='assessment_pending'/);
    expect(calls[1].sql).toContain("planned_route='[]'::jsonb");
    expect(calls[1].sql).toMatch(/route_assessment=NULL/);
    expect(calls[1].sql).toMatch(/approved_at=NULL/);
    expect(calls[2].sql).toMatch(/INSERT INTO sjm_journey_events/);
    expect(calls[2].params[3]).toBe('route_assessment_failed');
    expect(JSON.parse(calls[2].params[5])).toMatchObject({
      failure_reason:'provider_error',
      route_status:'UNAVAILABLE',
      safety_gate:'UNAVAILABLE',
      approval_allowed:false
    });
  });

  test('does not audit a route-assessment failure if another request already changed the journey state', async () => {
    const calls=[];
    const req={user:{id:'user-1',org_id:'org-1',role:'dispatcher'},dbTx:async fn=>fn({query:async(sql,params)=>{calls.push({sql,params});if(sql.includes('FOR UPDATE'))return {rows:[{id:'journey-1',status:'cancelled'}]};return {rows:[]};}})};
    const result=await recordRouteAssessmentFailure(req,{id:'journey-1',org_id:'org-1'},'user-1','invalid_provider_response');
    expect(result.changed).toBe(false);
    expect(calls).toHaveLength(2);
    expect(calls[0].sql).toMatch(/FOR UPDATE/);
    expect(calls[1].sql).toMatch(/status='assessment_pending'/);
  });

  test('propagates audit write failures so the transaction wrapper can roll back', async () => {
    let rollbackObserved=false;
    const req={user:{id:'user-1',org_id:'org-1',role:'dispatcher'},dbTx:async fn=>{try{return await fn({query:async(sql,params)=>{
      if(sql.includes('INSERT INTO sjm_journey_events'))throw new Error('audit write failed');
      return {rows:[{id:'journey-1'}]};
    }});}catch(e){rollbackObserved=true;throw e;}}};
    await expect(mutateWithEvent(req,{id:'journey-1',org_id:'org-1'},'user-1','journey_approved','Journey approved',{},'operator',
      db=>db('UPDATE sjm_journeys SET status=$1 WHERE id=$2 RETURNING id',['approved','journey-1']))).rejects.toThrow('audit write failed');
    expect(rollbackObserved).toBe(true);
  });
  test('defines the expanded lifecycle and refuses unsafe shortcuts', () => {
    expect(lifecycleTransition('approved','ready_to_depart')?.to).toBe('ready_to_depart');
    expect(lifecycleTransition('ready_to_depart','start')?.to).toBe('in_progress');
    expect(lifecycleTransition('in_progress','pause')?.to).toBe('paused');
    expect(lifecycleTransition('in_progress','arrive')?.to).toBe('arrival_pending_verification');
    expect(lifecycleTransition('arrival_pending_verification','start')).toBeNull();
    expect(lifecycleTransition('in_progress','cancel')).toBeNull();
    expect(lifecycleTransition('in_progress','replan')).toBeNull();
    expect(lifecycleTransition('paused','replan')?.clearPlan).toBe(true);
    expect(lifecycleTransition('exception','replan')?.to).toBe('planning');
    expect(lifecycleTransition('on_hold','replan')?.to).toBe('planning');
  });
  test('resolves exact IATA/ICAO airport suggestions and keeps ambiguous matches selectable', () => {
    const jfk={iata:'JFK',icao:'KJFK',name:'John F. Kennedy International Airport',municipality:'Queens',country_code:'US',latitude:40.6413,longitude:-73.7781};
    const index={byIata:{JFK:[jfk]},byIcao:{KJFK:[jfk]}};
    expect(airportLocationCandidates('jfk',index)).toMatchObject([{
      name:'John F. Kennedy International Airport (JFK / KJFK) · Queens, US',
      lat:40.6413,lng:-73.7781,kind:'airport',source:'OurAirports',iata:'JFK',icao:'KJFK',
    }]);
    const alternate={...jfk,icao:'KZZZ',name:'Alternate JFK Identifier Airport',latitude:40.7,longitude:-73.7};
    const ambiguous={byIata:{JFK:[jfk,alternate]},byIcao:{KJFK:[jfk],KZZZ:[alternate]}};
    expect(airportLocationCandidates('JFK',ambiguous)).toHaveLength(2);
    expect(airportLocationCandidates('JFK',ambiguous).map(candidate=>candidate.icao)).toEqual(['KJFK','KZZZ']);
  });
  test('merges airport and geocoder results without duplicate pins or invalid coordinates', () => {
    const merged=mergeLocationCandidates(
      [
        {name:'JFK Airport',lat:40.6413,lng:-73.7781,kind:'airport',iata:'JFK',icao:'KJFK'},
        {name:'Alternate airport record at same reference point',lat:40.6413,lng:-73.7781,kind:'airport',iata:'JFK',icao:'KALT'},
      ],
      [
        {name:'John F Kennedy',lat:40.641301,lng:-73.778101,kind:'place'},
        {name:'Usable place',lat:40.7,lng:-73.7,kind:'place'},
        {name:'Duplicate usable place',lat:40.7,lng:-73.7,kind:'place'},
        {name:'Null Island',lat:0,lng:0,kind:'place'},
      ],
      8,
    );
    expect(merged).toHaveLength(3);
    expect(merged.slice(0,2).map(item=>item.kind)).toEqual(['airport','airport']);
    expect(merged.map(item=>item.name)).toEqual(['JFK Airport','Alternate airport record at same reference point','Usable place']);
  });
  test('accepts valid geographic coordinates and rejects out-of-range and null-island coordinates', () => {
    expect(validCoordinate(-90,180)).toBe(true); expect(validCoordinate(91,20)).toBe(false); expect(validCoordinate(-1,181)).toBe(false); expect(validCoordinate(0,0)).toBe(false); expect(validCoordinate(null,20)).toBe(false);
  });
  test('validates journey content and chronology', () => {
    expect(validateJourney(valid)).toBeNull(); expect(validateJourney({...valid,planned_arrival_at:'2026-10-27T02:00:00Z'})).toMatch(/after planned departure/); expect(validateJourney({...valid,purpose:' '})).toMatch(/purpose is required/); expect(validateJourney({...valid,timezone:'Mars/NotAZone'})).toMatch(/valid IANA timezone/);
  });
  test('accepts PostgreSQL Date values when validating an existing journey and its stops', () => {
    const departure=new Date('2026-10-28T03:00:00.000Z');
    const arrival=new Date('2026-10-28T13:00:00.000Z');
    expect(validateJourney({...valid,planned_departure_at:departure,planned_arrival_at:arrival})).toBeNull();
    expect(validateStop({name:'Existing checkpoint',stop_type:'checkpoint',lat:1,lng:2,planned_arrival_at:departure,planned_departure_at:arrival})).toBeNull();
    expect(validateJourney({...valid,planned_departure_at:new Date('invalid')})).toMatch(/times must be valid ISO dates/);
  });
  test('validates stop type, coordinate pairs, instructions and stop limit', () => {
    expect(validateStop({name:'Border',stop_type:'border',lat:1,lng:2})).toBeNull();
    expect(validateStop({name:'N'.repeat(180),stop_type:'border',lat:1,lng:2})).toBeNull();
    expect(validateStop({name:'N'.repeat(181),stop_type:'border',lat:1,lng:2})).toMatch(/no longer than 180 characters/);
    expect(validateStop({name:'Border',stop_type:'border',lat:1,lng:2,instructions:'x'.repeat(1200)})).toBeNull();
    expect(validateStop({name:'Border',stop_type:'border',lat:1,lng:2,instructions:'x'.repeat(1201)})).toMatch(/no longer than 1200 characters/);
    expect(validateStop({name:'Border',stop_type:'border',lat:1,lng:2,instructions:{unsafe:true}})).toMatch(/must be text/);
    expect(validateStop({name:'Border',lat:1})).toMatch(/supplied together/);
    expect(validateStop({name:'Unlocated checkpoint'})).toMatch(/coordinates are required/);
    expect(validateStop({name:'Border',stop_type:'fictional'})).toMatch(/not supported/);
    expect(validateJourney({...valid,stops:Array.from({length:31},(_,i)=>({name:'Stop '+i}))})).toMatch(/at most 23 stops/);
  });
  test('blocks absent, unrouted, blocked and unresolved human-review evidence', () => {
    expect(approvalGate(null,null,null).code).toBe('ROUTED_EVIDENCE_REQUIRED'); expect(approvalGate({route_status:'unrouted',safety_gate:'GO'},null,null).ok).toBe(false);
    expect(approvalGate({route_status:'blocked',safety_gate:'HUMAN_REVIEW',recommended_route:{blocked:true}},'approve_with_controls','Controls are recorded for this movement.').code).toBe('ROUTE_BLOCKED');
    expect(approvalGate({route_status:'routed',safety_gate:'HUMAN_REVIEW'},null,'Controls are recorded for this movement.').code).toBe('HUMAN_REVIEW_REQUIRED');
  });
  test('requires written controls for conditional routes; dates use the configured timezone', () => {
    const a={route_status:'routed',safety_gate:'CONDITIONAL',recommended_route:{blocked:false}};
    expect(approvalGate(a,null,'').code).toBe('RISK_ACKNOWLEDGEMENT_REQUIRED'); expect(approvalGate(a,null,'Controls: daylight only, scheduled check-ins and approved rest points.').ok).toBe(true);
    expect(approvalGate({route_status:'routed',safety_gate:'GO'},null,null).ok).toBe(true);
    expect(dateInTimezone(new Date('2026-10-27T22:30:00Z'),'Africa/Nairobi')).toBe('2026-10-28');
  });

  test('marks the full pre-trip brief as controlled and exports the structured risk register',()=>{
    const dossier={
      task_order:{task_number:'SJM-TEST'},
      threat_assessment:{reference:'TA-01',level:'MODERATE',assessed_at:'2026-12-13T08:00:00Z',risk_register:[{
        reference:'RISK-01',category:'road_security',scenario:'Roadside criminal activity may disrupt planned movement.',
        area_or_route:'Approved corridor',exposed_parties:'Principal and driver',likelihood:'POSSIBLE',impact:'MAJOR',
        inherent_level:'SUBSTANTIAL',existing_controls:'Vetted driver and current route review.',
        further_treatment:'Reconfirm road conditions before the movement.',control_owner:'Duty manager',
        residual_level:'MODERATE',treatment_status:'IN_PROGRESS',evidence_reference:'Country risk update',
        review_trigger:'Review before departure.',
      }]},
      medical_evacuation_plan:{
        primary_provider:{name:'Primary Provider',location:'Verified primary facility',phone:'+254700000010',email:'primary@example.test',verification_source:'Direct provider confirmation',verified_at:'2026-12-13T07:30:00Z',coverage_notes:'Emergency response availability confirmed.'},
        alternative_provider:{name:'Alternative Provider',location:'Verified alternative facility',phone:'+254700000011',email:'alternate@example.test',verification_source:'Direct provider confirmation',verified_at:'2026-12-13T07:31:00Z',coverage_notes:'Alternative receiving facility confirmed.'},
        air_ambulance_provider:{name:'Air Ambulance Service',location:'Regional dispatch base',phone:'+254700000012',email:'air@example.test',verification_source:'Operations desk confirmation',verified_at:'2026-12-13T07:32:00Z',coverage_notes:'Activation process confirmed.'},
        nearest_evacuation_point:{name:'Nearest Suitable Medical Facility',kind:'MEDICAL_FACILITY',location:'Verified facility address',phone:'+254700000010',verification_source:'Direct facility verification',verified_at:'2026-12-13T07:33:00Z'},
        response_notes:'Notify the SOC Manager, confirm the nearest suitable destination and maintain regular SITREPs.',
      },
    };
    const brief=reportDossierView('pre_trip_brief',dossier,{revision:3,approved_at:'2026-12-13T08:30:00Z'});
    expect(brief.distribution_classification).toBe('INTERNAL_OPERATIONS');
    expect(brief.handling_notice).toMatch(/CONTROLLED INTERNAL DISTRIBUTION/);
    const sections=reportFocusSections({
      report_type:'pre_trip_brief',
      client_profile:{enabled_sections:['mission_dossier']},
      pre_trip_readiness:[],
      mission_dossier:brief,
      key_locations:[],
      emergency_contacts:[],
    });
    const riskSection=sections.find(section=>section.title==='Evidence-linked risk and treatment register');
    expect(riskSection.body).toContain('RISK-01');
    expect(riskSection.body).toContain('Control owner: Duty manager');
    const medicalSection=sections.find(section=>section.title==='Medical and evacuation arrangements');
    expect(medicalSection.body).toContain('Primary Provider');
    expect(medicalSection.body).toContain('Alternative Provider');
    expect(medicalSection.body).toContain('Air Ambulance Service');
    expect(medicalSection.body).toContain('Nearest Suitable Medical Facility');
    expect(medicalSection.body).toContain('Traveller diagnoses, medication and medical history are not included');
    const csv=toCsv({
      report_type:'pre_trip_brief',
      generated_at:'2026-12-13T08:30:00Z',
      client_profile:{enabled_sections:['mission_dossier']},
      mission_dossier:brief,
      key_locations:[],
      emergency_contacts:[],
    });
    expect(csv).toContain('mission_dossier_handling');
    expect(csv).toContain('risk_treatment');
    expect(csv).toContain('RISK-01');
    expect(csv).toContain('medical_evacuation_provider');
    expect(csv).toContain('Primary Provider');
    expect(csv).toContain('medical_evacuation_destination');
  });

  test('includes notification, acknowledgement and evacuation command events in internal SITREP CSV',()=>{
    const csv=toCsv({
      report_type:'sitrep',
      incidents:[{
        incident_ref:'SJM-INC-001',incident_type:'medical_assistance',severity:'HIGH',status:'MONITORING',
        title:'Medical assistance coordination',occurred_at:'2026-12-13T08:00:00Z',
        updates:[],
        command_events:[
          {event_type:'NOTIFICATION_SENT',occurred_at:'2026-12-13T08:01:00Z',recipient_role:'SOC_MANAGER',recipient_reference:'Duty manager desk',contact_method:'PHONE',note:'SOC Manager notified.'},
          {event_type:'ACKNOWLEDGEMENT_RECEIVED',occurred_at:'2026-12-13T08:02:00Z',recipient_role:'SOC_MANAGER',recipient_reference:'Duty manager desk',contact_method:'PHONE',note:'SOC Manager acknowledged.'},
          {event_type:'MEDICAL_DESTINATION_CONFIRMED',occurred_at:'2026-12-13T08:05:00Z',destination_type:'MEDICAL_FACILITY',destination_reference:'Verified primary provider',note:'Receiving facility confirmed.'},
          {event_type:'EVACUATION_ACTIVATED',occurred_at:'2026-12-13T08:07:00Z',destination_type:'AIR_AMBULANCE',destination_reference:'Regional air ambulance',note:'Air ambulance coordination activated.'},
        ],
      }],
    });
    expect(csv).toContain('incident_command_event');
    expect(csv).toContain('SOC_MANAGER');
    expect(csv).toContain('MEDICAL_DESTINATION_CONFIRMED');
    expect(csv).toContain('EVACUATION_ACTIVATED');
  });

  test('supports distinct report types and a separate portfolio summary', () => {
    expect(REPORT_TYPES).toEqual(['itinerary','pre_trip_brief','daily','sitrep','change_notice','closeout','final']);
    expect(REPORT_TITLES.sitrep).toMatch(/Situation Report/);
    expect(REPORT_TITLES.management_summary).toMatch(/Portfolio Summary/);
  });
  test('upgrades legacy client report templates while preserving explicit version-two exclusions', () => {
    const legacy = normaliseReportTemplate({
      title: 'Existing client report',
      sections: ['summary', 'itinerary', 'stops', 'summary'],
    });
    expect(legacy.version).toBe(3);
    expect(legacy.title).toBe('Existing client report');
    expect(legacy.sections).toEqual(['summary', 'itinerary', 'stops', ...TRAVEL_DOSSIER_SECTIONS]);

    const intentionallyLimited = normaliseReportTemplate({ version: 2, sections: ['summary'] });
    expect(intentionallyLimited.sections).toEqual(['summary']);

    const intentionallyEmpty = normaliseReportTemplate({ version: 2, sections: [] });
    expect(intentionallyEmpty.sections).toEqual([]);
    expect(normaliseReportTemplate({ sections: [] }).sections).toEqual([]);
  });

  test('rejects impossible calendar dates', () => {
    expect(validDateOnly('2026-10-27')).toBe(true);
    expect(validDateOnly('2026-02-31')).toBe(false);
    expect(validDateOnly('27-10-2026')).toBe(false);
  });
  test('never classifies a future-dated device fix as LIVE', () => {
    const now=Date.parse('2026-10-27T15:00:00Z');
    expect(freshnessFor('2026-10-27T14:59:59Z',now)).toBe('LIVE');
    expect(freshnessFor('2026-10-27T14:50:00Z',now)).toBe('STALE');
    expect(freshnessFor('2026-10-27T15:01:00Z',now)).toBe('UNAVAILABLE');
    expect(freshnessFor(null,now)).toBe('UNAVAILABLE');
  });
  test('returns latest directly assigned Guardian-device fixes as observed journey evidence', async () => {
    const observedAt = new Date(Date.now() - 12_000);
    const calls = [];
    const db = async (sql, params) => {
      calls.push({sql,params});
      return {rows:[{
        device_id:'device-1',device_name:'Principal protection device',officer_name:'Assigned CPO',
        lat:-1.2864,lng:36.8172,speed_kph:4,heading:84,accuracy_m:9,
        observed_at:observedAt,source:'device_locations'
      }]};
    };
    const result = await telemetryFor(db,'org-1',{id:'journey-1'});
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toMatch(/FROM sjm_journey_assets/);
    expect(calls[0].sql).toMatch(/a\.journey_id=\$2/);
    expect(calls[0].sql).not.toMatch(/convoy_cfos|convoys/);
    expect(calls[0].params).toEqual(['org-1','journey-1']);
    expect(result.status).toBe('LIVE');
    expect(result.observed_at).toEqual(observedAt);
    expect(result.devices[0]).toMatchObject({
      device_id:'device-1',lat:-1.2864,lng:36.8172,
      freshness:'LIVE',evidence_class:'OBSERVED',source:'device_locations',
      position_available:true
    });
    expect(result.devices[0].freshness_reason).toBeNull();
  });
  test('does not label a fresh timestamp as a live fix when its coordinates are unusable', async () => {
    const observedAt = new Date(Date.now() - 12_000);
    const db = async () => ({rows:[{
      device_id:'device-no-fix',device_name:'Locator without coordinates',
      lat:null,lng:36.8,speed_kph:null,heading:null,accuracy_m:null,
      observed_at:observedAt,source:'device_locations'
    }]});
    const result = await telemetryFor(db,'org-1',{id:'journey-1'});
    expect(result.status).toBe('UNAVAILABLE');
    expect(result.devices[0]).toMatchObject({
      freshness:'UNAVAILABLE',
      position_available:false,
      freshness_reason:'latest_record_has_no_usable_coordinates',
      evidence_class:'OBSERVED'
    });
    expect(result.devices[0].age_seconds).toBeGreaterThanOrEqual(0);
  });
  test('returns an unavailable evidence state when the journey has no directly assigned Guardian devices', async () => {
    const db = jest.fn(async () => ({rows:[]}));
    const result = await telemetryFor(db,'org-1',{id:'journey-1'});
    expect(db).toHaveBeenCalledTimes(1);
    expect(db.mock.calls[0][0]).toMatch(/sjm_journey_assets/);
    expect(result).toMatchObject({
      status:'UNAVAILABLE',
      reason:'No Guardian devices are assigned directly to this journey.',
      observed_at:null,
      devices:[]
    });
  });

  test('reports schedule integrity in the duty readiness checklist without exposing activity identities', () => {
    const journey={service_type:'executive_transfer'};
    const clear=travelReadinessChecklist(journey,{blockers:[],counts:{schedule_conflict_count:0}});
    expect(clear.find(item=>item.item==='Programme schedule integrity')).toMatchObject({
      status:'CLEAR',
      detail:'No exact overlapping traveller or named-operator activity intervals were found.',
    });
    const blocked=travelReadinessChecklist(journey,{
      blockers:[{code:'programme_schedule_conflict',message:'Resolve overlapping planned activities.',conflict_count:2}],
      counts:{schedule_conflict_count:2},
    });
    const row=blocked.find(item=>item.item==='Programme schedule integrity');
    expect(row.status).toBe('BLOCKED');
    expect(row.detail).toContain('2 overlapping');
    expect(JSON.stringify(row)).not.toContain('traveller-uuid');
    expect(JSON.stringify(row)).not.toContain('operator-uuid');
    const unavailable=travelReadinessChecklist(journey,{blockers:[],counts:{}});
    expect(unavailable.find(item=>item.item==='Programme schedule integrity').status).toBe('UNAVAILABLE');
  });

  test('reports unknown pre-trip evidence as pending/unavailable rather than verified', () => {
    const checklist=readinessChecklist({status:'requested',approved_at:null,departure_readiness_acknowledgement:null},[],null,{status:'UNAVAILABLE',reason:'No devices assigned.'});
    expect(checklist.find(x=>x.item==='Stored Route Safety assessment').status).toBe('UNAVAILABLE');
    expect(checklist.find(x=>x.item==='Human route review').status).toBe('UNAVAILABLE');
    expect(checklist.find(x=>x.item==='Journey approval').status).toBe('PENDING');
    expect(checklist.find(x=>x.item==='Assigned mission devices').status).toBe('NOT_ASSIGNED');
    expect(checklist.find(x=>x.item==='Live device observations').status).toBe('UNAVAILABLE');
  });

  test('accepts explicit unrouted fallback as a usable exception assessment without inventing risk or distance', () => {
    const explicitUnrouted={
      route_status:'unrouted',
      safety_gate:'HUMAN_REVIEW',
      overall_risk_score:null,
      constraint_status:{risk_score_available:false,max_risk_exceeded:true},
      recommended_route:{
        label:'Unrouted waypoint reference',
        waypoints:[{lat:-1.28,lng:36.81},{lat:-4.04,lng:39.66}],
        risk_score:null,distance_km:null,estimated_duration_minutes:null,
        notes:'Road routing unavailable. Risk score unavailable.'
      }
    };
    expect(routeAssessmentUsable(explicitUnrouted)).toBe(true);
    expect(routeAssessmentUsable({...explicitUnrouted,constraint_status:{risk_score_available:true}})).toBe(false);
    expect(routeAssessmentUsable({...explicitUnrouted,safety_gate:'GO'})).toBe(false);
    expect(routeAssessmentUsable({...explicitUnrouted,overall_risk_score:12})).toBe(false);
    expect(routeAssessmentUsable({route_status:'routed',safety_gate:'GO',overall_risk_score:12})).toBe(true);
    expect(routeAssessmentUsable({route_status:'routed',safety_gate:'GO',overall_risk_score:null})).toBe(false);
  });

  test('only declares human review unnecessary after a routed GO/CONDITIONAL gate exists', () => {
    const base={status:'requested',approved_at:null,departure_readiness_acknowledgement:null};
    const telemetry={status:'UNAVAILABLE',reason:'No location record.'};
    const status=(assessment,decision=null)=>readinessChecklist({...base,human_review_decision:decision},[],assessment,telemetry).find(x=>x.item==='Human route review').status;
    expect(status(null)).toBe('UNAVAILABLE');
    expect(status({route_status:'routed',safety_gate:'GO'})).toBe('NOT_REQUIRED_BY_CURRENT_GATE');
    expect(status({route_status:'routed',safety_gate:'CONDITIONAL'})).toBe('NOT_REQUIRED_BY_CURRENT_GATE');
    expect(status({route_status:'routed',safety_gate:'HUMAN_REVIEW'})).toBe('PENDING');
    expect(status({route_status:'routed',safety_gate:'HUMAN_REVIEW'},'approve_with_controls')).toBe('RECORDED_WITH_CONTROLS');
    expect(status({route_status:'routed',safety_gate:'HUMAN_REVIEW'},'reject')).toBe('REJECTED');
    expect(status({route_status:'blocked',safety_gate:'NO_GO'})).toBe('BLOCKED');
  });
  test('selects only recorded route, approval, lifecycle and stop events for change notices', () => {
    const selected=changeEventsFor([{event_type:'operator_note'},{event_type:'route_assessed'},{event_type:'journey_pause'},{event_type:'stop_reached'}]);
    expect(selected.map(x=>x.event_type)).toEqual(['route_assessed','journey_pause','stop_reached']);
  });
  test('CSV exports defend against spreadsheet formula injection', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('-12.5')).toBe('-12.5');
  });
  test('summarises tenant aggregates without overstating telemetry coverage', () => {
    const summary=managementSummaryCounts([{telemetry_status:'LIVE'},{telemetry_status:'STALE'},{telemetry_status:'UNAVAILABLE'}],
      {total_journeys:12,open_journeys:9,active_controlled_journeys:4,planning_queue:2,approval_queue:1,paused_exception_or_hold:3,arrival_pending_verification:1,overdue_journeys:2,route_review_required:1},
      {requested:2,in_progress:4,closed:3},905,250);
    expect(summary.total_journeys).toBe(12);
    expect(summary.open_journeys).toBe(9);
    expect(summary.status_counts.closed).toBe(3);
    expect(summary.telemetry_status_counts).toEqual({LIVE:1,DELAYED:0,STALE:1,UNAVAILABLE:1});
    expect(summary.telemetry_journey_sample_count).toBe(3);
    expect(summary.recent_events_last_24h).toBe(905);
    expect(summary.recent_events_included).toBe(250);
    expect(summary.recent_events_truncated).toBe(true);
  });


  test('management event totals remain exact when the displayed event list is capped', () => {
    const summary=managementSummaryCounts([], {total_journeys:0}, {}, 905, 250);
    expect(summary.recent_events_last_24h).toBe(905);
    expect(summary.recent_events_included).toBe(250);
    expect(summary.recent_events_truncated).toBe(true);
  });


  test('requires a strict server-side acknowledgement before invalidating prior journey release evidence', () => {
    expect(revisionAcknowledgementError({})).toMatch(/Explicitly acknowledge/);
    expect(revisionAcknowledgementError({acknowledge_route_authorization_invalidation:false})).toMatch(/Explicitly acknowledge/);
    expect(revisionAcknowledgementError({acknowledge_route_authorization_invalidation:'true'})).toMatch(/Explicitly acknowledge/);
    expect(revisionAcknowledgementError({acknowledge_route_authorization_invalidation:true})).toBeNull();
  });

  test('rejects caller-supplied SJM risk thresholds that could weaken the Route Safety gate', () => {
    expect(planRequestPolicyError({max_risk_score:100})).toMatch(/caller-supplied maximum risk threshold/);
    expect(planRequestPolicyError({max_risk_score:0})).toMatch(/authorised trusted client policy/);
    expect(planRequestPolicyError({avoid_night_travel:true})).toBeNull();
    expect(planRequestPolicyError({})).toBeNull();
  });
  test('approved daily reports retain the activity diary in PDF and CSV exports with readable line breaks', () => {
    const activityLog=[{
      event_time:'08:30',location:'Airport arrivals',details:'Principal reception completed',
      remarks:'Vehicle handover confirmed',party_size:2,party_reference:'PRINCIPAL-A',
    }];
    const report={
      report_type:'daily',timezone:'Africa/Nairobi',
      client_profile:{enabled_sections:['summary']},
      journey:{reference:'SJM-DTR-001',status:'in_progress'},
      summary:{stop_count:0,reached_stops:0,pending_stops:0,event_count:0,open_incident_count:0},
      daily_task_report:{
        report_date:'2026-10-27',day_number:1,revision:2,report_reference:'SJM-DTR-001-R2',
        status:'APPROVED',approved_at:'2026-10-27T18:00:00+03:00',
        task_update:'The movement proceeded as authorised.',
        issues:null,future_intentions:'Continue the approved movement plan.',
        threat_posture:'No change to the recorded posture.',activity_log:activityLog,
      },
    };
    const sections=reportFocusSections(report);
    const summary=sections.find(section=>section.title==='Daily movement summary');
    const diary=sections.find(section=>section.title==='Daily Activity Diary — INTERNAL OPERATIONS');
    expect(summary.body).toContain('\n');
    expect(summary.body).not.toContain('\\n');
    expect(diary.body).toContain('08:30 · Airport arrivals');
    expect(diary.body).toContain('Principal reception completed');
    expect(diary.body).toContain('Party size: 2');
    expect(diary.body).toContain('Party reference: PRINCIPAL-A');
    const csv=toCsv(report);
    expect(csv).toContain('daily_task_activity');
    expect(csv).toContain('Airport arrivals');
    expect(csv).toContain('Principal reception completed');
    expect(csv).toContain('INTERNAL_OPERATIONS');
  });

  test('report snapshots preserve approved DTR activity diary and apply the correct timezone source', async () => {
    const activityLog=[{
      event_time:'09:15',location:'Client-approved checkpoint',details:'Movement update recorded',
      remarks:null,party_size:1,party_reference:'PRINCIPAL-B',
    }];
    const makeDb=(withDossier)=>async(sql)=>{
      if(sql.includes('SELECT report_timezone,report_template'))return {rows:[{report_timezone:'Europe/Paris',report_template:null}]};
      if(sql.includes('FROM sjm_daily_report_revisions'))return {rows:[{
        report_date:'2026-10-27',revision:1,day_number:1,report_reference:'SJM-DTR-001-R1',
        activity_log:activityLog,task_update:'Actual movement details recorded.',
        issues:null,future_intentions:'Continue as approved.',threat_posture:null,status:'APPROVED',
        approved_by:'manager-1',approved_at:'2026-10-27T18:00:00Z',
      }]};
      if(sql.includes('FROM sjm_mission_dossier_revisions')&&withDossier)return {rows:[{
        revision:1,approved_at:'2026-10-26T10:00:00Z',dossier:{task_order:{task_name:'Mission'}}
      }]};
      return {rows:[]};
    };
    const journey={
      id:'journey-1',org_id:'org-1',client_id:'client-1',reference:'SJM-001',title:'Protected movement',
      status:'in_progress',timezone:'Africa/Nairobi',mission_dossier_required:false,
      planned_departure_at:'2026-10-27T06:00:00Z',planned_arrival_at:'2026-10-27T16:00:00Z',
    };
    const legacy=await reportSnapshot(makeDb(false),'org-1',journey,'daily','2026-10-27');
    expect(legacy.timezone).toBe('Europe/Paris');
    expect(legacy.daily_task_report.activity_log).toEqual(activityLog);
    const dossierBacked=await reportSnapshot(makeDb(true),'org-1',journey,'daily','2026-10-27');
    expect(dossierBacked.timezone).toBe('Africa/Nairobi');
  });

  test('PDF focus sections obey client section policy while retaining intrinsic report evidence', () => {
    const report={client_profile:{enabled_sections:['summary']},summary:{safety_gate:'GO'},route_assessment:{route_status:'routed'},itinerary:[{name:'Restricted route point'}],stops:[{name:'Restricted stop'}]};
    const itineraryFocus=JSON.stringify(reportFocusSections({...report,report_type:'itinerary'}));
    expect(itineraryFocus).not.toContain('Route status');
    expect(itineraryFocus).not.toContain('Stored route points');
    expect(itineraryFocus).not.toContain('Restricted route point');
    expect(itineraryFocus).not.toContain('Ordered stops');
    const daily={...report,report_type:'daily',generated_at:'2026-10-27T15:00:00Z',summary:{safety_gate:'GO',telemetry_status:'LIVE',stop_count:1,reached_stops:0,pending_stops:1,event_count:1}};
    const dailyFocus=JSON.stringify(reportFocusSections(daily));
    expect(dailyFocus).toContain('Lifecycle status');
    expect(dailyFocus).not.toContain('Route Safety gate');
    expect(dailyFocus).not.toContain('LIVE');
    expect(dailyFocus).not.toContain('Outstanding planned stops');
    const sitrepFocus=JSON.stringify(reportFocusSections({...daily,report_type:'sitrep'}));
    expect(sitrepFocus).toContain('Current lifecycle state');
    expect(sitrepFocus).not.toContain('Route status / safety gate');
    expect(sitrepFocus).not.toContain('Telemetry state');
    expect(sitrepFocus).not.toContain('Most recent recorded event');
    const fullProfile={...daily,client_profile:{enabled_sections:['summary','itinerary','stops','route_assessment','operational_events','telemetry_snapshot']},events:[{event_type:'incident',summary:'Latest evidence',created_at:'2026-10-27T14:00:00Z',source:'operator'}],route_assessment:{route_status:'routed'},telemetry_snapshot:{status:'LIVE',observed_at:'2026-10-27T14:59:00Z'}};
    expect(JSON.stringify(reportFocusSections(fullProfile))).toContain('Route Safety gate');
    expect(JSON.stringify(reportFocusSections({...fullProfile,report_type:'sitrep'}))).toContain('Latest evidence');
    const readiness=reportFocusSections({report_type:'pre_trip_brief',client_profile:{enabled_sections:[]},pre_trip_readiness:[{item:'Route assessment',status:'PENDING',detail:'No assessment recorded'}]});
    expect(readiness[0].body).toContain('Route assessment');
    expect(enabledReportSections({enabled_sections:['summary','unknown','summary']})).toEqual(['summary']);
    expect(enabledReportSections({enabled_sections:[]})).toEqual([]);
  });

  test('pre-trip PDF readiness includes programme schedule integrity in its stored checklist and readable section', () => {
    const report={
      report_type:'pre_trip_brief',
      client_profile:{enabled_sections:['travel_readiness']},
      pre_trip_readiness:[{
        item:'Programme schedule integrity',status:'BLOCKED',
        detail:'2 overlapping traveller or named-operator activity pair(s) must be resolved before approval or departure.',
      }],
      travel_readiness:{
        ready:false,
        blockers:[{code:'programme_schedule_conflict',message:'Resolve overlapping planned activities.',conflict_count:2}],
        warnings:[],
        counts:{traveller_count:1,flight_segment_count:0,programme_day_count:1,timed_activity_count:2,schedule_conflict_count:2},
      },
    };
    const sections=reportFocusSections(report);
    expect(sections[0].body).toContain('Programme schedule integrity: BLOCKED');
    const travelSection=sections.find(section=>section.title==='Traveller dossier and release readiness');
    expect(travelSection.body).toContain('Schedule conflicts: 2');
    expect(travelSection.body).toContain('Resolve overlapping planned activities.');
    expect(JSON.stringify(sections)).not.toContain('traveller-uuid');
    expect(JSON.stringify(sections)).not.toContain('operator-uuid');
  });

  test('itinerary reports include the full travel programme while excluding private dossier fields', () => {
    const report = {
      report_type: 'itinerary',
      report_title: 'Journey Itinerary',
      report_date: '2026-10-31',
      timezone: 'Africa/Nairobi',
      client_profile: {
        enabled_sections: ['summary','traveller_dossier','flight_segments','daily_programme','travel_readiness','document_status'],
      },
      journey: { id: 'journey-qa', reference: 'SJM-QA-FOUR-DAY', title: 'Synthetic four-day itinerary', status: 'requested' },
      travellers: [{
        traveller_reference: 'TRV-QA-001',
        traveller_type: 'principal',
        display_name: 'Synthetic QA Principal',
        date_of_birth: 'PRIVATE_DOB_MUST_NOT_EXPORT',
        email: 'PRIVATE_EMAIL_MUST_NOT_EXPORT@example.invalid',
        internal_notes: 'PRIVATE_TRAVELLER_NOTES_MUST_NOT_EXPORT',
      }],
      flight_segments: [{
        sequence: 1,
        carrier: 'QA Airways',
        flight_number: 'QA 100',
        traveller_reference: 'TRV-QA-001',
        traveller_display_name: 'Synthetic QA Principal',
        departure_airport: 'CDG',
        arrival_airport: 'NBO',
        departure_at: '2026-10-31T07:00:00.000Z',
        departure_timezone: 'Europe/Paris',
        arrival_at: '2026-10-31T08:30:00.000Z',
        arrival_timezone: 'Africa/Nairobi',
        status: 'scheduled',
        status_source: 'operator_entered',
        booking_reference: 'PRIVATE_BOOKING_REFERENCE_MUST_NOT_EXPORT',
        status_note: 'PRIVATE_FLIGHT_NOTE_MUST_NOT_EXPORT',
      }],
      daily_programme: [
        { journey_date: '2026-10-31', timezone: 'Africa/Nairobi', day_title: 'Day 1 · Arrival', items: [{
          sequence: 1, title: 'Airport reception', item_type: 'meet_and_greet',
          planned_start_at: '2026-10-31T09:00:00.000Z', planned_end_at: '2026-10-31T09:30:00.000Z',
          execution_status: 'planned', traveller_reference: 'TRV-QA-001', traveller_display_name: 'Synthetic QA Principal', responsible_role: 'meet_greet',
          location_label: 'NBO arrivals', description: 'PRIVATE_ACTIVITY_INSTRUCTIONS_MUST_NOT_EXPORT',
          execution_note: 'PRIVATE_EXECUTION_NOTE_MUST_NOT_EXPORT', location_lat: -1.3192, location_lng: 36.9278,
        }] },
        { journey_date: '2026-11-01', timezone: 'Africa/Nairobi', day_title: 'Day 2 · Engagements', items: [{
          sequence: 1, title: 'Planned engagement window', item_type: 'event',
          planned_start_at: '2026-11-01T10:00:00.000Z', planned_end_at: '2026-11-01T12:00:00.000Z',
          execution_status: 'planned', responsible_role: 'cpo', location_label: 'Venue not yet confirmed',
        }] },
        { journey_date: '2026-11-02', timezone: 'Africa/Nairobi', day_title: 'Day 3 · Programme', items: [{
          sequence: 1, title: 'Programme activity', item_type: 'event',
          planned_start_at: '2026-11-02T10:00:00.000Z', planned_end_at: '2026-11-02T12:00:00.000Z',
          execution_status: 'planned',
        }] },
        { journey_date: '2026-11-03', timezone: 'Africa/Nairobi', day_title: 'Day 4 · Departure preparation', items: [] },
      ],
      travel_readiness: {
        ready: false,
        blockers: [{ code: 'programme_schedule_conflict', message: 'Resolve overlapping planned activities.', conflict_count: 0 }],
        warnings: [],
        counts: { traveller_count: 1, flight_segment_count: 1, programme_day_count: 4, timed_activity_count: 4, schedule_conflict_count: 0 },
      },
      travel_document_status: {
        uploaded_count: 0, verified_count: 0, pending_review_count: 0, rejected_count: 0, expired_count: 0,
      },
    };

    const sections = reportFocusSections(report);
    const rendered = JSON.stringify(sections);
    expect(rendered).toContain('TRV-QA-001');
    expect(rendered).toContain('Synthetic QA Principal');
    expect(rendered).toContain('QA Airways');
    expect(rendered).toContain('QA 100');
    for (const day of ['Day 1 · Arrival', 'Day 2 · Engagements', 'Day 3 · Programme', 'Day 4 · Departure preparation']) {
      expect(rendered).toContain(day);
    }
    expect(rendered).toContain('Airport reception');
    expect(rendered).toContain('Departure preparation');
    for (const privateMarker of [
      'PRIVATE_DOB_MUST_NOT_EXPORT',
      'PRIVATE_EMAIL_MUST_NOT_EXPORT',
      'PRIVATE_TRAVELLER_NOTES_MUST_NOT_EXPORT',
      'PRIVATE_BOOKING_REFERENCE_MUST_NOT_EXPORT',
      'PRIVATE_FLIGHT_NOTE_MUST_NOT_EXPORT',
      'PRIVATE_ACTIVITY_INSTRUCTIONS_MUST_NOT_EXPORT',
      'PRIVATE_EXECUTION_NOTE_MUST_NOT_EXPORT',
    ]) expect(rendered).not.toContain(privateMarker);

    const dailyReport = JSON.stringify(reportFocusSections({ ...report, report_type: 'daily' }));
    expect(dailyReport).toContain('Airport reception');
    expect(dailyReport).toContain('Day 1 · Arrival');
    expect(dailyReport).not.toContain('Day 2 · Engagements');
    expect(dailyReport).not.toContain('Day 3 · Programme');
    expect(dailyReport).not.toContain('Day 4 · Departure preparation');

    const noDossierNames = JSON.stringify(reportFocusSections({
      ...report,
      client_profile: { enabled_sections: ['flight_segments','daily_programme'] },
    }));
    expect(noDossierNames).not.toContain('Synthetic QA Principal');

    const csv = toCsv(report);
    expect(csv).toContain('Synthetic QA Principal');
    expect(csv).toContain('QA Airways');
    expect(csv).toContain('Day 4 · Departure preparation');
    expect(csv).toContain('NO_ACTIVITIES');
    const dailyCsv = toCsv({ ...report, report_type: 'daily' });
    expect(dailyCsv).toContain('Day 1 · Arrival');
    expect(dailyCsv).not.toContain('Day 2 · Engagements');
    expect(dailyCsv).not.toContain('Day 3 · Programme');
    expect(dailyCsv).not.toContain('Day 4 · Departure preparation');
    for (const privateMarker of [
      'PRIVATE_DOB_MUST_NOT_EXPORT',
      'PRIVATE_EMAIL_MUST_NOT_EXPORT',
      'PRIVATE_TRAVELLER_NOTES_MUST_NOT_EXPORT',
      'PRIVATE_BOOKING_REFERENCE_MUST_NOT_EXPORT',
      'PRIVATE_FLIGHT_NOTE_MUST_NOT_EXPORT',
      'PRIVATE_ACTIVITY_INSTRUCTIONS_MUST_NOT_EXPORT',
      'PRIVATE_EXECUTION_NOTE_MUST_NOT_EXPORT',
    ]) expect(csv).not.toContain(privateMarker);
  });

  test('stores only the minimum mission dossier fields in routine report JSON', () => {
    const dossier={
      task_order:{task_number:'PRIVATE-TASK-REF',scope:'PRIVATE-SCOPE'},
      mission_profile:{client_point_of_contact:'PRIVATE-CONTACT',client_point_of_contact_phone:'+254700000111'},
      threat_assessment:{reference:'THREAT-QA',level:'MODERATE',assessed_at:'2026-12-13T07:00:00Z',review_due_at:'2026-12-14T07:00:00Z',summary:'General risk posture',sources:[{label:'PRIVATE-SOURCE',url:'https://private.example.invalid'}]},
      key_locations:[{name:'PRIVATE-SITE',address:'PRIVATE-ADDRESS',latitude:-1.2,longitude:36.8}],
      emergency_contacts:[{name:'PRIVATE-EMERGENCY',phone:'+254700000222',email:'private@example.invalid'}],
      communications_plan:{itinerary_update_time:'18:00',daily_report_time:'20:00'},
      future_intentions:'Continue the planned programme tomorrow.',
    };
    const metadata={revision:4,approved_at:'2026-12-13T08:00:00Z'};
    const daily=reportDossierView('daily',dossier,metadata);
    const dailyJson=JSON.stringify(daily);
    for(const marker of ['PRIVATE-TASK-REF','PRIVATE-SCOPE','PRIVATE-CONTACT','+254700000111','PRIVATE-SOURCE','PRIVATE-SITE','PRIVATE-ADDRESS','PRIVATE-EMERGENCY','+254700000222','private@example.invalid']) {
      expect(dailyJson).not.toContain(marker);
    }
    expect(daily.threat_assessment.level).toBe('MODERATE');
    expect(daily.future_intentions).toContain('tomorrow');
    expect(daily.communications_plan.daily_report_time).toBe('20:00');

    const sitrep=JSON.stringify(reportDossierView('sitrep',dossier,metadata));
    expect(sitrep).not.toContain('PRIVATE-SITE');
    expect(sitrep).toContain('MODERATE');
    expect(reportDossierView('pre_trip_brief',dossier,metadata).key_locations).toHaveLength(1);
    expect(reportDossierView('final',dossier,metadata)).toBeNull();
  });

  test('keeps detailed mission contacts and key-site information inside the controlled pre-trip dossier', () => {
    const report={
      report_type:'daily',
      report_title:'Daily Travel Report',
      report_date:'2026-12-13',
      generated_at:'2026-12-13T17:00:00.000Z',
      client_profile:{enabled_sections:['summary','mission_dossier']},
      journey:{id:'journey-sjm-privacy',reference:'SJM-PRIVACY-QA',title:'Synthetic mission',status:'in_progress'},
      mission_dossier:{
        future_intentions:'Review the movement programme at the next operational brief.',
        threat_assessment:{
          reference:'THREAT-QA-01',level:'MODERATE',
          assessed_at:'2026-12-13T07:00:00.000Z',
          review_due_at:'2026-12-14T07:00:00.000Z',
          summary:'Synthetic risk narrative for report privacy testing.',
        },
        task_order:{task_number:'SJM-QA-01',task_name:'Synthetic client task',service:'Secure travel management',scope:'Private task order scope.'},
        communications_plan:{itinerary_update_time:'18:00',daily_report_time:'20:00'},
      },
      key_locations:[{
        kind:'hospital',name:'PRIVATE_KEY_SITE_NAME_QA',address:'PRIVATE_KEY_SITE_ADDRESS_QA',
        phone:'+254700000111',latitude:-1.2,longitude:36.8,
        verification_source:'Verified test record',verified_at:'2026-12-13T07:00:00.000Z',
      }],
      emergency_contacts:[{
        role:'Duty operations lead',name:'PRIVATE_EMERGENCY_CONTACT_QA',
        phone:'+254700000222',email:'private@example.invalid',
        coverage_hours:'24/7',verified_at:'2026-12-13T07:00:00.000Z',
      }],
      incidents:[{
        incident_ref:'SJM-INC-QA',incident_type:'communications_failure',
        severity:'LOW',status:'MONITORING',title:'Synthetic incident',
        occurred_at:'2026-12-13T15:00:00.000Z',location_label:'Not recorded',
        updates:[{update_type:'SITREP',narrative:'Communications restored; monitoring continues.',created_at:'2026-12-13T16:00:00.000Z',status_after_update:'MONITORING'}],
      }],
      summary:{safety_gate:'GO',event_count:1,open_incident_count:1},
    };
    const dailyFocus=JSON.stringify(reportFocusSections(report));
    expect(dailyFocus).toContain('MODERATE');
    expect(dailyFocus).toContain('Review the movement programme');
    expect(dailyFocus).toContain('Communications restored');
    for(const marker of ['PRIVATE_KEY_SITE_NAME_QA','PRIVATE_KEY_SITE_ADDRESS_QA','PRIVATE_EMERGENCY_CONTACT_QA','+254700000222','private@example.invalid']) {
      expect(dailyFocus).not.toContain(marker);
    }

    const preTrip={...report,report_type:'pre_trip_brief'};
    const preTripFocus=JSON.stringify(reportFocusSections(preTrip));
    expect(preTripFocus).toContain('PRIVATE_KEY_SITE_NAME_QA');
    expect(preTripFocus).toContain('PRIVATE_KEY_SITE_ADDRESS_QA');
    expect(preTripFocus).toContain('PRIVATE_EMERGENCY_CONTACT_QA');
    expect(preTripFocus).toContain('+254700000222');

    const dailyCsv=toCsv(report);
    for(const marker of ['PRIVATE_KEY_SITE_NAME_QA','PRIVATE_KEY_SITE_ADDRESS_QA','PRIVATE_EMERGENCY_CONTACT_QA','+254700000222','private@example.invalid']) {
      expect(dailyCsv).not.toContain(marker);
    }
    const preTripCsv=toCsv(preTrip);
    expect(preTripCsv).toContain('PRIVATE_KEY_SITE_NAME_QA');
    expect(preTripCsv).toContain('PRIVATE_EMERGENCY_CONTACT_QA');
  });

  test('report CSV respects client section policy for optional stop, event and telemetry evidence', () => {
    const csv=toCsv({
      report_type:'daily',report_title:'Daily Travel Report',report_date:'2026-10-27',generated_at:'2026-10-27T15:00:00Z',
      client_profile:{enabled_sections:['summary']},
      journey:{id:'j1',reference:'SJM-1',title:'Restricted movement',purpose:'client private purpose',status:'in_progress',origin_label:'Private origin',destination_label:'Private destination'},
      itinerary:[{name:'Hidden route point',lat:-1.2,lng:36.8}],
      stops:[{id:'s1',name:'Private checkpoint',stop_status:'planned',instructions:'Secret checkpoint notes'}],
      events:[{id:'e1',event_type:'incident',summary:'Sensitive event summary',source:'operator',detail:{note:'Private notes'}}],
      route_assessment:{route_status:'routed',safety_gate:'GO',ai_summary:'Private safety narrative'},
      telemetry_snapshot:{status:'LIVE',devices:[{device_name:'Private device',freshness:'LIVE',lat:-1.2,lng:36.8}]},
      summary:{stop_count:1,event_count:1,safety_gate:'GO',telemetry_status:'LIVE'}
    });
    expect(csv).toContain('client private purpose');
    expect(csv).not.toContain('Private checkpoint');
    expect(csv).not.toContain('Sensitive event summary');
    expect(csv).not.toContain('Private safety narrative');
    expect(csv).not.toContain('Private device');
    expect(csv).not.toContain('Hidden route point');
  });
  test('client reports exclude internal field-event records', async () => {
    const calls=[];const db=async(sql,params)=>{calls.push({sql,params});return {rows:[]};};
    expect((await eventsForReport(db,'org-1','journey-1',500)).rows).toHaveLength(0);
    expect(calls[0].sql).toContain("detail->>'classification'='CLIENT_SAFE'");
  });
  test('report event query returns exact totals and flags truncated history separately from included rows', async () => {
    const sqlCalls=[];
    const db=async(sql,params)=>{sqlCalls.push({sql,params});return {rows:[{id:'e1',event_type:'journey_pause',summary:'paused',total_count:501,total_change_count:400}]};};
    const result=await eventsForReport(db,'org-1','journey-1',500);
    expect(result.total).toBe(501);
    expect(result.totalChanges).toBe(400);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].total_count).toBeUndefined();
    expect(sqlCalls[0].sql).toMatch(/COUNT\(\*\) OVER\(\)/);
  });

  test('escapes CSV values', () => {
    const csv=toCsv({journey:{reference:'SJM-1',title:'A, B',status:'planned'},stops:[],events:[],telemetry_snapshot:{devices:[]}});
    expect(csv).toContain('"A, B"'); expect(csv).toContain('record_type,timestamp,label,status,details');
    expect(csvCell('=1+1')).toBe("'=1+1");
  });
});

describe('SJM roster-change invalidation contract', () => {
  test('publishes the tenant-scoped journey identity alongside the private channel ID', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/routes/secureJourneyManagement.js'), 'utf8');
    expect(source).toContain("type:'comms.sjm.roster_changed',channel_id:assignedResult.channelId,journey_id:j.id");
    expect(source).toContain("type:'comms.sjm.roster_changed',channel_id:outcome.channelId,journey_id:j.id");
  });
});


describe('SJM BAO lifecycle and visibility boundaries',()=>{
  test('BAO can read assigned mission context but cannot exercise management or movement authority',()=>{
    const mission={
      principal_reference:'GROUP-A',
      airport_code:'NBO',terminal:'1A',airline:'KQ',flight_number:'KQ100',
      flight_status:'delayed',flight_status_note:'Operator-observed status note',
      meet_greet_instructions:'Coordinate arrival with the designated handler',
    };
    const view=journeyForDutyViewer(mission,[],{role:'operator'},['business_assurance_officer']);
    expect(view.principal_reference).toBe('GROUP-A');
    expect(view.flight_number).toBe('KQ100');
    expect(view.meet_greet_instructions).toContain('designated handler');
    expect(lifecycleAuthorityError({role:'operator'},['business_assurance_officer'],'start')?.error).toBe('driver_authority_required');
    expect(lifecycleAuthorityError({role:'operator'},['business_assurance_officer'],'pause')?.error).toBe('field_duty_required');
    expect(lifecycleAuthorityError({role:'operator'},['business_assurance_officer'],'hold')?.error).toBe('dispatcher_authority_required');
  });
});
