"""Sentinel-2 səhnələri → 20 m/px TM mozaika (root şəbəkəsinə bağlı). Usage: mosaic.py scenes.json out.npy"""
import sys,json,os,numpy as np,rasterio,threading
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import distance_transform_edt
from geo import *
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='5',GDAL_HTTP_MULTIPLEX='YES',CPL_VSIL_CURL_CHUNK_SIZE='1048576',GDAL_CACHEMAX='512')
sc=json.load(open(sys.argv[1])); RES=20.0; n=int(ROOT/RES)
M=np.lib.format.open_memmap(sys.argv[2],mode='w+',dtype='uint8',shape=(n,n,3)); lk=threading.Lock()
def rd(s):
    with rasterio.open('/vsicurl/'+s['href'],overview_level=0) as d: return d.read(),d.transform,d.crs,d.bounds
def go(k):
    L=[rd(s) for s in sc[k]]; _,T,C,b=L[0]; st=np.stack([l[0] for l in L]); del L
    lum=st.sum(1,dtype='uint16'); lum[lum==0]=60000                       # boş piksellər sona
    o=np.argsort(lum,0); cnt=(lum<60000).sum(0); pick=np.where(cnt>=3,1,0)   # 3 səhnənin medianı: bulud və kölgə atılır
    ix=np.take_along_axis(o,pick[None],0)[0]
    a=np.take_along_axis(st,ix[None,None],0)[0]; del st,lum,o
    v=(a.max(0)>0)
    w=np.minimum(distance_transform_edt(np.pad(v,1)[::4,::4])*4/200.,1)  # kənarlarda yumşaq keçid
    w=np.repeat(np.repeat(w,4,0),4,1)[1:a.shape[1]+1,1:a.shape[2]+1]; ww=np.zeros(a.shape[1:],'float32'); ww[:w.shape[0],:w.shape[1]]=w; ww*=v
    from rasterio.warp import transform_bounds
    x0,y0,x1,y1=transform_bounds(C,CRS_TM.to_wkt(),*b)
    c0,c1=max(0,int((x0+HALF)/RES)),min(n,int((x1+HALF)/RES)+1); r0,r1=max(0,int((HALF-y1)/RES)),min(n,int((HALF-y0)/RES)+1)
    if c1<=c0 or r1<=r0: return
    DT=from_origin(-HALF+c0*RES,HALF-r0*RES,RES,RES); o=np.zeros((4,r1-r0,c1-c0),'float32')
    for i in range(4): reproject((a[i] if i<3 else ww).astype('float32'),o[i],src_transform=T,src_crs=C,dst_transform=DT,dst_crs=CRS_TM.to_wkt(),resampling=Resampling.bilinear)
    with lk:
        m=M[r0:r1,c0:c1]; al=np.where(m.max(2)>0,o[3],(o[3]>0).astype('float32'))[...,None]
        M[r0:r1,c0:c1]=(m*(1-al)+np.moveaxis(o[:3],0,2)*al+.5).clip(0,255).astype('uint8')
    print(k,flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(go,sc))
print('DONE')
