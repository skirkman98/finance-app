#!/bin/bash
# Builds dist/Personal Finance.app from app/main.applescript and index.html.
# Usage: tools/build-app.sh [path-to-icon.icns]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="dist/Personal Finance.app"
rm -rf "$OUT"; mkdir -p dist
osacompile -o "$OUT" app/main.applescript
cp index.html "$OUT/Contents/Resources/index.html"
if [ "${1:-}" ]; then
  cp "$1" "$OUT/Contents/Resources/applet.icns"
  # Newer osacompile adds an asset-catalog icon that overrides applet.icns. Remove it so the custom icon shows.
  rm -f "$OUT/Contents/Resources/Assets.car"
  /usr/libexec/PlistBuddy -c "Delete :CFBundleIconName" "$OUT/Contents/Info.plist" 2>/dev/null || true
fi
codesign --force --deep -s - "$OUT"
echo "Built $OUT"
