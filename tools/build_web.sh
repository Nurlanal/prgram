#!/bin/bash
# Brauzer demosu: build/site qovluğunu hazırlayır (Bakı–Qəbələ sahəsi, WebGL2, tək axın). Tələb: Godot 4.5.1 veb şablonları.
set -euo pipefail; cd "$(dirname "$0")/../game"; mkdir -p ../build/web ../build/site; W=../build/web; S=../build/site
godot --headless --export-release Web $W/sema.html >/dev/null 2>&1
cp $W/sema.js $W/sema.audio*.js ../web/cover.jpg $S/; gzip -9 -n -c $W/sema.wasm > $S/engine.bin
n=$(( ($(stat -c %s $W/sema.pck)+1)/2 )); head -c $n $W/sema.pck > $S/world-1.bin; tail -c +$((n+1)) $W/sema.pck > $S/world-2.bin
cat $S/world-1.bin $S/world-2.bin | cmp - $W/sema.pck
t=$(cat $S/*.bin | wc -c); sed "s#/\*TOTAL\*/0#$t#" ../web/index.html > $S/index.html; ls -la $S
