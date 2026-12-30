# Sonalit Mail staging status

**Date:** 30 December 2026  
**Branch:** `feat/sonalit-mail-staging`  
**PR:** [#790 — draft, unmerged](https://github.com/fleetsatpro/Sonalit/pull/790)

## Active staging deployment

- **Hostname:** https://sonalit-mail-staging.griffinonyari.workers.dev
- **Worker:** `sonalit-mail-staging`
- **Active version:** 33
- **Version ID:** `0ef28140-d887-4334-9169-f8522022d37c`
- **Deployment:** `3550a755-b5cf-484d-bcb3-0d6b336f362d`
- **Traffic:** 100% staging
- **Cloudflare Access:** separate staging Access application; authorised email sign-in required.

## Active staging bindings

- `MAIL_DB` — D1 database `sonalit-mail-staging`, ID `05172e54-5493-4405-a79b-948bf447856b`, EU jurisdiction / EEUR.
- `RESEND_API_KEY` — existing server-side secret binding. Secret value is not inspected or stored in source.

The initial D1 migration `migrations/0001_mail_metadata.sql` is applied. It creates thread-state, internal-note, account-link, sync-cursor, webhook-event, scheduled-action, rule, rule-run and audit tables. It contains application metadata only; no mail bodies or attachments have been copied into D1/R2.

## Active feature slice

- Star / unstar, flag / clear follow-up, pin / unpin and snooze / unsnooze.
- Starred, Flagged, Pinned and Snoozed navigation views on desktop and mobile.
- Per-user state is stored in D1 and scoped by verified Cloudflare Access identity, Resend provider and fixed Operations/Support inbox alias.
- Internal conversation notes: list, create and soft-delete in the message reader. Notes are stored in D1, audited and excluded from outbound email.
- Snooze presets: four hours, tomorrow at 09:00, next Monday at 09:00; expired snoozes stop appearing in Snoozed and return to Inbox filtering.

**Important boundary:** internal notes are currently private to the authorised Access identity. Team-wide assignment, mentions, shared-note permissions and real-time collaboration are not implemented yet.

## Staging version 33 — active
- Homepage redesign: mobile Gmail/Outlook-inspired inbox with a 60 px command bar, compact Operations/Support segmented switcher, compact inbox heading and All/Unread controls; the previous oversized stacked account and folder panels have been removed.
- Mobile navigation: a hamburger opens the existing mailbox/folder rail as a slide-in drawer with a backdrop. The same account/folder controls remain available on desktop through the persistent Outlook-style left rail and horizontal folder strip.
- Conversation list: dense flat rows with sender, timestamp, subject, preview, tags/attachment indicators and a persistent star control. Star toggles write through the existing authenticated `/api/thread-state` endpoint to per-user D1 state.
- The new homepage preserves the near-black Obsidian palette, gold edge accents, mobile empty-reader visibility fix, dark email renderer and message-reader scroll reset.
- Visual system deepened to **Obsidian Black**: near-black graphite replaces lighter slate/navy panels; steel-blue remains a low-luminance undertone, with gold confined to precise edges, focus and primary actions. Browser chrome theme colour is now `#04070c`.
- HTML email frames now receive an enforced dark stylesheet for the document, CSS-class backgrounds, inline background styles, `bgcolor` attributes, tables and cells. Text uses high-contrast cool silver; links use gold. Images are not inverted and the existing iframe sandbox/CSP remain in place.
- Conversation reader and message-scroll offsets are reset to the top whenever a thread is rendered/opened, preventing stale scroll position from clipping the first message.

- Visual system: **Obsidian Steel** — midnight graphite and brushed-metal surfaces, layered navy/blue panels, cool steel typography, and restrained polished-gold edge highlights for active states, focus, borders and primary actions.
- Dark mode is now the default across mailbox navigation, conversation list, opened message reader, reply dock, compose form, command palette, labels, notification settings and private notes. Browser theme metadata now advertises dark chrome.
- Message HTML remains isolated in its sandboxed email frame; the dark app chrome does not force-invert incoming email content.

- Message reader redesign: compact header, consistent 36–38 px icon actions, one overflow menu for secondary actions, tighter sender/message cards and a conversation-first scroll area. The prior mixed-width action grid has been removed from the active reader markup.
- Reply dock now starts collapsed to a single-line action and expands only when composing; it supports collapse, keeps the existing reply-all and send behaviour, and the `R` shortcut opens the composer.

- Commits `9da2f7423a899a219a04862655a3db6104df0f96`, `b00d535517d297f8e8874ee57605795d1f8ed75e` and `b9907b15a04cc3b7956c3698f8b00a920e9f6a25` add bounded provider bulk actions, D1-audited star/flag/pin/snooze bulk actions and structured search operators to `worker.mjs`, including a follow-up fix for whitespace tokenisation and label-ID matching.
- Bulk triage supports select-visible and per-thread selection, mark read/unread, archive, spam, trash, star/unstar, flag/clear flag, pin/unpin and snooze/unsnooze. The Worker validates 1–20 unique thread IDs; provider actions use bounded concurrency and both provider and D1 operations return partial failures.
- Bulk labels: select 1–20 conversations and choose 1–10 mailbox-owned label IDs; add preserves existing labels, while remove deletes only the selected labels. Mutations run four conversations at a time, return per-conversation partial failures and write D1 audit events.
- The selection UI enforces the same 20-conversation limit as the Worker API; failed conversations remain selected for retry.
- Search supports `from:`, `to:`, `subject:`, `after:`, `before:`, `has:attachment`, `is:read`, `is:unread` and `label:`. Structured qualifiers are local to the fetched page; free text remains Resend provider search. This is not yet cross-provider or full-mailbox indexed search.
- Version 27 is deployed to 100% staging traffic. Cloudflare readback confirms the D1 `MAIL_DB` binding and existing `RESEND_API_KEY` `secret_text` binding were retained; the source upload reported 3 ms startup time.

- Mobile reader visibility regression fixed in version 30: the late reader styling had overridden the mobile `display:none` rule, causing the empty reader pane to cover the conversation list. A final mobile-specific rule now hides the reader until `.show-reader` is set by an actual conversation selection.
- Cloudflare telemetry from the user's last Android session shows both Operations and Support `/api/threads` requests returned HTTP 200; this supports a client-side layout diagnosis rather than a failed mailbox request.

## Validation boundary

- Worker module and embedded application JavaScript syntax checks passed.
- All 62 pre-existing Mail source-contract tokens remain present; no duplicate HTML IDs were found.
- Twelve homepage source checks passed for the mobile drawer, toggle/backdrop handlers, close-on-navigation behaviour, persistent row-star API, compact account selector, mobile folder-drawer treatment, dense conversation rows, desktop horizontal folder strip, Obsidian Black theme, dark email reader and mobile empty-reader guard.
- Cloudflare accepted staging version 33; active deployment readback confirms version `0ef28140-d887-4334-9169-f8522022d37c` receives 100% staging traffic.
- EU D1 `MAIL_DB` and existing `RESEND_API_KEY` secret binding were retained. Upload startup time was 4 ms.
- GitHub Actions has not returned a completed CI run for the latest PR head. No full CI pass is claimed.
- No authenticated Android/desktop browser visual test has been completed after version 33. Source-level checks are not a substitute for a device review.
- Production Worker remains on version `8d6e3f99-9cf7-4b3d-93bf-78cbb6393593` with 100% production traffic; no production resources were changed.

## Production isolation

The production Worker `sonalit-mail` remains at version `8d6e3f99-9cf7-4b3d-93bf-78cbb6393593`, deployment `936952fd-0cac-4a0b-9002-7a98199920f3`, 100% production traffic. Its bindings remain `ACCESS_AUD`, `APP_ORIGIN` and `RESEND_API_KEY`. It does **not** have the staging D1 binding.

No production custom domain, Access policy, secret, MX, SPF, DKIM, DMARC, Email Routing record, sender DNS, Sonalit API Worker or existing API webhook was changed in this work. PR #790 remains draft and unmerged; no production promotion has occurred.

## Product parity roadmap

See [PRODUCT-PARITY-ROADMAP.md](PRODUCT-PARITY-ROADMAP.md) for the full capability matrix, multi-provider architecture, priorities and phased implementation plan.
