'use strict';

const crypto = require('crypto');
const express = require('express');
const { asyncHandler } = require('../middleware/error');

const router = express.Router({ mergeParams: true });
const MANAGERS = new Set(['admin','dispatcher']);
const DUTY_ROLES = new Set(['driver','backup_driver','cpo','meet_greet','security_escort','business_assurance_officer','dispatcher']);
const VEHICLE_INSPECTION_ROLES = new Set(['driver','backup_driver','cpo','dispatcher']);
const THREAT_LEVELS = new Set(['NEGLIGIBLE','LOW','MODERATE','SUBSTANTIAL','SEVERE','CRITICAL']);
const RISK_CATEGORIES = new Set(['armed_conflict','crime','security_force_activity','ethnic_or_community_violence','political_or_civil_unrest','road_security','medical_or_health','natural_or_environmental','aviation','regulatory_or_checkpoint','communications','other']);
const RISK_LIKELIHOODS = new Set(['RARE','UNLIKELY','POSSIBLE','LIKELY','ALMOST_CERTAIN']);
const RISK_IMPACTS = new Set(['INSIGNIFICANT','MINOR','MODERATE','MAJOR','SEVERE']);
const RISK_TREATMENT_STATES = new Set(['OPEN','IN_PROGRESS','ACCEPTED','CLOSED']);
const LOCATION_TYPES = new Set(['airport','lodging','office','hospital','police','fire','embassy','assembly_point','other']);
const INCIDENT_TYPES = new Set(['vehicle_breakdown','road_traffic_collision','medical_assistance','security_concern','communications_failure','flight_disruption','other']);
const SEVERITIES = new Set(['LOW','MODERATE','HIGH','CRITICAL']);
const INCIDENT_STATES = new Set(['OPEN','MONITORING','RESOLVED','CLOSED']);
const INCIDENT_COMMAND_EVENT_TYPES = new Set([
  'NOTIFICATION_SENT','CONTACT_UNREACHABLE','ACKNOWLEDGEMENT_RECEIVED','DECISION_RECORDED',
  'MEDICAL_DESTINATION_CONFIRMED','EVACUATION_ACTIVATED','EVACUATION_COMPLETED',
]);
const INCIDENT_COMMAND_RECIPIENT_ROLES = new Set([
  'SOC','SOC_MANAGER','TEAM_LEADER','CLIENT_SECURITY_POC','DUTY_MANAGER','POLICE',
  'MEDICAL_PROVIDER','AIR_AMBULANCE','ROC','OTHER',
]);
const INCIDENT_COMMAND_METHODS = new Set(['PHONE','RADIO','SMS','EMAIL','WHATSAPP','IN_PERSON','OTHER']);
const INCIDENT_DECISION_ROLES = new Set(['TEAM_LEADER','SOC_MANAGER','DUTY_MANAGER','CLIENT_SECURITY_POC','DISPATCHER','OTHER']);
const INCIDENT_DESTINATION_TYPES = new Set([
  'PRIMARY_MEDICAL_PROVIDER','ALTERNATIVE_MEDICAL_PROVIDER','AIR_AMBULANCE','MEDICAL_FACILITY','AIRSTRIP','OTHER',
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VEHICLE_CHECKS = Object.freeze([
  'fuel','engine_oil','coolant','brake_fluid','electricals','tyres','spare_tyre_pressure',
  'spare_wheel','jack_wheel_brace','seatbelts','vehicle_documents','fire_extinguisher',
  'first_aid_kit','stretcher_if_required','warning_triangles','high_visibility_vests',
  'towing_equipment','communications','phone_charger','satellite_communications',
  'network_coverage','tracking_device','maps_navigation','food_water','roadside_safety',
]);
const CHECK_STATES = new Set(['PASS','HOLD','NOT_APPLICABLE']);
const NOT_APPLICABLE_CHECKS = new Set(['stretcher_if_required','satellite_communications']);

function clean(value, max=500) {
  return typeof value==='string' ? value.trim().slice(0,max) : '';
}
function manager(user) {
  return !!user && MANAGERS.has(String(user.role||'').toLowerCase());
}
function missionDossierRevisionForViewer(user,latest,approved) {
  // A pending draft is for managers to review. Field teams operate from the
  // approved mission brief until a replacement revision is formally approved.
  return manager(user) ? (latest || approved || null) : (approved || null);
}
function localDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(value+'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function dateInTimezone(value,timezone) {
  if(value===null||value===undefined||value==='')return null;
  const date=value instanceof Date?value:new Date(value);
  if(!Number.isFinite(date.getTime()))return null;
  try {
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    const read=type=>parts.find(part=>part.type===type)?.value||'';
    const result=read('year')+'-'+read('month')+'-'+read('day');
    return localDate(result)?result:null;
  } catch { return null; }
}
function validDateTime(value) {
  return typeof value==='string' && /(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/i.test(value) && Number.isFinite(Date.parse(value));
}
function email(value) {
  return !value || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length<=254);
}
function phone(value) {
  return !value || (typeof value==='string' && /^[+0-9() .\-/]{6,48}$/.test(value.trim()));
}
function list(value,max,normalise) {
  if(!Array.isArray(value)||value.length>max)return null;
  const output=[];
  for(const item of value) {
    const next=normalise(item);
    if(!next)return null;
    output.push(next);
  }
  return output;
}
function validateDossier(input) {
  if(!input || typeof input!=='object' || Array.isArray(input))return {error:'invalid_dossier'};
  const task=input.task_order&&typeof input.task_order==='object'?input.task_order:{};
  const profile=input.mission_profile&&typeof input.mission_profile==='object'?input.mission_profile:{};
  const threat=input.threat_assessment&&typeof input.threat_assessment==='object'?input.threat_assessment:{};
  const communications=input.communications_plan&&typeof input.communications_plan==='object'?input.communications_plan:{};
  const medicalInput=input.medical_evacuation_plan&&typeof input.medical_evacuation_plan==='object'?input.medical_evacuation_plan:{};
  const acceptance=task.client_acceptance&&typeof task.client_acceptance==='object'?task.client_acceptance:{};
  const deliverables=list(task.deliverables,30,item=>{
    if(!item||typeof item!=='object')return null;
    const name=clean(item.name,120),recipient=clean(item.recipient,160),time=clean(item.due_local_time,5);
    if(!name||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
    return {name,recipient:recipient||null,due_local_time:time,notes:clean(item.notes,500)||null};
  });
  const concerns=list(threat.concerns,30,item=>clean(item,600)||null);
  const recommendations=list(threat.recommendations,30,item=>clean(item,600)||null);
  const sources=list(threat.sources,20,item=>{
    if(!item||typeof item!=='object')return null;
    const label=clean(item.label,160),url=clean(item.url,500),observed_at=clean(item.observed_at,40);
    if(!label||!validDateTime(observed_at))return null;
    if(url && !/^https:\/\//i.test(url))return null;
    return {label,url:url||null,observed_at:new Date(observed_at).toISOString()};
  });
  const sourceLabels=new Set((sources||[]).map(source=>source.label.toLocaleLowerCase()));
  // Preserve incomplete rows in DRAFT revisions. Approval readiness, not draft
  // persistence, enforces the complete evidence/control/treatment contract.
  const riskRegister=list(threat.risk_register,40,item=>{
    if(!item||typeof item!=='object'||Array.isArray(item))return null;
    return {
      reference:clean(item.reference,40).toUpperCase(),
      category:clean(item.category,48).toLowerCase(),
      scenario:clean(item.scenario,1500),
      area_or_route:clean(item.area_or_route,240)||null,
      exposed_parties:clean(item.exposed_parties,240),
      likelihood:String(item.likelihood||'').toUpperCase(),
      impact:String(item.impact||'').toUpperCase(),
      inherent_level:String(item.inherent_level||'').toUpperCase(),
      existing_controls:clean(item.existing_controls,1800),
      further_treatment:clean(item.further_treatment,1800),
      control_owner:clean(item.control_owner,160),
      residual_level:String(item.residual_level||'').toUpperCase(),
      treatment_status:String(item.treatment_status||'').toUpperCase(),
      evidence_reference:clean(item.evidence_reference,160),
      review_trigger:clean(item.review_trigger,600),
    };
  });
  const duplicateRiskReferences=Array.isArray(riskRegister)&&new Set(riskRegister.map(item=>item.reference)).size!==riskRegister.length;
  const riskRegisterComplete=Array.isArray(riskRegister)&&riskRegister.length>0&&!duplicateRiskReferences&&riskRegister.every(item=>
    /^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(item.reference)&&RISK_CATEGORIES.has(item.category)&&item.scenario.length>=20&&
    Boolean(item.exposed_parties)&&RISK_LIKELIHOODS.has(item.likelihood)&&RISK_IMPACTS.has(item.impact)&&
    THREAT_LEVELS.has(item.inherent_level)&&item.existing_controls.length>=10&&item.further_treatment.length>=10&&
    Boolean(item.control_owner)&&THREAT_LEVELS.has(item.residual_level)&&RISK_TREATMENT_STATES.has(item.treatment_status)&&
    sourceLabels.has(item.evidence_reference.toLocaleLowerCase())&&item.review_trigger.length>=8
  );
  const locations=list(input.key_locations,40,item=>{
    if(!item||typeof item!=='object')return null;
    const kind=clean(item.kind,32),name=clean(item.name,160),address=clean(item.address,500);
    if(!LOCATION_TYPES.has(kind)||!name||!address||!phone(item.phone)||!clean(item.verification_source,160)||!validDateTime(item.verified_at))return null;
    const lat=item.latitude==null||item.latitude===''?null:Number(item.latitude);
    const lng=item.longitude==null||item.longitude===''?null:Number(item.longitude);
    if((lat===null)!==(lng===null)||(lat!==null&&(!Number.isFinite(lat)||lat<-90||lat>90||!Number.isFinite(lng)||lng<-180||lng>180)))return null;
    return {kind,name,address,phone:clean(item.phone,48)||null,latitude:lat,longitude:lng,
      verification_source:clean(item.verification_source,160)||null,
      verified_at:validDateTime(item.verified_at)?new Date(item.verified_at).toISOString():null,
      notes:clean(item.notes,800)||null};
  });
  const contacts=list(input.emergency_contacts,30,item=>{
    if(!item||typeof item!=='object')return null;
    const role=clean(item.role,80),name=clean(item.name,160),number=clean(item.phone,48);
    if(!role||!name||!number||!phone(number)||!email(item.email)||!validDateTime(item.verified_at))return null;
    return {role,name,phone:number,email:clean(item.email,254)||null,
      coverage_hours:clean(item.coverage_hours,80)||null,
      verified_at:validDateTime(item.verified_at)?new Date(item.verified_at).toISOString():null};
  });
  const taskOrder={
    task_number:clean(task.task_number,80),
    agreement_reference:clean(task.agreement_reference,160)||null,
    agreement_date:localDate(task.agreement_date)?task.agreement_date:null,
    task_name:clean(task.task_name,180),
    service:clean(task.service,120),
    proposed_start_date:localDate(task.proposed_start_date)?task.proposed_start_date:null,
    probable_end_date:localDate(task.probable_end_date)?task.probable_end_date:null,
    estimated_duration_days:Number.isInteger(Number(task.estimated_duration_days))&&Number(task.estimated_duration_days)>0?Number(task.estimated_duration_days):null,
    scope:clean(task.scope,4000),
    deliverables:deliverables||[],
    client_acceptance:{
      status:['PENDING','ACCEPTED','DECLINED'].includes(String(acceptance.status||'').toUpperCase())?String(acceptance.status).toUpperCase():'PENDING',
      accepted_by:clean(acceptance.accepted_by,160)||null,
      position:clean(acceptance.position,120)||null,
      accepted_at:validDateTime(acceptance.accepted_at)?new Date(acceptance.accepted_at).toISOString():null,
      reference:clean(acceptance.reference,120)||null,
    },
  };
  const missionProfile={
    client_point_of_contact:clean(profile.client_point_of_contact,160)||null,
    client_point_of_contact_role:clean(profile.client_point_of_contact_role,120)||null,
    client_point_of_contact_email:email(profile.client_point_of_contact_email)?clean(profile.client_point_of_contact_email,254)||null:null,
    client_point_of_contact_phone:phone(profile.client_point_of_contact_phone)?clean(profile.client_point_of_contact_phone,48)||null:null,
    support_type:clean(profile.support_type,120)||null,
    attire:clean(profile.attire,120)||null,
    task_lead_reference:clean(profile.task_lead_reference,120)||null,
    command_post:clean(profile.command_post,180)||null,
    mission_area:clean(profile.mission_area,180)||null,
  };
  const assessmentDate=validDateTime(threat.assessed_at)?new Date(threat.assessed_at).toISOString():null;
  const reviewDueDate=validDateTime(threat.review_due_at)?new Date(threat.review_due_at).toISOString():null;
  const threatAssessment={
    reference:clean(threat.reference,120)||null,
    level:String(threat.level||'').toUpperCase(),
    assessed_at:assessmentDate,
    review_due_at:reviewDueDate,
    summary:clean(threat.summary,2500),
    concerns:concerns||[],
    recommendations:recommendations||[],
    sources:sources||[],
    risk_register:riskRegister||[],
    assessed_by_reference:clean(threat.assessed_by_reference,120)||null,
  };
  const normaliseMedicalProvider=raw=>{
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const name=clean(raw.name,160),location=clean(raw.location,300),phoneNumber=clean(raw.phone,48);
    const emailAddress=clean(raw.email,254),verificationSource=clean(raw.verification_source,240);
    const verifiedAt=validDateTime(raw.verified_at)?new Date(raw.verified_at).toISOString():null;
    if(name.length<2||location.length<3||(!phoneNumber&&!emailAddress)||
      (phoneNumber&&!phone(phoneNumber))||(emailAddress&&!email(emailAddress))||
      !verificationSource||!verifiedAt||Date.parse(verifiedAt)>Date.now()+5*60*1000)return null;
    return {name,location,phone:phoneNumber||null,email:emailAddress||null,
      verification_source:verificationSource,verified_at:verifiedAt,coverage_notes:clean(raw.coverage_notes,600)||null};
  };
  const primaryProvider=normaliseMedicalProvider(medicalInput.primary_provider);
  const alternativeProvider=normaliseMedicalProvider(medicalInput.alternative_provider);
  const airAmbulanceProvider=normaliseMedicalProvider(medicalInput.air_ambulance_provider);
  const evacuationPointInput=medicalInput.nearest_evacuation_point&&typeof medicalInput.nearest_evacuation_point==='object'?medicalInput.nearest_evacuation_point:{};
  const pointName=clean(evacuationPointInput.name,160),pointKind=String(evacuationPointInput.kind||'').toUpperCase();
  const pointLocation=clean(evacuationPointInput.location,300),pointSource=clean(evacuationPointInput.verification_source,240);
  const pointVerifiedAt=validDateTime(evacuationPointInput.verified_at)?new Date(evacuationPointInput.verified_at).toISOString():null;
  const evacuationPoint=['MEDICAL_FACILITY','AIRSTRIP'].includes(pointKind)&&pointName.length>=2&&pointLocation.length>=3&&
    pointSource&&pointVerifiedAt&&Date.parse(pointVerifiedAt)<=Date.now()+5*60*1000
      ?{name:pointName,kind:pointKind,location:pointLocation,verification_source:pointSource,verified_at:pointVerifiedAt,
        phone:phone(evacuationPointInput.phone)?clean(evacuationPointInput.phone,48)||null:null}
      :null;
  const medicalPlan={
    primary_provider:primaryProvider,
    alternative_provider:alternativeProvider,
    air_ambulance_provider:airAmbulanceProvider,
    nearest_evacuation_point:evacuationPoint,
    response_notes:clean(medicalInput.response_notes,1800),
  };
  const hasSocEscalationContact=Array.isArray(contacts)&&contacts.some(contact=>/\bsoc\b/i.test(contact.role));
  const medicalPlanComplete=Boolean(primaryProvider&&alternativeProvider&&airAmbulanceProvider&&evacuationPoint&&medicalPlan.response_notes.length>=10&&hasSocEscalationContact);
  const comms={
    primary_method:clean(communications.primary_method,80)||null,
    channel_reference:clean(communications.channel_reference,160)||null,
    check_in_interval_minutes:Number.isInteger(Number(communications.check_in_interval_minutes))&&Number(communications.check_in_interval_minutes)>0?Math.min(1440,Number(communications.check_in_interval_minutes)):null,
    itinerary_update_time:/^([01]\d|2[0-3]):[0-5]\d$/.test(clean(communications.itinerary_update_time,5))?clean(communications.itinerary_update_time,5):'18:00',
    daily_report_time:/^([01]\d|2[0-3]):[0-5]\d$/.test(clean(communications.daily_report_time,5))?clean(communications.daily_report_time,5):'20:00',
    escalation_notes:clean(communications.escalation_notes,1200)||null,
  };
  const futureIntentions=clean(input.future_intentions,3000);
  const missing=[];
  if(!taskOrder.task_number)missing.push('Task order number');
  if(!taskOrder.task_name)missing.push('Task name');
  if(!taskOrder.service)missing.push('Service');
  if(!taskOrder.proposed_start_date||!taskOrder.probable_end_date||taskOrder.probable_end_date<taskOrder.proposed_start_date)missing.push('Valid task dates');
  if(!taskOrder.scope)missing.push('Task scope');
  if(!Array.isArray(deliverables))missing.push('Valid deliverables (each needs a name and local due time)');
  if(!THREAT_LEVELS.has(threatAssessment.level)||!threatAssessment.assessed_at||!threatAssessment.review_due_at||!threatAssessment.summary)missing.push('Current travel threat assessment');
  if(threatAssessment.assessed_at&&threatAssessment.review_due_at&&Date.parse(threatAssessment.review_due_at)<=Date.parse(threatAssessment.assessed_at))missing.push('Threat assessment review date after the assessment date');
  if(!Array.isArray(locations)||locations.length===0)missing.push('At least one valid key location with source and verification timestamp');
  if(!Array.isArray(contacts)||contacts.length===0)missing.push('At least one emergency contact with a verification timestamp');
  if(!hasSocEscalationContact)missing.push('A verified SOC escalation contact');
  if(!medicalPlanComplete)missing.push('Verified primary and alternative medical providers, air-ambulance provider, nearest suitable facility or airstrip, and casualty coordination notes');
  if(!Array.isArray(sources)||sources.length===0)missing.push('At least one dated threat-assessment source');
  if(!riskRegisterComplete)missing.push('A non-empty risk register is required; every entry must have a unique reference, matching dated source, controls, treatment owner and residual assessment');
  if(threatAssessment.assessed_at&&Date.parse(threatAssessment.assessed_at)>Date.now()+5*60*1000)missing.push('Threat assessment timestamp cannot be in the future');
  if(profile.client_point_of_contact_email&&!email(profile.client_point_of_contact_email))missing.push('Valid client point-of-contact email');
  if(profile.client_point_of_contact_phone&&!phone(profile.client_point_of_contact_phone))missing.push('Valid client point-of-contact phone number');
  return {
    value:{task_order:taskOrder,mission_profile:missionProfile,threat_assessment:threatAssessment,
      key_locations:locations||[],emergency_contacts:contacts||[],medical_evacuation_plan:medicalPlan,
      communications_plan:comms,future_intentions:futureIntentions},
    missing,
  };
}
function validateInspection(body) {
  if(!body||typeof body!=='object'||Array.isArray(body)||
    !VEHICLE_CHECKS.every(key=>CHECK_STATES.has(String(body.checklist?.[key]||''))))return null;
  if(!localDate(body.inspection_date))return null;
  const reasonInput=body.not_applicable_reasons;
  if(reasonInput!=null&&(typeof reasonInput!=='object'||Array.isArray(reasonInput)))return null;
  const reasons={};
  for(const [key,value] of Object.entries(reasonInput||{})) {
    if(!NOT_APPLICABLE_CHECKS.has(key)||body.checklist[key]!=='NOT_APPLICABLE')return null;
    if(typeof value!=='string'||value.trim().length<5||value.trim().length>400)return null;
    reasons[key]=value.trim();
  }
  const checklist=Object.fromEntries(VEHICLE_CHECKS.map(key=>[key,String(body.checklist[key])]));
  for(const key of NOT_APPLICABLE_CHECKS) {
    if(checklist[key]==='NOT_APPLICABLE'&&!reasons[key])return null;
  }
  if(VEHICLE_CHECKS.some(key=>checklist[key]==='NOT_APPLICABLE'&&!NOT_APPLICABLE_CHECKS.has(key)))return null;
  const notes=clean(body.notes,2000);
  const result=VEHICLE_CHECKS.every(key=>
    checklist[key]==='PASS'||
    (NOT_APPLICABLE_CHECKS.has(key)&&checklist[key]==='NOT_APPLICABLE'&&Boolean(reasons[key]))
  )?'PASS':'HOLD';
  return {inspection_date:body.inspection_date,checklist,not_applicable_reasons:reasons,result,notes:notes||null};
}

function eventTimeNotFuture(value, now = Date.now()) {
  const occurredAt = Date.parse(value || '');
  return Number.isFinite(occurredAt) && occurredAt <= now + 5 * 60 * 1000;
}

function eventTimeAtOrAfter(value, prerequisite) {
  const occurredAt = Date.parse(value || '');
  const prerequisiteAt = Date.parse(prerequisite || '');
  return Number.isFinite(occurredAt) && Number.isFinite(prerequisiteAt) && occurredAt >= prerequisiteAt;
}


function validateIncidentCommandEvent(body) {
  if(!body||typeof body!=='object'||Array.isArray(body))return {error:'invalid_incident_command_event'};
  const eventType=String(body.event_type||'').toUpperCase();
  const occurredAt=validDateTime(body.occurred_at)?new Date(body.occurred_at).toISOString():null;
  const note=clean(body.note,1500);
  if(!INCIDENT_COMMAND_EVENT_TYPES.has(eventType)||!occurredAt||!eventTimeNotFuture(occurredAt)||note.length<5)return {error:'invalid_incident_command_event'};
  const output={event_type:eventType,occurred_at:occurredAt,note,recipient_role:null,recipient_reference:null,
    contact_method:null,related_event_id:null,decision_owner_role:null,decision_owner_reference:null,
    decision_summary:null,destination_type:null,destination_reference:null};
  if(['NOTIFICATION_SENT','CONTACT_UNREACHABLE'].includes(eventType)) {
    const recipientRole=String(body.recipient_role||'').toUpperCase();
    const recipientReference=clean(body.recipient_reference,160);
    const contactMethod=String(body.contact_method||'').toUpperCase();
    if(!INCIDENT_COMMAND_RECIPIENT_ROLES.has(recipientRole)||recipientReference.length<2||!INCIDENT_COMMAND_METHODS.has(contactMethod))
      return {error:'invalid_incident_command_event'};
    Object.assign(output,{recipient_role:recipientRole,recipient_reference:recipientReference,contact_method:contactMethod});
  } else if(eventType==='ACKNOWLEDGEMENT_RECEIVED') {
    if(!UUID_RE.test(String(body.related_event_id||'')))return {error:'invalid_incident_command_event'};
    output.related_event_id=String(body.related_event_id);
  } else if(eventType==='DECISION_RECORDED') {
    const ownerRole=String(body.decision_owner_role||'').toUpperCase();
    const ownerReference=clean(body.decision_owner_reference,160);
    const decisionSummary=clean(body.decision_summary,1500);
    if(!INCIDENT_DECISION_ROLES.has(ownerRole)||ownerReference.length<2||decisionSummary.length<10)
      return {error:'invalid_incident_command_event'};
    Object.assign(output,{decision_owner_role:ownerRole,decision_owner_reference:ownerReference,decision_summary:decisionSummary});
  } else {
    const destinationType=String(body.destination_type||'').toUpperCase();
    const destinationReference=clean(body.destination_reference,180);
    if(!INCIDENT_DESTINATION_TYPES.has(destinationType)||destinationReference.length<2)
      return {error:'invalid_incident_command_event'};
    Object.assign(output,{destination_type:destinationType,destination_reference:destinationReference});
  }
  return {value:output};
}

function hasPriorSocNotification(events, decisionAt) {
  const decisionTime = Date.parse(decisionAt || '');
  if (!Number.isFinite(decisionTime) || !Array.isArray(events)) return false;
  return events.some(event =>
    event?.event_type === 'NOTIFICATION_SENT' &&
    event?.recipient_role === 'SOC' &&
    Number.isFinite(Date.parse(event.occurred_at || '')) &&
    Date.parse(event.occurred_at) <= decisionTime
  );
}

function validateDailyTaskReport(body) {
  if(!body||typeof body!=='object'||Array.isArray(body))return {error:'invalid_report_body'};
  const reportDate=clean(body.report_date,10);
  const dayNumber=Number(body.day_number);
  const taskUpdate=clean(body.task_update,5000);
  const issues=clean(body.issues,3000);
  const futureIntentions=clean(body.future_intentions,3000);
  const threatPosture=clean(body.threat_posture,2500);
  const activityLog=list(body.activity_log==null?[]:body.activity_log,60,item=>{
    if(!item||typeof item!=='object')return null;
    const eventTime=clean(item.event_time,5);
    const location=clean(item.location,180);
    const details=clean(item.details,2000);
    const remarks=clean(item.remarks,1000);
    const partySizeRaw=item.party_size;
    const partySize=partySizeRaw===undefined||partySizeRaw===null||partySizeRaw===''?null:Number(partySizeRaw);
    const partyReference=clean(item.party_reference,120);
    const sourceType=clean(item.source_type,24)||'OPERATOR_ENTERED';
    const programmeItemId=clean(item.programme_item_id,36)||null;
    const sourceEventId=clean(item.source_event_id,36)||null;
    const actualStartAt=clean(item.actual_start_at,48)||null;
    const actualEndAt=clean(item.actual_end_at,48)||null;
    const endTime=clean(item.end_time,5)||null;
    const validUuid=value=>!value||/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    const validActualTimes=actualStartAt&&actualEndAt&&Number.isFinite(Date.parse(actualStartAt))&&Number.isFinite(Date.parse(actualEndAt))&&Date.parse(actualEndAt)>Date.parse(actualStartAt);
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime)||!location||details.length<5||
      (partySize!==null&&(!Number.isInteger(partySize)||partySize<0||partySize>999))||
      !['OPERATOR_ENTERED','PROGRAMME_EXECUTION'].includes(sourceType)||
      !validUuid(programmeItemId)||!validUuid(sourceEventId)||
      (endTime&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime))||
      (sourceType==='PROGRAMME_EXECUTION'&&(!programmeItemId||!sourceEventId||!validActualTimes||!endTime)))return null;
    return {
      event_time:eventTime,end_time:endTime||null,location,details,remarks:remarks||null,party_size:partySize,party_reference:partyReference||null,
      source_type:sourceType,programme_item_id:programmeItemId,source_event_id:sourceEventId,
      actual_start_at:actualStartAt,actual_end_at:actualEndAt,
    };
  });
  if(!localDate(reportDate)||!Number.isInteger(dayNumber)||dayNumber<1||dayNumber>999||
     taskUpdate.length<10||futureIntentions.length<10||!Array.isArray(activityLog)) {
    return {error:'invalid_daily_task_report'};
  }
  if(activityLog.some((entry,index)=>index>0&&entry.event_time<activityLog[index-1].event_time)) {
    return {error:'daily_report_diary_not_chronological'};
  }
  return {value:{
    report_date:reportDate,day_number:dayNumber,task_update:taskUpdate,
    issues:issues||null,future_intentions:futureIntentions,
    threat_posture:threatPosture||null,activity_log:activityLog,
  }};
}
async function access(db,req,lock='FOR SHARE') {
  const journey=await db(
    'SELECT id,org_id,reference,status,timezone,mission_dossier_required,planned_departure_at,planned_arrival_at FROM sjm_journeys WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL '+lock,
    [req.params.id,req.user.org_id],
  );
  if(!journey.rows.length)return null;
  const current=journey.rows[0];
  const assignment=await db(
    'SELECT duty_role FROM sjm_journey_participants WHERE org_id=$1 AND journey_id=$2 AND user_id=$3 AND removed_at IS NULL',
    [req.user.org_id,current.id,req.user.id],
  );
  const roles=assignment.rows.map(row=>row.duty_role);
  return manager(req.user)||roles.length?{journey:current,roles}:null;
}
function terminal(status) {
  return ['closed','cancelled','aborted'].includes(status);
}
function managerOnly(req,res,next) {
  if(!manager(req.user))return res.status(403).json({error:'sjm_manager_required'});
  next();
}
function operationalRole(roles) {
  return roles.some(role=>DUTY_ROLES.has(role));
}
function inputError(res,code,message,status=400) {
  return res.status(status).json({error:code,message});
}

router.use((req,res,next)=>{
  if(!req.user?.org_id||!req.db||!req.dbTx)return res.status(403).json({error:'tenant_scope_required'});
  next();
});

router.get('/',asyncHandler(async(req,res)=>{
  const result=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req);
    if(!current)return null;
    const org=req.user.org_id,journeyId=current.journey.id;
    if(!manager(req.user)&&!operationalRole(current.roles))return null;
    const [latest,approved,revisions,inspections,incidents,vehicles,dailyReports]=await Promise.all([
      db('SELECT id,revision,status,dossier,created_at,approved_at FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 ORDER BY revision DESC LIMIT 1',[org,journeyId]),
      db("SELECT id,revision,status,dossier,created_at,approved_at FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 AND status='APPROVED' ORDER BY revision DESC LIMIT 1",[org,journeyId]),
      db("SELECT id,revision,status,created_at,approved_at FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 ORDER BY revision DESC LIMIT 30",[org,journeyId]),
      db('SELECT i.id,i.vehicle_id,v.registration,i.inspection_date,i.result,i.checklist,i.not_applicable_reasons,i.notes,i.checked_by,i.checked_at,u.name AS checked_by_name FROM sjm_vehicle_inspections i JOIN vehicles v ON v.id=i.vehicle_id AND v.org_id=i.org_id LEFT JOIN users u ON u.id=i.checked_by WHERE i.org_id=$1 AND i.journey_id=$2 ORDER BY i.inspection_date DESC,i.checked_at DESC LIMIT 40',[org,journeyId]),
      db('SELECT id,incident_ref,incident_type,severity,status,title,occurred_at,location_label,created_at,updated_at FROM sjm_operational_incidents WHERE org_id=$1 AND journey_id=$2 ORDER BY created_at DESC LIMIT 50',[org,journeyId]),
      db("SELECT v.id,v.registration,v.make,v.model,v.color,v.type FROM sjm_journey_assets a JOIN vehicles v ON v.id=a.vehicle_id AND v.org_id=a.org_id AND v.deleted_at IS NULL WHERE a.org_id=$1 AND a.journey_id=$2 AND a.asset_type='vehicle' AND a.removed_at IS NULL ORDER BY a.sort_order,v.registration",[org,journeyId]),
      db("SELECT id,report_date::text AS report_date,revision,day_number,report_reference,activity_log,task_update,issues,future_intentions,threat_posture,status,author_id,created_at,approved_by,approved_at FROM sjm_daily_report_revisions WHERE org_id=$1 AND journey_id=$2 ORDER BY report_date DESC,revision DESC LIMIT 60",[org,journeyId]),
    ]);
    const incidentIds=incidents.rows.map(row=>row.id);
    const updates=incidentIds.length?await db(
      'SELECT id,incident_id,update_type,narrative,current_situation,actions_recorded,assistance_required,next_update_at,status_after_update,author_id,created_at FROM sjm_incident_updates WHERE org_id=$1 AND journey_id=$2 AND incident_id=ANY($3::uuid[]) ORDER BY created_at DESC LIMIT 150',
      [org,journeyId,incidentIds],
    ): {rows:[]};
    const commandEvents=incidentIds.length?await db(
      'SELECT id,incident_id,event_type,recipient_role,recipient_reference,contact_method,related_event_id,decision_owner_role,decision_owner_reference,decision_summary,destination_type,destination_reference,occurred_at,note,recorded_by,created_at FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=ANY($3::uuid[]) ORDER BY occurred_at DESC,created_at DESC LIMIT 250',
      [org,journeyId,incidentIds],
    ): {rows:[]};
    return {data:{
      latest:missionDossierRevisionForViewer(req.user,latest.rows[0]||null,approved.rows[0]||null),
      approved:approved.rows[0]||null,
      revisions:manager(req.user)?revisions.rows:revisions.rows.filter(row=>row.approved_at!==null),
      vehicle_inspections:inspections.rows,incidents:incidents.rows.map(row=>({...row,updates:updates.rows.filter(update=>update.incident_id===row.id),command_events:commandEvents.rows.filter(item=>item.incident_id===row.id)})),
      assigned_vehicles:vehicles.rows,daily_report_revisions:dailyReports.rows,mission_dossier_required:current.journey.mission_dossier_required===true,
      duty_roles:current.roles}};
  });
  if(!result)return res.status(404).json({error:'journey_not_found'});
  res.setHeader('Cache-Control','no-store');
  res.json({data:result.data});
}));

router.post('/',managerOnly,asyncHandler(async(req,res)=>{
  const validated=validateDossier(req.body?.dossier);
  if(!validated?.value)return inputError(res,'invalid_mission_dossier','Provide a valid mission dossier object before saving a revision.',422);
  const org=req.user.org_id;
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current||!manager(req.user))return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    const next=await db('SELECT COALESCE(MAX(revision),0)+1 AS revision FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2',[org,current.journey.id]);
    // Keep the last approved revision effective while a replacement is being drafted.
    // The approved revision is superseded atomically only when the new draft is approved.
    await db("UPDATE sjm_mission_dossier_revisions SET status='SUPERSEDED' WHERE org_id=$1 AND journey_id=$2 AND status='DRAFT'",[org,current.journey.id]);
    const saved=await db(
      "INSERT INTO sjm_mission_dossier_revisions (org_id,journey_id,revision,status,dossier,created_by) VALUES ($1,$2,$3,'DRAFT',$4,$5) RETURNING id,revision,status,dossier,created_at",
      [org,current.journey.id,next.rows[0].revision,JSON.stringify(validated.value),req.user.id],
    );
    await db(
      "INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'mission_dossier_revision_created',$4,$5,'operator')",
      [org,current.journey.id,req.user.id,'Mission dossier revision '+saved.rows[0].revision+' created',JSON.stringify({revision:saved.rows[0].revision,missing_fields:validated.missing,classification:'INTERNAL_OPERATIONS'})],
    );
    return {data:saved.rows[0],missing:validated.missing};
  });
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','A closed, cancelled or aborted journey cannot be revised.',409);
  if(!outcome||outcome.error)return res.status(404).json({error:'journey_not_found'});
  res.status(201).json({data:outcome.data,approval_readiness:{ready:outcome.missing.length===0,missing:outcome.missing}});
}));

router.post('/revisions/:revisionId/approve',managerOnly,asyncHandler(async(req,res)=>{
  const org=req.user.org_id,revisionId=String(req.params.revisionId||'');
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current||!manager(req.user))return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    const selected=await db("SELECT id,revision,status,dossier FROM sjm_mission_dossier_revisions WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE",[revisionId,org,current.journey.id]);
    const record=selected.rows[0];
    if(!record||record.status!=='DRAFT')return {error:'draft_not_found'};
    const newest=await db('SELECT MAX(revision)::int AS revision FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2',[org,current.journey.id]);
    if(Number(newest.rows[0]?.revision)!==Number(record.revision))return {error:'draft_not_latest'};
    const validated=validateDossier(record.dossier);
    const missing=[...validated.missing];
    if(validated.value.threat_assessment.review_due_at&&Date.parse(validated.value.threat_assessment.review_due_at)<=Date.now())missing.push('Threat assessment must be reviewed before its stated review date.');
    if(missing.length)return {error:'dossier_not_ready',missing};
    await db("UPDATE sjm_mission_dossier_revisions SET status='SUPERSEDED' WHERE org_id=$1 AND journey_id=$2 AND status='APPROVED'",[org,current.journey.id]);
    const approved=await db("UPDATE sjm_mission_dossier_revisions SET status='APPROVED',approved_by=$1,approved_at=NOW() WHERE id=$2 AND org_id=$3 AND journey_id=$4 AND status='DRAFT' RETURNING id,revision,status,dossier,created_at,approved_at",[req.user.id,revisionId,org,current.journey.id]);
    if(!approved.rows.length)return {error:'draft_not_found'};
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'mission_dossier_approved',$4,$5,'operator')",
      [org,current.journey.id,req.user.id,'Mission dossier revision '+record.revision+' approved',JSON.stringify({revision:record.revision,threat_level:validated.value.threat_assessment.level,classification:'INTERNAL_OPERATIONS'})]);
    return {data:approved.rows[0]};
  });
  if(!outcome||outcome.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome.error==='journey_terminal')return inputError(res,'journey_terminal','A terminal journey cannot approve a mission dossier.',409);
  if(outcome.error==='draft_not_found')return res.status(404).json({error:'draft_not_found'});
  if(outcome.error==='draft_not_latest')return inputError(res,'draft_not_latest','Only the newest saved dossier revision can be approved.',409);
  if(outcome.error==='dossier_not_ready')return res.status(409).json({error:'dossier_not_ready',missing:outcome.missing});
  res.setHeader('Cache-Control','no-store');
  res.json({data:outcome.data});
}));

router.post('/daily-reports',asyncHandler(async(req,res)=>{
  const validated=validateDailyTaskReport(req.body);
  if(validated.error==='daily_report_diary_not_chronological')
    return inputError(res,'daily_report_diary_not_chronological','Diary entries must be in ascending mission-local time order.',422);
  if(!validated.value)
    return inputError(res,'invalid_daily_task_report','Provide a valid mission-local report date, day number, task update, future intentions and valid diary entries.',400);
  const {report_date:reportDate,day_number:dayNumber,task_update:taskUpdate,issues,future_intentions:futureIntentions,threat_posture:threatPosture,activity_log:activityLog}=validated.value;
  const org=req.user.org_id;
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current)return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    if(!operationalRole(current.roles)&&!manager(req.user))return {error:'duty_role_required'};
    const approvedDossier=await db("SELECT dossier FROM sjm_mission_dossier_revisions WHERE org_id=$1 AND journey_id=$2 AND status='APPROVED' ORDER BY revision DESC LIMIT 1",[org,current.journey.id]);
    if(current.journey.mission_dossier_required===true&&!approvedDossier.rows.length)return {error:'mission_dossier_not_approved'};
    const today=dateInTimezone(new Date(),current.journey.timezone||'Africa/Nairobi');
    if(!today||reportDate>today)return {error:'report_date_in_future'};
    const taskOrder=approvedDossier.rows[0]?.dossier?.task_order||{};
    const taskStart=taskOrder.proposed_start_date||dateInTimezone(current.journey.planned_departure_at,current.journey.timezone||'Africa/Nairobi');
    const taskEnd=taskOrder.probable_end_date||dateInTimezone(current.journey.planned_arrival_at,current.journey.timezone||'Africa/Nairobi');
    if((taskStart&&reportDate<taskStart)||(taskEnd&&reportDate>taskEnd))return {error:'report_date_outside_task_order'};
    if(taskStart) {
      const startMs=Date.parse(taskStart+'T00:00:00.000Z');
      const reportMs=Date.parse(reportDate+'T00:00:00.000Z');
      const expectedDay=Math.floor((reportMs-startMs)/86400000)+1;
      if(!Number.isFinite(expectedDay)||expectedDay<1||expectedDay>999||dayNumber!==expectedDay)
        return {error:'daily_report_day_number_mismatch',expected_day_number:expectedDay};
    }
    const programmeEntries=activityLog.filter(entry=>entry.source_type==='PROGRAMME_EXECUTION');
    if(programmeEntries.length){
      const sourceIds=programmeEntries.map(entry=>entry.programme_item_id);
      if(new Set(sourceIds).size!==sourceIds.length)return {error:'duplicate_programme_activity_source'};
      const sources=await db(
        "SELECT i.id,i.title,i.description,i.execution_status,i.actual_start_at,i.actual_end_at,i.location_label,completion.id AS completion_event_id,"+
        "COALESCE((SELECT COUNT(*)::int FROM sjm_itinerary_item_travellers a WHERE a.org_id=i.org_id AND a.journey_id=i.journey_id AND a.item_id=i.id AND a.removed_at IS NULL),0) AS party_size,"+
        "COALESCE((SELECT string_agg(t.traveller_reference,', ' ORDER BY a.sort_order,t.traveller_reference) FROM sjm_itinerary_item_travellers a JOIN sjm_travellers t ON t.id=a.traveller_id AND t.org_id=a.org_id AND t.journey_id=a.journey_id AND t.deleted_at IS NULL WHERE a.org_id=i.org_id AND a.journey_id=i.journey_id AND a.item_id=i.id AND a.removed_at IS NULL),'') AS party_reference "+
        "FROM sjm_itinerary_items i LEFT JOIN LATERAL (SELECT ev.id FROM sjm_itinerary_item_events ev WHERE ev.org_id=i.org_id AND ev.journey_id=i.journey_id AND ev.day_id=i.day_id AND ev.item_id=i.id AND ev.action='EXECUTION_COMPLETED' ORDER BY ev.observed_at DESC,ev.id DESC LIMIT 1) completion ON TRUE WHERE i.org_id=$1 AND i.journey_id=$2 AND i.id=ANY($3::uuid[]) AND i.deleted_at IS NULL",
        [org,current.journey.id,sourceIds],
      );
      const byId=new Map(sources.rows.map(row=>[row.id,row]));
      const missionTimezone=current.journey.timezone||'Africa/Nairobi';
      const localTime=value=>{
        const parts=new Intl.DateTimeFormat('en-GB',{timeZone:missionTimezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
        const hour=parts.find(part=>part.type==='hour')?.value||'';
        const minute=parts.find(part=>part.type==='minute')?.value||'';
        return hour+':'+minute;
      };
      for(const entry of programmeEntries){
        const source=byId.get(entry.programme_item_id);
        const sourceDetails=source?[source.title,source.description].filter(Boolean).join(' — '):'';
        const sourcePartySize=source&&Number(source.party_size)>0?Number(source.party_size):null;
        if(!source||String(source.execution_status||'').toUpperCase()!=='COMPLETED'||
          !source.actual_start_at||!source.actual_end_at||!source.completion_event_id||
          entry.source_event_id!==source.completion_event_id||
          Date.parse(source.actual_start_at)!==Date.parse(entry.actual_start_at)||
          Date.parse(source.actual_end_at)!==Date.parse(entry.actual_end_at)||
          dateInTimezone(source.actual_start_at,missionTimezone)!==reportDate||
          dateInTimezone(source.actual_end_at,missionTimezone)!==reportDate||
          localTime(source.actual_start_at)!==entry.event_time||
          localTime(source.actual_end_at)!==entry.end_time||
          String(source.location_label||'').trim()!==entry.location.trim()||
          String(sourceDetails).trim()!==entry.details.trim()||
          (entry.party_size??null)!==sourcePartySize||
          String(entry.party_reference||'')!==String(source.party_reference||'')){
          return {error:'programme_activity_source_not_verified'};
        }
      }
    }
        const latest=await db('SELECT COALESCE(MAX(revision),0)::int AS revision FROM sjm_daily_report_revisions WHERE org_id=$1 AND journey_id=$2 AND report_date=$3::date',[org,current.journey.id,reportDate]);
    const revision=Number(latest.rows[0]?.revision||0)+1;
    const referenceBase=String(current.journey.reference||'SJM').replace(/[^A-Za-z0-9-]/g,'-').slice(0,60);
    const reportReference='SJM-DTR-'+referenceBase+'-'+reportDate.replaceAll('-','')+'-R'+revision;
    await db("UPDATE sjm_daily_report_revisions SET status='SUPERSEDED' WHERE org_id=$1 AND journey_id=$2 AND report_date=$3::date AND status='DRAFT'",[org,current.journey.id,reportDate]);
    const saved=await db(
      "INSERT INTO sjm_daily_report_revisions (org_id,journey_id,report_date,revision,day_number,report_reference,activity_log,task_update,issues,future_intentions,threat_posture,status,author_id) VALUES ($1,$2,$3::date,$4,$5,$6,$7,$8,$9,$10,$11,'DRAFT',$12) RETURNING id,report_date::text AS report_date,revision,day_number,report_reference,activity_log,task_update,issues,future_intentions,threat_posture,status,created_at",
      [org,current.journey.id,reportDate,revision,dayNumber,reportReference,JSON.stringify(activityLog),taskUpdate,issues||null,futureIntentions,threatPosture||null,req.user.id],
    );
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'daily_task_report_draft_created',$4,$5,'operator')",
      [org,current.journey.id,req.user.id,'Daily Task Report '+reportReference+' submitted as draft',JSON.stringify({report_date:reportDate,revision,day_number:dayNumber,classification:'INTERNAL_OPERATIONS'})]);
    return {data:saved.rows[0]};
  });
  if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','A terminal journey cannot accept a new DTR revision.',409);
  if(outcome?.error==='duty_role_required')return res.status(403).json({error:'duty_role_required'});
  if(outcome?.error==='mission_dossier_not_approved')return inputError(res,'mission_dossier_not_approved','Approve the mission dossier before submitting a Daily Task Report.',409);
  if(outcome?.error==='report_date_in_future')return inputError(res,'report_date_in_future','A Daily Task Report cannot be dated in the future in the mission timezone.',422);
  if(outcome?.error==='report_date_outside_task_order')return inputError(res,'report_date_outside_task_order','The report date must fall within the authorised task-order dates.',422);
  if(outcome?.error==='daily_report_day_number_mismatch')return inputError(res,'daily_report_day_number_mismatch','The day number must match the report date counted from the authorised task start date.',422);
  if(outcome?.error==='duplicate_programme_activity_source')return inputError(res,'duplicate_programme_activity_source','Each completed programme activity can be imported only once into a DTR revision.',422);
  if(outcome?.error==='programme_activity_source_not_verified')return inputError(res,'programme_activity_source_not_verified','An imported DTR activity must match a completed programme item, its actual timestamps, venue and completion event for the selected mission-local date.',422);
  res.status(201).json({data:outcome.data});
}));

router.post('/daily-reports/:revisionId/approve',managerOnly,asyncHandler(async(req,res)=>{
  const org=req.user.org_id,revisionId=String(req.params.revisionId||'');
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current||!manager(req.user))return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    const selected=await db("SELECT id,report_date::text AS report_date,revision,status,report_reference FROM sjm_daily_report_revisions WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE",[revisionId,org,current.journey.id]);
    const record=selected.rows[0];
    if(!record||record.status!=='DRAFT')return {error:'draft_not_found'};
    const newest=await db('SELECT MAX(revision)::int AS revision FROM sjm_daily_report_revisions WHERE org_id=$1 AND journey_id=$2 AND report_date=$3::date',[org,current.journey.id,record.report_date]);
    if(Number(newest.rows[0]?.revision)!==Number(record.revision))return {error:'draft_not_latest'};
    await db("UPDATE sjm_daily_report_revisions SET status='SUPERSEDED' WHERE org_id=$1 AND journey_id=$2 AND report_date=$3::date AND status='APPROVED'",[org,current.journey.id,record.report_date]);
    const approved=await db("UPDATE sjm_daily_report_revisions SET status='APPROVED',approved_by=$1,approved_at=NOW() WHERE id=$2 AND org_id=$3 AND journey_id=$4 AND report_date=$5::date AND status='DRAFT' RETURNING id,report_date::text AS report_date,revision,day_number,report_reference,activity_log,task_update,issues,future_intentions,threat_posture,status,created_at,approved_at",[req.user.id,revisionId,org,current.journey.id,record.report_date]);
    if(!approved.rows.length)return {error:'draft_not_found'};
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'daily_task_report_approved',$4,$5,'operator')",
      [org,current.journey.id,req.user.id,'Daily Task Report '+record.report_reference+' approved',JSON.stringify({report_date:record.report_date,revision:record.revision,classification:'INTERNAL_OPERATIONS'})]);
    return {data:approved.rows[0]};
  });
  if(!outcome||outcome.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome.error==='journey_terminal')return inputError(res,'journey_terminal','A terminal journey cannot approve a DTR for a terminal journey.',409);
  if(outcome.error==='draft_not_found')return res.status(404).json({error:'draft_not_found'});
  if(outcome.error==='draft_not_latest')return inputError(res,'draft_not_latest','Only the latest DTR revision for its date can be approved.',409);
  res.setHeader('Cache-Control','no-store');
  res.json({data:outcome.data});
}));

router.post('/vehicle-inspections',asyncHandler(async(req,res)=>{
  const body=validateInspection(req.body);
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(req.body?.vehicle_id||'')))return inputError(res,'invalid_vehicle_id','Select an assigned vehicle.',400);
  if(!body)return inputError(res,'invalid_vehicle_inspection','Record a valid date and every inspection item as PASS, HOLD or NOT_APPLICABLE.');
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current)return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    if(!current.roles.some(role=>VEHICLE_INSPECTION_ROLES.has(role))&&!manager(req.user))return {error:'vehicle_inspection_role_required'};
    const assignment=await db(
      "SELECT 1 FROM sjm_journey_assets a JOIN vehicles v ON v.id=a.vehicle_id AND v.org_id=a.org_id WHERE a.org_id=$1 AND a.journey_id=$2 AND a.asset_type='vehicle' AND a.vehicle_id=$3 AND a.removed_at IS NULL AND v.deleted_at IS NULL LIMIT 1",
      [req.user.org_id,current.journey.id,req.body.vehicle_id],
    );
    if(!assignment.rows.length)return {error:'vehicle_not_assigned'};
    const saved=await db(
      'INSERT INTO sjm_vehicle_inspections (org_id,journey_id,vehicle_id,inspection_date,checklist,not_applicable_reasons,result,notes,checked_by) VALUES ($1,$2,$3,$4::date,$5,$6,$7,$8,$9) RETURNING id,vehicle_id,inspection_date,checklist,not_applicable_reasons,result,notes,checked_at',
      [req.user.org_id,current.journey.id,req.body.vehicle_id,body.inspection_date,JSON.stringify(body.checklist),JSON.stringify(body.not_applicable_reasons),body.result,body.notes,req.user.id],
    );
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'vehicle_inspection_recorded',$4,$5,'operator')",
      [req.user.org_id,current.journey.id,req.user.id,'Vehicle pre-departure inspection '+body.result,JSON.stringify({vehicle_id:req.body.vehicle_id,inspection_id:saved.rows[0].id,inspection_date:body.inspection_date,result:body.result,classification:'INTERNAL_OPERATIONS'})]);
    return {data:saved.rows[0]};
  });
  if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','A terminal journey is read-only.',409);
  if(outcome?.error==='vehicle_not_assigned')return inputError(res,'vehicle_not_assigned','The vehicle must be actively assigned to this journey.',422);
  if(outcome?.error==='vehicle_inspection_role_required')return res.status(403).json({error:'vehicle_inspection_role_required'});
  res.status(201).json({data:outcome.data});
}));

router.post('/incidents',asyncHandler(async(req,res)=>{
  const type=String(req.body?.incident_type||''),severity=String(req.body?.severity||'').toUpperCase();
  const title=clean(req.body?.title,180),narrative=clean(req.body?.narrative,4000);
  const occurredAt=validDateTime(req.body?.occurred_at)?new Date(req.body.occurred_at).toISOString():null;
  const nextUpdateRaw=req.body?.next_update_at;
  const hasNextUpdate=nextUpdateRaw!==undefined&&nextUpdateRaw!==null&&nextUpdateRaw!=='';
  const nextUpdateAt=hasNextUpdate&&validDateTime(nextUpdateRaw)?new Date(nextUpdateRaw).toISOString():null;
  if(!INCIDENT_TYPES.has(type)||!SEVERITIES.has(severity)||title.length<3||narrative.length<10||!occurredAt)
    return inputError(res,'invalid_incident','Provide an incident type, severity, title, occurrence time and an initial factual update.');
  if(hasNextUpdate&&!nextUpdateAt)
    return inputError(res,'invalid_next_update_at','The next SITREP due time must be a valid timestamp with an explicit UTC offset.',422);
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current)return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    if(!operationalRole(current.roles)&&!manager(req.user))return {error:'duty_role_required'};
    const ref='SJM-INC-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+crypto.randomBytes(4).toString('hex').toUpperCase();
    const incident=await db(
      "INSERT INTO sjm_operational_incidents (org_id,journey_id,incident_ref,incident_type,severity,status,title,occurred_at,location_label,created_by) VALUES ($1,$2,$3,$4,$5,'OPEN',$6,$7,$8,$9) RETURNING id,incident_ref,incident_type,severity,status,title,occurred_at,location_label,created_at",
      [req.user.org_id,current.journey.id,ref,type,severity,title,occurredAt,clean(req.body?.location_label,240)||null,req.user.id],
    );
    await db(
      "INSERT INTO sjm_incident_updates (org_id,journey_id,incident_id,update_type,narrative,current_situation,actions_recorded,assistance_required,next_update_at,status_after_update,author_id) VALUES ($1,$2,$3,'INITIAL',$4,$5,$6,$7,$8,'OPEN',$9)",
      [req.user.org_id,current.journey.id,incident.rows[0].id,narrative,clean(req.body?.current_situation,2000)||null,clean(req.body?.actions_recorded,2000)||null,clean(req.body?.assistance_required,1200)||null,nextUpdateAt,req.user.id],
    );
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'operational_incident_opened',$4,$5,'operator')",
      [req.user.org_id,current.journey.id,req.user.id,'Operational incident '+ref+' opened',JSON.stringify({incident_ref:ref,incident_type:type,severity,classification:'INTERNAL_OPERATIONS'})]);
    return {data:incident.rows[0]};
  });
  if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','Incidents cannot be opened against a terminal journey.',409);
  if(outcome?.error==='duty_role_required')return res.status(403).json({error:'duty_role_required'});
  res.status(201).json({data:outcome.data});
}));

router.post('/incidents/:incidentId/updates',asyncHandler(async(req,res)=>{
  const updateType=String(req.body?.update_type||'SITREP').toUpperCase();
  const narrative=clean(req.body?.narrative,4000);
  const requestedStatus=String(req.body?.status||'').toUpperCase();
  const nextUpdateRaw=req.body?.next_update_at;
  const hasNextUpdate=nextUpdateRaw!==undefined&&nextUpdateRaw!==null&&nextUpdateRaw!=='';
  const nextUpdateAt=hasNextUpdate&&validDateTime(nextUpdateRaw)?new Date(nextUpdateRaw).toISOString():null;
  if(!['SITREP','STATUS_CHANGE','RESOLUTION'].includes(updateType)||narrative.length<10||
    (requestedStatus&&!INCIDENT_STATES.has(requestedStatus)))return inputError(res,'invalid_incident_update','Provide a valid SITREP narrative and optional incident status.');
  if(hasNextUpdate&&!nextUpdateAt)
    return inputError(res,'invalid_next_update_at','The next SITREP due time must be a valid timestamp with an explicit UTC offset.',422);
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current)return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    if(!operationalRole(current.roles)&&!manager(req.user))return {error:'duty_role_required'};
    const selected=await db('SELECT id,status,incident_type FROM sjm_operational_incidents WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',[req.params.incidentId,req.user.org_id,current.journey.id]);
    const incident=selected.rows[0];
    if(!incident)return {error:'incident_not_found'};
    const status=requestedStatus||incident.status;
    if(incident.status==='CLOSED')return {error:'incident_closed'};
    if(status==='CLOSED'&&incident.status!=='RESOLVED')return {error:'incident_must_be_resolved_before_closure'};
    if(status==='RESOLVED'&&incident.incident_type==='vehicle_breakdown') {
      const decision=await db("SELECT id,occurred_at FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type='DECISION_RECORDED' AND decision_owner_role='TEAM_LEADER' ORDER BY occurred_at DESC LIMIT 1",
        [req.user.org_id,current.journey.id,incident.id]);
      if(!decision.rows.length)return {error:'team_leader_decision_required'};
      const notification=await db("SELECT id FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type='NOTIFICATION_SENT' AND recipient_role='SOC' AND occurred_at>=$4 ORDER BY occurred_at DESC LIMIT 1",
        [req.user.org_id,current.journey.id,incident.id,decision.rows[0].occurred_at]);
      if(!notification.rows.length)return {error:'soc_decision_notification_required'};
    }
    if(status==='RESOLVED'&&incident.incident_type==='road_traffic_collision') {
      for(const role of ['SOC','CLIENT_SECURITY_POC','DUTY_MANAGER']) {
        const notification=await db("SELECT id FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type='NOTIFICATION_SENT' AND recipient_role=$4 LIMIT 1",
          [req.user.org_id,current.journey.id,incident.id,role]);
        if(!notification.rows.length)return {error:'collision_escalation_incomplete',missing_role:role};
      }
    }
    if(status==='CLOSED'&&!manager(req.user))return {error:'incident_manager_close_required'};
    if(status==='RESOLVED'&&!['RESOLUTION','STATUS_CHANGE'].includes(updateType))return {error:'resolution_update_type_required'};
    const saved=await db(
      'INSERT INTO sjm_incident_updates (org_id,journey_id,incident_id,update_type,narrative,current_situation,actions_recorded,assistance_required,next_update_at,status_after_update,author_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,update_type,narrative,current_situation,actions_recorded,assistance_required,next_update_at,status_after_update,author_id,created_at',
      [req.user.org_id,current.journey.id,incident.id,updateType,narrative,clean(req.body?.current_situation,2000)||null,clean(req.body?.actions_recorded,2000)||null,clean(req.body?.assistance_required,1200)||null,nextUpdateAt,status,req.user.id],
    );
    await db('UPDATE sjm_operational_incidents SET status=$1,updated_at=NOW() WHERE id=$2 AND org_id=$3 AND journey_id=$4',[status,incident.id,req.user.org_id,current.journey.id]);
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'operational_incident_update',$4,$5,'operator')",
      [req.user.org_id,current.journey.id,req.user.id,'Situation update recorded for '+incident.id,JSON.stringify({incident_id:incident.id,update_type:updateType,status,classification:'INTERNAL_OPERATIONS'})]);
    return {data:saved.rows[0]};
  });
  if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','The journey is terminal; its incident ledger is read-only.',409);
  if(outcome?.error==='duty_role_required')return res.status(403).json({error:'duty_role_required'});
  if(outcome?.error==='incident_not_found')return res.status(404).json({error:'incident_not_found'});
  if(outcome?.error==='incident_closed')return inputError(res,'incident_closed','A closed incident cannot receive new updates.',409);
  if(outcome?.error==='incident_must_be_resolved_before_closure')return inputError(res,'incident_must_be_resolved_before_closure','Record a resolution SITREP before manager closeout.',409);
  if(outcome?.error==='incident_manager_close_required')return res.status(403).json({error:'incident_manager_close_required'});
  if(outcome?.error==='resolution_update_type_required')return inputError(res,'resolution_update_type_required','Use a resolution update when setting the status to RESOLVED.',400);
  if(outcome?.error==='team_leader_decision_required')return inputError(res,'team_leader_decision_required','Record the Team Leader decision before resolving this breakdown incident.',409);
  if(outcome?.error==='soc_decision_notification_required')return inputError(res,'soc_decision_notification_required','Record the SOC notification of the Team Leader decision before resolving this breakdown incident.',409);
  if(outcome?.error==='collision_escalation_incomplete')return inputError(res,'collision_escalation_incomplete','Record the required notification sequence before resolving this road traffic collision. Missing: '+outcome.missing_role,409);
  res.status(201).json({data:outcome.data});
}));

router.post('/incidents/:incidentId/command-events',asyncHandler(async(req,res)=>{
  if(!UUID_RE.test(String(req.params.incidentId||'')))return inputError(res,'invalid_incident_id','Provide a valid incident reference.',400);
  const validated=validateIncidentCommandEvent(req.body);
  if(!validated.value)return inputError(res,validated.error,'Provide a valid notification, acknowledgement, decision or medical-evacuation record.',422);
  const body=validated.value;
  const outcome=await req.dbTx(async client=>{
    const db=(sql,params)=>client.query(sql,params);
    const current=await access(db,req,'FOR UPDATE');
    if(!current)return {error:'journey_not_found'};
    if(terminal(current.journey.status))return {error:'journey_terminal'};
    if(!operationalRole(current.roles)&&!manager(req.user))return {error:'duty_role_required'};
    const selected=await db('SELECT id,status,incident_type FROM sjm_operational_incidents WHERE id=$1 AND org_id=$2 AND journey_id=$3 FOR UPDATE',
      [req.params.incidentId,req.user.org_id,current.journey.id]);
    if(!selected.rows.length)return {error:'incident_not_found'};
    if(selected.rows[0].status==='CLOSED')return {error:'incident_closed'};
    const incidentType=selected.rows[0].incident_type;
    const hasCommandRecord=async(eventType,recipientRole=null,notAfter=null)=>{
      const result=await db(
        'SELECT id FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type=$4 AND ($5::text IS NULL OR recipient_role=$5) AND ($6::timestamptz IS NULL OR occurred_at<=$6::timestamptz) ORDER BY occurred_at DESC LIMIT 1',
        [req.user.org_id,current.journey.id,req.params.incidentId,eventType,recipientRole,notAfter],
      );
      return result.rows.length>0;
    };
    const hasNotification=async(role,notAfter=null)=>{
      const result=await db(
        "SELECT id FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type='NOTIFICATION_SENT' AND recipient_role=$4 AND ($5::timestamptz IS NULL OR occurred_at<=$5::timestamptz) ORDER BY occurred_at DESC LIMIT 1",
        [req.user.org_id,current.journey.id,req.params.incidentId,role,notAfter],
      );
      return result.rows.length>0;
    };
    if(incidentType==='vehicle_breakdown'&&body.event_type==='DECISION_RECORDED') {
      if(body.decision_owner_role!=='TEAM_LEADER')return {error:'team_leader_decision_required'};
      const socNotifications=await db(
        "SELECT event_type,recipient_role,occurred_at FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND event_type='NOTIFICATION_SENT' AND recipient_role='SOC' ORDER BY occurred_at DESC LIMIT 20",
        [req.user.org_id,current.journey.id,req.params.incidentId],
      );
      // The SOP requires immediate SOC notification before the Team Leader
      // chooses a recovery action. A later/backdated notification cannot satisfy
      // this prerequisite; the final decision must still be communicated again.
      if(!hasPriorSocNotification(socNotifications.rows,body.occurred_at))
        return {error:'breakdown_soc_notification_required_before_decision'};
    }
    if(incidentType==='road_traffic_collision'&&body.event_type==='NOTIFICATION_SENT') {
      if(body.recipient_role==='CLIENT_SECURITY_POC'&&!await hasNotification('SOC',body.occurred_at))return {error:'soc_notification_required'};
      if(body.recipient_role==='DUTY_MANAGER'&&!await hasNotification('CLIENT_SECURITY_POC',body.occurred_at))return {error:'client_security_notification_required'};
    }
    if(incidentType==='medical_assistance'&&body.event_type==='MEDICAL_DESTINATION_CONFIRMED'&&!await hasNotification('SOC_MANAGER',body.occurred_at))
      return {error:'soc_manager_notification_required'};
    if(incidentType==='medical_assistance'&&body.event_type==='EVACUATION_ACTIVATED'&&!await hasCommandRecord('MEDICAL_DESTINATION_CONFIRMED',null,body.occurred_at))
      return {error:'medical_destination_confirmation_required'};
    if(incidentType==='medical_assistance'&&body.event_type==='EVACUATION_COMPLETED'&&!await hasCommandRecord('EVACUATION_ACTIVATED',null,body.occurred_at))
      return {error:'evacuation_activation_required'};
    let recipientRole=body.recipient_role,recipientReference=body.recipient_reference,contactMethod=body.contact_method;
    if(body.event_type==='ACKNOWLEDGEMENT_RECEIVED') {
      const original=await db("SELECT id,recipient_role,recipient_reference,contact_method,occurred_at FROM sjm_incident_command_events WHERE id=$1 AND org_id=$2 AND journey_id=$3 AND incident_id=$4 AND event_type='NOTIFICATION_SENT' FOR SHARE",
        [body.related_event_id,req.user.org_id,current.journey.id,req.params.incidentId]);
      if(!original.rows.length)return {error:'notification_not_found'};
      if(!eventTimeAtOrAfter(body.occurred_at,original.rows[0].occurred_at))return {error:'acknowledgement_precedes_notification'};
      const alreadyAcknowledged=await db("SELECT id FROM sjm_incident_command_events WHERE org_id=$1 AND journey_id=$2 AND incident_id=$3 AND related_event_id=$4 AND event_type='ACKNOWLEDGEMENT_RECEIVED' LIMIT 1",
        [req.user.org_id,current.journey.id,req.params.incidentId,body.related_event_id]);
      if(alreadyAcknowledged.rows.length)return {error:'notification_already_acknowledged'};
      recipientRole=original.rows[0].recipient_role;
      recipientReference=original.rows[0].recipient_reference;
      contactMethod=original.rows[0].contact_method;
    }
    const saved=await db(
      'INSERT INTO sjm_incident_command_events (org_id,journey_id,incident_id,event_type,recipient_role,recipient_reference,contact_method,related_event_id,decision_owner_role,decision_owner_reference,decision_summary,destination_type,destination_reference,occurred_at,note,recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id,incident_id,event_type,recipient_role,recipient_reference,contact_method,related_event_id,decision_owner_role,decision_owner_reference,decision_summary,destination_type,destination_reference,occurred_at,note,recorded_by,created_at',
      [req.user.org_id,current.journey.id,req.params.incidentId,body.event_type,recipientRole,recipientReference,contactMethod,body.related_event_id,
       body.decision_owner_role,body.decision_owner_reference,body.decision_summary,body.destination_type,body.destination_reference,
       body.occurred_at,body.note,req.user.id],
    );
    await db("INSERT INTO sjm_journey_events (org_id,journey_id,actor_id,event_type,summary,detail,source) VALUES ($1,$2,$3,'operational_incident_command_event',$4,$5,'operator')",
      [req.user.org_id,current.journey.id,req.user.id,'Incident command record: '+body.event_type,
       JSON.stringify({incident_id:req.params.incidentId,event_type:body.event_type,recipient_role:recipientRole||null,classification:'INTERNAL_OPERATIONS'})]);
    return {data:saved.rows[0]};
  });
  if(outcome?.error==='journey_not_found')return res.status(404).json({error:'journey_not_found'});
  if(outcome?.error==='journey_terminal')return inputError(res,'journey_terminal','The journey is terminal; its incident ledger is read-only.',409);
  if(outcome?.error==='duty_role_required')return res.status(403).json({error:'duty_role_required'});
  if(outcome?.error==='incident_not_found')return res.status(404).json({error:'incident_not_found'});
  if(outcome?.error==='incident_closed')return inputError(res,'incident_closed','A closed incident cannot receive new command records.',409);
  if(outcome?.error==='notification_not_found')return inputError(res,'notification_not_found','Acknowledgement must reference a notification previously recorded for this incident.',422);
  if(outcome?.error==='acknowledgement_precedes_notification')return inputError(res,'acknowledgement_precedes_notification','An acknowledgement cannot be timestamped before the notification it acknowledges.',422);
  if(outcome?.error==='notification_already_acknowledged')return inputError(res,'notification_already_acknowledged','This notification already has a recorded acknowledgement.',409);
  if(outcome?.error==='team_leader_decision_required')return inputError(res,'team_leader_decision_required','For a vehicle breakdown, record the Team Leader as the final decision owner.',422);
  if(outcome?.error==='breakdown_soc_notification_required_before_decision')return inputError(res,'breakdown_soc_notification_required_before_decision','Notify the SOC and record the notification before the Team Leader records a breakdown recovery decision.',409);
  if(outcome?.error==='soc_notification_required')return inputError(res,'soc_notification_required','Record the SOC notification before recording the client security point-of-contact notification.',409);
  if(outcome?.error==='client_security_notification_required')return inputError(res,'client_security_notification_required','Record the client security point-of-contact notification before the Duty Manager notification.',409);
  if(outcome?.error==='soc_manager_notification_required')return inputError(res,'soc_manager_notification_required','Record the SOC Manager notification before selecting a casualty evacuation destination.',409);
  if(outcome?.error==='medical_destination_confirmation_required')return inputError(res,'medical_destination_confirmation_required','Confirm the suitable medical facility or airstrip before recording evacuation activation.',409);
  if(outcome?.error==='evacuation_activation_required')return inputError(res,'evacuation_activation_required','Record evacuation activation before recording its completion.',409);
  res.status(201).json({data:outcome.data});
}));

module.exports=router;
module.exports.__test={validateDossier,validateInspection,validateDailyTaskReport,validateIncidentCommandEvent,hasPriorSocNotification,eventTimeNotFuture,eventTimeAtOrAfter,missionDossierRevisionForViewer,VEHICLE_CHECKS,NOT_APPLICABLE_CHECKS,THREAT_LEVELS,LOCATION_TYPES,INCIDENT_TYPES};
