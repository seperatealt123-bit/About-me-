#!/usr/bin/env bash
# Preview frames side by side: scripts/preview.sh out.png [--square] FRAME [FRAME...]
# Frames are absolute (30 fps). Bundles once, renders at half size.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=$1; shift
SIZE=(); [ "${1:-}" = "--square" ] && { SIZE=(--width=1080 --height=1080); shift; }
TMP=$(mktemp -d)
npx remotion bundle src/index.ts --out-dir="$TMP/b" --log=error >/dev/null
IN=(); i=0
for f in "$@"; do
  npx remotion still "$TMP/b" VentedPlateAd "$TMP/$i.png" --frame="$f" --scale=0.5 "${SIZE[@]}" --log=error
  IN+=(-i "$TMP/$i.png"); i=$((i + 1))
done
[ $i -gt 1 ] && F="hstack=inputs=$i" || F=null
ffmpeg -loglevel error -y "${IN[@]}" -filter_complex "$F" -frames:v 1 "$OUT"
