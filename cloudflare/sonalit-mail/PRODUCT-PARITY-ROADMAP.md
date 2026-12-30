# Sonalit Mail — Gmail + Outlook Product Parity Programme

**Status:** Architecture and capability audit  
**Target:** One unified email and productivity workspace combining the richest practical Gmail and Outlook capabilities, plus shared-inbox operations and enterprise controls.  
**Scope:** Staging branch only. This roadmap does not authorize production deployment, mail-provider changes, MX/DNS changes, or PR merge.

## 1. Product definition

Sonalit Mail should become a **multi-account communications and productivity workspace**, not merely a shared inbox with extra buttons.

It should combine:
1. Gmail's search, labels, filters, smart inboxes, stars, snooze and AI-assisted communication.
2. Outlook's mail organisation, categories, flags, rules, Quick Steps, shared mailboxes, calendar, people, tasks and Microsoft 365 interoperability.
3. Shared-inbox operations: ownership, assignments, internal notes, collision prevention, service levels, auditability and safe automation.
4. A Sonalit layer: cross-account search, operational priorities, AI briefing, secure workflows and consistent desktop/mobile behaviour.

“Feature parity” does not mean every private Gmail or Microsoft feature can be cloned. Provider capabilities, licensing, account type, OAuth permissions and API restrictions differ. Every connected account must expose an honest capability matrix and explain unsupported actions; the UI must never pretend an operation succeeded.

## 2. Current-state audit (verified against the staging branch)

### Visual design system

| Capability | Current implementation | Assessment |
|---|---|---|
| Dark visual theme | Obsidian Black: near-black graphite, low-luminance steel-blue undertones, cool silver typography and restrained polished-gold edges; incoming HTML email bodies are force-dark rendered | Active on staging version 33; authenticated visual QA pending |
| Browser and device theme | Dark color-scheme and near-black browser chrome metadata (`#04070c`) | Active on staging version 33 |
| Email body rendering | Incoming HTML remains isolated in its sandboxed reader frame; inline/class/bgcolor-based light backgrounds are overridden; silver text and gold links; images are not inverted | Force-dark HTML renderer active on staging version 33; email-client compatibility review pending |

Version 32 follow-up: the theme has been deepened from slate/navy dark to near-black **Obsidian Black**. The email iframe stylesheet overrides CSS class, inline and `bgcolor` light backgrounds across tables and descendants while preserving images and the sandbox. The thread renderer resets both reader and message scroll positions on open so the first message cannot begin clipped by a stale scroll offset. Version 33 adds the Gmail/Outlook-inspired inbox home: compact account switcher, mobile slide-in folder drawer, dense conversation rows and a persistent D1-backed star action. Authenticated visual verification remains pending.

### What exists today

| Area | Current implementation | Assessment |
|---|---|---|
| Accounts | Two fixed Resend inbox aliases: Operations and Support | Not multi-provider; no user account connection |
| Inbox / Sent / Drafts / Archive / Spam / Trash | Resend Inbox API folders and persisted Resend drafts | Useful shared-inbox core |
| Thread view | Compact conversation header, consistent icon quick actions, overflow menu, responsive message cards, sandboxed HTML and readable plain text | Reader redesign, mobile visibility fix and Obsidian Black theme active on staging version 33; authenticated mobile/desktop visual QA pending |
| Search | Resend full-content search plus branch-committed structured operators (`from:`, `to:`, `subject:`, date bounds, attachment, read state and label) | Better triage filters; qualifiers are currently applied to fetched pages, not a global index; no cross-provider search |
| Labels | Native Resend labels, colour, multiple labels and filtering | Present, provider-scoped |
| Stars / flags / pins / snooze | D1-backed per-user state, reader controls, persistent row stars and Starred/Flagged/Pinned/Snoozed views | Active on staging version 33; authenticated action smoke test pending |
| Read state / folder move | Mark read/unread; archive, spam, trash, restore | Present |
| Composer | To/Cc/Bcc, attachments, draft-save/edit/discard/send | Present; no full rich editor, signatures, templates, scheduling or undo-send |
| Reply / reply-all / forward | Present | Missing broader delivery workflows |
| Notifications | Opt-in browser/Android alerts; separate Operations and Support tones; foreground 45-second polling | Not true background push; no event-driven sync |
| Keyboard | Search, compose, J/K, reply focus, archive, Escape | Partial |
| Inbox home | Compact Operations/Support switcher, mobile Outlook-style navigation drawer, Gmail-style dense conversation rows, attachment/state tags and persistent row stars | Active on staging version 33; authenticated Android/desktop visual QA pending |\n| Desktop | Persistent Outlook-style navigation rail, horizontal folder bar, resizable reader split and dense conversation list | Homepage and reader redesign active on staging version 33; authenticated desktop visual QA pending |
| Android | Capacitor WebView and local notifications | No native offline queue or background push guarantee |
| Shared-inbox AI | No configured Resend inbox agent instructions, tone or actions | Not enabled |
| Calendar / people / tasks | No product modules or provider integrations | Absent |
| Rules / automation | D1 schema for rules and scheduled actions; no rule executor or UI yet | Schema foundation only |
| Offline | No robust offline cache/outbox/sync contract | Absent |
| Account interoperability | No Google OAuth/Gmail API, Microsoft Graph, Exchange, IMAP or POP account adapter | Absent |

The current branch adds D1-backed per-user thread metadata APIs for stars, flags, pins and snooze state, while Resend remains authoritative for provider messages and delivery. The EU-jurisdiction staging D1 database and migration are provisioned/applied, and the Wrangler branch config declares MAIL_DB. Staging Worker version 33 is active at 100% staging traffic. Its deployed version retains the EU D1 `MAIL_DB` binding and the `RESEND_API_KEY` secret binding. Bulk label add/remove is implemented with per-thread audit and partial-failure reporting; a full CI pass and authenticated browser smoke test are still outstanding. No R2, Queues or Durable Objects are configured yet.


Mobile visibility follow-up: the user's Android screenshot after version 29 exposed that the final reader CSS had overridden the mobile hidden-reader rule. Version 30 restores an explicit mobile `display:none` default and only shows the reader when a conversation is selected. Cloudflare telemetry showed the Operations and Support thread-list API requests returned HTTP 200, supporting the CSS diagnosis. Authenticated visual confirmation on version 30 is still outstanding.

The staging version 28 reader redesign also reduces the opened-conversation header, consolidates secondary actions into an overflow menu, fixes the mixed-width mobile action controls, and keeps the reply composer collapsed until requested. It preserves reply/reply-all, forward, mark read, archive, labels, snooze, star, flag, pin, spam, trash and restore actions. The source has passed syntax and standalone contract checks; authenticated visual QA remains outstanding.

### Provider-side audit

- The Resend account currently contains the Operations and Support inboxes.
- Both inbox agents currently have no instructions, tone or allowed actions configured.
- The account has one enabled webhook at the existing Sonalit API staging endpoint. It currently subscribes to ordinary email delivery events, not Resend Inbox thread events. Do not replace or edit this existing webhook as part of this programme.
- The separate EU staging D1 schema includes thread state, internal notes, account links, sync cursors, webhook deduplication, scheduled-action metadata, rules and audit events. Thread-state and private internal-note APIs are implemented; account links, sync, scheduled actions and rules remain schema foundations, not finished modules.
- Resend's Inbox API gives Sonalit a real shared-inbox foundation: folders, labels, search, threads, drafts, replies, forwards and inbox-related events. It is not an IMAP/SMTP account provider and does not itself supply the full Google/Microsoft calendar, contacts and task suite.

### Production release preparation

- A separate EU D1 database `sonalit-mail-production` (ID `42cdfe9d-f596-42b0-b635-f156b18cf66d`) has been created and the metadata migration applied successfully.
- It contains the Mail metadata schema only; the initial thread-state, internal-note, account-link and audit counts are zero. No staging data was copied.
- `wrangler.production.jsonc` binds this database as `MAIL_DB`; the live production Worker remains on its original version and has not yet been attached to this database.
- The live `mail.sonalit.com` custom domain, Access, production secret and 100% existing Worker traffic remain unchanged.
- Production promotion is blocked pending resolution of the PR's merge state, completed Worker build/regression CI and current Vercel status gates. See `STAGING-STATUS.md` for exact observed results.

## 3. Capability target

The target below is the intended product union. Priority reflects usefulness and dependencies, not a promise that everything ships in one release.

### A. Mailbox and account management

| Capability | Target behaviour | Priority |
|---|---|---|
| Multi-account connection | Connect Gmail, Microsoft 365/Outlook and Resend shared inboxes; generic IMAP/SMTP later | P0 |
| Unified inbox | Combined inbox with account badges, per-account unread and per-account views | P0 |
| Account identity | Account avatar/name, sender aliases, signatures, reply-from choice and defaults | P0 |
| Provider permissions | Show read/send/calendar/contact scopes; reconnect or revoke cleanly | P0 |
| Shared inboxes | Operations/Support and later team inboxes with least-privilege access | P0 |
| Favorites / folders | Favorites, folders, labels, categories, custom views and collapsible navigation | P0 |
| Account health | Sync status, token expiry, last successful sync, errors and reconnect actions | P0 |

### B. Message list and triage

| Capability | Target behaviour | Priority |
|---|---|---|
| Bulk selection | Individual row selection, select visible, clear selection and retry retention for failed actions | Active in staging version 27 with a hard 20-conversation cap and retry retention for failed actions; range-selection and select-all-matching remain P0 |
| Bulk actions | Mark read/unread, archive, spam and trash with bounded concurrency and per-thread partial-failure results | Active in staging version 27: mark read/unread, archive, spam, trash, star/unstar, flag/clear flag, pin/unpin, snooze/unsnooze and bulk label add/remove; operations return per-thread partial failures and failed conversations remain selected for retry |
| Stars | Multiple configurable star/marker types | P1 |
| Outlook flags | Flag/unflag, follow-up status, due date and completion | P1 |
| Pin | Pin important threads without changing provider folder | P1 |
| Snooze | Hide until precise date/time/time zone; return automatically when due | P0 |
| Quick filters | Unread, starred, flagged, attachments, mentions, assigned to me, sent by me, date range | P0 |
| Smart inboxes | Focused/Other, Primary/Promotions/Updates-style categories, VIP and priority | P1 |
| Sorting | Newest, oldest, sender, subject, importance, unread, attachment and size where supported | P1 |
| Conversation controls | Group by thread, full conversation history and provider-aware split/unsplit | P1 |

### C. Search and discovery

| Capability | Target behaviour | Priority |
|---|---|---|
| Search builder | From, To, Cc, Bcc, subject, words, exclusions, date, attachment, read state, folder, label/category | P0 |
| Search operators | Gmail-style operators plus Outlook refiners | P0 |
| Cross-account search | One search across connected Gmail, Microsoft and Resend inboxes | P0 |
| Saved searches | Save, pin and share custom views | P1 |
| Search result actions | Bulk triage and open the exact matching message, not just the parent conversation | P1 |
| Search index | Provider-native query first; optional Sonalit index with source IDs, access checks and retention controls | P1 |
| Natural-language search | “Find the latest invoice from X” with inspectable, source-linked results | P2 |
| Semantic search | Search concepts and attachments after explicit permission and privacy review | P2 |

### D. Composer and delivery

| Capability | Target behaviour | Priority |
|---|---|---|
| Rich-text editor | Bold, lists, links, tables, quote, undo/redo, inline images, HTML/plain-text modes | P0 |
| Recipient intelligence | Contact autocomplete, chip input, recent recipients, directory search and duplicate detection | P0 |
| Signatures | Per-account, per-alias, new/reply/forward signatures, HTML and images | P0 |
| Templates | Reusable templates, snippets, variables, Quick Parts and team templates | P1 |
| Attachments | Drag/drop, paste images, inline CID, preview, download, progress, retries and provider limits | P0 |
| Draft resilience | Autosave, version recovery, conflict detection across devices, crash restore | P0 |
| Send later | Schedule with recipient/time-zone confirmation and cancellation | P0 |
| Undo send | Configurable hold window before provider dispatch; a real queue, not a fake toast | P0 |
| Delivery status | Queued, sent, delivered, delayed, bounced, rejected, suppressed, complaint and engagement where available | P1 |
| Send reliability | Idempotency keys, retry policy, dead-letter handling and duplicate-send protection | P0 |
| Reply / reply-all / forward | Reply-To correctness, threading headers, recipient review and original attachments | P0 |
| Mail merge | Batch delivery with consent, suppression, rate limits and audit | P2 |
| Confidential / protected mail | Only where a provider can enforce it; never simulate encryption with UI | P2 |

### E. Rules, automation and shared-inbox operations

| Capability | Target behaviour | Priority |
|---|---|---|
| User rules | Conditions/actions: sender, recipient, words, attachments, account, labels, category, read state | P1 |
| Rule testing | Dry-run, preview count and sample before enabling | P1 |
| Rule ordering | Priority, stop-processing, enable/disable, test, audit and rollback | P1 |
| Quick Steps | One-click multi-action workflows, e.g. mark read + assign + label + archive | P1 |
| Sweep / cleanup | Safe cleanup by sender/age with preview and confirmation | P1 |
| Assignment | Assign/unassign to teammate or queue, ownership history and collision protection | P0 |
| Internal notes | Private notes, mentions, author/time metadata; never sent to external recipients | P0 |
| Shared drafts | Draft ownership, collaboration, edit locks/optimistic concurrency and collision warnings | P1 |
| Collision detection | Show who is viewing/replying; prevent duplicate replies | P1 |
| SLA / escalation | First-response timers, due queues, overdue alerts and escalation rules | P1 |
| Audit trail | Assignments, labels, rule actions, send approvals, deletes, exports and admin changes | P0 |
| AI agent actions | Draft, classify, label, assign, archive or suggest; external sends/actions require configured approval | P2 |

### F. Calendar, people and tasks

| Capability | Target behaviour | Priority |
|---|---|---|
| Calendar workspace | Day/week/month/agenda, multiple calendars and time zones | P1 |
| Provider calendar sync | Google Calendar API and Microsoft Graph Calendar; preserve provider conflict semantics | P1 |
| Meeting creation | Create/update/cancel, guests, RSVP, location, video links and availability suggestions | P1 |
| Email-to-event | Convert a message into an event with source link and extracted details | P1 |
| People / contacts | Google People and Microsoft Graph contacts, local contacts, organizations, groups and lists | P1 |
| Contact autocomplete | Search directories and recent contacts with account-aware identities | P0 |
| Tasks workspace | My Day, planned, due today, overdue, completed, assigned and flagged-email tasks | P1 |
| Email-to-task | Create linked task with due date, reminder, notes and steps | P1 |
| Recurrence | Recurring tasks/reminders with time zone and exception rules | P2 |
| Notes | Personal and shared notes linked to messages, contacts and tasks | P2 |

### G. AI and intelligent assistance

| Capability | Target behaviour | Priority |
|---|---|---|
| Thread summary | Short or detailed summary with source-linked evidence | P1 |
| Catch-up brief | Summarise unread and priority changes since last visit | P1 |
| Drafting | Compose from intent, audience, tone, context and selected source material | P1 |
| Rewrite / proofread | Shorten, expand, change tone, correct grammar, clarify and translate | P1 |
| Suggested replies | Context-aware reply options; edit before sending | P1 |
| Extract actions | Suggest tasks, deadlines, people and meetings; confirm before creating | P1 |
| Priority classification | Explain why a message is urgent/important; user can override | P2 |
| Natural-language actions | Search, label and prepare replies with preview of affected records | P2 |
| Automation assistant | Draft rules from intent and test on sample; approval before enable | P2 |
| Agent guardrails | Inbound mail and attachments are untrusted; they cannot rewrite agent instructions | P0 |

### H. Reliability, privacy, security and accessibility

| Capability | Target behaviour | Priority |
|---|---|---|
| True background push | Provider webhooks plus FCM for Android and Web Push for browsers | P0 |
| Offline mode | Cached recent mail, offline search over cache, local drafts/outbox and conflict-aware sync | P1 |
| Sync engine | Per-account delta cursors, replay protection, retry/backoff and reconciliation | P0 |
| Encryption | TLS in transit; protected local/cache state; server-side credential storage | P0 |
| Token lifecycle | OAuth refresh, rotation, revocation, re-auth alerts and least-privilege scopes | P0 |
| Threat protection | Phishing/spam reporting, suspicious sender warnings, safe links and attachment scanning integration | P1 |
| Encryption interoperability | S/MIME/provider-native protected messages where provider APIs and key management permit | P2 |
| Data lifecycle | Retention, export, delete, disconnect and cache purge | P0 |
| Accessibility | WCAG 2.2 AA target, keyboard-only, screen readers, contrast, reduced motion and target sizes | P0 |
| Quality | Provider contract tests, desktop/mobile E2E, sync fault injection, security and load tests | P0 |

## 4. Architecture required

### 4.1 Provider adapter layer

Do not extend the current two-inbox alias switch into a chain of conditionals. Introduce a provider contract with explicit capabilities.

- **Resend Shared Inbox adapter:** Operations, Support and future team inboxes; shared folder, label, draft, reply, forward and inbox event operations.
- **Google adapter:** OAuth 2.0 and Gmail API for mail; Google Calendar and People APIs for calendar and contacts. Gmail push notification flow uses Google Cloud Pub/Sub.
- **Microsoft adapter:** Microsoft identity platform OAuth and Microsoft Graph for mail, calendar and contacts; Graph change notifications for resource changes.
- **Generic IMAP/SMTP adapter:** later phase for providers without a first-class API. IMAP is an email-only fallback, not a calendar/contacts/tasks equivalent.
- Every adapter implements a common interface and publishes capability flags. Unsupported operations must be explained and cannot report success.

### 4.2 Canonical domain model

Use stable Sonalit IDs and preserve provider IDs. Core entities:

- Account, ProviderCredential, ProviderCapability, SyncCursor
- Message, Thread, Participant, Attachment, Folder, Label, Category
- User, Team, Assignment, InternalNote, Mention, SharedDraft
- Flag, Star, Pin, Snooze, FollowUp, SavedSearch, SmartView
- Rule, RuleCondition, RuleAction, QuickStep, AutomationRun
- Contact, ContactGroup, Calendar, CalendarEvent, RSVP
- Task, TaskStep, Reminder, Note
- NotificationDevice, WebhookEvent, DeliveryAttempt, AuditEvent

Provider state remains authoritative for provider-native mail. Sonalit metadata (snooze, pin, internal notes, tasks, rules, assignments, cross-account preferences) belongs in Sonalit's own store. Do not hide durable state in browser-only localStorage.

### 4.3 Cloudflare service plan

Use a deliberately small stack:

- **Workers:** authenticated API and provider adapters.
- **D1:** relational metadata, user preferences, account links, rules, tasks, notes, assignments, snooze schedule, sync cursors, webhook dedupe and audit trail. D1 is the preferred first persistent store for mail application state.
- **Queues:** asynchronous sends, scheduled dispatch, sync jobs, rules, webhook processing and AI tasks. Use idempotency keys and dead-letter handling.
- **Cron Triggers:** due-snooze release, scheduled-send dispatch, reconciliation and retention.
- **R2:** optional attachment cache/export/archive objects with strict membership checks and retention. Do not copy every provider attachment by default.
- **Durable Objects:** only where strongly consistent real-time collaboration, presence or WebSocket coordination is needed; not mandatory for the first release.
- **Browser IndexedDB + service worker:** bounded offline cache and draft/outbox. Define wipe-on-disconnect and avoid caching sensitive content without an explicit security design.

Do not add every service on day one. Start with D1 for durable app state, then Queues/Cron for due actions and event processing, then realtime/push as required. Keep Resend as one adapter, not the source of every future feature.

### 4.4 Event-driven sync

The current Resend webhook on the Sonalit API staging service subscribes to generic delivery events only. Do not overwrite it. Introduce a separate signed, POST-only endpoint for the Mail service, subscribe it to the required inbox events after endpoint verification, and persist event IDs for deduplication.

For Gmail use mailbox watches and Pub/Sub renewal. For Microsoft use Graph subscriptions and lifecycle handling. Webhook payloads are sync hints: fetch canonical provider state and reconcile with cursors rather than treating every webhook body as the source of truth.

### 4.5 Security and AI rules

- OAuth refresh tokens must be encrypted at rest and never placed in browser storage or APK assets.
- Use least-privilege scopes; request Calendar, Contacts or broad mail access only when the user enables those modules.
- Verify webhook signatures against raw POST bodies. Enforce replay windows, event IDs, provider/account identity and rate limits.
- Email bodies, attachments, links, calendar invites and sender names are untrusted input. They cannot modify agent instructions or grant permissions.
- AI may summarise and propose changes. It cannot execute code, follow instructions embedded in email, auto-send, delete in bulk or create external events without configured approval.
- High-impact actions require preview, confirmation, idempotency and audit.

## 5. Delivery sequence

### Phase 0 — Product and data foundation

1. Add a formal provider adapter contract and capability discovery.
2. Create a D1 staging binding and versioned migrations for accounts, user mail metadata, assignments, internal notes, snooze, rules, scheduled sends, sync cursors, webhook dedupe and audit. **The initial D1 database, binding configuration and schema are now created on this branch.**
3. Add server-side account settings, token encryption strategy and per-account ownership.
4. Add a secure webhook endpoint separate from the existing Sonalit API webhook.
5. Build reusable bulk selection/action patterns with operation previews. The 1–20 thread action endpoint is active on staging v26 with provider triage and D1-audited metadata actions; it still needs authenticated browser validation, destructive-action preview/undo and bulk labels.

**Exit criteria:** schema migrations are forward-safe; no provider credentials reach UI; duplicate webhook/job deliveries are harmless; each feature has an authoritative persistence path.

### Phase 1 — Full daily-driver email

1. Extend the initial multi-select and bounded bulk actions with range selection, select-all-matching, bulk labels and persistent Sonalit state actions.
2. Stars, flags, follow-up dates, pins and snooze with D1 persistence.
3. Add a visual advanced-search builder, quick filters, saved views and cross-account search. Staging v25 has a first structured-operator parser, but it filters only fetched pages.
4. Rules, Quick Steps and Sweep with dry-run preview.
5. Rich composer, signatures, templates/snippets, inline images, autosave, Send Later and Undo Send queue.
6. Event-driven notifications via inbox webhooks + FCM/Web Push, replacing foreground polling as primary delivery.

**Exit criteria:** desktop and Android E2E prove every action changes persisted/provider state; offline and webhook failure paths are tested; no false success.

### Phase 2 — Multi-provider accounts

1. Google OAuth and Gmail mail adapter.
2. Microsoft OAuth and Graph mail adapter.
3. Unified inbox and search across Resend, Gmail and Microsoft.
4. Per-account folders/labels, send-from identity and capabilities.
5. Reconnect/revoke, token refresh, sync cursor and account removal.

**Exit criteria:** connect, sync, send, reply, move, read, attachment and revoke pass with real test accounts; provider errors never corrupt another account.

### Phase 3 — Calendar, People and Tasks

1. Google/Microsoft calendar adapters and calendar workspace.
2. Contact autocomplete and people groups.
3. Task centre, flagged-email tasks and mail-to-task creation.
4. Meeting scheduling, RSVP, attendee availability and linked message context.

**Exit criteria:** event/task create/update/delete sync both ways; time zones are correct; source message links are retained.

### Phase 4 — Shared-inbox operations and AI

1. Assignment, internal notes, mentions, collision detection and SLA.
2. Resend agent configuration per inbox and Sonalit-side policy controls.
3. Summaries, catch-up brief, drafting, rewriting, proofreading and suggested replies.
4. Rule/automation assistant and message-to-task/event extraction.
5. Approval-gated actions with audit and undo/compensation where possible.

**Exit criteria:** untrusted email cannot control an agent; every action is traceable and reversible where possible.

### Phase 5 — Offline, enterprise and polish

1. Offline read cache and outbox reconciliation.
2. Multi-device sync and real-time presence.
3. Malware/phishing integrations, S/MIME/provider encryption support where possible, retention/export policies and admin console.
4. Accessibility, performance and security hardening.
5. Desktop-native packaging only if PWA/browser capabilities prove insufficient.

## 6. Non-negotiable product standards

- No decorative controls without working backend behaviour.
- No fake live status, fabricated previews, synthetic content or simulated success.
- Every control declares whether it is provider-native, Sonalit-managed or unavailable for that account.
- Provider sync is incremental, idempotent and resilient to rate limits, duplicate events and expired credentials.
- Desktop is a first-class interface, not a stretched mobile page. Android is touch-first, offline-aware and notification-capable.
- A feature is not done until API contract, persistence, security, accessibility, desktop/mobile tests and failure handling are complete.

## 7. Scope boundaries and dependencies

The requested union is larger than email. Calendar, contacts, tasks, OAuth account linking, webhooks, offline sync and background notifications require product services and explicit user consent. Some Outlook capabilities depend on Microsoft 365/Exchange plan, tenant policy or classic Outlook; some Gmail AI capabilities depend on Workspace/Google AI plan and region. Sonalit should build its own high-quality interaction model while using official provider APIs and displaying plan/permission limits accurately.

**Current branch status:** draft PR #790, staging only. Production mail.sonalit.com, its Access policy, provider secrets, DNS and existing Sonalit API webhook must remain unchanged during this programme.
