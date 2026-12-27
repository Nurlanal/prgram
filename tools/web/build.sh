#!/bin/bash
# Veb demonu yığır: build/web (Godot) -> build/demo (sıxılmış, yayımlanan qovluq)
set -e; R=$(cd "$(dirname "$0")/../.."; pwd); mkdir -p $R/build/web $R/build/web2 $R/build/demo; touch $R/build/.gdignore
(cd $R/game; godot --headless --export-release "Web demo" ../build/web/index.html 2>&1 | grep -E "ERROR|SCRIPT" || true; godot --headless --export-pack "Web mobil" ../build/web2/index.pck 2>&1 | grep -E "ERROR|SCRIPT" || true)
cd $R/build; gzip -9c web/index.wasm > demo/engine.bin & gzip -9c web/index.pck > game.gz & gzip -9c web2/index.pck > game_m.gz & wait
rm -f demo/game*.bin; for p in game game_m; do split -b 24M -d -a 1 --additional-suffix=.bin $p.gz demo/${p}_; done
cp web/index.js web/index.audio.worklet.js web/index.audio.position.worklet.js demo/; cp $R/tools/web/poster.jpg demo/
python3 - "$R" <<'P'
import sys,os,json,glob
r=sys.argv[1]; z=lambda p:os.path.getsize(r+'/build/'+p)
f=lambda n:sorted(os.path.basename(x) for x in glob.glob(r+'/build/demo/'+n+'_[0-9].bin'))
s={'index.wasm':{'files':['engine.bin'],'gz':z('demo/engine.bin'),'raw':z('web/index.wasm')},'pc':{'files':f('game'),'gz':z('game.gz'),'raw':z('web/index.pck')},'mobil':{'files':f('game_m'),'gz':z('game_m.gz'),'raw':z('web2/index.pck')}}
open(r+'/build/demo/index.html','w').write(open(r+'/tools/web/index.html').read().replace('__SIZES__',json.dumps(s)))
P
ls -la demo
