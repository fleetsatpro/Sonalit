# Sonalit Production Runbook

## Verified production topology

Last verified: 2026-12-13.

- **Web application:** Vercel, served on sonalit.com and www.sonalit.com.
- **API and realtime publish API:** Cloudflare Worker exposed through api.sonalit.com.
- **Realtime WebSocket:** Cloudflare Durable Object, Centrifugo JSON v2 compatible, at wss://rt.sonalit.com/connection/websocket.
- **Database:** Neon PostgreSQL database sonalit_prod, recovery branch recovery-2026-12-05, connected through Hyperdrive sonalit-neon-runtime.
- **Queues and schedules:** Cloudflare Queues and Worker Cron Triggers. Redis is intentionally disabled in this production topology.
- **Object storage:** Cloudflare R2.
- **Transactional email:** Resend.
- **Railway:** retired from the production dependency path. Do not restore Railway URLs as defaults.

The active Worker script retains the legacy name sonalit-api-container-staging; it currently serves production domains. Do not rename it as part of routine recovery.

### Worker build and preview safety (verified 2026-12-13)

- `sonalit-api-container-staging` is a **production** Worker despite its legacy name. It serves `api.sonalit.com`, `rt.sonalit.com` and the `get.sonalit.com/*` route, and is attached to the production Hyperdrive, queues, R2 buckets and Durable Objects.
- Never attach an arbitrary feature branch to this Worker's Build trigger, and never run a feature branch's `wrangler deploy` against this Worker. Its production routes and bindings make that a production release.
- The old Build trigger that watched `feat/gps-command-surface-2026-12-12` was removed on 2026-12-13. It invoked a build script absent from that branch and its deploy command targeted this production Worker.
- The shared GitHub repository connection used by this Worker's Cloudflare Builds integration was detached on 2026-12-13 after Cloudflare regenerated the unsafe feature-branch trigger on a subsequent push. The Worker's Build configuration and trigger list are now absent; this affects Git-based automatic build/deploy only, not the deployed Worker, routes, bindings, queues or traffic.
- Do not reconnect this production Worker directly to GitHub Builds. Use the reviewed, guarded Worker release workflow for any production release. A future preview must use a separately named Worker and isolated Neon/Hyperdrive, queue, R2 and Durable Object resources.
- Production traffic was verified on 2026-12-16: commit `73cf0146fda1474ef1d7e123cc77136b74d1e712` is the active 10% candidate and verified version 244 remains at 90% (`19e72589-872f-46f3-9d91-997daa1a8a9c`). The guarded release script must match the live deployment/version/source tuple before replacing it. Removing the Build trigger did not remove Worker code, routes, bindings or deployment versions.
- The isolated preview database is Neon branch `sonalit-cloudflare-preview-2026-12-13` in project `Sonalit Recovery`. It retains schema and migration metadata only; operational user, device, GPS, convoy, intelligence and SJM records were cleared. A least-privilege role `sonalit_preview_runtime`, nine preview queues plus nine preview DLQs, and three empty preview R2 buckets have been provisioned.
- The preview Worker must use a **separate Hyperdrive configuration** targeting that Neon branch and only the `sonalit-preview-*` queues and buckets. The Hyperdrive credential must be entered securely in Cloudflare; do not put the Neon password in source control, logs, screenshots or chat. Do not deploy the preview Worker until its Hyperdrive origin and separate bindings have been verified.


## Health and smoke checks

```bash
curl -i https://api.sonalit.com/health
curl -i https://api.sonalit.com/api/v1/health
```

Check the response body and database status; HTTP 200 alone is not proof that authenticated application workflows work.

Realtime endpoints:

- Browser WebSocket: wss://rt.sonalit.com/connection/websocket
- Backend publish API: https://api.sonalit.com/api/publish
- Backend publish requests require the X-API-Key header.
- Client connection and subscription tokens are signed with CENTRIFUGO_TOKEN_HMAC_SECRET.

Never publish synthetic operational events to live user channels as a health check. Use an isolated test channel or a non-mutating handshake check.

## Critical configuration

| Variable or binding | Purpose |
|---|---|
| sonalit-neon-runtime Hyperdrive binding | PostgreSQL connection to the approved Neon recovery branch |
| CENTRIFUGO_API_URL | https://api.sonalit.com |
| CENTRIFUGO_API_KEY | Secret authorizing backend publish/history API calls |
| CENTRIFUGO_TOKEN_HMAC_SECRET | Shared JWT signing/verification secret for realtime |
| CENTRIFUGO_ALLOWED_ORIGINS | Explicit approved browser origins, including https://sonalit.com and https://www.sonalit.com |
| VITE_CENTRIFUGO_URL | wss://rt.sonalit.com/connection/websocket |
| JWT_SECRET | API authentication signing secret |
| SENTRY_DSN / VITE_SENTRY_DSN | Optional error reporting |

Do not put secrets in source control, logs, screenshots, or chat. Do not replace the Hyperdrive origin or rotate shared realtime signing keys without a controlled change plan.

## Deployments and migrations

- **Frontend:** Vercel. Deploy only after required checks pass and production deployment is explicitly approved.
- **API and realtime Worker:** Cloudflare Workers. Verify the active version, routes, bindings, Durable Objects, queue consumers and scheduled triggers after deployment.
- **Database:** Neon. Review migration status and take a recoverable branch/snapshot before schema changes. Never replay migrations blindly against production.
- **Storage:** Cloudflare R2. Preserve private evidence bucket access controls.

Railway services, Railway private hostnames and Redis/BullMQ assumptions are not valid production dependencies for this topology.

## Queues and dead-letter handling

Inspect primary queues and their dead-letter queues in Cloudflare. Record message type, age, retry history and idempotency behavior before taking action.

- Do not replay a DLQ wholesale.
- Do not delete or acknowledge messages merely to make queue metrics green.
- Reprocess only classified, idempotent messages with a verified consumer version.
- Confirm the resulting database state and audit trail after each controlled replay.

## Realtime incident response

1. Confirm rt.sonalit.com resolves to the Cloudflare Worker.
2. Confirm the Worker has the SonalitRealtime Durable Object binding.
3. Confirm CENTRIFUGO_ALLOWED_ORIGINS contains the actual application origin.
4. Confirm the backend CENTRIFUGO_API_URL is https://api.sonalit.com.
5. Confirm CENTRIFUGO_API_KEY and CENTRIFUGO_TOKEN_HMAC_SECRET are configured without exposing their values.
6. Test an authenticated browser connection and subscription using a real authorized user; do not infer browser health from the Durable Object health endpoint alone.

## Logs and observability

- **Cloudflare:** Worker logs/observability, queue metrics, Durable Object telemetry and Cron Trigger execution.
- **Vercel:** frontend build, deployment and runtime logs.
- **Neon:** branch health, query performance, connection and compute telemetry.
- **Resend:** delivery, bounce and suppression records.

Treat an absent error sample as limited evidence, not proof that all user workflows are healthy.