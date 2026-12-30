import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";
const worker = readFileSync(new URL("./worker.mjs", import.meta.url), "utf8");
const marker = "const APP_JS = ";
const start = worker.indexOf(marker) + marker.length;
const end = worker.indexOf("\nconst HTML = `", start);
assert.ok(start >= marker.length && end > start, "embedded app boundaries must exist");
const app = JSON.parse(worker.slice(start, end).trim().replace(/;$/, ""));
new Script(worker.replace("export default {", "const __workerExport = {"), { filename: "sonalit-mail-worker.js" });
new Script(app, { filename: "sonalit-mail-client.js" });
const required = ["/threads/search?", "params.set(\"query\", query)", "params.set(\"after\", after)", "Invalid pagination cursor", "Load more", "/drafts", "/draft-delete", "/forward", "/api/attachment", "cdn.resend.app", "attachment-strip", "validateAttachments", "readComposeAttachments", "compose-attachments", "state.editingDraftId&&attachments.length", "EDIT SAVED DRAFT", "SAVE DRAFT", "discard-draft", "/drafts", "/draft-delete", "/forward", "/api/labels", "/api/thread-labels", "data-label-id", "labels-modal", "SAVE LABELS", "command-modal", "open-command-palette", "density-toggle", "MAIL_DENSITY_KEY", "EDIT SAVED DRAFT", "SAVE DRAFT", "discard-draft", "replyAll:$(\"reply-all\")?$(\"reply-all\").checked:false", "read:!t.read", "folder:\"trash\"", "restore-thread", "document.addEventListener(\"keydown\"", "aria-labelledby=\"compose-heading\"", "toLocaleTimeString(\"en-GB\"", "recipients.length","map(displayRecipient).filter(Boolean)", "latest_message_preview", "--paper:#f6f1e8", "--ember:#f29a58", ".folder-strip{", "min-height:44px;height:44px", ".command-action{\n  width:44px;height:44px", ".reader-back{min-height:44px", ".thread-subject{font-size:14px", "min-height:44px;min-width:94px", "@keyframes srCardReveal", "@media(prefers-reduced-motion:reduce)", "@media(max-width:1040px){.command-context{display:none}}", ".search-console{width:clamp(132px,18vw,178px);height:44px}", "id=\"folder-disclosure\"", "aria-controls=\"folder-options\"", "function setFolderDisclosure(expanded,returnFocus)", ".folder-strip.is-expanded .folder-options", "setFolderDisclosure(false,true)", ".folder-disclosure[aria-expanded=\"true\"]", "button.getClientRects().length"];
for (const token of required) assert.ok(worker.includes(token) || app.includes(token), "missing feature contract: " + token);
console.log("Sonalit Mail syntax and feature contracts passed.");

const capacitorConfig = readFileSync(new URL("../../apps/sonalit-mail-app/capacitor.config.ts", import.meta.url), "utf8");
const apkWorkflow = readFileSync(new URL("../../.github/workflows/build-sonalit-mail-apk.yml", import.meta.url), "utf8");
assert.ok(worker.includes("env.ACCESS_AUD || ACCESS_AUD"), "production Worker must accept its own Access audience without changing staging defaults");
assert.ok(worker.includes("env.APP_ORIGIN || APP_ORIGIN"), "production Worker must enforce its environment-specific origin");
assert.ok(capacitorConfig.includes("SONALIT_MAIL_URL"), "Android builds must select their mailbox environment explicitly");
assert.ok(apkWorkflow.includes("https://mail.sonalit.com") && apkWorkflow.includes("SONALIT_MAIL_URL"), "official Android releases must target the protected production mailbox");
console.log("Sonalit Mail production environment contracts passed.");

const mailWrangler = readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8");
const mailProductionWrangler = readFileSync(new URL("./wrangler.production.jsonc", import.meta.url), "utf8");
const mailMetadataMigration = readFileSync(new URL("./migrations/0001_mail_metadata.sql", import.meta.url), "utf8");
assert.ok(mailWrangler.includes('"binding": "MAIL_DB"') && mailWrangler.includes("05172e54-5493-4405-a79b-948bf447856b"), "staging must bind its isolated Mail metadata database");

assert.ok(mailProductionWrangler.includes('"name": "sonalit-mail"') && mailProductionWrangler.includes('"binding": "MAIL_DB"') && mailProductionWrangler.includes('"database_name": "sonalit-mail-production"') && mailProductionWrangler.includes('"database_id": "42cdfe9d-f596-42b0-b635-f156b18cf66d"'), "production must bind its own isolated EU metadata database");
assert.ok(!mailProductionWrangler.includes("05172e54-5493-4405-a79b-948bf447856b") && mailProductionWrangler.includes('"APP_ORIGIN": "https://mail.sonalit.com"') && mailProductionWrangler.includes('"ACCESS_AUD":'), "production must keep its own database, Access audience and origin");
assert.ok(!apkWorkflow.includes("  push:\n    branches: [main]"), "official signed Android APK publishing must remain an explicit manual release, not an automatic side effect of merging the web Worker");

const apkBuildSection = apkWorkflow.split("\n  release:")[0];
const apkReleaseSection = apkWorkflow.split("\n  release:")[1] || "";
assert.ok(apkBuildSection.includes("contents: read") && !apkBuildSection.includes("contents: write"), "PR-controlled APK build steps must never receive repository write permission");
assert.ok(apkReleaseSection.includes("if: github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'") && apkReleaseSection.includes("contents: write"), "only a manual main-branch release job may receive repository write permission");
assert.ok(apkWorkflow.includes("printf '%s\\n' \"package_name=$PACKAGE_NAME\"") && !apkWorkflow.includes("package_name=%s\\\\nversion_code"), "APK metadata outputs must be written as separate GITHUB_OUTPUT lines");


assert.ok(mailMetadataMigration.includes("CREATE TABLE IF NOT EXISTS mail_thread_state") && mailMetadataMigration.includes("CREATE TABLE IF NOT EXISTS mail_internal_notes"), "Mail state and internal notes must have durable schema");
assert.ok(worker.includes("async function getThreadState") && worker.includes("async function getThreadStates"), "Worker must read persisted per-thread metadata");
assert.ok(worker.includes('url.pathname === "/api/thread-state"') && worker.includes("env.MAIL_DB.batch"), "thread state writes must be validated and audited");
assert.ok(worker.includes("accessIdentity.email") && worker.includes("owner_email"), "thread metadata must be scoped to the verified Access identity");
assert.ok(worker.includes('folder === "snoozed"') && worker.includes('folder === "starred"') && worker.includes('folder === "flagged"'), "local metadata folders must be filtered from the correct provider inbox");
assert.ok(app.includes('api("/thread-state"') && app.includes("snoozePreset") && app.includes("starred:!mailState.starred"), "Star, Flag, Pin and Snooze must call the persistent metadata API");
assert.ok(worker.includes("snoozed_until") && worker.includes("Date.now()"), "expired snoozes must not remain marked as snoozed");

assert.ok(worker.includes('url.pathname === "/api/thread-notes"') && worker.includes('url.pathname === "/api/thread-note-delete"'), "internal notes must have dedicated read/create/delete APIs");
assert.ok(worker.includes("mail_internal_notes") && worker.includes("internal_note_created") && worker.includes("internal_note_deleted"), "internal notes must persist and be audited");
assert.ok(app.includes('api("/thread-notes?"+params.toString())') && app.includes('api("/thread-notes",{method:"POST"') && app.includes('api("/thread-note-delete",{method:"POST"'), "reader internal notes must use the protected Worker API");
assert.ok(app.includes('className="internal-notes"') && app.includes("Visible only to authorised Sonalit operators"), "internal notes must be visually distinguished from recipient-visible email");
assert.ok(worker.includes("WHERE owner_email=?1 AND provider='resend' AND inbox_key=?2") && worker.includes("identityEmail"), "internal note access must be scoped to the Access identity and mailbox");
assert.ok(worker.includes('data-folder="pinned"') && app.includes('pinned:"Pinned"'), "pinned conversations must have a visible, provider-independent view on desktop and mobile");



assert.ok(app.includes('String(t.preview||t.snippet||t.latest_message_preview||"").trim()'), "thread previews must use message-derived text rather than fabricated filler");
assert.ok(!app.includes("New message received") && !app.includes("Open conversation to read"), "thread rows must not pretend message content is available");
assert.ok(worker.includes('id="collapse-nav"') && app.includes("function initNavCollapse()"), "desktop navigation must be collapsible");
assert.ok(worker.includes('id="mobile-nav-toggle"') && worker.includes('id="mobile-nav-drawer"'), "mobile navigation must use the current drawer, not the retired folder disclosure");
assert.ok(worker.includes("--void:#04070c!important;--black:#060b12!important") && worker.includes("--panel:#0b1420!important") && worker.includes("--steel:#8196ab!important"), "Obsidian Black palette must be present");



assert.ok(worker.includes("const key=\\\"sonalit-mail-splitter-width-v3\\\""), "missing desktop layout contract: splitter storage v3");
assert.ok(worker.includes("const defaultWidth=420"), "missing desktop layout contract: default list width 420");
assert.ok(worker.includes("layout.clientWidth-rail-divider-reader"), "missing desktop layout contract: splitter width clamps to actual pane geometry");
assert.ok(worker.includes("grid-template-columns:248px minmax(340px,var(--mail-list-width,420px)) 10px minmax(420px,1fr)"), "missing desktop layout contract: full navigation and reader widths");
assert.ok(worker.includes("grid-template-columns:212px minmax(300px,var(--mail-list-width,390px)) 10px minmax(300px,1fr)"), "missing desktop layout contract: medium desktop panes");
assert.ok(worker.includes("grid-template-columns:66px minmax(260px,var(--mail-list-width,320px)) 8px minmax(260px,1fr)"), "missing desktop layout contract: compact tablet panes");
assert.ok(worker.includes(".mailbox-selector,.folder-strip{display:none!important}"), "desktop must remove duplicated mailbox and folder controls");
assert.ok(worker.includes(".rail-channel small{display:block"), "desktop mailbox rail must show mailbox addresses");
assert.ok(worker.includes(".rail-folder .folder-name{display:block"), "desktop folder navigation must show labels");
assert.ok(worker.includes(".message-body{padding:22px 3px 4px;font-size:16px;line-height:1.8}"), "desktop reader body typography must remain readable");
assert.ok(worker.includes("DESKTOP REJUVENATION — labelled navigation"), "desktop redesign stylesheet must be present");
assert.ok(worker.includes(".app{height:100dvh;min-height:0}"), "compact desktop heights must not be clipped by the mobile-sized minimum height");
assert.ok(worker.includes(".rail-channel .channel-count:empty{display:none}"), "empty mailbox counts must not render blank badges");
assert.ok(worker.includes("Select a conversation") && !worker.includes("END-TO-END ACCESS CONTROL ACTIVE"), "reader empty state must be useful without implying end-to-end encryption");

assert.ok(app.includes("message-html-frame"), "rich email bodies must use the dedicated reading canvas");
assert.ok(app.includes('setAttribute("sandbox","allow-same-origin")') && !app.includes('setAttribute("sandbox","allow-scripts")'), "HTML email frame must remain sandboxed without running email scripts");
assert.ok(app.includes("ResizeObserver(fit)"), "rich email body height must adapt to content and pane resizing");
assert.ok(app.includes("contentDocument"), "email renderer must size the rich content frame without executing email scripts");
assert.ok(app.includes("default-src 'none'; img-src data:; style-src 'unsafe-inline'"), "email renderer must block remote resources and scripts by default");
assert.ok(app.includes("message-plain"), "plain-text emails must use the matching readable body treatment");
assert.ok(app.includes("readerCss") && app.includes("blockquote") && app.includes("table{max-width:100%!important}"), "rich email typography must cover quotations and responsive tables");
assert.ok(worker.includes("Message reading canvas — consistent body typography"), "message body reading canvas stylesheet must be present");

assert.ok(worker.includes('url.pathname === "/api/bulk-action"'), "bulk actions must use a protected Worker API route");
assert.ok(worker.includes("threadIds.length > 20") && worker.includes("new Set(threadIds).size !== threadIds.length"), "bulk actions must bound and deduplicate the selection");
assert.ok(worker.includes("Promise.allSettled") && worker.includes("successCount") && worker.includes("failed"), "bulk actions must return per-thread partial failure results");
assert.ok(app.includes("function parseSearchQuery") && app.includes("function matchesSearch"), "advanced search must parse and apply structured Gmail-style operators");
assert.ok(worker.includes("from:name@") && app.includes('key==="from"||key==="to"||key==="subject"') && app.includes('key==="has"&&value.toLowerCase()==="attachment"') && app.includes('key==="is"&&value.toLowerCase()==="unread"') && app.includes('key==="after"||key==="before"'), "advanced search must expose sender, subject, attachment, read-state and date operators");
assert.ok(app.includes("function runBulkAction") && app.includes('api("/bulk-action"'), "bulk selection controls must call the Worker action API");
assert.ok(app.includes("preserveSelection:true") && app.includes("Failed conversations remain selected"), "failed bulk actions must remain selected for retry");
assert.ok(worker.includes('id="bulk-toolbar"') && worker.includes('id="select-visible"') && worker.includes("data-bulk-action"), "bulk toolbar must be present in the accessible page template");
assert.ok(worker.includes('id="search-help-panel"') && worker.includes("Search operators"), "search syntax help must be discoverable in the page");

assert.ok(app.includes('|\\S+)/g'), "advanced search tokenisation must preserve whitespace and quoted phrases");
assert.ok(app.includes('(item.id||item.name||"")'), "structured label filters must prefer stable provider label IDs");

assert.ok(["star","unstar","flag","clear-flag","pin","unpin","snooze","unsnooze"].every(action => worker.includes('"'+action+'"')), "bulk metadata actions must cover star, follow-up, pin and snooze state");
assert.ok(worker.includes("identityEmail, inboxKey, threadId") && worker.includes("bulk_thread_state_updated") && worker.includes("env.MAIL_DB.batch([row, audit])"), "bulk metadata mutations must be user-scoped, persisted and audited");
assert.ok(worker.includes("Choose a future snooze time.") && worker.includes("Date.parse(body.snoozedUntil"), "bulk snooze must reject past or invalid deadlines");
assert.ok(worker.includes('data-bulk-action="star"') && worker.includes('data-bulk-action="flag"') && worker.includes('data-bulk-action="pin"') && worker.includes('data-bulk-action="snooze"'), "bulk metadata actions must be exposed in the toolbar");
assert.ok(app.includes('payload.snoozedUntil=snoozePreset("tomorrow")'), "bulk snooze must send an explicit future deadline");

assert.ok(worker.includes('url.pathname === "/api/bulk-labels"') && worker.includes("bulk_labels_added") && worker.includes("bulk_labels_removed"), "bulk label actions must have an audited Worker API");
assert.ok(worker.includes('method: "POST", body: { labels: labelIds }') && worker.includes('method: "DELETE"'), "bulk add must preserve existing labels and bulk remove must delete only selected label IDs");
assert.ok(worker.includes("labelIds.every(id => allowed.has(id))") && worker.includes("1–10 unique labels"), "bulk labels must validate mailbox ownership and bounded label selections");
assert.ok(app.includes('api("/bulk-labels"') && app.includes("function runBulkLabelAction") && app.includes('$("bulk-label-add")'), "bulk labels must be invoked through the protected Worker API");
assert.ok(worker.includes('data-bulk-action="labels"') && app.includes('bulk-label-add') && app.includes('bulk-label-remove'), "bulk label controls must be present in the selection toolbar and manager");
assert.ok(app.includes('state.selectedThreads.size>=20') && app.includes("up to 20 conversations per bulk action"), "client selection must enforce the Worker bulk-action limit");

assert.ok(app.includes('class="reader-topbar"') && app.includes('class="reader-tools"') && app.includes('reader-more-menu'), "opened-thread reader must use a compact action rail and overflow menu");
assert.ok(app.includes('id="mark-read"') && app.includes('id="star-thread"') && app.includes('id="archive-thread"') && app.includes('id="forward-thread"'), "reader quick actions must remain available");
assert.ok(app.includes('id="flag-thread"') && app.includes('id="pin-thread"') && app.includes('data-snooze-hours') && app.includes('id="labels-thread"') && app.includes('id="spam-thread"') && app.includes('id="trash-thread"') && app.includes('id="restore-thread"'), "reader overflow menu must retain flag, pin, snooze, labels, spam, trash and restore actions");
assert.ok(app.includes('id="expand-reply"') && app.includes('id="collapse-reply"') && app.includes('id="reply-inner" hidden'), "reply composer must be collapsed by default and expandable/collapsible");
assert.ok(app.includes('expandReply.addEventListener("click"') && app.includes('collapseReply.addEventListener("click"'), "reply composer controls must have working handlers");
assert.ok(app.includes('else if(key==="r"&&state.selected){event.preventDefault();const expand=$("expand-reply")'), "R shortcut must open the collapsed reply composer");
assert.ok(worker.includes(".reader-tools .reader-more-trigger{width:38px;min-width:38px") && worker.includes(".reader-tools .reader-action>span:last-child") === false, "reader quick actions and overflow control must have consistent icon sizing and scoped accessible labels");
assert.ok(worker.includes(".reply-collapsed{width:100%;min-height:52px") && worker.includes(".message-scroll{flex:1 1 auto;min-height:0;overflow:auto"), "message canvas must own the scrolling space while reply dock remains compact");
assert.ok(worker.includes('@media(max-width:640px){.reader{display:none}.console-grid.show-reader .reader{display:flex}.console-grid.show-reader .message-workspace{display:none}}'), "mobile reader must remain hidden until an actual conversation is opened");

const htmlMarker = "const HTML = `";
const htmlStart = worker.indexOf(htmlMarker) + htmlMarker.length;
const htmlEnd = worker.indexOf("\n\nfunction json(", htmlStart);
assert.ok(htmlStart >= 0 && htmlEnd > htmlStart, "HTML template boundaries must exist");
const html = worker.slice(htmlStart, htmlEnd);

assert.ok(html.includes('<meta name="theme-color" content="#04070c"><meta name="color-scheme" content="dark">'), "Sonalit Mail must advertise near-black browser chrome and dark color scheme");
assert.ok(html.includes("--void:#04070c!important;--black:#060b12!important") && html.includes("--panel:#0b1420!important") && html.includes("--steel:#8196ab!important"), "Obsidian Black midnight-blue palette must be present");
assert.ok(html.includes("rgba(227,199,140,.38)") && html.includes("#d8b873"), "polished gold edge highlights must be present");
assert.ok(html.includes("background:linear-gradient(145deg,#0d1825,#080f18)!important;border-color:#2e4358!important"), "message surfaces must use near-black metallic blue cards");
assert.ok(html.includes("linear-gradient(135deg,#f1e1b2,#c5a66f 52%,#96784f)"), "primary send action must use the polished gold finish");
assert.ok(html.includes(".modal,.labels-modal,.command-modal{background:linear-gradient(145deg,#0d1927,#060c14)!important;border-color:#3d536a!important"), "dialogs and input fields must follow the Obsidian Black palette");
assert.ok(html.includes('@media(max-width:640px){.reader{display:none}.console-grid.show-reader .reader{display:flex}.console-grid.show-reader .message-workspace{display:none}}'), "mobile reader visibility guard must remain intact after theme changes");
assert.ok(app.includes("background:#070b12!important;background-color:#070b12!important"), "HTML email body must default to true-black");
assert.ok(app.includes('body [style*="background" i],body [bgcolor],body table,body td,body th{background:#101b29!important'), "inline white backgrounds and table cells must be forced dark");
assert.ok(app.includes("body *{box-sizing:border-box!important;color:#dce6f1!important"), "HTML email text must have dark-mode contrast");
assert.ok(app.includes("a,a:visited,a *{color:#e1c27c!important") && app.includes("img,picture,video,svg,canvas{max-width:100%!important;height:auto!important;background:transparent!important;filter:none!important"), "email links must use gold accents while images remain un-inverted");
assert.ok(app.includes('$("reader").scrollTop=0;scroll.scrollTop=0;') && app.includes('requestAnimationFrame(()=>{$("reader").scrollTop=0;scroll.scrollTop=0;});'), "opening a conversation must reset reader and message scroll to the beginning");
assert.ok(worker.includes(".message-body iframe,.message-html-frame{display:block;width:100%;max-width:100%;min-height:0;border:1px solid #30465c!important;border-radius:10px;background:#070b12!important"), "email frame itself must also use dark background");
assert.ok(worker.includes(":root{color-scheme:dark!important;--void:#04070c!important;--black:#060b12!important"), "application theme must use Obsidian Black, not a light or pale-dark palette");
assert.ok(worker.includes('id="mobile-nav-toggle"') && worker.includes('id="nav-backdrop"') && worker.includes('id="mobile-nav-drawer"'), "mobile mailbox navigation must have a toggle, backdrop and drawer");
assert.ok(app.includes('const mobileNavToggle=$("mobile-nav-toggle"),navBackdrop=$("nav-backdrop"),mailLayout=$("layout")') && app.includes('mobileNavToggle.addEventListener("click"') && app.includes('navBackdrop.addEventListener("click",closeMobileNav)'), "mobile mailbox drawer must open and close through real handlers");
assert.ok(app.includes('document.querySelectorAll(".nav-rail [data-mailbox],.nav-rail [data-folder],.nav-rail #manage-labels")'), "choosing a mailbox, folder or label manager must dismiss the mobile drawer");
assert.ok(app.includes('class="thread-star" data-thread-star="') && app.includes("mailState.starred?\'Remove star\':\'Add star\'") && app.includes("aria-pressed="), "conversation list must render a real per-thread star control with state");
assert.ok(app.includes('list.querySelectorAll("[data-thread-star]")') && app.includes('api("/thread-state",{method:"POST",body:JSON.stringify({inbox:state.inbox,threadId:thread.id,starred:next})})'), "conversation-list star must persist through the existing D1-backed thread-state endpoint");
assert.ok(worker.includes(".mailbox-selector{display:grid!important;grid-template-columns:1fr 1fr") && worker.includes(".folder-strip{display:none!important}"), "mobile inbox must use a compact account switcher and move folders into the navigation drawer");
assert.ok(worker.includes(".thread-row{position:relative;display:grid;grid-template-columns:25px minmax(0,1fr) 28px") && worker.includes(".thread-preview{display:block;overflow:hidden;color:#8599ad"), "mobile conversation list must use dense Gmail-style rows with sender, subject and preview");
assert.ok(worker.includes(".folder-options{display:flex!important;align-items:center;gap:4px"), "desktop folder navigation must remain a horizontal Outlook-style folder bar");
