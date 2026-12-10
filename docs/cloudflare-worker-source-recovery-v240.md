# Cloudflare Worker source recovery record

**Status:** source baseline recovered and fully CI-validated on an isolated feature branch; not a production release.

## Production artifact recorded

- Script: `sonalit-api-container-staging` (legacy script name; it serves production).
- Active production version at audit: `240`.
- Version ID: `285e5bc3-6f10-4abb-9a0c-d12633d0115f`.
- Created: `2026-12-09T23:39:51.96758Z`.
- Worker annotation commit: `15551cb496bdc0ed9c73ff63f24270d0ef06e792`.
- The Worker content endpoint returned a compiled `worker.js` module of 25,309,797 characters. It references `worker.js.map`, but the endpoint response contained no separate source-map module.
- The compiled bundle includes 256 identifiable backend source-module markers, including the Worker entry, Durable Object/realtime code, Guardian routes and Intel collection modules.

## Recovered source baseline

The source tree has been restored from repository commit
`c736d513679149bd2c463b376aecff53a84565d6` on
`fix/cloudflare-client-pulse-20261208`. The restored files are:

- `cloudflare/worker.mjs`
- `cloudflare/realtime.mjs`
- `cloudflare/standby.mjs`
- `cloudflare/requestLifecycle.mjs`
- `cloudflare/stubs/bullmq.js`
- `cloudflare/stubs/ioredis.js`
- `cloudflare/stubs/sharp.js`
- `backend/src/utils/pdfkit.js`
- `backend/src/utils/r2ProxyBootstrap.cjs`
- `backend/src/workers/clientPulseScheduler.js`
- `backend/src/workers/cloudflareScheduledJobs.js`
- `backend/src/workers/cloudflareQueueProcessor.js`
- `wrangler.toml`

The four backend modules above were recovered from their corresponding v240 module bodies; bundled dependency references were mapped back to repository import paths, and targeted tests plus syntax checks were added. At the current validated code commit, every one of the 256 distinct `backend/src/...` source-module paths identified in the v240 bundle is present in the recovery branch tree. The production v240 bundle contains the distinctive `client-pulse:run` scheduled job and Guardian panic-escalation marker used by this source baseline. This is useful source provenance, **not proof that the restored branch is byte-for-byte or build-for-build identical to v240**. The production version annotation points to the main commit above, while this recovered source tree was found on a separate feature branch.

The recovered Wrangler file now includes `https://sonalit.vercel.app` in
`CENTRIFUGO_ALLOWED_ORIGINS`, matching the currently observed production Worker setting. The separate `CORS_ORIGINS` list has deliberately not been broadened.

## Release safety

- No Worker script upload, version creation, traffic promotion, or production configuration change was performed.
- Secret values are not stored in this file or the restored Wrangler configuration.
- CI run **6349** completed successfully on code commit `c5245bec314ed1e30a611c4b0067264d71893953`. It passed backend and Worker syntax checks, the pinned Wrangler `4.172.1` `deploy --dry-run` bundle build, web/backend unit tests, CI migrations, SQL invariants, backend integration, OpenAPI drift, Playwright E2E, production dependency audit, and both production container builds.
- The Wrangler dry-run proves that the restored module graph bundles; it does **not** prove live binding behavior, Worker runtime equivalence, or application behavior against remote resources.
- No Cloudflare Worker version was uploaded, no version was promoted, no production configuration was changed, and no Vercel production deployment was created.
- Do not run `wrangler deploy` from this recovered baseline until a production-equivalent isolated runtime validation has passed and the exact candidate diff has been reviewed.

## Required release gates

1. Complete a semantic comparison of the recovered Worker wrapper against the production v240 bundle and its annotated source commit; byte-for-byte source parity is not claimed.
2. Validate against a non-production deployment with production-equivalent bindings and isolated test data, including queue consumers, scheduled jobs, realtime, R2, Guardian telemetry and Intel collection smoke checks.
3. Review the exact candidate diff and promote a new Worker version separately from any Vercel frontend/API release.
4. Observe the canary for API errors, WebSocket handshakes, device heartbeat/GPS freshness, queue retries and Intel observation freshness before any 100% traffic promotion.
