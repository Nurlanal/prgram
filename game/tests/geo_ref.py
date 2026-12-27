"""geo.gd proyeksiyasını pyproj ilə tutuşdurur: python3 geo_ref.py | godot --headless -s tests/test_geo.gd"""
import json,os
from pyproj import Transformer
t=Transformer.from_crs('EPSG:4326','+proj=tmerc +lat_0=40.2 +lon_0=47.8 +k=1 +ellps=WGS84 +units=m',always_xy=True)
P=[(la/2,lo/2) for la in range(76,85) for lo in range(89,102)]
json.dump([[la,lo,*t.transform(lo,la)] for la,lo in P],open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'geo_ref.json'),'w'))
