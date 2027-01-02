"""Relyef, AO, səth çəkiləri, əşyaların yerləşməsi, ot.  python3 terrain.py <pht_qovluğu> <direnis> <game>
Ərazi tam uydurmadır: heç bir real koordinat və ya hərbi məntəqənin planı istifadə olunmayıb."""
import sys,os,json,math,tempfile,numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates, zoom
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import Glb
from PIL import Image
PT,SRC,G=sys.argv[1:4]; rng=np.random.default_rng(2010); N=384; H2=N//2
def noise(n,cell,seed):
    r=np.random.default_rng(seed); k=int(math.ceil(n/cell))+4; z=zoom(r.uniform(-1,1,(k,k)),cell,order=3); return z[:n,:n]
X,Z=np.meshgrid(np.arange(N+1)-H2,np.arange(N+1)-H2)     # [z,x]
PATH=np.array([(0,165,18),(0,130,20),(-8,104,21),(-26,76,24),(-47,48,27),(-58,16,32),(-50,-4,32),(-30,-20,31),(-8,-32,33),(14,-44,36),(34,-56,38),(34,-76,42),(18,-94,49),(4,-106,54),(0,-116,55)],float)
EXTRA=np.array([(0,-148,47),(0,-186,42),(-42,-140,46),(44,-142,46),(-60,-172,42),(60,-172,42)],float)
def dens(P,k=10):
    o=[]
    for a,b in zip(P[:-1],P[1:]):
        for t in np.linspace(0,1,k,endpoint=False): o.append(a+(b-a)*t)
    return np.array(o+[P[-1]])
S=dens(PATH); A=np.vstack([S,EXTRA]); num=den=0; dmin=np.full(X.shape,1e9); dp=np.full(X.shape,1e9)
for i,(x,z,y) in enumerate(A):
    d=np.hypot(X-x,Z-z); w=1/(d*d+60)**2; num=num+w*y; den=den+w; dmin=np.minimum(dmin,d)
    if i<len(S): dp=np.minimum(dp,d)
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
base=num/den
n1=noise(N+1,64,1); n2=noise(N+1,24,2); n3=noise(N+1,9,3); n4=gf(np.random.default_rng(4).normal(size=(N+1,N+1)),1.3); n4/=n4.std()*2.2   # şəbəkə naxışı yaratmayan xırda kələ-kötürlük
n3=gf(np.random.default_rng(3).normal(size=(N+1,N+1)),3.6); n3/=n3.std()*2.2
ridge=1-np.abs(noise(N+1,48,5)); h=base+ss(28,135,dmin)*46+ss(18,80,dmin)*(ridge*17-5+n2*6)+ss(4,24,dmin)*(n2*1.5+n3*.8)+n3*.14+n4*.05
# dağ yamaclarında laylı qaya pillələri
st=ss(50,110,dmin); q=h/5.; h=h*(1-st*.55)+st*.55*(np.floor(q)+ss(.35,.95,q-np.floor(q)))*5
PADS=[(0,130,20,24),(-60,9,31.5,15),(38,-60,38.5,15),(0,-116,55,13)]
for x,z,y,r in PADS: w=1-ss(r*.6,r*1.5,np.hypot(X-x,Z-z)); h=h*(1-w)+(y+n3*.1)*w
TR=[[(-24,113),(-12,108),(2,109),(14,106),(24,109)],[(8,-46),(20,-41),(34,-41),(47,-46),(56,-55)],[(-25,-118),(-15,-129),(0,-133),(15,-130),(26,-119)]]
tr=np.full(X.shape,1e9); trseg=[]
for T in TR:
    for (ax,az),(bx,bz) in zip(T[:-1],T[1:]):
        L2=(bx-ax)**2+(bz-az)**2; t=np.clip(((X-ax)*(bx-ax)+(Z-az)*(bz-az))/L2,0,1); tr=np.minimum(tr,np.hypot(X-ax-(bx-ax)*t,Z-az-(bz-az)*t)); trseg.append(((ax,az),(bx,bz)))
flat=gf(h,3); w=1-ss(2.5,6,tr); h=h*(1-w)+flat*w
h+=ss(3.4,2.4,tr)*0 + .12*np.exp(-((tr-2.9)/.8)**2)        # torpaq bəndi
DP=.72   # səngər dərinliyi: ayaq üstə kisənin üstündən görünür, çömbələndə gizlənir
h-=DP*(1-ss(.75,1.75,tr))
# girişlər: səngərin uclarında rampa (uclar özü yarımdairəvi bitir)
for T in TR:
    for e,f in((T[0],T[1]),(T[-1],T[-2])):
        d=np.array(e,float)-np.array(f,float); d/=np.linalg.norm(d); a=(X-e[0])*d[0]+(Z-e[1])*d[1]; l=np.abs((X-e[0])*-d[1]+(Z-e[1])*d[0]); m=(a>-3.5)&(a<2.5)&(l<1.8); r=np.clip((a+3.5)/6,0,1); h=np.where(m,np.minimum(h,flat-DP*(1-r)),h)
# arxa keçid (T3 və T2-nin ortasında oyunçu tərəfə rampa)
for x0,z0,dx,dz in((34,-41,0,-1),(0,-133,0,1),(2,109,0,1)):
    a=(X-x0)*dx+(Z-z0)*dz; l=np.abs((X-x0)*dz-(Z-z0)*dx); m=(a>=0)&(a<6)&(l<1.3); h=np.where(m,np.minimum(h,flat-DP*(1-np.clip(a/6,0,1))),h)
h=h.astype(np.float32)
hs=lambda x,z:float(map_coordinates(h,[[z+H2],[x+H2]],order=1)[0])
gz,gx=np.gradient(h); slope=np.degrees(np.arctan(np.hypot(gx,gz))); nr=np.stack([-gx,np.ones_like(h),-gz],-1); nr/=np.linalg.norm(nr,axis=-1,keepdims=True)
ao=np.ones_like(h)
for s,k in((1.2,.55),(3,.22),(8,.09),(20,.03)): ao*=np.clip(1-np.maximum(gf(h,s)-h,0)*k,.25,1)
rock=np.clip(ss(27,40,slope+n3*6)+ss(70,120,dmin)*ss(.1,.7,n2)*.8,0,1)*(tr>2.2); dirt=np.clip(ss(3.2,1.2,dp+n3*.9)+ss(4.2,2.6,tr)+sum(ss(r*.95,r*.45,np.hypot(X-x,Z-z)+n2*4)*.8 for x,z,y,r in PADS),0,1); grav=np.clip(ss(.15,.75,n1*.5+n3*.6+n4*.2)+ss(18,28,slope)*.6,0,1)
col=np.stack([dirt,rock*(1-dirt*.6),grav,ao],-1)
h.tofile(f'{G}/data/height.bin'); (np.clip(col,0,1)*255).astype(np.uint8).tofile(f'{G}/data/splat.bin')
# ---------- parçalar: LOD0 1 m, LOD1 4 m, kənarlarda ətək
C=48; K=N//C; tri=0; g=Glb()
def chunk(ci,cj,st):
    a=np.arange(0,C+1,st); I,J=np.meshgrid(a,a); I=I+ci*C; J=J+cj*C; n=len(a); P=np.stack([I-H2,h[J,I],J-H2],-1).reshape(-1,3).astype(float); Nn=nr[J,I].reshape(-1,3); Cc=col[J,I].reshape(-1,4); q=np.arange(n*n).reshape(n,n)
    a0,b0,c0,d0=q[:-1,:-1].ravel(),q[:-1,1:].ravel(),q[1:,1:].ravel(),q[1:,:-1].ravel(); f=(np.add.outer(np.arange(n-1),np.arange(n-1)).ravel()%2)==0
    T=np.concatenate([np.stack([a0,c0,b0],1)[f],np.stack([a0,d0,c0],1)[f],np.stack([a0,d0,b0],1)[~f],np.stack([b0,d0,c0],1)[~f]])
    ed=[q[0],q[-1][::-1],q[:,0][::-1],q[:,-1]]
    for e in ed:
        o=len(P); P=np.vstack([P,P[e]-[0,1.5,0]]); Nn=np.vstack([Nn,Nn[e]]); Cc=np.vstack([Cc,Cc[e]]); m=len(e); s=np.arange(m-1); T=np.vstack([T,np.stack([e[:-1],e[1:],o+s+1],1),np.stack([e[:-1],o+s+1,o+s],1)])
    return P,Nn,Cc,T
for cj in range(K):
    for ci in range(K):
        for l,st in((0,1),(1,4)): P,n_,c_,T=chunk(ci,cj,st); g.node(f't_{ci}_{cj}_{l}',mesh=g.mesh(f't_{ci}_{cj}_{l}',[g.prim('terrain',P,n_,None,T,col=c_)]))
g.save(f'{G}/models/terrain.glb')
# ---------- uzaq dağlar
M=72; r0=170; g=Glb(); th=np.linspace(0,2*math.pi,M*2+1); rr=np.concatenate([[168,192],np.geomspace(215,1500,22)]); big=noise(520,40,11); bg2=noise(520,12,12); P=[]
for i,r in enumerate(rr):
    for t in th:
        x,z=r*math.cos(t),r*math.sin(t); k=min(1,H2/max(abs(x),abs(z))); e=hs(min(max(x*k,-H2),H2),min(max(z*k,-H2),H2)); u,v=x/1500*250+258,z/1500*250+258; b=float(map_coordinates(big,[[v],[u]],order=1)[0]); b2=float(map_coordinates(bg2,[[v],[u]],order=1)[0]); w=float(ss(200,520,r)); m=70+190*max(0,1-abs(b))**1.6*float(ss(200,800,r))+b2*38*w; P.append([x,(e-4 if r<200 else e*(1-w)+m*w),z])
P=np.array(P); n=len(th); Y=P[:,1].reshape(len(rr),n)[:,:-1]; Ys=gf(Y,[.7,1.3],mode=['nearest','wrap']); k=ss(1,5,np.arange(len(rr)))[:,None]; Y=Y*(1-k)+Ys*k; P[:,1]=np.hstack([Y,Y[:,:1]]).ravel(); I=[]
for i in range(len(rr)-1):
    for j in range(n-1): a=i*n+j; I+=[[a,a+1,a+n+1],[a,a+n+1,a+n]]
I=np.array(I); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); nn=np.zeros_like(P); [np.add.at(nn,I[:,k],f) for k in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)
if nn[:,1].mean()<0: nn=-nn; I=I[:,::-1]
c=np.ones((len(P),4)); c[:,0]=0; c[:,1]=ss(.9,.72,nn[:,1]); c[:,2]=.5; g.node('mountains',mesh=g.mesh('mountains',[g.prim('terrain',P,nn,None,I,col=c)])); g.save(f'{G}/models/mountains.glb')
# ---------- yerləşmə
L=[]; occ=[]
def put(m,x,z,r=0,s=1,c='tri',dy=0,y=None,tilt=None,**k):
    d=dict(m=m,p=[round(x,2),round((hs(x,z) if y is None else y)+dy,3),round(z,2)],r=round(r%360,1),s=round(s,2),c=c,**k)
    if tilt: d['t']=tilt
    L.append(d); occ.append((x,z,2.2*s if m not in('ruin','bunker','tent') else 6)); return d
def row(m,a,b,step,**k):
    a=np.array(a,float);b=np.array(b,float);D=np.linalg.norm(b-a);n=max(1,round(D/step)); r=math.degrees(math.atan2(-(b-a)[1],(b-a)[0]))
    for i in range(n): p=a+(b-a)*(i+.5)/n; put(m,p[0],p[1],r+k.get('flip',0),c=k.get('c','box'))
# məntəqə
put('tent',-10,134,80); put('tent',10,139,-70); put('tower',13,119,180); put('pole',2,125,0,c=''); put('mast',-16,143,20,c=''); put('uaz',18,131,-35,c='box'); put('table',-5.5,127.5,15,c='box'); put('radio',-5.3,127.5,190,c='',dy=.785); put('lantern',-6,127.4,0,c='',dy=.785); put('stool',-5.6,128.6,30,c='box')
put('crate_mil',-3.2,127,100,c='box'); put('crate_mil',-3.1,126.9,94,c='box',dy=.42); put('crate',-2.2,128,10,c='box'); put('ammo_box',-4.6,127.6,40,c='',dy=.785); put('barrel',6.5,128.5,0,c='box'); put('barrel',7.3,128.9,70,c='box'); put('jerrycan',5.8,128.9,20,c=''); put('tyre',16,128.5,0,c='',tilt=[70,0]); put('lantern',7.,128.6,0,c='',dy=.93); put('cans',-6.1,127.8,0,c='',dy=.785)
row('bags_high',(-16,118),(-8,116),3); row('bags_high',(6,115),(10,114),3); row('bags_low',(17,116),(23,119),3); row('fence',(-26,124),(-24,142),3); row('fence',(-24,143),(-8,150),3); row('fence',(24,126),(25,144),3); row('fence',(8,151),(24,146),3)
TG=[(-15.5,92),(-9,86),(1,90)]
for x,z in TG: put('hedgehog',x+1.6,z+.8,rng.uniform(0,90),.8,c='box')
# atılmış mövqe
put('ruin',-64,4,-18); put('tent',-50,18,150); put('uaz',-49,1,70,c='box',dmg=1,tilt=[0,7]); put('table',-62.5,5,-18,c='box'); put('radio',-62.4,5.,120,c='',dy=.785); put('crate_old',-60,8.2,30,c='box'); put('crate_mil',-66,6.3,70,c='box'); put('barrel',-57,9,0,c='box'); put('barrel',-56.2,11,0,c='box',tilt=[90,20],dy=.3); put('barrier',-54,-6,20,c='box'); put('barrier',-52,-6.8,10,c='box'); put('barrier',-45,8,95,c='box'); put('lantern',-62.9,4.9,0,c='',dy=.785); put('tyre',-47,4,0,c='',tilt=[80,0]); put('jerrycan',-50.5,3.4,60,c='',tilt=[85,0],dy=.1); put('mast',-71,14,0,c='')
row('bags_high',(-56,20),(-50,24.5),3); row('bags_low',(-68,-5),(-60,-8),3); row('fence_broken',(-74,16),(-66,24),3.2); row('fence_broken',(-42,14),(-40,-2),3.2); put('stool',-61.5,6,80,c='',tilt=[90,0])
# dərə
put('compressor',-14,-29,40,c='box'); put('barrel',-12.4,-30.5,0,c='box'); put('barrel',-11.7,-30,40,c='box'); put('crate_old',-15.5,-27.4,15,c='box'); put('barrier',-22,-24,60,c='box'); put('barrier',-31,-13,130,c='box'); put('uaz',-24,-32,200,c='box',dmg=1,tilt=[4,-9]); put('hedgehog',-4,-36,20,c='box'); put('hedgehog',0,-34,70,c='box'); put('hedgehog',4,-38,50,c='box'); row('bags_low',(-18,-20),(-12,-21.5),3)
# düşmən səngəri
put('tent',44,-68,-25); put('tower',24,-66,0); put('mast',50,-58,10,c='tri'); put('table',36,-64,0,c='box'); put('radio',36,-64,170,c='',dy=.785); put('lantern',35.4,-64.1,0,c='',dy=.785); put('crate_mil',39,-62,20,c='box'); put('crate_mil',39.3,-61.8,26,c='box',dy=.42); put('crate',31,-60,70,c='box'); put('crate_mil',28,-54,0,c='box'); put('barrel',42,-60,0,c='box'); put('barrel',42.8,-60.4,0,c='box'); put('barrier',20,-52,15,c='box'); put('barrier',38,-50,-10,c='box'); put('barrier',46,-53,40,c='box'); put('uaz',30,-72,110,c='box'); row('bags_high',(12,-52),(17,-53.5),3); row('bags_high',(30,-49),(35.5,-49.5),3); row('bags_low',(25,-57),(31,-57.5),3); put('hedgehog',12,-38,0,c='box'); put('hedgehog',18,-36.5,33,c='box'); put('hedgehog',26,-35.5,60,c='box'); put('lantern',43.5,-64.5,0,c='')
# son mövqe
put('bunker',0,-117,0); put('crate_mil',-4.6,-113,80,c='box'); put('crate_mil',5,-113,-80,c='box'); put('crate_old',5.2,-120,20,c='box'); put('barrel',-5,-119.5,0,c='box'); put('lantern',-2.6,-116.4,0,c='',dy=.94); put('radio',-2.65,-115.6,90,c='',dy=.94); put('pole',5.5,-112,0,c=''); put('barrier',-18,-112,75,c='box'); put('barrier',18,-112,105,c='box'); put('mast',-11,-108,0,c='')
row('bags_high',(-9,-124),(-4,-125.5),3); row('bags_high',(5,-125.5),(10,-124),3); row('bags_high',(-20,-116),(-18,-121),3); row('bags_high',(18,-121),(20.5,-116),3)
for x,z,r in((-20,-146,10),(-6,-152,40),(9,-149,-20),(24,-148,0),(-34,-138,60),(36,-136,120),(0,-166,0),(-22,-164,30),(22,-166,70)): put(['trunk','barrier','hedgehog'][rng.integers(3)],x,z,r,c='box')
# səngər divarları, döşəmə, kisələr
for (a,b) in trseg:
    a=np.array(a,float);b=np.array(b,float);d=(b-a);D=np.linalg.norm(d);d/=D;nn_=np.array([-d[1],d[0]]);r=math.degrees(math.atan2(-d[1],d[0])); n=int(D//2)
    for i in range(n):
        p=a+d*(D*(i+.5)/n); fy=min(hs(*(p+nn_*.3)),hs(*(p-nn_*.3)))
        if fy>map_coordinates(flat,[[p[1]+H2],[p[0]+H2]],order=1)[0]-DP+.25: continue
        put('duckboard',p[0],p[1],r+90,c='',y=fy)
        for s in(-1,1):
            q=p+nn_*s*1.08
            if any(abs((p[0]-x0)*dz-(p[1]-z0)*dx)<1.7 and (q[0]-p[0])*dx+(q[1]-p[1])*dz>0 for x0,z0,dx,dz in((34,-41,0,-1),(0,-133,0,1),(2,109,0,1))): continue
            put('trench_wall',q[0],q[1],r+(0 if s<0 else 180),c='box',y=fy-.05-(1.5-DP))
            front=(q-p)@np.array([0,-1. if a[1]!=-41 else 1.])
            if s*nn_[1]<0 and (i%3!=2) and a[1]<0 and a[1]<-100 or (s*nn_[1]<0 and a[1]>0 and i%3): put('bags_low',(p+nn_*s*2.05)[0],(p+nn_*s*2.05)[1],r,c='box')
            if -60<a[1]<-30 and s*nn_[1]>0 and i%3: put('bags_low',(p+nn_*s*2.05)[0],(p+nn_*s*2.05)[1],r,c='box')
# qaya, kol, ağac gövdəsi
def free(x,z,r): return all((x-a)**2+(z-b)**2>(r+c)**2 for a,b,c in occ)
cnt=0
for _ in range(9000):
    x,z=rng.uniform(-178,178,2); i,j=int(z+H2),int(x+H2); D=dmin[i,j]; s_=slope[i,j]
    if tr[i,j]<5 or dp[i,j]<4.5 or any(math.hypot(x-a,z-b)<r*.9 for a,b,_y,r in PADS): continue
    k=rng.random(); pr=.05+.25*min(1,s_/35)+(.25 if D<40 else 0)
    if k>pr*.28: continue
    s=float(rng.uniform(.5,1.5)*(1.5 if D>60 else 1)); 
    if not free(x,z,1.+s): continue
    if rng.random()<.30 and D<70 and s_<30: put('bush',x,z,rng.uniform(0,360),rng.uniform(.7,1.3),c='',dy=-.05)
    else: put(['rock_a','rock_b','rock_c','boulder_a'][rng.integers(4)],x,z,rng.uniform(0,360),s,c='convex' if s>.45 and D<75 else '',dy=-.25*s,tilt=[round(rng.uniform(-14,14),1),round(rng.uniform(-14,14),1)])
    cnt+=1
for _ in range(14):
    x,z=rng.uniform(-60,60),rng.uniform(-100,100)
    if free(x,z,3) and dp[int(z+H2),int(x+H2)]>5: put('trunk',x,z,rng.uniform(0,360),1.2,c='box')
# sığınacaq nöqtələri
CV=[]
for o in L:
    if o['m'] in('bags_high','bags_low','barrier','crate_mil','uaz','rock_a','rock_b','rock_c','boulder_a','compressor','hedgehog','trunk') and o['c'] and abs(o['p'][0])<90:
        R=dict(uaz=2.0,rock_a=1.7*o['s'],rock_b=1.35*o['s'],rock_c=1.5*o['s'],boulder_a=1.1*o['s']).get(o['m'],.95); 
        for k in range(4):
            a=math.radians(o['r']+90*k+ (0 if 'rock' in o['m'] else 0)); x,z=o['p'][0]+R*math.sin(a),o['p'][2]+R*math.cos(a)
            if slope[int(round(z))+H2,int(round(x))+H2]<32: CV.append([round(x,2),round(hs(x,z),2),round(z,2)])
# ot
gr=[]; 
for cj in range(K):
    for ci in range(K):
        q=[]
        for _ in range(1500):
            x,z=ci*C-H2+rng.uniform(0,C),cj*C-H2+rng.uniform(0,C); i,j=min(N,int(round(z+H2))),min(N,int(round(x+H2))); p=(1-dirt[i,j])*(1-rock[i,j])*(.55+.45*min(1,max(0,n3[i,j]+.5)))*(tr[i,j]>2.4)*(1 if dmin[i,j]<62 else .12)
            if rng.random()<p: q.append([x,hs(x,z)-.03,z,rng.uniform(0,6.28),rng.uniform(.7,1.45)])
        gr.append(q)
B=np.array([v for q in gr for v in q],np.float32); B.tofile(f'{G}/data/grass.bin')
json.dump(dict(size=N,chunk=C,props=L,cover=CV,targets=[[x,hs(x,z),z] for x,z in TG],grass=[len(q) for q in gr],trench=[[list(a),list(b)] for a,b in trseg]),open(f'{G}/data/layout.json','w'),separators=(',',':'))
print('əşya',len(L),'qaya/kol',cnt,'sığınacaq',len(CV),'ot',len(B),'h',h.min(),h.max())
# ---------- teksturalar
def sv(a,n,z=1024): Image.open(a).convert('RGB').resize((z,z),Image.LANCZOS).save(f'{G}/textures/{n}.webp',quality=90)
for s,d in(('withered_grass','t_grass'),('brown_mud_dry','t_dirt'),('rock_face_03','t_rock'),('dry_ground_rocks','t_grav'),('hessian_230','sandbag'),('rusty_corrugated_iron','rust')):
    for q in 'cno':
        if os.path.exists(f'{PT}/{s}-{q}.jpg') and not(d[:2]=='t_' and q=='o'): sv(f'{PT}/{s}-{q}.jpg',f'{d}-{q}',1024 if d[:2]=='t_' else 512)
for s,d in(('conc','conc'),('wood','wood'),('metl','metal')):
    for q in 'cno': sv(f'{SRC}/assets/textures/{s}-{q}.webp',f'{d}-{q}',1024 if d=='conc' else 512)
im=(np.clip((nr@np.array([.5,.6,.5])),0,1)*ao*255).astype(np.uint8); m=np.stack([im]*3,-1); m[...,0]=np.clip(m[...,0]+dirt*60,0,255)
from PIL import ImageDraw
I_=Image.fromarray(m).resize((1155,1155)); dr=ImageDraw.Draw(I_)
for o in L: dr.ellipse([(o['p'][0]+H2)*3-3,(o['p'][2]+H2)*3-3,(o['p'][0]+H2)*3+3,(o['p'][2]+H2)*3+3],outline=(0,255,0) if o['c'] else (255,160,0))
I_.save(os.path.join(tempfile.gettempdir(),'son_movqe_map.png'))
