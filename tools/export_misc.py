"""Şəhər adları, sərhəd, icmal xəritə, hava limanı JSON-u → game/data"""
import json,pickle,numpy as np,pyarrow.parquet as pq,shapely,sys
from PIL import Image
from geo import *
O=sys.argv[1]; H=np.load('/root/geo/prep_H.npy',mmap_mode='r')
rank={'city':0,'town':1,'village':2,'hamlet':3,None:3}
P=[];seen=set()
for r in pq.read_table('/root/geo/ov/division.parquet').to_pylist():
    if r['country']!='AZ' or r['subtype']!='locality': continue
    n=(r['names'] or {}); nm=n.get('primary'); c=dict(n.get('common') or {}); nm=c.get('az') or nm
    if not nm: continue
    g=shapely.from_wkb(r['geometry']); x,y=FWD(g.x,g.y)
    if abs(x)>HALF or abs(y)>HALF: continue
    k=(nm,round(x/800),round(y/800))
    if k in seen: continue
    seen.add(k); P.append([nm,round(x),round(y),round(float(H[int((HALF-y)/40),int((x+HALF)/40)])),rank.get(r['class'],3),r['population'] or 0])
P.sort(key=lambda p:(p[4],-p[5])); json.dump(P,open(O+'/places.json','w'),ensure_ascii=False,separators=(',',':'))
az=pickle.load(open('/root/geo/az.pkl','rb')).simplify(500); json.dump([[round(v) for q in p.exterior.coords for v in q[:2]] for p in shapely.get_parts(az) if p.area>5e6],open(O+'/border.json','w'))
json.dump(json.load(open('/root/geo/airports.json')),open(O+'/airports.json','w'),ensure_ascii=False,separators=(',',':'))
M=np.load('/root/geo/mosaic20.npy',mmap_mode='r'); a=np.array(M[::16,::16]); sea=np.load('/root/geo/prep_sea.npy',mmap_mode='r')[:-1:8,:-1:8]; a=(a*.8).astype('uint8'); a[sea]=(14,44,66)
h=np.array(H[:-1:8,:-1:8]); sh=np.clip(1+(np.roll(h,2,0)-h+np.roll(h,2,1)-h)/500,.6,1.35)[...,None]; a=np.clip(a*sh,0,255).astype('uint8'); a[sea]=(14,44,66)
Image.fromarray(a).save(O+'/map.webp',quality=78)
print(len(P),[p[0] for p in P[:40]])
need='Bakı Sumqayıt Xırdalan Gəncə Mingəçevir Şəki Qəbələ Quba Qusar Xaçmaz Lənkəran Astara Masallı Şamaxı İsmayıllı Ağdaş Yevlax Bərdə Ağdam Füzuli Cəbrayıl Zəngilan Qubadlı Laçın Kəlbəcər Şuşa Naxçıvan'.split()
S={p[0] for p in P if p[4]<=1}; print('yoxdur:',[n for n in need if n not in S])
