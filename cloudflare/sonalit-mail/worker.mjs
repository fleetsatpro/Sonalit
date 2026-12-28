const INBOXES = {
  ops: { id: "0b355556-6a7b-4ddf-b47f-9885812bdaa8", email: "ops@sonalit.com", name: "Operations" },
  support: { id: "d0df7956-f053-4d57-a31c-e233efcd3aa6", email: "support@sonalit.com", name: "Support" }
};

const ACCESS_TEAM = "griffinonyari.cloudflareaccess.com";
const ACCESS_AUD = "446f08fa84a12d64e3872ab5c2c567f561e961f6fd753e0c3ba15b48dd035517";
const ACCESS_EMAIL = "griffinonyari@gmail.com";
const APP_ORIGIN = "https://sonalit-mail-staging.griffinonyari.workers.dev";

const APP_JS = "\n(function(){\nconst API=\"/api\", $=id=>document.getElementById(id);\nconst state={inbox:\"ops\",folder:\"inbox\",filter:\"all\",threads:[],selected:null,detail:null,search:\"\",busy:false};\nconst inboxLabels={ops:\"Operations\",support:\"Support\"};\nfunction escapeHtml(v){return String(v==null?\"\":v).replace(/[&<>\"']/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",\"\\\"\":\"&quot;\",\"'\":\"&#39;\"}[c]));}\nfunction shortDate(v){if(!v)return \"\";const d=new Date(v);if(isNaN(d))return \"\";const now=new Date();return d.toDateString()===now.toDateString()?d.toLocaleTimeString([], {hour:\"2-digit\",minute:\"2-digit\"}):d.toLocaleDateString([], {day:\"numeric\",month:\"short\"});}\nfunction initials(v){const s=String(v||\"?\").replace(/<.*?>/g,\"\").trim();return s.slice(0,1).toUpperCase()||\"?\";}\nfunction address(v){const s=String(v||\"\");const m=s.match(/<([^>]+)>/);return m?m[1]:s;}\nfunction nameOf(v){return String(v||\"\").replace(/<.*?>/g,\"\").trim()||address(v);}\nfunction toast(v){$(\"toast\").textContent=v;$(\"toast\").style.display=\"block\";setTimeout(()=>$(\"toast\").style.display=\"none\",3500);}\nasync function api(path,opts){const r=await fetch(API+path,Object.assign({credentials:\"same-origin\",headers:{\"Content-Type\":\"application/json\"}},opts||{}));const type=(r.headers.get(\"content-type\")||\"\").toLowerCase();if(!type.includes(\"application/json\")){if(r.status===401||r.redirected)throw new Error(\"Your Cloudflare Access session expired or needs re-authentication. Reload this page and sign in again.\");throw new Error(\"Mailbox API returned a non-JSON response (HTTP \"+r.status+\"). Check the secure session and Worker API.\");}let d={};try{d=await r.json()}catch(e){throw new Error(\"Mailbox API returned invalid JSON.\");}if(!r.ok)throw new Error(d.error||d.message||(\"Request failed (\"+r.status+\")\"));return d;}\nfunction currentInbox(){return state.inbox===\"ops\"?\"ops@sonalit.com\":\"support@sonalit.com\";}\nfunction setActiveButtons(){document.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.mailbox===state.inbox));document.querySelectorAll(\"[data-folder]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.folder===state.folder));document.querySelectorAll(\"[data-filter]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.filter===state.filter));}\nasync function loadThreads(){\n $(\"thread-list\").innerHTML='<div class=\"loading\">Synchronising conversations…</div>';\n $(\"folder-title\").textContent=state.folder.charAt(0).toUpperCase()+state.folder.slice(1);\n $(\"list-meta\").textContent=inboxLabels[state.inbox]+\" · \"+currentInbox();\n $(\"account-address\").textContent=currentInbox();$(\"compose-from\").textContent=\"From: \"+currentInbox();setActiveButtons();\n try{\n  const params=new URLSearchParams({inbox:state.inbox,folder:state.folder,limit:\"60\"});if(state.filter===\"unread\")params.set(\"read\",\"false\");\n  const res=await api(\"/threads?\"+params.toString());if(!Array.isArray(res.data))throw new Error(\"Mailbox API returned an unexpected thread list.\");state.threads=res.data;\n  $(\"thread-count\").textContent=String(state.threads.length).padStart(2,\"0\")+\" threads\";\n  const unread=state.threads.filter(t=>!t.read).length;$(\"inbox-count\").textContent=state.folder===\"inbox\"?(unread||\"\"):\"\";\n  renderThreads();\n }catch(e){$(\"thread-list\").innerHTML='<div class=\"empty\">Mailbox unavailable.<br>'+escapeHtml(e.message)+'</div>';}\n}\nfunction renderThreads(){\n const list=$(\"thread-list\");const q=state.search.toLowerCase();\n const items=state.threads.filter(t=>(String(t.subject||\"\")+\" \"+String(t.from||\"\")+\" \"+String(t.to||\"\")).toLowerCase().includes(q));\n if(!items.length){list.innerHTML='<div class=\"empty\">No conversations here.<br>New messages will appear automatically.</div>';return;}\n list.innerHTML=items.map(t=>'<button class=\"thread '+(state.selected===t.id?\"selected\":\"\")+'\" data-thread=\"'+escapeHtml(t.id)+'\"><div class=\"thread-top\">'+(!t.read?'<span class=\"unread-dot\"></span>':'')+'<span class=\"thread-sender\">'+escapeHtml(nameOf(t.from||\"Conversation\"))+'</span><span class=\"thread-date\">'+escapeHtml(shortDate(t.received_at))+'</span></div><div class=\"thread-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</div><div class=\"thread-preview\">'+escapeHtml((t.to||[]).join(\", \"))+'</div><div class=\"thread-bottom\">'+(t.email_count>1?'<span class=\"tag\">'+t.email_count+' messages</span>':'')+(t.has_attachment?'<span class=\"tag\">Attachment</span>':'')+(t.has_draft?'<span class=\"tag\">Draft</span>':'')+'</div></button>').join(\"\");\n list.querySelectorAll(\"[data-thread]\").forEach(b=>b.addEventListener(\"click\",()=>openThread(b.dataset.thread)));\n}\nfunction emailBody(e){\n const html=e.html||e.html_body||e.body_html;\n if(html){const frame=document.createElement(\"iframe\");frame.setAttribute(\"sandbox\",\"\");frame.setAttribute(\"title\",\"Email message content\");frame.srcdoc='<meta http-equiv=\"Content-Security-Policy\" content=\"default-src \\'none\\'; img-src data:; style-src \\'unsafe-inline\\'; font-src data:\"><style>body{font:14px/1.65 Arial,sans-serif;color:#202a35;padding:12px;overflow-wrap:anywhere}img{max-width:100%;height:auto}a{color:#285d91}</style>'+html;return frame;}\n const pre=document.createElement(\"pre\");pre.textContent=e.text||e.text_body||e.body||\"(No message body provided.)\";return pre;\n}\nasync function openThread(id){\n state.selected=id;$(\"layout\").classList.add(\"show-reader\");renderThreads();$(\"reader\").innerHTML='<div class=\"loading\">Opening conversation…</div>';\n try{const d=await api(\"/thread?inbox=\"+state.inbox+\"&id=\"+encodeURIComponent(id));state.detail=d;renderDetail();}\n catch(e){$(\"reader\").innerHTML='<div class=\"empty\">Could not open conversation.<br>'+escapeHtml(e.message)+'</div>';}\n}\nfunction renderDetail(){\n const d=state.detail;if(!d)return;const t=d.thread||{};const messages=d.emails||[];const headerSender=messages.length?messages[messages.length-1].from:\"\";\n const head=document.createElement(\"div\");head.className=\"reader-head\";\n head.innerHTML='<button class=\"icon-btn mobile-back\" id=\"back-list\" title=\"Back to list\">←</button><div class=\"reader-title-wrap\"><div class=\"reader-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</div><div class=\"reader-from\">'+escapeHtml(headerSender)+' · '+messages.length+' message'+(messages.length===1?\"\":\"s\")+'</div></div><div class=\"reader-tools\"><button class=\"icon-btn hide-mobile\" id=\"mark-read\" title=\"Mark read\">✓</button><button class=\"icon-btn hide-mobile\" id=\"archive-thread\" title=\"Archive\">⌑</button><button class=\"icon-btn hide-mobile\" id=\"spam-thread\" title=\"Move to spam\">⊘</button></div>';\n const scroll=document.createElement(\"div\");scroll.className=\"message-scroll\";\n messages.forEach(e=>{\n  const card=document.createElement(\"article\");card.className=\"message\";\n  const from=e.from||\"Unknown sender\";\n  card.innerHTML='<div class=\"message-head\"><div class=\"avatar\">'+escapeHtml(initials(from))+'</div><div class=\"message-ident\"><div class=\"message-name\">'+escapeHtml(nameOf(from))+'</div><div class=\"message-address\">'+escapeHtml(address(from))+' → '+escapeHtml((e.to||[]).map(address).join(\", \"))+'</div></div><div class=\"message-time\">'+escapeHtml(shortDate(e.received_at||e.created_at))+'</div></div><div class=\"message-body\"></div>';\n  card.querySelector(\".message-body\").appendChild(emailBody(e));scroll.appendChild(card);\n });\n const reply=document.createElement(\"div\");reply.className=\"reply-box\";\n const last=messages[messages.length-1];const replyTarget=last?address(last.from):\"sender\";\n reply.innerHTML='<div class=\"reply-inner\"><div class=\"reply-to\">Reply from '+escapeHtml(currentInbox())+' · to '+escapeHtml(replyTarget)+'</div><textarea id=\"reply-text\" placeholder=\"Write a reply…\"></textarea><div class=\"reply-actions\"><span class=\"hint\">Replies stay in the original conversation.</span><button class=\"send-btn\" id=\"send-reply\" '+(!last?'disabled':'')+'>Send reply ↗</button></div></div>';\n $(\"reader\").replaceChildren(head,scroll,reply);\n const back=$(\"back-list\");if(back)back.addEventListener(\"click\",()=>$(\"layout\").classList.remove(\"show-reader\"));\n $(\"mark-read\").addEventListener(\"click\",()=>threadAction({read:true}));\n $(\"archive-thread\").addEventListener(\"click\",()=>threadAction({folder:\"archive\"}));\n $(\"spam-thread\").addEventListener(\"click\",()=>threadAction({folder:\"spam\"}));\n $(\"send-reply\").addEventListener(\"click\",sendReply);\n}\nasync function threadAction(payload){\n try{await api(\"/thread-action\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,...payload})});toast(payload.folder?\"Conversation moved to \"+payload.folder:\"Marked as read\");state.selected=null;state.detail=null;await loadThreads();$(\"reader\").innerHTML='<div class=\"reader-empty\"><div class=\"empty-mark\">✓</div><h2>Conversation updated.</h2><p>Select another conversation to continue.</p></div>';}\n catch(e){toast(e.message);}\n}\nasync function sendReply(){\n const text=$(\"reply-text\").value.trim();if(!text)return toast(\"Write a reply first.\");\n const btn=$(\"send-reply\");btn.disabled=true;btn.textContent=\"Sending…\";\n try{const last=(state.detail.emails||[]).slice(-1)[0];await api(\"/reply\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,emailId:last.id,text:text,replyAll:false})});toast(\"Reply sent from \"+currentInbox());state.detail=null;await openThread(state.selected);}\n catch(e){toast(\"Reply not sent: \"+e.message);btn.disabled=false;btn.textContent=\"Send reply ↗\";}\n}\nfunction showCompose(){ $(\"compose-modal\").classList.add(\"open\");$(\"compose-to\").focus();}\nfunction hideCompose(){ $(\"compose-modal\").classList.remove(\"open\");}\nasync function sendCompose(ev){\n ev.preventDefault();const to=$(\"compose-to\").value.split(\",\").map(s=>s.trim()).filter(Boolean);\n const cc=$(\"compose-cc\").value.split(\",\").map(s=>s.trim()).filter(Boolean);\n const subject=$(\"compose-subject\").value.trim(),text=$(\"compose-body\").value.trim();if(!to.length||!subject||!text)return;\n const btn=$(\"compose-send\");btn.disabled=true;btn.textContent=\"Sending…\";\n try{await api(\"/compose\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,to:to,cc:cc,subject:subject,text:text})});hideCompose();$(\"compose-form\").reset();toast(\"Message sent from \"+currentInbox());state.folder=\"sent\";state.filter=\"all\";await loadThreads();}\n catch(e){toast(\"Message not sent: \"+e.message);}\n finally{btn.disabled=false;btn.textContent=\"Send message ↗\";}\n}\ndocument.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.addEventListener(\"click\",()=>{state.inbox=b.dataset.mailbox;state.folder=\"inbox\";state.filter=\"all\";state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");$(\"reader\").innerHTML='<div class=\"reader-empty\"><div class=\"empty-mark\">✉</div><h2>Your communications, in focus.</h2><p>Select a conversation to read it.</p></div>';loadThreads();}));\ndocument.querySelectorAll(\"[data-folder]\").forEach(b=>b.addEventListener(\"click\",()=>{state.folder=b.dataset.folder;state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");loadThreads();}));\ndocument.querySelectorAll(\"[data-filter]\").forEach(b=>b.addEventListener(\"click\",()=>{state.filter=b.dataset.filter;loadThreads();}));\n$(\"search\").addEventListener(\"input\",e=>{state.search=e.target.value;renderThreads();});\n$(\"refresh\").addEventListener(\"click\",()=>loadThreads());\n$(\"compose\").addEventListener(\"click\",showCompose);$(\"close-compose\").addEventListener(\"click\",hideCompose);$(\"compose-modal\").addEventListener(\"click\",e=>{if(e.target===$(\"compose-modal\"))hideCompose();});\n$(\"compose-form\").addEventListener(\"submit\",sendCompose);\napi(\"/health\").then(d=>{if(!d.configured){toast(\"Mail API key is not configured yet.\");$(\"status\").textContent=\"SETUP REQUIRED\";$(\"status\").style.color=\"#ffbd83\";}}).catch(e=>{toast(e.message);});\nloadThreads();\n})();\n";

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
</style>
</head>
<body><div class="app">
<header class="topbar">
 <div class="brand"><div class="brand-mark">S</div><div><div class="brand-title">SONALIT MAIL</div><div class="brand-sub">OPERATIONS COMMUNICATIONS</div></div></div>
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
 <div class="list-head"><div class="list-title-row"><div class="list-title" id="folder-title">Inbox</div><span class="pill" id="thread-count">—</span></div><div class="list-meta" id="list-meta">Operations · ops@sonalit.com</div><div class="filter-row"><button class="filter active" data-filter="all">All mail</button><button class="filter" data-filter="unread">Unread</button></div></div>
 <div class="thread-list" id="thread-list"><div class="loading">Loading secure mailbox…</div></div>
</section>
<section class="reader" id="reader">
 <div class="reader-empty"><div class="empty-mark">✉</div><h2>Your communications, in focus.</h2><p>Select a conversation to read it, or compose a new message from your Sonalit address.</p></div>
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