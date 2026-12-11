#!/usr/bin/env bash
# Uses an isolated PostgreSQL cluster and a temporary build of the working tree.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
for tool in node initdb pg_ctl createdb rsync curl openssl; do command -v "$tool" >/dev/null; done
test -x "$root/tests/browser/node_modules/.bin/playwright" || { echo 'Run npm ci --prefix tests/browser first.' >&2; exit 1; }
stage=$(mktemp -d /tmp/astro-e2e.XXXXXXXX)
report="$root/output/e2e/$(basename "$stage")"
mkdir -p "$stage/app" "$stage/socket" "$report"
chmod 700 "$stage/socket"
pids=()
cleanup() {
  for pid in "${pids[@]:-}"; do if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; fi; done
  if [ -f "$stage/db/postmaster.pid" ]; then pg_ctl -D "$stage/db" -m fast -w stop >/dev/null; fi
  rm -rf -- "$stage"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
rsync -a --exclude node_modules --exclude '.git' --exclude '.env*' --exclude output \
  --exclude .turbo --exclude .next --exclude dist --exclude .pnpm-store \
  --exclude '*.tsbuildinfo' --exclude test-results --exclude playwright-report --exclude results.json \
  "$root/" "$stage/app/"
for dir in . apps/api apps/web packages/eslint-config tests/browser; do
  if [ -d "$root/$dir/node_modules" ]; then ln -s "$root/$dir/node_modules" "$stage/app/$dir/node_modules"; fi
done
cd "$stage/app"
export E2E_WEB_URL=http://127.0.0.1:43980 E2E_API_URL=http://127.0.0.1:43981/api/v1
export API_URL=http://127.0.0.1:43981 E2E_FRESH_API_URL=http://127.0.0.1:43982
export NEXT_PUBLIC_API_URL="$E2E_API_URL" NEXT_PUBLIC_CHAT_URL="$API_URL/chat"
export WEB_ORIGIN="$E2E_WEB_URL" SMOKE_API_URL="$E2E_API_URL" SMOKE_CHAT_URL="$NEXT_PUBLIC_CHAT_URL"
export NEXT_TELEMETRY_DISABLED=1
for port in 43980 43981 43982; do
  node -e "const s=require('net').createServer();s.once('error',e=>{console.error(e.message);process.exitCode=1});s.listen(Number(process.argv[1]),'127.0.0.1',()=>s.close())" "$port"
done
(cd apps/api && ./node_modules/.bin/nest build)
(cd apps/web && ./node_modules/.bin/next build --webpack)
initdb -D "$stage/db" --auth-local=trust --auth-host=scram-sha-256 --no-locale -E UTF8 > "$stage/init.log"
pg_ctl -D "$stage/db" -l "$stage/db.log" -o "-h '' -k '$stage/socket' -p 55491" -w start
export DB_HOST="$stage/socket" DB_PORT=55491 DB_USERNAME="$(id -un)" DB_DATABASE=coursework DB_PASSWORD=test-only
createdb -h "$DB_HOST" -p "$DB_PORT" "$DB_DATABASE"
export JWT_ACCESS_SECRET="$(openssl rand -hex 32)" JWT_REFRESH_SECRET="$(openssl rand -hex 32)"
for port in 43981 43982; do
  API_LISTEN_HOST=127.0.0.1 PORT="$port" node apps/api/dist/main.js > "$stage/api-$port.log" 2>&1 &
  pids+=("$!")
  curl -fs --retry 30 --retry-delay 1 --retry-connrefused "http://127.0.0.1:$port/api/v1/health" >/dev/null
done
(cd apps/web && exec ./node_modules/.bin/next start --hostname 127.0.0.1 --port 43980) > "$stage/web.log" 2>&1 &
pids+=("$!")
for endpoint in "$E2E_WEB_URL/login" "$E2E_API_URL/health" "$E2E_FRESH_API_URL/api/v1/health"; do
  curl -fsS --retry 30 --retry-delay 1 --retry-connrefused "$endpoint" >/dev/null
done
cd tests/browser
status=0
./node_modules/.bin/playwright test 2>&1 | tee "$report/run.log" || status=$?
for artifact in playwright-report results.json; do
  if [ -e "$artifact" ]; then cp -R "$artifact" "$report/"; fi
done
echo "Test report: $report/playwright-report/index.html"
exit "$status"
