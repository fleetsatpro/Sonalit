# Sonalit Production Runbook

## Verified production topology

Last verified: 2026-12-09.

- **Web application:** Vercel, served on sonalit.com and www.sonalit.com.
- **API and realtime publish API:** Cloudflare Worker exposed through api.sonalit.com.
- **Realtime WebSocket:** Cloudflare Durable Object, Centrifugo JSON v2 compatible, at wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket.
- **Database:** Neon PostgreSQL database sonalit_prod, recovery branch recovery-2026-12-05, connected through Hyperdrive sonalit-neon-runtime.
- **Queues and schedules:** Cloudflare Queues and Worker Cron Triggers. Redis is intentionally disabled in this production topology.
- **Object storage:** Cloudflare R2.
- **Transactional email:** Resend.
- **Railway:** retired from the production dependency path. Do not restore Railway URLs as defaults.

The active Worker script retains the legacy name sonalit-api-container-staging; it currently serves production domains. Do not rename it as part of routine recovery.

## Health and smoke checks

```bash
curl -i https://sonalit-api-container-staging.griffinonyari.workers.dev/health
curl -i https://sonalit-api-container-staging.griffinonyari.workers.dev/api/v1/health
```

Check the response body and database status; HTTP 200 alone is not proof that authenticated application workflows work.

Realtime endpoints:

- Browser WebSocket: wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket
- Backend publish API: https://sonalit-api-container-staging.griffinonyari.workers.dev/api/publish
- Backend publish requests require the X-API-Key header.
- Client connection and subscription tokens are signed with CENTRIFUGO_TOKEN_HMAC_SECRET.

Never publish synthetic operational events to live user channels as a health check. Use an isolated test channel or a non-mutating handshake check.

## Critical configuration

| Variable or binding | Purpose |
|---|---|
| sonalit-neon-runtime Hyperdrive binding | PostgreSQL connection to the approved Neon recovery branch |
| CENTRIFUGO_API_URL | https://sonalit-api-container-staging.griffinonyari.workers.dev |
| CENTRIFUGO_API_KEY | Secret authorizing backend publish/history API calls |
| CENTRIFUGO_TOKEN_HMAC_SECRET | Shared JWT signing/verification secret for realtime |
| CENTRIFUGO_ALLOWED_ORIGINS | Explicit approved browser origins, including https://sonalit.com and https://www.sonalit.com |
| VITE_CENTRIFUGO_URL | wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket |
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
4. Confirm the backend CENTRIFUGO_API_URL is https://sonalit-api-container-staging.griffinonyari.workers.dev.
5. Confirm CENTRIFUGO_API_KEY and CENTRIFUGO_TOKEN_HMAC_SECRET are configured without exposing their values.
6. Test an authenticated browser connection and subscription using a real authorized user; do not infer browser health from the Durable Object health endpoint alone.

## Logs and observability

- **Cloudflare:** Worker logs/observability, queue metrics, Durable Object telemetry and Cron Trigger execution.
- **Vercel:** frontend build, deployment and runtime logs.
- **Neon:** branch health, query performance, connection and compute telemetry.
- **Resend:** delivery, bounce and suppression records.

Treat an absent error sample as limited evidence, not proof that all user workflows are healthy.