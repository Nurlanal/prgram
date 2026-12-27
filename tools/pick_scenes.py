"""Hər MGRS xanası üçün ən az buludlu Sentinel-2 L2A səhnələrini seçir → scenes.json"""
import sys,re,json,requests,itertools
from concurrent.futures import ThreadPoolExecutor
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/"; S=requests.Session()
S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=5))
def pref(p): 
    t=S.get(B,params={'list-type':2,'prefix':p,'delimiter':'/'},timeout=60).text
    return re.findall(r'<Prefix>([^<]+/)</Prefix>',t)[0 if False else 1:] if t.count('<Prefix>')>1 else []
# 38S/T, 39S/T xanaları
cells=[]
for z,b in (('38','S'),('38','T'),('39','S'),('39','T')):
    cells+=pref(f"sentinel-s2-l2a-cogs/{z}/{b}/")
P=[c+f"{y}/{m}/" for c in cells for y in (2022,2023,2024) for m in (6,7,8)]
# sürətli süzgəc: xananın mövqeyi üçün bir json oxu
def first(c):
    for y in (2023,):
        q=pref(c+f"{y}/7/")
        if q:
            j=item(q[0]); return c,(j or {}).get('bbox')
    return c,None
def item(q):
    n=q.rstrip('/').split('/')[-1]
    try: return S.get(B+q+n+'.json',timeout=60).json()
    except Exception: return None
W,So,E,N=44.6,38.25,51.0,42.0
with ThreadPoolExecutor(32) as ex:
    info=dict(ex.map(first,cells)); 
    keep={c for c,b in info.items() if b and b[0]<E and b[2]>W and b[1]<N and b[3]>So}
    print(len(cells),'cells',len(keep),'keep',flush=True)
    sc=[s for l in ex.map(pref,[p for p in P if p[:p.index('/',26)+0] or True if any(p.startswith(k) for k in keep)]) for s in l]
    print(len(sc),'scenes',flush=True)
    items=[j for j in ex.map(item,sc) if j]
import rasterio,os,numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='4')
def score(s):  # metadata etibarsızdır: kiçik overview üzərində bulud + boşluq payını ölçürük
    try:
        with rasterio.open('/vsicurl/'+s['href']) as d: a=d.read(out_shape=(3,172,172))
        s['nod']=float((a.max(0)==0).mean()); s['cl']=float((a.min(0)>165).mean()); s['score']=s['nod']*1.5+s['cl']*3
    except Exception: s['score']=9
    return s
out={}
for j in items:
    p=j['properties']; h=(j['assets'].get('visual') or j['assets'].get('overview'))['href']
    if h.endswith('TCI.tif'): out.setdefault(j['id'].split('_')[1],[]).append(dict(id=j['id'],cc=p.get('eo:cloud_cover',100),dt=p['datetime'],href=h))
with ThreadPoolExecutor(40) as ex:
    for k in out:
        c=sorted((s for s in out[k] if s['cc']<25),key=lambda s:s['cc']); c=c[::max(1,len(c)//22)][:24]
        out[k]=c
    allc=[s for c in out.values() for s in c]; list(ex.map(score,allc))
for k in out: out[k]=sorted(out[k],key=lambda s:s['score'])[:3]
json.dump(out,open(sys.argv[1],'w'),indent=0)
print({k:[round(s['score'],3) for s in v] for k,v in out.items()})
