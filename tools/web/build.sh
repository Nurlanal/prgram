#!/bin/bash
# Veb demonu yığır: build/web (Godot) -> build/demo (sıxılmış, yayımlanan qovluq)
set -e; R=$(cd "$(dirname "$0")/../.."; pwd); mkdir -p $R/build/web $R/build/demo; touch $R/build/.gdignore
(cd $R/game; godot --headless --export-release "Web demo" ../build/web/index.html 2>&1 | grep -E "ERROR|SCRIPT" || true)
cd $R/build; gzip -9c web/index.wasm > demo/engine.bin & gzip -9c web/index.pck > demo/game.bin & wait
cp web/index.js web/index.audio.worklet.js web/index.audio.position.worklet.js demo/; cp $R/tools/web/poster.jpg demo/
python3 - "$R" <<'P'
import sys,os,json
r=sys.argv[1]; z=lambda p:os.path.getsize(r+'/build/'+p)
s={'index.wasm':{'file':'engine.bin','gz':z('demo/engine.bin'),'raw':z('web/index.wasm')},'index.pck':{'file':'game.bin','gz':z('demo/game.bin'),'raw':z('web/index.pck')}}
open(r+'/build/demo/index.html','w').write(open(r+'/tools/web/index.html').read().replace('__SIZES__',json.dumps(s)))
P
ls -la demo
