/* Deterministic observation -> event fusion for the Intelligence Centre. */
const { query } = require('../config/database');
const logger = require('./logger');
const { buildExtendedAdapters } = require('./intelligenceExtendedProviders');
const { plainText, incidentCategory, assessIncidentSeverity, securityRelevance, independentSourceKey } = require('./intelligenceTriage');

const IS_CLOUDFLARE_RUNTIME = process.env.CLOUDFLARE_WORKERS === 'true' || process.env.RUNTIME_PROVIDER === 'cloudflare-workers' || process.env.SONALIT_RUNTIME_PROVIDER === 'cloudflare-workers';
const SEVERITY_RANK={low:1,moderate:2,high:3,critical:4};
function clamp(v,min=0,max=100){return Math.max(min,Math.min(max,Number(v)||0));}
function normalizeTitle(v){return plainText(v,1000).toLowerCase().replace(/https?:\/\/\S+/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim().slice(0,180);}
function severityFor(text){const v=assessIncidentSeverity(incidentCategory(plainText(text,12000)),plainText(text,12000)).severity;return v==='medium'?'moderate':v;}
function freshnessScore(observedAt){const ageH=Math.max(0,(Date.now()-new Date(observedAt).getTime())/3600000);return clamp(100-(ageH/48)*70);}
function sourceKey(o){return independentSourceKey(o);}
function sourceQuality(observations){const vals=observations.map(o=>clamp(o.reliability??o.credibility??50));return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:50;}
function manipulationScore(observations){return observations.length?observations.reduce((a,o)=>a+clamp(o.manipulation_score??0),0)/observations.length:0;}
function explicitContradiction(a,b){const text=`${a.body||''} ${b.body||''}`;return /(?:denied|denies|deny|false|not true|no evidence|unconfirmed|disputed|contradict|refuted|debunked)/i.test(text);}
function qualityFor(observations,sourceCount,contradiction){const corroboration=Math.min(100,50+Math.max(0,sourceCount-1)*15);const freshness=observations.reduce((s,o)=>s+freshnessScore(o.observed_at),0)/Math.max(1,observations.length);return Math.round(clamp(sourceQuality(observations)*0.45+corroboration*0.25+freshness*0.20+(100-manipulationScore(observations))*0.10-contradiction*0.25));}
function confidenceFor(observations,sourceCount,contradiction){const q=qualityFor(observations,sourceCount,contradiction),cap=sourceCount<=1?45:sourceCount===2?65:85;return Math.round(Math.min(cap,clamp(q-contradiction*0.35)));}
function velocityFor(observations){const now=Date.now();const recent=observations.filter(o=>now-new Date(o.observed_at).getTime()<=6*3600000).length;const prior=observations.filter(o=>{const age=now-new Date(o.observed_at).getTime();return age>6*3600000&&age<=24*3600000;}).length;return Math.round(clamp((recent*100)/Math.max(1,prior/3+1)));}

async function collectExtendedProviders(orgId){
 const {rows:watchlists}=await query(`SELECT name,watch_type,target FROM intel_watchlists WHERE org_id=$1 AND active=true ORDER BY updated_at DESC LIMIT 100`,[orgId]);const results=[];
 for(const adapter of buildExtendedAdapters(watchlists)){const minMinutes=adapter.provider==='acled'?360:adapter.provider==='reliefweb'?60:30;try{const {rows:recent}=await query(`SELECT 1 FROM intel_collection_runs r JOIN intel_sources s ON s.id=r.source_id WHERE r.org_id=$1 AND s.provider=$2 AND r.status IN ('success','partial') AND r.finished_at >= now() - ($3 || ' minutes')::interval LIMIT 1`,[orgId,adapter.provider,String(minMinutes)]);if(recent.length){results.push({provider:adapter.provider,skipped:true,reason:'cooldown'});continue;}const {rows:sourceRows}=await query(`INSERT INTO intel_sources (org_id,name,source_type,provider,endpoint,reliability,metadata,last_seen_at) VALUES ($1,$2,'other',$3,$4,$5,$6::jsonb,NOW()) ON CONFLICT (org_id,provider,endpoint) WHERE provider IS NOT NULL AND endpoint IS NOT NULL DO UPDATE SET name=EXCLUDED.name,reliability=EXCLUDED.reliability,metadata=EXCLUDED.metadata,last_seen_at=NOW(),updated_at=NOW() RETURNING id`,[orgId,adapter.name,adapter.provider,adapter.endpoint,adapter.reliability,JSON.stringify({canonical_pipeline:true})]);const sourceId=sourceRows[0].id;const {rows:runRows}=await query(`INSERT INTO intel_collection_runs (org_id,source_id,metadata) VALUES ($1,$2,$3::jsonb) RETURNING id`,[orgId,sourceId,JSON.stringify({adapter:adapter.provider,canonical_pipeline:true})]);const runId=runRows[0].id;let seen=0,inserted=0,duplicate=0;try{const items=await adapter.run();seen=items.length;const payload=items.slice(0,50).filter(item=>item.title||item.body).map(item=>({
  external_id:String(item.external_id||item.url||`${adapter.provider}:${item.title}:${item.published_at||''}`).slice(0,500),
  published_at:item.published_at||null,title:String(item.title||'').slice(0,500),
  body:String(item.body||item.title||'').slice(0,8000),url:item.url||null,language:item.language||null,
  country_code:item.country_code||null,latitude:item.latitude??null,longitude:item.longitude??null,
  raw_metadata:item.raw_metadata||{},credibility:Number.isFinite(item.credibility)?item.credibility:adapter.reliability,
  manipulation_score:0
}));
if(payload.length){
 const persisted=await query(`
  INSERT INTO intel_observations
   (org_id,source_id,external_id,observed_at,published_at,title,body,url,language,country_code,latitude,longitude,content_hash,raw_metadata,credibility,manipulation_score)
  SELECT $1,$2,x.external_id,NOW(),x.published_at,x.title,x.body,x.url,x.language,x.country_code,x.latitude,x.longitude,
         md5(lower(coalesce(x.title,'') || '|' || coalesce(x.body,'') || '|' || coalesce(x.url,''))),
         x.raw_metadata,x.credibility,x.manipulation_score
    FROM jsonb_to_recordset($3::jsonb) AS x(
      external_id text,published_at timestamptz,title text,body text,url text,language text,country_code text,
      latitude numeric,longitude numeric,raw_metadata jsonb,credibility numeric,manipulation_score numeric
    )
   ON CONFLICT (org_id,source_id,external_id) DO UPDATE
    SET observed_at=NOW(),published_at=COALESCE(EXCLUDED.published_at,intel_observations.published_at),
        title=EXCLUDED.title,body=EXCLUDED.body,url=COALESCE(EXCLUDED.url,intel_observations.url),
        country_code=COALESCE(EXCLUDED.country_code,intel_observations.country_code),
        latitude=COALESCE(EXCLUDED.latitude,intel_observations.latitude),
        longitude=COALESCE(EXCLUDED.longitude,intel_observations.longitude),
        raw_metadata=EXCLUDED.raw_metadata,credibility=EXCLUDED.credibility,manipulation_score=EXCLUDED.manipulation_score
   RETURNING (xmax=0) AS inserted
 `,[orgId,sourceId,JSON.stringify(payload)]);
 inserted=(persisted.rows||[]).filter(row=>row.inserted===true).length;
 duplicate=payload.length-inserted;
}
await query(`UPDATE intel_collection_runs SET finished_at=NOW(),status='success',observations_seen=$2,observations_inserted=$3,observations_duplicate=$4 WHERE id=$1`,[runId,seen,inserted,duplicate]);results.push({provider:adapter.provider,seen,inserted,duplicate,status:'success'});}catch(e){await query(`UPDATE intel_collection_runs SET finished_at=NOW(),status=$2,error_count=1,error_message=$3 WHERE id=$1`,[runId,seen?'partial':'failed',String(e.message).slice(0,500)]).catch(()=>{});results.push({provider:adapter.provider,seen,inserted,duplicate,status:'failed',error:e.message});logger.warn(`Extended intelligence provider ${adapter.provider} failed for ${orgId}: ${e.message}`);}}catch(e){results.push({provider:adapter.provider,status:'failed',error:e.message});logger.warn(`Extended intelligence setup ${adapter.provider} failed for ${orgId}: ${e.message}`);}}
 return results;
}

async function linkObservations(eventId,observations,latest){if(!observations.length)return{linked:0,contradictions:0};const ids=[],relationships=[],weights=[];let contradictions=0;for(const o of observations){let relationship='supports';if(o.id!==latest.id&&explicitContradiction(o,latest)){relationship='contradicts';contradictions++;}else if(o.id!==latest.id&&o.content_hash&&latest.content_hash&&o.content_hash===latest.content_hash){relationship='duplicates';}ids.push(o.id);relationships.push(relationship);weights.push(clamp(o.reliability??o.credibility??50,0,98));}await query("INSERT INTO intel_event_observations (event_id,observation_id,relationship,weight) SELECT $1::uuid,x.observation_id,x.relationship,x.weight FROM unnest($2::uuid[],$3::text[],$4::numeric[]) AS x(observation_id,relationship,weight) ON CONFLICT (event_id,observation_id) DO UPDATE SET relationship=EXCLUDED.relationship,weight=EXCLUDED.weight",[eventId,ids,relationships,weights]);return{linked:observations.length,contradictions};}

async function recordQuality(orgId,eventId,severity,confidence,quality,contradiction,velocity,sourceCount,observationCount,drivers){await query(`INSERT INTO intel_event_quality_history (org_id,event_id,severity,confidence,quality_score,contradiction_score,risk_velocity,source_count,observation_count,drivers) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)`,[orgId,eventId,severity,confidence,quality,contradiction,velocity,sourceCount,observationCount,JSON.stringify(drivers)]).catch(e=>logger.warn(`Intelligence quality history write failed: ${e.message}`));}

async function fuseOrg(orgId, options={}){const extended=options.skipExtendedProviders?[]:await collectExtendedProviders(orgId);const observationLimit=IS_CLOUDFLARE_RUNTIME?1200:5000;const {rows}=await query(`SELECT io.*,s.reliability,s.provider FROM intel_observations io LEFT JOIN intel_sources s ON s.id=io.source_id WHERE io.org_id=$1 AND io.observed_at>=now()-interval '48 hours' ORDER BY io.observed_at DESC LIMIT $2`,[orgId,observationLimit]);const groups=new Map();for(const o of rows){if(!o.country_code)continue;const key=`${o.country_code}:${normalizeTitle(o.title||o.body)}`;if(!key.split(':')[1])continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}let created=0,linked=0,contradictions=0;
 const allGroups=[...groups.values()];
 const maxGroups=IS_CLOUDFLARE_RUNTIME?4:allGroups.length;
 const bucket=Math.floor(Date.now()/(30*60*1000));
 const start=IS_CLOUDFLARE_RUNTIME&&allGroups.length?((bucket*maxGroups)%allGroups.length):0;
 const selectedGroups=IS_CLOUDFLARE_RUNTIME&&allGroups.length
   ? Array.from({length:Math.min(maxGroups,allGroups.length)},(_,offset)=>allGroups[(start+offset)%allGroups.length])
   : allGroups;
 for(const observations of selectedGroups){
  const relevances=observations.map(o=>{const text=plainText((o.title||'')+' '+(o.body||''),12000);return securityRelevance(incidentCategory(text),text)});
  const eligibleObservations=observations.filter((_,index)=>relevances[index]!=='not_security_relevant');
  const securityEligible=eligibleObservations.length>0;
  const relevantLatest=eligibleObservations[0]||observations[0];
  const sourceCount=new Set(eligibleObservations.map(sourceKey)).size;const eventRelevance=relevances.includes('security_relevant')?'security_relevant':relevances.includes('potential_security_relevant')?'potential_security_relevant':'operationally_relevant';
  const pairs=eligibleObservations.filter(o=>o.id!==relevantLatest.id&&explicitContradiction(o,relevantLatest)),contradictionScore=clamp((pairs.length/Math.max(1,eligibleObservations.length-1))*100);
  const decisions=eligibleObservations.map(o=>{const text=plainText((o.title||'')+' '+(o.body||''),12000);return assessIncidentSeverity(incidentCategory(text),text)});
  const rank=v=>SEVERITY_RANK[v==='medium'?'moderate':v]||0;
  const severityDecision=decisions.reduce((best,next)=>rank(next.severity)>rank(best.severity)?next:best,decisions[0]||assessIncidentSeverity('other',''));
  const severity=severityDecision.severity==='medium'?'moderate':severityDecision.severity;
  const title=plainText(relevantLatest.title||relevantLatest.body||'Intelligence event',240),summary=plainText(relevantLatest.body||title,2000);
  const confidence=confidenceFor(eligibleObservations,sourceCount,contradictionScore),quality=qualityFor(eligibleObservations,sourceCount,contradictionScore),velocity=velocityFor(eligibleObservations),manipulation=manipulationScore(eligibleObservations);
  const drivers=[{type:'source_reliability',value:Math.round(sourceQuality(eligibleObservations))},{type:'corroboration',value:sourceCount},{type:'freshness',value:Math.round(eligibleObservations.reduce((sum,o)=>sum+freshnessScore(o.observed_at),0)/Math.max(1,eligibleObservations.length))},{type:'contradiction',value:Math.round(contradictionScore)},{type:'manipulation',value:Math.round(manipulation)},{type:'velocity',value:velocity}];
  const confidenceCeiling=sourceCount<=1?45:sourceCount===2?65:85,severityRecord={...severityDecision,severity,source_count:sourceCount,verification_state:'unverified',confidence_cap:confidenceCeiling};
  const eventAssessment={providers:[...new Set(eligibleObservations.map(o=>o.provider).filter(Boolean))],fusion:'deterministic',version:4,verification_state:'unverified',triage_disposition:eventRelevance==='operationally_relevant'?'retain_for_operational_triage':'retain_for_security_triage',security_relevance:eventRelevance,confidence_basis:{independent_source_count:sourceCount,source_quality:Math.round(sourceQuality(eligibleObservations)),contradiction_score:Math.round(contradictionScore),confidence_ceiling:confidenceCeiling},severity_assessment:severityRecord};
  const {rows:existing}=await query(`SELECT id FROM intel_events WHERE org_id=$1 AND country_code=$2 AND title=$3 AND last_seen_at>=now()-interval '48 hours' LIMIT 1`,[orgId,relevantLatest.country_code,title]);
  let eventId=existing[0]?.id;
  if(!securityEligible){
   if(eventId)await query(`UPDATE intel_events SET last_seen_at=GREATEST(last_seen_at,$2),assessment=COALESCE(assessment,'{}'::jsonb)||$3::jsonb,updated_at=now() WHERE id=$1 AND status='fused' AND COALESCE(assessment->>'verification_state','unverified')='unverified' AND COALESCE(assessment->>'analyst_override','false')<>'true' AND COALESCE(assessment->>'severity_locked','false')<>'true'`,[eventId,relevantLatest.observed_at,JSON.stringify({triage_disposition:'not_security_relevant',security_relevance:'not_security_relevant',verification_state:'unverified'})]);
   continue;
  }
  if(!eventId){const r=await query(`INSERT INTO intel_events (org_id,event_type,title,summary,status,severity,confidence,country_code,first_seen_at,last_seen_at,risk_velocity,indicators,assessment,quality_score,contradiction_score,source_count,observation_count,manipulation_score) VALUES ($1,'fused_osint',$2,$3,'fused',$4,$5,$6,$7,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,[orgId,title,summary,severity,confidence,relevantLatest.country_code,relevantLatest.observed_at,velocity,JSON.stringify(drivers),JSON.stringify(eventAssessment),quality,contradictionScore,sourceCount,eligibleObservations.length,manipulation]);eventId=r.rows[0].id;created++;}
  else await query(`UPDATE intel_events SET title=$2,summary=$3,severity=$4,confidence=$5,last_seen_at=GREATEST(last_seen_at,$6),status='fused',risk_velocity=$7,quality_score=$8,contradiction_score=$9,source_count=$10,observation_count=$11,manipulation_score=$12,indicators=$13,assessment=$14,updated_at=now() WHERE id=$1 AND status='fused' AND COALESCE(assessment->>'verification_state','unverified')='unverified' AND COALESCE(assessment->>'analyst_override','false')<>'true' AND COALESCE(assessment->>'severity_locked','false')<>'true'`,[eventId,title,summary,severity,confidence,relevantLatest.observed_at,velocity,quality,contradictionScore,sourceCount,eligibleObservations.length,manipulation,JSON.stringify(drivers),JSON.stringify(eventAssessment)]);
  const links=await linkObservations(eventId,eligibleObservations,relevantLatest);linked+=links.linked;contradictions+=links.contradictions;
  await recordQuality(orgId,eventId,severity,confidence,quality,contradictionScore,velocity,sourceCount,eligibleObservations.length,drivers);
 }
 return{observations:rows.length,groups:groups.size,groups_processed:selectedGroups.length,created,linked,contradictions,extended_providers:extended};}
module.exports={fuseOrg,collectExtendedProviders,severityFor,confidenceFor,sourceKey};