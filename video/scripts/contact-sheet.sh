#!/usr/bin/env bash
# Pull QC frames (times listed in TIMES, left to right, top to bottom) into out/contact-sheet.png.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=out/rulebreaker-commercial.mp4
[ -f "$SRC" ] || { echo "Render first: npm run render" >&2; exit 1; }
TIMES=(0.1 0.5 1.0 1.5 2.2 2.9 3.5 3.9 4.3 4.7 5.1 5.5 5.9 6.4 6.8 7.2 7.45 7.7 8.3 8.6 8.9 9.2 9.6 10.5)
TMP=$(mktemp -d)
for i in "${!TIMES[@]}"; do
  ffmpeg -v error -y -ss "${TIMES[$i]}" -i "$SRC" -frames:v 1 -vf "scale=480:-1" "$TMP/$(printf %02d "$i").png"
done
ffmpeg -v error -y -pattern_type glob -i "$TMP/*.png" -vf tile=4x6:padding=6:color=white out/contact-sheet.png
rm -rf "$TMP"
echo "out/contact-sheet.png"
