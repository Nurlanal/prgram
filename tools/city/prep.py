"""City Props (Sketchfab Standard lisenziyası — fayllar repoya qoyulmur): python3 -I prep.py <usdz qovluğu> <iş qovluğu> <usd-core> <qalın şrift.ttf>"""
import sys,json,glob;sys.path.insert(0,sys.argv[3])
from pathlib import Path
from pxr import Usd,UsdGeom,UsdShade
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import numpy as np
S,W,FT=sys.argv[1],Path(sys.argv[2]),sys.argv[4];O=Path(__file__).resolve().parents[2]/'assets/private';O.mkdir(exist_ok=True);A=2048
big='ATM Crossing Sign Utility Dumpster Manhole ConcreteBench Crate1 ParkingMeter Pallet'.split();CELL={}
sm='BenchA Crate2 Drain DumpsterLid FireHydrant Grate Light Pallet2 ParkBenchLong ParkBenchShort PostBarrier PostBox Structure Tarp TrashCanCap TrashCanLarge TrashCanSmall TrashCommercial'.split()
for i,k in enumerate(big):CELL[k]=(i%4*512,i//4*512,512)
for i,k in enumerate(sm):j=10+i//4;CELL[k]=(j%4*512+i%2*256,j//4*512+i%4//2*256,256)
key=lambda n:{'Pallet_shader2':'Pallet2','Crate3_shader':'Crate1','Crate4_shader':'Crate1'}.get(n,n.replace('_shader',''))
def load(k,kind):
    n='Pallet_shader2' if k=='Pallet2' else k+'_shader';return Image.open(glob.glob(f'{S}/0/{n}_{kind}.*')[0]).convert('RGBA' if kind=='baseColor' else 'RGB').transpose(1).resize((512,512),Image.LANCZOS)
def txt(d,box,s,col,mx=99):
    x0,y0,x1,y1=box;L=s.split('\n');z=mx
    while z>6:
        f=ImageFont.truetype(FT,z);w=max(d.textlength(l,font=f) for l in L)
        if w<=x1-x0 and z*1.12*len(L)<=y1-y0:break
        z-=1
    for i,l in enumerate(L):d.text(((x0+x1)/2,(y0+y1)/2+(i-(len(L)-1)/2)*z*1.12),l,font=f,fill=col,anchor='mm')
def paint(k,m):  # real brend və ingiliscə yazılar silinir, yerinə orijinal azərbaycanca yazı
    d=ImageDraw.Draw(m);R=lambda b,c:d.rectangle(b,fill=c)
    if k=='ATM':
        R((236,100,360,152),(92,140,246));txt(d,(200,92,398,160),'BANKOMAT',(255,255,255));R((345,300,478,430),(18,40,190));txt(d,(352,306,470,340),'XİDMƏT\nMÜVƏQQƏTİ',(235,240,255));txt(d,(352,345,470,375),'DAYANDIRILIB',(255,214,90));R((352,386,470,424),(30,60,220));txt(d,(356,388,466,422),'KARTI DAXİL\nETMƏYİN',(235,240,255));R((331,53,365,80),(30,30,32))
    if k=='Crossing':
        Y=(203,222,12)
        for x,y in((544,0),(692,8)):
            x-=520;R((x+8,y+84,x+100,y+140),Y);txt(d,(x+8,y+86,x+100,y+138),'DİQQƏT',(20,20,20));R((x+20,y+252,x+88,y+274),(226,228,230));txt(d,(x+16,y+250,x+92,y+276),'PİYADA',(20,20,20));R((x+4,y+380,x+114,y+426),Y);txt(d,(x+6,y+386,x+102,y+422),'KEÇİDDƏ\nDAYAN',(20,20,20));R((x+22,y+180,x+90,y+216),(178,28,32));txt(d,(x+20,y+182,x+92,y+214),'DAYAN',(255,255,255))
    if k=='Dumpster':
        R((78,92,223,175),(226,228,222));txt(d,(84,96,217,136),'TƏMİZ ŞƏHƏR',(24,96,60));txt(d,(84,138,217,172),'MƏİŞƏT\nTULLANTILARI',(40,44,42));R((406,96,462,174),(228,226,222));txt(d,(409,98,459,172),'MAŞIN\nSAXLAMA',(180,24,24));R((354,24,449,64),(214,178,40));txt(d,(358,26,445,62),'EHTİYATLI OL',(20,20,20))
    if k=='PostBox':
        for b in((237,194,291,252),(370,366,425,424)):R(b,(225,228,232));txt(d,(b[0]+3,b[1]+4,b[2]-3,b[1]+36),'POÇT',(26,36,120));txt(d,(b[0]+3,b[1]+36,b[2]-3,b[3]-4),'QUTUSU',(26,36,120))
        R((252,420,288,462),(30,30,82));R((373,148,435,180),(225,228,232));txt(d,(375,150,433,178),'HƏR GÜN\n10:00  17:00',(26,30,70))
    if k=='Utility':
        R((283,24,304,43),(226,190,40));txt(d,(284,25,303,42),'!',(0,0,0));R((478,28,503,45),(226,190,40));R((288,165,324,193),(236,236,236));R((288,165,324,177),(190,24,24));txt(d,(289,165,323,177),'TƏHLÜKƏ',(255,255,255));txt(d,(289,178,323,192),'YÜKSƏK\nGƏRGİNLİK',(20,20,20))
    if k=='ParkingMeter':
        for x in(0,208):
            d.pieslice((x+138,24,x+266,142),208,332,fill=(222,214,190));txt(d,(x+150,34,x+252,60),'2 SAATADƏK',(24,24,24));R((x+142,136,x+262,168),(24,24,26));txt(d,(x+148,138,x+256,166),'QƏPİK ATIN\nDƏSTƏYİ BURUN',(230,230,220))
    if k=='Manhole':
        r=m.crop((130,300,330,345));r2=m.crop((130,300,330,350));m.paste(m.crop((130,120,330,200)).resize((200,80)),(130,232));  # SEWER yazısı naxışla örtülür
        m.paste(m.crop((150,120,310,170)),(150,312))
    if k=='Sign':
        R((0,0,200,235),(232,232,226));R((8,8,184,34),(30,60,110));txt(d,(12,9,180,33),'AVTOBUS CƏDVƏLİ',(255,255,255))
        for i,(a,b) in enumerate((('5','Mərkəz — Sahil'),('14','Bazar — Xəstəxana'),('21','Vağzal — Park'),('32','Körpü — Məktəb'),('88','Mərkəz — Karantin'))):
            y=46+i*32;R((10,y,42,y+24),(196,40,30));txt(d,(11,y,41,y+24),a,(255,255,255));txt(d,(50,y,182,y+24),b,(30,30,30),16);d.line((10,y+28,184,y+28),fill=(150,150,146))
        R((6,206,186,230),(200,30,24));txt(d,(10,207,182,229),'BÜTÜN REYSLƏR LƏĞV EDİLİB',(255,255,255))
        def grad(b,c0,c1):
            for y in range(b[1],b[3]):t=(y-b[1])/(b[3]-b[1]);d.line((b[0],y,b[2],y),fill=tuple(int(p+(q-p)*t) for p,q in zip(c0,c1)))
        grad((200,0,512,252),(14,60,110),(120,170,190));d.polygon([(200,190),(300,130),(380,185),(450,140),(512,180),(512,252),(200,252)],fill=(30,62,60));txt(d,(222,20,440,96),'DAĞ HAVASI\nSƏNİ GÖZLƏYİR',(255,255,255));txt(d,(222,100,400,122),'Turizm mərkəzi',(255,224,140))
        grad((0,236,232,512),(150,24,20),(60,8,10));txt(d,(14,250,214,330),'YAD ADAMA\nQAPI AÇMA',(255,238,200));d.ellipse((62,344,166,448),outline=(255,238,200),width=9);d.line((78,360,150,432),fill=(255,238,200),width=9);R((100,366,128,428),(255,238,200));txt(d,(14,462,214,496),'Mülki müdafiə qərargahı',(255,214,120))
        grad((233,248,512,512),(18,70,52),(6,26,22));txt(d,(250,264,460,326),'ÇƏMƏN ÇAYI',(248,240,214));d.pieslice((290,330,420,470),0,180,fill=(196,86,26));d.ellipse((290,380,420,420),fill=(226,120,40));d.arc((400,384,450,436),270,90,fill=(232,232,224),width=8);d.line((280,474,430,474),fill=(232,232,224),width=7);txt(d,(250,482,460,506),'Hər süfrənin istisi',(248,240,214))
    if k=='Light':  # mavi şüşə → tutqun süd rəngi
        a=np.array(m).astype(int);b=(a[...,2]>a[...,0]+25);a[b,:3]=(196,186,160);a[...,3]=255;return Image.fromarray(a.astype('u1'))
    return m
C=Image.new('RGB',(A,A));N=Image.new('RGB',(A,A),(128,128,255));AL={}
for k,(x,y,s) in CELL.items():
    m=paint(k,load(k,'baseColor'));AL[k]=np.array(m.getchannel('A'));c=m.convert('RGB')
    if k=='Light':AL[k][:]=255
    if k in('ParkBenchLong','BenchA','TrashCanCap','PostBox','FireHydrant','TrashCanLarge'):c=ImageEnhance.Color(c).enhance(.72)
    if k in('TrashCanSmall','DumpsterLid'):c=c.point(lambda v:v+14)
    if k=='PostBox':c=c.point(lambda v:min(255,int(v*1.35)))
    C.paste(c.resize((s,s),Image.LANCZOS),(x,y));N.paste(load(k,'normal').resize((s,s),Image.LANCZOS),(x,y))
C.save(O/'city-c.webp',quality=84,method=6);N.resize((1024,1024),Image.LANCZOS).save(O/'city-n.webp',quality=84,method=6)
G={};st=Usd.Stage.Open(S+'/scene.usdc')
for p in st.Traverse():
    if not p.IsA(UsdGeom.Mesh):continue
    m=UsdGeom.Mesh(p);k=key(UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0].GetPrim().GetName());v=np.array(m.GetPointsAttr().Get());M=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0));v=(np.c_[v,np.ones(len(v))]@M)[:,:3]/100
    n=np.array(m.GetNormalsAttr().Get())@np.linalg.inv(M[:3,:3]).T;n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;ix=np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1,3);uv=np.array(UsdGeom.PrimvarsAPI(p).GetPrimvar('st0').Get()).clip(0,1)
    g=p.GetName().split('_')[0];g='Dumpster' if g.startswith('Lid') else 'Tarp' if g.startswith('Tarp') else g;x,y,s=CELL[k];pad=2.5
    a=np.c_[(x+pad+uv[:,0]*(s-2*pad))/A,1-(y+pad+uv[:,1]*(s-2*pad))/A];cu=uv[ix].mean(1);al=AL[k][(cu[:,1]*511).astype(int),(cu[:,0]*511).astype(int)]
    for q,sel in(('',al>=200),('~',al<200)):
        if sel.any():G.setdefault(g+q,[]).append((v,n,a,ix[sel]))
SC=dict(TrashCanCap=1.15,TrashCanLarge=1.2,TrashCanSmall=1.2,TrashCommercial=1.2,PostBarrier=1.15,PostBarrier2=1.15,Crossing=1.35,Dumpster=1.3,Light=1.4,ParkingMeter=1.35,PostBox=1.35,BusStop=1.12,ATM=1.2,ParkBenchLong=1.05,ParkBenchShort=1.05,ConcreteBench=1.05,Utility=1.05,Tarp=1.15)
info={}
for g in[k for k in G if k[-1]!='~']:
    P=np.concatenate([q[0] for q in G[g]]);best=(1e9,0)
    if g in('BusStop','pallet1','pallet2','Tarp','PostBarrier','PostBarrier2','Crossing','Manhole'):
        for t in np.radians(np.arange(0,180,.5)):
            X=P[:,0]*np.cos(t)-P[:,2]*np.sin(t);Z=P[:,0]*np.sin(t)+P[:,2]*np.cos(t);w,h=np.ptp(X),np.ptp(Z)
            if w>=h-1e-6 and w*h<best[0]-1e-6:best=(w*h,t)
    t=best[1];Rm=np.array([[np.cos(t),0,-np.sin(t)],[0,1,0],[np.sin(t),0,np.cos(t)]]);s=SC.get(g,1);Q=P@Rm.T;c=(Q.min(0)+Q.max(0))/2;c[1]=Q[:,1].min()
    for q in('','~'):
        if g+q not in G:continue
        V,I=[],[];o=0
        for v,n,a,ix in G[g+q]:V.append(np.c_[(v@Rm.T-c)*s,n@Rm.T,a]);I.append(ix+o);o+=len(v)
        V=np.concatenate(V);np.asarray(V,'<f4').tofile(W/f'{g}{q}.v');np.concatenate(I).astype('<u4').tofile(W/f'{g}{q}.i')
    info[g]=[round(float(z),3) for z in np.ptp(Q,axis=0)*s];print(g,info[g],round(float(np.degrees(t)),1),[k for k in(g,g+'~') if k in G])
json.dump({'size':info,'glass':[k for k in G if k[-1]=='~'],'atm':[c/A for c in CELL['ATM']]},open(W/'info.json','w'))
