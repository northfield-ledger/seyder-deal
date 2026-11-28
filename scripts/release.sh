#!/bin/sh
# Compile le site et prépare dist/ ; il reste à commit + push sur main. Le serveur se met à jour seul en ~5 min.
set -e
cd "$(dirname "$0")/.."
npm install --no-audit --no-fund
rm -rf .next
NEXT_PUBLIC_SITE_URL=https://seyder-deal.com DATABASE_URL=postgres://build:build@127.0.0.1:1/none npx next build
tar czf dist/site.tgz --exclude=.next/cache .next content db segments.json next.config.mjs package.json package-lock.json
date -u +%Y%m%d%H%M%S > dist/version
