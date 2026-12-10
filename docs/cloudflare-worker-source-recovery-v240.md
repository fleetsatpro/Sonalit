# Cloudflare Worker source recovery record

**Status:** source baseline restored to the isolated recovery branch; not a production release.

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

The four backend modules above were recovered from their corresponding v240 module bodies; bundled dependency references were mapped back to repository import paths, and targeted tests plus syntax checks were added. The production v240 bundle contains the distinctive `client-pulse:run` scheduled job and Guardian panic-escalation marker used by this source baseline. This is useful source provenance, **not proof that the restored branch is byte-for-byte or build-for-build identical to v240**. The production version annotation points to the main commit above, while this recovered source tree was found on a separate feature branch.

The recovered Wrangler file now includes `https://sonalit.vercel.app` in
`CENTRIFUGO_ALLOWED_ORIGINS`, matching the currently observed production Worker setting. The separate `CORS_ORIGINS` list has deliberately not been broadened.

## Release safety

- No Worker script upload, version creation, traffic promotion, or production configuration change was performed.
- Secret values are not stored in this file or the restored Wrangler configuration.
- The source tree has not yet been built with a pinned Wrangler toolchain or validated by a complete Cloudflare build/test pipeline.
- Do not run `wrangler deploy` from this recovered baseline until the backend source, bindings, migrations, build output and runtime behavior have been reconciled against production v240.

## Required release gates

1. Reconcile the Worker wrapper and backend modules with the production v240 artifact and the annotated source commit.
2. Pin the Wrangler/Node/pnpm toolchain and create a repeatable Worker build check.
3. Run backend, web, and Worker build/test suites, including queue, scheduled-job, realtime, R2, Guardian and Intel smoke checks.
4. Validate against a non-production deployment with production-equivalent bindings and isolated test data.
5. Review the exact diff and explicitly authorize a production version upload and traffic promotion as separate steps.
