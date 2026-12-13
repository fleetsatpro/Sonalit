import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { AlertTriangle, Plus, X } from 'lucide-react';

type QuoteLine = {
  id?:string; line_number?:number; service_code:string; description:string; quantity:string;
  unit:string; unit_rate:string; line_total?:string; is_optional:boolean; notes?:string|null;
};
type Quote = {
  id:string; quote_reference:string; revision:number; valid_until_date:string; currency_code:string;
  currency_decimal_places:number; commercial_terms:string; status:string; subtotal:string; optional_subtotal:string;
  lines:QuoteLine[]; accepted_by_name?:string|null; accepted_by_position?:string|null;
  acceptance_reference?:string|null; accepted_at?:string|null; issued_at?:string|null;
};
type FulfilmentEvent = {
  id:string; event_type:string; assignee_user_id?:string|null; assignee_reference?:string|null;
  assignee_role?:string|null; quantity_completed?:string|null; evidence_id?:string|null;
  note:string; occurred_at:string; created_at:string; actor_id?:string|null;
};
type ServiceOrderLine = {
  id:string; line_number:number; service_code:string; description:string; authorised_quantity:string;
  unit:string; is_optional:boolean; current_status:string; assignee_user_id?:string|null;
  assignee_reference?:string|null; assignee_role?:string|null; quantity_completed:string;
  events:FulfilmentEvent[];
};
type ServiceOrder = {id:string;order_reference:string;status:string;created_at:string;closed_at?:string|null;lines:ServiceOrderLine[]};
type Personnel = {user_id:string;name:string;duty_role:string};
type ServiceDeliveryData = {
  journey:{id:string;reference:string;timezone:string};
  quotes:Quote[];service_orders:ServiceOrder[];assigned_personnel:Personnel[];
  commercial_visibility:string; current_user_id:string;
};
type Props = {journeyId:string;canManage:boolean;canOperate:boolean;readOnly:boolean;timezone:string};
type Draft = {
  quote_reference:string;valid_until_date:string;currency_code:string;currency_decimal_places:string;
  commercial_terms:string;lines:QuoteLine[];
};
const blankLine = ():QuoteLine => ({
  service_code:'SECURE_TRAVEL_SUPPORT',description:'',quantity:'1',unit:'service',unit_rate:'',
  is_optional:false,notes:'',
});
const blankDraft = ():Draft => ({
  quote_reference:'',valid_until_date:'',currency_code:'USD',currency_decimal_places:'2',
  commercial_terms:'',lines:[blankLine()],
});
function money(value:string, currency:string, scale:number) {
  const raw=String(value||'0');
  const match=raw.match(/^(\d+)(?:\.(\d+))?$/);
  if(!match)return currency+' '+raw;
  try {
    const whole=BigInt(match[1]);
    const fraction=(match[2]||'').padEnd(scale,'0').slice(0,scale);
    const parts=new Intl.NumberFormat(undefined,{
      style:'currency',currency,minimumFractionDigits:scale,maximumFractionDigits:scale,
    }).formatToParts(whole);
    return parts.map(part=>part.type==='fraction'?fraction:part.value).join('');
  } catch {
    return currency+' '+raw;
  }
}
function localTime(value:string, timezone:string) {
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return 'Time unavailable';
  try {
    return new Intl.DateTimeFormat('en-GB',{timeZone:timezone,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
  } catch { return value; }
}
function stateLabel(value:string) { return String(value||'PENDING').replaceAll('_',' '); }
function errText(error:unknown) {
  if(error && typeof error==='object' && 'response' in error) {
    const response=(error as {response?:{data?:{message?:string;error?:string}}}).response;
    return response?.data?.message || response?.data?.error || 'The request was not accepted.';
  }
  return error instanceof Error?error.message:'The request was not accepted.';
}
export default function SjmServiceDelivery({journeyId,canManage,canOperate,readOnly,timezone}:Props) {
  const qc=useQueryClient();
  const base='/sjm/journeys/'+journeyId+'/service-delivery';
  const [draft,setDraft]=useState<Draft>(blankDraft);
  const [editingQuoteId,setEditingQuoteId]=useState('');
  const [acceptance,setAcceptance]=useState({accepted_by_name:'',accepted_by_position:'',acceptance_reference:''});
  const [optionalSelections,setOptionalSelections]=useState<Record<string,string[]>>({});
  const [assignees,setAssignees]=useState<Record<string,string>>({});
  const [lineDrafts,setLineDrafts]=useState<Record<string,{quantity:string;note:string;evidence_id:string}>>({});
  const dataQ=useQuery<{data:ServiceDeliveryData}>({
    queryKey:['sjm-service-delivery',journeyId],
    queryFn:async()=>(await api.get(base)).data,
    enabled:Boolean(journeyId),
    staleTime:10000,
  });
  const record=dataQ.data?.data;
  const manager=canManage&&!readOnly;
  const operator=canOperate&&!readOnly;
  const currentUserId=record?.current_user_id||'';
  const saveDraft=useMutation({
    mutationFn:async()=>{
      const payload={...draft,currency_decimal_places:Number(draft.currency_decimal_places)};
      return editingQuoteId
        ?(await api.patch(base+'/quotes/'+editingQuoteId,payload)).data
        :(await api.post(base+'/quotes',payload)).data;
    },
    onSuccess:async()=>{
      setDraft(blankDraft());setEditingQuoteId('');
      await qc.invalidateQueries({queryKey:['sjm-service-delivery',journeyId]});
    },
  });
  const issueQuote=useMutation({
    mutationFn:async(quoteId:string)=>(await api.post(base+'/quotes/'+quoteId+'/issue')).data,
    onSuccess:async()=>qc.invalidateQueries({queryKey:['sjm-service-delivery',journeyId]}),
  });
  const acceptQuote=useMutation({
    mutationFn:async(quoteId:string)=>(await api.post(base+'/quotes/'+quoteId+'/accept',{
      ...acceptance,selected_optional_line_ids:optionalSelections[quoteId]||[],
    })).data,
    onSuccess:async()=>{
      setAcceptance({accepted_by_name:'',accepted_by_position:'',acceptance_reference:''});
      await qc.invalidateQueries({queryKey:['sjm-service-delivery',journeyId]});
    },
  });
  const recordEvent=useMutation({
    mutationFn:async(input:{orderId:string;lineId:string;payload:Record<string,unknown>})=>
      (await api.post(base+'/service-orders/'+input.orderId+'/lines/'+input.lineId+'/events',input.payload)).data,
    onSuccess:async(_result,input)=>{
      setLineDrafts(prev=>({...prev,[input.lineId]:{quantity:'',note:'',evidence_id:''}}));
      await qc.invalidateQueries({queryKey:['sjm-service-delivery',journeyId]});
    },
  });
  const closeOrder=useMutation({
    mutationFn:async(orderId:string)=>(await api.post(base+'/service-orders/'+orderId+'/close')).data,
    onSuccess:async()=>qc.invalidateQueries({queryKey:['sjm-service-delivery',journeyId]}),
  });
  const quotes=record?.quotes||[];
  const orders=record?.service_orders||[];
  const personnel=record?.assigned_personnel||[];
  const openOrderCount=useMemo(()=>orders.filter(order=>order.status==='ACTIVE').length,[orders]);
  const setLine=(index:number,key:keyof QuoteLine,value:string|boolean)=>{
    setDraft(prev=>({...prev,lines:prev.lines.map((line,i)=>i===index?{...line,[key]:value}:line)}));
  };
  const editDraft=(quote:Quote)=>{
    setEditingQuoteId(quote.id);
    setDraft({
      quote_reference:quote.quote_reference,valid_until_date:quote.valid_until_date,
      currency_code:quote.currency_code,currency_decimal_places:String(quote.currency_decimal_places),
      commercial_terms:quote.commercial_terms,
      lines:quote.lines.map(line=>({...line,quantity:String(line.quantity),unit_rate:String(line.unit_rate),notes:line.notes||''})),
    });
  };
  const addLine=()=>setDraft(prev=>({...prev,lines:[...prev.lines,blankLine()]}));
  const setLineDraft=(lineId:string,key:'quantity'|'note'|'evidence_id',value:string)=>{
    setLineDrafts(prev=>({...prev,[lineId]:{quantity:'',note:'',evidence_id:'',...prev[lineId],[key]:value}}));
  };
  const eventFor=(orderId:string,line:ServiceOrderLine,eventType:string)=>{
    const value=lineDrafts[line.id]||{quantity:'',note:'',evidence_id:''};
    const quantity=eventType==='FULFILLED'?line.authorised_quantity:value.quantity;
    recordEvent.mutate({
      orderId,lineId:line.id,
      payload:{
        event_type:eventType,
        occurred_at:new Date().toISOString(),
        quantity_completed:['FULFILLED','PROGRESS_REPORTED'].includes(eventType)?quantity:undefined,
        assignee_user_id:eventType==='ASSIGNED'?assignees[line.id]:undefined,
        evidence_id:value.evidence_id||undefined,
        note:value.note.trim(),
      },
    });
  };
  if(dataQ.isLoading)return <section className="sjm-service-loading" aria-live="polite">Loading commercial and service-delivery records…</section>;
  if(dataQ.isError||!record)return <section className="sjm-service-error" role="alert">Commercial and service-delivery records could not be loaded. Refresh this journey and retry.</section>;

  return <section className="sjm-service-delivery" data-testid="sjm-service-delivery">
    <header className="sjm-service-hero">
      <div>
        <span className="sjm-service-overline">15 / COMMERCIAL CONTROL & SERVICE ASSURANCE</span>
        <h3>From quote to delivered service</h3>
        <p>Client-authorised scope, selected services and execution evidence are governed separately. A quotation is not a service order; a service order is not proof of fulfilment.</p>
      </div>
      <div className="sjm-service-hero__metrics">
        <div><small>QUOTATIONS</small><strong>{quotes.length}</strong></div>
        <div><small>ACTIVE ORDERS</small><strong>{openOrderCount}</strong></div>
        <div><small>VISIBILITY</small><strong>{manager?'MANAGEMENT':'ASSIGNED SCOPE'}</strong></div>
      </div>
    </header>

    {manager&&<section className="sjm-service-panel">
      <div className="sjm-service-panel__heading">
        <div><small>01 / COMMERCIAL PROPOSAL</small><h4>{editingQuoteId?'Edit draft quotation':'Create quotation'}</h4></div>
        <span className="sjm-service-private">Management only · rates restricted</span>
      </div>
      <div className="sjm-service-form-grid">
        <label>Quote reference<input value={draft.quote_reference} onChange={e=>setDraft(p=>({...p,quote_reference:e.target.value}))} placeholder="e.g. QT-2026-001" maxLength={80}/></label>
        <label>Valid through<input type="date" value={draft.valid_until_date} onChange={e=>setDraft(p=>({...p,valid_until_date:e.target.value}))}/></label>
        <label>Currency code<input value={draft.currency_code} onChange={e=>setDraft(p=>({...p,currency_code:e.target.value.toUpperCase()}))} placeholder="USD" maxLength={3}/></label>
        <label>Currency decimal places<select value={draft.currency_decimal_places} onChange={e=>setDraft(p=>({...p,currency_decimal_places:e.target.value}))}>{[0,1,2,3,4].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <label className="sjm-service-wide">Commercial terms and exclusions<textarea rows={3} value={draft.commercial_terms} onChange={e=>setDraft(p=>({...p,commercial_terms:e.target.value}))} placeholder="State validity, inclusions, exclusions and any finance-approved terms. Do not assume taxes or foreign-exchange treatment."/></label>
      </div>
      <div className="sjm-service-line-editor">
        <div className="sjm-service-subheading"><strong>Quoted service lines</strong><span>{draft.lines.length} / 40</span></div>
        {draft.lines.map((line,index)=><div className="sjm-service-quote-line" key={index}>
          <div className="sjm-service-quote-line__top"><strong>Line {index+1}</strong><button type="button" aria-label={'Remove quote line '+(index+1)} onClick={()=>setDraft(p=>({...p,lines:p.lines.filter((_,i)=>i!==index)}))} disabled={draft.lines.length===1}><X size={14}/></button></div>
          <div className="sjm-service-form-grid">
            <label>Service code<input value={line.service_code} onChange={e=>setLine(index,'service_code',e.target.value.toUpperCase())} placeholder="VEHICLE_HIRE_DRIVER" maxLength={40}/></label>
            <label>Unit<input value={line.unit} onChange={e=>setLine(index,'unit',e.target.value)} placeholder="day / person / device" maxLength={32}/></label>
            <label className="sjm-service-wide">Description<input value={line.description} onChange={e=>setLine(index,'description',e.target.value)} placeholder="Describe exactly what is being quoted"/></label>
            <label>Quantity<input inputMode="decimal" value={line.quantity} onChange={e=>setLine(index,'quantity',e.target.value)} placeholder="1.00"/></label>
            <label>Unit rate<input inputMode="decimal" value={line.unit_rate} onChange={e=>setLine(index,'unit_rate',e.target.value)} placeholder="0.00"/></label>
            <label className="sjm-service-optional"><input type="checkbox" checked={line.is_optional} onChange={e=>setLine(index,'is_optional',e.target.checked)}/> Optional · client selects on acceptance</label>
            <label className="sjm-service-wide">Line notes<input value={line.notes||''} onChange={e=>setLine(index,'notes',e.target.value)} placeholder="Coverage dates, person/device count or service constraints"/></label>
          </div>
        </div>)}
        <button type="button" className="sjm-service-quiet-action" onClick={addLine} disabled={draft.lines.length>=40}><Plus size={15}/> Add quoted service</button>
      </div>
      <div className="sjm-service-actions">
        <button type="button" className="sjm-service-primary" disabled={!manager||readOnly||saveDraft.isPending||draft.quote_reference.trim().length<3||!draft.valid_until_date||draft.lines.some(line=>!line.description.trim()||!line.unit.trim()||!line.unit_rate.trim())} onClick={()=>saveDraft.mutate()}>
          {saveDraft.isPending?'Saving draft…':editingQuoteId?'Save quotation revision':'Save quotation draft'}
        </button>
        {editingQuoteId&&<button type="button" className="sjm-service-secondary" onClick={()=>{setDraft(blankDraft());setEditingQuoteId('');}}>Cancel edit</button>}
        {saveDraft.isError&&<span className="sjm-service-error-text">{errText(saveDraft.error)}</span>}
      </div>
      <p className="sjm-service-footnote">The mandatory subtotal excludes optional additions. Optional lines are included only when explicitly selected in the client acceptance record. Totals are calculated server-side from line quantity × unit rate and rounded to the stated currency precision. This module does not calculate tax, foreign exchange, withholding or supplier pass-through.</p>
    </section>}

    {manager&&<section className="sjm-service-panel">
      <div className="sjm-service-panel__heading"><div><small>02 / QUOTATION REGISTER</small><h4>Commercial proposals</h4></div><span>{quotes.length} records</span></div>
      {quotes.length===0?<p className="sjm-service-empty">No quotation has been drafted for this journey.</p>:<div className="sjm-service-quote-register">
        {quotes.map(quote=><article className="sjm-service-quote-card" key={quote.id}>
          <div className="sjm-service-quote-card__header">
            <div><strong>{quote.quote_reference} · R{quote.revision}</strong><span className={'sjm-service-status is-'+quote.status.toLowerCase()}>{stateLabel(quote.status)}</span></div>
            <div className="sjm-service-quote-total">
              <small>MANDATORY SUBTOTAL</small>
              <b>{money(quote.subtotal,quote.currency_code,quote.currency_decimal_places)}</b>
              <small className="sjm-service-optional-total">OPTIONAL ADDITIONS</small>
              <b className="sjm-service-optional-total__value">{money(quote.optional_subtotal,quote.currency_code,quote.currency_decimal_places)}</b>
            </div>
          </div>
          <div className="sjm-service-meta">Valid through {quote.valid_until_date} · {quote.lines.length} service lines · {quote.currency_code}</div>
          <div className="sjm-service-quote-lines">{quote.lines.map(line=><div key={line.id}>
            <span><b>{String(line.line_number).padStart(2,'0')}</b> {line.description}{line.is_optional&&<em>Optional</em>}</span>
            <span>{line.quantity} {line.unit} × {money(line.unit_rate,quote.currency_code,quote.currency_decimal_places)} <b>{money(line.line_total||'0',quote.currency_code,quote.currency_decimal_places)}</b></span>
          </div>)}</div>
          <p className="sjm-service-terms">{quote.commercial_terms}</p>
          {quote.status==='DRAFT'&&<div className="sjm-service-actions">
            <button type="button" className="sjm-service-secondary" onClick={()=>editDraft(quote)} disabled={readOnly}>Edit draft</button>
            <button type="button" className="sjm-service-primary" onClick={()=>issueQuote.mutate(quote.id)} disabled={issueQuote.isPending||readOnly}>Issue quotation</button>
          </div>}
          {quote.status==='ISSUED'&&<div className="sjm-service-acceptance">
            <strong>Record client acceptance</strong>
            <p>This action records an external acceptance reference. It does not send the quotation or create a signature on the client’s behalf.</p>
            {quote.lines.filter(line=>line.is_optional).length>0&&<div className="sjm-service-optional-list">
              {quote.lines.filter(line=>line.is_optional).map(line=><label key={line.id}>
                <input type="checkbox" checked={(optionalSelections[quote.id]||[]).includes(line.id||'')} onChange={e=>setOptionalSelections(prev=>({...prev,[quote.id]:e.target.checked?[...(prev[quote.id]||[]),line.id||'']:(prev[quote.id]||[]).filter(id=>id!==line.id)}))}/>
                Select optional service: {line.description}
              </label>)}
            </div>}
            <div className="sjm-service-form-grid">
              <label>Client representative<input value={acceptance.accepted_by_name} onChange={e=>setAcceptance(p=>({...p,accepted_by_name:e.target.value}))} placeholder="Name of accepting representative"/></label>
              <label>Position<input value={acceptance.accepted_by_position} onChange={e=>setAcceptance(p=>({...p,accepted_by_position:e.target.value}))} placeholder="Role / position"/></label>
              <label className="sjm-service-wide">Acceptance reference<input value={acceptance.acceptance_reference} onChange={e=>setAcceptance(p=>({...p,acceptance_reference:e.target.value}))} placeholder="Purchase order, signed task order or controlled correspondence reference"/></label>
            </div>
            <button type="button" className="sjm-service-primary" disabled={acceptQuote.isPending||!acceptance.accepted_by_name.trim()||!acceptance.accepted_by_position.trim()||!acceptance.acceptance_reference.trim()} onClick={()=>acceptQuote.mutate(quote.id)}>Record acceptance & authorise selected scope</button>
            {acceptQuote.isError&&<span className="sjm-service-error-text">{errText(acceptQuote.error)}</span>}
          </div>}
        </article>)}
      </div>}
      {issueQuote.isError&&<p className="sjm-service-error-text">{errText(issueQuote.error)}</p>}
    </section>}

    <section className="sjm-service-panel">
      <div className="sjm-service-panel__heading">
        <div><small>03 / AUTHORISED SCOPE & FULFILMENT</small><h4>Service orders</h4></div>
        <span>{orders.length} orders</span>
      </div>
      {orders.length===0?<p className="sjm-service-empty">No client-accepted quotation has created an authorised service order. Draft or issued quotations do not authorise field delivery.</p>:orders.map(order=><article className="sjm-service-order" key={order.id}>
        <div className="sjm-service-order__head">
          <div><strong>{order.order_reference}</strong><span className={'sjm-service-status is-'+order.status.toLowerCase()}>{stateLabel(order.status)}</span></div>
          {manager&&order.status==='ACTIVE'&&<button type="button" className="sjm-service-secondary" onClick={()=>closeOrder.mutate(order.id)} disabled={closeOrder.isPending}>Close order</button>}
        </div>
        {order.lines.length===0&&!manager?<p className="sjm-service-empty">No service lines are assigned to your duty at present.</p>:order.lines.map(line=>{
          const lineState=line.current_status||'PENDING';
          const currentDraft=lineDrafts[line.id]||{quantity:'',note:'',evidence_id:''};
          return <section className="sjm-service-order-line" key={line.id}>
            <div className="sjm-service-order-line__header">
              <div><small>LINE {String(line.line_number).padStart(2,'0')} / {line.service_code}</small><strong>{line.description}</strong></div>
              <span className={'sjm-service-status is-'+lineState.toLowerCase()}>{stateLabel(lineState)}</span>
            </div>
            <div className="sjm-service-line-facts">
              <span>Authorised: <b>{line.authorised_quantity} {line.unit}</b></span>
              <span>Recorded complete: <b>{line.quantity_completed} {line.unit}</b></span>
              {line.assignee_reference&&<span>Assigned: <b>{line.assignee_reference} · {line.assignee_role?.replaceAll('_',' ')}</b></span>}
            </div>
            {manager&&order.status==='ACTIVE'&&!['FULFILLED','WAIVED','CANCELLED'].includes(lineState)&&<div className="sjm-service-assignment">
              <label>Assign to journey personnel<select value={assignees[line.id]||''} onChange={e=>setAssignees(prev=>({...prev,[line.id]:e.target.value}))}>
                <option value="">Select assigned officer…</option>
                {personnel.map(person=><option key={person.user_id} value={person.user_id}>{person.name} · {person.duty_role.replaceAll('_',' ')}</option>)}
              </select></label>
              <button type="button" className="sjm-service-secondary" disabled={!assignees[line.id]||recordEvent.isPending} onClick={()=>recordEvent.mutate({orderId:order.id,lineId:line.id,payload:{event_type:['IN_PROGRESS','PARTIALLY_FULFILLED'].includes(lineState)?'HANDOFF':'ASSIGNED',assignee_user_id:assignees[line.id],occurred_at:new Date().toISOString(),note:['IN_PROGRESS','PARTIALLY_FULFILLED'].includes(lineState)?'Service responsibility handed over to the selected journey participant.':'Service line assigned to the selected journey participant.'}})}>Assign</button>
            </div>}
            {order.status==='ACTIVE'&&(manager||(operator&&line.assignee_user_id===currentUserId))&&!['FULFILLED','WAIVED','CANCELLED'].includes(lineState)&&<div className="sjm-service-workflow">
              <div className="sjm-service-form-grid">
                {['IN_PROGRESS','PARTIALLY_FULFILLED'].includes(lineState)&&<label>Quantity delivered<input inputMode="decimal" value={currentDraft.quantity} onChange={e=>setLineDraft(line.id,'quantity',e.target.value)} placeholder={line.authorised_quantity}/></label>}
                <label className="sjm-service-wide">Field note<textarea rows={2} value={currentDraft.note} onChange={e=>setLineDraft(line.id,'note',e.target.value)} placeholder="Record the factual service action, location, recipient or variance."/></label>
                <label className="sjm-service-wide">Verified evidence ID (optional)<input value={currentDraft.evidence_id} onChange={e=>setLineDraft(line.id,'evidence_id',e.target.value)} placeholder="Link a verified SJM evidence record"/></label>
              </div>
              <div className="sjm-service-actions">
                {lineState==='ASSIGNED'&&<button type="button" className="sjm-service-primary" disabled={!currentDraft.note.trim()||recordEvent.isPending} onClick={()=>eventFor(order.id,line,'STARTED')}>Start service</button>}
                {['IN_PROGRESS','PARTIALLY_FULFILLED'].includes(lineState)&&<>
                  <button type="button" className="sjm-service-secondary" disabled={!currentDraft.quantity||!currentDraft.note.trim()||recordEvent.isPending} onClick={()=>eventFor(order.id,line,'PROGRESS_REPORTED')}>Record partial quantity</button>
                  <button type="button" className="sjm-service-primary" disabled={!currentDraft.note.trim()||recordEvent.isPending} onClick={()=>eventFor(order.id,line,'FULFILLED')}>Confirm full fulfilment</button>
                </>}
                <button type="button" className="sjm-service-secondary" disabled={currentDraft.note.trim().length<10||recordEvent.isPending} onClick={()=>eventFor(order.id,line,'VARIANCE_RECORDED')}>Record variance</button>
                {manager&&<button type="button" className="sjm-service-danger" disabled={currentDraft.note.trim().length<10||recordEvent.isPending} onClick={()=>eventFor(order.id,line,'WAIVED')}>Waive service</button>}
              </div>
            </div>}
            <div className="sjm-service-ledger">
              {(line.events||[]).slice(0,6).map(event=><div key={event.id}>
                <span>{localTime(event.occurred_at,timezone)} · {stateLabel(event.event_type)}</span>
                <p>{event.note}{event.quantity_completed?' · '+event.quantity_completed+' delivered':''}</p>
              </div>)}
              {(line.events||[]).length===0&&<small>No assignment or fulfilment event recorded.</small>}
            </div>
          </section>;
        })}
        {closeOrder.isError&&<p className="sjm-service-error-text">{errText(closeOrder.error)}</p>}
      </article>)}
      <p className="sjm-service-footnote">The ledger records operator-reported delivery and links only to verified journey evidence. It does not infer fulfilment from a quote, elapsed time, planned itinerary or an unverified narrative. Every order line must be fulfilled, waived or cancelled before supervisor closeout.</p>
    </section>
    {(saveDraft.isError||recordEvent.isError||closeOrder.isError)&&<p className="sjm-service-error-text">{errText(saveDraft.error||recordEvent.error||closeOrder.error)}</p>}
    <div className="sjm-service-caveat"><AlertTriangle size={16}/><span>Client acceptance is recorded against an evidence reference; the system does not claim to send proposals, obtain signatures, calculate tax or reconcile supplier invoices.</span></div>
  </section>;
}
