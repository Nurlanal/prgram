"""Bina və yolları L8 xanalarına (2560 m) bölür → /root/geo/cells/*.npz (tək fayl: bld.npy, road.pkl)"""
import numpy as np,pyarrow.parquet as pq,pyarrow.compute as pc,shapely,json,pickle,glob,re
from geo import *
AZ=[r for r in pq.read_table('/root/geo/ov/division_area.parquet').to_pylist() if r['subtype']=='country' and r['country']=='AZ' and r['class']=='land']
az=shapely.unary_union([shapely.from_wkb(r['geometry']) for r in AZ])
tm=lambda g:shapely.transform(g,lambda p:np.column_stack(FWD(p[:,0],p[:,1])))
azt=tm(az).simplify(60); pickle.dump(azt,open('/root/geo/az.pkl','wb')); azs=azt.simplify(300).buffer(300)
skip=set(sum((json.load(open(f)) for f in glob.glob('/root/geo/apt_ids_*.json')),[]))
f=pq.ParquetFile('/root/geo/ov/building.parquet'); out=[]
shapely.prepare(azs); big=[]
for b in f.iter_batches(400000,columns=['id','geometry','height','num_floors','class']):
    g=shapely.from_wkb(b['geometry'].to_numpy(zero_copy_only=False)); g=tm(g); c=shapely.centroid(g); X,Y=shapely.get_x(c),shapely.get_y(c)
    ar=shapely.area(g); ok=(ar>=45)&shapely.contains_xy(azs,X,Y); ok&=~np.array([i in skip for i in b['id'].to_pylist()])
    g=g[ok]; X,Y,ar=X[ok],Y[ok],ar[ok]
    h=b['height'].to_numpy(zero_copy_only=False).astype(float)[ok]; nf=b['num_floors'].to_numpy(zero_copy_only=False).astype(float)[ok]
    h=np.where(np.isnan(h),nf*3.2,h); 
    r=shapely.oriented_envelope(g); r=np.array([q if q.geom_type=='Polygon' else q.buffer(3).envelope for q in r])
    co=shapely.get_coordinates(r).reshape(-1,5,2); e1=co[:,1]-co[:,0]; e2=co[:,2]-co[:,1]
    l1,l2=np.hypot(*e1.T),np.hypot(*e2.T); s=l1>=l2
    L=np.where(s,l1,l2);Wd=np.where(s,l2,l1); an=np.where(s,np.arctan2(e1[:,1],e1[:,0]),np.arctan2(e2[:,1],e2[:,0]))%np.pi
    k=np.sqrt(np.clip(ar/(L*Wd+.01),.35,1)); L*=k**.5*1.0; Wd=np.minimum(Wd,ar/np.maximum(L,1))   # sahə qorunur
    cc=shapely.centroid(r)
    out.append(np.column_stack([X,Y,L,Wd,an,np.nan_to_num(h),ar]).astype('float64'))
    print(sum(map(len,out)),flush=True)
B=np.vstack(out); np.save('/root/geo/bld.npy',B); print('bld',B.shape,'h known',(B[:,5]>0).mean(),B[:,5].max())
KL={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'unclassified':5,'residential':6,'living_street':6}
t=pq.read_table('/root/geo/ov/segment.parquet',columns=['geometry','subtype','class']); cl=np.array([KL.get(c,-1) for c in t['class'].to_pylist()]); rail=np.array([s=='rail' for s in t['subtype'].to_pylist()]); cl[rail]=7
g=shapely.from_wkb(t['geometry'].to_numpy()); ok=cl>=0; g=tm(g[ok]);cl=cl[ok]; 
i=shapely.intersects(azs,g); g=shapely.simplify(g[i],2.5);cl=cl[i]; pickle.dump((g,cl),open('/root/geo/road.pkl','wb')); print('roads',len(g),np.bincount(cl),shapely.length(g).sum()/1e3,'km')
