import React from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useAuthStore } from '../../stores/auth.js';
import { getVisibleNavGroups } from '../../lib/navigation.js';
export { NAV_GROUPS, getVisibleNavGroups } from '../../lib/navigation.js';
export type { NavItem, NavGroup } from '../../lib/navigation.js';

/** Shared navigation glyph backed by Sonalit's local SVG sprite. */
export function NavArtwork({ name, className }: { name: string; className?: string }) {
  return <svg className={className ?? 'son-rail-art'} viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href={'/assets/nav/sonalit-nav-sprite.svg#' + name}/></svg>;
}

const Rail=React.memo(function Rail({onClose}:{onClose?:()=>void}){
  const user=useAuthStore(s=>s.user);
  const routerState=useRouterState();
  const currentPath=routerState.location.pathname;
  const visibleGroups=getVisibleNavGroups(user?.role);
  return <nav style={{display:'flex',flexDirection:'column',width:'var(--d-rail-w)',height:'100vh',background:'var(--d-carbon)',borderRight:'1px solid var(--d-rim2)',position:'fixed',left:0,top:0,zIndex:300,overflowY:'auto',scrollbarWidth:'none'}}>
    <Link to="/home" onClick={onClose} style={{display:'block',textDecoration:'none',padding:'20px 20px 12px',borderBottom:'1px solid var(--d-rim)'}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{width:32,height:32,background:'linear-gradient(135deg,#ff9040,#f07020)',clipPath:'polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)',flexShrink:0}}/>
        <span className="d-rail-wordmark" style={{fontSize:17,background:'linear-gradient(90deg,#ff9040,#f07020)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'.1em'}}>SONALIT</span>
      </div>
      <div style={{marginTop:4,fontSize:12,color:'var(--d-t3)',fontFamily:'IBM Plex Mono, monospace',letterSpacing:'.06em'}}>COMMAND CENTER v3</div>
    </Link>
    <div style={{flex:1,padding:'12px 0',overflowY:'auto',scrollbarWidth:'none'}}>
      {visibleGroups.map(group=><div key={group.label} style={{marginBottom:8}}>
        <div style={{padding:'7px 20px 5px',fontSize:12,fontFamily:'IBM Plex Mono, monospace',fontWeight:600,letterSpacing:'.12em',textTransform:'uppercase',color:'rgba('+group.hue+',.75)',display:'flex',alignItems:'center',gap:6}}>
          <span style={{width:3,height:8,borderRadius:2,background:'rgba('+group.hue+',.85)',flexShrink:0}}/>{group.label}
        </div>
        {group.items.map(item=>{
          const active=currentPath===item.path||(item.path!=='/'&&item.path!=='/corridor'&&currentPath.startsWith(item.path));
          return <Link key={item.path+'-'+group.label} to={item.path} onClick={onClose} className={'d-rail-navlabel'+(active?' is-active':'')} style={{display:'flex',alignItems:'center',gap:10,minHeight:44,padding:'8px 16px',textDecoration:'none',color:active?'rgb('+group.hue+')':'var(--d-t2)',background:active?'linear-gradient(90deg,rgba('+group.hue+',.10),transparent)':'transparent',borderLeft:active?'3px solid rgb('+group.hue+')':'3px solid transparent',boxShadow:active?'inset 4px 0 12px rgba('+group.hue+',.14)':'none',fontSize:14,transition:'all .15s'}}>
            <span className={'son-rail-icon'+(active?' is-active':'')} style={{color:active?'rgb('+group.hue+')':'rgba('+group.hue+',.7)'}} aria-hidden="true">
              <NavArtwork name={item.art} />
            </span>
            {item.label}
          </Link>;
        })}
      </div>)}
    </div>
    <div style={{padding:'16px 20px',borderTop:'1px solid var(--d-rim)',display:'flex',alignItems:'center',gap:10}}>
      <div style={{position:'relative',flexShrink:0}}>
        <div style={{width:36,height:36,borderRadius:'50%',background:'linear-gradient(135deg,#f07020,#ff9040)',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}><NavArtwork name="nav-profile" className="son-rail-profile-art" /></div>
        <div style={{position:'absolute',inset:-4,borderRadius:'50%',border:'1.5px solid var(--d-orange)',animation:'d-sonar 2.5s ease-out infinite',opacity:0}}/>
      </div>
      <div><div style={{fontSize:13,fontWeight:600,color:'var(--d-t1)'}}>{user?.name??'Operator'}</div><div style={{fontSize:12,color:'var(--d-t3)',textTransform:'uppercase',letterSpacing:'.08em',fontFamily:'IBM Plex Mono, monospace'}}>{user?.role??'operator'}</div></div>
    </div>
  </nav>;
});
export default Rail;
