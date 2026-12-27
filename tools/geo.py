"""Ortaq coğrafi sabitlər: oyunun dünya sistemi Transverse Mercator (metr), x=şərq, y=şimal."""
from pyproj import Transformer, CRS
LAT0,LON0=40.2,47.8
CRS_TM=CRS.from_proj4(f"+proj=tmerc +lat_0={LAT0} +lon_0={LON0} +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m")
FWD=Transformer.from_crs(4326,CRS_TM,always_xy=True).transform
INV=Transformer.from_crs(CRS_TM,4326,always_xy=True).transform
ROOT=655360.0; HALF=ROOT/2     # kvadrat ağacın kök ölçüsü
SEA=-28.0                      # Xəzərin səviyyəsi (m)
def tile_size(l): return ROOT/2**l
def tile_of(x,y,l):            # sütun qərbdən, sətir şimaldan
    s=tile_size(l); return int((x+HALF)//s),int((HALF-y)//s)
# UBxx: ad, şəhər, status (docs/DATA_SOURCES.md-də mənbə)
AIRPORTS={'UBBB':'Bakı','UBBG':'Gəncə','UBBQ':'Qəbələ','UBBL':'Lənkəran','UBBN':'Naxçıvan','UBBY':'Zaqatala','UBBF':'Füzuli','UBBZ':'Zəngilan','UBLC':'Laçın'}
