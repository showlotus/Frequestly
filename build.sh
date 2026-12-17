#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

log() { echo; echo ">>> $*"; }
fail() { echo "ERROR: $*" >&2; exit 1; }
need_cmd() { command -v "$1" >/dev/null 2>&1 || fail "Missing command: $1"; }

node -e 'const v=process.versions.node.split(".").map(Number); if (v[0] < 18 || (v[0] === 18 && v[1] < 18)) { console.error("Node " + process.versions.node + " is too old; need >=18.18.0"); process.exit(1); }'
need_cmd npm
need_cmd sh

MISSING_DEPS=0
for dir in node_modules shared/node_modules app/node_modules browser-extension/common/node_modules browser-extension/mv3/node_modules common/rule-processor/node_modules common/analytics-vendors/node_modules; do
  [ -d "$dir" ] || MISSING_DEPS=1
done

INSTALL_VALUE=$(printenv INSTALL || true)
if [ -z "$INSTALL_VALUE" ]; then INSTALL_VALUE=auto; fi

if [ "$INSTALL_VALUE" = "1" ] || [ "$MISSING_DEPS" = "1" ]; then
  log "Installing dependencies (network required)"
  sh install.sh
else
  log "Dependencies already installed (set INSTALL=1 to reinstall)"
fi

log "Building analytics-vendors"
(cd common/analytics-vendors && npm run build)

log "Building rule-processor"
(cd common/rule-processor && npm run build)

log "Building @requestly/requestly-core"
npm run build

log "Building @requestly/shared"
(cd shared && npm run build)

log "Building web app (embedded mode)"
(cd app && npm run build:embedded)

log "Building browser extension (chrome / embedded)"
(cd browser-extension/config && BROWSER=chrome ENV=embedded npm run build)
(cd browser-extension/common && BUILD_MODE=production npm run build)
(cd browser-extension/mv3 && BUILD_MODE=production npm run build:current)

log "Checking for encrypted app artifacts"
APP_DECRYPTED=0
while IFS= read -r -d '' f; do
  if file -b "$f" | grep -q '^data'; then
    node -e 'process.stdout.write(require("fs").readFileSync(process.argv[1]))' "$f" > "$f.plain"
    mv "$f.plain" "$f"
    APP_DECRYPTED=$((APP_DECRYPTED + 1))
  fi
done < <(find app/build -type f -print0)
if [ "$APP_DECRYPTED" -gt 0 ]; then
  log "Decrypted $APP_DECRYPTED app artifact(s)"
else
  log "No encrypted app artifacts detected"
fi

log "Preparing extension app"
node offline/prepare-extension-app.mjs

log "Checking for encrypted build artifacts"
DECRYPTED=0
while IFS= read -r -d '' f; do
  if file -b "$f" | grep -q '^data'; then
    node -e 'process.stdout.write(require("fs").readFileSync(process.argv[1]))' "$f" > "$f.plain"
    mv "$f.plain" "$f"
    DECRYPTED=$((DECRYPTED + 1))
  fi
done < <(find browser-extension/mv3/dist -type f -print0)
if [ "$DECRYPTED" -gt 0 ]; then
  log "Decrypted $DECRYPTED artifact(s) for Chrome"
else
  log "No encrypted artifacts detected"
fi

node - <<'NODE'
const fs = require("fs");
const path = require("path");
const dist = "browser-extension/mv3/dist";
const manifest = JSON.parse(fs.readFileSync(path.join(dist, "manifest.json"), "utf8"));
if (!manifest.options_ui || manifest.options_ui.page !== "index.html") {
  console.error("manifest.options_ui.page is not index.html");
  process.exit(1);
}
const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!html.includes('src="/app-embedded.js"')) {
  console.error("app-embedded.js script tag missing");
  process.exit(1);
}
if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/.test(html)) {
  console.error("Inline scripts remain in index.html");
  process.exit(1);
}
console.log("manifest version: " + manifest.version);
console.log("options page: " + manifest.options_ui.page);
console.log("extension app: " + path.join(dist, "index.html"));
NODE

echo
echo "Build complete (embedded app, no local server required)"
echo "Extension: $ROOT/browser-extension/mv3/dist"
echo "Load it in chrome://extensions, then click 'Open dashboard' in the popup."
