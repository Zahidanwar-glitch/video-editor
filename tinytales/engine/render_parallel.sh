#!/bin/bash
# Render an episode with N parallel workers and join the parts: render_parallel.sh <episode dir> <out.mp4> [workers]
set -e
EP=$1; OUT=$2; N=${3:-4}; HERE=$(dirname "$0"); TMP=$(dirname "$OUT")/parts_$$; mkdir -p "$TMP"
FR=$(python3 -c "import json,sys;t=open('$EP/timeline.js').read();d=json.loads(t[t.index('{'):t.rindex('}')+1]);print(round(d['duration']*d['fps']))")
STEP=$(( (FR + N - 1) / N )); : > "$TMP/list.txt"
for i in $(seq 0 $((N-1))); do
  node "$HERE/render.cjs" "$EP" "$TMP/p$i.mp4" --range $((i*STEP)) $(((i+1)*STEP)) &
  echo "file 'p$i.mp4'" >> "$TMP/list.txt"
done
wait
ffmpeg -y -loglevel error -f concat -safe 0 -i "$TMP/list.txt" -c copy "$OUT" && rm -rf "$TMP" && echo "rendered $FR frames -> $OUT"
