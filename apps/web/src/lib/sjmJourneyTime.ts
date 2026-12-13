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
 * Convert a datetime-local control value in the mission's IANA timezone to
 * an absolute ISO instant. Non-existent local times (for example, a clock
 * time skipped by a DST transition) are rejected instead of guessed.
 */
export function localDateTimeToIsoInTimezone(value:string,timezone:string):string {
 const match=/^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$/.exec(String(value||''));
 if(!match)return '';
 const [year,month,day,hour,minute]=match.slice(1).map(Number);
 if(month<1||month>12||day<1||day>31||hour>23||minute>59)return '';
 const target=Date.UTC(year,month-1,day,hour,minute,0,0);
 const targetDate=new Date(target);
 if(targetDate.getUTCFullYear()!==year||targetDate.getUTCMonth()+1!==month||targetDate.getUTCDate()!==day)return '';
 let guess=target;
 const formatter=new Intl.DateTimeFormat('en-GB',{
  timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',
 });
 const partsAt=(instant:number)=>{
  const parts=formatter.formatToParts(new Date(instant));
  const read=(type:string)=>Number(parts.find(p=>p.type===type)?.value||'NaN');
  return {year:read('year'),month:read('month'),day:read('day'),hour:read('hour'),minute:read('minute'),second:read('second')};
 };
 try{
  for(let i=0;i<4;i++){
   const local=partsAt(guess);
   const represented=Date.UTC(local.year,local.month-1,local.day,local.hour,local.minute,local.second,0);
   const next=target-(represented-guess);
   if(next===guess)break;
   guess=next;
  }
  const check=partsAt(guess);
  if(check.year!==year||check.month!==month||check.day!==day||check.hour!==hour||check.minute!==minute)return '';
  return new Date(guess).toISOString();
 }catch{return ''}
}
