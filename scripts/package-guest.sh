#!/usr/bin/env bash
# Build an unsigned, separate-ID Samsung guest widget.
#
# The guest app accepts an optional owner profile endpoint at build time. The endpoint URL may
# be private, but it must not contain userinfo or credentials. The endpoint response is outside
# this repository and is fetched at first launch; no playlist or password is embedded here.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROFILE_URL="${GUEST_PROFILE_URL:-${VITE_OPENIPTV_GUEST_PROFILE_URL:-}}"
if [ -n "$PROFILE_URL" ]; then
  node -e 'const u = new URL(process.argv[1]); if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) process.exit(1)' "$PROFILE_URL" \
    || { echo "GUEST_PROFILE_URL must be an http(s) URL without credentials, query or fragment." >&2; exit 1; }
fi

VITE_OPENIPTV_GUEST=1 \
VITE_OPENIPTV_GUEST_PROFILE_URL="$PROFILE_URL" \
  npm --prefix "$ROOT" run build

# Use the same release version stamping as the standard widget.
VERSION="$(node -p 'require(process.argv[1]).version' "$ROOT/package.json")"
node "$ROOT/scripts/stamp-version.mjs" "$ROOT/dist/config.xml" "$VERSION"
node - "$ROOT/dist/config.xml" <<'NODE'
const fs = require("node:fs");
const path = process.argv[2];
let xml = fs.readFileSync(path, "utf8");
xml = xml.replace('id="http://openiptv.local/OpenIPTV"', 'id="http://openiptv.local/OpenIPTVGuest"');
xml = xml.replace('id="5mzc7dQsGK.OpenIPTV" package="5mzc7dQsGK"', 'id="5mzc7dQsGQ.OpenIPTVGuest" package="5mzc7dQsGQ"');
xml = xml.replace("<name>OpenIPTV</name>", "<name>OpenIPTV Guest</name>");
fs.writeFileSync(path, xml);
NODE

mkdir -p "$ROOT/build"
python3 - "$ROOT/dist" "$ROOT/build/OpenIPTV-Guest.wgt" <<'PY'
import sys
import zipfile
from pathlib import Path

source, output = map(Path, sys.argv[1:])
with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for path in source.rglob("*"):
        if path.is_file():
            archive.write(path, path.relative_to(source).as_posix())

with zipfile.ZipFile(output) as archive:
    manifest = archive.read("config.xml").decode("utf-8")
    if 'id="5mzc7dQsGQ.OpenIPTVGuest" package="5mzc7dQsGQ"' not in manifest:
        raise SystemExit("guest widget manifest has the wrong package/application identity")
    if 'id="http://openiptv.local/OpenIPTVGuest"' not in manifest:
        raise SystemExit("guest widget manifest has the wrong widget URL")
    if "<name>OpenIPTV Guest</name>" not in manifest:
        raise SystemExit("guest widget manifest has the wrong display name")
    if '5mzc7dQsGK.OpenIPTV' in manifest:
        raise SystemExit("guest widget still contains the stock application identity")
PY

echo "Built unsigned guest widget at $ROOT/build/OpenIPTV-Guest.wgt"
echo "Sign/package dist with the owner-controlled Samsung profile before installation."
