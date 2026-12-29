"""float nəticələr -> assets/light/*.webp (kvadrat kök kodlaşdırma, E=10)"""
import sys,json,shutil,numpy as np
from pathlib import Path
from PIL import Image
D=Path(sys.argv[1]);O=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parent.parent/'assets/light';O.mkdir(parents=True,exist_ok=True)
m=json.loads((D/'lmeta.json').read_text());e=lambda a,E:np.clip(np.sqrt(np.clip(a,0,None)/E)*255+.5,0,255).astype('u1')
a=np.fromfile(D/'light.bin','f4').reshape(m['th'],2048,6)
Image.fromarray(e(a[...,:3],10)).save(O/'lma.webp',quality=90,method=6)
Image.fromarray(np.concatenate([e(a[...,3],10),e(a[...,4],1),e(a[...,5],1)])).convert('L').save(O/'lmb.webp',quality=86,method=6)
v=np.fromfile(D/'vol.bin','f4').reshape(8*212,142,6)
Image.fromarray(e(v[...,:3],10)).save(O/'lva.webp',lossless=True,method=6)
Image.fromarray(np.dstack([e(v[...,3],10),e(v[...,4],1),e(v[...,5],1)])).save(O/'lvb.webp',lossless=True,method=6)
shutil.copy(D/'lmeta.json',O/'lmeta.json')
for f in O.iterdir():print(f.name,f.stat().st_size//1024,'KB')
print('mean E',a[...,:3].mean((0,1)),'p99',np.percentile(a[...,:3],99.5),'sky',a[...,4].mean())
