# Sonalit Mail — release verification and deployment status

**Date:** 30 December 2026  
**Branch:** `feat/sonalit-mail-staging`  
**PR:** [#790 — open, ready for review, unmerged](https://github.com/fleetsatpro/Sonalit/pull/790)

## Staging deployment

- **URL:** https://sonalit-mail-staging.griffinonyari.workers.dev
- **Worker:** `sonalit-mail-staging`
- **Active version:** 33 (`0ef28140-d887-4334-9169-f8522022d37c`)
- **Deployment:** `3550a755-b5cf-484d-bcb3-0d6b336f362d)
- **Traffic:** 100% staging
- **Bindings:** EU staging D1 `MAIL_DB` (`05172e54-5493-4405-a79b-948bf447856b`) and existing `RESEND_API_KEY` secret.
- Cloudflare Access remains enabled for the staging hostname.

## What is implemented on staging

### Inbox homepage
- Compact Operations / Support switcher.
- Mobile hamburger drawer reuses existing Operations / Support mailboxes, folders and labels; backdrop closes it and navigation selections dismiss it.
- Dense conversation rows show sender, timestamp, subject, message-derived preview, unread state, attachment/message/label indicators.
- Conversation star buttons persist using the authenticated `/api/thread-state` D1-backed endpoint.
- Desktop keeps the persistent Outlook-style navigation rail and folder bar.

### Message reader and dark theme
- Obsidian Black: near-black graphite, low-luminance steel-blue undertones, silver text and restrained polished-gold accents.
- Dark surfaces cover the mailbox, navigation, dialogs, compose, labels, notification settings, notes and reply dock.
- Incoming HTML email stays in a sandboxed iframe; backgrounds from inline styles, classes, `bgcolor`, tables and cells are forced dark. Links use gold; images are not inverted.
- Compact action rail with secondary actions in the overflow menu.
- Collapsed reply dock, expandable/collapsible composer and `R` shortcut.
- Reader and message scroll offsets reset to the top when a conversation opens.
- Mobile empty-reader overlay remains hidden until a thread is selected.

### Productivity and shared inbox
- Inbox, Sent, Drafts, Archive, Spam, Trash, labels, search, reply/reply-all, forward and attachments.
- D1-backed per-user star, flag, pin and snooze state plus Starred / Flagged / Pinned / Snoozed views.
- Private internal notes with list/create/soft-delete and D1 audit; currently private to the verified Access identity, not team-wide shared collaboration.
- Bulk read/unread, archive, spam, trash, star, flag, pin, snooze and label add/remove. Selection capped at 20 conversations; labels are mailbox-validated; provider operations use bounded concurrency and report partial failures.
- Structured search supports sender, recipient, subject, dates, attachment, read state and label. Structured qualifiers currently operate on fetched pages; this is not cross-provider global search.

## Verification performed

- Worker module syntax: **passed**.
- Embedded client syntax: **passed**.
- Full standalone `contract-check.mjs` assertions executed against fetched branch files in a Node-compatible harness: **passed**.
- Production and staging Wrangler JSON configuration parsing: **passed**.
- HTML duplicate-ID scan: **none found**.
- The suite verifies 62 existing Mail feature contracts plus current mobile drawer, persistent star, Obsidian Black, dark email rendering, production/staging binding separation and manual APK release assertions.
- GitHub Cloudflare Pages check for the current PR head `2c2d7e304aa9d898656e221424889beb4199b46b`: **success**. Preview: https://137672b7.sonalit.pages.dev
- Supabase Preview check: **skipped** (this branch has no Supabase branch configured; Sonalit Mail uses Cloudflare D1).
- GitHub Actions Cloudflare Worker Build Validation: **no run returned for this PR head**. A completed full CI pass is therefore not claimed.
- Vercel status contexts for `sonalit` and `sonalit-api-recovery`: **failure — deployment rate limit** (`api-deployments-free-per-day`). Latest READY Vercel preview deployments are on earlier commits; a deployment for the exact current PR head was not found.
- Codex review: was reported **running** on the latest PR head when last inspected; no completed review result or approval was returned.
- Authenticated Android and desktop visual interaction tests have not been performed by this verification pass.

## Production metadata database — prepared, not attached to the live Worker

A separate production D1 database has been created and migrated so production can persist stars, flags, pins, snoozes and internal notes without using staging data:

- **Name:** `sonalit-mail-production`
- **ID:** `42cdfe9d-f596-42b0-b635-f156b18cf66d`
- **Jurisdiction / region:** EU / EEUR
- **Read replication:** disabled
- **Migration:** `migrations/0001_mail_metadata.sql` applied successfully.
- **Schema:** 10 tables including `mail_thread_state`, `mail_internal_notes`, `mail_audit_events`, account links, sync cursors, rules and scheduled actions.
- **Initial row counts:** thread state 0, internal notes 0, account links 0, audit events 0.
- No staging data was copied.

The production Wrangler config on this branch now declares the production-only `MAIL_DB` binding to this database. The live production Worker has **not** been updated to bind it yet.

## Live production baseline — unchanged

- Worker: `sonalit-mail`
- Active version: `8d6e3f99-9cf7-4b3d-93bf-78cbb6393593`
- Deployment: `936952fd-0cac-4a0b-9002-7a98199920f3`
- Traffic: 100% on the existing version.
- Existing production bindings: `ACCESS_AUD`, `APP_ORIGIN=https://mail.sonalit.com`, `RESEND_API_KEY`.
- Custom domain `mail.sonalit.com` remains enabled.
- No production Worker version/traffic, Access policy, custom domain, DNS/MX/SPF/DKIM/DMARC, email routing, secrets or existing Sonalit API webhook has been changed.
- Official signed Android APK publishing is now manual (`workflow_dispatch`) rather than an automatic side effect of merging the web Worker.

## Release decision

**Not yet promoted.** The source/contract checks pass and Cloudflare Pages preview succeeds, but GitHub Actions has not returned the Worker build/regression workflow, Vercel reports two build-rate-limit failures, Codex review was still running, and GitHub currently reports the PR as not mergeable (`mergeable_state=dirty`). These are not represented as green. Keep production on its current Worker until these release gates are resolved.

See [PRODUCT-PARITY-ROADMAP.md](PRODUCT-PARITY-ROADMAP.md) for the wider multi-provider Gmail / Outlook programme and remaining feature gaps.
