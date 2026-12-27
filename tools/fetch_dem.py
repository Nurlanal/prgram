"""Terrarium DEM (SRTM əsaslı, AWS Open Data) → GeoTIFF (EPSG:3857). Usage: fetch_dem.py out.tif z w s e n"""
import sys,io,math,numpy as np,requests,rasterio
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from rasterio.transform import from_origin
out,z=sys.argv[1],int(sys.argv[2]); w,s,e,n=map(float,sys.argv[3:7])
N=2**z
def tx(lon): return int((lon+180)/360*N)
def ty(lat): return int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*N)
x0,x1,y0,y1=tx(w),tx(e),ty(n),ty(s)
A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),'float32'); S=requests.Session()
S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=24,max_retries=5))
def g(p):
    x,y=p; r=S.get(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png",timeout=60); r.raise_for_status()
    a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype('float32')
    A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
with ThreadPoolExecutor(24) as ex: list(ex.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
R=20037508.342789244; px=2*R/N/256
with rasterio.open(out,'w',driver='GTiff',height=A.shape[0],width=A.shape[1],count=1,dtype='float32',crs='EPSG:3857',transform=from_origin(-R+x0*256*px,R-y0*256*px,px,px),compress='zstd',tiled=True) as d: d.write(A,1)
print(out,A.shape,A.min(),A.max())
