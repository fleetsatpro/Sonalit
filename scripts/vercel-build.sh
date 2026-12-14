#!/bin/sh
set -e
# Vercel may install production-only dependencies when NODE_ENV is inherited.
# The workspace build requires TypeScript/tsx tooling from devDependencies.
pnpm install --frozen-lockfile --prod=false
pnpm --filter @sonalit/web... build
# Preview frontends can point at a branch-scoped API hostname. Add only that
# exact HTTPS origin to the built CSP; production CSP remains unchanged.
if [ "${VERCEL_ENV:-}" = "preview" ] && [ "${SONALIT_PREVIEW_CSP_ENABLE:-}" = "true" ]; then
  node scripts/allow-preview-api-origin.mjs
fi
find apps/web/dist -name '*.map' -delete
(cd apps/guardian-convoy && env NODE_OPTIONS= npm ci --include=dev && env NODE_OPTIONS= npm run build)
cp apps/guardian-convoy/dist/index.html apps/web/dist/convoy.html
mkdir -p apps/web/dist/convoy-assets
cp -r apps/guardian-convoy/dist/assets apps/web/dist/convoy-assets/assets
