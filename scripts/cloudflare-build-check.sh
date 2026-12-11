#!/usr/bin/env bash
set -euo pipefail

node --check cloudflare/worker.mjs
node --check scripts/cloudflare-canary-release.mjs
node --check cloudflare/realtime.mjs
node --check cloudflare/requestLifecycle.mjs
node --check cloudflare/standby.mjs
node --check cloudflare/realtime.mjs
node --check backend/src/app.js
node --check backend/src/services/email/clientPulseWorkbook.service.js
node --check backend/src/services/email/clientPulseWorkbookTemplate.js
node --check scripts/cloudflare-client-pulse-template-check.cjs
node --check backend/src/config/queue.js
node --check backend/src/config/database.js
node --check backend/src/services/sjmEvidenceStorage.js
node --check backend/src/utils/r2ProxyBootstrap.cjs
node --check backend/src/utils/logger.js
node --check scripts/cloudflare-logger-runtime-check.cjs
node --check backend/src/utils/productionRiskIntelligencePatches.cjs
node --check backend/src/workers/cloudflareQueueProcessor.js
node --check backend/src/workers/clientPulseScheduler.js
node --check backend/src/workers/worker.intelligence.js

node - <<'NODE'
const assert = require('node:assert/strict');
const { publicationWindow } = require('./backend/src/utils/intelligenceAgents');
const now = new Date('2026-12-06T14:00:00.000Z');
const cases = [
  ['daily', '2026-12-05T00:00:00.000Z', '2026-12-06T00:00:00.000Z'],
  ['weekly', '2026-11-23T00:00:00.000Z', '2026-11-30T00:00:00.000Z'],
  ['monthly', '2026-11-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z'],
];
for (const [type, start, end] of cases) {
  const window = publicationWindow(now, type, 'UTC');
  assert.equal(window.start.toISOString(), start, type + ' publication window start');
  assert.equal(window.end.toISOString(), end, type + ' publication window end');
}
NODE

node scripts/cloudflare-logger-runtime-check.cjs
node scripts/cloudflare-client-pulse-template-check.cjs
node scripts/cloudflare-gateway-env-check.mjs
