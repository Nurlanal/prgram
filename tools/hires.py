"""Hava limanları və Bakı üçün 10 m/px pəncərələr. Usage: hires.py scenes.json outdir"""
import sys,json,os,numpy as np,rasterio
from rasterio.warp import reproject,Resampling,transform_bounds
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from geo import *
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='5',CPL_VSIL_CURL_CHUNK_SIZE='1048576')
sc=json.load(open(sys.argv[1])); S=tile_size(8)
WIN=json.load(open(sys.argv[3]))  # ad: [x0,y0,x1,y1] TM, L8 xanalarına yuvarlanmış
def go(it):
    k,(x0,y0,x1,y1)=it; w,h=int((x1-x0)/10),int((y1-y0)/10); out=np.zeros((h,w,3),'uint8'); DT=from_origin(x0,y1,10,10)
    for m in sc:
        s=sc[m][0]; bb=None
        with rasterio.open('/vsicurl/'+s['href']) as d:
            l,b,r,t=transform_bounds(CRS_TM.to_wkt(),d.crs,x0,y0,x1,y1); B=d.bounds
            l,b,r,t=max(l,B.left),max(b,B.bottom),min(r,B.right),min(t,B.top)
            if l+100>=r or b+100>=t: continue
            win=from_bounds(l,b,r,t,d.transform).round_offsets().round_lengths(); a=d.read(window=win); T=d.window_transform(win); C=d.crs
        o=np.zeros((3,h,w),'uint8'); reproject(a,o,src_transform=T,src_crs=C,dst_transform=DT,dst_crs=CRS_TM.to_wkt(),resampling=Resampling.cubic,src_nodata=0,dst_nodata=0)
        o=np.moveaxis(o,0,2); z=out.max(2)==0; out[z]=o[z]
        if (out.max(2)>0).all(): break
    np.save(f"{sys.argv[2]}/{k}.npy",out); print(k,out.shape,(out.max(2)==0).mean(),flush=True)
with ThreadPoolExecutor(5) as ex: list(ex.map(go,WIN.items()))
print('DONE')
