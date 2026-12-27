"""OSM/Overture + OurAirports + DEM → airports.json (real koordinatlı zolaq, taksi yolu, perron, terminal).
Hündürlük: hava limanı ərazisinə müstəvi uyğunlaşdırılır (relyef də həmin müstəviyə hamarlanır)."""
import json,csv,math,numpy as np,rasterio,shapely,pyarrow.parquet as pq,pyarrow.compute as pc,sys
from shapely.ops import unary_union
from scipy.ndimage import map_coordinates
import mapbox_earcut as ec
from geo import *
OV='/root/geo/ov/'; W=json.load(open('/root/geo/win.json'))
d=rasterio.open('/root/geo/dem/z11.tif'); D=d.read(1)
from pyproj import Transformer
TM3857=Transformer.from_crs(CRS_TM,3857,always_xy=True).transform
def dem(x,y):
    mx,my=TM3857(np.asarray(x,float),np.asarray(y,float)); c,r=~d.transform*(mx,my); return map_coordinates(D,[r-.5,c-.5],order=1,mode='nearest')
def tm(g): return shapely.transform(g,lambda p:np.column_stack(FWD(p[:,0],p[:,1])))
inf=[r for r in pq.read_table(OV+'infrastructure.parquet').to_pylist() if r['subtype'] in('airport','tower')]
bt=pq.read_table(OV+'building.parquet')
A={r['ident']:r for r in csv.DictReader(open('/root/geo/airports.csv')) if r['ident'] in AIRPORTS}
RW=[r for r in csv.DictReader(open('/root/geo/runways.csv')) if r['airport_ident'] in AIRPORTS]
MAGVAR=6.3
NAMES={'UBBB':('Heydər Əliyev Beynəlxalq Hava Limanı','GYD','active'),'UBBG':('Gəncə Beynəlxalq Hava Limanı','GNJ','active'),
'UBBQ':('Qəbələ Beynəlxalq Hava Limanı','GBB','active'),'UBBL':('Lənkəran Beynəlxalq Hava Limanı','LLK','active'),'UBBN':('Naxçıvan Beynəlxalq Hava Limanı','NAJ','active'),
'UBBY':('Zaqatala Beynəlxalq Hava Limanı','ZTU','limited'),'UBBF':('Füzuli Beynəlxalq Hava Limanı','FZL','active'),'UBBZ':('Zəngilan Beynəlxalq Hava Limanı','ZZE','limited'),'UBLC':('Laçın Beynəlxalq Hava Limanı','LHL','active')}
def tri(p):
    p=p.simplify(.4); rings=[np.asarray(p.exterior.coords)[:-1]]+[np.asarray(i.coords)[:-1] for i in p.interiors]
    v=np.vstack(rings); idx=ec.triangulate_float64(v,np.cumsum([len(r) for r in rings]).astype('uint32'))
    return [[round(float(a),1) for a in q] for q in v],[int(i) for i in idx]
out={}
for k in AIRPORTS:
    x0,y0,x1,y1=W[k]; rows=[]
    for r in inf:
        g=tm(shapely.from_wkb(r['geometry'])); c=g.centroid
        if x0<c.x<x1 and y0<c.y<y1: rows.append((r,g,dict(r['source_tags'] or {})))
    rw=[]
    for r,g,t in rows:
        if r['class']=='runway' and g.geom_type=='LineString' and g.length>1500:
            p=np.asarray(g.coords); a,b=p[0],p[-1]
            if a[1]<b[1]: a,b=b,a         # a = şimal ucu
            w=float(t.get('width') or 45)
            brg=math.degrees(math.atan2(b[0]-a[0],b[1]-a[1]))%360
            ref=t.get('ref'); n=round((brg-MAGVAR)%360/10) or 36
            le=ref.split('/') if ref else [f"{n:02d}",f"{(n+17)%36+1:02d}"]
            if abs((int(le[0][:2])*10-brg+MAGVAR+180)%360-180)>90: le=le[::-1]
            rw.append(dict(a=[round(float(v),1) for v in a[:2]],b=[round(float(v),1) for v in b[:2]],w=w,na=le[0],nb=le[1],len=round(g.length),surface=t.get('surface','asphalt')))
    cx=np.mean([[r['a'],r['b']] for r in rw],axis=(0,1))
    apr=[g.buffer(0) for r,g,t in rows if r['class']=='apron' and g.geom_type in('Polygon','MultiPolygon')]
    tax=[(g,float(t.get('width') or (23 if r['class']=='taxiway' else 15))) for r,g,t in rows if r['class'] in('taxiway','taxilane') and g.geom_type=='LineString' and g.length>5]
    approx=[]
    if not apr:  # OSM-də perron yoxdur (Laçın): təxmini perron
        r=rw[0]; a,b=np.array(r['a']),np.array(r['b']); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]]); m=(a+b)/2
        # daha hamar tərəfi seç
        s=min((1,-1),key=lambda s:float(np.ptp(dem(*(m+n*s*np.linspace(60,350,8)[:,None]+0).T))))
        c=m+n*s*260; apr=[shapely.Polygon([c-u*140-n*70,c+u*140-n*70,c+u*140+n*70,c-u*140+n*70])]
        for q in(-90,90): tax.append((shapely.LineString([m+u*q,c+u*q]),23.))
        approx=['apron','taxiway','terminal','tower']
    ap=unary_union(apr); taxu=unary_union([g.buffer(w/2,cap_style=1) for g,w in tax]) if tax else shapely.Polygon()
    rwp=unary_union([shapely.LineString([r['a'],r['b']]).buffer(r['w']/2+7,cap_style=3) for r in rw])
    zone=unary_union([rwp.buffer(160),ap.buffer(120),taxu.buffer(60)]).buffer(80).buffer(-60)
    # müstəvi: zolaq oxu + perron nöqtələri
    pts=[];wt=[]
    for r in rw:
        for t in np.linspace(0,1,60): pts.append(np.array(r['a'])*(1-t)+np.array(r['b'])*t); wt.append(3)
    for p in shapely.get_parts(ap): pts.append([p.representative_point().x,p.representative_point().y]); wt.append(3)
    pts=np.array(pts); wt=np.array(wt,float); z=dem(pts[:,0],pts[:,1]); G=np.column_stack([np.ones(len(pts)),pts-cx])
    co,*_=np.linalg.lstsq(G*wt[:,None],z*wt,rcond=None); g2=np.hypot(co[1],co[2]); 
    if g2>.012: co[1:]*=.012/g2
    pl=[float(v) for v in co]; H=lambda x,y: pl[0]+pl[1]*(x-cx[0])+pl[2]*(y-cx[1])
    # binalar
    inv=[INV(a,b) for a,b in((x0,y0),(x1,y1),(x0,y1),(x1,y0))]; lo=min(p[0] for p in inv),max(p[0] for p in inv); la=min(p[1] for p in inv),max(p[1] for p in inv)
    bb=bt['bbox']; f=lambda n:pc.struct_field(bb,n)
    m=pc.and_(pc.and_(pc.greater(f('xmin'),lo[0]),pc.less(f('xmax'),lo[1])),pc.and_(pc.greater(f('ymin'),la[0]),pc.less(f('ymax'),la[1])))
    bl=[]; ids=[]; term=None
    zz=zone.buffer(30); prep=shapely.prepare(zz)
    for r in bt.filter(m).to_pylist():
        g=tm(shapely.from_wkb(r['geometry'])).buffer(0)
        if g.is_empty or not zz.contains(g.centroid): continue
        ids.append(r['id'])
        if g.intersects(rwp) or g.area<30: continue
        g=max(shapely.get_parts(g),key=lambda q:q.area); nm=(r['names'] or {}).get('primary') or ''; near=g.distance(ap)<60
        isT=r['class'] in('terminal','transportation') or 'erminal' in nm or 'Hava Liman' in nm
        bl.append(dict(g=g,h=r['height'] or (r['num_floors'] or 0)*3.6 or None,cls=r['class'],name=nm,t=isT and g.area>400,near=near))
    if not any(b['t'] for b in bl):
        c=[b for b in bl if b['near']]
        if c: max(c,key=lambda b:b['g'].area)['t']=True
        else:
            p=ap.centroid; r=rw[0]; u=np.array(r['b'])-r['a'];u/=np.linalg.norm(u);n=np.array([-u[1],u[0]]); s=1 if np.dot(np.array([p.x,p.y])-r['a'],n)>0 else -1
            e=ap.minimum_rotated_rectangle; c=np.array([p.x,p.y])+n*s*(math.sqrt(ap.area)*.5+45)
            bl.append(dict(g=shapely.Polygon([c-u*60-n*18,c+u*60-n*18,c+u*60+n*18,c-u*60+n*18]),h=14,cls='terminal',name='Terminal (təxmini)',t=True,near=True)); approx.append('terminal')
    T=max((b for b in bl if b['t']),key=lambda b:b['g'].area+(1e6 if 'Beynəlxalq term' in b['name'] else 0)-(5e5 if 'argo' in b['name'] else 0))['g']
    # dayanacaqlar: perron daxilində terminala ən yaxın, bir-birindən >62 m
    st=[]; inn=ap.buffer(-28)
    if not inn.is_empty:
        a0,b0,a1,b1=inn.bounds; C=[(shapely.Point(a,b).distance(T),a,b) for a in np.arange(a0,a1,9) for b in np.arange(b0,b1,9) if inn.contains(shapely.Point(a,b))]
        for q,a,b in sorted(C):
            if q>38 and all(math.hypot(a-s[0],b-s[1])>64 for s in st):
                n=shapely.ops.nearest_points(shapely.Point(a,b),T)[1]; st.append([round(a,1),round(b,1),round(math.degrees(math.atan2(n.x-a,n.y-b))%360,1)])
            if len(st)>=10: break
    tw=[g.centroid for r,g,t in rows if r['class'] in('observation','control') ]
    if tw: tp=min(tw,key=lambda p:p.distance(T))
    else:
        n=T.centroid; b=T.bounds; e=np.array([n.x,n.y]); r=rw[0]; u=np.array(r['b'])-r['a'];u/=np.linalg.norm(u); q=e+u*(max(b[2]-b[0],b[3]-b[1])/2+45); tp=shapely.Point(*q)
        if ap.intersects(tp.buffer(8)) or taxu.intersects(tp.buffer(8)): tp=shapely.Point(*(e-u*(max(b[2]-b[0],b[3]-b[1])/2+45)))
        if 'tower' not in approx: approx.append('tower')
    B=[]
    for b in bl:
        v,i=tri(b['g']); B.append(dict(p=[[round(float(a),1) for a in q] for q in np.asarray(shapely.orient_polygons(b['g'].simplify(.4)).exterior.coords)[:-1]],v=v,i=i,h=round(float(b['h'] or (16 if b['t'] else 11 if b['g'].area>1500 else 6)),1),t=b['t'],name=b['name']))
    AP=[]
    for p in shapely.get_parts(ap):
        v,i=tri(p); AP.append(dict(v=v,i=i))
    lon,lat=INV(cx[0],cx[1]); n=NAMES[k]
    out[k]=dict(icao=k,iata=n[1],city=AIRPORTS[k],name=n[0],status=n[2],lat=round(lat,6),lon=round(lon,6),c=[round(float(v),1) for v in cx],plane=[round(pl[0],3),pl[1],pl[2]],runways=rw,
      taxi=[dict(w=w,p=[[round(float(a),1) for a in q[:2]] for q in g.simplify(.5).coords]) for g,w in tax],apron=AP,stands=st,tower=[round(tp.x,1),round(tp.y,1)],buildings=B,approx=sorted(set(approx)))
    json.dump(ids,open(f'/root/geo/apt_ids_{k}.json','w'))
    open(f'/root/geo/zone_{k}.wkt','w').write(zone.wkt)
    res=z-H(pts[:,0],pts[:,1])
    print(k,[(r['na'],r['nb'],r['len'],r['w']) for r in rw],'elev',round(pl[0],1),'pub',round(float(A[k]['elevation_ft'] or 0)*.3048,1),'slope%.3f'%np.hypot(*pl[1:]),'res±%.1f'%np.abs(res).max(),'stands',len(st),'bld',len(B),[b['name'] for b in B if b['t']],approx,flush=True)
json.dump(out,open('/root/geo/airports.json','w'),ensure_ascii=False,separators=(',',':'))
