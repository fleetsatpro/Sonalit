import { useState } from 'react';
import { FileText, Radio, Shield, Users } from 'lucide-react';
import Communications from './Communications.jsx';
import ClientPulseSettingsView from './cds/ClientPulseSettings.js';
import CommunicationsAuthorityV2 from './CommunicationsAuthorityV2.js';
import CommunicationsPublications from './CommunicationsPublications.jsx';

export default function CommunicationsControlPlane(){
  const [view,setView]=useState('publications');
  const nav=[['publications',FileText,'Publications'],['distribution',Users,'Distribution'],['pulse',Radio,'Client Pulse'],['authority',Shield,'Authority']];
  const handleTabKeyDown=(event,index)=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;
    event.preventDefault();
    const nextIndex=event.key==='Home'?0:event.key==='End'?nav.length-1:(index+(event.key==='ArrowRight'?1:-1)+nav.length)%nav.length;
    const nextId=nav[nextIndex][0];
    setView(nextId);
    event.currentTarget.parentElement?.querySelector(`[data-comm-tab="${nextId}"]`)?.focus();
  };
  return <div className="sonalit-communications-workspace min-h-full bg-[#05080d] text-slate-200">
    <div className="sticky top-0 z-40 border-b border-white/[.07] bg-[#070b11]/95 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-3">
        <div className="mr-1 flex items-center gap-2 pr-3 text-xs font-bold uppercase tracking-[.20em] text-slate-500"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-slate-500"/> Communications Centre</div>
        <div role="tablist" aria-label="Communications workspaces" className="flex flex-wrap items-center gap-2">
          {nav.map(([id,Icon,label],index)=><button type="button" key={id} id={`communications-tab-${id}`} data-comm-tab={id} role="tab" aria-selected={view===id} aria-controls={`communications-panel-${id}`} tabIndex={view===id?0:-1} onClick={()=>setView(id)} onKeyDown={event=>handleTabKeyDown(event,index)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${view===id?'bg-white/[.08] text-white shadow-inner':'text-slate-400 hover:bg-white/[.035] hover:text-slate-200'}`}><Icon size={16} aria-hidden="true"/>{label}</button>)}
        </div>
      </div>
    </div>
    <div className="mx-auto max-w-[1680px] px-3 py-4 sm:px-6 sm:py-6">
      <div id="communications-panel-publications" role="tabpanel" aria-labelledby="communications-tab-publications" tabIndex={0} hidden={view!=='publications'} className="min-h-full outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
        {view==='publications'&&<CommunicationsPublications/>}
      </div>
      <div id="communications-panel-distribution" role="tabpanel" aria-labelledby="communications-tab-distribution" tabIndex={0} hidden={view!=='distribution'} className="min-h-full outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
        {view==='distribution'&&<Communications/>}
      </div>
      <div id="communications-panel-pulse" role="tabpanel" aria-labelledby="communications-tab-pulse" tabIndex={0} hidden={view!=='pulse'} className="min-h-full outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
        {view==='pulse'&&<ClientPulseSettingsView/>}
      </div>
      <div id="communications-panel-authority" role="tabpanel" aria-labelledby="communications-tab-authority" tabIndex={0} hidden={view!=='authority'} className="min-h-full outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
        {view==='authority'&&<CommunicationsAuthorityV2/>}
      </div>
    </div>
  </div>;
}
