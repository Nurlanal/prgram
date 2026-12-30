"""İçərişəhər: Overture Maps (OpenStreetMap + Microsoft ML Buildings, ODbL) → assets/models/icheri.json
python3 -I tools/icheri/osm.py <parquet qovluğu> <repo> [python paketləri]   (parquet: building, segment, infrastructure)
Koordinatlar: mərkəz 49.8345E 40.3662N, x şərq, z cənub, vahid 0.1 m. Bina konturları olduğu kimidir (0.25 m sadələşdirmə)."""
import sys,json,math,re
D,R=sys.argv[1:3];sys.path[:0]=sys.argv[3:4]
import pyarrow.parquet as pq,shapely
from shapely.geometry import Polygon,LineString,Point
L0,B0=49.8345,40.3662;kx=111320*math.cos(math.radians(B0));ky=110574
XY=lambda w:shapely.transform(shapely.from_wkb(w),lambda a:(a-[L0,B0])*[kx,-ky])
rows=lambda n:pq.read_table(f'{D}/{n}.parquet').to_pylist()
nm=lambda r:(r['names'] or {}).get('primary')
# qala divarı: şimalda OSM konturu, qərbdə Kiçik Qala küçəsinin bayır tərəfi (OSM-də bu hissə yoxdur)
W1=[(-66,270),(-101,247),(-141,228),(-157,213),(-171,186),(-181,157),(-185,122),(-193,81),(-203,38),(-208.5,3),(-202,-22),(-176,-96),(-158,-117),(-130,-146),(-104,-150),(-82,-171),(-62,-187),(-35,-204),(-21,-221),(-17,-233),(28,-250.5),(54,-263),(78,-277),(107,-285.5),(138,-284)]
W2=[(164,-284),(197,-285),(217,-269.5)]
# qalan sərhəd: binaların içindən keçir, boşluqlarda karantin divarı
BR=[(217,-269.5),(232,-262),(240,-225),(255,-175),(262,-160),(272,-138),(286,-108),(296,-107),(302,-75),(299,-57),(302,-47),(294,-2),(287,50),(272,72),(250,86),(224,109),(156,171),(145,182),(118,206),(108,222),(92,254),(74,270),(20,266),(-6,282),(-24,280),(-40,270),(-52,268),(-66,270)]
B=Polygon(W1+[(151,-284)]+W2+BR[1:-1]).buffer(0)
SP={'Qız Qalası':'maid','Divanxana':'divan','Şah məscidi':'shah','Şirvanşahlar ailə türbəsi':'turbe','Seyid Yəhya Bakuvinin türbəsi':'bakuvi','Cümə Məscidi':'cume','Seyid Murtuza Məscidi':'mosq','Şirvanşahların yaşayış binası':'pal','Bukhara Caravanserai':'kar','Multani Karvansaray':'kar','Small Caravanserai / Khan Caravanserai':'kar','Two‑Storeyed Caravanserai / Gasim bey Caravanserai':'kar','Underground Bathhouse':'ham','Qədim Hamam':'ham','Xidir Mescidi':'mosq'}
out=[];tot=0
for r in rows('building'):
    g=XY(r['geometry'])
    if r['is_underground'] and nm(r)!='Underground Bathhouse':continue
    for p in getattr(g,'geoms',[g]):
        if p.length**2/max(p.area,1)>400 and p.centroid.y<-230:continue      # divarın öz konturu ayrıca qurulur
        ins=p.intersection(B).area>p.area*.25
        if not ins and p.distance(B)>62 or p.area<5:continue
        q=p.simplify(.25)
        if not q.is_valid or q.is_empty:q=p
        q=shapely.geometry.polygon.orient(Polygon(q.exterior,[h for h in q.interiors if Polygon(h).area>12]),1)
        k=SP.get(nm(r) or '','')
        h=int(abs(p.centroid.x*7.3+p.centroid.y*13.7))%10;f=r['num_floors'] or (1 if p.area<45 else (4+h%3 if not ins else 2 if p.area<140 and h<7 else 3 if h>5 or p.area>900 else 2))
        c=lambda x:[int(round(v*10)) for a in list(x.coords)[:-1] for v in a]
        out.append([c(q.exterior),f,1 if ins else 0,k]+[c(i) for i in q.interiors]);tot+=ins
S=[];NM=[]
fix={'Qəsr küç.':'Qəsr küçəsi','Həqiqət Rzayeva':'Həqiqət Rzayeva küçəsi','Vaqif Mustatafazadə döngə':'Vaqif Mustafazadə döngəsi'}
for r in rows('segment'):
    if r['subtype']!='road' or r['class'] in('trunk','primary','cycleway'):continue
    g=XY(r['geometry']).intersection(B)
    for l in getattr(g,'geoms',[g]):
        if l.geom_type!='LineString' or l.length<3:continue
        n=nm(r);n=fix.get(n,n)
        if n and n not in NM:NM.append(n)
        S.append([[int(round(v*10)) for a in l.simplify(.4).coords for v in a],NM.index(n) if n else -1,0 if r['class'] in('footway','path','steps') else 1])
PW=[]
for r in rows('infrastructure'):
    if r['class']=='city_wall':PW=list(XY(r['geometry']).simplify(.3).coords)
i=lambda L:[int(round(v*10)) for a in L for v in a]
J=dict(src='© OpenStreetMap contributors, ODbL 1.0; Overture Maps 2026-12-16; Microsoft ML Buildings',b=out,s=S,n=NM,w=[i(W1),i(W2)],br=i(BR),pw=i(PW),B=i(list(B.exterior.coords)[:-1]))
t=json.dumps(J,ensure_ascii=False,separators=(',',':'));open(f'{R}/assets/models/icheri.json','w').write(t)
print('bina',len(out),'içəridə',tot,'küçə',len(S),NM,len(t)//1024,'KB','sahə',round(B.area),'m2',[round(v) for v in B.bounds],'küçə km',round(sum(LineString(list(zip(s[0][::2],s[0][1::2]))).length for s in S)/1e4,1))
print({k:sum(o[3]==k for o in out) for k in set(SP.values())})
print('saray divarı',[(round(a),round(b)) for a,b in PW])
