# Sonalit Mail staging status

**Date:** 30 December 2026  
**Branch:** `feat/sonalit-mail-staging`  
**PR:** [#790 — draft, unmerged](https://github.com/fleetsatpro/Sonalit/pull/790)

## Active staging deployment

- **Hostname:** https://sonalit-mail-staging.griffinonyari.workers.dev
- **Worker:** `sonalit-mail-staging`
- **Active version:** 24
- **Version ID:** `60b30168-b373-41cc-832b-824fe0228bf4`
- **Deployment:** `1075664a-046c-4559-a917-b9fc9117c79f`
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

## Validation boundary

- Worker module, embedded client JavaScript and HTML template parsing passed on the current branch after the notes/pinned additions.
- Cloudflare Worker Build Validation, standalone Mail contract tests, tenant-isolation/AI-routing tests, Android debug APK and Standby Backend checks passed for the earlier version-22 source baseline.
- The latest notes/pinned source changes did not get a fresh completed GitHub Actions run in the connector. Do not treat the earlier green result as CI approval for every line in version 24.
- No authenticated browser smoke test of the new state/note actions has been completed in this session. The staging page remains protected by Access; do not bypass or weaken that gate.

## Production isolation

The production Worker `sonalit-mail` remains at version `8d6e3f99-9cf7-4b3d-93bf-78cbb6393593`, deployment `936952fd-0cac-4a0b-9002-7a98199920f3`, 100% production traffic. Its bindings remain `ACCESS_AUD`, `APP_ORIGIN` and `RESEND_API_KEY`. It does **not** have the staging D1 binding.

No production custom domain, Access policy, secret, MX, SPF, DKIM, DMARC, Email Routing record, sender DNS, Sonalit API Worker or existing API webhook was changed in this work. PR #790 remains draft and unmerged; no production promotion has occurred.

## Product parity roadmap

See [PRODUCT-PARITY-ROADMAP.md](PRODUCT-PARITY-ROADMAP.md) for the full capability matrix, multi-provider architecture, priorities and phased implementation plan.
