#!/usr/bin/env bash
set -euo pipefail

URL="${1:-http://localhost:3000}"
cd "$(dirname "$0")/../.."

echo "── Building for preview ──"
pnpm build

echo "── Starting preview server ──"
npx nuxt preview --port 3000 &
SERVER_PID=$!

echo "── Waiting for $URL ──"
for i in $(seq 1 30); do
  if curl -sf "$URL" > /dev/null 2>&1; then
    echo "── Server ready ──"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "── Server failed to start ──"
    kill $SERVER_PID 2>/dev/null
    exit 1
  fi
  sleep 1
done

echo "── Running UI tests ──"
TEST_URL="$URL" pnpm vitest run --config tests/ui/vitest.config.ts
TEST_EXIT=$?

echo "── Tearing down ──"
kill $SERVER_PID 2>/dev/null || true

exit $TEST_EXIT
