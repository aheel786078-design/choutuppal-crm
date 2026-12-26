#!/usr/bin/env bash
set -euo pipefail

# CI Verification + Post-Deploy Health Probe + Automated Rollback Script
echo "[1/4] TypeScript typecheck..."
./node_modules/.bin/tsc --noEmit

echo "[2/4] Integration tests..."
pnpm test

echo "[3/4] Production build..."
pnpm build

if [ -n "${VERIFY_LIVE_URL:-}" ]; then
  echo "[4/4] Verifying live health endpoint: ${VERIFY_LIVE_URL}/api/health"
  STATUS=$(curl -sS -o /tmp/choutuppal_health.json -w "%{http_code}" "${VERIFY_LIVE_URL%/}/api/health" || echo "000")
  if [ "$STATUS" != "200" ]; then
    echo "Health check failed with HTTP $STATUS. Triggering rollback if VERCEL_TOKEN is set..."
    if [ -n "${VERCEL_TOKEN:-}" ]; then
      npx --yes vercel rollback --yes --token="$VERCEL_TOKEN"
    fi
    exit 1
  fi
  echo "Health check OK ($STATUS)."
fi
