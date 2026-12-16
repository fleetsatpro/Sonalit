'use strict';
const crypto = require('crypto');
const router = require('express').Router();
const PDFDocument = require('pdfkit');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { analyseRoute } = require('../utils/routeAnalyser');
const { removeChannelHistory, unsubscribeUserFromChannel, publish } = require('../realtime/centrifugo');
const { sjmChannelName } = require('../realtime/sjmChannel');
const { DUTY_EVENT_SUMMARIES, dutyEventAllowed, validateFieldEventInput } = require('../services/sjmFieldEvents');
const { loadTravelReadiness } = require('../services/sjmTravelReadiness');
const { geocode } = require('../services/geo/geocode');
const geoEnv = require('../services/geo/providerEnv');
const { loadAirportReferenceIndex, resolveAirportCode } = require('../services/sjmAviationIntelligence');

const STATUSES = ['requested','planning','assessment_pending','ready_for_review','approved','ready_to_depart','in_progress','paused','exception','arrival_pending_verification','closed','cancelled','aborted','on_hold'];
const JOURNEY_REGISTER_FILTER_SQL = Object.freeze({
  all: 'TRUE',
  active: "j.status IN ('in_progress','paused','exception','arrival_pending_verification')",
  attention: "(j.status IN ('paused','exception','on_hold','arrival_pending_verification') OR COALESCE(j.route_assessment->>'safety_gate','') IN ('HUMAN_REVIEW','NO_GO'))",
  review: "j.status='ready_for_review'",
  planning: "j.status IN ('requested','planning','assessment_pending')",
  overdue: "((j.status IN ('approved','ready_to_depart') AND j.planned_departure_at IS NOT NULL AND j.planned_departure_at < NOW()) OR (j.status IN ('in_progress','paused','exception') AND j.planned_arrival_at IS NOT NULL AND j.planned_arrival_at < NOW()))",
  departure_due_30m: "(j.status IN ('approved','ready_to_depart') AND j.planned_departure_at >= NOW() AND j.planned_departure_at <= NOW() + INTERVAL '30 minutes')",
  arrival_verification: "j.status='arrival_pending_verification'",
  closed: "j.status IN ('closed','cancelled','aborted')",
});
const JOURNEY_REGISTER_ORDER_SQL = Object.freeze({
  priority: "CASE WHEN j.status NOT IN ('closed','cancelled','aborted') AND COALESCE(j.route_assessment->>'safety_gate','')='NO_GO' THEN 0 WHEN j.status='exception' THEN 1 WHEN j.status='paused' THEN 2 WHEN j.status='arrival_pending_verification' THEN 3 WHEN j.status NOT IN ('closed','cancelled','aborted') AND COALESCE(j.route_assessment->>'safety_gate','')='HUMAN_REVIEW' THEN 4 WHEN j.status IN ('approved','ready_to_depart') AND j.planned_departure_at < NOW() THEN 5 WHEN j.status='in_progress' AND j.planned_arrival_at < NOW() THEN 6 WHEN j.status IN ('approved','ready_to_depart') AND j.planned_departure_at >= NOW() AND j.planned_departure_at <= NOW() + INTERVAL '30 minutes' THEN 7 WHEN j.status='on_hold' THEN 8 WHEN j.status='in_progress' THEN 9 WHEN j.status='ready_for_review' THEN 10 WHEN j.status='ready_to_depart' THEN 11 WHEN j.status='approved' THEN 12 WHEN j.status='assessment_pending' THEN 13 WHEN j.status='planning' THEN 14 WHEN j.status='requested' THEN 15 WHEN j.status='closed' THEN 20 WHEN j.status='cancelled' THEN 21 WHEN j.status='aborted' THEN 22 ELSE 16 END ASC, j.planned_departure_at ASC NULLS LAST, j.updated_at DESC, j.id ASC",
  departure_asc: "j.planned_departure_at ASC NULLS LAST, j.updated_at DESC, j.id ASC",
  departure_desc: "j.planned_departure_at DESC NULLS LAST, j.updated_at DESC, j.id ASC",
  updated_desc: "j.updated_at DESC NULLS LAST, j.planned_departure_at ASC NULLS LAST, j.id ASC",
});
const TERMINAL_STATUSES = ['closed','cancelled','aborted'];
const STOP_TYPES = ['checkpoint','rest','refuelling','border','meeting','overnight','destination','other'];
const SERVICE_TYPES=['airport_arrival','airport_departure','meet_and_greet','close_protection','security_escort','executive_transfer','other'];
const FLIGHT_STATUSES=['unknown','scheduled','delayed','landed','departed','cancelled','diverted'];
const DUTY_ROLES=['driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher'];
const MOBILITY_MANAGER_ROLES=new Set(['admin','dispatcher']);
const REPORT_TYPES = ['itinerary','pre_trip_brief','daily','sitrep','change_notice','closeout','final'];
const REPORT_TITLES = {itinerary:'Journey Itinerary',pre_trip_brief:'Pre-Trip Operational Brief',daily:'Daily Travel Report',sitrep:'Situation Report (SITREP)',change_notice:'Journey Change Notice',closeout:'Journey Closeout Report',final:'Final Journey Report',management_summary:'Secure Journey Management — Portfolio Summary'};
const SECTIONS = ['summary','itinerary','stops','route_assessment','operational_events','telemetry_snapshot','traveller_dossier','flight_segments','daily_programme','travel_readiness','document_status','mission_dossier'];
const TRAVEL_DOSSIER_SECTIONS = ['traveller_dossier','flight_segments','daily_programme','travel_readiness','document_status','mission_dossier'];
const REPORT_TEMPLATE_VERSION = 3;
const EVENT_TYPES = ['operator_note','security_update','client_update','delay','incident','other'];
const LIFECYCLE_TRANSITIONS = {
  ready_to_depart: { from:['approved'], to:'ready_to_depart', timestamp:'ready_to_depart_at' },
  start: { from:['ready_to_depart'], to:'in_progress', timestamp:'started_at' },
  pause: { from:['in_progress'], to:'paused', timestamp:'paused_at', reasonRequired:true },
  resume: { from:['paused'], to:'in_progress' },
  raise_exception: { from:['in_progress','paused'], to:'exception', timestamp:'exception_at', reasonRequired:true },
  arrive: { from:['in_progress'], to:'arrival_pending_verification', timestamp:'arrival_pending_verification_at' },
  hold: { from:['requested','planning','assessment_pending','ready_for_review','approved','ready_to_depart','in_progress','paused','exception'], to:'on_hold', timestamp:'on_hold_at', reasonRequired:true },
  cancel: { from:['requested','planning','assessment_pending','ready_for_review','approved','ready_to_depart','on_hold'], to:'cancelled', timestamp:'cancelled_at', reasonRequired:true },
  abort: { from:['in_progress','paused','exception','arrival_pending_verification'], to:'aborted', timestamp:'aborted_at', reasonRequired:true },
  replan: { from:['requested','planning','assessment_pending','ready_for_review','approved','ready_to_depart','paused','exception','on_hold'], to:'planning', timestamp:'planning_started_at', reasonRequired:true, clearPlan:true },
};
const DEFAULT_TEMPLATE = { title: 'Secure Journey Management Report', version: REPORT_TEMPLATE_VERSION, sections: SECTIONS };
const SJM_SCHEDULER_ORG_IDS = String(process.env.SJM_REPORT_SCHEDULER_ORG_IDS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean);
const SJM_ORG_UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function dailyReportSchedulerAvailable(orgId){return SJM_SCHEDULER_ORG_IDS.length>0&&SJM_SCHEDULER_ORG_IDS.every(v=>SJM_ORG_UUID.test(v))&&SJM_ORG_UUID.test(String(orgId||'').toLowerCase())&&SJM_SCHEDULER_ORG_IDS.includes(String(orgId).toLowerCase());}

function planRequestPolicyError(body) {
  if(body&&Object.prototype.hasOwnProperty.call(body,'max_risk_score')) {
    return 'SJM does not accept a caller-supplied maximum risk threshold. Configure an authorised trusted client policy before applying threshold overrides.';
  }
  return null;
}
function revisionAcknowledgementError(body) {
  if(body?.acknowledge_route_authorization_invalidation!==true) {
    return 'Explicitly acknowledge that revising the journey invalidates the previous route assessment and release authorisations.';
  }
  return null;
}
function lifecycleTransition(status, action) { const t=LIFECYCLE_TRANSITIONS[action]; return t && t.from.includes(status) ? t : null; }
function txt(v, max=500) { return typeof v === 'string' ? v.trim().slice(0,max) : ''; }
function journeyRegisterFilterSql(value) {
  const filter=txt(value,40)||'all';
  if(Object.prototype.hasOwnProperty.call(JOURNEY_REGISTER_FILTER_SQL,filter))return JOURNEY_REGISTER_FILTER_SQL[filter];
  if(STATUSES.includes(filter))return 'j.status=$4';
  return null;
}
function journeyRegisterOrderSql(value) {
  const sort=txt(value,40)||'priority';
  return Object.prototype.hasOwnProperty.call(JOURNEY_REGISTER_ORDER_SQL,sort)?JOURNEY_REGISTER_ORDER_SQL[sort]:null;
}
function validCoordinate(lat,lng) { return typeof lat==='number' && Number.isFinite(lat) && lat>=-90 && lat<=90 && typeof lng==='number' && Number.isFinite(lng) && lng>=-180 && lng<=180 && !(Math.abs(lat)<0.000001 && Math.abs(lng)<0.000001); }
function validDate(v) { if(v==null)return true; if(v instanceof Date)return Number.isFinite(v.getTime()); return typeof v==='string'&&Number.isFinite(Date.parse(v)); }
function validDateOnly(v) { if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false; const d=new Date(v+'T00:00:00.000Z'); return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v; }
function validateStop(s) {
  if (!s || typeof s!=='object' || Array.isArray(s)) return 'Each stop must be an object.';
  if (typeof s.name!=='string'||!s.name.trim()) return 'Every stop needs a name.';
  if (s.name.trim().length>180) return 'Stop name must be text no longer than 180 characters.';
  if (s.instructions!=null&&(typeof s.instructions!=='string'||s.instructions.length>1200)) return 'Stop instructions must be text no longer than 1200 characters.';
  if (!STOP_TYPES.includes(s.stop_type || 'checkpoint')) return 'Stop type is not supported.';
  if ((s.lat==null)!==(s.lng==null)) return 'Stop latitude and longitude must be supplied together.';
  if (s.lat==null || s.lng==null) return 'Stop coordinates are required so the routed itinerary includes this stop.';
  if (!validCoordinate(s.lat,s.lng)) return 'Stop coordinates are invalid.';
  if (!validDate(s.planned_arrival_at) || !validDate(s.planned_departure_at)) return 'Stop times must be valid ISO dates.';
  if (s.duration_minutes!=null && (!Number.isInteger(s.duration_minutes)||s.duration_minutes<0||s.duration_minutes>10080)) return 'Stop duration must be between 0 and 10080 minutes.';
  return null;
}
function validateServiceDetails(b){
 const st=b.service_type==null||b.service_type===''?'executive_transfer':b.service_type;
 if(!SERVICE_TYPES.includes(st))return 'Service type is not supported.';
 if(b.principal_reference!=null&&(typeof b.principal_reference!=='string'||b.principal_reference.trim().length>120))return 'Principal reference must be text no longer than 120 characters.';
 if(b.airport_code!=null&&b.airport_code!==''&&(typeof b.airport_code!=='string'||!/^[A-Za-z0-9]{3,4}$/.test(b.airport_code.trim())))return 'Airport code must be a three-letter IATA or four-character ICAO code.';
 if(b.terminal!=null&&(typeof b.terminal!=='string'||b.terminal.trim().length>80))return 'Terminal must be text no longer than 80 characters.';
 if(b.airline!=null&&(typeof b.airline!=='string'||b.airline.trim().length>100))return 'Airline must be text no longer than 100 characters.';
 if(b.flight_number!=null&&(typeof b.flight_number!=='string'||b.flight_number.trim().length>24||(b.flight_number.trim()&&!/^[A-Za-z0-9][A-Za-z0-9 -]{0,23}$/.test(b.flight_number.trim()))))return 'Flight number must be a short alphanumeric reference.';
 if(!validDate(b.flight_scheduled_at))return 'Scheduled flight time must be a valid date/time.';
 if(b.meet_greet_instructions!=null&&(typeof b.meet_greet_instructions!=='string'||b.meet_greet_instructions.trim().length>2000))return 'Meet-and-greet instructions must be text no longer than 2000 characters.';
 if(b.flight_status!=null&&b.flight_status!=='unknown')return 'Flight status must be recorded through the operator-status endpoint so provenance is preserved.';
 return null;
}
function isMobilityManager(user){return !!user&&MOBILITY_MANAGER_ROLES.has(String(user.role||'').toLowerCase());}
function canAccessJourney(user,dutyRoles){return isMobilityManager(user)||(Array.isArray(dutyRoles)&&dutyRoles.length>0);}
function canAccessReport(user,report,dutyRoles){if(!report)return false;if(!report.journey_id)return isMobilityManager(user);return canAccessJourney(user,dutyRoles);}
function lifecycleAuthorityError(user,dutyRoles,action){
 if(isMobilityManager(user))return null;
 const roles=new Set(Array.isArray(dutyRoles)?dutyRoles:[]);
 if(['hold','cancel','replan','ready_to_depart'].includes(action))return {error:'dispatcher_authority_required',message:'Only an authorised admin or dispatcher may perform this lifecycle action.'};
 if(action==='start'&&!['driver','backup_driver'].some(role=>roles.has(role)))return {error:'driver_authority_required',message:'Only the assigned driver or backup driver may start a movement.'};
 if(['pause','resume','raise_exception','arrive','abort'].includes(action)&&!['driver','backup_driver','cpo','security_escort','dispatcher'].some(role=>roles.has(role)))return {error:'field_duty_required',message:'This action requires an assigned driver, CPO, security escort or dispatcher duty.'};
 return null;
}
async function requireJourneyAccess(req,res,journey){if(!journey){res.status(404).json({error:'journey_not_found'});return null;}const roles=await activeDutyRoles(req.db,req.user.org_id,journey.id,req.user.id);if(!canAccessJourney(req.user,roles)){res.status(404).json({error:'journey_not_found'});return null;}return roles;}
function isInternalOperationalEvent(e){return parseJson(e?.detail, {})?.classification==='INTERNAL_OPERATIONS';}
function isClientSafeEvent(e){return parseJson(e?.detail, {})?.classification==='CLIENT_SAFE';}
function classificationForGenericEvent(type){return type==='client_update'?'CLIENT_SAFE':'INTERNAL_OPERATIONS';}
function journeyForViewer(journey,events,canSeeInternal){
 const visibleJourney=canSeeInternal?journey:{...journey,principal_reference:null,flight_status_note:null,meet_greet_instructions:null};
 const visibleEvents=canSeeInternal?(events||[]):(events||[]).filter(isClientSafeEvent);
 return {...visibleJourney,events:visibleEvents};
}
function eventVisibleToDuty(e,user,dutyRoles){
 if(isMobilityManager(user))return true;
 const detail=parseJson(e?.detail,{});
 if(detail.classification==='CLIENT_SAFE')return true;
 if(detail.classification!=='INTERNAL_OPERATIONS')return false;
 const eventRoles=Array.isArray(detail.duty_roles)?detail.duty_roles:[];
 return eventRoles.some(role=>Array.isArray(dutyRoles)&&dutyRoles.includes(role));
}
function journeyForDutyViewer(journey,events,user,dutyRoles){
 const roles=new Set(Array.isArray(dutyRoles)?dutyRoles:[]),manager=isMobilityManager(user),visible={...journey};
 if(!manager){
  const canSeePrincipal=['driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher'].some(role=>roles.has(role));
  const canSeeFlight=['driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher'].some(role=>roles.has(role));
  const canSeeMeetInstructions=['meet_greet','cpo','business_assurance_officer','dispatcher'].some(role=>roles.has(role));
  if(!canSeePrincipal)visible.principal_reference=null;
  if(!canSeeFlight){for(const key of ['airport_code','terminal','airline','flight_number','flight_scheduled_at','flight_status','flight_status_source','flight_status_observed_at','flight_status_note'])visible[key]=null;}
  else if(!roles.has('meet_greet')&&!roles.has('cpo')&&!roles.has('business_assurance_officer')&&!roles.has('dispatcher'))visible.flight_status_note=null;
  if(!canSeeMeetInstructions)visible.meet_greet_instructions=null;
 }
 return {...visible,events:(events||[]).filter(e=>eventVisibleToDuty(e,user,dutyRoles))};
}
async function lockJourneyForMobility(db,org,journeyId){const r=await db('SELECT id,org_id,status,service_type,timezone,planned_departure_at,planned_arrival_at,flight_number,flight_status,comms_epoch FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL FOR UPDATE',[journeyId,org]);return r.rows[0]||null;}
async function lockJourneyForMobilityRead(db,org,journeyId){const r=await db('SELECT id FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL FOR SHARE',[journeyId,org]);return r.rows[0]||null;}
async function readLockedAssignmentRows(db,org,initialLockRows,listSql,listParams){
 const held=new Set((initialLockRows?.rows||[]).map(row=>String(row.id)));
 for(let attempt=0;attempt<5;attempt++){
  const listed=await db(listSql,listParams);
  const unlocked=[...new Set(listed.rows.map(row=>String(row.id)).filter(id=>!held.has(id)))];
  if(!unlocked.length)return {rows:listed.rows};
  const locks=await db('SELECT id FROM sjm_journeys WHERE org_id=$1 AND id=ANY($2::uuid[]) AND deleted_at IS NULL ORDER BY id FOR SHARE',[org,unlocked]);
  for(const row of locks.rows)held.add(String(row.id));
 }
 return {error:'assignment_roster_changed'};
}
async function activeDutyRoles(db,org,journeyId,userId){const r=await db('SELECT duty_role FROM sjm_journey_participants WHERE org_id=$1 AND journey_id=$2 AND user_id=$3 AND removed_at IS NULL ORDER BY duty_role',[org,journeyId,userId]);return r.rows.map(row=>row.duty_role);}
async function syncJourneyCommsChannel(db,org,journey,actorId,actorIsManager=true,previousEpoch=null){
 const slug='sjm-'+String(journey.id).replace(/-/g,'').slice(0,20).toLowerCase(),name=txt(journey.reference,40)+' · Mission team';
 const r=await db("INSERT INTO channels (org_id,name,slug,type,category,created_by,sjm_journey_id) VALUES ($1,$2,$3,'private','operations',$4,$5) ON CONFLICT (org_id,sjm_journey_id) WHERE sjm_journey_id IS NOT NULL DO UPDATE SET name=EXCLUDED.name RETURNING id",[org,name,slug,actorId||null,journey.id]);
 const channelId=r.rows[0]?.id;if(!channelId)throw new Error('sjm_comms_channel_unavailable');
 const priorMembers=await db('SELECT user_id FROM channel_members WHERE org_id=$1 AND channel_id=$2',[org,channelId]);
 const priorMemberIds=new Set((priorMembers.rows||[]).map(row=>String(row.user_id)));
 if(actorId)await db('INSERT INTO channel_members (channel_id,user_id,org_id,is_channel_admin) VALUES ($1,$2,$3,$4) ON CONFLICT (channel_id,user_id) DO UPDATE SET is_channel_admin=EXCLUDED.is_channel_admin',[channelId,actorId,org,actorIsManager===true]);
 await db("INSERT INTO channel_members (channel_id,user_id,org_id,is_channel_admin) SELECT $1,p.user_id,$2,false FROM sjm_journey_participants p JOIN users u ON u.id=p.user_id AND u.org_id=p.org_id AND u.deleted_at IS NULL AND u.status='active' WHERE p.org_id=$2 AND p.journey_id=$3 AND p.removed_at IS NULL ON CONFLICT (channel_id,user_id) DO NOTHING",[channelId,org,journey.id]);
 await db("UPDATE channel_members cm SET is_channel_admin=EXISTS (SELECT 1 FROM users u WHERE u.id=cm.user_id AND u.org_id=$1 AND u.deleted_at IS NULL AND u.status='active' AND lower(u.role) IN ('admin','dispatcher')) WHERE cm.org_id=$1 AND cm.channel_id=$2",[org,channelId]);
 const staleMembers=await db("SELECT cm.user_id FROM channel_members cm WHERE cm.org_id=$1 AND cm.channel_id=$2 AND NOT EXISTS (SELECT 1 FROM sjm_journey_participants p JOIN users pu ON pu.id=p.user_id AND pu.org_id=p.org_id AND pu.deleted_at IS NULL AND pu.status='active' WHERE p.org_id=$1 AND p.journey_id=$3 AND p.user_id=cm.user_id AND p.removed_at IS NULL) AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=cm.user_id AND u.org_id=$1 AND u.deleted_at IS NULL AND u.status='active' AND lower(u.role) IN ('admin','dispatcher'))",[org,channelId,journey.id]);
 let commsEpoch=Number(journey.comms_epoch||0),oldEpoch=previousEpoch==null?null:Number(previousEpoch),rotated=oldEpoch!==null;
 if(!rotated&&staleMembers.rows.length){
  const bumped=await db('UPDATE sjm_journeys SET comms_epoch=comms_epoch+1 WHERE id=$1 AND org_id=$2 RETURNING comms_epoch',[journey.id,org]);
  if(!bumped.rows.length)throw new Error('sjm_comms_epoch_rotation_failed');
  oldEpoch=commsEpoch;commsEpoch=Number(bumped.rows[0].comms_epoch);rotated=true;
 }
 if(rotated){
  if(!Number.isSafeInteger(commsEpoch)||commsEpoch<=oldEpoch)throw new Error('sjm_comms_epoch_rotation_invalid');
  const channelName=sjmChannelName(org,channelId,oldEpoch);
  const revokeUsers=new Set([...priorMemberIds,...staleMembers.rows.map(row=>String(row.user_id))]);
  if(revokeUsers.size){
   const legacyRevoked=await unsubscribeUserFromChannel(org,channelName);
   if(!legacyRevoked)throw Object.assign(new Error('SJM channel subscription revocation is unavailable; roster change rolled back'),{status:503});
   for(const userId of revokeUsers){
    const revoked=await unsubscribeUserFromChannel(userId,channelName);
    if(!revoked)throw Object.assign(new Error('SJM channel subscription revocation is unavailable; roster change rolled back'),{status:503});
   }
  }
  // Purge only after live-session revocation succeeds, avoiding history loss on a failed roster change.
  const historyRemoved=await removeChannelHistory(channelName);
  if(!historyRemoved)throw Object.assign(new Error('SJM channel rotation could not be confirmed'),{status:503});
 }
 await db("DELETE FROM channel_members cm WHERE cm.org_id=$1 AND cm.channel_id=$2 AND NOT EXISTS (SELECT 1 FROM sjm_journey_participants p JOIN users pu ON pu.id=p.user_id AND pu.org_id=p.org_id AND pu.deleted_at IS NULL AND pu.status='active' WHERE p.org_id=$1 AND p.journey_id=$3 AND p.user_id=cm.user_id AND p.removed_at IS NULL) AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=cm.user_id AND u.org_id=$1 AND u.deleted_at IS NULL AND u.status='active' AND lower(u.role) IN ('admin','dispatcher'))",[org,channelId,journey.id]);
 return {channelId,commsEpoch,realtimeChannel:sjmChannelName(org,channelId,commsEpoch),rotated};
}
function validateJourney(b) {
  if (!b || typeof b!=='object' || Array.isArray(b)) return 'A journey payload is required.';
  if (!txt(b.title,180)) return 'Journey title is required.';
  if (!txt(b.purpose,1200)) return 'Journey purpose is required.';
  if (!txt(b.origin_label,180) || !txt(b.destination_label,180)) return 'Origin and destination labels are required.';
  if (!validCoordinate(b.origin_lat,b.origin_lng) || !validCoordinate(b.destination_lat,b.destination_lng)) return 'Origin and destination coordinates must be valid and non-zero.';
  if (!validDate(b.planned_departure_at)||!validDate(b.planned_arrival_at)) return 'Planned times must be valid ISO dates.';
  if (b.planned_departure_at && b.planned_arrival_at && Date.parse(b.planned_arrival_at)<=Date.parse(b.planned_departure_at)) return 'Planned arrival must be after planned departure.';
  if (b.stops!=null && !Array.isArray(b.stops)) return 'Stops must be an array.';
  if ((b.stops||[]).length>23) return 'A journey can contain at most 23 stops.';
  for (const s of b.stops||[]) { const err=validateStop(s); if(err)return err; }
  if (b.client_id!=null && !/^[0-9a-f-]{36}$/i.test(String(b.client_id))) return 'Client ID must be a UUID.';
  if (b.transport_mode!=null && !['road','air','rail','sea','multimodal','other'].includes(b.transport_mode)) return 'Transport mode is not supported.';
  if (b.timezone != null && !tzValid(b.timezone)) return 'Reporting timezone must be a valid IANA timezone.';
  const serviceError=validateServiceDetails(b);if(serviceError)return serviceError;
  return null;
}
async function airportReferenceForSearch(timeoutMs=1500) {
  let timer=null;
  try {
    return await Promise.race([
      loadAirportReferenceIndex().then(index=>({status:'READY',index})).catch(()=>({status:'UNAVAILABLE',index:null})),
      new Promise(resolve=>{timer=setTimeout(()=>resolve({status:'PENDING',index:null}),timeoutMs);}),
    ]);
  } finally {
    if(timer)clearTimeout(timer);
  }
}
function airportLocationCandidates(query,index) {
  const code=String(query||'').trim().toUpperCase();
  if(!/^[A-Z0-9]{3,4}$/.test(code)||!index)return [];
  const reference=resolveAirportCode(code,index);
  const airports=reference.status==='RESOLVED'&&reference.airport
    ?[reference.airport]
    :reference.status==='AMBIGUOUS'&&Array.isArray(reference.candidates)
      ?reference.candidates:[];
  return airports.filter(airport=>validCoordinate(airport.latitude,airport.longitude)).map(airport=>{
    const codeLabel=[airport.iata,airport.icao].filter(Boolean).join(' / ');
    const locality=[airport.municipality,airport.country_code].filter(Boolean).join(', ');
    const name=String(airport.name||'Airport').trim();
    return {
      name:name+' ('+codeLabel+')'+(locality?' · '+locality:''),
      lat:Number(airport.latitude),
      lng:Number(airport.longitude),
      kind:'airport',
      source:'OurAirports',
      iata:airport.iata||null,
      icao:airport.icao||null,
      municipality:airport.municipality||null,
      country_code:airport.country_code||null,
    };
  });
}
function mergeLocationCandidates(airports,places,limit=8) {
  const output=[],seenAirports=new Set(),seenPlaces=new Set(),airportCoordinates=new Set();
  const max=Math.max(1,Math.min(8,Number(limit)||8));
  for(const item of airports||[]) {
    const lat=Number(item?.lat),lng=Number(item?.lng),name=txt(item?.name,180);
    if(!name||!validCoordinate(lat,lng))continue;
    const coordinate=lat.toFixed(5)+','+lng.toFixed(5);
    const identity=[item.iata,item.icao,name.toLowerCase()].map(value=>String(value||'').trim().toUpperCase()).join('|');
    if(seenAirports.has(identity))continue;
    seenAirports.add(identity);
    airportCoordinates.add(coordinate);
    output.push({...item,name,lat,lng,kind:'airport'});
    if(output.length>=max)return output;
  }
  for(const item of places||[]) {
    const lat=Number(item?.lat),lng=Number(item?.lng),name=txt(item?.name,180);
    if(!name||!validCoordinate(lat,lng))continue;
    const coordinate=lat.toFixed(5)+','+lng.toFixed(5);
    // Prefer a verified airport record over an overlapping generic place pin,
    // while retaining distinct airport-code candidates at identical points.
    if(airportCoordinates.has(coordinate)||seenPlaces.has(coordinate))continue;
    seenPlaces.add(coordinate);
    output.push({...item,name,lat,lng,kind:'place'});
    if(output.length>=max)break;
  }
  return output;
}
function routeAssessmentUsable(a) {
  if(!a||typeof a.route_status!=='string'||!a.route_status.trim()||typeof a.safety_gate!=='string'||!a.safety_gate.trim())return false;
  const score=a.overall_risk_score;
  const finiteScore=score!=null&&!(typeof score==='string'&&score.trim()==='')&&Number.isFinite(Number(score));
  const explicitUnrouted=a.route_status==='unrouted'&&a.safety_gate==='HUMAN_REVIEW'&&score==null&&a.constraint_status?.risk_score_available===false&&a.recommended_route?.risk_score==null&&a.recommended_route?.distance_km==null&&a.recommended_route?.estimated_duration_minutes==null&&Array.isArray(a.recommended_route?.waypoints);
  return a.route_status==='unrouted'?explicitUnrouted:finiteScore;
}
function approvalGate(a, review, ack) {
  if (a && (a.route_status==='blocked' || a.recommended_route?.blocked===true || a.safety_gate==='NO_GO')) return {ok:false,code:'ROUTE_BLOCKED',message:'The selected route is blocked and cannot be approved.'};
  if (!a || a.route_status!=='routed') return {ok:false,code:'ROUTED_EVIDENCE_REQUIRED',message:'A routed safety assessment is required before approval.'};
  if (a.safety_gate==='HUMAN_REVIEW' && review!=='approve_with_controls') return {ok:false,code:'HUMAN_REVIEW_REQUIRED',message:'A recorded human review decision is required before approval.'};
  if (!['GO','CONDITIONAL','HUMAN_REVIEW'].includes(a.safety_gate)) return {ok:false,code:'UNKNOWN_SAFETY_GATE',message:'Unknown route safety gate; approval is blocked.'};
  if (['CONDITIONAL','HUMAN_REVIEW'].includes(a.safety_gate) && txt(ack,1200).length<15) return {ok:false,code:'RISK_ACKNOWLEDGEMENT_REQUIRED',message:'Record at least 15 characters describing the operational controls and risk acknowledgement.'};
  return {ok:true};
}
function parseJson(v,fallback) { if(v==null)return fallback; if(typeof v==='object')return v; try{return JSON.parse(v)}catch(_){return fallback} }
function normaliseReportTemplate(value) {
  const parsed=parseJson(value,{});
  const configured=parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};
  const supplied=Array.isArray(configured.sections)?configured.sections:SECTIONS;
  const sections=[...new Set(supplied.filter(section=>SECTIONS.includes(section)))];
  const version=Number.parseInt(String(configured.version??1),10);
  // The original profile editor exposed only the six operational sections. On
  // first upgrade, add the five dossier sections that did not previously exist.
  // An intentionally empty section list remains empty; version 2 profiles retain
  // the manager's explicit choices, including deliberate exclusions.
  if(!Number.isInteger(version)||version<2) {
    if(sections.length>0) for(const section of TRAVEL_DOSSIER_SECTIONS) if(!sections.includes(section)) sections.push(section);
  }
  return {
    ...DEFAULT_TEMPLATE,
    ...configured,
    title:typeof configured.title==='string'&&configured.title.trim()?configured.title:DEFAULT_TEMPLATE.title,
    version:REPORT_TEMPLATE_VERSION,
    sections,
  };
}
function canonicalJson(value) {
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(canonicalJson).join(',')+']';
  return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonicalJson(value[key])).join(',')+'}';
}
function sameRouteReviewSnapshot(current,expected) {
  if(!current||!expected||current.status!=='ready_for_review'||expected.status!=='ready_for_review')return false;
  // The PostgreSQL row version detects replan/re-assessment even when timestamps share a millisecond.
  if(!current.route_review_row_version||!expected.route_review_row_version||String(current.route_review_row_version)!==String(expected.route_review_row_version))return false;
  const currentUpdatedAt=new Date(current.updated_at).getTime(),expectedUpdatedAt=new Date(expected.updated_at).getTime();
  if(!Number.isFinite(currentUpdatedAt)||!Number.isFinite(expectedUpdatedAt)||currentUpdatedAt!==expectedUpdatedAt)return false;
  if(canonicalJson(parseJson(current.route_assessment,null))!==canonicalJson(parseJson(expected.route_assessment,null)))return false;
  return (current.human_review_decision||null)===(expected.human_review_decision||null);
}
async function readLockedRouteReviewSnapshot(db,org,expected) {
  const result=await db('SELECT status,route_assessment,human_review_decision,updated_at,xmin::text AS route_review_row_version FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL',[expected.id,org]);
  const current=result.rows[0]||null;
  return {current,matches:sameRouteReviewSnapshot(current,expected)};
}
function tzValid(tz) { try { new Intl.DateTimeFormat('en-US',{timeZone:tz}).format(new Date()); return typeof tz==='string'&&tz.length>0&&tz.length<=100; } catch(_){return false} }
function dateInTimezone(d,tz) { const p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d); const f=(k)=>p.find(x=>x.type===k)?.value||''; return f('year')+'-'+f('month')+'-'+f('day'); }
function csvCell(v) {
  if(v==null)return '';
  let s=typeof v==='object'?JSON.stringify(v):String(v);
  if(typeof v==='string'&&/^[\t\r ]*[=+\-@]/.test(s)&&!/^[\t\r ]*-\d+(?:\.\d+)?$/.test(s))s="'"+s;
  return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
}
function toCsv(report) {
  const rows=[['record_type','timestamp','label','status','details']];
  if(report?.report_type==='management_summary') {
    rows.push(['portfolio_summary',report.generated_at||'',report.report_title||'Management summary','',report.summary||{}]);
    for(const j of report.journeys||[])rows.push(['journey',j.updated_at||j.created_at||'',j.reference||'',j.status||'',{title:j.title,client:j.client_name,origin:j.origin_label,destination:j.destination_label,planned_departure_at:j.planned_departure_at,planned_arrival_at:j.planned_arrival_at,route_status:j.route_status,safety_gate:j.safety_gate,overdue:j.overdue,telemetry_status:j.telemetry_status}]);
    for(const e of report.recent_events||[])rows.push(['event',e.created_at||'',e.event_type||'',e.source||'',{journey_reference:e.journey_reference,journey_title:e.journey_title,summary:e.summary,detail:e.detail}]);
    return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
  }
  const j=report.journey||{},profile=report.client_profile||{};
  const enabled=new Set(Array.isArray(profile.enabled_sections)?profile.enabled_sections.filter(x=>SECTIONS.includes(x)):SECTIONS);
  rows.push(['report',report.generated_at||'',report.report_title||'Journey report',report.report_type||'',{report_date:report.report_date,timezone:report.timezone,schema_version:report.schema_version}]);
  rows.push(['journey',j.created_at||'',j.reference||'Journey',j.status||'',{id:j.id||null}]);
  if(enabled.has('summary'))rows.push(['journey_summary',j.created_at||'',j.title||'',j.status||'',{purpose:j.purpose,client:j.client_name,origin:j.origin_label,destination:j.destination_label,planned_departure_at:j.planned_departure_at,planned_arrival_at:j.planned_arrival_at,transport_mode:j.transport_mode}]);
  if(enabled.has('itinerary'))for(const [i,p] of (report.itinerary||[]).entries())rows.push(['route_point',report.generated_at||'',p.name||p.label||('Route point '+(i+1)),'PLANNED',{sequence:i+1,lat:p.lat,lng:p.lng,geometry_source:report.provenance?.planned_itinerary||'UNAVAILABLE'}]);
  if(enabled.has('traveller_dossier'))for(const t of report.travellers||[])rows.push(['traveller',report.generated_at||'',t.display_name||t.traveller_reference||'',t.traveller_type||'',{traveller_reference:t.traveller_reference||null,privacy:'Contact, date of birth, emergency contact and document details excluded'}]);
  if(enabled.has('flight_segments'))for(const f of report.flight_segments||[])rows.push(['flight_segment',f.departure_at||'',String(f.sequence||'')+' · '+(f.carrier||'')+' '+(f.flight_number||''),f.status||'unknown',{traveller_reference:f.traveller_reference||null,departure_airport:f.departure_airport,arrival_airport:f.arrival_airport,departure_at:f.departure_at,departure_timezone:f.departure_timezone,arrival_at:f.arrival_at,arrival_timezone:f.arrival_timezone,status_source:f.status_source}]);
  if(enabled.has('daily_programme')) {
    const programmeDays=['daily','sitrep'].includes(report.report_type)
      ? (report.daily_programme||[]).filter(day=>String(day.journey_date).slice(0,10)===String(report.report_date).slice(0,10))
      : (report.daily_programme||[]);
    for(const day of programmeDays) {
      const items=day.items||[];
      rows.push(['programme_day',day.journey_date||'',day.day_title||'Daily movement programme',items.length?'HAS_ACTIVITIES':'NO_ACTIVITIES',{timezone:day.timezone||report.timezone||null,activity_count:items.length}]);
      for(const item of items)rows.push(['daily_programme_activity',item.planned_start_at||'',item.title||'',item.execution_status||'planned',{
        programme_date:day.journey_date,timezone:day.timezone,day_title:day.day_title,sequence:item.sequence,item_type:item.item_type,
        location:item.location_label||null,host:item.host_name||null,host_organisation:item.host_organisation||null,expected_outcome:item.expected_outcome||null,
        traveller_party:(item.assigned_travellers||[]).map(person=>enabled.has('traveller_dossier')?(person.display_name||person.reference):(person.reference||person.type)).filter(Boolean),
        crew:(item.assigned_staff||[]).map(person=>({name:person.user_name,role:person.duty_role})),
        resources:(item.assigned_assets||[]).map(asset=>asset.asset_type==='vehicle'?{type:'vehicle',registration:asset.registration,make:asset.make,model:asset.model}:{type:'guardian_tracking_device',assigned:true}),
        accountable_role:item.responsible_role||null,planned_end_at:item.planned_end_at,actual_start_at:item.actual_start_at,actual_end_at:item.actual_end_at,
      }]);
    }
  }
  if(enabled.has('travel_readiness'))rows.push(['travel_readiness',report.generated_at||'','Departure dossier',report.travel_readiness?.ready?'READY':'ACTION_REQUIRED',{blockers:report.travel_readiness?.blockers||[],warnings:report.travel_readiness?.warnings||[],counts:report.travel_readiness?.counts||{}}]);
  if(enabled.has('document_status'))rows.push(['travel_document_status',report.generated_at||'','Aggregate document status','REDACTED',{...(report.travel_document_status||{}),sensitive_content_included:false}]);
  if(enabled.has('stops'))for(const s of report.stops||[])rows.push(['stop',s.confirmed_at||s.planned_arrival_at||'',s.name||'',s.stop_status||'',{sequence:s.sequence,stop_type:s.stop_type,planned_arrival_at:s.planned_arrival_at,actual_lat:s.actual_lat,actual_lng:s.actual_lng,confirmation_source:s.confirmation_source,instructions:s.instructions}]);
  if(enabled.has('route_assessment')&&report.route_assessment)rows.push(['route_assessment',report.generated_at||'',report.route_assessment.routing_provider||'Route Safety','ANALYSED',{route_status:report.route_assessment.route_status,safety_gate:report.route_assessment.safety_gate,risk_score:report.route_assessment.overall_risk_score,summary:report.route_assessment.ai_summary,risk_factors:report.route_assessment.risk_factors}]);
  if(enabled.has('operational_events'))for(const e of report.events||[])rows.push(['event',e.created_at||'',e.event_type||'',e.source||'',{summary:e.summary,detail:e.detail}]);
  if(report.report_type==='pre_trip_brief')for(const x of report.pre_trip_readiness||[])rows.push(['readiness',report.generated_at||'',x.item||'',x.status||'',x.detail||'']);
  if(report.report_type==='daily'&&report.daily_task_report) {
    const dtr=report.daily_task_report;
    rows.push(['daily_task_report',dtr.report_date||'',dtr.report_reference||'','APPROVED',{day_number:dtr.day_number,revision:dtr.revision,approved_at:dtr.approved_at}]);
    for(const entry of Array.isArray(dtr.activity_log)?dtr.activity_log:[])rows.push([
      'daily_task_activity',dtr.report_date||'',
      (entry.event_time||'Time not recorded')+' · '+(entry.location||'Location not recorded'),
      'APPROVED',
      {details:entry.details,remarks:entry.remarks||null,party_size:entry.party_size??null,
       party_reference:entry.party_reference||null,end_time:entry.end_time||null,source_type:entry.source_type||'OPERATOR_ENTERED',
       programme_item_id:entry.programme_item_id||null,source_event_id:entry.source_event_id||null,
       actual_start_at:entry.actual_start_at||null,actual_end_at:entry.actual_end_at||null,
       timezone:report.timezone||null,classification:'INTERNAL_OPERATIONS'},
    ]);
    rows.push(['daily_task_update',dtr.report_date||'','Actual activities','APPROVED',{narrative:dtr.task_update}]);
    rows.push(['daily_task_issues',dtr.report_date||'','Issues and delays','APPROVED',{narrative:dtr.issues||'None recorded.'}]);
    rows.push(['daily_task_future_intentions',dtr.report_date||'','Future intentions','APPROVED',{narrative:dtr.future_intentions}]);
    rows.push(['daily_task_threat_posture',dtr.report_date||'','Threat posture commentary','APPROVED',{narrative:dtr.threat_posture||'No additional commentary recorded.'}]);
  }
  if(report.report_type==='change_notice') {
    rows.push(['change_event_register',report.generated_at||'','Recorded change activity',report.summary?.change_events_truncated?'TRUNCATED':'COMPLETE',{total:report.summary?.change_event_count??0,included:report.summary?.change_event_count_included??(report.change_events||[]).length}]);
    for(const e of report.change_events||[])rows.push(['change_event',e.created_at||'',e.event_type||'',e.source||'',{summary:e.summary,detail:e.detail}]);
  }
  if(['closeout','final'].includes(report.report_type)&&report.closeout_evidence)rows.push(['closeout_evidence',report.closeout_evidence.closed_at||'',report.closeout_evidence.arrival_verification_source||'arrival source unavailable',report.closeout_evidence.evidence_class||'UNAVAILABLE',report.closeout_evidence]);
  if(enabled.has('mission_dossier') && report.report_type==='pre_trip_brief' && report.mission_dossier) {
    const dossier=report.mission_dossier,task=dossier.task_order||{},threat=dossier.threat_assessment||{};
    rows.push(['mission_task_order',report.generated_at||'',task.task_number||'','APPROVED',{task_name:task.task_name,agreement_reference:task.agreement_reference,service:task.service,scope:task.scope,deliverables:task.deliverables}]);
    rows.push(['mission_dossier_handling',report.generated_at||'',task.task_number||'Mission dossier','INTERNAL_OPERATIONS',{notice:'CONTROLLED INTERNAL DISTRIBUTION. External release requires authorised approval.'}]);
    rows.push(['travel_threat_assessment',threat.assessed_at||'',threat.reference||'Threat assessment',threat.level||'UNASSESSED',{review_due_at:threat.review_due_at,summary:threat.summary,concerns:threat.concerns,recommendations:threat.recommendations}]);
    for(const risk of threat.risk_register||[])rows.push(['risk_treatment',threat.assessed_at||'',risk.reference||'Risk',risk.residual_level||'UNASSESSED',{
      category:risk.category,scenario:risk.scenario,area_or_route:risk.area_or_route,exposed_parties:risk.exposed_parties,
      likelihood:risk.likelihood,impact:risk.impact,inherent_level:risk.inherent_level,existing_controls:risk.existing_controls,
      further_treatment:risk.further_treatment,control_owner:risk.control_owner,treatment_status:risk.treatment_status,
      evidence_reference:risk.evidence_reference,review_trigger:risk.review_trigger,
    }]);
    const medical=report.mission_dossier.medical_evacuation_plan||{};
    for(const [role,provider] of [
      ['PRIMARY_MEDICAL_PROVIDER',medical.primary_provider],
      ['ALTERNATIVE_MEDICAL_PROVIDER',medical.alternative_provider],
      ['AIR_AMBULANCE_PROVIDER',medical.air_ambulance_provider],
    ])if(provider)rows.push(['medical_evacuation_provider',provider.verified_at||'',provider.name||role,role,{
      location:provider.location,phone:provider.phone,email:provider.email,verification_source:provider.verification_source,coverage_notes:provider.coverage_notes,
    }]);
    if(medical.nearest_evacuation_point)rows.push(['medical_evacuation_destination',medical.nearest_evacuation_point.verified_at||'',medical.nearest_evacuation_point.name||'Evacuation point',medical.nearest_evacuation_point.kind||'',medical.nearest_evacuation_point]);
    for(const location of report.key_locations||[])rows.push(['key_location',report.generated_at||'',location.name||'',location.kind||'',{address:location.address,phone:location.phone,verification_source:location.verification_source,verified_at:location.verified_at}]);
    for(const contact of report.emergency_contacts||[])rows.push(['emergency_contact',report.generated_at||'',contact.name||'',contact.role||'',{phone:contact.phone,email:contact.email,coverage_hours:contact.coverage_hours}]);
  }
  for(const incident of report.incidents||[]) {
    rows.push(['incident',incident.occurred_at||'',incident.incident_ref||'',incident.status||'',{type:incident.incident_type,severity:incident.severity,title:incident.title,location:incident.location_label}]);
    for(const update of incident.updates||[])rows.push(['incident_update',update.created_at||'',incident.incident_ref||'',update.status_after_update||'',{update_type:update.update_type,narrative:update.narrative,current_situation:update.current_situation,actions_recorded:update.actions_recorded,assistance_required:update.assistance_required,next_update_at:update.next_update_at}]);
    for(const event of incident.command_events||[])rows.push(['incident_command_event',event.occurred_at||'',incident.incident_ref||'',event.event_type||'',{
      recipient_role:event.recipient_role,contact_method:event.contact_method,
      decision_owner_role:event.decision_owner_role,decision_summary:event.decision_summary,
      destination_type:event.destination_type,note:event.note,
    }]);
  }
  if(enabled.has('telemetry_snapshot'))for(const d of report.telemetry_snapshot?.devices||[])rows.push(['telemetry',d.observed_at||'',d.device_name||'',d.freshness||'UNAVAILABLE',{lat:d.lat,lng:d.lng,speed_kph:d.speed_kph,accuracy_m:d.accuracy_m,source:d.source,freshness_reason:d.freshness_reason}]);
  return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
}

async function journeyById(db,org,id) {
  const r=await db('SELECT j.*, c.name AS client_name, c.company AS client_company FROM sjm_journeys j LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL WHERE j.id=$1 AND j.org_id=$2 AND j.deleted_at IS NULL LIMIT 1',[id,org]);
  return r.rows[0]||null;
}
async function journeyForRouteReview(db,org,id) {
  const r=await db('SELECT j.*, j.xmin::text AS route_review_row_version, c.name AS client_name, c.company AS client_company FROM sjm_journeys j LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL WHERE j.id=$1 AND j.org_id=$2 AND j.deleted_at IS NULL LIMIT 1',[id,org]);
  return r.rows[0]||null;
}
async function stopsFor(db,org,id) {
  const r=await db('SELECT id,sequence,name,stop_type,lat,lng,planned_arrival_at,planned_departure_at,duration_minutes,instructions,stop_status,confirmed_at,actual_lat,actual_lng,confirmation_source FROM sjm_journey_stops WHERE org_id=$1 AND journey_id=$2 ORDER BY sequence',[org,id]);
  return r.rows;
}
async function eventsFor(db,org,id,limit=200,user=null,dutyRoles=[]) {
  const manager=isMobilityManager(user);
  const r=await db("SELECT id,actor_id,event_type,summary,detail,source,created_at FROM sjm_journey_events WHERE org_id=$1 AND journey_id=$2 AND ($4::boolean OR detail->>'classification'='CLIENT_SAFE' OR (detail->>'classification'='INTERNAL_OPERATIONS' AND COALESCE(detail->'duty_roles','[]'::jsonb) ?| $5::text[])) ORDER BY created_at DESC,id DESC LIMIT $3",[org,id,limit,manager,Array.isArray(dutyRoles)?dutyRoles:[]]);
  return r.rows.filter(e=>eventVisibleToDuty(e,user,dutyRoles));
}

async function eventsForReport(db,org,id,limit=500) {
  const r=await db("SELECT id,actor_id,event_type,summary,detail,source,created_at,COUNT(*) OVER()::int AS total_count,COUNT(*) FILTER (WHERE left(event_type,8)='journey_' OR left(event_type,5)='stop_' OR event_type IN ('route_assessed','human_route_review')) OVER()::int AS total_change_count FROM sjm_journey_events WHERE org_id=$1 AND journey_id=$2 AND detail->>'classification'='CLIENT_SAFE' ORDER BY created_at DESC,id DESC LIMIT $3",[org,id,limit]);
  const total=Number(r.rows[0]?.total_count||0),totalChanges=Number(r.rows[0]?.total_change_count||0);
  const rows=r.rows.map(({total_count,total_change_count,...row})=>row);
  return {rows,total,totalChanges,limit};
}
async function event(db,j,actor,type,summary,detail={},source='operator') {
  return db('INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,created_at',[j.org_id,j.id,actor||null,type,txt(summary,500),JSON.stringify(detail||{}),source]);
}

async function mutateWithEvent(req,j,actor,type,summary,detail={},source='operator',mutation,guard=null) {
  if(typeof mutation!=='function') throw new TypeError('mutation callback is required');
  return req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const locked=await lockJourneyForMobility(db,req.user.org_id,j.id);
    if(!locked)return {changed:false,error:'journey_not_found'};
    if(typeof guard==='function'){
      const rejected=await guard(db,locked);
      if(rejected?.error)return {...rejected,changed:false};
    }
    const result=await mutation(db,locked);
    if(!result?.rows?.length)return {changed:false,result};
    const row=result.rows[0];
    const resolvedSummary=typeof summary==='function'?summary(row):summary;
    const resolvedDetail=typeof detail==='function'?detail(row):detail;
    await event(db,j,actor,type,resolvedSummary,resolvedDetail,source);
    return {changed:true,result};
  });
}

async function recordRouteAssessmentFailure(req,j,actor,reason) {
  const failureReason=reason==='provider_error'?'provider_error':'invalid_provider_response';
  return mutateWithEvent(req,j,actor,'route_assessment_failed',
    'Route Safety assessment unavailable; journey moved to exception',
    {failure_reason:failureReason,route_status:'UNAVAILABLE',safety_gate:'UNAVAILABLE',approval_allowed:false},
    'system',
    db=>db("UPDATE sjm_journeys SET status='exception',planned_route='[]'::jsonb,route_assessment=NULL,planned_distance_km=NULL,planned_duration_minutes=NULL,ready_for_review_at=NULL,human_review_decision=NULL,human_review_rationale=NULL,reviewed_by=NULL,reviewed_at=NULL,risk_acknowledgement=NULL,approved_by=NULL,approved_at=NULL,departure_readiness_acknowledgement=NULL,ready_to_depart_at=NULL,exception_at=NOW(),updated_by=$1,updated_at=NOW() WHERE id=$2 AND org_id=$3 AND status='assessment_pending' RETURNING id",[actor,j.id,req.user.org_id])
  );
}

function freshnessFor(observedAt,nowMs=Date.now()) {
  if(!observedAt)return 'UNAVAILABLE';
  const observedMs=new Date(observedAt).getTime(),age=nowMs-observedMs;
  if(!Number.isFinite(observedMs)||!Number.isFinite(age)||age<0)return 'UNAVAILABLE';
  return age<=45000?'LIVE':age<=300000?'DELAYED':'STALE';
}
// PostgreSQL timestamps arrive as Date objects; default Array.sort() compares their strings,
// not their instants, and can select an older observation across weekday boundaries.
function latestObservedAt(values) {
  return (values || []).reduce((latest, value) => {
    if (value == null) return latest;
    const candidateMs = new Date(value).getTime();
    if (!Number.isFinite(candidateMs)) return latest;
    const latestMs = latest == null ? NaN : new Date(latest).getTime();
    return !Number.isFinite(latestMs) || candidateMs > latestMs ? value : latest;
  }, null);
}

function telemetryStatus(devices) {
  if((devices||[]).some(d=>d.freshness==='LIVE'))return 'LIVE';
  if((devices||[]).some(d=>d.freshness==='DELAYED'))return 'DELAYED';
  if((devices||[]).some(d=>d.freshness==='STALE'))return 'STALE';
  return 'UNAVAILABLE';
}
async function telemetryFor(db,org,j) {
  const r=await db(
    "SELECT d.id AS device_id,d.name AS device_name,fo.name AS officer_name,fix.lat,fix.lng,fix.speed AS speed_kph,fix.heading,fix.accuracy AS accuracy_m,fix.observed_at,fix.source " +
    "FROM sjm_journey_assets a JOIN guardian_devices d ON d.id=a.guardian_device_id AND d.org_id=a.org_id " +
    "LEFT JOIN field_officers fo ON fo.device_id=d.id AND fo.org_id=a.org_id " +
    "LEFT JOIN LATERAL (SELECT lat,lng,speed,heading,accuracy,timestamp AS observed_at,'device_locations'::text AS source FROM device_locations WHERE device_id=d.id ORDER BY timestamp DESC,id DESC LIMIT 1) fix ON true " +
    "WHERE a.org_id=$1 AND a.journey_id=$2 AND a.asset_type='guardian_device' AND a.removed_at IS NULL AND d.deleted_at IS NULL " +
    "ORDER BY a.sort_order,d.name",
    [org,j.id],
  );
  const now=Date.now();
  const devices=r.rows.map(d=>{
    const observedMs=d.observed_at?new Date(d.observed_at).getTime():NaN;
    const age=d.observed_at?now-observedMs:null;
    const timestampFreshness=freshnessFor(d.observed_at,now);
    const hasUsableCoordinates=d.lat!=null&&d.lng!=null&&validCoordinate(Number(d.lat),Number(d.lng));
    const freshness=hasUsableCoordinates?timestampFreshness:'UNAVAILABLE';
    let freshness_reason=null;
    if(d.observed_at&&Number.isFinite(observedMs)&&observedMs>now)freshness_reason='future_timestamp_not_accepted_as_live';
    else if(!d.observed_at)freshness_reason='no_location_record';
    else if(!hasUsableCoordinates)freshness_reason='latest_record_has_no_usable_coordinates';
    else if(timestampFreshness==='UNAVAILABLE')freshness_reason='observation_timestamp_invalid';
    return {...d,freshness,age_seconds:age==null||!Number.isFinite(age)||age<0?null:Math.round(age/1000),freshness_reason,position_available:hasUsableCoordinates,evidence_class:'OBSERVED'};
  });
  return {status:telemetryStatus(devices),observed_at:latestObservedAt(devices.map(d=>d.observed_at))||null,devices,reason:devices.length?null:'No Guardian devices are assigned directly to this journey.'};
}

function changeEventsFor(events) {
  return (events||[]).filter(e=>String(e.event_type||'').startsWith('journey_')||String(e.event_type||'').startsWith('stop_')||['route_assessed','human_route_review'].includes(e.event_type));
}
function readinessChecklist(j,stops,assessment,telemetry) {
  const gate=assessment?.safety_gate||'UNAVAILABLE';
  let review='UNAVAILABLE';
  if(assessment?.route_status==='blocked'||gate==='NO_GO')review='BLOCKED';
  else if(gate==='HUMAN_REVIEW')review=j.human_review_decision==='approve_with_controls'?'RECORDED_WITH_CONTROLS':j.human_review_decision==='reject'?'REJECTED':'PENDING';
  else if(assessment?.route_status==='routed'&&['GO','CONDITIONAL'].includes(gate))review='NOT_REQUIRED_BY_CURRENT_GATE';
  const located=(stops||[]).length?(stops.every(s=>s.lat!=null&&s.lng!=null&&validCoordinate(Number(s.lat),Number(s.lng)))?'COMPLETE':'INCOMPLETE'):'NO_STOPS_DEFINED';
  return [
    {item:'Stored Route Safety assessment',status:assessment?.route_status==='routed'?gate:assessment?.route_status==='blocked'?'BLOCKED':'UNAVAILABLE',detail:assessment?'Route status: '+String(assessment.route_status||'UNKNOWN'):'No stored assessment record.'},
    {item:'Human route review',status:review,detail:j.human_review_rationale||'No human-review rationale recorded.'},
    {item:'Journey approval',status:j.approved_at?'RECORDED':'PENDING',detail:j.approved_at?'Approval timestamp: '+String(j.approved_at):'No approval timestamp recorded.'},
    {item:'Departure-readiness acknowledgement',status:txt(j.departure_readiness_acknowledgement,1200)?'RECORDED':'PENDING',detail:txt(j.departure_readiness_acknowledgement,1200)||'No departure-readiness acknowledgement recorded.'},
    {item:'Assigned mission devices',status:telemetry?.devices?.length?'ASSIGNED':'NOT_ASSIGNED',detail:telemetry?.devices?.length?String(telemetry.devices.length)+' Guardian device(s) assigned directly to this journey.':'No Guardian devices assigned directly to this journey.'},
    {item:'Live device observations',status:telemetry?.status||'UNAVAILABLE',detail:telemetry?.reason||'Freshness is derived from recorded device_locations timestamps.'},
    {item:'Ordered stop coordinates',status:located,detail:(stops||[]).length+' stop record(s); operator confirmation is not GPS proof.'}
  ];
}
function travelReadinessChecklist(journey, readiness) {
  const codes=new Set((readiness?.blockers||[]).map(item=>item.code));
  const counts=readiness?.counts||{};
  const airportService=['airport_arrival','airport_departure','meet_and_greet'].includes(String(journey.service_type||''));
  const docsStatus=Number(counts.document_blocker_count||0)>0?'REVIEW_REQUIRED':
    Number(counts.cleared_document_count||0)>0?'CLEARED':'NOT_SUBMITTED';
  const scheduleConflictCount=Number.isSafeInteger(counts.schedule_conflict_count)?counts.schedule_conflict_count:null;
  const docsDetail=Number(counts.document_blocker_count||0)>0
    ?String(counts.document_blocker_count)+' uploaded document(s) remain unverified, rejected or expire before arrival.'
    :Number(counts.cleared_document_count||0)>0
      ?String(counts.cleared_document_count)+' uploaded document(s) passed evidence and manager review.'
      :'No travel documents uploaded. Confirm any client, carrier or route-specific requirements manually; none are inferred from nationality.';
  return [
    {item:'Principal traveller register',status:Number(counts.principal_traveller_count||0)>=1?'COMPLETE':'PENDING',detail:Number(counts.principal_traveller_count||0)>=1?String(counts.principal_traveller_count)+' principal traveller(s) are registered.':'Register at least one principal traveller before approval.'},
    {item:'Airport flight details',status:!airportService?'NOT_REQUIRED_BY_SERVICE':codes.has('airport_flight_details_incomplete')?'INCOMPLETE':'COMPLETE',detail:!airportService?'The selected service does not require an airport flight segment.':codes.has('airport_flight_details_incomplete')?'Add valid flight legs and link every traveller or use a shared flight segment.':String(counts.flight_segment_count||0)+' flight segment(s) cover the registered travellers.'},
    {item:'Day-by-day travel programme',status:['journey_schedule_missing','journey_schedule_range_invalid','daily_programme_incomplete'].some(code=>codes.has(code))?'INCOMPLETE':'COMPLETE',detail:['journey_schedule_missing','journey_schedule_range_invalid','daily_programme_incomplete'].some(code=>codes.has(code))?'Every local calendar date between planned departure and arrival needs a day with at least one timed activity.':String(counts.timed_activity_count||0)+' timed activities cover '+String(counts.required_programme_day_count||0)+' required local travel date(s).'},
    {item:'Programme activity accountability',status:codes.has('daily_programme_unassigned')?'INCOMPLETE':'COMPLETE',detail:codes.has('daily_programme_unassigned')?'Assign each activity to an active mission team member or an accountable duty role.':'Every timed activity has an accountable assignee or duty role.'},
    {item:'Programme schedule integrity',status:scheduleConflictCount==null?'UNAVAILABLE':scheduleConflictCount>0?'BLOCKED':'CLEAR',detail:scheduleConflictCount==null?'Schedule overlap evaluation was not returned.':scheduleConflictCount>0?String(scheduleConflictCount)+' overlapping traveller or named-operator activity pair(s) must be resolved before approval or departure.':'No exact overlapping traveller or named-operator activity intervals were found.'},
    {item:'Uploaded travel documents',status:docsStatus,detail:docsDetail},
    {item:'Approved mission dossier',status:!journey.mission_dossier_required?'LEGACY_NOT_REQUIRED':codes.has('mission_dossier_not_approved')?'BLOCKED':'APPROVED',detail:!journey.mission_dossier_required?'This existing journey retains its legacy release policy.':codes.has('mission_dossier_not_approved')?'Approve a current Task Order and Mission Brief before proceeding.':'A current mission dossier is approved.'},
    {item:'Travel threat assessment',status:codes.has('mission_threat_assessment_expired')?'REVIEW_REQUIRED':journey.mission_dossier_required?'RECORDED':'NOT_REQUIRED',detail:codes.has('mission_threat_assessment_expired')?'The assessment is incomplete or beyond its review date.':journey.mission_dossier_required?'Threat assessment is carried in the approved mission dossier.':'No new dossier requirement applies.'},
    {item:'Vehicle pre-departure checks',status:codes.has('vehicle_predeparture_inspection_incomplete')||codes.has('mission_vehicle_not_assigned')?'BLOCKED':journey.mission_dossier_required&&journey.transport_mode==='road'?'CHECKED':'NOT_REQUIRED',detail:codes.has('mission_vehicle_not_assigned')?'Assign a vehicle before departure.':codes.has('vehicle_predeparture_inspection_incomplete')?'Every assigned vehicle needs a passing inspection dated for the local departure day.':journey.mission_dossier_required&&journey.transport_mode==='road'?'Assigned vehicle inspections are clear for departure.':'No road vehicle inspection gate applies.'}
  ];
}
function enabledReportSections(profile) {
  const configured=profile?.enabled_sections;
  return Array.isArray(configured)?[...new Set(configured.filter(section=>SECTIONS.includes(section)))]:[...SECTIONS];
}
function reportTravelDossierSections(report, enabled, type) {
  const sections=[];
  const travellers=report.travellers||[], flights=report.flight_segments||[], days=report.daily_programme||[];
  const documents=report.travel_document_status||{};
  const timeLabel=(value,timezone)=>{
    if(!value)return 'time not recorded';
    const date=new Date(value);
    return Number.isFinite(date.getTime())?date.toLocaleString('en-GB',{timeZone:timezone||report.timezone||'Africa/Nairobi',dateStyle:'medium',timeStyle:'short'}):'time unavailable';
  };
  if(enabled.has('traveller_dossier')){
    sections.push({
      title:'Traveller register',
      body:travellers.map(t=>(t.display_name?t.display_name+' · ':'')+(t.traveller_reference||'Traveller reference unavailable')+' — '+(t.traveller_type||'traveller')).join('\n')||'No traveller records are registered.',
    });
  }
  if(enabled.has('flight_segments')){
    sections.push({
      title:'Booked flight segments',
      body:flights.map(f=>{
        const travellerLabel=enabled.has('traveller_dossier')?(f.traveller_display_name||f.traveller_reference):f.traveller_reference;
        const person=travellerLabel?' · '+travellerLabel:' · shared party';
        return 'LEG '+String(f.sequence).padStart(2,'0')+' · '+f.carrier+' '+f.flight_number+person+' · '+f.departure_airport+' → '+f.arrival_airport+' · depart '+timeLabel(f.departure_at,f.departure_timezone)+' ('+f.departure_timezone+') · arrive '+timeLabel(f.arrival_at,f.arrival_timezone)+' ('+f.arrival_timezone+') · '+String(f.status||'unknown').toUpperCase()+' ['+(f.status_source||'source unavailable')+']';
      }).join('\n')||'No structured flight segments are registered.',
    });
  }
  if(enabled.has('daily_programme')){
    const selectedDays=['daily','sitrep'].includes(type)?days.filter(day=>String(day.journey_date).slice(0,10)===String(report.report_date).slice(0,10)):days;
    const dayLines=[];
    for(const day of selectedDays){
      dayLines.push((day.day_title||'Daily movement programme')+' — '+String(day.journey_date).slice(0,10)+' ('+(day.timezone||report.timezone||'timezone unavailable')+')');
      const items=day.items||[];
      if(items.length===0)dayLines.push('  No timed activities recorded.');
      for(const item of items){
        const party=(item.assigned_travellers||[]).map(person=>enabled.has('traveller_dossier')?(person.display_name||person.reference):(person.reference||person.type)).filter(Boolean).join(', ');
        const traveller=party?' · party '+party:' · shared party';
        const role=item.responsible_role?' · accountable role '+item.responsible_role:'';
        const crew=(item.assigned_staff||[]).map(person=>person.user_name+' ('+person.duty_role.replaceAll('_',' ')+')').join(', ');
        const resources=(item.assigned_assets||[]).map(asset=>asset.asset_type==='vehicle'?[asset.registration,asset.make,asset.model].filter(Boolean).join(' '):'Guardian tracking device assigned').join(', ');
        const host=[item.host_name,item.host_organisation].filter(Boolean).join(' · ');
        const place=item.location_label?' · '+item.location_label+(host?' · host '+host:''):'';
        const actual=item.actual_start_at?' · actual start '+timeLabel(item.actual_start_at,day.timezone):'';
        const actualEnd=item.actual_end_at?' · actual end '+timeLabel(item.actual_end_at,day.timezone):'';
        dayLines.push('  '+String(item.sequence).padStart(2,'0')+' · '+timeLabel(item.planned_start_at,day.timezone)+'–'+timeLabel(item.planned_end_at,day.timezone)+' · '+item.title+' ['+item.item_type+'] · '+String(item.execution_status||'planned').toUpperCase()+traveller+role+place+(crew?' · crew '+crew:'')+(resources?' · resources '+resources:'')+(item.expected_outcome?' · outcome '+item.expected_outcome:'')+actual+actualEnd);
      }
    }
    sections.push({
      title:['daily','sitrep'].includes(type)?'Daily movement programme — reporting date':'Day-by-day travel programme and execution',
      body:dayLines.join('\n')||(days.length===0?'No daily programme has been registered.':'No daily programme activity is recorded for '+report.report_date+'.'),
    });
  }
  if(enabled.has('travel_readiness')){
    const readiness=report.travel_readiness||{};
    const blockers=readiness.blockers||[],warnings=readiness.warnings||[];
    sections.push({
      title:'Traveller dossier and release readiness',
      body:['Departure dossier: '+(readiness.ready?'READY':'ACTION REQUIRED'),
        'Travellers: '+(readiness.counts?.traveller_count??travellers.length),
        'Flight segments: '+(readiness.counts?.flight_segment_count??flights.length),
        'Programme days: '+(readiness.counts?.programme_day_count??days.length),
        'Timed activities: '+(readiness.counts?.timed_activity_count??0),
        'Schedule conflicts: '+(Number.isSafeInteger(readiness.counts?.schedule_conflict_count)?readiness.counts.schedule_conflict_count:'Not evaluated'),
        'Blocking items: '+blockers.length,
        ...blockers.map(item=>'BLOCKER — '+item.message),
        ...warnings.map(item=>'REVIEW — '+item.message)].join('\n'),
    });
  }
  if(enabled.has('document_status')){
    sections.push({
      title:'Travel document register — aggregate status',
      body:['Uploaded records: '+(documents.uploaded_count??0),
        'Integrity verified and reviewed: '+(documents.verified_count??0),
        'Pending review: '+(documents.pending_review_count??0),
        'Rejected: '+(documents.rejected_count??0),
        'Expired: '+(documents.expired_count??0),
        'Readiness blockers from uploaded documents: '+(report.travel_readiness?.counts?.document_blocker_count??0),
        'Privacy: document file names, document numbers and file contents are excluded from this report.'].join('\n'),
    });
  }
  if(enabled.has('mission_dossier') && type==='pre_trip_brief') {
    const dossier=report.mission_dossier||{};
    const task=dossier.task_order||{},profile=dossier.mission_profile||{},threat=dossier.threat_assessment||{},comms=dossier.communications_plan||{};
    sections.push({title:'Task order and mission mandate',body:[
      'Task number: '+(task.task_number||'Not recorded'),
      'Agreement: '+(task.agreement_reference||'Not linked'),
      'Task name: '+(task.task_name||'Not recorded'),
      'Service: '+(task.service||'Not recorded'),
      'Task dates: '+(task.proposed_start_date||'Not recorded')+' to '+(task.probable_end_date||'Not recorded'),
      'Scope: '+(task.scope||'Not recorded'),
      'Client point of contact: '+(profile.client_point_of_contact||'Not recorded'),
      'Support type: '+(profile.support_type||'Not recorded'),
      'Task lead reference: '+(profile.task_lead_reference||'Not recorded'),
      'Client acceptance: '+(task.client_acceptance?.status||'PENDING'),
      'Deliverables: '+((task.deliverables||[]).map(item=>item.name+' → '+(item.recipient||'recipient not recorded')+' by '+item.due_local_time).join('; ')||'None recorded'),
    ].join('\n')});
    sections.push({title:'Travel threat assessment',body:[
      'Assessment reference: '+(threat.reference||'Not recorded'),
      'Threat level: '+(threat.level||'UNASSESSED'),
      'Assessed at: '+(threat.assessed_at||'Not recorded'),
      'Review due: '+(threat.review_due_at||'Not recorded'),
      'Assessment: '+(threat.summary||'No assessment narrative recorded'),
      'Principal concerns: '+((threat.concerns||[]).join('; ')||'None recorded'),
      'Recommendations and controls: '+((threat.recommendations||[]).join('; ')||'None recorded'),
      'Sources: '+((threat.sources||[]).map(source=>source.label+(source.observed_at?' ('+source.observed_at+')':'')).join('; ')||'No sources recorded'),
    ].join('\n')});
    const riskRows=threat.risk_register||[];
    sections.push({title:'Evidence-linked risk and treatment register',body:riskRows.map(risk=>[
      risk.reference+' · '+String(risk.category||'other').replaceAll('_',' ').toUpperCase(),
      'Scenario: '+risk.scenario,
      'Area / route: '+(risk.area_or_route||'Not recorded'),
      'Exposed people / assets: '+risk.exposed_parties,
      'Likelihood / impact: '+risk.likelihood+' / '+risk.impact,
      'Inherent assessor rating: '+risk.inherent_level,
      'Existing controls: '+risk.existing_controls,
      'Further treatment: '+risk.further_treatment,
      'Control owner: '+risk.control_owner+' · Status: '+risk.treatment_status,
      'Residual assessor rating: '+risk.residual_level,
      'Evidence: '+risk.evidence_reference,
      'Review trigger: '+risk.review_trigger,
    ].join('\n')).join('\n\n')||'No structured risk and treatment records were included.'});
    const medical=dossier.medical_evacuation_plan||{};
    const providerLine=(label,provider)=>label+': '+(provider?.name||'NOT CONFIGURED')+' — '+(provider?.location||'location not recorded')+
      (provider?.phone?' — '+provider.phone:'')+(provider?.email?' — '+provider.email:'')+
      ' — verified '+(provider?.verified_at||'NOT VERIFIED')+' via '+(provider?.verification_source||'source not recorded')+
      (provider?.coverage_notes?' — '+provider.coverage_notes:'');
    const point=medical.nearest_evacuation_point||{};
    sections.push({title:'Medical and evacuation arrangements',body:[
      providerLine('Primary medical provider',medical.primary_provider),
      providerLine('Alternative medical provider',medical.alternative_provider),
      providerLine('Air-ambulance provider',medical.air_ambulance_provider),
      'Nearest suitable destination: '+(point.name||'NOT CONFIGURED')+' ('+(point.kind||'type unavailable')+') — '+(point.location||'location not recorded')+
        ' — verified '+(point.verified_at||'NOT VERIFIED')+' via '+(point.verification_source||'source not recorded'),
      'Casualty response coordination: '+(medical.response_notes||'Not recorded'),
      'Traveller diagnoses, medication and medical history are not included in this operational plan.',
    ].join('\n')});
    sections.push({title:'Key locations and emergency contacts',body:[
      ...(report.key_locations||[]).map(location=>location.kind.toUpperCase()+' — '+location.name+' — '+location.address+(location.phone?' — '+location.phone:'')+(location.verification_source?' — verified via '+location.verification_source:'')),
      ...(report.emergency_contacts||[]).map(contact=>'CONTACT — '+contact.role+' — '+contact.name+' — '+contact.phone+(contact.email?' — '+contact.email:'')+(contact.coverage_hours?' — '+contact.coverage_hours:'')),
      'Communications: '+(comms.primary_method||'Not recorded')+'; itinerary update '+(comms.itinerary_update_time||'18:00')+'; daily report '+(comms.daily_report_time||'20:00'),
    ].join('\n')||'No verified key locations or emergency contacts recorded.'});
    if((report.vehicle_inspections||[]).length)sections.push({title:'Vehicle inspection record',body:report.vehicle_inspections.map(item=>(item.registration||'Vehicle')+' — '+item.inspection_date+' — '+item.result+' — checked '+(item.checked_at||'time unavailable')).join('\n')});
  }
  if(['daily','sitrep'].includes(type) && enabled.has('mission_dossier') && report.mission_dossier) {
    const threat=report.mission_dossier.threat_assessment||{};
    sections.push({title:'Mission risk posture and future intentions',body:[
      'Threat level: '+(threat.level||'NOT_RECORDED'),
      'Assessment reference: '+(threat.reference||'Not recorded'),
      'Last assessed: '+(threat.assessed_at||'Not recorded'),
      'Review due: '+(threat.review_due_at||'Not recorded'),
      'Current assessment summary: '+(threat.summary||'No assessment summary recorded'),
      'Future intentions: '+(report.mission_dossier.future_intentions||'Not recorded'),
      'Restricted mission contacts and exact key-location details are held in the controlled pre-trip dossier and are not repeated in routine daily/client reporting.',
    ].join('\n')});
  }
  if(['daily','sitrep'].includes(type)) {
    const incidents=(report.incidents||[]).filter(item=>item.status!=='CLOSED');
    sections.push({title:'Incident and situation updates',body:incidents.map(item=>[
      item.incident_ref+' — '+item.incident_type+' — '+item.severity+' — '+item.status,
      ...(item.updates||[]).map(update=>(update.created_at||'time unavailable')+' '+update.update_type+': '+update.narrative),
      ...(item.command_events||[]).map(event=>(event.occurred_at||'time unavailable')+' '+event.event_type+
        (event.recipient_role?' · recipient role '+event.recipient_role:'')+
        (event.contact_method?' · method '+event.contact_method:'')+
        (event.decision_owner_role?' · decision owner '+event.decision_owner_role:'')+
        (event.destination_type?' · destination type '+event.destination_type:'')+
        ': '+event.note),
    ].join('\n')).join('\n\n')||'No open incident records were returned in this reporting snapshot.'});
  }
  return sections;
}

function reportFocusSections(report) {
  const j=report.journey||{},s=report.summary||{},type=report.report_type;
  const enabled=new Set(enabledReportSections(report.client_profile||{}));
  const travelSections=reportTravelDossierSections(report,enabled,type);
  if(type==='pre_trip_brief')return [
    {title:'Pre-trip readiness evidence',body:(report.pre_trip_readiness||[]).map(x=>x.item+': '+x.status+' — '+x.detail).join('\n')||'No route/stops readiness evidence was returned.'},
    {title:'Handling and distribution',body:'CONTROLLED INTERNAL DISTRIBUTION. This operational brief contains mission-specific threat, location, movement and emergency-contact information. Do not circulate externally without approval by the responsible authorised manager under the client agreement.'},
    ...travelSections,
  ];
  if(type==='daily') {
    const lines=[];
    if(enabled.has('summary'))lines.push('Lifecycle status: '+(j.status||'UNAVAILABLE'),'Generated at: '+(report.generated_at||'not recorded'));
    if(enabled.has('stops'))lines.push('Recorded stops: '+(s.stop_count??0),'Reached stops: '+(s.reached_stops??0),'Outstanding planned stops: '+(s.pending_stops??0));
    if(enabled.has('operational_events'))lines.push('Operational events in snapshot: '+(s.event_count??0));
    if(enabled.has('route_assessment'))lines.push('Route Safety gate: '+(s.safety_gate||'UNAVAILABLE'));
    if(report.mission_dossier?.future_intentions)lines.push('Future intentions: '+report.mission_dossier.future_intentions);
    lines.push('Open incidents: '+(s.open_incident_count??0));
    if(report.daily_task_report) lines.push('Approved Daily Task Report: '+report.daily_task_report.report_reference+' · Day '+report.daily_task_report.day_number+' · Revision '+report.daily_task_report.revision);
    if(enabled.has('telemetry_snapshot'))lines.push('Live device-evidence status: '+(s.telemetry_status||'UNAVAILABLE'));
    const dailySections=lines.length?[{title:'Daily movement summary',body:lines.join('\n')}]:[];
    if(report.daily_task_report) {
      const dtr=report.daily_task_report;
      dailySections.push({title:'Daily Task Report — '+dtr.report_reference,body:[
        'Report date: '+dtr.report_date,'Day number: '+dtr.day_number,'Revision: '+dtr.revision,
        'Approval: '+dtr.status+' · '+(dtr.approved_at||'approval time unavailable'),
        'Task update / actual activities:',dtr.task_update,
        'Issues / delays / exceptions:',dtr.issues||'None recorded.',
        'Future intentions:',dtr.future_intentions,
        'Threat posture commentary:',dtr.threat_posture||'No additional commentary recorded.',
      ].join('\n')});
      const activityLog=Array.isArray(dtr.activity_log)?dtr.activity_log:[];
      dailySections.push({
        title:'Daily Activity Diary — INTERNAL OPERATIONS',
        body:activityLog.length?activityLog.map(entry=>[
          (entry.event_time||'Time not recorded')+(entry.end_time?'–'+entry.end_time:'')+' · '+(entry.location||'Location not recorded')+(entry.source_type==='PROGRAMME_EXECUTION'?' · linked programme execution':' · operator-entered'),
          entry.details,
          entry.remarks?'Remarks: '+entry.remarks:null,
          entry.party_size!=null?'Party size: '+entry.party_size:null,
          entry.party_reference?'Party reference: '+entry.party_reference:null,
        ].filter(Boolean).join(' — ')).join('\n'):'No activity diary entries were recorded in this approved revision.',
      });
    }
    return [...dailySections,...travelSections];
  }
  if(type==='sitrep') {
    const lines=[],e=report.situation?.last_event||(report.events||[])[0];
    if(enabled.has('summary'))lines.push('Current lifecycle state: '+(j.status||'UNAVAILABLE'));
    if(enabled.has('route_assessment'))lines.push('Route status / safety gate: '+((report.route_assessment||{}).route_status||'UNAVAILABLE')+' / '+(s.safety_gate||'UNAVAILABLE'));
    if(enabled.has('telemetry_snapshot'))lines.push('Telemetry state: '+(report.telemetry_snapshot?.status||'UNAVAILABLE')+'; latest observed timestamp: '+(report.telemetry_snapshot?.observed_at||'not recorded'));
    if(enabled.has('stops'))lines.push('Outstanding planned stops: '+(s.pending_stops??0));
    if(enabled.has('operational_events'))lines.push('Most recent recorded event: '+(e?(e.created_at||'time not recorded')+' — '+(e.event_type||'event')+' — '+(e.summary||'no summary')+' ['+(e.source||'source unknown')+']':'No journey event is recorded in the snapshot'));
    lines.push('Open incidents: '+(s.open_incident_count??0));
    if(report.mission_dossier?.future_intentions)lines.push('Future intentions: '+report.mission_dossier.future_intentions);
    return [...(lines.length?[{title:'Current situation',body:lines.join('\n')}]:[]),...travelSections];
  }
  if(type==='change_notice') {
    const changes=report.change_events||[];
    return [{title:'Recorded change activity',body:['Total recorded change events: '+(report.summary?.change_event_count??0),'Change events included in this snapshot: '+(report.summary?.change_event_count_included??changes.length),'Change-event list truncated: '+(report.summary?.change_events_truncated?'YES':'NO'),...(changes.length?changes.slice(0,80).map(e=>(e.created_at||'time not recorded')+' — '+e.event_type+' — '+e.summary+' ['+(e.source||'source unknown')+']'):['No route, approval, lifecycle or stop-change event was found in the stored journey event window.']),'','This notice reports recorded event activity only. It does not infer an unrecorded before/after route difference.'].join('\n')}];
  }
  if(type==='closeout'||type==='final') {
    const c=report.closeout_evidence||{};
    const closeout=[{title:'Completion and closeout evidence',body:['Lifecycle status: '+(j.status||'UNAVAILABLE'),'Closeout state: '+(j.status==='closed'?'CLOSED':'NOT CLOSED'),'Closed at: '+(c.closed_at||'not recorded'),'Arrival verification source: '+(c.arrival_verification_source||'UNAVAILABLE'),'Evidence class: '+(c.evidence_class||'UNAVAILABLE'),'GPS proof: '+(c.gps_verified?'EXPLICITLY RECORDED':'NOT CLAIMED'),'Supervisor arrival note: '+(c.arrival_verification_note||'not recorded'),'Reached stops: '+(s.reached_stops??0),'Skipped stops: '+(s.skipped_stops??0),'Outstanding planned stops: '+(s.pending_stops??0)].join('\n')}];
    return [...closeout,...travelSections];
  }
  if(type==='itinerary') {
    const lines=[];
    if(enabled.has('route_assessment')) {
      lines.push('Route status: '+((report.route_assessment||{}).route_status||'UNAVAILABLE'));
      lines.push('Route Safety gate: '+(s.safety_gate||'UNAVAILABLE'));
    }
    if(enabled.has('itinerary')) {
      lines.push('Stored route points: '+((report.itinerary||[]).length));
      lines.push('Geometry source: '+(report.provenance?.planned_itinerary||'UNAVAILABLE'));
    }
    if(enabled.has('stops'))lines.push('Ordered stops: '+((report.stops||[]).length));
    return [...(lines.length?[{title:'Itinerary evidence status',body:lines.join('\n')}]:[]),...travelSections];
  }
  return travelSections;
}

function managementSummaryCounts(journeys,aggregate,statusCounts,recentEventCount,recentEventsIncluded=recentEventCount) {
  const telemetryCounts={LIVE:0,DELAYED:0,STALE:0,UNAVAILABLE:0};
  (journeys||[]).forEach(j=>{const k=telemetryCounts[j.telemetry_status]!=null?j.telemetry_status:'UNAVAILABLE';telemetryCounts[k]++;});
  const a=aggregate||{};
  return {total_journeys:Number(a.total_journeys||0),open_journeys:Number(a.open_journeys||0),active_controlled_journeys:Number(a.active_controlled_journeys||0),planning_queue:Number(a.planning_queue||0),approval_queue:Number(a.approval_queue||0),paused_exception_or_hold:Number(a.paused_exception_or_hold||0),arrival_pending_verification:Number(a.arrival_pending_verification||0),overdue_journeys:Number(a.overdue_journeys||0),route_review_required:Number(a.route_review_required||0),status_counts:statusCounts||{},recent_events_last_24h:Number(recentEventCount||0),recent_events_included:Number(recentEventsIncluded||0),recent_events_truncated:Number(recentEventsIncluded||0)<Number(recentEventCount||0),telemetry_status_counts:telemetryCounts,telemetry_journey_sample_count:(journeys||[]).length};
}
function reportDossierView(type,dossier,revisionRecord) {
  if(!dossier)return null;
  const revisionMeta={revision:revisionRecord?.revision||null,approved_at:revisionRecord?.approved_at||null};
  if(type==='pre_trip_brief')return {...dossier,...revisionMeta,distribution_classification:'INTERNAL_OPERATIONS',handling_notice:'CONTROLLED INTERNAL DISTRIBUTION. This brief contains mission-specific threat, location, movement and emergency-contact information. External release requires approval by the responsible authorised manager under the client agreement.'};
  if(['daily','sitrep'].includes(type)) {
    const threat=dossier.threat_assessment||{},comms=dossier.communications_plan||{};
    return {
      future_intentions:dossier.future_intentions||null,
      threat_assessment:{
        reference:threat.reference||null,level:threat.level||null,
        assessed_at:threat.assessed_at||null,review_due_at:threat.review_due_at||null,
        summary:threat.summary||null,
      },
      communications_plan:{
        itinerary_update_time:comms.itinerary_update_time||null,
        daily_report_time:comms.daily_report_time||null,
      },
      ...revisionMeta,
    };
  }
  return null;
}

function reportTimezoneForJourney(journey,profileTimezone,hasApprovedDossier=Boolean(journey?.mission_dossier)) {
  const fallback=profileTimezone||'Africa/Nairobi';
  return hasApprovedDossier
    ? (journey?.timezone||fallback)
    : (profileTimezone||journey?.timezone||fallback);
}

async function reportSnapshot(db,org,j,type,date) {
  const [stops,eventRecords,profile,telemetry]=await Promise.all([
    stopsFor(db,org,j.id),eventsForReport(db,org,j.id,500),
    j.client_id?db('SELECT report_timezone,report_template FROM sjm_client_profiles WHERE org_id=$1 AND client_id=$2 LIMIT 1',[org,j.client_id]):Promise.resolve({rows:[]}),
    telemetryFor(db,org,j),
  ]);
  const p=profile.rows[0]||{},template=normaliseReportTemplate(p.report_template),includeTravellerNames=template.sections.includes('traveller_dossier'),travellerNameSql=includeTravellerNames?"concat_ws(' ',t.title,t.given_name,t.middle_name,t.family_name)":"NULL::text",assessment=parseJson(j.route_assessment,null),events=eventRecords.rows,changes=changeEventsFor(events);
  const pendingStops=stops.filter(s=>s.stop_status==='planned').length,reachedStops=stops.filter(s=>s.stop_status==='reached').length,skippedStops=stops.filter(s=>s.stop_status==='skipped').length;
  const [travelReadiness,travellerRows,flightRows,dayRows,itemRows,documentRows,dossierRows,inspectionRows,incidentRows,dailyTaskReportRows]=await Promise.all([
    loadTravelReadiness(db,j,'departure'),
    db('SELECT id,traveller_reference,traveller_type,'+travellerNameSql+' AS display_name FROM sjm_travellers WHERE org_id=$1 AND journey_id=$2 AND deleted_at IS NULL ORDER BY created_at,id',[org,j.id]),
    db(
      'SELECT f.sequence,f.traveller_id,t.traveller_reference,t.traveller_type,'+travellerNameSql+' AS traveller_display_name,f.carrier,f.flight_number,f.departure_airport,f.departure_airport_name,f.departure_at,f.departure_timezone,f.arrival_airport,f.arrival_airport_name,f.arrival_at,f.arrival_timezone,f.status,f.status_source,f.status_observed_at '+
      'FROM sjm_flight_segments f LEFT JOIN sjm_travellers t ON t.id=f.traveller_id AND t.org_id=f.org_id AND t.journey_id=f.journey_id AND t.deleted_at IS NULL '+
      'WHERE f.org_id=$1 AND f.journey_id=$2 AND f.deleted_at IS NULL ORDER BY f.sequence,f.id',[org,j.id]),
    db('SELECT id,journey_date,timezone,day_title,briefing,operational_notes FROM sjm_itinerary_days WHERE org_id=$1 AND journey_id=$2 AND deleted_at IS NULL ORDER BY journey_date,id',[org,j.id]),
    db(
      'SELECT i.id,i.day_id,i.sequence,i.item_type,i.title,i.description,i.location_label,i.planned_start_at,i.planned_end_at,i.execution_status,i.actual_start_at,i.actual_end_at,i.traveller_id,t.traveller_reference,t.traveller_type,'+travellerNameSql+' AS traveller_display_name,i.responsible_user_id,i.responsible_role,i.host_name,i.host_organisation,i.expected_outcome '+
      'FROM sjm_itinerary_items i LEFT JOIN sjm_travellers t ON t.id=i.traveller_id AND t.org_id=i.org_id AND t.journey_id=i.journey_id AND t.deleted_at IS NULL '+
      'WHERE i.org_id=$1 AND i.journey_id=$2 AND i.deleted_at IS NULL ORDER BY i.day_id,i.planned_start_at,i.sequence,i.id',[org,j.id]),
    db(
      "SELECT COUNT(*)::int AS uploaded_count,COUNT(*) FILTER (WHERE d.review_status='VERIFIED' AND e.status='VERIFIED')::int AS verified_count,COUNT(*) FILTER (WHERE d.review_status='PENDING_REVIEW')::int AS pending_review_count,COUNT(*) FILTER (WHERE d.review_status='REJECTED')::int AS rejected_count,COUNT(*) FILTER (WHERE d.expiry_date<CURRENT_DATE OR d.review_status='EXPIRED')::int AS expired_count FROM sjm_travel_documents d JOIN sjm_evidence e ON e.id=d.evidence_id AND e.org_id=d.org_id AND e.journey_id=d.journey_id WHERE d.org_id=$1 AND d.journey_id=$2 AND d.deleted_at IS NULL AND e.deleted_at IS NULL",
      [org,j.id],
    ),
    db("SELECT revision,approved_at,dossier FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 AND status='APPROVED' ORDER BY revision DESC LIMIT 1",[org,j.id]),
    db("SELECT i.vehicle_id,v.registration,i.inspection_date::text AS inspection_date,i.result,i.checked_at FROM sjm_vehicle_inspections i JOIN vehicles v ON v.id=i.vehicle_id AND v.org_id=i.org_id WHERE i.org_id=$1 AND i.journey_id=$2 ORDER BY i.inspection_date DESC,i.checked_at DESC LIMIT 30",[org,j.id]),
    db("SELECT i.id,i.incident_ref,i.incident_type,i.severity,i.status,i.title,i.occurred_at,i.location_label,i.created_at,COALESCE((SELECT jsonb_agg(jsonb_build_object('update_type',u.update_type,'narrative',u.narrative,'current_situation',u.current_situation,'actions_recorded',u.actions_recorded,'assistance_required',u.assistance_required,'next_update_at',u.next_update_at,'status_after_update',u.status_after_update,'created_at',u.created_at) ORDER BY u.created_at DESC) FROM (SELECT * FROM sjm_incident_updates WHERE org_id=i.org_id AND journey_id=i.journey_id AND incident_id=i.id ORDER BY created_at DESC LIMIT 20) u),'[]'::jsonb) AS updates,COALESCE((SELECT jsonb_agg(jsonb_build_object('event_type',e.event_type,'recipient_role',e.recipient_role,'contact_method',e.contact_method,'decision_owner_role',e.decision_owner_role,'decision_summary',e.decision_summary,'destination_type',e.destination_type,'occurred_at',e.occurred_at,'note',e.note) ORDER BY e.occurred_at DESC) FROM (SELECT * FROM sjm_incident_command_events WHERE org_id=i.org_id AND journey_id=i.journey_id AND incident_id=i.id ORDER BY occurred_at DESC LIMIT 80) e),'[]'::jsonb) AS command_events FROM sjm_operational_incidents i WHERE i.org_id=$1 AND i.journey_id=$2 ORDER BY i.created_at DESC LIMIT 50",[org,j.id]),
    db("SELECT report_date::text AS report_date,revision,day_number,report_reference,activity_log,task_update,issues,future_intentions,threat_posture,status,approved_by,approved_at FROM sjm_daily_report_revisions WHERE org_id=$1 AND journey_id=$2 AND report_date=$3::date AND status='APPROVED' ORDER BY revision DESC LIMIT 1",[org,j.id,date]),
  ]);
  const reportItemIds=itemRows.rows.map(item=>item.id);
  const [travellerAllocations,staffAllocations,assetAllocations]=reportItemIds.length
    ? await Promise.all([
        db("SELECT a.item_id,t.id AS traveller_id,t.traveller_reference,t.traveller_type,"+travellerNameSql+" AS display_name,a.sort_order FROM sjm_itinerary_item_travellers a JOIN sjm_travellers t ON t.id=a.traveller_id AND t.org_id=a.org_id AND t.journey_id=a.journey_id AND t.deleted_at IS NULL WHERE a.org_id=$1 AND a.journey_id=$2 AND a.item_id=ANY($3::uuid[]) AND a.removed_at IS NULL ORDER BY a.item_id,a.sort_order,a.id",[org,j.id,reportItemIds]),
        db("SELECT a.item_id,a.user_id,a.assignment_role AS duty_role,u.name AS user_name,a.sort_order FROM sjm_itinerary_item_staff a JOIN users u ON u.id=a.user_id AND u.org_id=a.org_id AND u.deleted_at IS NULL AND u.status='active' JOIN sjm_journey_participants p ON p.org_id=a.org_id AND p.journey_id=a.journey_id AND p.user_id=a.user_id AND p.duty_role=a.assignment_role AND p.removed_at IS NULL WHERE a.org_id=$1 AND a.journey_id=$2 AND a.item_id=ANY($3::uuid[]) AND a.removed_at IS NULL ORDER BY a.item_id,a.sort_order,a.id",[org,j.id,reportItemIds]),
        db("SELECT a.item_id,a.asset_type,a.assignment_role,v.registration,v.make,v.model FROM sjm_itinerary_item_assets a JOIN sjm_journey_assets j ON j.id=a.journey_asset_id AND j.org_id=a.org_id AND j.journey_id=a.journey_id AND j.removed_at IS NULL LEFT JOIN vehicles v ON v.id=j.vehicle_id AND v.org_id=j.org_id AND v.deleted_at IS NULL WHERE a.org_id=$1 AND a.journey_id=$2 AND a.item_id=ANY($3::uuid[]) AND a.removed_at IS NULL ORDER BY a.item_id,a.sort_order,a.id",[org,j.id,reportItemIds]),
      ])
    : [{rows:[]},{rows:[]},{rows:[]}];
  const travellersByItem=new Map(),staffByItem=new Map(),assetsByItem=new Map();
  for(const allocation of travellerAllocations.rows){const list=travellersByItem.get(allocation.item_id)||[];list.push({id:allocation.traveller_id,reference:allocation.traveller_reference,type:allocation.traveller_type,display_name:allocation.display_name});travellersByItem.set(allocation.item_id,list);}
  for(const allocation of staffAllocations.rows){const list=staffByItem.get(allocation.item_id)||[];list.push({user_id:allocation.user_id,duty_role:allocation.duty_role,user_name:allocation.user_name});staffByItem.set(allocation.item_id,list);}
  for(const allocation of assetAllocations.rows){const list=assetsByItem.get(allocation.item_id)||[];list.push({asset_type:allocation.asset_type,role:allocation.assignment_role,registration:allocation.registration,make:allocation.make,model:allocation.model});assetsByItem.set(allocation.item_id,list);}
  const itemsByDay=new Map();
  for(const item of itemRows.rows){
    const assignedTravellers=travellersByItem.get(item.id)|| (item.traveller_id?[{id:item.traveller_id,reference:item.traveller_reference,type:item.traveller_type,display_name:item.traveller_display_name}]:[]);
    const assignedStaff=staffByItem.get(item.id)||[];
    const assignedAssets=assetsByItem.get(item.id)||[];
    const list=itemsByDay.get(item.day_id)||[];
    list.push({...item,assigned_travellers:assignedTravellers,assigned_staff:assignedStaff,assigned_assets:assignedAssets});
    itemsByDay.set(item.day_id,list);
  }
  const dailyProgramme=dayRows.rows.map(day=>({...day,items:itemsByDay.get(day.id)||[]}));
  const travelDocumentStatus=documentRows.rows[0]||{uploaded_count:0,verified_count:0,pending_review_count:0,rejected_count:0,expired_count:0};
  const missionDossierRecord=dossierRows.rows[0]||null,missionDossier=missionDossierRecord?.dossier||null;
  const vehicleInspections=inspectionRows.rows,incidents=incidentRows.rows;
  const dailyTaskReport=dailyTaskReportRows.rows[0]||null;
  const openIncidentCount=incidents.filter(item=>!['RESOLVED','CLOSED'].includes(item.status)).length;
  const title=REPORT_TITLES[type]||'Secure Journey Management Report';
  const closeoutEvidence={closed_at:j.closed_at||null,arrival_verification_source:j.arrival_verification_source||null,arrival_verification_note:j.arrival_verification_note||null,gps_verified:j.arrival_verification_source==='gps',evidence_class:j.arrival_verification_source==='supervisor_attestation'?'SUPERVISOR_ATTESTED_NOT_GPS':j.arrival_verification_source?'SOURCE_RECORDED':'UNAVAILABLE'};
  return {
    schema_version:'sonalit.sjm.report.v3',report_type:type,report_title:title,report_date:date,generated_at:new Date().toISOString(),
    timezone:reportTimezoneForJourney(j,p.report_timezone,Boolean(missionDossierRecord)),
    client_profile:{client_id:j.client_id,client_name:j.client_name||null,template_title:template.title||DEFAULT_TEMPLATE.title,enabled_sections:Array.isArray(template.sections)?template.sections.filter(x=>SECTIONS.includes(x)):SECTIONS},
    journey:{id:j.id,reference:j.reference,title:j.title,purpose:j.purpose,status:j.status,transport_mode:j.transport_mode,service_type:j.service_type||'executive_transfer',airport_code:j.airport_code||null,terminal:j.terminal||null,airline:j.airline||null,flight_number:j.flight_number||null,flight_scheduled_at:j.flight_scheduled_at||null,flight_status:j.flight_status||'unknown',flight_status_source:j.flight_status_source||'not_recorded',flight_status_observed_at:j.flight_status_observed_at||null,client_id:j.client_id,origin_label:j.origin_label,origin_lat:j.origin_lat,origin_lng:j.origin_lng,destination_label:j.destination_label,destination_lat:j.destination_lat,destination_lng:j.destination_lng,planned_departure_at:j.planned_departure_at,planned_arrival_at:j.planned_arrival_at,client_name:j.client_name||null,created_at:j.created_at,approved_at:j.approved_at,started_at:j.started_at,completed_at:j.completed_at,closed_at:j.closed_at,paused_at:j.paused_at,exception_at:j.exception_at,departure_readiness_acknowledgement:j.departure_readiness_acknowledgement||null,human_review_decision:j.human_review_decision||null,human_review_rationale:j.human_review_rationale||null,risk_acknowledgement:j.risk_acknowledgement||null,arrival_verification_source:j.arrival_verification_source||null,arrival_verification_note:j.arrival_verification_note||null},
    summary:{stop_count:stops.length,reached_stops:reachedStops,skipped_stops:skippedStops,pending_stops:pendingStops,event_count:eventRecords.total,event_count_included:events.length,events_truncated:eventRecords.total>events.length,change_event_count:eventRecords.totalChanges,change_event_count_included:changes.length,change_events_truncated:eventRecords.totalChanges>changes.length,route_assessment_available:Boolean(assessment),safety_gate:assessment?.safety_gate||'UNAVAILABLE',telemetry_status:telemetry.status,traveller_count:travellerRows.rows.length,flight_segment_count:flightRows.rows.length,programme_day_count:dailyProgramme.length,timed_activity_count:itemRows.rows.length,mission_dossier_revision:missionDossierRecord?.revision||null,vehicle_inspection_count:vehicleInspections.length,incident_count:incidents.length,open_incident_count:openIncidentCount,daily_task_report_revision:dailyTaskReport?.revision||null},
    itinerary:parseJson(j.planned_route,[]),stops,events,change_events:changes,route_assessment:assessment,telemetry_snapshot:telemetry,
    travellers:travellerRows.rows,flight_segments:flightRows.rows,daily_programme:dailyProgramme,travel_readiness:travelReadiness,travel_document_status:travelDocumentStatus,
    mission_dossier:reportDossierView(type,missionDossier,missionDossierRecord),
    key_locations:type==='pre_trip_brief'?(missionDossier?.key_locations||[]):[],
    emergency_contacts:type==='pre_trip_brief'?(missionDossier?.emergency_contacts||[]):[],
    vehicle_inspections:type==='pre_trip_brief'?vehicleInspections:[],
    incidents:['daily','sitrep','closeout','final'].includes(type)?incidents:[],
    daily_task_report:type==='daily'?dailyTaskReport:null,
    pre_trip_readiness:[
      ...readinessChecklist(j,stops,assessment,telemetry),
      ...travelReadinessChecklist(j,travelReadiness),
      ...(type==='pre_trip_brief'&&j.mission_dossier_required===true?[{
        item:'Medical and evacuation arrangements',
        status:missionDossier?.medical_evacuation_plan?.primary_provider&&missionDossier?.medical_evacuation_plan?.alternative_provider&&missionDossier?.medical_evacuation_plan?.air_ambulance_provider&&missionDossier?.medical_evacuation_plan?.nearest_evacuation_point?'READY':'BLOCKED',
        detail:'Primary and alternative providers, air-ambulance arrangement, nearest suitable destination and SOC escalation must be verified in the approved mission dossier.',
      }]:[]),
    ],
    situation:{last_event:events[0]||null,open_stops:pendingStops,telemetry_status:telemetry.status},
    closeout_evidence:closeoutEvidence,
    provenance:{planned_itinerary:'SJM journey and ordered stop records',route_assessment:assessment?'Stored Sonalit Route Safety assessment':'UNAVAILABLE',telemetry:'Latest device_locations fixes associated with directly assigned Guardian devices; not a route prediction',stop_confirmation:'Operator confirmation is not represented as GPS-derived proof',travellers:includeTravellerNames?'SJM traveller display names included because the client selected the traveller register section; contact, date of birth, emergency contact and document contents excluded':'SJM traveller reference and relationship only; personal details excluded',flight_segments:'SJM structured flight register; booking references and operator status notes excluded',daily_programme:'Dated SJM activities with linked traveller-party, active crew-role and journey-asset allocations; internal instructions, precise coordinates and execution notes excluded',travel_documents:'Aggregate status counts only; file names and document contents excluded',travel_readiness:'Server-evaluated SJM release checks and warnings',future_telemetry_timestamps:'Future-dated fixes are UNAVAILABLE and never treated as LIVE',fabricated_data_used:false},
  };
}

function renderPdf(doc,r) {
  const j=r.journey||{},profile=r.client_profile||{},type=r.report_type||'daily',title=r.report_title||REPORT_TITLES[type]||profile.template_title||DEFAULT_TEMPLATE.title;
  doc.rect(0,0,595,88).fill('#0b132b');
  doc.fillColor('#39ff88').font('Helvetica-Bold').fontSize(9).text('SONALIT  /  XD LIVE SURVEILLANCE',42,19);
  doc.fillColor('#ffffff').fontSize(16).text(title,42,35,{width:510});
  doc.fillColor('#cbd5e1').font('Helvetica').fontSize(7).text('Client template: '+(profile.template_title||DEFAULT_TEMPLATE.title),42,67,{width:510});
  doc.fillColor('#64748b').font('Helvetica').fontSize(9).text('Reference: '+(j.reference||(type==='management_summary'?'TENANT PORTFOLIO':'—'))+'   |   Type: '+String(type).toUpperCase(),42,105);
  doc.text('Reporting date: '+(r.report_date||'—')+'   |   Timezone: '+(r.timezone||'Africa/Nairobi'),42,119);
  doc.moveDown(3);
  const section=(name,body)=>{if(doc.y>710)doc.addPage();doc.fillColor('#0b132b').font('Helvetica-Bold').fontSize(11).text(name.toUpperCase(),42,doc.y);doc.moveDown(.45);doc.fillColor('#334155').font('Helvetica').fontSize(9).text(body||'No recorded data.',{width:510,lineGap:3});doc.moveDown(.9);};
  const evidenceNote=()=>{if(doc.y>700)doc.addPage();doc.moveDown(.5);doc.fillColor('#64748b').font('Helvetica').fontSize(7).text('Evidence note: PLANNED, ANALYSED, OBSERVED and OPERATOR_CONFIRMED data are separated. Operator confirmation is not GPS proof. Future-dated device fixes are not treated as LIVE.',42,doc.y,{width:510});};
  const drawTable=(name,headers,rows,widths)=>{
    if(!rows.length){section(name,'No recorded rows.');return;}
    if(doc.y>705)doc.addPage();
    doc.fillColor('#0b132b').font('Helvetica-Bold').fontSize(10).text(name,42,doc.y,{width:510});
    doc.moveDown(.45);
    let y=doc.y;
    const pageBottom=()=>doc.page.height-40;
    const drawRow=(cells,isHeader=false)=>{
      const fontSize=isHeader?7:7.2;
      const values=headers.map((_,index)=>String(cells[index]??'—'));
      doc.font(isHeader?'Helvetica-Bold':'Helvetica').fontSize(fontSize);
      const heights=values.map((value,index)=>doc.heightOfString(value,{width:widths[index]-10,fontSize,lineGap:1}));
      const height=Math.max(18,...heights)+9;
      if(y+height>pageBottom()&&!isHeader){
        doc.addPage();y=doc.y;
        drawRow(headers,true);
        return drawRow(cells,false);
      }
      let x=42;
      for(let index=0;index<values.length;index++){
        const width=widths[index];
        doc.lineWidth(0.45).rect(x,y,width,height).fillAndStroke(isHeader?'#0b132b':'#f8fafc',isHeader?'#0b132b':'#cbd5e1');
        doc.fillColor(isHeader?'#ffffff':'#1e293b').font(isHeader?'Helvetica-Bold':'Helvetica').fontSize(fontSize)
          .text(values[index],x+5,y+4,{width:width-10,height:height-8,lineGap:1});
        x+=width;
      }
      y+=height;
    };
    drawRow(headers,true);
    for(const entry of rows)drawRow(entry,false);
    doc.y=y+9;
  };
  const localClock=(value,zone)=>{
    if(!value)return '—';
    const date=new Date(value);
    if(!Number.isFinite(date.getTime()))return '—';
    return date.toLocaleTimeString('en-GB',{timeZone:zone||r.timezone||'Africa/Nairobi',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  };
  const movementParty=(item,includeNames)=>{
    const people=item.assigned_travellers||[];
    if(!people.length)return 'Shared / not specified';
    return people.map(person=>(includeNames&&person.display_name)||person.reference||person.type||'Traveller').filter(Boolean).join(', ');
  };
  if(type==='management_summary') {
    const s=r.summary||{},counts=s.status_counts||{},scope=r.data_scope||{};
    section('Portfolio overview',['Tenant-scoped journeys: '+(s.total_journeys??0),'Open journeys: '+(s.open_journeys??0),'Active / controlled movements: '+(s.active_controlled_journeys??0),'Planning queue: '+(s.planning_queue??0),'Awaiting approval: '+(s.approval_queue??0),'Paused / exception / on hold: '+(s.paused_exception_or_hold??0),'Awaiting arrival verification: '+(s.arrival_pending_verification??0),'Overdue planned arrivals: '+(s.overdue_journeys??0),'Route review required: '+(s.route_review_required??0),'Recorded events in preceding 24 hours: '+(s.recent_events_last_24h??0),'Event rows included in snapshot: '+(s.recent_events_included??0),'Event list truncated: '+(s.recent_events_truncated?'YES — capped at 250 rows':'NO')].join('\n'));
    section('Journey status distribution',Object.entries(counts).filter(([,n])=>Number(n)>0).map(([k,n])=>k+': '+n).join('\n')||'No journeys are recorded in this tenant.');
    const attention=(r.journeys||[]).filter(x=>x.overdue||x.route_review_required||['paused','exception','on_hold','arrival_pending_verification'].includes(x.status));
    section('Attention queue',attention.slice(0,100).map(x=>x.reference+' — '+x.status+' — '+x.origin_label+' to '+x.destination_label+' — client '+(x.client_name||'not linked')+' — route gate '+x.safety_gate+' — telemetry '+x.telemetry_status+(x.overdue?' — OVERDUE':'')).join('\n')||'No attention items were found in the included journey register.');
    section('Journey register',['Showing '+(r.journeys||[]).length+' of '+(scope.total_journeys??(r.journeys||[]).length)+' tenant journeys.',(r.journeys||[]).slice(0,100).map(x=>x.reference+' — '+x.status+' — '+x.origin_label+' to '+x.destination_label+' — client '+(x.client_name||'not linked')+' — planned arrival '+(x.planned_arrival_at||'not recorded')+' — route '+x.route_status+'/'+x.safety_gate+' — telemetry '+x.telemetry_status).join('\n'),scope.journey_register_complete?'Journey register is complete.':'Journey register is capped; the snapshot records exact tenant totals and exportable rows.'].filter(Boolean).join('\n'));
    section('Recent operational events — preceding 24 hours',(r.recent_events||[]).slice(0,100).map(e=>(e.created_at||'time not recorded')+' — '+(e.journey_reference||'journey')+' — '+e.event_type+' — '+e.summary+' ['+(e.source||'unknown')+']').join('\n')||'No recorded journey events in the preceding 24 hours.');
    section('Evidence provenance',['All counts are scoped to the authenticated tenant.','Status aggregates cover all non-deleted journeys; the register is separately bounded and its completeness is recorded.','Telemetry freshness comes from device_locations timestamps and covers the included journey register.','No ETA, route, risk score, event or location is fabricated.','Data scope: '+JSON.stringify(scope)].join('\n'));
    evidenceNote();doc.end();return;
  }
  for(const focus of reportFocusSections(r)){
    if(type==='pre_trip_brief'&&focus.title==='Day-by-day travel programme and execution')continue;
    if(type==='daily'&&focus.title==='Daily Activity Diary — INTERNAL OPERATIONS')continue;
    section(focus.title,focus.body);
  }
  const enabled=new Set(enabledReportSections(profile));
  if(enabled.has('summary'))section('Mission summary',['Title: '+(j.title||'—'),'Purpose: '+(j.purpose||'—'),'Status: '+(j.status||'—'),'Client: '+(j.client_name||'Not linked'),'Origin: '+(j.origin_label||'—'),'Destination: '+(j.destination_label||'—'),'Planned departure: '+(j.planned_departure_at||'Not recorded'),'Planned arrival: '+(j.planned_arrival_at||'Not recorded')].join('\n'));
  if(type==='pre_trip_brief'&&enabled.has('daily_programme')){
    for(const day of r.daily_programme||[]){
      const zone=day.timezone||r.timezone;
      const rows=(day.items||[]).map(item=>{
        const crew=(item.assigned_staff||[]).map(person=>person.user_name+' · '+person.duty_role.replaceAll('_',' ')).join(' / ');
        const resources=(item.assigned_assets||[]).map(asset=>asset.asset_type==='vehicle'?[asset.registration,asset.make,asset.model].filter(Boolean).join(' '):'Guardian tracker assigned').join(' / ');
        const place=[item.location_label,item.host_name,item.host_organisation].filter(Boolean).join(' · ');
        const activity=[item.title,item.item_type,item.expected_outcome].filter(Boolean).join(' · ');
        return [localClock(item.planned_start_at,zone)+'–'+localClock(item.planned_end_at,zone),activity,place,movementParty(item,enabled.has('traveller_dossier')),[crew,resources].filter(Boolean).join(' / ')||'Not assigned'];
      });
      drawTable('Movement programme · '+String(day.journey_date).slice(0,10)+' · '+(day.day_title||'Daily programme'),['LOCAL TIME','ACTIVITY / EXPECTED OUTCOME','LOCATION / HOST','PRINCIPAL PARTY','ASSIGNED CREW / RESOURCES'],rows,[68,130,92,92,128]);
    }
  }
  if(type==='daily'&&r.daily_task_report){
    const dtr=r.daily_task_report;
    const rows=(Array.isArray(dtr.activity_log)?dtr.activity_log:[]).map(entry=>[
      (entry.event_time||'—')+(entry.end_time?'–'+entry.end_time:''),
      entry.location||'—',
      entry.details||'—',
      [entry.party_size==null?'':String(entry.party_size)+' persons',entry.party_reference||''].filter(Boolean).join(' · ')||'Not recorded',
      entry.remarks||'—',
    ]);
    drawTable('Daily activity diary · '+(dtr.report_date||r.report_date)+' · '+(r.timezone||'mission timezone'),['LOCAL TIME','LOCATION','ACTIVITY / DETAILS','PARTY','REMARKS'],rows,[65,90,170,80,105]);
  }
  if(enabled.has('itinerary'))section('Planned itinerary',(r.itinerary||[]).map((p,i)=>(i+1)+'. '+(p.name||p.label||'Route point')+' ['+p.lat+', '+p.lng+']').join('\n')||'No routed road geometry recorded. Endpoints are not presented as a road-following route.');
  if(enabled.has('stops'))section('Journey stops',(r.stops||[]).map(s=>s.sequence+'. '+s.name+' — '+s.stop_status+' — planned '+(s.planned_arrival_at||'time not recorded')+(s.confirmed_at?' — confirmed '+s.confirmed_at+' ('+(s.confirmation_source||'unknown')+')':'')).join('\n')||'No stops defined.');
  if(enabled.has('route_assessment'))section('Route safety assessment',r.route_assessment?['Route status: '+(r.route_assessment.route_status||'unknown'),'Safety gate: '+(r.route_assessment.safety_gate||'unknown'),'Risk score: '+(r.route_assessment.overall_risk_score??'not returned'),'Provider: '+(r.route_assessment.routing_provider||'not returned'),'Assessment: '+(r.route_assessment.ai_summary||'No assessment narrative returned')].join('\n'):'Route assessment unavailable; no verdict is inferred.');
  if(enabled.has('operational_events'))section('Operational events',(r.events||[]).slice(0,60).map(e=>e.created_at+' — '+e.event_type+' — '+e.summary+' ['+e.source+']').join('\n')||'No operational events recorded.');
  if(enabled.has('telemetry_snapshot'))section('Observed telemetry',['Snapshot state: '+(r.telemetry_snapshot?.status||'UNAVAILABLE'),...(r.telemetry_snapshot?.devices||[]).map(d=>d.device_name+' — '+d.freshness+' — observed '+(d.observed_at||'not recorded')+' — '+(d.lat==null?'coordinates unavailable':Number(d.lat)+', '+Number(d.lng))+' — source '+(d.source||'none')+(d.freshness_reason?' — '+d.freshness_reason:'')),r.telemetry_snapshot?.reason||''].filter(Boolean).join('\n')||'No live telemetry available.');
  evidenceNote();doc.end();
}

router.use(authenticate);
router.use((req,res,next)=>{if(!req.user?.org_id||!req.db||!req.dbTx)return res.status(403).json({error:'tenant_scope_required'});next();});

// SJM-owned evidence capture and private object custody routes.
router.use('/journeys/:id/evidence',require('./sjmEvidence'));
router.use('/journeys/:id/travel-workspace',require('./sjmTravelWorkspace'));
router.use('/journeys/:id/mission-dossier',require('./sjmMissionDossier'));
router.use('/journeys/:id/service-delivery',require('./sjmServiceDelivery'));

async function managementSnapshot(db,org,timezone) {
  const clock=await db('SELECT NOW() AS db_now',[]);
  const now=new Date(clock.rows[0]?.db_now||Date.now()),nowMs=now.getTime(),generatedAt=now.toISOString(),date=dateInTimezone(now,timezone);
  const aggregateResult=await db("SELECT COUNT(*)::int AS total_journeys,COUNT(*) FILTER (WHERE status NOT IN ('closed','cancelled','aborted'))::int AS open_journeys,COUNT(*) FILTER (WHERE status IN ('in_progress','paused','exception','arrival_pending_verification'))::int AS active_controlled_journeys,COUNT(*) FILTER (WHERE status IN ('requested','planning','assessment_pending'))::int AS planning_queue,COUNT(*) FILTER (WHERE status='ready_for_review')::int AS approval_queue,COUNT(*) FILTER (WHERE status IN ('paused','exception','on_hold'))::int AS paused_exception_or_hold,COUNT(*) FILTER (WHERE status='arrival_pending_verification')::int AS arrival_pending_verification,COUNT(*) FILTER (WHERE planned_arrival_at IS NOT NULL AND planned_arrival_at<NOW() AND status NOT IN ('closed','cancelled','aborted'))::int AS overdue_journeys,COUNT(*) FILTER (WHERE CASE WHEN jsonb_typeof(route_assessment)='object' THEN (route_assessment->>'safety_gate' IN ('HUMAN_REVIEW','NO_GO') OR route_assessment->>'route_status'='blocked') ELSE FALSE END)::int AS route_review_required FROM sjm_journeys WHERE org_id=$1 AND deleted_at IS NULL",[org]);
  const statusResult=await db('SELECT status,COUNT(*)::int AS count FROM sjm_journeys WHERE org_id=$1 AND deleted_at IS NULL GROUP BY status',[org]);
  const journeyResult=await db('SELECT j.id,j.reference,j.title,j.status,j.client_id,j.origin_label,j.destination_label,j.planned_departure_at,j.planned_arrival_at,j.approved_at,j.started_at,j.closed_at,j.updated_at,j.created_at,j.route_assessment,c.name AS client_name FROM sjm_journeys j LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL WHERE j.org_id=$1 AND j.deleted_at IS NULL ORDER BY COALESCE(j.updated_at,j.created_at) DESC LIMIT 500',[org]);
  const eventResult=await db("SELECT e.id,e.journey_id,e.event_type,e.summary,e.detail,e.source,e.created_at,j.reference AS journey_reference,j.title AS journey_title,COUNT(*) OVER()::int AS total_count FROM sjm_journey_events e JOIN sjm_journeys j ON j.id=e.journey_id AND j.org_id=e.org_id WHERE e.org_id=$1 AND e.created_at>=NOW()-INTERVAL '24 hours' AND j.deleted_at IS NULL ORDER BY e.created_at DESC,e.id DESC LIMIT 250",[org]);
  const telemetryResult=await db("SELECT a.journey_id,d.id AS device_id,d.name AS device_name,fo.name AS officer_name,fix.lat,fix.lng,fix.speed AS speed_kph,fix.accuracy AS accuracy_m,fix.observed_at,fix.source FROM sjm_journey_assets a JOIN guardian_devices d ON d.id=a.guardian_device_id AND d.org_id=a.org_id LEFT JOIN field_officers fo ON fo.device_id=d.id AND fo.org_id=a.org_id LEFT JOIN LATERAL (SELECT lat,lng,speed,accuracy,timestamp AS observed_at,'device_locations'::text AS source FROM device_locations WHERE device_id=d.id ORDER BY timestamp DESC,id DESC LIMIT 1) fix ON true WHERE a.org_id=$1 AND a.asset_type='guardian_device' AND a.removed_at IS NULL AND d.deleted_at IS NULL ORDER BY a.journey_id,a.sort_order,d.name",[org]);
  const telemetryByJourney=new Map();
  for(const d of telemetryResult.rows) {
    const observedMs=d.observed_at?new Date(d.observed_at).getTime():NaN,age=d.observed_at?nowMs-observedMs:null;
    const hasUsableCoordinates=d.lat!=null&&d.lng!=null&&validCoordinate(Number(d.lat),Number(d.lng));
    const timestampFreshness=freshnessFor(d.observed_at,nowMs);
    const dev={...d,freshness:hasUsableCoordinates?timestampFreshness:'UNAVAILABLE',age_seconds:age==null||!Number.isFinite(age)||age<0?null:Math.round(age/1000),freshness_reason:d.observed_at&&Number.isFinite(observedMs)&&observedMs>nowMs?'future_timestamp_not_accepted_as_live':!d.observed_at?'no_location_record':!hasUsableCoordinates?'latest_record_has_no_usable_coordinates':null,evidence_class:'OBSERVED'};
    const key=String(d.journey_id),list=telemetryByJourney.get(key)||[];list.push(dev);telemetryByJourney.set(key,list);
  }
  const journeys=journeyResult.rows.map(j=>{
    const assessment=parseJson(j.route_assessment,null),devices=telemetryByJourney.get(String(j.id))||[],routeGate=assessment?.safety_gate||'UNAVAILABLE',routeStatus=assessment?.route_status||'UNAVAILABLE';
    const due=j.planned_arrival_at?new Date(j.planned_arrival_at).getTime():NaN;
    return {id:j.id,reference:j.reference,title:j.title,status:j.status,client_id:j.client_id,client_name:j.client_name||null,origin_label:j.origin_label,destination_label:j.destination_label,planned_departure_at:j.planned_departure_at,planned_arrival_at:j.planned_arrival_at,approved_at:j.approved_at,started_at:j.started_at,closed_at:j.closed_at,updated_at:j.updated_at,route_status:routeStatus,safety_gate:routeGate,route_review_required:routeGate==='HUMAN_REVIEW'||routeGate==='NO_GO'||routeStatus==='blocked',overdue:Number.isFinite(due)&&due<nowMs&&!TERMINAL_STATUSES.includes(j.status),telemetry_status:telemetryStatus(devices),telemetry_devices:devices};
  });
  const statusCounts=Object.fromEntries(STATUSES.map(s=>[s,0]));
  for(const row of statusResult.rows)statusCounts[row.status]=Number(row.count||0);
  const aggregate=aggregateResult.rows[0]||{},recentEvents=eventResult.rows.map(({total_count,...e})=>({...e,detail:parseJson(e.detail,{})})),recentEventTotal=Number(eventResult.rows[0]?.total_count||0);
  const summary=managementSummaryCounts(journeys,aggregate,statusCounts,recentEventTotal,recentEvents.length);
  return {schema_version:'sonalit.sjm.management-report.v1',report_type:'management_summary',report_title:REPORT_TITLES.management_summary,report_date:date,generated_at:generatedAt,timezone,client_profile:{client_id:null,client_name:null,template_title:REPORT_TITLES.management_summary,enabled_sections:SECTIONS},journey:null,summary,journeys,recent_events:recentEvents,data_scope:{tenant_scoped:true,total_journeys:Number(aggregate.total_journeys||0),journey_records_included:journeys.length,journey_register_complete:Number(aggregate.total_journeys||0)<=journeys.length,journey_register_limit:500,recent_events_window:'last_24_hours',recent_events_limit:250,telemetry_scope:'Included journey register only; fixes come from directly assigned Guardian devices.'},provenance:{journeys:'Tenant-scoped sjm_journeys joined to same-tenant sjm_clients',recent_events:'Tenant-scoped sjm_journey_events from the preceding 24 hours',telemetry:'Latest device_locations fixes for Guardian devices assigned directly to each SJM journey',eta_inferred:false,fabricated_data_used:false}};
}

router.post('/management-summary',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,timezone=txt(req.body?.timezone,100)||'Africa/Nairobi';
  if(!tzValid(timezone))return res.status(400).json({error:'invalid_reporting_timezone',message:'Provide a valid IANA timezone.'});
  const saved=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const snapshot=await managementSnapshot(db,org,timezone);
    const row=await db('INSERT INTO sjm_reports (org_id,journey_id,report_type,report_date,schema_version,data,generated_by) VALUES ($1,NULL,$2,$3,$4,$5,$6) RETURNING id,journey_id,report_type,report_date,generated_at',[org,'management_summary',snapshot.report_date,snapshot.schema_version,JSON.stringify(snapshot),req.user.id]);
    return {data:row.rows[0],snapshot};
  });
  res.status(201).json(saved);
}));
router.get('/airspace',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const feed=require('../services/sjmAirspaceFeed');
  const aviation=require('../services/sjmAviationIntelligence');
  const flightNumber=String(req.query.flight_number||'').trim();
  const airportCode=String(req.query.airport_code||req.query.airport_icao||'').trim().toUpperCase();
  const rawLatitude=req.query.lat??req.query.latitude;
  const rawLongitude=req.query.lon??req.query.longitude;
  const hasLatitude=rawLatitude!==undefined&&rawLatitude!==null&&String(rawLatitude).trim()!=='';
  const hasLongitude=rawLongitude!==undefined&&rawLongitude!==null&&String(rawLongitude).trim()!=='';
  if(flightNumber.length>10||flightNumber&&!/^[A-Za-z0-9 -]+$/.test(flightNumber)){
    return res.status(400).json({error:{code:'SJM_INVALID_FLIGHT_REFERENCE',message:'Flight number must be a valid airline flight reference.'}});
  }
  if(airportCode&&(!/^[A-Z]{3,4}$/.test(airportCode))){
    return res.status(400).json({error:{code:'SJM_INVALID_AIRPORT_CODE',message:'Supply a three-letter IATA or four-letter ICAO airport code.'}});
  }
  if(hasLatitude!==hasLongitude){
    return res.status(400).json({error:{code:'SJM_INCOMPLETE_AIRSPACE_CENTRE',message:'Supply both latitude and longitude to query a selected map area.'}});
  }
  let areaCentre=null;
  if(hasLatitude&&hasLongitude){
    const latitude=Number(rawLatitude),longitude=Number(rawLongitude);
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude < -90||latitude > 90||longitude < -180||longitude > 180){
      return res.status(400).json({error:{code:'SJM_INVALID_AIRSPACE_CENTRE',message:'Map-centre coordinates must be valid latitude and longitude values.'}});
    }
    areaCentre={latitude,longitude,label:'Map-selected area'};
  }
  const baseSnapshot=await feed.getSnapshot({start:true});
  const data=await aviation.getSnapshot({
    flightNumber,airportCode,areaCentre,baseSnapshot,
    db:req.db,dbTx:req.dbTx,
  });
  res.setHeader('Cache-Control','no-store');
  res.json({data});
}));
router.get('/clients',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const r=await req.db('SELECT id,name,company,email,phone,account_reference FROM sjm_clients WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500',[req.user.org_id]);
  res.json({data:r.rows});
}));
router.post('/clients',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const name=txt(req.body?.name,180),company=txt(req.body?.company,180)||null,email=txt(req.body?.email,254).toLowerCase()||null,phone=txt(req.body?.phone,48)||null,accountReference=txt(req.body?.account_reference,80)||null;
  if(!name)return res.status(400).json({error:'client_name_required'});
  const result=await req.db('INSERT INTO sjm_clients (org_id,name,company,email,phone,account_reference) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,name,company,email,phone,account_reference',[req.user.org_id,name,company,email,phone,accountReference]);
  res.status(201).json({data:result.rows[0]});
}));
router.put('/clients/:id',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const name=txt(req.body?.name,180),company=txt(req.body?.company,180)||null,email=txt(req.body?.email,254).toLowerCase()||null,phone=txt(req.body?.phone,48)||null,accountReference=txt(req.body?.account_reference,80)||null;
  if(!name)return res.status(400).json({error:'client_name_required'});
  const result=await req.db('UPDATE sjm_clients SET name=$1,company=$2,email=$3,phone=$4,account_reference=$5,updated_at=NOW() WHERE id=$6 AND org_id=$7 AND deleted_at IS NULL RETURNING id,name,company,email,phone,account_reference',[name,company,email,phone,accountReference,req.params.id,req.user.org_id]);
  if(!result.rows.length)return res.status(404).json({error:'client_not_found'});
  res.json({data:result.rows[0]});
}));
router.get('/vehicles',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const result=await req.db(
    'SELECT id,type,registration,region,status,capacity,make,model,year,color FROM vehicles WHERE org_id=$1 AND deleted_at IS NULL ORDER BY status,registration LIMIT 500',
    [req.user.org_id],
  );
  res.setHeader('Cache-Control','no-store');
  res.json({data:result.rows});
}));
router.get('/devices',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const result=await req.db(
    "SELECT d.id,d.name,d.status,d.last_checkin_at,fo.name AS assigned_officer FROM guardian_devices d LEFT JOIN LATERAL (SELECT name FROM field_officers WHERE device_id=d.id AND org_id=$1 ORDER BY updated_at DESC LIMIT 1) fo ON true WHERE d.org_id=$1 AND d.deleted_at IS NULL ORDER BY d.name LIMIT 500",
    [req.user.org_id],
  );
  res.setHeader('Cache-Control','no-store');
  res.json({data:result.rows});
}));
router.get('/journeys/:id/assets',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,journey=await journeyById(req.db,org,req.params.id);
  const dutyRoles=await requireJourneyAccess(req,res,journey);
  if(!dutyRoles)return;
  const result=await req.db(
    "SELECT a.id,a.asset_type,a.assignment_role,a.sort_order,a.assigned_at,"+
    "v.id AS vehicle_id,v.registration,v.type AS vehicle_type,v.region,v.status AS vehicle_status,v.make,v.model,v.color,"+
    "d.id AS guardian_device_id,d.name AS device_name,d.status AS device_status,d.last_checkin_at,fo.name AS officer_name "+
    "FROM sjm_journey_assets a "+
    "LEFT JOIN vehicles v ON a.asset_type='vehicle' AND v.id=a.vehicle_id AND v.org_id=a.org_id AND v.deleted_at IS NULL "+
    "LEFT JOIN guardian_devices d ON a.asset_type='guardian_device' AND d.id=a.guardian_device_id AND d.org_id=a.org_id AND d.deleted_at IS NULL "+
    "LEFT JOIN LATERAL (SELECT name FROM field_officers WHERE device_id=d.id AND org_id=a.org_id ORDER BY updated_at DESC LIMIT 1) fo ON true "+
    "WHERE a.org_id=$1 AND a.journey_id=$2 AND a.removed_at IS NULL "+
    "ORDER BY a.asset_type,a.sort_order,a.assigned_at,a.id",
    [org,journey.id],
  );
  res.setHeader('Cache-Control','no-store');
  res.json({data:result.rows});
}));
router.put('/journeys/:id/assets',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,body=req.body||{};
  if(!Array.isArray(body.vehicles)||!Array.isArray(body.devices))return res.status(400).json({error:'journey_assets_required',message:'Provide vehicles and devices arrays. Empty arrays explicitly clear that asset category.'});
  if(body.vehicles.length>8||body.devices.length>16)return res.status(400).json({error:'journey_asset_limit_exceeded',message:'A journey can have at most 8 vehicles and 16 Guardian devices assigned.'});
  const normalise=(items,key)=>{
    const ids=new Set();
    const rows=[];
    for(let i=0;i<items.length;i++){
      const item=items[i],id=typeof item?.[key]==='string'?item[key].toLowerCase():'';
      if(!SJM_ORG_UUID.test(id)||ids.has(id))return null;
      ids.add(id);
      const role=txt(item?.assignment_role,48)||(key==='vehicle_id'?'assigned_vehicle':'field_device');
      rows.push({id,role,sort_order:i});
    }
    return rows;
  };
  const vehicles=normalise(body.vehicles,'vehicle_id'),devices=normalise(body.devices,'guardian_device_id');
  if(!vehicles||!devices)return res.status(400).json({error:'invalid_journey_assets',message:'Asset IDs must be valid unique UUIDs.'});
  const saved=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const locked=await lockJourneyForMobility(db,org,req.params.id);
    if(!locked)return {error:'journey_not_found'};
    if(['closed','cancelled','aborted'].includes(locked.status))return {error:'journey_terminal'};
    if(vehicles.length){
      const found=await db('SELECT id FROM vehicles WHERE org_id=$1 AND id=ANY($2::uuid[]) AND deleted_at IS NULL ORDER BY id FOR UPDATE',[org,vehicles.map(x=>x.id)]);
      if(found.rows.length!==vehicles.length)return {error:'vehicle_not_available'};
      const conflict=await db("SELECT j.reference FROM sjm_journey_assets a JOIN sjm_journeys j ON j.id=a.journey_id AND j.org_id=a.org_id WHERE a.org_id=$1 AND a.asset_type='vehicle' AND a.vehicle_id=ANY($2::uuid[]) AND a.journey_id<>$3 AND a.removed_at IS NULL AND j.deleted_at IS NULL AND j.status NOT IN ('closed','cancelled','aborted') LIMIT 1",[org,vehicles.map(x=>x.id),req.params.id]);
      if(conflict.rows.length)return {error:'asset_already_assigned',asset_type:'vehicle',journey_reference:conflict.rows[0].reference};
    }
    if(devices.length){
      const found=await db('SELECT id FROM guardian_devices WHERE org_id=$1 AND id=ANY($2::uuid[]) AND deleted_at IS NULL ORDER BY id FOR UPDATE',[org,devices.map(x=>x.id)]);
      if(found.rows.length!==devices.length)return {error:'device_not_available'};
      const conflict=await db("SELECT j.reference FROM sjm_journey_assets a JOIN sjm_journeys j ON j.id=a.journey_id AND j.org_id=a.org_id WHERE a.org_id=$1 AND a.asset_type='guardian_device' AND a.guardian_device_id=ANY($2::uuid[]) AND a.journey_id<>$3 AND a.removed_at IS NULL AND j.deleted_at IS NULL AND j.status NOT IN ('closed','cancelled','aborted') LIMIT 1",[org,devices.map(x=>x.id),req.params.id]);
      if(conflict.rows.length)return {error:'asset_already_assigned',asset_type:'guardian_device',journey_reference:conflict.rows[0].reference};
    }
    await db("UPDATE sjm_journey_assets SET removed_at=NOW() WHERE org_id=$1 AND journey_id=$2 AND asset_type='vehicle' AND removed_at IS NULL AND vehicle_id <> ALL($3::uuid[])",[org,req.params.id,vehicles.map(x=>x.id)]);
    await db("UPDATE sjm_journey_assets SET removed_at=NOW() WHERE org_id=$1 AND journey_id=$2 AND asset_type='guardian_device' AND removed_at IS NULL AND guardian_device_id <> ALL($3::uuid[])",[org,req.params.id,devices.map(x=>x.id)]);
    for(const item of vehicles)await db(
      "INSERT INTO sjm_journey_assets (org_id,journey_id,asset_type,vehicle_id,assignment_role,sort_order,assigned_by) VALUES ($1,$2,'vehicle',$3,$4,$5,$6) ON CONFLICT (org_id,journey_id,vehicle_id) WHERE removed_at IS NULL AND asset_type='vehicle' AND vehicle_id IS NOT NULL DO UPDATE SET assignment_role=EXCLUDED.assignment_role,sort_order=EXCLUDED.sort_order,assigned_by=EXCLUDED.assigned_by",
      [org,req.params.id,item.id,item.role,item.sort_order,req.user.id],
    );
    for(const item of devices)await db(
      "INSERT INTO sjm_journey_assets (org_id,journey_id,asset_type,guardian_device_id,assignment_role,sort_order,assigned_by) VALUES ($1,$2,'guardian_device',$3,$4,$5,$6) ON CONFLICT (org_id,journey_id,guardian_device_id) WHERE removed_at IS NULL AND asset_type='guardian_device' AND guardian_device_id IS NOT NULL DO UPDATE SET assignment_role=EXCLUDED.assignment_role,sort_order=EXCLUDED.sort_order,assigned_by=EXCLUDED.assigned_by",
      [org,req.params.id,item.id,item.role,item.sort_order,req.user.id],
    );
    await db(
      "INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'journey_assets_assigned',$4,$5,'operator')",
      [org,req.params.id,req.user.id,'Journey field resources assigned',JSON.stringify({classification:'INTERNAL_OPERATIONS',vehicles:vehicles.map(x=>({id:x.id,role:x.role})),devices:devices.map(x=>({id:x.id,role:x.role})),vehicle_count:vehicles.length,device_count:devices.length})],
    );
    return {ok:true};
  });
  if(saved.error==='journey_not_found')return res.status(404).json({error:saved.error});
  if(saved.error==='journey_terminal')return res.status(409).json({error:saved.error,message:'Field resources cannot be changed after the journey is closed, cancelled or aborted.'});
  if(saved.error==='asset_already_assigned')return res.status(409).json(saved);
  if(saved.error==='vehicle_not_available'||saved.error==='device_not_available')return res.status(404).json({error:saved.error,message:'One or more selected resources are no longer available in this organisation.'});
  const result=await req.db(
    "SELECT a.id,a.asset_type,a.assignment_role,a.sort_order,a.assigned_at,v.id AS vehicle_id,v.registration,v.type AS vehicle_type,v.region,v.status AS vehicle_status,d.id AS guardian_device_id,d.name AS device_name,d.status AS device_status FROM sjm_journey_assets a LEFT JOIN vehicles v ON a.asset_type='vehicle' AND v.id=a.vehicle_id AND v.org_id=a.org_id AND v.deleted_at IS NULL LEFT JOIN guardian_devices d ON a.asset_type='guardian_device' AND d.id=a.guardian_device_id AND d.org_id=a.org_id AND d.deleted_at IS NULL WHERE a.org_id=$1 AND a.journey_id=$2 AND a.removed_at IS NULL ORDER BY a.asset_type,a.sort_order,a.assigned_at",
    [org,req.params.id],
  );
  res.json({data:result.rows});
}));

router.get('/client-profiles/:clientId',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const c=await req.db('SELECT id,name,company FROM sjm_clients WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL LIMIT 1',[req.params.clientId,req.user.org_id]);
  if(!c.rows.length)return res.status(404).json({error:'client_not_found'});
  if(!isMobilityManager(req.user)){const assignment=await req.db('SELECT 1 FROM sjm_journeys j JOIN sjm_journey_participants p ON p.org_id=j.org_id AND p.journey_id=j.id WHERE j.org_id=$1 AND j.client_id=$2 AND j.deleted_at IS NULL AND p.user_id=$3 AND p.removed_at IS NULL LIMIT 1',[req.user.org_id,req.params.clientId,req.user.id]);if(!assignment.rows.length)return res.status(404).json({error:'client_not_found'});}
  const p=await req.db('SELECT client_id,report_timezone,report_template,daily_reports_enabled,daily_report_local_time,updated_at FROM sjm_client_profiles WHERE org_id=$1 AND client_id=$2 LIMIT 1',[req.user.org_id,req.params.clientId]);
  const profile=p.rows[0]||{client_id:req.params.clientId,report_timezone:'Africa/Nairobi',report_template:DEFAULT_TEMPLATE,daily_reports_enabled:false,daily_report_local_time:'18:00:00',updated_at:null};
  res.json({data:{...profile,report_template:normaliseReportTemplate(profile.report_template),daily_report_scheduler_available:dailyReportSchedulerAvailable(req.user.org_id),client:c.rows[0]}});
}));
router.put('/client-profiles/:clientId',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const timezone=txt(req.body?.report_timezone,100)||'Africa/Nairobi';
  if(!tzValid(timezone))return res.status(400).json({error:'invalid_reporting_timezone'});
  const enabled=req.body?.daily_reports_enabled===true;
  const rawTime=typeof req.body?.daily_report_local_time==='string'?req.body.daily_report_local_time:'18:00';
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rawTime))return res.status(400).json({error:'invalid_daily_report_local_time',message:'Use a local 24-hour time in HH:MM format.'});
  if(enabled&&!dailyReportSchedulerAvailable(req.user.org_id))return res.status(409).json({error:'daily_report_scheduler_not_configured',message:'Scheduled report generation is not enabled for this organisation on the current runtime. An authorised platform operator must configure SJM_REPORT_SCHEDULER_ORG_IDS first.'});
  const wanted=req.body?.report_template,title=txt(wanted?.title,160)||DEFAULT_TEMPLATE.title,sections=wanted?.sections==null?SECTIONS:wanted.sections;
  if(!Array.isArray(sections)||sections.some(s=>!SECTIONS.includes(s))||new Set(sections).size!==sections.length)return res.status(400).json({error:'invalid_report_sections',allowed:SECTIONS});
  const c=await req.db('SELECT id FROM sjm_clients WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL LIMIT 1',[req.params.clientId,req.user.org_id]);
  if(!c.rows.length)return res.status(404).json({error:'client_not_found'});
  const p=await req.db('INSERT INTO sjm_client_profiles (org_id,client_id,report_timezone,report_template,daily_reports_enabled,daily_report_local_time,updated_by) VALUES ($1,$2,$3,$4,$5,$6::time,$7) ON CONFLICT (org_id,client_id) DO UPDATE SET report_timezone=EXCLUDED.report_timezone,report_template=EXCLUDED.report_template,daily_reports_enabled=EXCLUDED.daily_reports_enabled,daily_report_local_time=EXCLUDED.daily_report_local_time,updated_by=EXCLUDED.updated_by,updated_at=NOW() RETURNING client_id,report_timezone,report_template,daily_reports_enabled,daily_report_local_time,updated_at',[req.user.org_id,req.params.clientId,timezone,JSON.stringify({title,version:REPORT_TEMPLATE_VERSION,sections}),enabled,rawTime,req.user.id]);
  res.json({data:{...p.rows[0],daily_report_scheduler_available:dailyReportSchedulerAvailable(req.user.org_id)}});
}));

router.get('/journeys',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const status=req.query.status?String(req.query.status):null;
  if(status&&!STATUSES.includes(status))return res.status(400).json({error:'invalid_journey_status'});
  const clientId=req.query.client_id?String(req.query.client_id):null;
  if(clientId&&!SJM_ORG_UUID.test(clientId))return res.status(400).json({error:'invalid_client_id'});
  const limit=Math.max(1,Math.min(100,Number.parseInt(req.query.limit,10)||50));
  const parsedOffset=Number.parseInt(req.query.offset,10);
  const offset=Number.isInteger(parsedOffset)&&parsedOffset>=0?Math.min(100000,parsedOffset):0;
  const filter=txt(req.query.filter,40)||'all';
  const filterSql=journeyRegisterFilterSql(filter);
  if(!filterSql)return res.status(400).json({error:'invalid_journey_filter',allowed:[...Object.keys(JOURNEY_REGISTER_FILTER_SQL),...STATUSES]});
  const sort=txt(req.query.sort,40)||'priority';
  const orderSql=journeyRegisterOrderSql(sort);
  if(!orderSql)return res.status(400).json({error:'invalid_journey_sort',allowed:Object.keys(JOURNEY_REGISTER_ORDER_SQL)});
  const search=txt(req.query.search,160);
  const rows=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    // Lock the authorised candidate page before returning it. The reader helper
    // re-reads the page after any lock wait to observe committed roster changes.
    const initialLocks=!isMobilityManager(req.user)?await db(
        `SELECT j.id
           FROM sjm_journeys j
           LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL
          WHERE j.org_id=$1 AND j.deleted_at IS NULL
            AND ($2::text IS NULL OR j.status=$2)
            AND ($3::uuid IS NULL OR j.client_id=$3)
            AND ($4::text IS NOT NULL)
            AND ${filterSql}
            AND ($5::text='' OR concat_ws(' ',j.reference,j.title,c.name,j.origin_label,j.destination_label) ILIKE '%'||$5||'%')
            AND EXISTS (
              SELECT 1 FROM sjm_journey_participants p
               WHERE p.org_id=j.org_id AND p.journey_id=j.id
                 AND p.user_id=$8 AND p.removed_at IS NULL
            )
          ORDER BY ${orderSql}
          LIMIT $6 OFFSET $7
          FOR SHARE OF j`,
        [req.user.org_id,status,clientId,filter,search,limit,offset,req.user.id],
      ): {rows:[]};
    const listSql=`SELECT j.id,j.reference,j.title,j.purpose,j.status,j.transport_mode,j.service_type,j.airport_code,j.terminal,j.airline,j.flight_number,j.flight_scheduled_at,j.flight_status,j.flight_status_source,j.flight_status_observed_at,j.flight_status_note,j.meet_greet_instructions,j.principal_reference,j.origin_label,j.destination_label,j.planned_departure_at,j.planned_arrival_at,CASE WHEN j.status IN ('approved','ready_to_depart') AND j.planned_departure_at IS NOT NULL AND j.planned_departure_at<NOW() THEN 'DEPARTURE_OVERDUE' WHEN j.status IN ('in_progress','paused','exception') AND j.planned_arrival_at IS NOT NULL AND j.planned_arrival_at<NOW() THEN 'ARRIVAL_OVERDUE' WHEN j.status IN ('approved','ready_to_depart') AND j.planned_departure_at>=NOW() AND j.planned_departure_at<=NOW()+INTERVAL '30 minutes' THEN 'DEPARTURE_DUE_30M' ELSE NULL END AS schedule_urgency,j.client_id,c.name AS client_name,j.created_at,j.updated_at,j.timezone,j.planned_route,j.planned_distance_km,j.planned_duration_minutes,j.route_assessment,j.route_assessment IS NOT NULL AS has_route_assessment,ARRAY(SELECT DISTINCT p.duty_role FROM sjm_journey_participants p WHERE p.org_id=j.org_id AND p.journey_id=j.id AND p.user_id=$9 AND p.removed_at IS NULL ORDER BY p.duty_role) AS duty_roles
      FROM sjm_journeys j
      LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL
      WHERE j.org_id=$1 AND j.deleted_at IS NULL
        AND ($2::text IS NULL OR j.status=$2)
        AND ($3::uuid IS NULL OR j.client_id=$3)
        AND ($4::text IS NOT NULL)
            AND ${filterSql}
        AND ($5::text='' OR concat_ws(' ',j.reference,j.title,c.name,j.origin_label,j.destination_label) ILIKE '%'||$5||'%')
        AND ($8::boolean OR EXISTS (
          SELECT 1 FROM sjm_journey_participants p
           WHERE p.org_id=j.org_id AND p.journey_id=j.id
             AND p.user_id=$9 AND p.removed_at IS NULL
        ))
      ORDER BY ${orderSql}
      LIMIT $6 OFFSET $7`;
    const guarded=await readLockedAssignmentRows(db,req.user.org_id,initialLocks,listSql,[req.user.org_id,status,clientId,filter,search,limit,offset,isMobilityManager(req.user),req.user.id]);
    if(guarded.error)return guarded;
    const countSql=`SELECT COUNT(*)::int AS total_count
      FROM sjm_journeys j
      LEFT JOIN sjm_clients c ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL
      WHERE j.org_id=$1 AND j.deleted_at IS NULL
        AND ($2::text IS NULL OR j.status=$2)
        AND ($3::uuid IS NULL OR j.client_id=$3)
        AND ($4::text IS NOT NULL)
            AND ${filterSql}
        AND ($5::text='' OR concat_ws(' ',j.reference,j.title,c.name,j.origin_label,j.destination_label) ILIKE '%'||$5||'%')
        AND ($6::boolean OR EXISTS (
          SELECT 1 FROM sjm_journey_participants p
           WHERE p.org_id=j.org_id AND p.journey_id=j.id
             AND p.user_id=$7 AND p.removed_at IS NULL
        ))`;
    const counts=await db(countSql,[req.user.org_id,status,clientId,filter,search,isMobilityManager(req.user),req.user.id]);
    const summaryResult=await db(`SELECT COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE j.status IN ('in_progress','paused','exception','arrival_pending_verification'))::int AS active,
      COUNT(*) FILTER (WHERE j.status IN ('requested','planning','assessment_pending','ready_for_review'))::int AS queue,
      COUNT(*) FILTER (WHERE j.status IN ('paused','exception','on_hold','arrival_pending_verification') OR COALESCE(j.route_assessment->>'safety_gate','') IN ('HUMAN_REVIEW','NO_GO'))::int AS review,
      COUNT(*) FILTER (WHERE j.status='ready_for_review')::int AS awaiting_review,
      COUNT(*) FILTER (WHERE j.status='arrival_pending_verification')::int AS arrival_verification,
      COUNT(*) FILTER (WHERE (j.status IN ('approved','ready_to_depart') AND j.planned_departure_at IS NOT NULL AND j.planned_departure_at<NOW()) OR (j.status IN ('in_progress','paused','exception') AND j.planned_arrival_at IS NOT NULL AND j.planned_arrival_at<NOW()))::int AS overdue,
      COUNT(*) FILTER (WHERE j.status IN ('approved','ready_to_depart') AND j.planned_departure_at>=NOW() AND j.planned_departure_at<=NOW()+INTERVAL '30 minutes')::int AS departures_due_30m
      FROM sjm_journeys j
      WHERE j.org_id=$1 AND j.deleted_at IS NULL
        AND ($2::boolean OR EXISTS (
          SELECT 1 FROM sjm_journey_participants p
           WHERE p.org_id=j.org_id AND p.journey_id=j.id
             AND p.user_id=$3 AND p.removed_at IS NULL
        ))`,
      [req.user.org_id,isMobilityManager(req.user),req.user.id]);
    return {rows:guarded.rows,totalCount:Number(counts.rows[0]?.total_count||0),summary:summaryResult.rows[0]||{total:0,active:0,queue:0,review:0,awaiting_review:0,arrival_verification:0,overdue:0,departures_due_30m:0}};
  });
  if(rows.error)return res.status(409).json({error:'assignment_roster_changed',message:'The assignment roster changed repeatedly while loading this list. Refresh and retry.'});
  const data=rows.rows.map(row=>journeyForDutyViewer(row,[],req.user,row.duty_roles));
  res.setHeader('Cache-Control','no-store');
  res.json({data,pagination:{limit,offset,total_count:rows.totalCount,has_more:offset+data.length<rows.totalCount},summary:rows.summary});
}));
// Location suggestions keep provider credentials on the server. Exact IATA/ICAO
// matches are resolved against the public-domain airport reference first; a
// duplicate code remains a visible choice rather than an automatic guess.
router.get('/journeys/location-search',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const query=txt(req.query.q,120);
  if(query.length<3)return res.json({data:{query,results:[],airport_reference_status:'NOT_REQUESTED',places_provider:null}});
  const parsedLimit=Number.parseInt(String(req.query.limit||'8'),10);
  const limit=Number.isInteger(parsedLimit)?Math.max(1,Math.min(8,parsedLimit)):8;
  const rawLat=Number(req.query.lat),rawLng=Number(req.query.lng);
  const proximity=Number.isFinite(rawLat)&&Number.isFinite(rawLng)&&rawLat>=-90&&rawLat<=90&&rawLng>=-180&&rawLng<=180
    ?{lat:rawLat,lng:rawLng}:undefined;
  const exactCode=/^[A-Za-z]{3,4}$/.test(query);
  // Pending airport-reference retries must not repeat external place-provider
  // requests. The first autocomplete request resolves places once; subsequent
  // status polls only resolve the shared airport index.
  const airportReferenceOnly=exactCode&&String(req.query.airport_reference_only||'').toLowerCase()==='true';
  const [placeOutcome,airportOutcome]=await Promise.all([
    airportReferenceOnly?Promise.resolve({status:'SKIPPED',value:null})
      :geocode(query,{mapboxToken:geoEnv.mapboxToken(),tomtomApiKey:geoEnv.tomtomApiKey(),limit,proximity,timeoutMs:4000,allowNominatimFallback:false})
        .then(value=>({status:'READY',value})).catch(()=>({status:'UNAVAILABLE',value:null})),
    exactCode?airportReferenceForSearch():Promise.resolve({status:'NOT_REQUESTED',index:null}),
  ]);
  const places=placeOutcome.value?(placeOutcome.value.results||[]).map(item=>({...item,kind:'place',source:placeOutcome.value.provider||'geocoder'})):[];
  const airportIndex=airportOutcome.index;
  const airports=airportIndex?airportLocationCandidates(query,airportIndex):[];
  const airportReferenceStatus=airportOutcome.status==='PENDING'?'PENDING'
    :airportOutcome.status==='UNAVAILABLE'?'UNAVAILABLE'
      :!exactCode?'NOT_REQUESTED':resolveAirportCode(query,airportIndex).status;
  const results=mergeLocationCandidates(airports,places,limit);
  const placesStatus=placeOutcome.status==='SKIPPED'?'NOT_RECHECKED'
    :placeOutcome.status==='UNAVAILABLE'?'UNAVAILABLE'
      :placeOutcome.value?.status==='NOT_CONFIGURED'?'NOT_CONFIGURED'
        :placeOutcome.value?.status==='NO_MATCHES'?'NO_MATCHES'
          :placeOutcome.value?.status==='AVAILABLE'?'AVAILABLE':'UNAVAILABLE';
  res.setHeader('Cache-Control','no-store');
  res.json({data:{query,results,airport_reference_status:airportReferenceStatus,places_provider:placeOutcome.value?.provider||null,places_status:placesStatus}});
}));
router.post('/journeys',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const invalid=validateJourney(req.body);if(invalid)return res.status(400).json({error:'invalid_journey',message:invalid});
  const org=req.user.org_id,b=req.body;
  if(b.client_id){const c=await req.db('SELECT id FROM sjm_clients WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL LIMIT 1',[b.client_id,org]);if(!c.rows.length)return res.status(404).json({error:'client_not_found_in_organisation'});}
  const reference='SJM-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
  const created=await req.dbTx(async c=>{
    const x=await c.query('INSERT INTO sjm_journeys (org_id,reference,title,purpose,client_id,transport_mode,origin_label,origin_lat,origin_lng,destination_label,destination_lat,destination_lng,planned_departure_at,planned_arrival_at,timezone,status,created_by,updated_by,service_type,principal_reference,airport_code,terminal,airline,flight_number,flight_scheduled_at,meet_greet_instructions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,\'requested\',$16,$16,$17,$18,$19,$20,$21,$22,$23,$24) RETURNING id,org_id,reference',[org,reference,txt(b.title,180),txt(b.purpose,1200),b.client_id||null,b.transport_mode||'road',txt(b.origin_label,180),b.origin_lat,b.origin_lng,txt(b.destination_label,180),b.destination_lat,b.destination_lng,b.planned_departure_at||null,b.planned_arrival_at||null,tzValid(b.timezone)?b.timezone:'Africa/Nairobi',req.user.id,b.service_type||'executive_transfer',txt(b.principal_reference,120)||null,txt(b.airport_code,4).toUpperCase()||null,txt(b.terminal,80)||null,txt(b.airline,100)||null,txt(b.flight_number,24).toUpperCase()||null,b.flight_scheduled_at||null,txt(b.meet_greet_instructions,2000)||null]);
    const j=x.rows[0];
    for(let i=0;i<(b.stops||[]).length;i++){const s=b.stops[i];await c.query('INSERT INTO sjm_journey_stops (org_id,journey_id,sequence,name,stop_type,lat,lng,planned_arrival_at,planned_departure_at,duration_minutes,instructions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[org,j.id,i+1,txt(s.name,180),s.stop_type||'checkpoint',s.lat??null,s.lng??null,s.planned_arrival_at||null,s.planned_departure_at||null,s.duration_minutes??null,txt(s.instructions,1200)||null]);}
    await c.query('INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,\'journey_requested\',$4,$5,\'operator\')',[org,j.id,req.user.id,'Journey requested for planning',JSON.stringify({reference,stop_count:(b.stops||[]).length})]);
    return j;
  });
  const j=await journeyById(req.db,org,created.id);res.status(201).json({data:{...j,stops:await stopsFor(req.db,org,created.id)}});
}));

router.get('/my-assignments',asyncHandler(async(req,res)=>{
 const rows=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params);
  // The list exposes principal, flight and location context. Lock the initial
  // authorised page, then re-read and lock any newly assigned rows before
  // returning the current committed roster.
  const initialLocks=await db(
    `SELECT j.id
       FROM sjm_journeys j
      WHERE j.org_id=$1 AND j.deleted_at IS NULL
        AND EXISTS (
          SELECT 1 FROM sjm_journey_participants p
           WHERE p.org_id=j.org_id AND p.journey_id=j.id
             AND p.user_id=$2 AND p.removed_at IS NULL
        )
      ORDER BY j.planned_departure_at DESC NULLS LAST,j.created_at DESC
      LIMIT 100
      FOR SHARE OF j`,
    [req.user.org_id,req.user.id],
  );
  const listSql=`SELECT
      j.id,j.reference,j.title,j.purpose,j.status,j.transport_mode,j.service_type,
      j.airport_code,j.terminal,j.airline,j.flight_number,j.flight_scheduled_at,
      j.flight_status,j.flight_status_source,j.flight_status_observed_at,j.flight_status_note,
      j.meet_greet_instructions,j.principal_reference,
      j.origin_label,j.origin_lat,j.origin_lng,j.destination_label,j.destination_lat,j.destination_lng,
      j.planned_departure_at,j.planned_arrival_at,j.client_id,c.name AS client_name,
      j.created_at,j.updated_at,j.timezone,j.planned_route,j.planned_distance_km,
      j.planned_duration_minutes,j.route_assessment,
      j.route_assessment IS NOT NULL AS has_route_assessment,
      ARRAY(
        SELECT DISTINCT p.duty_role
          FROM sjm_journey_participants p
         WHERE p.org_id=j.org_id AND p.journey_id=j.id
           AND p.user_id=$2 AND p.removed_at IS NULL
         ORDER BY p.duty_role
      ) AS duty_roles
    FROM sjm_journeys j
    LEFT JOIN sjm_clients c
      ON c.id=j.client_id AND c.org_id=j.org_id AND c.deleted_at IS NULL
    WHERE j.org_id=$1 AND j.deleted_at IS NULL
      AND EXISTS (
        SELECT 1 FROM sjm_journey_participants p
         WHERE p.org_id=j.org_id AND p.journey_id=j.id
           AND p.user_id=$2 AND p.removed_at IS NULL
      )
    ORDER BY j.planned_departure_at DESC NULLS LAST,j.created_at DESC
    LIMIT 100`;
  const guarded=await readLockedAssignmentRows(
    db,req.user.org_id,initialLocks,listSql,[req.user.org_id,req.user.id],
  );
  if(guarded.error)return guarded;
  return {rows:guarded.rows.map(row=>journeyForDutyViewer(row,[],req.user,row.duty_roles))};
 });
 if(rows.error)return res.status(409).json({error:'assignment_roster_changed',message:'The assignment roster changed repeatedly while loading this list. Refresh and retry.'});
 res.setHeader('Cache-Control','no-store');
 res.json({data:rows.rows});
}));

router.get('/journeys/:id/participants',asyncHandler(async(req,res)=>{
 const org=req.user.org_id;
 const outcome=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params);
  const locked=await lockJourneyForMobilityRead(db,org,req.params.id);
  if(!locked)return {error:'journey_not_found'};
  const j=await journeyById(db,org,req.params.id);
  if(!j)return {error:'journey_not_found'};
  const roles=await activeDutyRoles(db,org,j.id,req.user.id);
  if(!canAccessJourney(req.user,roles))return {error:'journey_not_found'};
  const r=await db("SELECT p.id,p.user_id,p.duty_role,p.is_primary,p.assigned_at,p.removed_at,u.name AS user_name,u.role AS account_role,u.status AS account_status FROM sjm_journey_participants p JOIN users u ON u.id=p.user_id WHERE p.org_id=$1 AND p.journey_id=$2 AND ($3::boolean OR p.removed_at IS NULL) ORDER BY p.removed_at NULLS FIRST,p.is_primary DESC,p.duty_role,u.name LIMIT 100",[org,j.id,isMobilityManager(req.user)]);
  return {data:r.rows};
 });
 if(outcome?.error)return res.status(404).json({error:'journey_not_found'});
 res.setHeader('Cache-Control','no-store');res.json({data:outcome.data});
}));

router.put('/journeys/:id/participants',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
 const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
 const submitted=req.body?.participants;if(!Array.isArray(submitted)||submitted.length>20)return res.status(400).json({error:'invalid_participants',message:'Provide an array of no more than 20 team assignments.'});
 const seen=new Set(),primaryRoles=new Set();
 for(const p of submitted){
  if(!p||typeof p!=='object'||!SJM_ORG_UUID.test(String(p.user_id||'')))return res.status(400).json({error:'invalid_participants',message:'Every assignment needs a valid user UUID.'});
  if(!DUTY_ROLES.includes(p.duty_role))return res.status(400).json({error:'invalid_participants',message:'A duty role is not supported.'});
  if(p.is_primary!=null&&typeof p.is_primary!=='boolean')return res.status(400).json({error:'invalid_participants',message:'is_primary must be a boolean when supplied.'});
  const key=String(p.user_id).toLowerCase()+'|'+p.duty_role;if(seen.has(key))return res.status(400).json({error:'duplicate_participant_role'});seen.add(key);
  if(p.is_primary===true){if(primaryRoles.has(p.duty_role))return res.status(400).json({error:'duplicate_primary_duty_role',message:'Only one primary assignee may be set for each duty role.'});primaryRoles.add(p.duty_role);}
 }
 const ids=[...new Set(submitted.map(p=>String(p.user_id)))],keys=submitted.map(p=>String(p.user_id).toLowerCase()+'|'+p.duty_role);
 const assignedResult=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params),locked=await lockJourneyForMobility(db,org,j.id);
  if(!locked)return {error:'journey_not_found'};
  if(TERMINAL_STATUSES.includes(locked.status))return {error:'journey_terminal'};
  if(ids.length){const users=await db("SELECT id FROM users WHERE org_id=$1 AND id=ANY($2::uuid[]) AND deleted_at IS NULL AND status='active'",[org,ids]);if(users.rows.length!==ids.length)return {error:'participant_outside_organisation_or_inactive'};}
  const activeRoster=await db('SELECT user_id,duty_role,is_primary FROM sjm_journey_participants WHERE org_id=$1 AND journey_id=$2 AND removed_at IS NULL ORDER BY user_id,duty_role FOR UPDATE',[org,j.id]);
  const beforeRoster=activeRoster.rows.map(p=>String(p.user_id).toLowerCase()+'|'+p.duty_role+'|'+(p.is_primary===true)).sort();
  const afterRoster=submitted.map(p=>String(p.user_id).toLowerCase()+'|'+p.duty_role+'|'+(p.is_primary===true)).sort();
  const rosterChanged=beforeRoster.length!==afterRoster.length||beforeRoster.some((value,index)=>value!==afterRoster[index]);
  const previousEpoch=rosterChanged?Number(locked.comms_epoch||0):null;
  let commsEpoch=Number(locked.comms_epoch||0);
  if(rosterChanged){
   const bumped=await db('UPDATE sjm_journeys SET comms_epoch=comms_epoch+1 WHERE id=$1 AND org_id=$2 RETURNING comms_epoch',[j.id,org]);
   if(!bumped.rows.length)return {error:'journey_not_found'};
   commsEpoch=Number(bumped.rows[0].comms_epoch);
  }
  await db("UPDATE sjm_journey_participants SET removed_at=NOW(),is_primary=false WHERE org_id=$1 AND journey_id=$2 AND removed_at IS NULL AND NOT ((user_id::text || '|' || duty_role)=ANY($3::text[]))",[org,j.id,keys]);
  await db("UPDATE sjm_journey_participants SET is_primary=false WHERE org_id=$1 AND journey_id=$2 AND removed_at IS NULL",[org,j.id]);
  for(const p of submitted)await db("INSERT INTO sjm_journey_participants (org_id,journey_id,user_id,duty_role,is_primary,assigned_by) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (org_id,journey_id,user_id,duty_role) WHERE removed_at IS NULL DO UPDATE SET is_primary=EXCLUDED.is_primary",[org,j.id,p.user_id,p.duty_role,p.is_primary===true,req.user.id]);
  const synced=await syncJourneyCommsChannel(db,org,{...j,comms_epoch:commsEpoch},req.user.id,true,previousEpoch);
  await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'team_assignment_changed',$4,$5,'operator')",[org,j.id,req.user.id,'Mission team assignments updated',JSON.stringify({assignment_count:submitted.length,assignments:submitted.map(p=>({user_id:p.user_id,duty_role:p.duty_role,is_primary:p.is_primary===true})),communications_channel_id:synced.channelId,comms_epoch:synced.commsEpoch,classification:'INTERNAL_OPERATIONS'})]);
  return synced;
 });
 if(assignedResult?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
 if(assignedResult?.error==='journey_terminal')return res.status(409).json({error:'journey_terminal',message:'Closed, cancelled and aborted journeys cannot be reassigned.'});
 if(assignedResult?.error==='participant_outside_organisation_or_inactive')return res.status(422).json({error:'participant_outside_organisation_or_inactive',message:'Every assigned user must be an active account in this organisation.'});
 if(assignedResult.rotated)void Promise.resolve(publish('org#'+org,{type:'comms.sjm.roster_changed',channel_id:assignedResult.channelId,journey_id:j.id})).catch(()=>{});
 const assigned=await req.db("SELECT p.id,p.user_id,p.duty_role,p.is_primary,p.assigned_at,p.removed_at,u.name AS user_name,u.role AS account_role FROM sjm_journey_participants p JOIN users u ON u.id=p.user_id WHERE p.org_id=$1 AND p.journey_id=$2 ORDER BY p.removed_at NULLS FIRST,p.is_primary DESC,p.duty_role,u.name LIMIT 100",[org,j.id]);
 res.setHeader('Cache-Control','no-store');res.json({data:assigned.rows,communications:{channel_id:assignedResult.channelId,realtime_channel:assignedResult.realtimeChannel,comms_epoch:assignedResult.commsEpoch}});
}));
router.get('/journeys/:id/communications',asyncHandler(async(req,res)=>{
 const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
 const outcome=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params),locked=await lockJourneyForMobility(db,org,j.id);
  if(!locked)return {error:'journey_not_found'};
  const roles=await activeDutyRoles(db,org,j.id,req.user.id);
  if(!isMobilityManager(req.user)&&!roles.length)return {error:'journey_not_found'};
  return syncJourneyCommsChannel(db,org,{...j,comms_epoch:Number(locked.comms_epoch||0)},req.user.id,isMobilityManager(req.user));
 });
 if(outcome?.error)return res.status(404).json({error:'journey_not_found'});
 if(outcome.rotated)void Promise.resolve(publish('org#'+org,{type:'comms.sjm.roster_changed',channel_id:outcome.channelId,journey_id:j.id})).catch(()=>{});
 res.setHeader('Cache-Control','no-store');res.json({data:{channel_id:outcome.channelId,realtime_channel:outcome.realtimeChannel,comms_epoch:outcome.commsEpoch,transport:'Ops Comms',membership_policy:'active mission team or mission manager',messages_endpoint:'/api/v1/messages/channels/'+outcome.channelId+'/messages'}});
}));
router.get('/journeys/:id/field-events',asyncHandler(async(req,res)=>{
 const org=req.user.org_id,manager=isMobilityManager(req.user);
 const outcome=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params);
  const locked=await lockJourneyForMobilityRead(db,org,req.params.id);
  if(!locked)return {error:'journey_not_found'};
  const j=await journeyById(db,org,req.params.id);
  if(!j)return {error:'journey_not_found'};
  const roles=await activeDutyRoles(db,org,j.id,req.user.id);
  if(!canAccessJourney(req.user,roles))return {error:'journey_not_found'};
  const r=await db("SELECT id,actor_id,event_type,summary,detail,source,created_at FROM sjm_journey_events WHERE org_id=$1 AND journey_id=$2 AND event_type=ANY($3::text[]) AND ($4::boolean OR detail->>'classification'='CLIENT_SAFE' OR (detail->>'classification'='INTERNAL_OPERATIONS' AND COALESCE(detail->'duty_roles','[]'::jsonb) ?| $5::text[])) ORDER BY created_at DESC,id DESC LIMIT 60",[org,j.id,Object.keys(DUTY_EVENT_SUMMARIES),manager,roles]);
  return {data:r.rows.filter(e=>eventVisibleToDuty(e,req.user,roles))};
 });
 if(outcome?.error)return res.status(404).json({error:'journey_not_found'});
 res.setHeader('Cache-Control','no-store');res.json({data:outcome.data});
}));

router.post('/journeys/:id/field-events',asyncHandler(async(req,res)=>{
 const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
 const type=String(req.body?.event_type||''),input=validateFieldEventInput(type,req.body?.note);
 if(!input.ok)return res.status(input.status).json({error:input.code,message:input.message});
 const clean=input.note;
 const outcome=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params),locked=await lockJourneyForMobility(db,org,j.id);
  if(!locked)return {error:'journey_not_found'};
  if(TERMINAL_STATUSES.includes(locked.status))return {error:'journey_terminal'};
  const roles=await activeDutyRoles(db,org,j.id,req.user.id);
  if(!roles.length)return {error:'journey_not_found'};
  if(!dutyEventAllowed(roles,type))return {error:'duty_action_not_permitted'};
  const saved=await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,$4,$5,$6,'operator') RETURNING id,event_type,summary,detail,source,created_at",[org,j.id,req.user.id,type,DUTY_EVENT_SUMMARIES[type],JSON.stringify({duty_roles:roles,event_class:'FIELD_REPORTED_CHECK_IN',evidence_class:'OPERATOR_REPORTED_NOT_AUTOMATIC_GPS_PROOF',classification:'INTERNAL_OPERATIONS',note:clean||null})]);
  return {data:saved.rows[0]};
 });
 if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
 if(outcome?.error==='journey_terminal')return res.status(409).json({error:'journey_terminal',message:'Field updates cannot be added after journey closure, cancellation or abort.'});
 if(outcome?.error==='duty_action_not_permitted')return res.status(403).json({error:'duty_action_not_permitted',message:'This action is not available for this assigned duty role.'});
 res.status(201).json({data:outcome.data});
}));
router.patch('/journeys/:id/flight-status',asyncHandler(async(req,res)=>{
 const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
 const flight=String(req.body?.flight_status||'');if(!FLIGHT_STATUSES.includes(flight))return res.status(400).json({error:'invalid_flight_status',allowed:FLIGHT_STATUSES});
 const note=req.body?.note;if(note!=null&&(typeof note!=='string'||note.trim().length>1200))return res.status(400).json({error:'invalid_note'});
 const clean=txt(note,1200);if(['delayed','cancelled','diverted'].includes(flight)&&clean.length<5)return res.status(400).json({error:'flight_status_note_required',message:'Add context for a delayed, cancelled or diverted flight.'});
 const outcome=await req.dbTx(async c=>{
  const db=(sql,params)=>c.query(sql,params),locked=await lockJourneyForMobility(db,org,j.id);
  if(!locked)return {error:'journey_not_found'};
  if(TERMINAL_STATUSES.includes(locked.status))return {error:'journey_terminal'};
  if(!locked.flight_number)return {error:'flight_reference_required'};
  const roles=await activeDutyRoles(db,org,j.id,req.user.id);
  if(!isMobilityManager(req.user)&&!roles.some(r=>['cpo','meet_greet','business_assurance_officer','dispatcher'].includes(r)))return {error:'journey_not_found'};
  const up=await db("UPDATE sjm_journeys SET flight_status=$1,flight_status_source='operator_entered',flight_status_observed_at=NOW(),flight_status_note=$2,updated_by=$3,updated_at=NOW() WHERE id=$4 AND org_id=$5 AND deleted_at IS NULL AND status NOT IN ('closed','cancelled','aborted') RETURNING id,flight_status,flight_status_source,flight_status_observed_at",[flight,clean||null,req.user.id,j.id,org]);
  if(!up.rows.length)return {error:'journey_terminal'};
  await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'flight_status_operator_update',$4,$5,'operator')",[org,j.id,req.user.id,'Flight status entered by field operator',JSON.stringify({previous_status:locked.flight_status||'unknown',flight_status:flight,evidence_class:'OPERATOR_ENTERED_UNVERIFIED',classification:'INTERNAL_OPERATIONS',note:clean||null,source:'operator_entered'})]);
  return {data:up.rows[0]};
 });
 if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
 if(outcome?.error==='journey_terminal')return res.status(409).json({error:'journey_terminal'});
 if(outcome?.error==='flight_reference_required')return res.status(409).json({error:'flight_reference_required',message:'Record a flight number before entering status.'});
 res.setHeader('Cache-Control','no-store');res.json({data:outcome.data,provenance:{source:'operator_entered',evidence_class:'OPERATOR_ENTERED_UNVERIFIED',provider_feed_connected:false}});
}));
router.get('/journeys/:id',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id;
  const outcome=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const locked=await lockJourneyForMobilityRead(db,org,req.params.id);
    if(!locked)return {error:'journey_not_found'};
    const j=await journeyById(db,org,req.params.id);
    if(!j)return {error:'journey_not_found'};
    const dutyRoles=await activeDutyRoles(db,org,j.id,req.user.id);
    if(!canAccessJourney(req.user,dutyRoles))return {error:'journey_not_found'};
    const [stops,events,telemetry]=await Promise.all([
      stopsFor(db,org,j.id),
      eventsFor(db,org,j.id,200,req.user,dutyRoles),
      telemetryFor(db,org,j)
    ]);
    const assessment=parseJson(j.route_assessment,null);
    const travelReadiness=await loadTravelReadiness(db,j,'departure');
    const safe=journeyForDutyViewer(j,events,req.user,dutyRoles);
    return {data:{...safe,stops,duty_roles:dutyRoles,telemetry_snapshot:telemetry,readiness_checklist:[...readinessChecklist(j,stops,assessment,telemetry),...travelReadinessChecklist(j,travelReadiness)]}};
  });
  if(outcome?.error)return res.status(404).json({error:'journey_not_found'});
  res.setHeader('Cache-Control','no-store');
  res.json({data:outcome.data});
}));

router.patch('/journeys/:id',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
  if(!['requested','planning'].includes(j.status))return res.status(409).json({error:'journey_not_editable'});
  const b=req.body||{};
  const acknowledgementError=revisionAcknowledgementError(b);
  if(acknowledgementError)return res.status(400).json({error:'revision_acknowledgement_required',message:acknowledgementError});
  const stops=b.stops===undefined?await stopsFor(req.db,org,j.id):b.stops;
  const candidate={title:b.title??j.title,purpose:b.purpose??j.purpose,origin_label:b.origin_label??j.origin_label,origin_lat:b.origin_lat==null?Number(j.origin_lat):b.origin_lat,origin_lng:b.origin_lng==null?Number(j.origin_lng):b.origin_lng,destination_label:b.destination_label??j.destination_label,destination_lat:b.destination_lat==null?Number(j.destination_lat):b.destination_lat,destination_lng:b.destination_lng==null?Number(j.destination_lng):b.destination_lng,planned_departure_at:b.planned_departure_at??j.planned_departure_at,planned_arrival_at:b.planned_arrival_at??j.planned_arrival_at,timezone:b.timezone??j.timezone,service_type:b.service_type??j.service_type??'executive_transfer',principal_reference:b.principal_reference===undefined?j.principal_reference:b.principal_reference,airport_code:b.airport_code===undefined?j.airport_code:b.airport_code,terminal:b.terminal===undefined?j.terminal:b.terminal,airline:b.airline===undefined?j.airline:b.airline,flight_number:b.flight_number===undefined?j.flight_number:b.flight_number,flight_scheduled_at:b.flight_scheduled_at===undefined?j.flight_scheduled_at:b.flight_scheduled_at,meet_greet_instructions:b.meet_greet_instructions===undefined?j.meet_greet_instructions:b.meet_greet_instructions,stops};
  if(!Array.isArray(stops))return res.status(400).json({error:'invalid_journey',message:'Stops must be an array.'});
  const normalized=stops.map(s=>({...s,lat:s.lat==null?null:Number(s.lat),lng:s.lng==null?null:Number(s.lng)}));
  const invalid=validateJourney({...candidate,stops:normalized,transport_mode:b.transport_mode??j.transport_mode});if(invalid)return res.status(400).json({error:'invalid_journey',message:invalid});
  const clientId=b.client_id===undefined?j.client_id:(b.client_id||null);
  if(clientId){const r=await req.db('SELECT id FROM sjm_clients WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL',[clientId,org]);if(!r.rows.length)return res.status(404).json({error:'client_not_found_in_organisation'});}
  const editResult=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params),locked=await lockJourneyForMobility(db,org,j.id);
    if(!locked)return {error:'journey_not_found'};
    if(!['requested','planning'].includes(locked.status))return {error:'journey_not_editable'};
    if(locked.status!==j.status)return {error:'journey_state_changed'};
    const x=await c.query('UPDATE sjm_journeys SET title=$1,purpose=$2,client_id=$3,transport_mode=$4,origin_label=$5,origin_lat=$6,origin_lng=$7,destination_label=$8,destination_lat=$9,destination_lng=$10,planned_departure_at=$11,planned_arrival_at=$12,timezone=$13,status=\'requested\',planned_route=\'[]\'::jsonb,route_assessment=NULL,planning_started_at=NULL,assessment_pending_at=NULL,ready_for_review_at=NULL,human_review_decision=NULL,human_review_rationale=NULL,reviewed_by=NULL,reviewed_at=NULL,risk_acknowledgement=NULL,departure_readiness_acknowledgement=NULL,approved_by=NULL,approved_at=NULL,ready_to_depart_at=NULL,updated_by=$14,service_type=$17,principal_reference=$18,airport_code=$19,terminal=$20,airline=$21,flight_number=$22,flight_scheduled_at=$23,flight_status=\'unknown\',flight_status_source=\'not_recorded\',flight_status_observed_at=NULL,flight_status_note=NULL,meet_greet_instructions=$24,updated_at=NOW() WHERE id=$15 AND org_id=$16 AND status IN ($25,$26) RETURNING id',[txt(candidate.title,180),txt(candidate.purpose,1200),clientId,b.transport_mode||j.transport_mode,txt(candidate.origin_label,180),candidate.origin_lat,candidate.origin_lng,txt(candidate.destination_label,180),candidate.destination_lat,candidate.destination_lng,candidate.planned_departure_at||null,candidate.planned_arrival_at||null,tzValid(b.timezone||j.timezone)?(b.timezone||j.timezone):'Africa/Nairobi',req.user.id,j.id,org,candidate.service_type||'executive_transfer',txt(candidate.principal_reference,120)||null,txt(candidate.airport_code,4).toUpperCase()||null,txt(candidate.terminal,80)||null,txt(candidate.airline,100)||null,txt(candidate.flight_number,24).toUpperCase()||null,candidate.flight_scheduled_at||null,txt(candidate.meet_greet_instructions,2000)||null,'requested','planning']);
    if(!x.rows.length)return {error:'journey_state_changed'};
    if(b.stops!==undefined){await c.query('DELETE FROM sjm_journey_stops WHERE org_id=$1 AND journey_id=$2',[org,j.id]);for(let i=0;i<b.stops.length;i++){const s=b.stops[i];await c.query('INSERT INTO sjm_journey_stops (org_id,journey_id,sequence,name,stop_type,lat,lng,planned_arrival_at,planned_departure_at,duration_minutes,instructions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[org,j.id,i+1,txt(s.name,180),s.stop_type||'checkpoint',s.lat??null,s.lng??null,s.planned_arrival_at||null,s.planned_departure_at||null,s.duration_minutes??null,txt(s.instructions,1200)||null]);}}
    await c.query('INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,\'journey_revised\',$4,$5,\'operator\')',[org,j.id,req.user.id,'Journey revised; previous route assessment invalidated',JSON.stringify({revised_at:new Date().toISOString(),revision_acknowledgement:{confirmed:true,previous_route_assessment_and_release_authorisations_invalidated:true}})]);
    return {ok:true};
  });
  if(editResult?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(editResult?.error==='journey_not_editable')return res.status(409).json({error:'journey_not_editable'});
  if(editResult?.error==='journey_state_changed')return res.status(409).json({error:'journey_state_changed',message:'Another request changed this journey. Refresh before editing again.'});
  const latest=await journeyById(req.db,org,j.id);res.json({data:{...latest,stops:await stopsFor(req.db,org,j.id)}});
}));
router.post('/journeys/:id/plan',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const policyError=planRequestPolicyError(req.body);
  if(policyError)return res.status(400).json({error:'client_risk_threshold_not_authorized',message:policyError});
  const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
  if(!['requested','planning'].includes(j.status))return res.status(409).json({error:'journey_not_plannable',message:'This journey is not in a claimable planning state. Replan after resolving the current assessment attempt.'});
  if(j.transport_mode!=='road')return res.status(409).json({error:'transport_mode_route_safety_unavailable',message:'The current Route Safety provider supports road routing only. This journey cannot be assessed or approved until a mode-specific route provider is configured.'});
  const routeStops=await stopsFor(req.db,org,j.id);
  if(routeStops.length>23)return res.status(422).json({error:'route_stop_limit_exceeded',message:'The configured road-routing providers support at most 23 intermediate stops per assessed journey.'});
  const claimed=await req.dbTx(async c=>{
    const first=await c.query("UPDATE sjm_journeys SET status='planning',planning_started_at=COALESCE(planning_started_at,NOW()),updated_by=$1,updated_at=NOW() WHERE id=$2 AND org_id=$3 AND status=$4 RETURNING id",[req.user.id,j.id,org,j.status]);
    if(!first.rows.length)return false;
    await c.query("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'journey_planning_started',$4,$5,'system')",[org,j.id,req.user.id,'Journey planning started',JSON.stringify({previous_status:j.status,stop_count:routeStops.length})]);
    const second=await c.query("UPDATE sjm_journeys SET status='assessment_pending',assessment_pending_at=NOW(),updated_at=NOW() WHERE id=$1 AND org_id=$2 AND status='planning' RETURNING id",[j.id,org]);
    if(!second.rows.length)throw new Error('journey_assessment_claim_lost');
    await c.query("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'route_assessment_started',$4,$5,'system')",[org,j.id,req.user.id,'Route Safety assessment requested',JSON.stringify({via_stop_count:routeStops.length})]);
    return true;
  });
  if(!claimed)return res.status(409).json({error:'journey_state_changed',message:'Another request changed this journey. Refresh before retrying.'});
  const viaPoints=routeStops.map(stop=>({lat:Number(stop.lat),lng:Number(stop.lng)}));
  let a;
  try {
    a=await analyseRoute({origin:{lat:Number(j.origin_lat),lng:Number(j.origin_lng)},destination:{lat:Number(j.destination_lat),lng:Number(j.destination_lng)},viaPoints,requestedBy:req.user.id,departureTime:j.planned_departure_at||undefined,avoidNightTravel:req.body?.avoid_night_travel===true,orgId:org});
  } catch(error) {
    const errorName=error instanceof Error&&/^[A-Za-z][A-Za-z0-9_]{0,59}$/.test(error.name)?error.name:'UnknownError';
    console.error('[SJM] Route Safety analysis failed',{journeyId:j.id,errorName});
    const failure=await recordRouteAssessmentFailure(req,j,req.user.id,'provider_error');
    if(!failure.changed)return res.status(409).json({error:'journey_state_changed',message:'The journey changed while Route Safety was evaluating it; failure state was not applied.'});
    return res.status(503).json({error:'route_assessment_unavailable',message:'Route Safety did not return a usable assessment. The journey is now in exception and must be replanned after the provider issue is resolved.'});
  }
  const assessmentUsable=routeAssessmentUsable(a);
  if(!assessmentUsable) {
    const failure=await recordRouteAssessmentFailure(req,j,req.user.id,'invalid_provider_response');
    if(!failure.changed)return res.status(409).json({error:'journey_state_changed',message:'The journey changed while Route Safety was evaluating it; failure state was not applied.'});
    return res.status(503).json({error:'route_assessment_unavailable',message:'Route Safety returned an incomplete assessment. The journey is now in exception and must be replanned after the provider issue is resolved.'});
  }
  const route=Array.isArray(a.recommended_route?.waypoints)?a.recommended_route.waypoints:[];
  const gateKnown=['GO','CONDITIONAL','HUMAN_REVIEW'].includes(a.safety_gate);
  const blocked=a.route_status==='blocked'||a.recommended_route?.blocked===true||a.safety_gate==='NO_GO';
  const nextStatus=a.route_status==='routed'&&gateKnown&&!blocked?'ready_for_review':'exception';
  const save=await mutateWithEvent(req,j,req.user.id,'route_assessed',nextStatus==='ready_for_review'?'Route assessment ready for authorised review':'Route assessment raised an exception; replan required',{safety_gate:a.safety_gate,route_status:a.route_status,risk_score:a.overall_risk_score,provider:a.routing_provider,waypoint_count:route.length,via_stop_count:routeStops.length,next_status:nextStatus},'system',
    db=>db("UPDATE sjm_journeys SET planned_route=$1,route_assessment=$2,status=$3,planned_distance_km=$4,planned_duration_minutes=$5,ready_for_review_at=CASE WHEN $3='ready_for_review' THEN NOW() ELSE NULL END,exception_at=CASE WHEN $3='exception' THEN NOW() ELSE NULL END,updated_by=$6,updated_at=NOW() WHERE id=$7 AND org_id=$8 AND status='assessment_pending' RETURNING id",[JSON.stringify(route),JSON.stringify(a),nextStatus,a.recommended_route?.distance_km??null,a.recommended_route?.estimated_duration_minutes??null,req.user.id,j.id,org]));
  if(!save.changed)return res.status(409).json({error:'journey_state_changed',message:'The journey changed while Route Safety was evaluating it; assessment evidence was not attached to a different state.'});
  const latest=await journeyById(req.db,org,j.id);res.json({data:{...latest,route_assessment:a,planned_route:route}});
}));
router.post('/journeys/:id/review',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyForRouteReview(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
  if(j.status!=='ready_for_review')return res.status(409).json({error:'journey_not_ready_for_review'});
  const a=parseJson(j.route_assessment,null);if(!a)return res.status(409).json({error:'route_assessment_required'});
  if(a.route_status==='blocked'||a.recommended_route?.blocked===true||a.safety_gate==='NO_GO')return res.status(409).json({error:'route_blocked',message:'A blocked/NO_GO route cannot be overridden through SJM.'});
  if(a.safety_gate!=='HUMAN_REVIEW')return res.status(409).json({error:'human_review_not_required'});
  const decision=req.body?.decision,rationale=txt(req.body?.rationale,1200);
  if(!['approve_with_controls','reject'].includes(decision)||rationale.length<30)return res.status(400).json({error:'review_rationale_required',message:'Choose a review decision and provide at least 30 characters of rationale.'});
  if(j.human_review_decision)return res.status(409).json({error:'route_review_already_recorded',message:'A route review decision is already recorded. Replan the journey before issuing a replacement decision.'});
  const nextStatus=decision==='reject'?'exception':'ready_for_review';
  const transition=await mutateWithEvent(req,j,req.user.id,'human_route_review',decision==='reject'?'Route review rejected; replan required':'Route review accepted with controls',{decision,rationale,safety_gate:a.safety_gate,risk_score:a.overall_risk_score,next_status:nextStatus},'operator',
    db=>db("UPDATE sjm_journeys SET human_review_decision=$1,human_review_rationale=$2,reviewed_by=$3,reviewed_at=NOW(),status=$4,exception_at=CASE WHEN $4='exception' THEN NOW() ELSE exception_at END,updated_by=$3,updated_at=NOW() WHERE id=$5 AND org_id=$6 AND status='ready_for_review' RETURNING id",[decision,rationale,req.user.id,nextStatus,j.id,org]),
    async(db,locked)=>{
      if(locked.status!==j.status||locked.status!=='ready_for_review')return {error:'journey_state_changed'};
      const snapshot=await readLockedRouteReviewSnapshot(db,org,j);
      if(!snapshot.matches||snapshot.current?.human_review_decision)return {error:'journey_state_changed'};
      const currentAssessment=parseJson(snapshot.current?.route_assessment,null);
      if(!currentAssessment||currentAssessment.route_status!=='routed'||currentAssessment.route_status==='blocked'||currentAssessment.recommended_route?.blocked===true||currentAssessment.safety_gate!=='HUMAN_REVIEW'||currentAssessment.safety_gate==='NO_GO')return {error:'journey_state_changed'};
      return null;
    });
  if(!transition.changed)return res.status(409).json({error:transition.error||'journey_state_changed'});
  res.json({data:await journeyById(req.db,org,j.id)});
}));
router.post('/journeys/:id/approve',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyForRouteReview(req.db,org,req.params.id);if(!j)return res.status(404).json({error:'journey_not_found'});
  if(j.status!=='ready_for_review')return res.status(409).json({error:'journey_not_ready_for_review'});
  const a=parseJson(j.route_assessment,null),gate=approvalGate(a,j.human_review_decision,req.body?.risk_acknowledgement);
  if(!gate.ok)return res.status(409).json({error:gate.code,message:gate.message});
  if(j.human_review_decision==='reject')return res.status(409).json({error:'route_review_rejected'});
  const ack=txt(req.body?.risk_acknowledgement,1200)||null;
  let travelReadiness=null;
  const transition=await mutateWithEvent(req,j,req.user.id,'journey_approved','Journey approved by authorised dispatcher',()=>({safety_gate:a.safety_gate,risk_acknowledgement_recorded:Boolean(ack),human_review_decision:j.human_review_decision||null,travel_readiness:travelReadiness?.counts||null}),'operator',
    db=>db("UPDATE sjm_journeys SET status='approved',approved_by=$1,approved_at=NOW(),risk_acknowledgement=$2,updated_by=$1,updated_at=NOW() WHERE id=$3 AND org_id=$4 AND status='ready_for_review' RETURNING id",[req.user.id,ack,j.id,org]),
    async(db,locked)=>{
      if(locked.status!==j.status||locked.status!=='ready_for_review')return {error:'journey_state_changed'};
      const snapshot=await readLockedRouteReviewSnapshot(db,org,j);
      if(!snapshot.matches)return {error:'journey_state_changed'};
      const currentDecision=snapshot.current?.human_review_decision||null;
      const currentGate=approvalGate(parseJson(snapshot.current?.route_assessment,null),currentDecision,ack);
      if(!currentGate.ok||currentDecision==='reject')return {error:'journey_state_changed'};
      travelReadiness=await loadTravelReadiness(db,locked,'approval');
      if(!travelReadiness.ready)return {error:'travel_readiness_blocked',details:travelReadiness};
      return null;
    });
  if(transition.error==='travel_readiness_blocked')return res.status(409).json({error:'travel_readiness_blocked',phase:transition.details.phase,blockers:transition.details.blockers,warnings:transition.details.warnings,counts:transition.details.counts});
  if(!transition.changed)return res.status(409).json({error:transition.error||'journey_state_changed'});
  res.json({data:await journeyById(req.db,org,j.id)});
}));
router.post('/journeys/:id/lifecycle',authorize('admin','dispatcher','operator'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);const dutyRoles=await requireJourneyAccess(req,res,j);if(!dutyRoles)return;
  const action=req.body?.action;
  const authorityError=lifecycleAuthorityError(req.user,dutyRoles,action);if(authorityError)return res.status(403).json(authorityError);
  if(action==='close'){
    if(j.status!=='arrival_pending_verification')return res.status(409).json({error:'arrival_verification_not_pending'});
    if(!['admin','dispatcher'].includes(String(req.user.role||'').toLowerCase()))return res.status(403).json({error:'supervisor_attestation_required',message:'Only an authorised admin or dispatcher may close a journey after recording an arrival attestation.'});
    const note=txt(req.body?.reason,1200);
    if(note.length<30)return res.status(400).json({error:'arrival_attestation_required',message:'Record at least 30 characters explaining how arrival was verified. This is a supervisor attestation, not GPS proof.'});
    const transition=await mutateWithEvent(req,j,req.user.id,'journey_closed','Journey closed after authorised arrival attestation',{verification_source:'supervisor_attestation',gps_verified:false,rationale:note},'operator',
      db=>db("UPDATE sjm_journeys SET status='closed',closed_at=NOW(),completed_at=NOW(),arrival_confirmed_at=NOW(),arrival_verification_source='supervisor_attestation',arrival_verification_note=$1,updated_by=$2,updated_at=NOW() WHERE id=$3 AND org_id=$4 AND status='arrival_pending_verification' RETURNING id",[note,req.user.id,j.id,org]),async(db,locked)=>{
        if(locked.status!==j.status)return {error:'journey_state_changed'};
        const roles=await activeDutyRoles(db,org,j.id,req.user.id);
        if(!canAccessJourney(req.user,roles))return {error:'journey_not_found'};
        if(!isMobilityManager(req.user))return {error:'lifecycle_authority_revoked',details:{error:'supervisor_attestation_required',message:'Only an authorised admin or dispatcher may close this journey.'}};
        return null;
      });
    if(transition.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
    if(transition.error==='lifecycle_authority_revoked')return res.status(403).json(transition.details);
    if(!transition.changed)return res.status(409).json({error:'journey_state_changed'});
    return res.json({data:await journeyById(req.db,org,j.id),arrival_evidence_class:'SUPERVISOR_ATTESTED_NOT_GPS'});
  }
  const step=lifecycleTransition(j.status,action);
  if(!step)return res.status(409).json({error:'invalid_lifecycle_transition',current_status:j.status,requested_action:action,allowed_actions:Object.entries(LIFECYCLE_TRANSITIONS).filter(([,v])=>v.from.includes(j.status)).map(([k])=>k).concat(j.status==='arrival_pending_verification'?['close']:[])});
  const reason=txt(req.body?.reason,1200);
  if(step.reasonRequired&&reason.length<10)return res.status(400).json({error:'lifecycle_reason_required',message:'Record at least 10 characters explaining this operational decision.'});
  let readiness='';
  if(action==='ready_to_depart'){
    readiness=txt(req.body?.readiness_acknowledgement,1200);
    if(readiness.length<15)return res.status(400).json({error:'departure_readiness_acknowledgement_required',message:'Record at least 15 characters confirming departure readiness checks.'});
  }
  if(action==='arrive'){
    const stops=await stopsFor(req.db,org,j.id),pending=stops.filter(s=>s.stop_status==='planned');
    if(pending.length&&req.body?.confirm_outstanding_stops!==true)return res.status(409).json({error:'stops_outstanding',outstanding_count:pending.length,message:'Explicitly acknowledge outstanding stops before requesting arrival verification.'});
  }
  const params=[step.to,req.user.id,j.id,org,step.from];
  let sql='UPDATE sjm_journeys SET status=$1,updated_by=$2,updated_at=NOW()';
  if(step.timestamp&&!step.clearPlan)sql+=','+step.timestamp+'=NOW()';
  if(action==='ready_to_depart'){sql+=',departure_readiness_acknowledgement=$6';params.push(readiness);}
  if(step.clearPlan){
    sql+=",planned_route='[]'::jsonb,route_assessment=NULL,planned_distance_km=NULL,planned_duration_minutes=NULL,planning_started_at=NOW(),assessment_pending_at=NULL,ready_for_review_at=NULL,human_review_decision=NULL,human_review_rationale=NULL,reviewed_by=NULL,reviewed_at=NULL,risk_acknowledgement=NULL,departure_readiness_acknowledgement=NULL,approved_by=NULL,approved_at=NULL,ready_to_depart_at=NULL,paused_at=NULL,exception_at=NULL,arrival_pending_verification_at=NULL,arrival_confirmed_at=NULL,arrival_verification_source=NULL,arrival_verification_note=NULL,closed_at=NULL,completed_at=NULL,on_hold_at=NULL";
  }
  sql+=' WHERE id=$3 AND org_id=$4 AND status=ANY($5::text[]) RETURNING id';
  let travelReadiness=null;
  const summaries={
    ready_to_depart:'Journey marked ready to depart',
    start:'Journey started',
    pause:'Journey paused',
    resume:'Journey resumed',
    raise_exception:'Operational exception raised',
    arrive:'Arrival pending verification',
    hold:'Journey placed on hold',
    cancel:'Journey cancelled',
    abort:'Journey aborted',
    replan:'Journey returned to planning; prior route and approvals invalidated',
  };
  const transition=await mutateWithEvent(req,j,req.user.id,'journey_'+action,summaries[action]||'Journey lifecycle updated',()=>({reason:reason||null,previous_status:j.status,next_status:step.to,readiness_acknowledgement:action==='ready_to_depart'?readiness:null,confirmed_outstanding_stops:req.body?.confirm_outstanding_stops===true,route_and_approval_invalidated:step.clearPlan===true,travel_readiness:travelReadiness?.counts||null}),'operator',db=>db(sql,params),async(db,locked)=>{
    if(locked.status!==j.status)return {error:'journey_state_changed'};
    const roles=await activeDutyRoles(db,org,j.id,req.user.id);
    if(!canAccessJourney(req.user,roles))return {error:'journey_not_found'};
    const currentAuthority=lifecycleAuthorityError(req.user,roles,action);
    if(currentAuthority)return {error:'lifecycle_authority_revoked',details:currentAuthority};
    if(action==='ready_to_depart'){
      travelReadiness=await loadTravelReadiness(db,locked,'departure');
      if(!travelReadiness.ready)return {error:'travel_readiness_blocked',details:travelReadiness};
    }
    return null;
  });
  if(transition.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(transition.error==='lifecycle_authority_revoked')return res.status(403).json(transition.details);
  if(transition.error==='travel_readiness_blocked')return res.status(409).json({error:'travel_readiness_blocked',phase:transition.details.phase,blockers:transition.details.blockers,warnings:transition.details.warnings,counts:transition.details.counts});
  if(!transition.changed)return res.status(409).json({error:'journey_state_changed'});
  res.json({data:await journeyById(req.db,org,j.id)});
}));
router.patch('/journeys/:id/stops/:stopId/status',authorize('admin','dispatcher','operator'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);const dutyRoles=await requireJourneyAccess(req,res,j);if(!dutyRoles)return;
  if(!isMobilityManager(req.user)&&!dutyRoles.some(role=>['driver','backup_driver'].includes(role)))return res.status(403).json({error:'driver_authority_required',message:'Stop completion is a driver duty. CPOs and security escorts should submit their duty-specific field check-ins.'});
  if(!['in_progress','paused','arrival_pending_verification'].includes(j.status))return res.status(409).json({error:'journey_not_active_for_stop_confirmation'});
  const status=req.body?.status;if(!['reached','skipped'].includes(status))return res.status(400).json({error:'invalid_stop_status'});
  const hasLat=req.body?.actual_lat!=null,hasLng=req.body?.actual_lng!=null;if(hasLat!==hasLng||(hasLat&&!validCoordinate(req.body.actual_lat,req.body.actual_lng)))return res.status(400).json({error:'invalid_actual_coordinates'});
  const write=await mutateWithEvent(req,j,req.user.id,'stop_'+status,row=>'Stop '+status+': '+row.name,row=>({stop_id:row.id,sequence:row.sequence,actual_coordinates_supplied:hasLat}),'operator',
    db=>db("UPDATE sjm_journey_stops SET stop_status=$1,confirmed_at=NOW(),actual_lat=$2,actual_lng=$3,confirmation_source='operator_confirmed' WHERE id=$4 AND journey_id=$5 AND org_id=$6 AND stop_status='planned' RETURNING id,sequence,name,stop_status,confirmed_at,actual_lat,actual_lng,confirmation_source",[status,hasLat?req.body.actual_lat:null,hasLng?req.body.actual_lng:null,req.params.stopId,j.id,org]),async(db,locked)=>{
      if(locked.status!==j.status)return {error:'journey_state_changed'};
      if(!['in_progress','paused','arrival_pending_verification'].includes(locked.status))return {error:'journey_not_active_for_stop_confirmation'};
      const roles=await activeDutyRoles(db,org,j.id,req.user.id);
      if(!canAccessJourney(req.user,roles))return {error:'journey_not_found'};
      if(!isMobilityManager(req.user)&&!roles.some(role=>['driver','backup_driver'].includes(role)))return {error:'driver_authority_required',details:{error:'driver_authority_required',message:'Stop completion is a driver duty. CPOs and security escorts should submit their duty-specific field check-ins.'}};
      return null;
    });
  if(write.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(write.error==='journey_not_active_for_stop_confirmation')return res.status(409).json({error:'journey_not_active_for_stop_confirmation'});
  if(write.error==='driver_authority_required')return res.status(403).json(write.details);
  if(write.error==='journey_state_changed')return res.status(409).json({error:'journey_state_changed'});
  if(!write.changed)return res.status(404).json({error:'stop_not_found_or_already_resolved'});
  return res.json({data:write.result.rows[0],evidence_class:'OPERATOR_CONFIRMED'});
}));
router.post('/journeys/:id/events',authorize('admin','dispatcher'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,j=await journeyById(req.db,org,req.params.id);const dutyRoles=await requireJourneyAccess(req,res,j);if(!dutyRoles)return;
  if(TERMINAL_STATUSES.includes(j.status))return res.status(409).json({error:'journey_closed'});
  const type=req.body?.event_type,summary=txt(req.body?.summary,500);if(!EVENT_TYPES.includes(type)||summary.length<4)return res.status(400).json({error:'invalid_operational_event',allowed_event_types:EVENT_TYPES});
  const detail={note:txt(req.body?.detail,2000),severity:['low','medium','high','critical'].includes(req.body?.severity)?req.body.severity:null,classification:classificationForGenericEvent(type),publication_authority:type==='client_update'?'admin_or_dispatcher':null};
  const r=await event(req.db,j,req.user.id,type,summary,detail,'operator');res.status(201).json({data:{id:r.rows[0].id,created_at:r.rows[0].created_at,event_type:type,summary,detail,source:'operator'}});
}));
router.post('/journeys/:id/reports',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id,jid=req.params.id,type=req.body?.report_type||'daily';
  if(!/^[0-9a-f-]{36}$/i.test(String(jid)))return res.status(400).json({error:'invalid_journey_id'});
  if(!REPORT_TYPES.includes(type))return res.status(400).json({error:'invalid_report_type',allowed:REPORT_TYPES});
  if(req.body?.report_date!=null&&!validDateOnly(req.body.report_date))return res.status(400).json({error:'invalid_report_date',message:'report_date must be a real calendar date in YYYY-MM-DD format.'});
  const result=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    await db('SELECT id FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL FOR UPDATE',[jid,org]);
    const j=await journeyById(db,org,jid);
    if(!j)return {error:'journey_not_found'};
    const dutyRoles=await activeDutyRoles(db,org,j.id,req.user.id);if(!canAccessJourney(req.user,dutyRoles))return {error:'journey_not_found'};
    if(type==='closeout'&&j.status!=='closed')return {error:'closeout_requires_closed_journey'};
    await db('SELECT id FROM sjm_journey_stops WHERE org_id=$1 AND journey_id=$2 FOR SHARE',[org,j.id]);
    const p=j.client_id?await db('SELECT report_timezone FROM sjm_client_profiles WHERE org_id=$1 AND client_id=$2 LIMIT 1',[org,j.client_id]):{rows:[]};
    const approvedDossier=await db("SELECT id FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 AND status='APPROVED' ORDER BY revision DESC LIMIT 1",[org,j.id]);
    const timezone=reportTimezoneForJourney(j,p.rows[0]?.report_timezone,approvedDossier.rows.length>0);
    const date=req.body?.report_date||dateInTimezone(new Date(),timezone);
    const snapshot=await reportSnapshot(db,org,j,type,date);
    const write=await db('INSERT INTO sjm_reports (org_id,journey_id,report_type,report_date,schema_version,data,generated_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,journey_id,report_type,report_date,generated_at',[org,j.id,type,date,snapshot.schema_version,JSON.stringify(snapshot),req.user.id]);
    const row=write.rows[0];
    await event(db,j,req.user.id,'report_generated','SJM '+type+' report generated',{report_id:row.id,report_date:date,schema_version:snapshot.schema_version},'operator');
    return {data:row,snapshot};
  });
  if(result.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(result.error==='closeout_requires_closed_journey')return res.status(409).json({error:result.error,message:'Generate a closeout report only after the journey has been closed with its required arrival attestation.'});
  res.status(201).json({data:result.data,snapshot:result.snapshot});
}));
router.get('/reports/:reportId',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id;
  const outcome=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const r=await db('SELECT id,journey_id,report_type,report_date,schema_version,data,generated_at FROM sjm_reports WHERE id=$1 AND org_id=$2 LIMIT 1',[req.params.reportId,org]);
    if(!r.rows.length)return {error:'report_not_found'};
    const reportRow=r.rows[0];
    if(reportRow.journey_id){
      const locked=await lockJourneyForMobilityRead(db,org,reportRow.journey_id);
      if(!locked)return {error:'report_not_found'};
    }
    const dutyRoles=reportRow.journey_id?await activeDutyRoles(db,org,reportRow.journey_id,req.user.id):[];
    if(!canAccessReport(req.user,reportRow,dutyRoles))return {error:'report_not_found'};
    return {data:{...reportRow,data:parseJson(reportRow.data,{})}};
  });
  if(outcome?.error)return res.status(404).json({error:'report_not_found'});
  res.setHeader('Cache-Control','no-store');res.json({data:outcome.data});
}));
router.get('/reports/:reportId/download',authorize('admin','dispatcher','operator','analyst'),asyncHandler(async(req,res)=>{
  const org=req.user.org_id;
  const outcome=await req.dbTx(async c=>{
    const db=(sql,params)=>c.query(sql,params);
    const r=await db('SELECT id,journey_id,data,report_type,report_date FROM sjm_reports WHERE id=$1 AND org_id=$2 LIMIT 1',[req.params.reportId,org]);
    if(!r.rows.length)return {error:'report_not_found'};
    const reportRow=r.rows[0];
    if(reportRow.journey_id){
      const locked=await lockJourneyForMobilityRead(db,org,reportRow.journey_id);
      if(!locked)return {error:'report_not_found'};
    }
    const dutyRoles=reportRow.journey_id?await activeDutyRoles(db,org,reportRow.journey_id,req.user.id):[];
    if(!canAccessReport(req.user,reportRow,dutyRoles))return {error:'report_not_found'};
    return {data:{...reportRow,data:parseJson(reportRow.data,{})}};
  });
  if(outcome?.error)return res.status(404).json({error:'report_not_found'});
  const reportRow=outcome.data,report=reportRow.data,format=String(req.query.format||'PDF').toUpperCase(),name=('sonalit-sjm-'+(report.journey?.reference||reportRow.id)+'-'+(reportRow.report_date||'report')).replace(/[^a-z0-9-]/gi,'-');
  res.setHeader('Cache-Control','no-store');
  if(format==='CSV'){res.setHeader('Content-Type','text/csv; charset=utf-8');res.setHeader('Content-Disposition','attachment; filename="'+name+'.csv"');return res.send('\uFEFF'+toCsv(report));}
  if(format!=='PDF')return res.status(400).json({error:'unsupported_report_format',allowed:['PDF','CSV']});
  res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition','attachment; filename="'+name+'.pdf"');
  const doc=new PDFDocument({size:'A4',margin:42});doc.pipe(res);renderPdf(doc,report);
}));

module.exports=router;
module.exports.__scheduler={reportSnapshot,dateInTimezone,reportTimezoneForJourney};
module.exports.__test={validCoordinate,validateStop,validateJourney,airportReferenceForSearch,airportLocationCandidates,mergeLocationCandidates,validateServiceDetails,dutyEventAllowed,validateFieldEventInput,isMobilityManager,canAccessJourney,canAccessReport,lifecycleAuthorityError,isInternalOperationalEvent,isClientSafeEvent,classificationForGenericEvent,eventVisibleToDuty,journeyForViewer,journeyForDutyViewer,approvalGate,dateInTimezone,validDateOnly,csvCell,toCsv,lifecycleTransition,DEFAULT_TEMPLATE,SECTIONS,REPORT_TYPES,REPORT_TITLES,dailyReportSchedulerAvailable,mutateWithEvent,recordRouteAssessmentFailure,freshnessFor,latestObservedAt,telemetryFor,readinessChecklist,travelReadinessChecklist,changeEventsFor,managementSummaryCounts,eventsForReport,planRequestPolicyError,revisionAcknowledgementError,enabledReportSections,normaliseReportTemplate,TRAVEL_DOSSIER_SECTIONS,REPORT_TEMPLATE_VERSION,reportFocusSections,reportDossierView,journeyRegisterFilterSql,journeyRegisterOrderSql,sameRouteReviewSnapshot,readLockedRouteReviewSnapshot,journeyForRouteReview,lockJourneyForMobility,lockJourneyForMobilityRead,readLockedAssignmentRows,routeAssessmentUsable,syncJourneyCommsChannel};
