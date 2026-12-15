#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/app"

if [ ! -f "$APP/build/index.html" ]; then
  echo "app/build/index.html not found. Run: bash offline/build.sh" >&2
  exit 1
fi

if [ -x "$APP/node_modules/.bin/vite" ]; then
  cd "$APP"
  exec ./node_modules/.bin/vite preview --port 3000 --strictPort
fi

echo "vite not found; falling back to offline/serve.mjs" >&2
exec node "$ROOT/offline/serve.mjs" --dir "$APP/build" --port 3000
