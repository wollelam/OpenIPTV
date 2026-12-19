#!/usr/bin/env bash
# Build an unsigned, separate-ID Samsung guest widget.
#
# The guest app accepts an optional owner profile endpoint and launcher icon at build time. The
# endpoint URL may be private, but it must not contain userinfo or credentials. The endpoint
# response is outside this repository and is fetched at first launch; no playlist or password is
# embedded here. GUEST_ICON_PATH is intentionally an external, untracked PNG input.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROFILE_URL="${GUEST_PROFILE_URL:-${VITE_OPENIPTV_GUEST_PROFILE_URL:-}}"
GUEST_VERSION="${GUEST_VERSION:-2.1.3}"
ICON_PATH="${GUEST_ICON_PATH:-}"
if [ -n "$PROFILE_URL" ]; then
  node -e 'const u = new URL(process.argv[1]); if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) process.exit(1)' "$PROFILE_URL" \
    || { echo "GUEST_PROFILE_URL must be an http(s) URL without credentials, query or fragment." >&2; exit 1; }
fi
node -e 'if (!/^\d+\.\d+(\.\d+)?$/.test(process.argv[1])) process.exit(1)' "$GUEST_VERSION" \
  || { echo "GUEST_VERSION must be two or three dotted integers." >&2; exit 1; }

VITE_OPENIPTV_GUEST=1 \
VITE_OPENIPTV_GUEST_PROFILE_URL="$PROFILE_URL" \
  npm --prefix "$ROOT" run build

if [ -n "$ICON_PATH" ]; then
  node - "$ICON_PATH" "$ROOT/dist/icon.png" <<'NODE'
const fs = require("node:fs");
const [source, destination] = process.argv.slice(2);
const png = fs.readFileSync(source);
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const width = png.length >= 24 ? png.readUInt32BE(16) : 0;
const height = png.length >= 24 ? png.readUInt32BE(20) : 0;
const bitDepth = png.length >= 25 ? png[24] : 0;
const colorType = png.length >= 26 ? png[25] : 0;
if (
  !png.subarray(0, signature.length).equals(signature) ||
  width !== 512 ||
  height !== 512 ||
  bitDepth !== 8 ||
  colorType !== 6
) {
  console.error("GUEST_ICON_PATH must be a 512x512, 8-bit RGBA PNG.");
  process.exit(1);
}
fs.copyFileSync(source, destination);
NODE
fi

# Use the same release version stamping as the standard widget.
node "$ROOT/scripts/stamp-version.mjs" "$ROOT/dist/config.xml" "$GUEST_VERSION"
node - "$ROOT/dist/config.xml" <<'NODE'
const fs = require("node:fs");
const path = process.argv[2];
let xml = fs.readFileSync(path, "utf8");
xml = xml.replace('id="http://openiptv.local/OpenIPTV"', 'id="http://openiptv.local/OpenIPTVGuest"');
xml = xml.replace('id="5mzc7dQsGK.OpenIPTV" package="5mzc7dQsGK"', 'id="5mzc7dQsGQ.OpenIPTVGuest" package="5mzc7dQsGQ"');
xml = xml.replace("<name>OpenIPTV</name>", "<name>TV</name>");
xml = xml.replace('<content src="index.html" />', `<content src="index.html" />
     <tizen:app-control>
       <tizen:src name="index.html" reload="disable" />
       <tizen:operation name="http://tizen.org/appcontrol/operation/view" />
     </tizen:app-control>`);
xml = xml.replace('<tizen:privilege name="http://tizen.org/privilege/internet" />',
  '<tizen:privilege name="http://tizen.org/privilege/internet" />\n     <tizen:privilege name="http://tizen.org/privilege/application.launch" />');
fs.writeFileSync(path, xml);
NODE

mkdir -p "$ROOT/build"
python3 - "$ROOT/dist" "$ROOT/build/OpenIPTV-Guest.wgt" "$GUEST_VERSION" <<'PY'
import sys
import zipfile
from pathlib import Path

source, output = map(Path, sys.argv[1:3])
version = sys.argv[3]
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
    if f'version="{version}"' not in manifest:
        raise SystemExit("guest widget manifest has the wrong guest version")
    if "<name>TV</name>" not in manifest:
        raise SystemExit("guest widget manifest has the wrong display name")
    if '<tizen:src name="index.html" reload="disable" />' not in manifest:
        raise SystemExit("guest widget does not register channel requests")
    if '5mzc7dQsGK.OpenIPTV' in manifest:
        raise SystemExit("guest widget still contains the stock application identity")
PY

echo "Built unsigned guest widget at $ROOT/build/OpenIPTV-Guest.wgt"
echo "Sign/package dist with the owner-controlled Samsung profile before installation."
