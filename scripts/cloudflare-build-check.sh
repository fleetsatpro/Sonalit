#!/usr/bin/env bash
set -euo pipefail

corepack enable
pnpm install --filter ./backend... --frozen-lockfile --ignore-scripts

node --check cloudflare/worker.mjs
node --check cloudflare/realtime.mjs
node --check backend/src/app.js
node --check backend/src/config/queue.js
node --check backend/src/config/database.js
node --check backend/src/services/sjmEvidenceStorage.js
node --check backend/src/utils/r2ProxyBootstrap.cjs
node --check backend/src/utils/productionRiskIntelligencePatches.cjs
node --check backend/src/workers/cloudflareQueueProcessor.js
node --check backend/src/workers/clientPulseScheduler.js
node --check backend/src/workers/worker.intelligence.js
