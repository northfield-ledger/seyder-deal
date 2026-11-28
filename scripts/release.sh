#!/bin/sh
# Compile le site et prépare dist/ ; il reste à commit + push sur main. Le serveur se met à jour seul en ~5 min.
set -e
cd "$(dirname "$0")/.."
npm install --no-audit --no-fund
rm -rf .next
NEXT_PUBLIC_SITE_URL=https://seyder-deal.com DATABASE_URL=postgres://build:build@127.0.0.1:1/none npx next build
S=.next/standalone
cp -r .next/static $S/.next/static
rm -rf $S/node_modules/@img $S/node_modules/sharp $S/node_modules/typescript
cp -r content $S/content
cp run.mjs $S/run.mjs
date -u +%Y%m%d%H%M%S > dist/version
cp dist/version $S/version
tar czf dist/site.tgz -C $S .
