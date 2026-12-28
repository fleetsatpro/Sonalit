const INBOXES = {
  ops: { id: "0b355556-6a7b-4ddf-b47f-9885812bdaa8", email: "ops@sonalit.com", name: "Operations" },
  support: { id: "d0df7956-f053-4d57-a31c-e233efcd3aa6", email: "support@sonalit.com", name: "Support" }
};

const ACCESS_TEAM = "griffinonyari.cloudflareaccess.com";
const ACCESS_AUD = "446f08fa84a12d64e3872ab5c2c567f561e961f6fd753e0c3ba15b48dd035517";
const ACCESS_EMAIL = "griffinonyari@gmail.com";
const APP_ORIGIN = "https://sonalit-mail-staging.griffinonyari.workers.dev";

const APP_JS = "\n(function(){\nconst API=\"/api\", $=id=>document.getElementById(id);\nconst state={inbox:\"ops\",folder:\"inbox\",filter:\"all\",threads:[],selected:null,detail:null,search:\"\",busy:false};\nconst inboxLabels={ops:\"Operations\",support:\"Support\"};\nfunction escapeHtml(v){return String(v==null?\"\":v).replace(/[&<>\"']/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",\"\\\"\":\"&quot;\",\"'\":\"&#39;\"}[c]));}\nfunction shortDate(v){if(!v)return \"\";const d=new Date(v);if(isNaN(d))return \"\";const now=new Date();return d.toDateString()===now.toDateString()?d.toLocaleTimeString([], {hour:\"2-digit\",minute:\"2-digit\"}):d.toLocaleDateString([], {day:\"numeric\",month:\"short\"});}\nfunction initials(v){const s=String(v||\"?\").replace(/<.*?>/g,\"\").trim();return s.slice(0,1).toUpperCase()||\"?\";}\nfunction address(v){const s=String(v||\"\");const m=s.match(/<([^>]+)>/);return m?m[1]:s;}\nfunction nameOf(v){return String(v||\"\").replace(/<.*?>/g,\"\").trim()||address(v);}\nfunction toast(v){$(\"toast\").textContent=v;$(\"toast\").style.display=\"block\";setTimeout(()=>$(\"toast\").style.display=\"none\",3500);}\nasync function api(path,opts){const r=await fetch(API+path,Object.assign({credentials:\"same-origin\",headers:{\"Content-Type\":\"application/json\"}},opts||{}));const type=(r.headers.get(\"content-type\")||\"\").toLowerCase();if(!type.includes(\"application/json\")){if(r.status===401||r.redirected)throw new Error(\"Your Cloudflare Access session expired or needs re-authentication. Reload this page and sign in again.\");throw new Error(\"Mailbox API returned a non-JSON response (HTTP \"+r.status+\"). Check the secure session and Worker API.\");}let d={};try{d=await r.json()}catch(e){throw new Error(\"Mailbox API returned invalid JSON.\");}if(!r.ok)throw new Error(d.error||d.message||(\"Request failed (\"+r.status+\")\"));return d;}\nfunction currentInbox(){return state.inbox===\"ops\"?\"ops@sonalit.com\":\"support@sonalit.com\";}\nfunction setActiveButtons(){document.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.mailbox===state.inbox));document.querySelectorAll(\"[data-folder]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.folder===state.folder));document.querySelectorAll(\"[data-filter]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.filter===state.filter));}\nasync function loadThreads(){\n $(\"thread-list\").innerHTML='<div class=\"list-loading\"><i></i><span>ESTABLISHING SECURE LINK</span></div>';\n $(\"folder-title\").textContent=state.folder.charAt(0).toUpperCase()+state.folder.slice(1);\n $(\"list-meta\").textContent=inboxLabels[state.inbox]+\" · \"+currentInbox();\n $(\"account-address\").textContent=currentInbox();$(\"compose-from\").textContent=\"From: \"+currentInbox();setActiveButtons();\n try{\n  const params=new URLSearchParams({inbox:state.inbox,folder:state.folder,limit:\"60\"});if(state.filter===\"unread\")params.set(\"read\",\"false\");\n  const res=await api(\"/threads?\"+params.toString());if(!Array.isArray(res.data))throw new Error(\"Mailbox API returned an unexpected thread list.\");state.threads=res.data;\n  $(\"thread-count\").textContent=String(state.threads.length).padStart(2,\"0\")+\" threads\";\n  const unread=state.threads.filter(t=>!t.read).length;$(\"inbox-count\").textContent=state.folder===\"inbox\"?(unread||\"\"):\"\";\n  renderThreads();\n }catch(e){$(\"thread-list\").innerHTML='<div class=\"stream-empty\"><div class=\"empty-glyph\">!</div><div class=\"stream-empty-title\">CHANNEL UNAVAILABLE</div><p>'+escapeHtml(e.message)+'</p></div>';}\n}\nfunction renderThreads(){\n const list=$(\"thread-list\"),q=state.search.toLowerCase();\n const items=state.threads.filter(t=>(String(t.subject||\"\")+\" \"+String(t.from||\"\")+\" \"+String(t.to||\"\")).toLowerCase().includes(q));\n if(!items.length){list.innerHTML='<div class=\"stream-empty\"><div class=\"empty-glyph\">—</div><div class=\"stream-empty-title\">NO TRANSMISSIONS</div><p>This channel is quiet. New messages will register here.</p></div>';return;}\n list.innerHTML=items.map((t,index)=>{\n  const num=String(index+1).padStart(2,\"0\"),preview=(t.to||[]).join(\" · \")||\"Private recipient\";\n  const tags=(t.email_count>1?'<span class=\"thread-tag\">'+t.email_count+' MSG</span>':'')+(t.has_attachment?'<span class=\"thread-tag\">ATTACHMENT</span>':'')+(t.has_draft?'<span class=\"thread-tag draft-tag\">DRAFT</span>':'');\n  return '<button type=\"button\" class=\"thread '+(state.selected===t.id?\"selected\":\"\")+' '+(!t.read?'unread':'')+'\" data-thread=\"'+escapeHtml(t.id)+'\" style=\"--thread-delay:'+Math.min(index,12)*42+'ms\" aria-label=\"Open '+escapeHtml(t.subject||\"conversation\")+'\"><span class=\"thread-index\">'+num+'</span><span class=\"thread-signal\"><i></i></span><span class=\"thread-main\"><span class=\"thread-top\"><span class=\"thread-sender\">'+escapeHtml(nameOf(t.from||\"Unknown sender\"))+'</span><time class=\"thread-date\">'+escapeHtml(shortDate(t.received_at))+'</time></span><span class=\"thread-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</span><span class=\"thread-preview\">'+escapeHtml(preview)+'</span><span class=\"thread-bottom\">'+(!t.read?'<span class=\"thread-unread\">UNREAD</span>':'<span class=\"thread-read\">RECEIVED</span>')+tags+'</span></span><span class=\"thread-open\" aria-hidden=\"true\">↗</span></button>';\n }).join(\"\");\n list.querySelectorAll(\"[data-thread]\").forEach(btn=>btn.addEventListener(\"click\",()=>openThread(btn.dataset.thread)));\n}\nfunction emailBody(e){\n const html=e.html||e.html_body||e.body_html;\n if(html){const frame=document.createElement(\"iframe\");frame.setAttribute(\"sandbox\",\"\");frame.setAttribute(\"title\",\"Email message content\");frame.srcdoc='<meta http-equiv=\"Content-Security-Policy\" content=\"default-src \\'none\\'; img-src data:; style-src \\'unsafe-inline\\'; font-src data:\"><style>body{font:14px/1.65 Arial,sans-serif;color:#202a35;padding:12px;overflow-wrap:anywhere}img{max-width:100%;height:auto}a{color:#285d91}</style>'+html;return frame;}\n const pre=document.createElement(\"pre\");pre.textContent=e.text||e.text_body||e.body||\"(No message body provided.)\";return pre;\n}\nasync function openThread(id){\n state.selected=id;$(\"layout\").classList.add(\"show-reader\");renderThreads();$(\"reader\").innerHTML='<div class=\"reader-loading\"><i></i><span>OPENING TRANSMISSION</span></div>';\n try{const d=await api(\"/thread?inbox=\"+state.inbox+\"&id=\"+encodeURIComponent(id));state.detail=d;renderDetail();}\n catch(e){$(\"reader\").innerHTML='<div class=\"reader-failure\"><div class=\"reader-kicker\">TRANSMISSION ERROR</div><h2>Unable to open this record.</h2><p>'+escapeHtml(e.message)+'</p></div>';}\n}\nfunction renderDetail(){\n const d=state.detail;if(!d)return;\n const t=d.thread||{},messages=d.emails||[],headerSender=messages.length?messages[messages.length-1].from:\"\";\n const head=document.createElement(\"div\");head.className=\"reader-head\";\n head.innerHTML='<div class=\"reader-toolbar\"><button class=\"reader-back\" id=\"back-list\" type=\"button\"><span>←</span> STREAM</button><div class=\"reader-path\"><i></i> TRANSMISSION / PRIVATE CHANNEL</div><div class=\"reader-tools\"><button class=\"reader-action\" id=\"mark-read\" title=\"Mark read\" aria-label=\"Mark read\">✓</button><button class=\"reader-action\" id=\"archive-thread\" title=\"Archive\" aria-label=\"Archive\">⌑</button><button class=\"reader-action\" id=\"spam-thread\" title=\"Move to spam\" aria-label=\"Move to spam\">⊘</button></div></div><div class=\"reader-title-wrap\"><div class=\"reader-kicker\">SUBJECT / MESSAGE RECORD</div><h1 class=\"reader-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</h1><div class=\"reader-from\">'+escapeHtml(headerSender)+' <span>·</span> '+messages.length+' MESSAGE'+(messages.length===1?\"\":\"S\")+'</div></div>';\n const scroll=document.createElement(\"div\");scroll.className=\"message-scroll\";\n messages.forEach((e,index)=>{\n  const card=document.createElement(\"article\");card.className=\"message\";\n  const from=e.from||\"Unknown sender\";\n  card.innerHTML='<div class=\"message-index\"><span>TRANSMISSION</span><b>'+String(index+1).padStart(2,\"0\")+'</b></div><div class=\"message-head\"><div class=\"avatar\">'+escapeHtml(initials(from))+'</div><div class=\"message-ident\"><div class=\"message-name\">'+escapeHtml(nameOf(from))+'</div><div class=\"message-address\">'+escapeHtml(address(from))+' <span>TO</span> '+escapeHtml((e.to||[]).map(address).join(\", \"))+'</div></div><time class=\"message-time\">'+escapeHtml(shortDate(e.received_at||e.created_at))+'</time></div><div class=\"message-body\"></div>';\n  card.querySelector(\".message-body\").appendChild(emailBody(e));scroll.appendChild(card);\n });\n const reply=document.createElement(\"div\");reply.className=\"reply-box\";\n const last=messages[messages.length-1],replyTarget=last?address(last.from):\"sender\";\n reply.innerHTML='<div class=\"reply-inner\"><div class=\"reply-topline\"><span>OUTBOUND RESPONSE</span><span>FROM '+escapeHtml(currentInbox())+'</span></div><div class=\"reply-to\">TO <strong>'+escapeHtml(replyTarget)+'</strong></div><textarea id=\"reply-text\" placeholder=\"Compose your response…\"></textarea><div class=\"reply-actions\"><span class=\"hint\">Thread continuity preserved.</span><button class=\"send-btn\" id=\"send-reply\" '+(!last?'disabled':'')+'><span>SEND RESPONSE</span><b>↗</b></button></div></div>';\n $(\"reader\").replaceChildren(head,scroll,reply);\n const back=$(\"back-list\");if(back)back.addEventListener(\"click\",()=>$(\"layout\").classList.remove(\"show-reader\"));\n $(\"mark-read\").addEventListener(\"click\",()=>threadAction({read:true}));\n $(\"archive-thread\").addEventListener(\"click\",()=>threadAction({folder:\"archive\"}));\n $(\"spam-thread\").addEventListener(\"click\",()=>threadAction({folder:\"spam\"}));\n $(\"send-reply\").addEventListener(\"click\",sendReply);\n}\nfunction threadAction(payload){\n try{await api(\"/thread-action\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,...payload})});toast(payload.folder?\"Conversation moved to \"+payload.folder:\"Marked as read\");state.selected=null;state.detail=null;await loadThreads();$(\"reader\").innerHTML='<div class=\"reader-failure success-state\"><div class=\"reader-kicker\">RECORD UPDATED</div><h2>Transmission moved.</h2><p>The channel ledger has been refreshed.</p></div>';}\n catch(e){toast(e.message);}\n}\nasync function sendReply(){\n const text=$(\"reply-text\").value.trim();if(!text)return toast(\"Write a reply first.\");\n const btn=$(\"send-reply\");btn.disabled=true;btn.textContent=\"Sending…\";\n try{const last=(state.detail.emails||[]).slice(-1)[0];await api(\"/reply\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,emailId:last.id,text:text,replyAll:false})});toast(\"Reply sent from \"+currentInbox());state.detail=null;await openThread(state.selected);}\n catch(e){toast(\"Reply not sent: \"+e.message);btn.disabled=false;btn.textContent=\"Send reply ↗\";}\n}\nfunction showCompose(){ $(\"compose-modal\").classList.add(\"open\");$(\"compose-to\").focus();}\nfunction hideCompose(){ $(\"compose-modal\").classList.remove(\"open\");}\nasync function sendCompose(ev){\n ev.preventDefault();const to=$(\"compose-to\").value.split(\",\").map(s=>s.trim()).filter(Boolean);\n const cc=$(\"compose-cc\").value.split(\",\").map(s=>s.trim()).filter(Boolean);\n const subject=$(\"compose-subject\").value.trim(),text=$(\"compose-body\").value.trim();if(!to.length||!subject||!text)return;\n const btn=$(\"compose-send\");btn.disabled=true;btn.textContent=\"Sending…\";\n try{await api(\"/compose\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,to:to,cc:cc,subject:subject,text:text})});hideCompose();$(\"compose-form\").reset();toast(\"Message sent from \"+currentInbox());state.folder=\"sent\";state.filter=\"all\";await loadThreads();}\n catch(e){toast(\"Message not sent: \"+e.message);}\n finally{btn.disabled=false;btn.textContent=\"Send message ↗\";}\n}\ndocument.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.addEventListener(\"click\",()=>{state.inbox=b.dataset.mailbox;state.folder=\"inbox\";state.filter=\"all\";state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");$(\"reader\").innerHTML='<div class=\"reader-empty\"><div class=\"empty-mark\">✉</div><h2>Your communications, in focus.</h2><p>Select a conversation to read it.</p></div>';loadThreads();}));\ndocument.querySelectorAll(\"[data-folder]\").forEach(b=>b.addEventListener(\"click\",()=>{state.folder=b.dataset.folder;state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");loadThreads();}));\ndocument.querySelectorAll(\"[data-filter]\").forEach(b=>b.addEventListener(\"click\",()=>{state.filter=b.dataset.filter;loadThreads();}));\n$(\"search\").addEventListener(\"input\",e=>{state.search=e.target.value;renderThreads();});\n$(\"refresh\").addEventListener(\"click\",()=>loadThreads());\n$(\"compose\").addEventListener(\"click\",showCompose);$(\"close-compose\").addEventListener(\"click\",hideCompose);$(\"compose-modal\").addEventListener(\"click\",e=>{if(e.target===$(\"compose-modal\"))hideCompose();});\n$(\"compose-form\").addEventListener(\"submit\",sendCompose);\napi(\"/health\").then(d=>{if(!d.configured){toast(\"Mail API key is not configured yet.\");$(\"status\").textContent=\"SETUP REQUIRED\";$(\"status\").style.color=\"#ffbd83\";}}).catch(e=>{toast(e.message);});\nloadThreads();\n})();\n";

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a0d12"><title>Sonalit Mail</title>
<style>
:root{color-scheme:dark;--bg:#090c11;--panel:#10151c;--panel2:#141b24;--line:#232c37;--muted:#8b98a8;--text:#eef3f8;--accent:#ff9e58;--blue:#76a9f8;--green:#76d7a4;--danger:#ff7777}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--bg);color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}button,input,textarea,select{font:inherit}button{cursor:pointer;color:inherit}.app{height:100dvh;display:flex;flex-direction:column;background:radial-gradient(ellipse at 75% -18%,rgba(72,104,143,.18),transparent 42%),var(--bg)}
.topbar{height:68px;flex:none;border-bottom:1px solid var(--line);display:flex;align-items:center;padding:0 22px;gap:18px;background:rgba(10,14,20,.88);backdrop-filter:blur(18px);z-index:2}
.brand{display:flex;align-items:center;gap:11px;min-width:210px}.brand-mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(145deg,#ffbd83,#e9773c);display:grid;place-items:center;color:#25160e;font-weight:900;box-shadow:0 5px 20px #ff9e5830}.brand-title{font-size:14px;font-weight:800;letter-spacing:.14em}.brand-sub{font-size:10px;color:var(--muted);letter-spacing:.19em;margin-top:3px}
.search{flex:1;max-width:540px;position:relative}.search input{width:100%;height:40px;border:1px solid var(--line);border-radius:12px;background:#111720;color:var(--text);outline:none;padding:0 14px 0 40px;font-size:13px}.search input:focus{border-color:#526b87;box-shadow:0 0 0 3px #5c89bd20}.search span{position:absolute;left:14px;top:11px;color:#8190a1}
.top-actions{margin-left:auto;display:flex;align-items:center;gap:10px}.pill{border:1px solid var(--line);border-radius:999px;padding:8px 12px;font-size:11px;color:#b8c3d0;background:#121821}.primary{background:linear-gradient(135deg,#ffb678,#ef8548);border:0;color:#29170b;font-weight:800;border-radius:11px;padding:10px 15px;box-shadow:0 8px 24px #ed87472d}.icon-btn{width:38px;height:38px;border:1px solid var(--line);background:#121821;border-radius:11px;color:#bac5d1;display:grid;place-items:center}.icon-btn:hover,.folder:hover,.thread:hover{background:#1a2430}
.layout{flex:1;min-height:0;display:grid;grid-template-columns:220px 365px minmax(0,1fr);gap:0}
.sidebar{border-right:1px solid var(--line);padding:20px 14px;background:rgba(13,18,25,.78);min-width:0}.section-label{font-size:9px;letter-spacing:.18em;color:#667486;text-transform:uppercase;padding:0 11px;margin:12px 0 9px;font-weight:800}.account-card{border:1px solid var(--line);background:linear-gradient(140deg,#171e28,#11171e);padding:13px;border-radius:14px;margin-bottom:22px}.account-kicker{font-size:9px;color:var(--muted);letter-spacing:.14em;text-transform:uppercase}.account-address{font-size:12px;font-weight:700;margin-top:7px;overflow-wrap:anywhere}.account-sub{font-size:10px;color:#8794a3;margin-top:5px}
.folder{display:flex;align-items:center;gap:11px;width:100%;border:0;background:transparent;border-radius:10px;padding:10px 11px;color:#9eabba;text-align:left;font-size:12px;margin:2px 0}.folder.active{background:#202936;color:#fff;box-shadow:inset 2px 0 #ff9e58}.folder .count{margin-left:auto;color:#8290a0;font-size:10px}
.sidebar-foot{margin-top:30px;padding:12px;border-top:1px solid var(--line);font-size:10px;line-height:1.65;color:#738091}.connection{display:inline-flex;align-items:center;gap:6px;color:#a7d9bc}.dot{width:6px;height:6px;border-radius:50%;background:var(--green);box-shadow:0 0 10px #76d7a455}
.list-pane{border-right:1px solid var(--line);display:flex;flex-direction:column;min-width:0;background:#0c1118}.list-head{padding:19px 18px 14px;border-bottom:1px solid var(--line)}.list-title-row{display:flex;align-items:center;justify-content:space-between}.list-title{font-size:19px;font-weight:750;letter-spacing:-.035em}.list-meta{font-size:10px;color:var(--muted);margin-top:5px}.filter-row{display:flex;gap:6px;margin-top:15px}.filter{font-size:10px;border:1px solid var(--line);border-radius:999px;padding:6px 10px;background:transparent;color:#96a4b3}.filter.active{background:#202a36;border-color:#394a5d;color:#f1f5f9}
.thread-list{overflow:auto;min-height:0;padding:7px}.thread{width:100%;text-align:left;border:1px solid transparent;background:transparent;border-radius:12px;padding:13px 12px;margin:2px 0;display:block}.thread.selected{background:#18222d;border-color:#2c3b4c}.thread-top{display:flex;align-items:center;gap:7px}.thread-sender{font-size:12px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.thread-date{font-size:9px;color:#8290a0;white-space:nowrap}.thread-subject{font-size:11px;color:#d6dee7;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.thread-preview{font-size:10px;color:#8492a2;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.unread-dot{width:6px;height:6px;background:var(--blue);border-radius:50%;flex:none}.thread-bottom{display:flex;align-items:center;gap:7px;margin-top:9px}.tag{font-size:9px;border:1px solid #2b3845;padding:3px 6px;border-radius:5px;color:#96a4b2}.empty{padding:35px 20px;text-align:center;color:#8794a3;font-size:12px;line-height:1.6}.reader{min-width:0;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(145deg,#0e141b,#0a0e14)}.reader-empty{margin:auto;text-align:center;max-width:330px;padding:25px}.empty-mark{width:54px;height:54px;border:1px solid #334151;background:#17212c;border-radius:17px;display:grid;place-items:center;margin:0 auto 18px;color:#ffb17a;font-size:22px}.reader-empty h2{font-size:17px;margin:0 0 7px}.reader-empty p{font-size:12px;color:#8997a7;line-height:1.7;margin:0}
.reader-head{padding:19px 24px;border-bottom:1px solid var(--line);display:flex;align-items:flex-start;gap:15px}.reader-title-wrap{min-width:0;flex:1}.reader-subject{font-size:17px;font-weight:760;letter-spacing:-.025em;line-height:1.35;overflow-wrap:anywhere}.reader-from{font-size:11px;color:#95a3b2;margin-top:7px}.reader-tools{display:flex;gap:7px;flex:none}.message-scroll{overflow:auto;min-height:0;flex:1;padding:21px 24px}.message{max-width:900px;margin:0 auto 15px;border:1px solid var(--line);border-radius:13px;background:#111821;overflow:hidden}.message-head{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid #222d38}.avatar{width:29px;height:29px;border-radius:9px;background:#26394b;display:grid;place-items:center;color:#a8cbf7;font-size:11px;font-weight:800;flex:none}.message-ident{min-width:0;flex:1}.message-name{font-size:11px;font-weight:750}.message-address{font-size:10px;color:#8c9aaa;margin-top:3px;overflow-wrap:anywhere}.message-time{font-size:9px;color:#778596;white-space:nowrap}.message-body{padding:18px 18px 20px;font-size:12px;line-height:1.75;color:#dce4ec;overflow-wrap:anywhere}.message-body pre{font:inherit;white-space:pre-wrap;margin:0}.message-body iframe{width:100%;min-height:240px;border:0;background:#fff;border-radius:6px;color:#111}
.reply-box{flex:none;border-top:1px solid var(--line);padding:15px 24px 18px;background:#0d131a}.reply-inner{max-width:900px;margin:0 auto;border:1px solid #2a3542;border-radius:13px;background:#111821;padding:12px}.reply-to{font-size:10px;color:#8998a8;margin:0 0 8px 3px}.reply-box textarea{display:block;resize:vertical;min-height:62px;max-height:180px;width:100%;border:0;outline:0;background:transparent;color:var(--text);font-size:12px;line-height:1.6;padding:4px}.reply-actions{display:flex;justify-content:space-between;align-items:center;margin-top:8px}.hint{font-size:9px;color:#758394}.send-btn{background:#e98b4d;color:#24160d;border:0;border-radius:9px;padding:8px 14px;font-size:11px;font-weight:800}.send-btn:disabled{opacity:.45;cursor:not-allowed}
.modal-backdrop{position:fixed;inset:0;background:#030609bb;backdrop-filter:blur(7px);z-index:5;display:none;align-items:center;justify-content:center;padding:18px}.modal-backdrop.open{display:flex}.modal{width:min(650px,100%);border:1px solid #344252;background:#121a24;border-radius:18px;box-shadow:0 30px 90px #000a;overflow:hidden}.modal-head{padding:17px 20px;border-bottom:1px solid var(--line);display:flex;align-items:center}.modal-head strong{font-size:14px}.modal-head button{margin-left:auto}.compose{padding:18px 20px}.compose input,.compose textarea{width:100%;background:#0c1219;border:1px solid #2a3542;border-radius:9px;color:var(--text);outline:0;padding:11px 12px;font-size:12px;margin-bottom:10px}.compose textarea{min-height:210px;resize:vertical;line-height:1.6}.compose input:focus,.compose textarea:focus{border-color:#58718d}.compose-foot{display:flex;align-items:center;justify-content:space-between}.toast{position:fixed;bottom:20px;right:20px;z-index:10;background:#1a2632;border:1px solid #3a4a5a;color:#eaf1f7;padding:12px 16px;border-radius:11px;box-shadow:0 12px 35px #0008;font-size:12px;display:none;max-width:min(420px,calc(100vw - 40px))}
.mobile-back{display:none}.loading{padding:30px;text-align:center;color:#8d9bab;font-size:11px}
@media(max-width:980px){.layout{grid-template-columns:190px 330px minmax(0,1fr)}.brand{min-width:180px}}
@media(max-width:760px){.topbar{height:60px;padding:0 13px;gap:10px}.brand{min-width:0}.brand-title{font-size:12px}.brand-sub{font-size:8px}.search{max-width:none}.search input{height:36px}.pill{display:none}.layout{display:block;position:relative;overflow:hidden}.sidebar{display:none}.list-pane,.reader{position:absolute;inset:0;width:100%;height:100%;border:0}.reader{display:none}.layout.show-reader .list-pane{display:none}.layout.show-reader .reader{display:flex}.list-head{padding:14px}.list-title{font-size:17px}.reader-head{padding:13px 14px}.message-scroll{padding:12px}.reply-box{padding:10px}.mobile-back{display:grid}.reader-tools .hide-mobile{display:none}.top-actions{gap:6px}.icon-btn{width:34px;height:34px}.primary{padding:9px 11px;font-size:11px}}
@media(min-width:761px){.reader-tools .mobile-back{display:none}}

/* SONALIT MAIL / AURORA SYSTEM */
:root{--bg:#070a11;--panel:#0e1521;--panel-hi:#141f2e;--line:rgba(177,205,235,.13);--muted:#8c9bb0;--text:#f2f6fc;--accent:#ffad68;--electric:#8ee6ff;--violet:#b79bff;--mint:#81f0cb}
html,body{background:#070a11}
body{background:radial-gradient(ellipse at 10% 0%,rgba(54,115,163,.24),transparent 40%),radial-gradient(ellipse at 92% 18%,rgba(156,111,222,.16),transparent 34%),radial-gradient(ellipse at 52% 110%,rgba(225,131,75,.10),transparent 46%),#070a11}
.app{position:relative;isolation:isolate;background:transparent;overflow:hidden}
.app:before{content:"";position:fixed;inset:-35%;z-index:-2;pointer-events:none;background:conic-gradient(from 40deg at 45% 45%,transparent 0 19%,rgba(90,180,220,.055) 23%,transparent 29% 47%,rgba(176,135,255,.05) 52%,transparent 61%);filter:blur(50px);animation:nebulaDrift 34s linear infinite}
.app:after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.24;background-image:linear-gradient(rgba(190,220,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(190,220,255,.035) 1px,transparent 1px);background-size:52px 52px;mask-image:linear-gradient(to bottom,#000,transparent 92%)}
@keyframes nebulaDrift{0%{transform:translate3d(-2%,1%,0) rotate(0deg) scale(1)}50%{transform:translate3d(2%,-1%,0) rotate(180deg) scale(1.08)}100%{transform:translate3d(-2%,1%,0) rotate(360deg) scale(1)}}
@keyframes signalBreath{0%,100%{box-shadow:0 0 0 0 rgba(129,240,203,.14),0 0 16px rgba(129,240,203,.18)}50%{box-shadow:0 0 0 6px rgba(129,240,203,0),0 0 25px rgba(129,240,203,.34)}}
@keyframes riseIn{from{opacity:0;transform:translateY(11px) scale(.992)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes orbitSpin{to{transform:rotate(360deg)}}
@keyframes shimmerSweep{0%{transform:translateX(-140%)}100%{transform:translateX(150%)}}
.topbar{position:relative;height:76px;padding:0 clamp(14px,3vw,34px);gap:20px;border-bottom:1px solid rgba(180,210,240,.12);background:rgba(7,11,18,.72);backdrop-filter:blur(26px) saturate(155%);-webkit-backdrop-filter:blur(26px) saturate(155%)}
.topbar:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:linear-gradient(90deg,transparent,rgba(111,214,255,.42),rgba(255,177,115,.35),transparent);opacity:.62}
.brand{gap:13px;min-width:236px}
.brand-mark{position:relative;width:43px;height:43px;border-radius:15px;background:linear-gradient(145deg,#ffe0ae,#ed9053 70%,#b95c46);color:#27160e;font-size:23px;box-shadow:0 8px 30px rgba(229,137,80,.25),inset 0 1px rgba(255,255,255,.65);isolation:isolate}
.brand-mark:before{content:"";position:absolute;inset:-5px;border:1px solid rgba(142,230,255,.34);border-radius:18px;transform:rotate(18deg);z-index:-1;animation:orbitSpin 18s linear infinite}
.brand-mark:after{content:"";position:absolute;inset:6px;border:1px solid rgba(255,255,255,.28);border-radius:10px;transform:rotate(-20deg);pointer-events:none}
.brand-title{font-size:13px;letter-spacing:.19em}
.brand-sub{font-size:9px;letter-spacing:.22em;color:#91a3b8}
.search{max-width:520px}
.search input{height:43px;border-radius:14px;border-color:rgba(170,204,235,.16);background:rgba(15,24,36,.78);transition:border-color .2s,box-shadow .2s,background .2s}
.search input:focus{border-color:rgba(142,230,255,.55);box-shadow:0 0 0 4px rgba(88,183,225,.10),0 0 25px rgba(88,183,225,.08);background:#101c2a}
.icon-btn{border-color:rgba(170,204,235,.18);background:rgba(17,27,41,.82);transition:transform .2s,border-color .2s,background .2s,box-shadow .2s}
.icon-btn:hover{transform:translateY(-2px);border-color:rgba(142,230,255,.42);background:#1a2a3c;box-shadow:0 8px 22px rgba(0,0,0,.22)}
.primary{position:relative;overflow:hidden;border-radius:13px;background:linear-gradient(120deg,#ffd09a,#ffa35f 55%,#e98156);box-shadow:0 8px 25px rgba(232,133,73,.22),inset 0 1px rgba(255,255,255,.58);transition:transform .2s,box-shadow .2s}
.primary:after{content:"";position:absolute;top:-40%;bottom:-40%;left:0;width:28%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:translateX(-140%) skewX(-20deg);animation:shimmerSweep 5s ease-in-out infinite}
.primary:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(232,133,73,.32),inset 0 1px rgba(255,255,255,.65)}
.pill#status{border-color:rgba(129,240,203,.2);background:rgba(49,127,105,.10);color:#b0e6d6}
.layout{grid-template-columns:236px 390px minmax(0,1fr)}
.sidebar{padding:22px 15px;border-right-color:rgba(180,210,240,.11);background:rgba(8,13,21,.54);backdrop-filter:blur(24px)}
.account-card{position:relative;overflow:hidden;border-radius:17px;border-color:rgba(180,210,240,.16);background:linear-gradient(145deg,rgba(31,47,67,.88),rgba(13,22,34,.88));box-shadow:0 15px 35px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.05)}
.account-card:after{content:"";position:absolute;width:150px;height:150px;top:-95px;right:-62px;border-radius:50%;background:radial-gradient(circle,rgba(142,230,255,.25),transparent 70%);pointer-events:none}
.account-kicker{color:#96aac0;letter-spacing:.18em}
.account-address{font-size:13px;letter-spacing:.01em}
.account-sub{font-size:10px}
.section-label{color:#7189a3;letter-spacing:.2em}
.folder{min-height:42px;border:1px solid transparent;transition:background .2s,border-color .2s,color .2s,transform .2s}
.folder:hover{transform:translateX(2px);border-color:rgba(142,230,255,.12);background:rgba(142,230,255,.05)}
.folder.active{border-color:rgba(255,173,104,.16);background:linear-gradient(90deg,rgba(255,173,104,.12),rgba(142,230,255,.035));box-shadow:inset 2px 0 #ffad68,0 5px 18px rgba(0,0,0,.12);color:#f4f6fb}
.connection{color:#b0ead8}.dot{animation:signalBreath 2.5s ease-in-out infinite}
.list-pane{border-right-color:rgba(180,210,240,.11);background:rgba(8,13,21,.42);backdrop-filter:blur(22px)}
.list-head{position:relative;padding:23px 20px 18px;border-bottom-color:rgba(180,210,240,.12);background:linear-gradient(180deg,rgba(22,34,50,.56),rgba(11,17,27,.2))}
.list-head:before{content:"";position:absolute;top:0;left:20px;right:20px;height:1px;background:linear-gradient(90deg,rgba(142,230,255,.45),rgba(183,155,255,.2),transparent)}
.list-title{font-size:21px;letter-spacing:-.045em}
.list-meta{color:#98aabd;font-size:11px;letter-spacing:.01em}
.filter-row{gap:8px}
.filter{padding:8px 13px;border-color:rgba(173,202,230,.12);background:rgba(255,255,255,.025);transition:all .18s}
.filter:hover{border-color:rgba(142,230,255,.32);color:#dff7ff}
.filter.active{border-color:rgba(142,230,255,.26);background:rgba(91,164,204,.14);color:#dff7ff;box-shadow:inset 0 1px rgba(255,255,255,.05)}
.thread-list{padding:10px 9px 24px}
.thread{position:relative;overflow:hidden;margin:5px 0;padding:16px 14px;border:1px solid rgba(173,202,230,.075);border-radius:15px;background:linear-gradient(140deg,rgba(21,33,49,.74),rgba(12,19,29,.72));box-shadow:inset 0 1px rgba(255,255,255,.025);transition:transform .2s,border-color .2s,background .2s,box-shadow .2s;animation:riseIn .35s both}
.thread:nth-child(2){animation-delay:35ms}.thread:nth-child(3){animation-delay:70ms}.thread:nth-child(4){animation-delay:105ms}.thread:nth-child(5){animation-delay:140ms}
.thread:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 0 62%,rgba(142,230,255,.035) 78%,transparent 92%);opacity:0;transition:opacity .2s}
.thread:hover{transform:translateY(-2px);border-color:rgba(142,230,255,.23);background:linear-gradient(140deg,rgba(26,43,61,.92),rgba(14,24,37,.9));box-shadow:0 12px 26px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.05)}
.thread:hover:after{opacity:1}
.thread.selected{border-color:rgba(142,230,255,.33);background:linear-gradient(140deg,rgba(30,55,75,.92),rgba(15,27,41,.94));box-shadow:0 0 0 1px rgba(142,230,255,.07),0 12px 28px rgba(0,0,0,.2)}
.thread-sender{font-size:12px;color:#eef5ff}.thread-subject{font-size:12px;color:#d7e3f0}.thread-preview{color:#8fa2b8;font-size:10px}
.unread-dot{box-shadow:0 0 10px rgba(142,230,255,.7);animation:signalBreath 2s infinite}
.tag{border-color:rgba(142,230,255,.16);background:rgba(142,230,255,.045);color:#a7d9e8}
.reader{background:radial-gradient(ellipse at 80% 0%,rgba(84,125,169,.10),transparent 52%),linear-gradient(150deg,rgba(14,22,33,.84),rgba(7,11,18,.72))}
.reader-empty{animation:riseIn .5s both}
.empty-mark{position:relative;color:#ffba82;border-color:rgba(142,230,255,.18);background:linear-gradient(145deg,rgba(142,230,255,.10),rgba(183,155,255,.08));box-shadow:0 15px 40px rgba(0,0,0,.2)}
.empty-mark:after{content:"";position:absolute;inset:-8px;border:1px solid rgba(142,230,255,.18);border-radius:21px;transform:rotate(18deg);animation:orbitSpin 24s linear infinite}
.reader-head{background:rgba(15,24,36,.64);backdrop-filter:blur(20px);border-color:rgba(180,210,240,.12)}
.message{border-color:rgba(173,202,230,.12);border-radius:16px;background:linear-gradient(145deg,rgba(22,34,50,.85),rgba(12,20,31,.9));box-shadow:0 13px 35px rgba(0,0,0,.16),inset 0 1px rgba(255,255,255,.035);animation:riseIn .35s both}
.message-head{border-color:rgba(180,210,240,.10)}
.avatar{background:linear-gradient(140deg,#294b61,#392e55);color:#d2f3ff}
.message-body{color:#dce8f5}
.reply-box{background:rgba(9,15,24,.78);backdrop-filter:blur(24px);border-color:rgba(180,210,240,.12)}
.reply-inner{border-color:rgba(142,230,255,.14);background:linear-gradient(140deg,rgba(21,34,50,.88),rgba(11,19,29,.94));box-shadow:0 12px 32px rgba(0,0,0,.14)}
.reply-box textarea{font-size:13px}
.send-btn{background:linear-gradient(120deg,#ffd09a,#f29a5d 58%,#dc7952);box-shadow:0 7px 20px rgba(232,133,73,.16);transition:transform .2s,box-shadow .2s}
.send-btn:hover{transform:translateY(-2px);box-shadow:0 11px 25px rgba(232,133,73,.26)}
.modal-backdrop{backdrop-filter:blur(12px);background:rgba(2,6,12,.78)}
.modal{border-color:rgba(142,230,255,.2);background:linear-gradient(145deg,rgba(18,31,47,.97),rgba(9,16,26,.98));box-shadow:0 30px 100px rgba(0,0,0,.55),0 0 50px rgba(88,160,204,.06);animation:riseIn .24s both}
.modal-head{border-color:rgba(180,210,240,.12)}
.compose input,.compose textarea{border-color:rgba(173,202,230,.14);background:rgba(7,13,21,.72);transition:border-color .2s,box-shadow .2s}
.compose input:focus,.compose textarea:focus{border-color:rgba(142,230,255,.5);box-shadow:0 0 0 3px rgba(142,230,255,.08)}
.toast{border-color:rgba(142,230,255,.23);background:rgba(17,31,46,.96);backdrop-filter:blur(20px);box-shadow:0 15px 40px rgba(0,0,0,.32)}
.loading{color:#a8bbd0}
.loading:before{content:"";display:inline-block;width:10px;height:10px;margin-right:9px;border-radius:50%;border:1px solid rgba(142,230,255,.3);border-top-color:var(--electric);vertical-align:-1px;animation:orbitSpin .8s linear infinite}
.mobile-mailboxes,.mobile-folders{display:none}
@media(max-width:760px){
 .topbar{height:65px;padding:0 11px;gap:7px}
 .brand{min-width:0;max-width:46%;flex:0 1 auto;gap:8px}.brand-sub{display:none}.brand-title{font-size:11px;letter-spacing:.13em;white-space:nowrap}
 .search{margin-left:auto;flex:0 0 34px;width:34px;max-width:34px}.search input{width:34px;padding-left:29px}.search span{left:9px}
 .primary{padding:9px 10px;font-size:10px}
 .brand{gap:11px}.brand-mark{width:39px;height:39px;flex-basis:39px;border-radius:14px;font-size:21px}
 .brand-title{font-size:12px;letter-spacing:.16em}.brand-sub{font-size:8px;letter-spacing:.18em}
 .search{flex:0 0 38px;width:38px;max-width:38px}.search input{width:38px;padding:0 7px 0 32px;opacity:.8}.search span{left:11px}
 .top-actions{gap:6px}.icon-btn{width:35px;height:35px}.primary{padding:10px 12px;font-size:11px}
 .list-head{padding:16px 14px 13px}.list-title{font-size:20px}.list-meta{font-size:10px;margin-top:6px}
 .mobile-mailboxes{display:flex;gap:7px;overflow-x:auto;margin:14px 0 0;padding:1px 1px 5px;scrollbar-width:none}
 .mobile-mailboxes::-webkit-scrollbar,.mobile-folders::-webkit-scrollbar{display:none}
 .mobile-mailbox{flex:0 0 auto;min-height:35px;padding:8px 12px;border:1px solid rgba(173,202,230,.13);border-radius:11px;background:rgba(255,255,255,.025);color:#9eafc3;font-size:10px;font-weight:750;letter-spacing:.02em;transition:all .18s}
 .mobile-mailbox.active{border-color:rgba(255,173,104,.34);background:linear-gradient(120deg,rgba(255,173,104,.16),rgba(142,230,255,.06));color:#fff0e2;box-shadow:inset 0 1px rgba(255,255,255,.05),0 5px 16px rgba(0,0,0,.16)}
 .mobile-folders{display:flex;gap:6px;overflow-x:auto;margin:4px 0 0;padding:1px 1px 3px;scrollbar-width:none}
 .mobile-folder{flex:0 0 auto;min-height:31px;padding:6px 10px;border:1px solid transparent;border-radius:999px;background:transparent;color:#8293a8;font-size:10px;font-weight:650;transition:all .18s}
 .mobile-folder.active{border-color:rgba(142,230,255,.22);background:rgba(91,164,204,.12);color:#dff7ff}
 .filter-row{margin-top:11px}.filter{padding:7px 11px;font-size:10px}
 .thread-list{padding:8px 8px 20px}.thread{padding:14px 12px;border-radius:14px;margin:5px 0}
 .thread-sender{font-size:12px}.thread-subject{font-size:11px}
 .layout{background:transparent}
 .reader-head{padding:14px 13px}.message-scroll{padding:12px 10px}
 .message{border-radius:14px;margin-bottom:11px}.message-body{padding:15px;font-size:12px}
 .reply-box{padding:10px 9px calc(10px + env(safe-area-inset-bottom))}
 .reply-inner{padding:11px}.reply-box textarea{min-height:72px}
 .reader-empty{padding:20px}
}
@media(min-width:761px){.mobile-mailboxes,.mobile-folders{display:none}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}

/* SONALIT MAIL — CHROME ROUTE / SIGNAL IDENTITY */
.brand{min-width:238px;gap:12px}
.brand-mark{position:relative;display:grid;place-items:center;width:64px;height:54px;flex:0 0 64px;border:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible}
.brand-mark:before{content:"";position:absolute;inset:5px -2px;border-radius:50%;background:radial-gradient(ellipse,rgba(72,170,228,.16),rgba(255,137,46,.07) 48%,transparent 73%);filter:blur(9px);animation:brandHalo 4.8s ease-in-out infinite}
.brand-mark:after{content:"";position:absolute;inset:-3px 1px;border:1px solid rgba(142,230,255,.17);border-left-color:rgba(255,169,76,.5);border-right-color:transparent;border-radius:50%;transform:rotate(-18deg);animation:brandOrbit 13s linear infinite}
.brand-sigil{position:relative;z-index:1;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 10px rgba(0,0,0,.34))}
.orbit-system{transform-origin:120px 98px;animation:orbitPrecession 22s linear infinite}
.orbit-chrome{stroke-dasharray:205 40;stroke-dashoffset:0;animation:chromeOrbit 11s linear infinite}
.orbit-fire{stroke-dasharray:94 175;stroke-dashoffset:0;animation:emberOrbit 4.8s ease-in-out infinite}
.orbit-glint{stroke-dasharray:22 170;animation:glintTrace 4.4s ease-in-out infinite}
.s-metal{transform-origin:120px 100px;animation:metalBreath 6.4s ease-in-out infinite}
.s-highlight{stroke-dasharray:28 180;stroke-dashoffset:180;animation:chromeSweep 5.2s cubic-bezier(.45,0,.2,1) infinite}
.signal-path{stroke-dasharray:9 12;stroke-dashoffset:42;animation:signalRoute 2.7s linear infinite}
.signal-core{transform-box:fill-box;transform-origin:center;animation:signalCore 2.1s cubic-bezier(.2,.8,.25,1) infinite}
.signal-spark{animation:sparkFlash 2.1s ease-in-out infinite}
.mail-capsule{transform-box:view-box;transform-origin:190px 107px;animation:mailDock 5.6s cubic-bezier(.2,.8,.2,1) infinite}
.mail-flap{stroke-dasharray:44;stroke-dashoffset:44;animation:mailDraw 3.8s ease-in-out infinite}
.brand-copy{display:flex;flex-direction:column;gap:4px;min-width:0}
.brand-title{font-size:14px;font-weight:900;letter-spacing:.19em;line-height:1;color:#f4f7fb;white-space:nowrap;text-shadow:0 1px 0 rgba(255,255,255,.06)}
.brand-title span{color:#ffad68;text-shadow:0 0 16px rgba(255,151,57,.35)}
.brand-sub{margin:0;color:#8398b0;font-size:8px;letter-spacing:.21em;white-space:nowrap}
.empty-brand{display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;width:min(100%,360px);padding:0 0 19px;margin:0 auto 22px;isolation:isolate}
.empty-brand:before{content:"";position:absolute;z-index:-1;inset:5% 14% 22%;background:radial-gradient(ellipse,rgba(80,155,206,.14),rgba(255,151,57,.08) 42%,transparent 72%);filter:blur(24px);animation:brandHalo 5.4s ease-in-out infinite}
.empty-brand:after{content:"";position:absolute;z-index:-1;inset:0 5% 16%;border:1px solid rgba(142,230,255,.09);border-radius:48%;transform:rotate(-8deg);mask-image:linear-gradient(90deg,transparent,#000 20%,#000 80%,transparent);animation:brandOrbit 28s linear infinite}
.empty-mark{position:relative;display:grid;place-items:center;width:226px;height:184px;margin:0;border:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible}
.empty-mark:after{content:"";position:absolute;inset:7px 10px;border:1px solid rgba(255,164,84,.12);border-right-color:transparent;border-bottom-color:rgba(142,230,255,.15);border-radius:50%;transform:rotate(22deg);animation:brandOrbit 17s linear infinite reverse}
.empty-mark .brand-sigil{width:100%;height:100%;filter:drop-shadow(0 11px 20px rgba(0,0,0,.35))}
.empty-wordmark{display:flex;align-items:baseline;gap:13px;margin-top:-5px;color:#eef4fb;font-size:24px;font-weight:950;letter-spacing:.29em;text-shadow:0 3px 16px rgba(0,0,0,.35)}
.empty-wordmark span{color:#ffad68;letter-spacing:.36em;font-size:13px}
.empty-rule{display:flex;align-items:center;gap:9px;margin-top:11px;color:#8298b2;font-size:8px;letter-spacing:.26em}
.empty-rule i{display:block;width:34px;height:1px;background:linear-gradient(90deg,transparent,#ff9f53)}
.empty-rule i:last-child{transform:scaleX(-1)}
.reader-empty{position:relative;animation:riseIn .65s cubic-bezier(.16,.8,.24,1) both}
.reader-empty h2{margin-top:0;letter-spacing:-.045em;font-weight:740}
.reader-empty p{max-width:360px;line-height:1.8;color:#91a3b8}
.hero-foot{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:20px;color:#70869d;font-size:8px;font-weight:800;letter-spacing:.18em}
.hero-signal{width:6px;height:6px;border-radius:50%;background:#ffad68;box-shadow:0 0 12px #ffad68;animation:signalCore 1.8s ease-in-out infinite}
@keyframes brandHalo{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
@keyframes brandOrbit{to{transform:rotate(342deg)}}
@keyframes orbitPrecession{to{transform:rotate(360deg)}}
@keyframes chromeOrbit{to{stroke-dashoffset:-245}}
@keyframes emberOrbit{0%,100%{stroke-dashoffset:0;opacity:.72}50%{stroke-dashoffset:-135;opacity:1}}
@keyframes glintTrace{0%,18%{stroke-dashoffset:190;opacity:0}48%{opacity:.95}78%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes metalBreath{0%,100%{filter:brightness(.96) drop-shadow(0 0 2px rgba(142,230,255,.08))}50%{filter:brightness(1.15) drop-shadow(0 0 7px rgba(142,230,255,.2))}}
@keyframes chromeSweep{0%,20%{stroke-dashoffset:180;opacity:0}48%{opacity:.9}78%,100%{stroke-dashoffset:-22;opacity:0}}
@keyframes signalRoute{to{stroke-dashoffset:-126}}
@keyframes signalCore{0%,100%{opacity:.78;transform:scale(.82)}50%{opacity:1;transform:scale(1.3)}}
@keyframes sparkFlash{0%,36%,72%,100%{opacity:.25}45%,63%{opacity:1}}
@keyframes mailDock{0%,100%{transform:translateY(0) rotate(0)}42%{transform:translateY(-2px) rotate(-1.2deg)}55%{transform:translateY(0) rotate(0)}}
@keyframes mailDraw{0%,20%{stroke-dashoffset:44;opacity:.4}55%,100%{stroke-dashoffset:0;opacity:1}}
@media(max-width:760px){
 .brand{min-width:0;gap:7px}.brand-mark{width:49px;height:43px;flex-basis:49px}
 .brand-title{font-size:11px;letter-spacing:.15em}.brand-sub{font-size:7px;letter-spacing:.14em}
 .empty-mark{width:190px;height:156px}.empty-wordmark{font-size:19px;gap:9px}.empty-wordmark span{font-size:11px}.empty-rule{font-size:7px;letter-spacing:.16em}
 .hero-foot{font-size:7px;letter-spacing:.12em}
}
@media(prefers-reduced-motion:reduce){
 .brand-mark:before,.brand-mark:after,.brand-sigil,.orbit-system,.orbit-chrome,.orbit-fire,.orbit-glint,.s-metal,.s-highlight,.signal-path,.signal-core,.signal-spark,.mail-capsule,.mail-flap,.empty-brand:before,.empty-brand:after,.empty-mark:after,.hero-signal{animation:none!important;transition:none!important}
}
</style>
</head>
<body><div class="app">
<header class="topbar">
 <div class="brand" aria-label="Sonalit Mail"><div class="brand-mark"><svg class="sonalit-sigil header-sigil" viewBox="0 0 240 200" role="img" aria-label="Sonalit Mail emblem" focusable="false">
 <defs>
  <linearGradient id="metal-head" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9fcff"/><stop offset=".16" stop-color="#6e7784"/><stop offset=".31" stop-color="#f4f8fc"/><stop offset=".48" stop-color="#8793a2"/><stop offset=".65" stop-color="#ffffff"/><stop offset=".82" stop-color="#87919e"/><stop offset="1" stop-color="#e7edf4"/></linearGradient>
  <linearGradient id="edge-head" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#6c7a8b"/><stop offset=".7" stop-color="#e9f2ff"/><stop offset="1" stop-color="#647284"/></linearGradient>
  <linearGradient id="ember-head" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6a21"/><stop offset=".42" stop-color="#ffe0a0"/><stop offset=".7" stop-color="#ff9b18"/><stop offset="1" stop-color="#ff5d1f"/></linearGradient>
  <linearGradient id="glass-head" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#304254"/><stop offset=".48" stop-color="#101a28"/><stop offset="1" stop-color="#060a10"/></linearGradient>
  <filter id="metal-glow-head" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="ember-glow-head" x="-90%" y="-90%" width="280%" height="280%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 </defs>
 <g class="orbit-system">
  <ellipse class="orbit-chrome" cx="120" cy="98" rx="91" ry="81" fill="none" stroke="url(#edge-head)" stroke-width="3.2" stroke-linecap="round" transform="rotate(-22 120 98)"/>
  <path class="orbit-fire" d="M48 147 A86 79 0 0 0 191 145" fill="none" stroke="url(#ember-head)" stroke-width="4.5" stroke-linecap="round" filter="url(#ember-glow-head)"/>
  <path class="orbit-glint" d="M154 25 A91 81 0 0 1 204 57" fill="none" stroke="#ffb33f" stroke-width="3" stroke-linecap="round"/>
 </g>
 <path class="s-metal" d="M211 39H108C65 39 38 59 38 85c0 20 14 31 44 40l56 18c13 4 19 8 19 14 0 7-8 11-24 11H29l20-21h71c9 0 14-2 14-6 0-3-4-5-13-8l-48-15C42 108 27 95 27 76c0-30 31-51 75-51h130z" fill="url(#metal-head)" stroke="url(#edge-head)" stroke-width="1.8" stroke-linejoin="round" filter="url(#metal-glow-head)"/>
 <path class="s-highlight" d="M104 44H202M48 163h79" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity=".76"/>
 <path class="signal-path" d="M69 86c16-15 32-11 48-2l50 25" fill="none" stroke="url(#ember-head)" stroke-width="4.6" stroke-linecap="round" filter="url(#ember-glow-head)"/>
 <circle class="signal-core" cx="116" cy="85" r="6.2" fill="#ffac22" stroke="#fff0b3" stroke-width="1.7" filter="url(#ember-glow-head)"/>
 <circle class="signal-spark" cx="116" cy="85" r="2.2" fill="#fff7cf"/>
 <g class="mail-capsule" transform="translate(169 91)">
  <rect x="0" y="0" width="43" height="33" rx="6.5" fill="url(#glass-head)" stroke="url(#ember-head)" stroke-width="2.2" filter="url(#ember-glow-head)"/>
  <path class="mail-flap" d="M4 6.5 21.5 20 39 6.5" fill="none" stroke="#fff2d5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M4.5 26 15 16.8M38.5 26 28 16.8" fill="none" stroke="#ff9b2d" stroke-width="1.5" opacity=".95"/>
 </g>
 </svg></div><div class="brand-copy"><div class="brand-title">SONALIT <span>MAIL</span></div><div class="brand-sub">SECURE COMMUNICATIONS</div></div></div>
 <div class="search"><span>⌕</span><input id="search" type="search" placeholder="Search loaded conversations…" autocomplete="off"></div>
 <div class="top-actions"><span class="pill" id="status">SECURE SESSION</span><button class="icon-btn" id="refresh" title="Refresh">↻</button><button class="primary" id="compose">＋ Compose</button></div>
</header>
<main class="layout" id="layout">
<aside class="sidebar">
 <div class="account-card"><div class="account-kicker">Connected mailbox</div><div class="account-address" id="account-address">ops@sonalit.com</div><div class="account-sub">Sonalit workspace · Resend Inbox</div></div>
 <div class="section-label">Workspace</div>
 <button class="folder active" data-mailbox="ops"><span>◈</span> Operations <span class="count" id="ops-count"></span></button>
 <button class="folder" data-mailbox="support"><span>◇</span> Support <span class="count" id="support-count"></span></button>
 <div class="section-label" style="margin-top:27px">Folders</div>
 <button class="folder active" data-folder="inbox"><span>▤</span> Inbox <span class="count" id="inbox-count"></span></button>
 <button class="folder" data-folder="sent"><span>↗</span> Sent</button>
 <button class="folder" data-folder="archive"><span>⌑</span> Archive</button>
 <button class="folder" data-folder="spam"><span>⊘</span> Spam</button>
 <button class="folder" data-folder="trash"><span>⌫</span> Trash</button>
 <div class="sidebar-foot"><div class="connection"><span class="dot"></span> Connected securely</div><div>Messages are fetched live from Resend. Sonalit Mail does not store mailbox content locally.</div></div>
</aside>
<section class="list-pane">
 <div class="list-head"><div class="list-title-row"><div class="list-title" id="folder-title">Inbox</div><span class="pill" id="thread-count">—</span></div><div class="list-meta" id="list-meta">Operations · ops@sonalit.com</div><div class="filter-row"><button class="filter active" data-filter="all">All mail</button><button class="filter" data-filter="unread">Unread</button></div><div class="mobile-mailboxes" aria-label="Choose mailbox"><button class="mobile-mailbox active" data-mailbox="ops">◈ Operations</button><button class="mobile-mailbox" data-mailbox="support">◇ Support</button></div><div class="mobile-folders" aria-label="Choose folder"><button class="mobile-folder active" data-folder="inbox">Inbox</button><button class="mobile-folder" data-folder="sent">Sent</button><button class="mobile-folder" data-folder="archive">Archive</button><button class="mobile-folder" data-folder="spam">Spam</button><button class="mobile-folder" data-folder="trash">Trash</button></div></div>
 <div class="thread-list" id="thread-list"><div class="loading">Loading secure mailbox…</div></div>
</section>
<section class="reader" id="reader">
 <div class="reader-empty"><div class="empty-brand"><div class="empty-mark"><svg class="sonalit-sigil hero-sigil" viewBox="0 0 240 200" role="img" aria-label="Sonalit Mail emblem" focusable="false">
 <defs>
  <linearGradient id="metal-hero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9fcff"/><stop offset=".16" stop-color="#6e7784"/><stop offset=".31" stop-color="#f4f8fc"/><stop offset=".48" stop-color="#8793a2"/><stop offset=".65" stop-color="#ffffff"/><stop offset=".82" stop-color="#87919e"/><stop offset="1" stop-color="#e7edf4"/></linearGradient>
  <linearGradient id="edge-hero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#6c7a8b"/><stop offset=".7" stop-color="#e9f2ff"/><stop offset="1" stop-color="#647284"/></linearGradient>
  <linearGradient id="ember-hero" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6a21"/><stop offset=".42" stop-color="#ffe0a0"/><stop offset=".7" stop-color="#ff9b18"/><stop offset="1" stop-color="#ff5d1f"/></linearGradient>
  <linearGradient id="glass-hero" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#304254"/><stop offset=".48" stop-color="#101a28"/><stop offset="1" stop-color="#060a10"/></linearGradient>
  <filter id="metal-glow-hero" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="ember-glow-hero" x="-90%" y="-90%" width="280%" height="280%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 </defs>
 <g class="orbit-system">
  <ellipse class="orbit-chrome" cx="120" cy="98" rx="91" ry="81" fill="none" stroke="url(#edge-hero)" stroke-width="3.2" stroke-linecap="round" transform="rotate(-22 120 98)"/>
  <path class="orbit-fire" d="M48 147 A86 79 0 0 0 191 145" fill="none" stroke="url(#ember-hero)" stroke-width="4.5" stroke-linecap="round" filter="url(#ember-glow-hero)"/>
  <path class="orbit-glint" d="M154 25 A91 81 0 0 1 204 57" fill="none" stroke="#ffb33f" stroke-width="3" stroke-linecap="round"/>
 </g>
 <path class="s-metal" d="M211 39H108C65 39 38 59 38 85c0 20 14 31 44 40l56 18c13 4 19 8 19 14 0 7-8 11-24 11H29l20-21h71c9 0 14-2 14-6 0-3-4-5-13-8l-48-15C42 108 27 95 27 76c0-30 31-51 75-51h130z" fill="url(#metal-hero)" stroke="url(#edge-hero)" stroke-width="1.8" stroke-linejoin="round" filter="url(#metal-glow-hero)"/>
 <path class="s-highlight" d="M104 44H202M48 163h79" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity=".76"/>
 <path class="signal-path" d="M69 86c16-15 32-11 48-2l50 25" fill="none" stroke="url(#ember-hero)" stroke-width="4.6" stroke-linecap="round" filter="url(#ember-glow-hero)"/>
 <circle class="signal-core" cx="116" cy="85" r="6.2" fill="#ffac22" stroke="#fff0b3" stroke-width="1.7" filter="url(#ember-glow-hero)"/>
 <circle class="signal-spark" cx="116" cy="85" r="2.2" fill="#fff7cf"/>
 <g class="mail-capsule" transform="translate(169 91)">
  <rect x="0" y="0" width="43" height="33" rx="6.5" fill="url(#glass-hero)" stroke="url(#ember-hero)" stroke-width="2.2" filter="url(#ember-glow-hero)"/>
  <path class="mail-flap" d="M4 6.5 21.5 20 39 6.5" fill="none" stroke="#fff2d5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M4.5 26 15 16.8M38.5 26 28 16.8" fill="none" stroke="#ff9b2d" stroke-width="1.5" opacity=".95"/>
 </g>
 </svg></div><div class="empty-wordmark"><strong>SONALIT</strong><span>MAIL</span></div><div class="empty-rule"><i></i><b>PRIVATE COMMUNICATIONS NETWORK</b><i></i></div></div><h2>Your communications, in focus.</h2><p>Select a conversation to read it, or compose a new message from your Sonalit address.</p><div class="hero-foot"><span class="hero-signal"></span> ENCRYPTED SESSION · OPERATIONS + SUPPORT</div></div>
</section>
</main>
</div>
<div class="modal-backdrop" id="compose-modal"><div class="modal"><div class="modal-head"><strong>New message</strong><button class="icon-btn" id="close-compose">×</button></div><form class="compose" id="compose-form"><input id="compose-to" type="text" placeholder="To · email addresses, comma separated" required><input id="compose-cc" type="text" placeholder="Cc (optional)"><input id="compose-subject" type="text" placeholder="Subject" required><textarea id="compose-body" placeholder="Write your message…" required></textarea><div class="compose-foot"><span class="hint" id="compose-from">From: ops@sonalit.com</span><button class="send-btn" id="compose-send" type="submit">Send message ↗</button></div></form></div></div>
<div class="toast" id="toast"></div>
<script src="/app.js" defer></script>
</body></html>`;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" }
  });
}
function decodePart(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
async function verifyAccess(request) {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(decodePart(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
    if (header.alg !== "RS256" || !header.kid) return false;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now || (payload.nbf && payload.nbf > now + 30)) return false;
    if (payload.iss !== "https://" + ACCESS_TEAM) return false;
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(ACCESS_AUD) || String(payload.email || "").toLowerCase() !== ACCESS_EMAIL) return false;
    const keyResponse = await fetch("https://" + ACCESS_TEAM + "/cdn-cgi/access/certs", { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!keyResponse.ok) return false;
    const keySet = await keyResponse.json();
    const jwk = (keySet.keys || []).find(k => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodePart(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  } catch (_) { return false; }
}
function inboxFor(value) {
  const inbox = INBOXES[String(value || "").toLowerCase()];
  return inbox || null;
}
async function resend(env, path, options) {
  if (!env.RESEND_API_KEY) throw new Error("Resend API key is not configured. Add RESEND_API_KEY as a Worker secret.");
  const headers = new Headers(options && options.headers ? options.headers : {});
  headers.set("authorization", "Bearer " + env.RESEND_API_KEY);
  if (options && options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch("https://api.resend.com" + path, {
    method: options && options.method ? options.method : "GET",
    headers,
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload.message || payload.error || (payload.name ? payload.name + ": " : "") + "Resend API returned " + response.status;
    throw new Error(detail);
  }
  return payload;
}
function dataOf(payload) { return payload && payload.data !== undefined ? payload.data : payload; }
function validId(value) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || "")); }
async function handleApi(request, env, url) {
  const method = request.method;
  if (url.pathname === "/api/health" && method === "GET") return json({ ok: true, configured: Boolean(env.RESEND_API_KEY), service: "sonalit-mail" });
  if (url.pathname === "/api/inboxes" && method === "GET") return json({ data: Object.entries(INBOXES).map(([key, v]) => ({ key, email: v.email, name: v.name })) });

  if (url.pathname === "/api/threads" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    if (!inbox) return json({ error: "Unknown inbox." }, 400);
    const folder = url.searchParams.get("folder") || "inbox";
    if (!["inbox", "archive", "spam", "sent", "trash"].includes(folder)) return json({ error: "Invalid folder." }, 400);
    const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit") || 60)));
    const params = new URLSearchParams({ folders: folder, limit: String(limit) });
    const read = url.searchParams.get("read");
    if (read === "true" || read === "false") params.set("read", read);
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads?" + params.toString());
    return json({ data: dataOf(result) || [], has_more: result.has_more || false });
  }

  if (url.pathname === "/api/thread" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    const threadId = url.searchParams.get("id");
    if (!inbox || !validId(threadId)) return json({ error: "Invalid inbox or thread." }, 400);
    const root = "/inboxes/" + inbox.id + "/threads/" + threadId;
    const [threadResult, listResult] = await Promise.all([
      resend(env, root),
      resend(env, root + "/emails?limit=100")
    ]);
    const meta = dataOf(listResult) || [];
    const emails = await Promise.all(meta.map(async item => {
      const detail = await resend(env, root + "/emails/" + encodeURIComponent(item.id));
      return dataOf(detail);
    }));
    return json({ thread: dataOf(threadResult), emails: emails });
  }

  if (url.pathname === "/api/thread-action" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    if (!inbox || !validId(body.threadId)) return json({ error: "Invalid inbox or thread." }, 400);
    const patch = {};
    if (typeof body.read === "boolean") patch.read = body.read;
    if (["inbox", "archive", "spam", "trash"].includes(body.folder)) patch.folder = body.folder;
    if (!Object.keys(patch).length) return json({ error: "No valid thread action supplied." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId, { method: "PATCH", body: patch });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/reply" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    if (!inbox || !validId(body.threadId) || !validId(body.emailId) || typeof body.text !== "string" || !body.text.trim() || body.text.length > 100000) {
      return json({ error: "Invalid reply payload." }, 400);
    }
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId + "/emails/" + body.emailId + "/reply", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: { text: body.text, reply_all: body.replyAll === true }
    });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/compose" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const list = value => Array.isArray(value) ? value : [];
    const to = list(body.to).map(v => String(v).trim()).filter(Boolean);
    const cc = list(body.cc).map(v => String(v).trim()).filter(Boolean);
    if (!inbox || !to.length || to.length + cc.length > 50 || !body.subject || !String(body.subject).trim() || !body.text || !String(body.text).trim()) {
      return json({ error: "A recipient, subject and message are required." }, 400);
    }
    if ([...to, ...cc].some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) return json({ error: "One or more recipient addresses are invalid." }, 400);
    const created = await resend(env, "/inboxes/" + inbox.id + "/drafts", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: { to: to, cc: cc, subject: String(body.subject).slice(0, 2000), text: String(body.text).slice(0, 100000) }
    });
    const draft = dataOf(created) || {};
    const draftId = draft.id || created.id;
    if (!validId(draftId)) throw new Error("Resend created the draft but did not return a valid draft ID.");
    try {
      const sent = await resend(env, "/inboxes/" + inbox.id + "/drafts/" + draftId + "/send", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: {}
      });
      return json({ sent: true, draftId: draftId, result: dataOf(sent) });
    } catch (error) {
      return json({ sent: false, draftId: draftId, error: "Draft saved but sending failed (draft ID " + draftId + "): " + error.message }, 502);
    }
  }

  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin !== APP_ORIGIN) return new Response("Not found", { status: 404 });
    if (!await verifyAccess(request)) return url.pathname.startsWith("/api/") ? json({ error: "Unauthorised. Sign in through Cloudflare Access." }, 401) : new Response("Unauthorised", { status: 401 });
    if (request.method !== "GET" && request.method !== "POST" && request.method !== "PATCH") return json({ error: "Method not allowed." }, 405);
    const origin = request.headers.get("origin");
    if (origin && origin !== APP_ORIGIN) return json({ error: "Cross-origin request denied." }, 403);
    try {
      if (url.pathname === "/app.js" && request.method === "GET") return new Response(APP_JS, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" } });
      if (url.pathname.startsWith("/api/")) return await handleApi(request, env, url);
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return new Response(HTML, { headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, max-age=0",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
          "x-frame-options": "DENY",
          "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"
        }});
      }
      return new Response("Not found", { status: 404 });
    } catch (error) {
      console.error(JSON.stringify({ service: "sonalit-mail", path: url.pathname, message: error && error.message ? error.message : "request_error" }));
      return json({ error: error && error.message ? error.message : "Unexpected server error." }, 502);
    }
  }
};