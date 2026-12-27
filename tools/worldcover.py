"""ESA WorldCover 2021 → 20 m TM sinif rasteri"""
import sys,os,numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from concurrent.futures import ThreadPoolExecutor
from geo import *
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'); n=32768
M=np.zeros((n,n),'uint8')
def rd(k):
    try:
        with rasterio.open(f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{k}_Map.tif",overview_level=0) as d: return k,d.read(1),d.transform,d.crs
    except Exception as e: return k,None,str(e)[:80],None
with ThreadPoolExecutor(3) as ex:
    for k,a,T,C in ex.map(rd,[f"N{la}E{lo:03d}" for la in (36,39) for lo in (42,45,48,51)]):
        if a is None: print(k,T); continue
        o=np.zeros((n,n),'uint8'); reproject(a,o,src_transform=T,src_crs=C,dst_transform=from_origin(-HALF,HALF,20,20),dst_crs=CRS_TM.to_wkt(),resampling=Resampling.nearest,num_threads=4)
        M=np.maximum(M,o); print(k,flush=True)
np.save(sys.argv[1],M); print('DONE',np.unique(M,return_counts=True))
