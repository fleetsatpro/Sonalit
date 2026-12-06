# Sonalit runtime recovery architecture (research and implementation plan)

Status: design review only; no production routing, data, secrets, or existing services changed.

Branch: `feat/cloudflare-runtime-recovery-20261206`

## Executive decision

Use Neon PostgreSQL as the sole authoritative relational store, Cloudflare Queues for asynchronous delivery, Cloudflare Durable Objects for authenticated realtime fan-out, and Cloudflare Workers for queue consumers and scheduled dispatch. Keep Vercel for the existing HTTP API/frontend until the Node backend has been deliberately decomposed. Keep R2 for evidence and backup objects.

Do not try to revive BullMQ by setting `DISABLE_REDIS=false` without a reachable Redis endpoint. Do not run the current long-lived Node worker entrypoints inside Vercel Functions. Do not use an in-memory queue, local timers, or Vercel request lifecycle hooks as durable job infrastructure.

A small Cloudflare Workers Paid subscription is the minimum credible production runtime for queue consumers and realtime. The Free plan is useful for a prototype, but its 10 ms CPU limit per invocation and daily request/operation quotas are not a safe assumption for Sonalit's production GPS, alerting, tenant-authenticated realtime and intelligence workloads. Confirm current account plan and spending controls before provisioning.

## Evidence from the repository

The current legacy backend has eight BullMQ queues in `backend/src/config/queue.js`:
- `gps`
- `alert`
- `notification`
- `email`
- `convoyReport`
- `convoyArchive`
- `device`
- `knox`

Queue defaults are five attempts, exponential backoff starting at 1 second, 1,000 completed jobs retained, and failed jobs retained. The module also registers repeat jobs for a 15-minute convoy recount and a 2-minute device heartbeat check.

The Redis client is created in `backend/src/config/redis.js`; `DISABLE_REDIS=true` deliberately returns no client and health reports `disabled`. This affects more than BullMQ: inspect all `getRedis()` call sites, rate-limit storage, distributed locks, Socket.IO adapter usage, and any cache/session state before removing Redis from the runtime contract.

Separate Node workers exist for GPS, alert, notification/email, convoy reports, Guardian device/Knox, and Intelligence. Intelligence is not simply a BullMQ consumer: `worker.intelligence.js` owns recurring collection, spatial evaluation, publication-boundary and recovery loops, with advisory-lock protection. It must be decomposed into bounded scheduled tasks, not replaced with a generic queue consumer that silently changes cadence.

Realtime is currently Centrifugo-specific:
- `backend/src/realtime/centrifugo.js` publishes through Centrifugo's HTTP API.
- It also calls `history_remove` and `unsubscribe`, both security-relevant for SJM channel roster rotation and revocation.
- Frontend clients use the Centrifuge client; see `apps/web/src/lib/centrifuge.ts`, `portalCentrifuge.ts`, and feature hooks.
A replacement therefore needs an explicit client protocol migration and server-side subscription authorization. Merely changing the backend publish URL is insufficient.

The existing database layer uses `pg`, tenant context, transaction-scoped RLS and a pool sized to 20 per process. Serverless deployments must use Neon pooled connections and a deliberately smaller per-instance pool. Migrations, backups and session-bound operations require the direct connection, not the transaction pooler.

## Recommended target topology

```
Browser / Sonalit Field / Portal
   | HTTPS (existing auth/API)
   v
Vercel Node API  ------------------------------+
   |                                            |
   | enqueue via authenticated internal API    | authenticated publish
   v                                            v
Cloudflare Queue Producer Worker          Realtime Gateway Worker
   |                                            |
   v                                            v
Cloudflare Queues                         Durable Object per channel/tenant
   |                                            |
   v                                            v
Queue Consumer Workers                    WebSocket clients
   |
   +--> Neon pooled PostgreSQL (business state, idempotency, outbox)
   +--> R2 (large evidence objects; messages carry object references only)
   +--> external providers (FCM, Resend, SMS, intelligence APIs)
```

The API should not be given unrestricted Cloudflare account credentials. It calls a narrow internal producer endpoint protected by a dedicated high-entropy service credential, request signing, strict schema validation, rate limits, and replay protection. Producer Worker bindings write to queues. Queue names and message schemas are allow-listed.

## Queue migration design

Use a versioned envelope, not a raw BullMQ payload:

```json
{
  "schemaVersion": 1,
  "eventId": "stable-uuid",
  "jobType": "gps.process",
  "occurredAt": "ISO-8601",
  "tenantId": "resolved-server-side",
  "aggregateId": "vehicle-or-resource-id",
  "correlationId": "request-or-workflow-id",
  "payload": {}
}
```

Rules:
1. Never trust `tenantId` from a client or queue payload. Resolve ownership from PostgreSQL before tenant-scoped reads/writes, matching the existing GPS worker's ownership-first pattern.
2. Persist an outbox row in the same PostgreSQL transaction as the business mutation. A dispatcher publishes the outbox row to Cloudflare Queue and marks it delivered only after successful enqueue. This closes the DB-commit/queue-send dual-write gap.
3. Consumers use `eventId` as a durable idempotency key. A unique constraint in PostgreSQL protects state-changing handlers from at-least-once redelivery.
4. Acknowledge only after the durable database transaction and any required provider idempotency confirmation have completed. Retry transient failures with bounded exponential backoff and jitter. Permanent validation/security failures go to a DLQ and raise an operational alert.
5. Keep messages small (IDs and R2 object keys, not images/PDF/base64). Respect the 128 KB message ceiling.
6. Do not promise strict FIFO ordering unless an explicit per-aggregate ordering design and its semantics are tested. GPS updates already need timestamp monotonicity; preserve the existing `last_ping < incoming_timestamp` guard.
7. Preserve retry semantics intentionally. Cloudflare Queues is at-least-once; duplicate delivery is normal. BullMQ repeat jobs need explicit scheduler records and unique run-slot keys in PostgreSQL.
8. Record enqueue, dequeue, attempt, latency, handler outcome, DLQ, and oldest-backlog-age metrics without logging credentials or sensitive payloads.

Suggested logical queues (not necessarily eight physical queues): `gps-ingest`, `operational-alerts`, `notifications`, `documents-reports`, `device-commands`, `intelligence-tasks`. Consolidate only where isolation, retry policy, throughput and retention requirements genuinely match.

### Job-specific requirements

- GPS: validate coordinates and timestamps; resolve vehicle ownership from DB; tenant-scoped transaction; reject stale/out-of-order fixes; persist accepted fix and history atomically; publish only after commit; idempotency by device/fix event identity.
- Alerts: dedupe on a stable alert fingerprint and cooldown window; persist alert before dispatch; provider sends must have delivery-attempt rows and provider idempotency where available.
- Notifications/email: preserve Resend provider integration, delivery status, retry policy, recipient consent and tenant boundaries. Never log message bodies or secrets.
- Reports/archives: generate from a stable snapshot; large files go to R2; queue payload carries object key and report ID; verify artifact checksum and status before marking complete.
- Device/Knox: validate command ownership and expiry; command issuance is an audited state transition, not a blind retry; never replay destructive device commands without command-level idempotency.
- Intelligence: split into bounded country/tenant/cycle tasks. Keep the publication boundary timezone-aware (Africa/Nairobi and per-country rules), maintain a durable run ledger, and use database lease/unique run-slot guards. Do not execute all collection and spatial work in one Worker invocation.

## Realtime migration requirements

A Durable Object is a good fit for channel fan-out and WebSocket hibernation. Use a stable object identity per authorized channel (or tenant shard), not a single global object. Authenticate the WebSocket handshake with a short-lived signed token minted by the existing API. The DO must validate issuer, audience, expiry, subject, tenant, role, channel allow-list and token version/roster epoch.

SJM requires stricter controls than ordinary fleet telemetry:
- A client may subscribe only to journeys and channels currently authorized by the API.
- Re-check or revoke membership on roster changes; short token TTL alone is not sufficient for immediate revocation.
- Preserve the current Centrifugo `history_remove` and `unsubscribe` security intent. Default to no retained history for sensitive SJM channels unless a reviewed encrypted/authorized history design is implemented.
- Do not trust channel names supplied by the browser.
- Separate portal/client, convoy operations, Guardian, and SJM channel namespaces.
- Rate-limit inbound messages and publish; clients should be read-only unless a narrowly authorized command protocol is implemented.
- Use WebSocket hibernation and serialized attachments; do not keep authorization state only in memory.
- Test reconnect, duplicate events, stale token, revoked roster, cross-tenant access and DO migration/rollback.

The current Centrifuge frontend clients are not wire-compatible with a bespoke Durable Object WebSocket endpoint. A protocol adapter or deliberate frontend migration is required. Keep Centrifugo running until all clients have moved and compatibility tests pass.

## Neon / database configuration

- Use the Neon pooled hostname (`-pooler`) for Vercel and Cloudflare short-lived request handlers.
- Use a direct connection for schema migrations, pg_dump/pg_restore, logical replication and session-bound features.
- Reduce the Node API pool size from 20 per serverless instance to a small value after measuring concurrency; a pool of 20 multiplied by horizontally scaled instances can exhaust the database.
- Use bounded connection/query timeouts, retry only safe transient connection failures, and avoid unbounded request retries.
- Do not rely on session-level advisory locks, LISTEN/NOTIFY, temporary tables or session SET state through transaction pooling. Use transaction-scoped advisory locks or durable lease rows with fencing tokens.
- Keep RLS context set inside each transaction using `SET LOCAL` / `set_config(..., true)`; never depend on connection/session state leaking between pooled requests.
- Ensure health checks distinguish DB reachability, migration/schema readiness, queue delivery, worker heartbeat, realtime handshake and external provider status. Return degraded when optional subsystems are absent; do not report global healthy merely because SQL SELECT 1 succeeds.

## Schedules and long-running work

Do not port a permanent Node `setInterval` loop to Vercel Functions. Use Cloudflare Cron Triggers to enqueue a bounded task or run a bounded handler. Use a durable run ledger with a unique key such as `task_name + scheduled_slot + scope_id`, plus a lease/fencing token to prevent overlap.

Use Cloudflare Workflows for genuinely multi-step, long-running work with step-level retries and durable progress. Use Queue consumers for short, independently retryable work. Keep expensive PDF/image/OCR tasks in a runtime that supports the required native dependencies (or a dedicated container); Cloudflare Workers may not be a drop-in host for Node native modules such as `sharp` or `tesseract.js`.

Vercel Cron is a fallback for bounded HTTP tasks, but schedule frequency and plan entitlements must be checked. It is not a replacement for a permanent worker daemon.

## Plan / cost guardrails

Cloudflare Workers Free currently documents 100,000 requests/day and 10 ms CPU per invocation; Queue Free includes 10,000 operations/day and 24-hour retention. A normal successfully consumed small queue message commonly costs three operations (write/read/delete), before retries and DLQ writes. Durable Objects Free storage is limited and CPU limits still apply. These quotas are unsuitable as an unverified production assumption for Sonalit's operational workload.

Cloudflare Workers Paid currently lists $5/month minimum, 1 million included standard Queue operations/month, configurable queue retention up to 14 days, and higher Worker CPU limits. Confirm current dashboard pricing, billing country/tax and spend limits before enabling. The architecture must alert on quota and backlog thresholds.

Vercel plan is currently understood to be Free/Hobby; do not assume Pro-only 30-minute function duration. Use request-bound API handlers only and keep durable work outside Vercel.

## Rollout plan (no production cutover until every gate passes)

### Phase 0 — Inventory and baseline
- Inventory every Redis call site, BullMQ producer/consumer, repeat job, rate limiter, Socket.IO adapter, Centrifugo channel and scheduler.
- Export a machine-readable mapping of queue name, job name, producer path, consumer path, tenant context, retry policy, side effects, and current observability.
- Baseline queue rates, GPS events/sec, alert bursts, peak connected clients, realtime message size, intelligence cycle duration, report runtimes and DB connection use.
- Verify the exact Cloudflare account, Workers plan, zones, existing Worker scripts, DNS, token scopes and spending controls.

### Phase 1 — Infrastructure in isolation
- Create a separate Worker project and dedicated queues; no existing Worker script or DNS route is overwritten.
- Create DLQs and consumers; set conservative batch sizes and retry limits.
- Create the Durable Object class and a non-production test namespace.
- Configure secrets with least privilege; never commit them or print them.
- Add health/metrics and a kill switch. Keep old Railway services and R2 volumes untouched.

### Phase 2 — Contract and integration tests
- Validate message schemas and producer authentication.
- Prove outbox dispatcher crash/restart behaviour.
- Prove duplicate delivery, retry, DLQ, timeout, provider 429, and partial batch failure.
- Prove RLS tenant isolation under pooled connections and concurrent tenants.
- Prove realtime token expiry, roster revocation, channel authorization, reconnect and cross-tenant denial.
- Run synthetic GPS data only in an isolated test tenant; never mix it into real operational telemetry.

### Phase 3 — Shadow / canary
- Shadow non-mutating events first. Compare results against the existing worker output.
- Canary one internal tenant and low-risk task; no real external notifications until explicitly approved.
- For GPS, compare derived alert/event decisions without double-writing live positions.
- Establish rollback to existing runtime before switching each queue producer.

### Phase 4 — Cutover
- Pause producers or use a dual-write outbox with a dedupe key.
- Drain or account for in-flight BullMQ jobs.
- Switch one queue family at a time.
- Keep a single authoritative consumer per event family; use database idempotency during transition.
- Move realtime clients by feature cohort, keeping Centrifugo until all clients and revocation paths are verified.
- Verify production SLOs and operational workflows, then decommission old service only after a measured soak period and owner approval.

### Phase 5 — Recovery and cost control
- Test restore from R2 backup and prove checksums.
- Test queue backlog replay and provider rate limiting.
- Alert on oldest message age, DLQ count, retry ratio, worker errors, DB pool saturation, WebSocket disconnects, and daily quota consumption.
- Configure Cloudflare spending limit and documented emergency disable procedures.

## Release gates

No PR merge or production cutover until:
- Unit, integration, contract and security tests pass.
- No tenant-crossing access is possible.
- Duplicate queue delivery does not duplicate business effects.
- Worker restart and transient provider outage tests pass.
- All existing frontend realtime use cases pass against the replacement protocol.
- Health endpoint reports each dependency independently.
- A tested rollback exists and the existing production login/API remain stable.

## Research sources

- Cloudflare Queues limits: https://developers.cloudflare.com/queues/platform/limits/
- Cloudflare Queues delivery guarantees: https://developers.cloudflare.com/queues/reference/delivery-guarantees/
- Cloudflare Queues batching/retries/delays: https://developers.cloudflare.com/queues/configuration/batching-retries/
- Cloudflare Queues consumer concurrency: https://developers.cloudflare.com/queues/configuration/consumer-concurrency/
- Cloudflare Queues pull consumers: https://developers.cloudflare.com/queues/configuration/pull-consumers/
- Cloudflare Queues pricing: https://developers.cloudflare.com/queues/platform/pricing/
- Cloudflare Durable Objects WebSockets: https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- Cloudflare Durable Objects limits: https://developers.cloudflare.com/durable-objects/platform/limits/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers + Neon / Hyperdrive: https://developers.cloudflare.com/workers/databases/third-party-integrations/neon/
- Neon connection pooling: https://neon.com/docs/connect/connection-pooling
- Neon compute lifecycle: https://neon.com/docs/introduction/compute-lifecycle
- Vercel Functions duration update: https://vercel.com/changelog/vercel-functions-can-now-run-up-to-30-minutes
- Vercel Cron jobs update: https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan

Last reviewed: 2026-12-06.
