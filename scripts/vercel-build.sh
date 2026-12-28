#!/bin/sh
set -e
# Vercel may install production-only dependencies when NODE_ENV is inherited.
# The workspace build requires TypeScript/tsx tooling from devDependencies.
pnpm install --frozen-lockfile --prod=false
pnpm --filter @sonalit/web... build
find apps/web/dist -name '*.map' -delete
# Keep Vercel previews aligned with the audited Guardian lockfile refresh in GitHub CI.
(cd apps/guardian-convoy && env NODE_OPTIONS= npm install --package-lock-only --ignore-scripts --audit=false && env NODE_OPTIONS= npm ci --include=dev --audit=false && env NODE_OPTIONS= npm run build)
cp apps/guardian-convoy/dist/index.html apps/web/dist/convoy.html
mkdir -p apps/web/dist/convoy-assets
cp -r apps/guardian-convoy/dist/assets apps/web/dist/convoy-assets/assets
