#!/bin/bash
# lanes.sh <out-dir> <cls:spec> ...   two at a time; each writes <out>/<spec>.jpg
out=$1; shift
run() { IFS=: read cls spec <<< "$1"; PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers FX_DIST=${FX_DIST:-$(cd "$(dirname "$0")/../.." && pwd)/dist} FX_W=800 FX_H=450 FX_ZOOM=0.75 FX_AT=${FX_AT:-0.3,0.6,1.0,1.5} timeout 1500 python3 -I $(dirname "$0")/fx.py $cls $spec $out ${SLOTS:-} > $out/$spec.log 2>&1; echo "$spec $(tail -1 $out/$spec.log)"; }
mkdir -p $out
while [ $# -gt 0 ]; do
  run "$1" & a=$!
  if [ $# -gt 1 ]; then run "$2" & b=$!; shift; wait $b; fi
  wait $a; shift
done
