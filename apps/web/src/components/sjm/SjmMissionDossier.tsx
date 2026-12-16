import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import SjmServiceDelivery from './SjmServiceDelivery';
import { localDateTimeInputInTimezone, localDateTimeToIsoInTimezone } from '../../lib/sjmJourneyTime.js';
import { AlertTriangle, CheckCircle2, ClipboardCheck, ClipboardList, FileCheck2, FileText, MapPinned, Plus, RefreshCw, ShieldAlert, ShieldCheck, Truck, X } from 'lucide-react';

type ThreatLevel = 'NEGLIGIBLE'|'LOW'|'MODERATE'|'SUBSTANTIAL'|'SEVERE'|'CRITICAL';
type MedicalProvider = {
  name:string;location:string;phone:string;email:string;
  verification_source:string;verified_at:string;coverage_notes:string;
};
type Dossier = {
  task_order: {
    task_number:string; agreement_reference:string; agreement_date:string; task_name:string; service:string;
    proposed_start_date:string; probable_end_date:string; estimated_duration_days:string; scope:string;
    deliverables:Array<{name:string;recipient:string;due_local_time:string;notes:string}>;
    client_acceptance:{status:string;accepted_by:string;position:string;accepted_at:string;reference:string};
  };
  mission_profile: {
    client_point_of_contact:string; client_point_of_contact_role:string; client_point_of_contact_email:string;
    client_point_of_contact_phone:string; support_type:string; attire:string; task_lead_reference:string;
    command_post:string; mission_area:string;
  };
  threat_assessment: {
    reference:string; level:ThreatLevel|''; assessed_at:string; review_due_at:string; summary:string;
    concerns:string[]; recommendations:string[]; sources:Array<{label:string;url:string;observed_at:string}>;
    risk_register:Array<{
      reference:string;category:string;scenario:string;area_or_route:string;exposed_parties:string;
      likelihood:string;impact:string;inherent_level:ThreatLevel|'';existing_controls:string;
      further_treatment:string;control_owner:string;residual_level:ThreatLevel|'';
      treatment_status:string;evidence_reference:string;review_trigger:string;
    }>;
    assessed_by_reference:string;
  };
  key_locations:Array<{kind:string;name:string;address:string;phone:string;latitude:string;longitude:string;verification_source:string;verified_at:string;notes:string}>;
  emergency_contacts:Array<{role:string;name:string;phone:string;email:string;coverage_hours:string;verified_at:string}>;
  medical_evacuation_plan:{
    primary_provider:MedicalProvider;alternative_provider:MedicalProvider;air_ambulance_provider:MedicalProvider;
    nearest_evacuation_point:{name:string;kind:'MEDICAL_FACILITY'|'AIRSTRIP';location:string;verification_source:string;verified_at:string;phone:string};
    response_notes:string;
  };
  communications_plan:{primary_method:string;channel_reference:string;check_in_interval_minutes:string;itinerary_update_time:string;daily_report_time:string;escalation_notes:string};
  future_intentions:string;
};
type Vehicle = {id:string;registration:string;make?:string|null;model?:string|null;color?:string|null};
type Inspection = {id:string;vehicle_id:string;registration:string;inspection_date:string;result:string;checklist:Record<string,string>;not_applicable_reasons?:Record<string,string>;checked_at:string;notes?:string|null};
type IncidentUpdate = {id:string;update_type:string;narrative:string;current_situation?:string|null;actions_recorded?:string|null;assistance_required?:string|null;next_update_at?:string|null;status_after_update:string;created_at:string};
type IncidentCommandEvent = {
  id:string;incident_id:string;event_type:string;recipient_role?:string|null;recipient_reference?:string|null;
  contact_method?:string|null;related_event_id?:string|null;decision_owner_role?:string|null;
  decision_owner_reference?:string|null;decision_summary?:string|null;destination_type?:string|null;
  destination_reference?:string|null;occurred_at:string;note:string;created_at:string;
};
type Incident = {id:string;incident_ref:string;incident_type:string;severity:string;status:string;title:string;occurred_at:string;location_label?:string|null;updates:IncidentUpdate[];command_events?:IncidentCommandEvent[]};
type DailyReportActivity = {
  event_time:string;end_time?:string|null;location:string;details:string;remarks:string;
  party_size?:number|null;party_reference?:string|null;
  source_type?:'OPERATOR_ENTERED'|'PROGRAMME_EXECUTION';programme_item_id?:string|null;source_event_id?:string|null;
  actual_start_at?:string|null;actual_end_at?:string|null;
};
type DailyReportRevision = {id:string;report_date:string;revision:number;day_number:number;report_reference:string;activity_log:DailyReportActivity[];task_update:string;issues?:string|null;future_intentions:string;threat_posture?:string|null;status:string;created_at:string;approved_at?:string|null};
type DossierResponse = {
  latest?:{id:string;revision:number;status:string;dossier:Dossier;created_at:string;approved_at?:string|null}|null;
  approved?:{id:string;revision:number;status:string;dossier:Dossier;approved_at?:string|null}|null;
  vehicle_inspections:Inspection[]; incidents:Incident[]; assigned_vehicles:Vehicle[]; daily_report_revisions:DailyReportRevision[];
  mission_dossier_required:boolean; duty_roles:string[];
};
type Props = {journeyId:string;timezone:string;plannedDepartureAt?:string|null;canManage:boolean;canOperate:boolean;readOnly:boolean};
const CHECKS = [
  ['fuel','Fuel level'],['engine_oil','Engine oil'],['coolant','Coolant / water'],['brake_fluid','Brake fluid'],
  ['electricals','Electricals and lights'],['tyres','Tyres and pressure'],['spare_tyre_pressure','Spare tyre pressure'],
  ['spare_wheel','Serviceable spare wheel'],['jack_wheel_brace','Jack and wheel brace'],['seatbelts','Seatbelts / restraints'],
  ['vehicle_documents','Vehicle documents and insurance'],['fire_extinguisher','Fire extinguisher'],['first_aid_kit','First-aid kit'],
  ['stretcher_if_required','Stretcher (where required)'],['warning_triangles','Warning triangles'],['high_visibility_vests','High-visibility vests'],
  ['towing_equipment','Towing / recovery equipment'],['communications','Primary communications checked'],['phone_charger','Charged phones and vehicle charger'],
  ['satellite_communications','Satellite communications (if issued)'],['network_coverage','Network coverage / fallback confirmed'],
  ['tracking_device','Tracking / personal safety device'],['maps_navigation','Maps, GPS and navigation'],
  ['food_water','Food and water reserve'],['roadside_safety','Roadside safety equipment'],
] as const;
const OPTIONAL_NA_CHECKS = new Set<string>(['stretcher_if_required','satellite_communications']);
const THREAT_LEVELS:ThreatLevel[]=['NEGLIGIBLE','LOW','MODERATE','SUBSTANTIAL','SEVERE','CRITICAL'];
const RISK_CATEGORIES:ReadonlyArray<[string,string]>=[
  ['armed_conflict','Armed conflict / armed groups'],['crime','Crime and robbery'],
  ['security_force_activity','Security-force activity / intimidation'],['ethnic_or_community_violence','Ethnic or community violence'],
  ['political_or_civil_unrest','Political developments / civil unrest'],['road_security','Roadside and transport security'],
  ['medical_or_health','Medical, public-health and evacuation'],['natural_or_environmental','Natural and environmental hazards'],
  ['aviation','Aviation and flight disruption'],['regulatory_or_checkpoint','Regulatory, documentation and checkpoint exposure'],
  ['communications','Communications and tracking failure'],['other','Other'],
];
const RISK_LIKELIHOODS=['RARE','UNLIKELY','POSSIBLE','LIKELY','ALMOST_CERTAIN'];
const RISK_IMPACTS=['INSIGNIFICANT','MINOR','MODERATE','MAJOR','SEVERE'];
const RISK_TREATMENT_STATES=['OPEN','IN_PROGRESS','ACCEPTED','CLOSED'];
const EMPTY_RISK:Dossier['threat_assessment']['risk_register'][number]={
  reference:'RISK-01',category:'road_security',scenario:'',area_or_route:'',exposed_parties:'',
  likelihood:'POSSIBLE',impact:'MODERATE',inherent_level:'',existing_controls:'',
  further_treatment:'',control_owner:'',residual_level:'',treatment_status:'OPEN',
  evidence_reference:'',review_trigger:'',
};
const LOCATION_TYPES:ReadonlyArray<[string,string]>=[['airport','Airport'],['lodging','Lodging'],['office','Office / meeting venue'],['hospital','Hospital / medical facility'],['police','Police'],['fire','Fire and rescue'],['embassy','Embassy / consulate'],['assembly_point','Assembly point'],['other','Other']];
const DOSSIER_TABS=[
  {id:'commercial' as const,label:'Commercial & delivery',Icon:ClipboardCheck},
  {id:'mandate' as const,label:'Task order & brief',Icon:ClipboardList},
  {id:'threat' as const,label:'Risk & locations',Icon:ShieldAlert},
  {id:'readiness' as const,label:'Vehicle readiness',Icon:Truck},
  {id:'incidents' as const,label:'Incidents & SITREPs',Icon:AlertTriangle},
  {id:'daily-report' as const,label:'Daily Task Report',Icon:FileText},
];
const EMPTY_MEDICAL_PROVIDER:MedicalProvider={name:'',location:'',phone:'',email:'',verification_source:'',verified_at:'',coverage_notes:''};
const EMPTY:Dossier={
  task_order:{task_number:'',agreement_reference:'',agreement_date:'',task_name:'',service:'',proposed_start_date:'',probable_end_date:'',estimated_duration_days:'',scope:'',deliverables:[{name:'Itinerary and movement update',recipient:'ROC',due_local_time:'18:00',notes:''},{name:'Daily Task Report',recipient:'ROC',due_local_time:'20:00',notes:''}],client_acceptance:{status:'PENDING',accepted_by:'',position:'',accepted_at:'',reference:''}},
  mission_profile:{client_point_of_contact:'',client_point_of_contact_role:'',client_point_of_contact_email:'',client_point_of_contact_phone:'',support_type:'',attire:'',task_lead_reference:'',command_post:'',mission_area:''},
  threat_assessment:{reference:'',level:'',assessed_at:'',review_due_at:'',summary:'',concerns:[''],recommendations:[''],sources:[],risk_register:[{...EMPTY_RISK}],assessed_by_reference:''},
  key_locations:[],emergency_contacts:[],
  medical_evacuation_plan:{
    primary_provider:{...EMPTY_MEDICAL_PROVIDER},
    alternative_provider:{...EMPTY_MEDICAL_PROVIDER},
    air_ambulance_provider:{...EMPTY_MEDICAL_PROVIDER},
    nearest_evacuation_point:{name:'',kind:'MEDICAL_FACILITY',location:'',verification_source:'',verified_at:'',phone:''},
    response_notes:'',
  },
  communications_plan:{primary_method:'Sonalit Ops Comms',channel_reference:'',check_in_interval_minutes:'30',itinerary_update_time:'18:00',daily_report_time:'20:00',escalation_notes:''},
  future_intentions:'',
};
function Field({label,children,wide=false,hint}:{label:string;children:ReactNode;wide?:boolean;hint?:string}) {
  return <label className={'sjm-dossier-field'+(wide?' sjm-dossier-field--wide':'')}><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;
}
function Section({eyebrow,title,description,icon,children}:{eyebrow:string;title:string;description:string;icon:ReactNode;children:ReactNode}) {
  return <section className="sjm-dossier-section"><header><span className="sjm-dossier-section__icon">{icon}</span><div><small>{eyebrow}</small><h3>{title}</h3><p>{description}</p></div></header><div className="sjm-dossier-grid">{children}</div></section>;
}
function LocalDate({value,timezone}:{value?:string|null;timezone:string}) {
  if(!value)return 'Departure date not set';
  try{return new Intl.DateTimeFormat('en-GB',{timeZone:timezone,day:'2-digit',month:'short',year:'numeric'}).format(new Date(value));}catch{return value;}
}
function localDateValue(value?:string|null,timezone='Africa/Nairobi') {
  if(!value)return new Date().toISOString().slice(0,10);
  try {
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
    const get=(type:string)=>parts.find(part=>part.type===type)?.value||'';
    return get('year')+'-'+get('month')+'-'+get('day');
  } catch {return new Date(value).toISOString().slice(0,10);}
}
function formatMissionDateTime(value?:string|null,timezone='Africa/Nairobi') {
  if(!value)return 'Time not recorded';
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return 'Time unavailable';
  try{return new Intl.DateTimeFormat('en-GB',{timeZone:timezone,day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);}
  catch{return 'Time unavailable';}
}
function missionDayNumber(reportDate:string,taskStartDate?:string|null,plannedDepartureAt?:string|null,timezone='Africa/Nairobi') {
  const start=/^\d{4}-\d{2}-\d{2}$/.test(String(taskStartDate||''))
    ? String(taskStartDate)
    : plannedDepartureAt ? localDateValue(plannedDepartureAt,timezone) : '';
  if(!start)return '1';
  const toDay=(value:string)=>Date.UTC(Number(value.slice(0,4)),Number(value.slice(5,7))-1,Number(value.slice(8,10)));
  const diff=(toDay(reportDate)-toDay(start))/86400000;
  return Number.isFinite(diff)&&diff>=0&&diff<999?String(Math.floor(diff)+1):'1';
}
const inputClass='sjm-dossier-input';
function DossierStatus({value}:{value:string}) {
  const state=String(value||'NOT RECORDED').toUpperCase();
  const ok=['APPROVED','PASS','RESOLVED','CLOSED'].includes(state);
  const bad=['HOLD','CRITICAL','SEVERE','SUPERSEDED'].includes(state);
  return <span className={'sjm-dossier-status '+(ok?'is-good':bad?'is-alert':'')}>{state.replaceAll('_',' ')}</span>;
}
export default function SjmMissionDossier({journeyId,timezone,plannedDepartureAt,canManage,canOperate,readOnly}:Props) {
  const qc=useQueryClient();
  const base='/sjm/journeys/'+journeyId+'/mission-dossier';
  const [tab,setTab]=useState<'mandate'|'threat'|'readiness'|'incidents'|'daily-report'|'commercial'>('mandate');
  const [dossier,setDossier]=useState<Dossier>(EMPTY);
  const [inspectionDate,setInspectionDate]=useState(()=>localDateValue(plannedDepartureAt,timezone));
  const [inspectionVehicle,setInspectionVehicle]=useState('');
  const [inspectionChecklist,setInspectionChecklist]=useState<Record<string,string>>(()=>Object.fromEntries(CHECKS.map(([key])=>[key,'HOLD'])));
  const [inspectionNotApplicableReasons,setInspectionNotApplicableReasons]=useState<Record<string,string>>({});
  const [inspectionNotes,setInspectionNotes]=useState('');
  const [incidentDraft,setIncidentDraft]=useState({incident_type:'security_concern',severity:'MODERATE',title:'',occurred_at:localDateTimeInputInTimezone(new Date().toISOString(),timezone),location_label:'',narrative:'',current_situation:'',actions_recorded:'',assistance_required:'',next_update_at:''});
  const [updateTarget,setUpdateTarget]=useState('');
  const [updateDraft,setUpdateDraft]=useState({narrative:'',current_situation:'',actions_recorded:'',assistance_required:'',next_update_at:'',status:'MONITORING'});
  const [commandTarget,setCommandTarget]=useState('');
  const [commandDraft,setCommandDraft]=useState({
    event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'',contact_method:'PHONE',
    related_event_id:'',decision_owner_role:'TEAM_LEADER',decision_owner_reference:'',decision_summary:'',
    destination_type:'PRIMARY_MEDICAL_PROVIDER',destination_reference:'',
    occurred_at:localDateTimeInputInTimezone(new Date().toISOString(),timezone),note:'',
  });
  const [dailyReportDate,setDailyReportDate]=useState(()=>localDateTimeInputInTimezone(new Date().toISOString(),timezone).slice(0,10));
  const [dailyReportDraft,setDailyReportDraft]=useState<{day_number:string;task_update:string;issues:string;future_intentions:string;threat_posture:string;activity_log:DailyReportActivity[]}>({day_number:'1',task_update:'',issues:'',future_intentions:'',threat_posture:'',activity_log:[]});
  const [importingProgramme,setImportingProgramme]=useState(false);
  const [programmeImportMessage,setProgrammeImportMessage]=useState('');
  const dataQ=useQuery<{data:DossierResponse}>({queryKey:['sjm-mission-dossier',journeyId],queryFn:async()=>(await api.get(base)).data,enabled:Boolean(journeyId),staleTime:10000});
  const record=dataQ.data?.data;
  useEffect(()=>{
    if(record?.latest?.dossier){
      const saved=record.latest.dossier;
      setDossier({
        ...EMPTY,...saved,
        threat_assessment:{
          ...EMPTY.threat_assessment,...(saved.threat_assessment||{}),
          risk_register:Array.isArray(saved.threat_assessment?.risk_register)
            ?saved.threat_assessment.risk_register:[{...EMPTY_RISK}],
        },
        medical_evacuation_plan:{
          ...EMPTY.medical_evacuation_plan,...(saved.medical_evacuation_plan||{}),
          primary_provider:{...EMPTY.medical_evacuation_plan.primary_provider,...(saved.medical_evacuation_plan?.primary_provider||{})},
          alternative_provider:{...EMPTY.medical_evacuation_plan.alternative_provider,...(saved.medical_evacuation_plan?.alternative_provider||{})},
          air_ambulance_provider:{...EMPTY.medical_evacuation_plan.air_ambulance_provider,...(saved.medical_evacuation_plan?.air_ambulance_provider||{})},
          nearest_evacuation_point:{...EMPTY.medical_evacuation_plan.nearest_evacuation_point,...(saved.medical_evacuation_plan?.nearest_evacuation_point||{})},
        },
      });
    }
    setInspectionVehicle(current=>current||record?.assigned_vehicles?.[0]?.id||'');
  },[record?.latest?.id,record?.assigned_vehicles?.length]);
  useEffect(()=>{setInspectionDate(localDateValue(plannedDepartureAt,timezone));},[plannedDepartureAt,timezone]);
  const latest=record?.latest||null;
  const approved=record?.approved||null;
  const savedRevision=latest?.status==='DRAFT'?latest:null;
  const inspectionResult=useMemo(()=>CHECKS.every(([key])=>inspectionChecklist[key]==='PASS'||(OPTIONAL_NA_CHECKS.has(key)&&inspectionChecklist[key]==='NOT_APPLICABLE'&&(inspectionNotApplicableReasons[key]?.trim().length||0)>=5))?'PASS':'HOLD',[inspectionChecklist,inspectionNotApplicableReasons]);
  const invalidInspectionNa=CHECKS.some(([key])=>inspectionChecklist[key]==='NOT_APPLICABLE'&&(!OPTIONAL_NA_CHECKS.has(key)||(inspectionNotApplicableReasons[key]?.trim().length||0)<5||(inspectionNotApplicableReasons[key]?.trim().length||0)>400));
  const saveDossier=useMutation({
    mutationFn:async()=>(await api.post(base,{dossier})).data,
    onSuccess:async()=>{await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});await qc.invalidateQueries({queryKey:['sjm-journey-detail']});},
  });
  const approveDossier=useMutation({
    mutationFn:async()=>(await api.post(base+'/revisions/'+savedRevision?.id+'/approve')).data,
    onSuccess:async()=>{await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});await qc.invalidateQueries({queryKey:['sjm-journey-detail']});},
  });
  const saveInspection=useMutation({
    mutationFn:async()=>(await api.post(base+'/vehicle-inspections',{vehicle_id:inspectionVehicle,inspection_date:inspectionDate,checklist:inspectionChecklist,not_applicable_reasons:inspectionNotApplicableReasons,notes:inspectionNotes})).data,
    onSuccess:async()=>{setInspectionNotes('');setInspectionChecklist(Object.fromEntries(CHECKS.map(([key])=>[key,'HOLD'])));setInspectionNotApplicableReasons({});await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});await qc.invalidateQueries({queryKey:['sjm-journey-detail']});},
  });
  const openIncident=useMutation({
    mutationFn:async()=>{
      const occurred_at=localDateTimeToIsoInTimezone(incidentDraft.occurred_at,timezone);
      if(!occurred_at)throw new Error('Enter a valid occurrence time in the mission timezone.');
      return (await api.post(base+'/incidents',{...incidentDraft,occurred_at})).data;
    },
    onSuccess:async()=>{setIncidentDraft({...incidentDraft,title:'',narrative:'',current_situation:'',actions_recorded:'',assistance_required:''});await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});},
  });
  const importCompletedProgrammeActivities=async()=>{
    setImportingProgramme(true);setProgrammeImportMessage('');
    try{
      const response=await api.get('/sjm/journeys/'+journeyId+'/travel-workspace');
      const workspace=response.data?.data;
      const activities=(workspace?.days||[]).flatMap((day:any)=>day.items||[]);
      const parts=(value:string)=>new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).reduce((acc:any,p)=>{if(p.type!=='literal')acc[p.type]=p.value;return acc;},{});
      const localDay=(value:string)=>{const p=parts(value);return p.year+'-'+p.month+'-'+p.day;};
      const localTime=(value:string)=>{const p=parts(value);return p.hour+':'+p.minute;};
      const existing=new Set(dailyReportDraft.activity_log.map(item=>item.programme_item_id).filter(Boolean) as string[]);
      const eligible=activities.filter((item:any)=>String(item.execution_status||'').toUpperCase()==='COMPLETED'&&item.actual_start_at&&item.actual_end_at&&item.completion_event_id&&item.location_label&&localDay(item.actual_start_at)===dailyReportDate&&localDay(item.actual_end_at)===dailyReportDate&&!existing.has(item.id));
      const imported:DailyReportActivity[]=eligible.map((item:any)=>({
        event_time:localTime(item.actual_start_at),end_time:localTime(item.actual_end_at),
        location:String(item.location_label).trim(),
        details:[item.title,item.description].filter(Boolean).join(' — '),
        remarks:item.execution_note||'Imported from the programme execution ledger. Operator-recorded; not GPS proof.',
        party_size:Array.isArray(item.assigned_travellers)&&item.assigned_travellers.length?item.assigned_travellers.length:null,
        party_reference:Array.isArray(item.assigned_travellers)&&item.assigned_travellers.length
          ?item.assigned_travellers.map((person:any)=>person.reference).filter(Boolean).join(', '):'',
        source_type:'PROGRAMME_EXECUTION',programme_item_id:item.id,source_event_id:item.completion_event_id||null,
        actual_start_at:item.actual_start_at,actual_end_at:item.actual_end_at,
      })).filter(item=>item.details.trim().length>=5);
      if(!imported.length){
        setProgrammeImportMessage('No new eligible completed programme activities for '+dailyReportDate+'. A source activity must have a recorded venue and actual start/end times on this mission-local date.');
      }else{
        setDailyReportDraft(previous=>({...previous,activity_log:[...previous.activity_log,...imported].sort((a,b)=>a.event_time.localeCompare(b.event_time))}));
        setProgrammeImportMessage(imported.length+' completed programme activity '+(imported.length===1?'was':'were')+' imported with source links. Review the remarks before saving the DTR.');
      }
    }catch(error){
      setProgrammeImportMessage(error instanceof Error?error.message:'Unable to load completed programme activities.');
    }finally{setImportingProgramme(false);}
  };
  const saveDailyReport=useMutation({
    mutationFn:async()=>(await api.post(base+'/daily-reports',{...dailyReportDraft,report_date:dailyReportDate,day_number:Number(dailyReportDraft.day_number)})).data,
    onSuccess:async()=>{await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});await qc.invalidateQueries({queryKey:['sjm-journey-detail']});},
  });
  const addIncidentUpdate=useMutation({
    mutationFn:async()=>{
      const next_update_at=updateDraft.next_update_at?localDateTimeToIsoInTimezone(updateDraft.next_update_at,timezone):null;
      if(updateDraft.next_update_at&&!next_update_at)throw new Error('Enter a valid next-update time in the mission timezone.');
      return (await api.post(base+'/incidents/'+updateTarget+'/updates',{update_type:updateDraft.status==='RESOLVED'?'RESOLUTION':'SITREP',status:updateDraft.status,narrative:updateDraft.narrative,current_situation:updateDraft.current_situation,actions_recorded:updateDraft.actions_recorded,assistance_required:updateDraft.assistance_required,next_update_at})).data;
    },
    onSuccess:async()=>{setUpdateDraft({narrative:'',current_situation:'',actions_recorded:'',assistance_required:'',next_update_at:'',status:'MONITORING'});await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});},
  });
  const recordIncidentCommand=useMutation({
    mutationFn:async()=>{
      const occurred_at=localDateTimeToIsoInTimezone(commandDraft.occurred_at,timezone);
      if(!occurred_at)throw new Error('Enter a valid incident command event time in the mission timezone.');
      return (await api.post(base+'/incidents/'+commandTarget+'/command-events',{...commandDraft,occurred_at})).data;
    },
    onSuccess:async()=>{
      setCommandTarget('');
      setCommandDraft({
        event_type:'NOTIFICATION_SENT',recipient_role:'SOC',recipient_reference:'',contact_method:'PHONE',
        related_event_id:'',decision_owner_role:'TEAM_LEADER',decision_owner_reference:'',decision_summary:'',
        destination_type:'PRIMARY_MEDICAL_PROVIDER',destination_reference:'',
        occurred_at:localDateTimeInputInTimezone(new Date().toISOString(),timezone),note:'',
      });
      await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});
    },
  });
  const patchTask=(key:keyof Dossier['task_order'],value:unknown)=>setDossier(prev=>({...prev,task_order:{...prev.task_order,[key]:value}}));
  const patchProfile=(key:keyof Dossier['mission_profile'],value:string)=>setDossier(prev=>({...prev,mission_profile:{...prev.mission_profile,[key]:value}}));
  const patchThreat=(key:keyof Dossier['threat_assessment'],value:unknown)=>setDossier(prev=>({...prev,threat_assessment:{...prev.threat_assessment,[key]:value}}));
  const patchRisk=(index:number,key:keyof Dossier['threat_assessment']['risk_register'][number],value:string)=>patchThreat('risk_register',dossier.threat_assessment.risk_register.map((item,i)=>i===index?{...item,[key]:value}:item));
  const patchMedicalProvider=(slot:'primary_provider'|'alternative_provider'|'air_ambulance_provider',field:keyof MedicalProvider,value:string)=>setDossier(prev=>({...prev,medical_evacuation_plan:{...prev.medical_evacuation_plan,[slot]:{...prev.medical_evacuation_plan[slot],[field]:value}}}));
  const patchEvacuationPoint=(field:keyof Dossier['medical_evacuation_plan']['nearest_evacuation_point'],value:string)=>setDossier(prev=>({...prev,medical_evacuation_plan:{...prev.medical_evacuation_plan,nearest_evacuation_point:{...prev.medical_evacuation_plan.nearest_evacuation_point,[field]:value}}}));
  const addRisk=()=>{
    const existing=new Set(dossier.threat_assessment.risk_register.map(item=>item.reference));
    let number=1;
    while(existing.has('RISK-'+String(number).padStart(2,'0')))number++;
    patchThreat('risk_register',[...dossier.threat_assessment.risk_register,{...EMPTY_RISK,reference:'RISK-'+String(number).padStart(2,'0')}]);
  };
  const patchComms=(key:keyof Dossier['communications_plan'],value:string)=>setDossier(prev=>({...prev,communications_plan:{...prev.communications_plan,[key]:value}}));
  const updateTextList=(key:'concerns'|'recommendations',index:number,value:string)=>patchThreat(key,dossier.threat_assessment[key].map((item,i)=>i===index?value:item));
  const addTextList=(key:'concerns'|'recommendations')=>patchThreat(key,[...dossier.threat_assessment[key],'']);
  const activeDailyReport=useMemo(()=>record?.daily_report_revisions?.filter(item=>item.report_date===dailyReportDate).sort((a,b)=>b.revision-a.revision)[0]||null,[record?.daily_report_revisions,dailyReportDate]);
  const approveDailyReport=useMutation({
    mutationFn:async()=>(await api.post(base+'/daily-reports/'+activeDailyReport?.id+'/approve')).data,
    onSuccess:async()=>{await qc.invalidateQueries({queryKey:['sjm-mission-dossier',journeyId]});await qc.invalidateQueries({queryKey:['sjm-journey-detail']});},
  });
  useEffect(()=>{
    if(activeDailyReport) setDailyReportDraft({day_number:String(activeDailyReport.day_number),task_update:activeDailyReport.task_update,issues:activeDailyReport.issues||'',future_intentions:activeDailyReport.future_intentions,threat_posture:activeDailyReport.threat_posture||'',activity_log:activeDailyReport.activity_log||[]});
    else setDailyReportDraft({day_number:missionDayNumber(dailyReportDate,dossier.task_order.proposed_start_date,plannedDepartureAt,timezone),task_update:'',issues:'',future_intentions:'',threat_posture:'',activity_log:[]});
  },[activeDailyReport?.id,dailyReportDate,dossier.task_order.proposed_start_date,plannedDepartureAt,timezone]);
  const saveError=saveDossier.error||approveDossier.error||saveInspection.error||openIncident.error||addIncidentUpdate.error||recordIncidentCommand.error||saveDailyReport.error||approveDailyReport.error;
  const releaseTimeHelp='Local time in '+timezone+'. These are reporting targets, not proof of external message delivery.';
  const visibleInspections=record?.vehicle_inspections||[];
  const visibleIncidents=record?.incidents||[];

  if(dataQ.isLoading)return <section className="sjm-dossier-loading" aria-live="polite"><RefreshCw size={16} className="animate-spin"/>Loading mission dossier and operational ledgers…</section>;
  if(dataQ.isError||!record)return <section className="sjm-dossier-error" role="alert">The mission dossier could not be loaded. Refresh the workspace and confirm that this journey is still accessible.</section>;

  return <div className="sjm-mission-dossier" data-testid="sjm-mission-dossier">
    <header className="sjm-dossier-hero">
      <div><span className="sjm-dossier-overline">MISSION CONTROL / GOVERNED RECORD</span><h2>Mission dossier</h2><p>Task order, threat posture, field readiness and situation reporting in one controlled operational record.</p></div>
      <div className="sjm-dossier-hero__meta"><span>TIMEZONE <b>{timezone}</b></span><span>DEPARTURE <b><LocalDate value={plannedDepartureAt} timezone={timezone}/></b></span><span>RELEASE POLICY <b>{record.mission_dossier_required?'DOSSIER REQUIRED':'LEGACY'}</b></span></div>
    </header>
    <div className="sjm-dossier-statebar">
      <div><small>Latest revision</small><strong>{latest?'R'+latest.revision:'Not created'}</strong><DossierStatus value={latest?.status||'NOT RECORDED'}/></div>
      <div><small>Approved revision</small><strong>{approved?'R'+approved.revision:'None'}</strong><DossierStatus value={approved?.status||'PENDING'}/></div>
      <div><small>Assigned vehicles</small><strong>{record.assigned_vehicles.length}</strong></div>
      <div><small>Incident records</small><strong>{visibleIncidents.length}</strong></div>
    </div>
    <nav className="sjm-dossier-tabs" aria-label="Mission dossier sections">
      {DOSSIER_TABS.map(({id,label,Icon})=><button key={id} type="button" aria-pressed={tab===id} className={tab===id?'is-active':''} onClick={()=>setTab(id)}><Icon size={15}/>{label}</button>)}
    </nav>
    {tab==='commercial'&&<SjmServiceDelivery journeyId={journeyId} canManage={canManage} canOperate={canOperate} readOnly={readOnly} timezone={timezone}/>}
    {tab==='mandate'&&<div className="sjm-dossier-content">
      <Section eyebrow="01 / AUTHORISED SERVICE SCOPE" title="Task order" description="Record the client-authorised assignment and its reporting obligations. This record supplements, rather than replaces, the signed source order." icon={<ClipboardList size={17}/>}>
        <Field label="Task order number"><input className={inputClass} value={dossier.task_order.task_number} onChange={e=>patchTask('task_number',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Agreement reference"><input className={inputClass} value={dossier.task_order.agreement_reference} onChange={e=>patchTask('agreement_reference',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Agreement date"><input type="date" className={inputClass} value={dossier.task_order.agreement_date} onChange={e=>patchTask('agreement_date',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Task name"><input className={inputClass} value={dossier.task_order.task_name} onChange={e=>patchTask('task_name',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Service"><input className={inputClass} value={dossier.task_order.service} onChange={e=>patchTask('service',e.target.value)} placeholder="Secure travel management" disabled={!canManage||readOnly}/></Field>
        <Field label="Proposed start date"><input type="date" className={inputClass} value={dossier.task_order.proposed_start_date} onChange={e=>patchTask('proposed_start_date',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Probable end date"><input type="date" className={inputClass} value={dossier.task_order.probable_end_date} onChange={e=>patchTask('probable_end_date',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Estimated duration (days)"><input type="number" min="1" className={inputClass} value={dossier.task_order.estimated_duration_days} onChange={e=>patchTask('estimated_duration_days',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Task scope and execution summary" wide><textarea className={inputClass} rows={4} value={dossier.task_order.scope} onChange={e=>patchTask('scope',e.target.value)} placeholder="Record the authorised service scope, principal support, planned execution and exclusions." disabled={!canManage||readOnly}/></Field>
      </Section>
      <Section eyebrow="02 / CLIENT & DELIVERY" title="Mission profile" description="Capture the accountable client interface, assigned support and command references." icon={<FileCheck2 size={17}/>}>
        <Field label="Client point of contact"><input className={inputClass} value={dossier.mission_profile.client_point_of_contact} onChange={e=>patchProfile('client_point_of_contact',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Contact role"><input className={inputClass} value={dossier.mission_profile.client_point_of_contact_role} onChange={e=>patchProfile('client_point_of_contact_role',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Contact email"><input type="email" className={inputClass} value={dossier.mission_profile.client_point_of_contact_email} onChange={e=>patchProfile('client_point_of_contact_email',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Contact phone"><input className={inputClass} value={dossier.mission_profile.client_point_of_contact_phone} onChange={e=>patchProfile('client_point_of_contact_phone',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Support type"><input className={inputClass} value={dossier.mission_profile.support_type} onChange={e=>patchProfile('support_type',e.target.value)} placeholder="Dedicated vehicle / close protection / meet & greet" disabled={!canManage||readOnly}/></Field>
        <Field label="Attire / presentation"><input className={inputClass} value={dossier.mission_profile.attire} onChange={e=>patchProfile('attire',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Task lead reference"><input className={inputClass} value={dossier.mission_profile.task_lead_reference} onChange={e=>patchProfile('task_lead_reference',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Command post / ROC"><input className={inputClass} value={dossier.mission_profile.command_post} onChange={e=>patchProfile('command_post',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Mission area"><input className={inputClass} value={dossier.mission_profile.mission_area} onChange={e=>patchProfile('mission_area',e.target.value)} disabled={!canManage||readOnly}/></Field>
      </Section>
      <Section eyebrow="03 / FORMAL DELIVERABLES" title="Reporting obligations" description={releaseTimeHelp} icon={<FileCheck2 size={17}/>}>
        <div className="sjm-dossier-list">
          {dossier.task_order.deliverables.map((item,index)=><div className="sjm-dossier-list__row" key={index}>
            <input aria-label="Deliverable name" className={inputClass} value={item.name} onChange={e=>patchTask('deliverables',dossier.task_order.deliverables.map((d,i)=>i===index?{...d,name:e.target.value}:d))} disabled={!canManage||readOnly}/>
            <input aria-label="Deliverable recipient" className={inputClass} value={item.recipient} onChange={e=>patchTask('deliverables',dossier.task_order.deliverables.map((d,i)=>i===index?{...d,recipient:e.target.value}:d))} placeholder="Recipient" disabled={!canManage||readOnly}/>
            <input aria-label="Deliverable local due time" type="time" className={inputClass} value={item.due_local_time} onChange={e=>patchTask('deliverables',dossier.task_order.deliverables.map((d,i)=>i===index?{...d,due_local_time:e.target.value}:d))} disabled={!canManage||readOnly}/>
            <button type="button" aria-label="Remove deliverable" onClick={()=>patchTask('deliverables',dossier.task_order.deliverables.filter((_,i)=>i!==index))} disabled={!canManage||readOnly}><X size={14}/></button>
          </div>)}
          <button type="button" className="sjm-dossier-add" onClick={()=>patchTask('deliverables',[...dossier.task_order.deliverables,{name:'',recipient:'',due_local_time:'20:00',notes:''}])} disabled={!canManage||readOnly}><Plus size={14}/> Add deliverable</button>
        </div>
        <Field label="Primary communications method"><input className={inputClass} value={dossier.communications_plan.primary_method} onChange={e=>patchComms('primary_method',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Channel / group reference"><input className={inputClass} value={dossier.communications_plan.channel_reference} onChange={e=>patchComms('channel_reference',e.target.value)} placeholder="Reference only; Sonalit does not create external groups" disabled={!canManage||readOnly}/></Field>
        <Field label="Routine check-in (minutes)"><input type="number" min="1" max="1440" className={inputClass} value={dossier.communications_plan.check_in_interval_minutes} onChange={e=>patchComms('check_in_interval_minutes',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Itinerary update time"><input type="time" className={inputClass} value={dossier.communications_plan.itinerary_update_time} onChange={e=>patchComms('itinerary_update_time',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Daily Task Report time"><input type="time" className={inputClass} value={dossier.communications_plan.daily_report_time} onChange={e=>patchComms('daily_report_time',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Escalation / communications notes" wide><textarea className={inputClass} rows={2} value={dossier.communications_plan.escalation_notes} onChange={e=>patchComms('escalation_notes',e.target.value)} disabled={!canManage||readOnly}/></Field>
      </Section>
      <Section eyebrow="04 / ACCEPTANCE" title="Client task-order acceptance" description="Record a human acknowledgement reference. This is not a digital signature or proof of legal execution." icon={<ShieldCheck size={17}/>}>
        <Field label="Acceptance status"><select className={inputClass} value={dossier.task_order.client_acceptance.status} onChange={e=>patchTask('client_acceptance',{...dossier.task_order.client_acceptance,status:e.target.value})} disabled={!canManage||readOnly}><option>PENDING</option><option>ACCEPTED</option><option>DECLINED</option></select></Field>
        <Field label="Accepted by"><input className={inputClass} value={dossier.task_order.client_acceptance.accepted_by} onChange={e=>patchTask('client_acceptance',{...dossier.task_order.client_acceptance,accepted_by:e.target.value})} disabled={!canManage||readOnly}/></Field>
        <Field label="Position"><input className={inputClass} value={dossier.task_order.client_acceptance.position} onChange={e=>patchTask('client_acceptance',{...dossier.task_order.client_acceptance,position:e.target.value})} disabled={!canManage||readOnly}/></Field>
        <Field label="Acceptance reference"><input className={inputClass} value={dossier.task_order.client_acceptance.reference} onChange={e=>patchTask('client_acceptance',{...dossier.task_order.client_acceptance,reference:e.target.value})} disabled={!canManage||readOnly}/></Field>
      </Section>
      {canManage&&!readOnly&&<footer className="sjm-dossier-actions"><button type="button" className="sjm-dossier-primary" disabled={saveDossier.isPending} onClick={()=>saveDossier.mutate()}>{saveDossier.isPending?'Saving revision…':'Save new dossier revision'}</button>{savedRevision&&<button type="button" className="sjm-dossier-approve" disabled={approveDossier.isPending} onClick={()=>approveDossier.mutate()}><ShieldCheck size={14}/> Approve revision R{savedRevision.revision}</button>}</footer>}
    </div>}
    {tab==='threat'&&<div className="sjm-dossier-content">
      <Section eyebrow="05 / TRAVEL RISK" title="Travel threat assessment" description="Record an evidenced assessment and explicit review date. A threat level is not generated from a model or inferred from missing information." icon={<ShieldAlert size={17}/>}>
        <Field label="Assessment reference"><input className={inputClass} value={dossier.threat_assessment.reference} onChange={e=>patchThreat('reference',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Assessed by (staff reference)"><input className={inputClass} value={dossier.threat_assessment.assessed_by_reference} onChange={e=>patchThreat('assessed_by_reference',e.target.value)} disabled={!canManage||readOnly}/></Field>
        <Field label="Threat level"><select className={inputClass} value={dossier.threat_assessment.level} onChange={e=>patchThreat('level',e.target.value)} disabled={!canManage||readOnly}><option value="">Select assessed level…</option>{THREAT_LEVELS.map(level=><option key={level}>{level}</option>)}</select></Field>
        <Field label="Assessment date / time"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(dossier.threat_assessment.assessed_at,timezone)} onChange={e=>patchThreat('assessed_at',localDateTimeToIsoInTimezone(e.target.value,timezone))} disabled={!canManage||readOnly}/></Field>
        <Field label="Review due"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(dossier.threat_assessment.review_due_at,timezone)} onChange={e=>patchThreat('review_due_at',localDateTimeToIsoInTimezone(e.target.value,timezone))} disabled={!canManage||readOnly}/></Field>
        <Field label="Threat assessment narrative" wide><textarea className={inputClass} rows={5} value={dossier.threat_assessment.summary} onChange={e=>patchThreat('summary',e.target.value)} placeholder="Summarise the operating environment, source basis, relevant trends and uncertainty." disabled={!canManage||readOnly}/></Field>
        {(['concerns','recommendations'] as const).map(key=><div className="sjm-dossier-textlist" key={key}><h4>{key==='concerns'?'Principal concerns':'Recommendations and controls'}</h4>{dossier.threat_assessment[key].map((item,index)=><div key={index}><textarea className={inputClass} rows={2} value={item} onChange={e=>updateTextList(key,index,e.target.value)} disabled={!canManage||readOnly}/><button type="button" aria-label="Remove item" onClick={()=>patchThreat(key,dossier.threat_assessment[key].filter((_,i)=>i!==index))} disabled={!canManage||readOnly}><X size={13}/></button></div>)}<button type="button" className="sjm-dossier-add" onClick={()=>addTextList(key)} disabled={!canManage||readOnly}><Plus size={13}/> Add {key==='concerns'?'concern':'control'}</button></div>)}
        <div className="sjm-dossier-textlist"><h4>Assessment sources and freshness</h4>{dossier.threat_assessment.sources.map((source,index)=><div key={index} className="sjm-dossier-source-row"><input className={inputClass} aria-label="Source label" value={source.label} placeholder="Source / report reference" onChange={e=>patchThreat('sources',dossier.threat_assessment.sources.map((s,i)=>i===index?{...s,label:e.target.value}:s))} disabled={!canManage||readOnly}/><input className={inputClass} aria-label="Source URL" value={source.url} placeholder="https://…" onChange={e=>patchThreat('sources',dossier.threat_assessment.sources.map((s,i)=>i===index?{...s,url:e.target.value}:s))} disabled={!canManage||readOnly}/><input type="datetime-local" className={inputClass} aria-label="Source observation time in mission timezone" value={localDateTimeInputInTimezone(source.observed_at,timezone)} onChange={e=>patchThreat('sources',dossier.threat_assessment.sources.map((s,i)=>i===index?{...s,observed_at:localDateTimeToIsoInTimezone(e.target.value,timezone)}:s))} disabled={!canManage||readOnly}/><button type="button" onClick={()=>patchThreat('sources',dossier.threat_assessment.sources.filter((_,i)=>i!==index))} disabled={!canManage||readOnly} aria-label="Remove source"><X size={13}/></button></div>)}<button type="button" className="sjm-dossier-add" onClick={()=>patchThreat('sources',[...dossier.threat_assessment.sources,{label:'',url:'',observed_at:''}])} disabled={!canManage||readOnly}><Plus size={13}/> Add source</button></div>
      </Section>
      <Section eyebrow="06 / RISK TREATMENT" title="Risk and control register" description="Record each material hazard, who is exposed, likelihood and impact, existing controls, further treatment, a named owner and the residual rating. Ratings are assessed by an authorised person under the applicable client policy; Sonalit does not calculate or infer risk scores." icon={<ShieldCheck size={17}/>}>
        {dossier.threat_assessment.risk_register.map((risk,index)=><div className="sjm-dossier-repeat" key={index}>
          <div className="sjm-dossier-repeat__head"><strong>{risk.reference||'Risk '+(index+1)}</strong><button type="button" aria-label={'Remove '+(risk.reference||'risk')} onClick={()=>patchThreat('risk_register',dossier.threat_assessment.risk_register.filter((_,i)=>i!==index))} disabled={!canManage||readOnly}><X size={14}/></button></div>
          <div className="sjm-dossier-grid">
            <Field label="Risk reference"><input className={inputClass} value={risk.reference} onChange={e=>patchRisk(index,'reference',e.target.value.toUpperCase())} disabled={!canManage||readOnly}/></Field>
            <Field label="Threat category"><select className={inputClass} value={risk.category} onChange={e=>patchRisk(index,'category',e.target.value)} disabled={!canManage||readOnly}>{RISK_CATEGORIES.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
            <Field label="Hazard / scenario" wide><textarea className={inputClass} rows={3} value={risk.scenario} onChange={e=>patchRisk(index,'scenario',e.target.value)} placeholder="What could happen, how it could affect the operation and what is uncertain?" disabled={!canManage||readOnly}/></Field>
            <Field label="Location / route / phase"><input className={inputClass} value={risk.area_or_route} onChange={e=>patchRisk(index,'area_or_route',e.target.value)} placeholder="Area, corridor, venue or task phase" disabled={!canManage||readOnly}/></Field>
            <Field label="Exposed people / assets"><input className={inputClass} value={risk.exposed_parties} onChange={e=>patchRisk(index,'exposed_parties',e.target.value)} placeholder="Principals, driver, team, vehicle…" disabled={!canManage||readOnly}/></Field>
            <Field label="Likelihood"><select className={inputClass} value={risk.likelihood} onChange={e=>patchRisk(index,'likelihood',e.target.value)} disabled={!canManage||readOnly}>{RISK_LIKELIHOODS.map(value=><option key={value}>{value}</option>)}</select></Field>
            <Field label="Impact"><select className={inputClass} value={risk.impact} onChange={e=>patchRisk(index,'impact',e.target.value)} disabled={!canManage||readOnly}>{RISK_IMPACTS.map(value=><option key={value}>{value}</option>)}</select></Field>
            <Field label="Inherent risk level (assessor rating)"><select className={inputClass} value={risk.inherent_level} onChange={e=>patchRisk(index,'inherent_level',e.target.value)} disabled={!canManage||readOnly}><option value="">Select level…</option>{THREAT_LEVELS.map(value=><option key={value}>{value}</option>)}</select></Field>
            <Field label="Residual risk level (after controls)"><select className={inputClass} value={risk.residual_level} onChange={e=>patchRisk(index,'residual_level',e.target.value)} disabled={!canManage||readOnly}><option value="">Select level…</option>{THREAT_LEVELS.map(value=><option key={value}>{value}</option>)}</select></Field>
            <Field label="Existing controls" wide><textarea className={inputClass} rows={2} value={risk.existing_controls} onChange={e=>patchRisk(index,'existing_controls',e.target.value)} placeholder="Controls currently in force and how they are verified." disabled={!canManage||readOnly}/></Field>
            <Field label="Further treatment / decision" wide><textarea className={inputClass} rows={2} value={risk.further_treatment} onChange={e=>patchRisk(index,'further_treatment',e.target.value)} placeholder="Additional mitigation, contingency, acceptance rationale or action required." disabled={!canManage||readOnly}/></Field>
            <Field label="Control owner"><input className={inputClass} value={risk.control_owner} onChange={e=>patchRisk(index,'control_owner',e.target.value)} placeholder="Named role or staff reference" disabled={!canManage||readOnly}/></Field>
            <Field label="Treatment status"><select className={inputClass} value={risk.treatment_status} onChange={e=>patchRisk(index,'treatment_status',e.target.value)} disabled={!canManage||readOnly}>{RISK_TREATMENT_STATES.map(value=><option key={value}>{value}</option>)}</select></Field>
            <Field label="Evidence source"><select className={inputClass} value={risk.evidence_reference} onChange={e=>patchRisk(index,'evidence_reference',e.target.value)} disabled={!canManage||readOnly}><option value="">Select a dated source…</option>{dossier.threat_assessment.sources.filter(source=>source.label.trim()).map((source,i)=><option key={i} value={source.label}>{source.label}</option>)}</select></Field>
            <Field label="Review trigger" wide><input className={inputClass} value={risk.review_trigger} onChange={e=>patchRisk(index,'review_trigger',e.target.value)} placeholder="What change, event or timing forces reassessment?" disabled={!canManage||readOnly}/></Field>
          </div>
        </div>)}
        <button type="button" className="sjm-dossier-add" onClick={addRisk} disabled={!canManage||readOnly||dossier.threat_assessment.risk_register.length>=40}><Plus size={14}/> Add risk and treatment</button>
      </Section>
      <Section eyebrow="07 / MISSION REFERENCE" title="Key locations" description="Store the practical location and verification details needed by the mission team. Unknown details remain unknown." icon={<MapPinned size={17}/>}>
        {dossier.key_locations.map((location,index)=><div className="sjm-dossier-repeat" key={index}>
          <div className="sjm-dossier-repeat__head"><strong>Location {index+1}</strong><button type="button" aria-label="Remove location" onClick={()=>setDossier(prev=>({...prev,key_locations:prev.key_locations.filter((_,i)=>i!==index)}))} disabled={!canManage||readOnly}><X size={14}/></button></div>
          <div className="sjm-dossier-grid"><Field label="Location type"><select className={inputClass} value={location.kind} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,kind:e.target.value}:item)}))} disabled={!canManage||readOnly}>{LOCATION_TYPES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Name"><input className={inputClass} value={location.name} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,name:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Full address" wide><input className={inputClass} value={location.address} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,address:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Phone"><input className={inputClass} value={location.phone} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,phone:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Latitude"><input className={inputClass} inputMode="decimal" value={location.latitude} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,latitude:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Longitude"><input className={inputClass} inputMode="decimal" value={location.longitude} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,longitude:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Verification source"><input className={inputClass} value={location.verification_source} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,verification_source:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Verified at"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(location.verified_at,timezone)} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,verified_at:localDateTimeToIsoInTimezone(e.target.value,timezone)}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Location notes" wide><textarea className={inputClass} rows={2} value={location.notes} onChange={e=>setDossier(prev=>({...prev,key_locations:prev.key_locations.map((item,i)=>i===index?{...item,notes:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field></div>
        </div>)}
        <button type="button" className="sjm-dossier-add" onClick={()=>setDossier(prev=>({...prev,key_locations:[...prev.key_locations,{kind:'other',name:'',address:'',phone:'',latitude:'',longitude:'',verification_source:'',verified_at:'',notes:''}]}))} disabled={!canManage||readOnly}><Plus size={14}/> Add key location</button>
        <div className="sjm-dossier-repeat__head"><strong>Emergency and escalation contacts</strong><span>{dossier.emergency_contacts.length} saved</span></div>
        {dossier.emergency_contacts.map((contact,index)=><div className="sjm-dossier-grid sjm-dossier-contact" key={index}>
          <Field label="Role"><input className={inputClass} value={contact.role} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,role:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Name"><input className={inputClass} value={contact.name} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,name:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Phone"><input className={inputClass} value={contact.phone} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,phone:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Email"><input type="email" className={inputClass} value={contact.email} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,email:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Coverage hours"><input className={inputClass} value={contact.coverage_hours} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,coverage_hours:e.target.value}:item)}))} disabled={!canManage||readOnly}/></Field>
          <Field label="Verified at"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(contact.verified_at,timezone)} onChange={e=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.map((item,i)=>i===index?{...item,verified_at:localDateTimeToIsoInTimezone(e.target.value,timezone)}:item)}))} disabled={!canManage||readOnly}/></Field>
          <div className="sjm-dossier-remove"><button type="button" onClick={()=>setDossier(prev=>({...prev,emergency_contacts:prev.emergency_contacts.filter((_,i)=>i!==index)}))} disabled={!canManage||readOnly}>Remove contact</button></div>
        </div>)}
        <button type="button" className="sjm-dossier-add" onClick={()=>setDossier(prev=>({...prev,emergency_contacts:[...prev.emergency_contacts,{role:'',name:'',phone:'',email:'',coverage_hours:'',verified_at:''}]}))} disabled={!canManage||readOnly}><Plus size={14}/> Add emergency contact</button>
      </Section>
      <Section eyebrow="08 / MEDICAL DUTY OF CARE" title="Medical and evacuation arrangements" description="Record the verified primary and alternative medical providers, the air-ambulance arrangement and the nearest suitable facility or airstrip. These are operational arrangements only; do not enter traveller diagnoses, medication or medical history here." icon={<ShieldCheck size={17}/>}>
        {([
          ['primary_provider','Primary medical provider'],
          ['alternative_provider','Alternative medical provider'],
          ['air_ambulance_provider','Air-ambulance provider'],
        ] as const).map(([slot,label])=>{
          const provider=dossier.medical_evacuation_plan[slot];
          return <div className="sjm-dossier-repeat" key={slot}>
            <div className="sjm-dossier-repeat__head"><strong>{label}</strong><span>Verification required</span></div>
            <div className="sjm-dossier-grid">
              <Field label="Provider / service name"><input className={inputClass} value={provider.name} onChange={e=>patchMedicalProvider(slot,'name',e.target.value)} disabled={!canManage||readOnly}/></Field>
              <Field label="Location / address"><input className={inputClass} value={provider.location} onChange={e=>patchMedicalProvider(slot,'location',e.target.value)} disabled={!canManage||readOnly}/></Field>
              <Field label="Emergency telephone"><input className={inputClass} value={provider.phone} onChange={e=>patchMedicalProvider(slot,'phone',e.target.value)} disabled={!canManage||readOnly}/></Field>
              <Field label="Email"><input type="email" className={inputClass} value={provider.email} onChange={e=>patchMedicalProvider(slot,'email',e.target.value)} disabled={!canManage||readOnly}/></Field>
              <Field label="Verification source"><input className={inputClass} value={provider.verification_source} onChange={e=>patchMedicalProvider(slot,'verification_source',e.target.value)} placeholder="Direct call, provider confirmation or dated source" disabled={!canManage||readOnly}/></Field>
              <Field label="Verified at · mission timezone"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(provider.verified_at,timezone)} onChange={e=>patchMedicalProvider(slot,'verified_at',localDateTimeToIsoInTimezone(e.target.value,timezone))} disabled={!canManage||readOnly}/></Field>
              <Field label="Coverage / service notes" wide><textarea className={inputClass} rows={2} value={provider.coverage_notes} onChange={e=>patchMedicalProvider(slot,'coverage_notes',e.target.value)} placeholder="Coverage area, activation availability or service limitations." disabled={!canManage||readOnly}/></Field>
            </div>
          </div>;
        })}
        <div className="sjm-dossier-repeat">
          <div className="sjm-dossier-repeat__head"><strong>Nearest suitable evacuation point</strong><span>Verified facility or airstrip</span></div>
          <div className="sjm-dossier-grid">
            <Field label="Destination type"><select className={inputClass} value={dossier.medical_evacuation_plan.nearest_evacuation_point.kind} onChange={e=>patchEvacuationPoint('kind',e.target.value)} disabled={!canManage||readOnly}><option value="MEDICAL_FACILITY">Medical facility</option><option value="AIRSTRIP">Airstrip</option></select></Field>
            <Field label="Facility / airstrip name"><input className={inputClass} value={dossier.medical_evacuation_plan.nearest_evacuation_point.name} onChange={e=>patchEvacuationPoint('name',e.target.value)} disabled={!canManage||readOnly}/></Field>
            <Field label="Location / address"><input className={inputClass} value={dossier.medical_evacuation_plan.nearest_evacuation_point.location} onChange={e=>patchEvacuationPoint('location',e.target.value)} disabled={!canManage||readOnly}/></Field>
            <Field label="Contact phone (where applicable)"><input className={inputClass} value={dossier.medical_evacuation_plan.nearest_evacuation_point.phone} onChange={e=>patchEvacuationPoint('phone',e.target.value)} disabled={!canManage||readOnly}/></Field>
            <Field label="Verification source"><input className={inputClass} value={dossier.medical_evacuation_plan.nearest_evacuation_point.verification_source} onChange={e=>patchEvacuationPoint('verification_source',e.target.value)} disabled={!canManage||readOnly}/></Field>
            <Field label="Verified at · mission timezone"><input type="datetime-local" className={inputClass} value={localDateTimeInputInTimezone(dossier.medical_evacuation_plan.nearest_evacuation_point.verified_at,timezone)} onChange={e=>patchEvacuationPoint('verified_at',localDateTimeToIsoInTimezone(e.target.value,timezone))} disabled={!canManage||readOnly}/></Field>
          </div>
        </div>
        <Field label="Casualty coordination and evacuation notes" wide><textarea className={inputClass} rows={3} value={dossier.medical_evacuation_plan.response_notes} onChange={e=>setDossier(prev=>({...prev,medical_evacuation_plan:{...prev.medical_evacuation_plan,response_notes:e.target.value}}))} placeholder="Record the SOC Manager notification reference, how the nearest suitable destination is confirmed, and the regular SITREP coordination arrangement." disabled={!canManage||readOnly}/></Field>
      </Section>
      {canManage&&!readOnly&&<footer className="sjm-dossier-actions"><button type="button" className="sjm-dossier-primary" disabled={saveDossier.isPending} onClick={()=>saveDossier.mutate()}>Save threat & location revision</button>{savedRevision&&<button type="button" className="sjm-dossier-approve" disabled={approveDossier.isPending} onClick={()=>approveDossier.mutate()}><ShieldCheck size={14}/> Approve revision R{savedRevision.revision}</button>}</footer>}
    </div>}
    {tab==='readiness'&&<div className="sjm-dossier-content">
      <Section eyebrow="09 / VEHICLE DUTY OF CARE" title="Vehicle and equipment inspection" description="Each assigned vehicle must be checked for the local departure date. Mark every check PASS or HOLD; only the conditional stretcher and issued satellite-phone checks may be N/A, with a recorded reason." icon={<Truck size={17}/>}>
        <Field label="Assigned vehicle"><select className={inputClass} value={inspectionVehicle} onChange={e=>setInspectionVehicle(e.target.value)} disabled={!canOperate||readOnly}><option value="">Select assigned vehicle…</option>{record.assigned_vehicles.map(vehicle=><option key={vehicle.id} value={vehicle.id}>{vehicle.registration} · {[vehicle.make,vehicle.model].filter(Boolean).join(' ')}</option>)}</select></Field>
        <Field label="Inspection date (mission local date)"><input type="date" className={inputClass} value={inspectionDate} onChange={e=>setInspectionDate(e.target.value)} disabled={!canOperate||readOnly}/></Field>
        <div className="sjm-dossier-inspection-summary"><span>Current inspection verdict</span><DossierStatus value={inspectionResult}/></div>
        <div className="sjm-dossier-checklist">{CHECKS.map(([key,label])=><div key={key}><span>{label}</span><div className="sjm-dossier-check-control"><select aria-label={label+' result'} className={inputClass} value={inspectionChecklist[key]} onChange={e=>{setInspectionChecklist(prev=>({...prev,[key]:e.target.value}));if(e.target.value!=='NOT_APPLICABLE')setInspectionNotApplicableReasons(prev=>({...prev,[key]:''}));}} disabled={!canOperate||readOnly}><option value="PASS">PASS</option><option value="HOLD">HOLD / NOT READY</option>{OPTIONAL_NA_CHECKS.has(key)&&<option value="NOT_APPLICABLE">NOT APPLICABLE</option>}</select>{inspectionChecklist[key]==='NOT_APPLICABLE'&&<input className={inputClass} aria-label={label+' reason for not applicable'} maxLength={400} value={inspectionNotApplicableReasons[key]||''} onChange={e=>setInspectionNotApplicableReasons(prev=>({...prev,[key]:e.target.value}))} placeholder="Reason required" disabled={!canOperate||readOnly}/>}</div></div>)}</div>
        <Field label="Inspection notes / defects" wide><textarea className={inputClass} rows={3} value={inspectionNotes} onChange={e=>setInspectionNotes(e.target.value)} disabled={!canOperate||readOnly}/></Field>
        <button type="button" className="sjm-dossier-primary" disabled={!canOperate||readOnly||!inspectionVehicle||invalidInspectionNa||saveInspection.isPending} onClick={()=>saveInspection.mutate()}>{saveInspection.isPending?'Recording inspection…':'Record immutable inspection'}</button>
      </Section>
      <Section eyebrow="10 / RECORDED CHECKS" title="Inspection history" description="Historical checks remain visible. A newer check does not rewrite a previous inspection." icon={<FileCheck2 size={17}/>}>
        {visibleInspections.length===0?<p className="sjm-dossier-empty">No vehicle inspections have been recorded.</p>:<div className="sjm-dossier-ledger">{visibleInspections.map(item=><article key={item.id}><div><strong>{item.registration}</strong><small>{item.inspection_date} · {formatMissionDateTime(item.checked_at,timezone)}</small></div><DossierStatus value={item.result}/><p>{item.notes||'No additional inspection note.'}</p><div className="sjm-dossier-checklist-mini">{CHECKS.map(([key,label])=><span key={key}>{label}: <b>{item.checklist[key]}</b>{item.checklist[key]==='NOT_APPLICABLE'&&item.not_applicable_reasons?.[key]?' — '+item.not_applicable_reasons[key]:''}</span>)}</div></article>)}</div>}
      </Section>
    </div>}
    {tab==='incidents'&&<div className="sjm-dossier-content">
      <Section eyebrow="11 / INCIDENT RECORD" title="Open an incident" description="Record the known facts, current situation, actions taken and assistance required. Do not use this record as a substitute for emergency services or established response protocols." icon={<AlertTriangle size={17}/>}>
        <Field label="Incident category"><select className={inputClass} value={incidentDraft.incident_type} onChange={e=>setIncidentDraft(p=>({...p,incident_type:e.target.value}))} disabled={!canOperate||readOnly}>{[['vehicle_breakdown','Vehicle breakdown'],['road_traffic_collision','Road traffic collision'],['medical_assistance','Medical assistance'],['security_concern','Security concern'],['communications_failure','Communications failure'],['flight_disruption','Flight disruption'],['other','Other']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Severity"><select className={inputClass} value={incidentDraft.severity} onChange={e=>setIncidentDraft(p=>({...p,severity:e.target.value}))} disabled={!canOperate||readOnly}>{['LOW','MODERATE','HIGH','CRITICAL'].map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field label="Incident title"><input className={inputClass} value={incidentDraft.title} onChange={e=>setIncidentDraft(p=>({...p,title:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Occurrence time"><input type="datetime-local" className={inputClass} value={incidentDraft.occurred_at} onChange={e=>setIncidentDraft(p=>({...p,occurred_at:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Location / reference"><input className={inputClass} value={incidentDraft.location_label} onChange={e=>setIncidentDraft(p=>({...p,location_label:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Initial factual report" wide><textarea className={inputClass} rows={3} value={incidentDraft.narrative} onChange={e=>setIncidentDraft(p=>({...p,narrative:e.target.value}))} placeholder="What is known, when it was observed and by whom." disabled={!canOperate||readOnly}/></Field>
        <Field label="Current situation"><textarea className={inputClass} rows={2} value={incidentDraft.current_situation} onChange={e=>setIncidentDraft(p=>({...p,current_situation:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Actions recorded"><textarea className={inputClass} rows={2} value={incidentDraft.actions_recorded} onChange={e=>setIncidentDraft(p=>({...p,actions_recorded:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Assistance required"><textarea className={inputClass} rows={2} value={incidentDraft.assistance_required} onChange={e=>setIncidentDraft(p=>({...p,assistance_required:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Next update due"><input type="datetime-local" className={inputClass} value={incidentDraft.next_update_at} onChange={e=>setIncidentDraft(p=>({...p,next_update_at:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <button type="button" className="sjm-dossier-primary" disabled={!canOperate||readOnly||incidentDraft.title.trim().length<3||incidentDraft.narrative.trim().length<10||openIncident.isPending} onClick={()=>openIncident.mutate()}>{openIncident.isPending?'Recording incident…':'Create incident and initial SITREP'}</button>
      </Section>
      <Section eyebrow="12 / CONTINUING SITUATION REPORTS" title="Incident ledger" description="SITREPs are appended with author and server timestamp. Status changes do not overwrite earlier situation updates." icon={<ShieldAlert size={17}/>}>
        {visibleIncidents.length===0?<p className="sjm-dossier-empty">No incidents recorded for this journey.</p>:<div className="sjm-dossier-ledger">{visibleIncidents.map(item=><article key={item.id}>
          <div className="sjm-dossier-incident-head"><div><small>{item.incident_ref} · {item.incident_type.replaceAll('_',' ')}</small><strong>{item.title}</strong></div><div><DossierStatus value={item.severity}/><DossierStatus value={item.status}/></div></div>
          <p>Occurred: {formatMissionDateTime(item.occurred_at,timezone)} {item.location_label?'· '+item.location_label:''}</p>
          {item.incident_type==='vehicle_breakdown'&&<p className="sjm-dossier-note">Command reminder: notify SOC, record the Team Leader as the decision owner, and record that decisions were communicated to SOC.</p>}
          {item.incident_type==='road_traffic_collision'&&<p className="sjm-dossier-note">Command reminder: notify SOC; record the SOC notification to the client security point of contact and Duty Manager, and record police notification where applicable.</p>}
          {item.incident_type==='medical_assistance'&&<p className="sjm-dossier-note">Command reminder: notify the SOC Manager, record the selected suitable medical facility or airstrip, and maintain regular SITREPs. Use the approved mission medical plan.</p>}
          {item.incident_type==='security_concern'&&<p className="sjm-dossier-note">Command reminder: notify ROC or SOC for further advice and retain the contact/acknowledgement record.</p>}
          {(item.updates||[]).map(update=><blockquote key={update.id||update.created_at}><small>{update.update_type} · {formatMissionDateTime(update.created_at,timezone)} · {update.status_after_update}</small><p>{update.narrative}</p>{update.current_situation&&<p>Current situation: {update.current_situation}</p>}{update.actions_recorded&&<p>Actions: {update.actions_recorded}</p>}{update.assistance_required&&<p>Assistance: {update.assistance_required}</p>}</blockquote>)}
          {(item.command_events||[]).length>0&&<div className="sjm-dossier-command-ledger"><strong>Command, notification and evacuation history</strong>{(item.command_events||[]).map(event=>{
            const acknowledged=event.event_type==='NOTIFICATION_SENT'&&(item.command_events||[]).some(other=>other.event_type==='ACKNOWLEDGEMENT_RECEIVED'&&other.related_event_id===event.id);
            const heading=event.event_type==='NOTIFICATION_SENT'?'Notification sent':event.event_type==='CONTACT_UNREACHABLE'?'Contact attempt unsuccessful':event.event_type==='ACKNOWLEDGEMENT_RECEIVED'?'Acknowledgement received':event.event_type==='DECISION_RECORDED'?'Decision recorded':event.event_type==='MEDICAL_DESTINATION_CONFIRMED'?'Medical destination confirmed':event.event_type==='EVACUATION_ACTIVATED'?'Evacuation activated':'Evacuation completed';
            return <article key={event.id}><small>{heading} · {formatMissionDateTime(event.occurred_at,timezone)}</small>{event.recipient_role&&<p>{event.recipient_role.replaceAll('_',' ')} · {event.recipient_reference} · {event.contact_method}</p>}{event.event_type==='NOTIFICATION_SENT'&&<DossierStatus value={acknowledged?'ACKNOWLEDGED':'AWAITING ACKNOWLEDGEMENT'}/>}{event.event_type==='ACKNOWLEDGEMENT_RECEIVED'&&<p>Linked notification acknowledged.</p>}{event.decision_summary&&<p>{event.decision_owner_role?.replaceAll('_',' ')} · {event.decision_owner_reference}: {event.decision_summary}</p>}{event.destination_reference&&<p>{event.destination_type?.replaceAll('_',' ')} · {event.destination_reference}</p>}<p>{event.note}</p></article>;
          })}</div>}
          {item.status!=='CLOSED'&&<div className="sjm-dossier-update"><button type="button" onClick={()=>{
            if(commandTarget===item.id){setCommandTarget('');return;}
            setCommandTarget(item.id);
            setCommandDraft(d=>({...d,event_type:'NOTIFICATION_SENT',recipient_role:item.incident_type==='medical_assistance'?'SOC_MANAGER':'SOC',recipient_reference:'',contact_method:'PHONE',related_event_id:'',decision_owner_role:'TEAM_LEADER',decision_owner_reference:'',decision_summary:'',destination_type:'PRIMARY_MEDICAL_PROVIDER',destination_reference:'',occurred_at:localDateTimeInputInTimezone(new Date().toISOString(),timezone),note:''}));
          }} disabled={!canOperate||readOnly}>{commandTarget===item.id?'Close command form':'Record notification / command event'}</button>{commandTarget===item.id&&<div className="sjm-dossier-grid">
            <Field label="Command event"><select className={inputClass} value={commandDraft.event_type} onChange={e=>setCommandDraft(d=>({...d,event_type:e.target.value,related_event_id:''}))}>
              <option value="NOTIFICATION_SENT">Notification sent</option><option value="CONTACT_UNREACHABLE">Contact attempt unsuccessful</option><option value="ACKNOWLEDGEMENT_RECEIVED">Acknowledgement received</option><option value="DECISION_RECORDED">Decision recorded</option><option value="MEDICAL_DESTINATION_CONFIRMED">Medical destination confirmed</option><option value="EVACUATION_ACTIVATED">Evacuation activated</option><option value="EVACUATION_COMPLETED">Evacuation completed</option>
            </select></Field>
            {['NOTIFICATION_SENT','CONTACT_UNREACHABLE'].includes(commandDraft.event_type)&&<>
              <Field label="Recipient role"><select className={inputClass} value={commandDraft.recipient_role} onChange={e=>setCommandDraft(d=>({...d,recipient_role:e.target.value}))}>{['SOC','SOC_MANAGER','TEAM_LEADER','CLIENT_SECURITY_POC','DUTY_MANAGER','POLICE','MEDICAL_PROVIDER','AIR_AMBULANCE','ROC','OTHER'].map(role=><option key={role}>{role}</option>)}</select></Field>
              <Field label="Contact / staff reference"><input className={inputClass} value={commandDraft.recipient_reference} onChange={e=>setCommandDraft(d=>({...d,recipient_reference:e.target.value}))} placeholder="Verified role, contact or provider reference"/></Field>
              <Field label="Contact method"><select className={inputClass} value={commandDraft.contact_method} onChange={e=>setCommandDraft(d=>({...d,contact_method:e.target.value}))}>{['PHONE','RADIO','SMS','EMAIL','WHATSAPP','IN_PERSON','OTHER'].map(method=><option key={method}>{method}</option>)}</select></Field>
            </>}
            {commandDraft.event_type==='ACKNOWLEDGEMENT_RECEIVED'&&<Field label="Notification being acknowledged" wide><select className={inputClass} value={commandDraft.related_event_id} onChange={e=>setCommandDraft(d=>({...d,related_event_id:e.target.value}))}><option value="">Select a previously recorded notification…</option>{(item.command_events||[]).filter(event=>event.event_type==='NOTIFICATION_SENT'&&!(item.command_events||[]).some(other=>other.event_type==='ACKNOWLEDGEMENT_RECEIVED'&&other.related_event_id===event.id)).map(event=><option key={event.id} value={event.id}>{event.recipient_role} · {event.recipient_reference} · {formatMissionDateTime(event.occurred_at,timezone)}</option>)}</select></Field>}
            {commandDraft.event_type==='DECISION_RECORDED'&&<>
              <Field label="Decision owner role"><select className={inputClass} value={commandDraft.decision_owner_role} onChange={e=>setCommandDraft(d=>({...d,decision_owner_role:e.target.value}))}>{['TEAM_LEADER','SOC_MANAGER','DUTY_MANAGER','CLIENT_SECURITY_POC','DISPATCHER','OTHER'].map(role=><option key={role}>{role}</option>)}</select></Field>
              <Field label="Decision owner reference"><input className={inputClass} value={commandDraft.decision_owner_reference} onChange={e=>setCommandDraft(d=>({...d,decision_owner_reference:e.target.value}))}/></Field>
              <Field label="Decision / rationale" wide><textarea className={inputClass} rows={2} value={commandDraft.decision_summary} onChange={e=>setCommandDraft(d=>({...d,decision_summary:e.target.value}))}/></Field>
            </>}
            {['MEDICAL_DESTINATION_CONFIRMED','EVACUATION_ACTIVATED','EVACUATION_COMPLETED'].includes(commandDraft.event_type)&&<>
              <Field label="Destination / service type"><select className={inputClass} value={commandDraft.destination_type} onChange={e=>setCommandDraft(d=>({...d,destination_type:e.target.value}))}>{['PRIMARY_MEDICAL_PROVIDER','ALTERNATIVE_MEDICAL_PROVIDER','AIR_AMBULANCE','MEDICAL_FACILITY','AIRSTRIP','OTHER'].map(value=><option key={value}>{value}</option>)}</select></Field>
              <Field label="Destination / provider reference"><input className={inputClass} value={commandDraft.destination_reference} onChange={e=>setCommandDraft(d=>({...d,destination_reference:e.target.value}))} placeholder="Name / reference from the approved medical plan"/></Field>
            </>}
            <Field label="Event time · mission timezone"><input type="datetime-local" className={inputClass} value={commandDraft.occurred_at} onChange={e=>setCommandDraft(d=>({...d,occurred_at:e.target.value}))}/></Field>
            <Field label="What was communicated, acknowledged or decided" wide><textarea className={inputClass} rows={2} value={commandDraft.note} onChange={e=>setCommandDraft(d=>({...d,note:e.target.value}))} placeholder="Record factual confirmation, response or reason. This form does not contact the recipient."/></Field>
            <button type="button" className="sjm-dossier-primary" disabled={!canOperate||!commandDraft.occurred_at||commandDraft.note.trim().length<5||(['NOTIFICATION_SENT','CONTACT_UNREACHABLE'].includes(commandDraft.event_type)&&(commandDraft.recipient_reference.trim().length<2))||(commandDraft.event_type==='ACKNOWLEDGEMENT_RECEIVED'&&!commandDraft.related_event_id)||(commandDraft.event_type==='DECISION_RECORDED'&&(commandDraft.decision_owner_reference.trim().length<2||commandDraft.decision_summary.trim().length<10))||(['MEDICAL_DESTINATION_CONFIRMED','EVACUATION_ACTIVATED','EVACUATION_COMPLETED'].includes(commandDraft.event_type)&&commandDraft.destination_reference.trim().length<2)||recordIncidentCommand.isPending} onClick={()=>recordIncidentCommand.mutate()}>{recordIncidentCommand.isPending?'Recording command event…':'Record append-only command event'}</button>
          </div>}
          <button type="button" onClick={()=>setUpdateTarget(current=>current===item.id?'':item.id)} disabled={!canOperate||readOnly}>{updateTarget===item.id?'Close SITREP form':'Add SITREP'}</button>{updateTarget===item.id&&<div className="sjm-dossier-grid"><Field label="Update narrative" wide><textarea className={inputClass} rows={3} value={updateDraft.narrative} onChange={e=>setUpdateDraft(p=>({...p,narrative:e.target.value}))}/></Field><Field label="Current situation"><textarea className={inputClass} rows={2} value={updateDraft.current_situation} onChange={e=>setUpdateDraft(p=>({...p,current_situation:e.target.value}))}/></Field><Field label="Actions recorded"><textarea className={inputClass} rows={2} value={updateDraft.actions_recorded} onChange={e=>setUpdateDraft(p=>({...p,actions_recorded:e.target.value}))}/></Field><Field label="Assistance required"><textarea className={inputClass} rows={2} value={updateDraft.assistance_required} onChange={e=>setUpdateDraft(p=>({...p,assistance_required:e.target.value}))}/></Field><Field label="Incident status"><select className={inputClass} value={updateDraft.status} onChange={e=>setUpdateDraft(p=>({...p,status:e.target.value}))}><option>OPEN</option><option>MONITORING</option><option>RESOLVED</option></select></Field><Field label="Next update due"><input type="datetime-local" className={inputClass} value={updateDraft.next_update_at} onChange={e=>setUpdateDraft(p=>({...p,next_update_at:e.target.value}))}/></Field><button type="button" className="sjm-dossier-primary" disabled={!canOperate||updateDraft.narrative.trim().length<10||addIncidentUpdate.isPending} onClick={()=>addIncidentUpdate.mutate()}>Record SITREP</button></div>}</div>}
        </article>)}</div>}
      </Section>
    </div>}
    {tab==='daily-report'&&<div className="sjm-dossier-content">
      <Section eyebrow="13 / END-OF-DAY REPORTING" title="Daily Task Report" description="A dated operational narrative. Record what actually happened, issues encountered and the next reporting period. Planned itinerary items remain separate from confirmed execution." icon={<FileText size={17}/>}>
        <Field label="Report date (mission local)"><input type="date" className={inputClass} value={dailyReportDate} onChange={e=>setDailyReportDate(e.target.value)} disabled={!canOperate||readOnly}/></Field>
        <Field label="Day number"><input type="number" min="1" max="999" className={inputClass} value={dailyReportDraft.day_number} onChange={e=>setDailyReportDraft(p=>({...p,day_number:e.target.value}))} disabled={!canOperate||readOnly}/></Field>
        <Field label="Report reference"><input className={inputClass} value={activeDailyReport?.report_reference||'Generated when the draft is saved'} readOnly/></Field>
        <Field label="Current revision"><input className={inputClass} value={activeDailyReport?'R'+activeDailyReport.revision+' · '+activeDailyReport.status:'No report submitted for this date'} readOnly/></Field>
        <div className="sjm-dossier-activity-log">
          <div className="sjm-dossier-repeat__head"><strong>Diary of actual events</strong><span>{dailyReportDraft.activity_log.length} entries · mission local time</span></div>
          <p className="sjm-dossier-note">Record confirmed activity in chronological order. Or import a completed programme event below; the source link and actual timestamps are verified against the programme execution ledger. Imported entries remain operator-reported and are not GPS proof.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="sjm-dossier-add" onClick={importCompletedProgrammeActivities} disabled={!canOperate||readOnly||importingProgramme||!/^\d{4}-\d{2}-\d{2}$/.test(dailyReportDate)}><RefreshCw size={14} className={importingProgramme?'animate-spin':''}/>{importingProgramme?'Loading completed events…':'Import completed programme activities'}</button>
            {programmeImportMessage&&<span className="text-[11px] text-slate-400" role="status">{programmeImportMessage}</span>}
          </div>
          {dailyReportDraft.activity_log.map((entry,index)=><div className="sjm-dossier-activity-row" key={entry.programme_item_id||index}>
            {entry.source_type==='PROGRAMME_EXECUTION'&&<div className="col-span-full rounded border border-emerald-300/15 bg-emerald-300/[0.04] px-3 py-2 text-[10px] text-emerald-100/80">Linked to completed programme execution · {entry.actual_start_at?formatMissionDateTime(entry.actual_start_at,timezone):'Source time unavailable'} – {entry.actual_end_at?formatMissionDateTime(entry.actual_end_at,timezone):'Source time unavailable'} · operator-recorded, not GPS-verified</div>}
            <Field label="Start time"><input type="time" className={inputClass} value={entry.event_time} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,event_time:e.target.value}:item)}))} disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="End time"><input type="time" className={inputClass} value={entry.end_time||''} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,end_time:e.target.value||null}:item)}))} disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="Location"><input className={inputClass} value={entry.location} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,location:e.target.value}:item)}))} placeholder="Venue / movement reference" disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="Party size"><input type="number" min={0} max={999} step={1} className={inputClass} value={entry.party_size==null?'':String(entry.party_size)} onChange={e=>{const raw=e.target.value;const party_size=raw===''?null:Number(raw);setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,party_size}:item)}));}} disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="Party / principal reference"><input className={inputClass} maxLength={120} value={entry.party_reference||''} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,party_reference:e.target.value}:item)}))} placeholder="Client group or traveller reference" disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="Activity details" wide><textarea className={inputClass} rows={2} value={entry.details} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,details:e.target.value}:item)}))} disabled={!canOperate||readOnly||entry.source_type==='PROGRAMME_EXECUTION'}/></Field>
            <Field label="Remarks" wide><textarea className={inputClass} rows={2} value={entry.remarks} onChange={e=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.map((item,i)=>i===index?{...item,remarks:e.target.value}:item)}))} disabled={!canOperate||readOnly}/></Field>
            <button type="button" className="sjm-dossier-remove-event" onClick={()=>setDailyReportDraft(prev=>({...prev,activity_log:prev.activity_log.filter((_,i)=>i!==index)}))} disabled={!canOperate||readOnly}>Remove diary entry</button>
          </div>)}
          <button type="button" className="sjm-dossier-add" onClick={()=>setDailyReportDraft(prev=>({...prev,activity_log:[...prev.activity_log,{event_time:'',end_time:'',location:'',details:'',remarks:'',party_size:null,party_reference:'',source_type:'OPERATOR_ENTERED'}]}))} disabled={!canOperate||readOnly||dailyReportDraft.activity_log.length>=60}><Plus size={14}/> Add manual actual event</button>
        </div>
        <Field label="Task update / actual activities" wide><textarea className={inputClass} rows={5} value={dailyReportDraft.task_update} onChange={e=>setDailyReportDraft(p=>({...p,task_update:e.target.value}))} placeholder="Record verified activity in chronological sequence, with time and location where known. Distinguish confirmed execution from planned activity." disabled={!canOperate||readOnly}/></Field>
        <Field label="Issues / delays / exceptions" wide><textarea className={inputClass} rows={3} value={dailyReportDraft.issues} onChange={e=>setDailyReportDraft(p=>({...p,issues:e.target.value}))} placeholder="Record issues and their operational impact. Use the incident ledger for formal incident records." disabled={!canOperate||readOnly}/></Field>
        <Field label="Future intentions / next reporting period" wide><textarea className={inputClass} rows={3} value={dailyReportDraft.future_intentions} onChange={e=>setDailyReportDraft(p=>({...p,future_intentions:e.target.value}))} placeholder="Record the next day's planned activity, coordination and follow-up actions." disabled={!canOperate||readOnly}/></Field>
        <Field label="Threat posture commentary" wide><textarea className={inputClass} rows={3} value={dailyReportDraft.threat_posture} onChange={e=>setDailyReportDraft(p=>({...p,threat_posture:e.target.value}))} placeholder="Record material changes or confirm no change, with reference to the approved threat assessment. This does not change the assessed threat level." disabled={!canOperate||readOnly}/></Field>
        <div className="sjm-dossier-report-actions">
          <button type="button" className="sjm-dossier-primary" disabled={!canOperate||readOnly||!/^\d{4}-\d{2}-\d{2}$/.test(dailyReportDate)||Number(dailyReportDraft.day_number)<1||Number(dailyReportDraft.day_number)>999||dailyReportDraft.task_update.trim().length<10||dailyReportDraft.future_intentions.trim().length<10||dailyReportDraft.activity_log.some(item=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(item.event_time)||!item.location.trim()||item.details.trim().length<5||(item.party_size!=null&&(!Number.isInteger(item.party_size)||item.party_size<0||item.party_size>999))||(item.party_reference||'').length>120)||saveDailyReport.isPending} onClick={()=>saveDailyReport.mutate()}>{saveDailyReport.isPending?'Saving DTR revision…':'Save DTR draft revision'}</button>
          {canManage&&activeDailyReport?.status==='DRAFT'&&<button type="button" className="sjm-dossier-approve" disabled={approveDailyReport.isPending} onClick={()=>approveDailyReport.mutate()}><ShieldCheck size={14}/> Approve DTR R{activeDailyReport.revision}</button>}
        </div>
        <p className="sjm-dossier-note">The task-order DTR deadline is {dossier.communications_plan.daily_report_time||'20:00'} in {timezone}. Saving a draft or generating a report snapshot does not represent external delivery to the ROC.</p>
        {activeDailyReport&&<div className="sjm-dossier-report-meta"><DossierStatus value={activeDailyReport.status}/><span>Authored {formatMissionDateTime(activeDailyReport.created_at,timezone)}</span>{activeDailyReport.approved_at&&<span>Approved {formatMissionDateTime(activeDailyReport.approved_at,timezone)}</span>}</div>}
      </Section>
      <Section eyebrow="14 / REPORT HISTORY" title="Daily report register" description="Each report date has a version history. Revisions supersede rather than overwrite previous records." icon={<ClipboardList size={17}/>}>
        {record.daily_report_revisions.length===0?<p className="sjm-dossier-empty">No Daily Task Reports have been submitted for this journey.</p>:<div className="sjm-dossier-ledger">{record.daily_report_revisions.map(item=><article key={item.id}>
          <div><strong>{item.report_reference}</strong><DossierStatus value={item.status}/></div>
          <small>{item.report_date} · Day {item.day_number} · Revision {item.revision}</small>
          <p>{item.task_update}</p>
          <button type="button" className="sjm-dossier-add" onClick={()=>setDailyReportDate(item.report_date)}>Open this report date</button>
        </article>)}</div>}
      </Section>
    </div>}
    {saveError&&<p className="sjm-dossier-error" role="alert">{(saveError as Error).message||'The operation was not saved. Refresh before retrying.'}</p>}
    {(saveDossier.isSuccess||approveDossier.isSuccess||saveInspection.isSuccess||openIncident.isSuccess||addIncidentUpdate.isSuccess||saveDailyReport.isSuccess||approveDailyReport.isSuccess)&&<p className="sjm-dossier-success" role="status"><CheckCircle2 size={14}/> Saved to the SJM operational record.</p>}
    <footer className="sjm-dossier-footnote">Operator-entered records are distinguished from verified evidence. This module does not create external WhatsApp groups, deliver reports outside Sonalit, certify a route, or replace local emergency response services.</footer>
  </div>;
}
