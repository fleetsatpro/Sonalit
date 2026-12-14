export type LocalDateTimeChoice = 'earlier'|'later';
export type LocalDateTimeCandidate = {instant:string;offsetMinutes:number};

export function localDateTimeInputInTimezone(value:string|null|undefined,timezone:string):string {
 if(!value)return '';
 const instant=new Date(value);
 if(!Number.isFinite(instant.getTime()))return '';
 try{
  const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const parts=fmt.formatToParts(instant);
  const valueOf=(type:string)=>parts.find(p=>p.type===type)?.value||'';
  const year=valueOf('year'),month=valueOf('month'),day=valueOf('day'),hour=valueOf('hour'),minute=valueOf('minute');
  return year&&month&&day&&hour&&minute?year+'-'+month+'-'+day+'T'+hour+':'+minute:'';
 }catch{return ''}
}

/**
 * Return every real instant represented by a datetime-local wall-clock value
 * in the supplied IANA timezone. A spring-forward gap returns no candidates;
 * a fall-back fold returns both instants so an operator can choose explicitly.
 */
export function localDateTimeCandidatesInTimezone(value:string,timezone:string):LocalDateTimeCandidate[] {
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(value||''));
 if(!match)return [];
 const [year,month,day,hour,minute]=match.slice(1).map(Number);
 if(month<1||month>12||day<1||day>31||hour>23||minute>59)return [];
 const target=Date.UTC(year,month-1,day,hour,minute,0,0);
 const targetDate=new Date(target);
 if(targetDate.getUTCFullYear()!==year||targetDate.getUTCMonth()+1!==month||targetDate.getUTCDate()!==day)return [];
 try{
  const formatter=new Intl.DateTimeFormat('en-GB',{
   timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',
   hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',
  });
  const partsAt=(instant:number)=>{
   const parts=formatter.formatToParts(new Date(instant));
   const read=(type:string)=>Number(parts.find(p=>p.type===type)?.value||'NaN');
   return {year:read('year'),month:read('month'),day:read('day'),hour:read('hour'),minute:read('minute'),second:read('second')};
  };
  const offsets=new Set<number>();
  const windowMs=48*60*60*1000;
  const sampleStepMs=3*60*60*1000;
  for(let sample=target-windowMs;sample<=target+windowMs;sample+=sampleStepMs){
   const local=partsAt(sample);
   const represented=Date.UTC(local.year,local.month-1,local.day,local.hour,local.minute,local.second,0);
   const offsetMinutes=Math.round((represented-sample)/60_000);
   if(Number.isFinite(offsetMinutes))offsets.add(offsetMinutes);
  }
  const candidates=[...offsets].map(offsetMinutes=>({instantMs:target-offsetMinutes*60_000,offsetMinutes}))
   .filter(candidate=>{
    const local=partsAt(candidate.instantMs);
    return local.year===year&&local.month===month&&local.day===day&&local.hour===hour&&local.minute===minute&&local.second===0;
   })
   .sort((a,b)=>a.instantMs-b.instantMs);
  const unique=new Map(candidates.map(candidate=>[candidate.instantMs,candidate]));
  return [...unique.values()].map(candidate=>({instant:new Date(candidate.instantMs).toISOString(),offsetMinutes:candidate.offsetMinutes}));
 }catch{return []}
}

/**
 * Convert a datetime-local value to an ISO instant. Missing or non-existent
 * wall times are rejected. Repeated fall-back times require an explicit
 * 'earlier' or 'later' choice; the function never guesses between them.
 */
export function localDateTimeToIsoInTimezone(value:string,timezone:string,choice?:LocalDateTimeChoice):string {
 const candidates=localDateTimeCandidatesInTimezone(value,timezone);
 if(candidates.length===1)return candidates[0].instant;
 if(candidates.length>1&&choice==='earlier')return candidates[0].instant;
 if(candidates.length>1&&choice==='later')return candidates[candidates.length-1].instant;
 return '';
}
