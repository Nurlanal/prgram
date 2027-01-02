"""Mühit modelləri: Poly Haven (CC0) sadələşdirilir, qalanı prosedur qurulur.  python3 props.py <ph_qovluğu> <direnis> <game>"""
import sys,os,json,base64,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import Glb
PH,SRC,G=sys.argv[1:4]; rng=np.random.default_rng(7)
TILE=dict(conc=2.4,wood=1.5,rust=1.8,sandbag=.45,tent=1.1,metal=1.,steel=1.)
def rot(rx=0,ry=0,rz=0):
    cx,sx,cy,sy,cz,sz=math.cos(rx),math.sin(rx),math.cos(ry),math.sin(ry),math.cos(rz),math.sin(rz)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
class MB:
    def __init__(s): s.d={}
    def add(s,m,p,n,uv,i,c=None):
        q=s.d.setdefault(m,[[],[],[],[],[],0]); p=np.asarray(p,float); q[0].append(p); q[1].append(np.asarray(n,float)); q[2].append(np.asarray(uv,float)); q[3].append(np.asarray(i,int)+q[5]); q[4].append(np.ones((len(p),4)) if c is None else c); q[5]+=len(p)
    def box(s,m,c,z,r=None,jit=0,faces='xXyYzZ'):
        """c mərkəz, z ölçü; UV metrə görə"""
        R=np.eye(3) if r is None else r; c=np.asarray(c,float); h=np.asarray(z,float)/2; t=TILE.get(m,1.); off=rng.random(2)*3
        for k,f in enumerate('xXyYzZ'):
            if f not in faces: continue
            a=k//2; sg=1 if k%2 else -1; u,v=[(2,1),(0,2),(0,1)][a]; q=np.array([[-1,-1],[1,-1],[1,1],[-1,1]],float); P=np.zeros((4,3)); P[:,a]=sg*h[a]; P[:,u]=q[:,0]*h[u]; P[:,v]=q[:,1]*h[v]
            if jit: P+=rng.normal(0,jit,P.shape)
            uv=np.stack([q[:,0]*h[u],-q[:,1]*h[v]],1)/t+off
            if m=='wood' and h[v]>h[u]: uv=uv[:,::-1]       # lif taxtanın uzununa getsin
            n=np.zeros(3); n[a]=sg; w=np.cross(P[1]-P[0],P[2]-P[0]); ix=[0,1,2,0,2,3] if w@n>0 else [0,2,1,0,3,2]
            s.add(m,P@R.T+c,np.repeat((R@n)[None],4,0),uv,np.array(ix).reshape(-1,3))
    def beam(s,m,a,b,w,d=None):
        a=np.asarray(a,float);b=np.asarray(b,float);L=np.linalg.norm(b-a);y=(b-a)/L;x=np.cross(y,[0,0,1]); x=np.array([1.,0,0]) if np.linalg.norm(x)<1e-3 else x/np.linalg.norm(x); R=np.stack([x,y,np.cross(x,y)],1); s.box(m,(a+b)/2,(w,L,d or w),R)
    def grid(s,m,f,nu,nv,uvs,double=True):
        """f(u,v)->nöqtə; hamar normallı səth"""
        U,V=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); P=np.array([f(u,v) for u,v in zip(U.ravel(),V.ravel())]); I=[]
        for j in range(nv):
            for i in range(nu): a=j*(nu+1)+i; I+=[[a,a+1,a+nu+2],[a,a+nu+2,a+nu+1]]
        I=np.array(I); n=smooth(P,I); s.add(m,P,n,np.stack([U.ravel()*uvs[0],V.ravel()*uvs[1]],1),I)
        if double: s.add(m,P,-n,np.stack([U.ravel()*uvs[0],V.ravel()*uvs[1]],1),I[:,::-1])
    def save(s,name):
        g=Glb(); pr=[]; T=0
        for m,(p,n,u,i,c,_) in s.d.items(): i=np.vstack(i); T+=len(i); c=np.vstack(c); pr.append(g.prim(m,np.vstack(p),np.vstack(n),np.vstack(u),i,col=None if (c==1).all() else c))
        g.node(name,mesh=g.mesh(name,pr)); g.save(f'{G}/models/{name}.glb'); P=np.vstack([q for v in s.d.values() for q in v[0]]); print(name,T,'üçb.',np.ptp(P,axis=0).round(2))
def smooth(P,I):
    n=np.zeros_like(P); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    for k in range(3): np.add.at(n,I[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
# ---------- prosedur
def bag(mb,c,ry,L=.62,W=.34,H=.17):
    nu,nv=10,6; P=[];uv=[]
    for j in range(nv+1):
        for i in range(nu+1):
            a=2*math.pi*i/nu; b=math.pi*(j/nv-.5); e=lambda x,p:math.copysign(abs(x)**p,x)
            P.append([e(math.sin(b),.55)*L/2*(1+.02*math.sin(a*3)),e(math.cos(b),.5)*e(math.sin(a),.75)*H/2,e(math.cos(b),.5)*e(math.cos(a),.6)*W/2]); uv.append([j/nv*L/.45,i/nu*1.0/.45])
    P=np.array(P); I=[]
    for j in range(nv):
        for i in range(nu): a=j*(nu+1)+i; I+=[[a,a+nu+2,a+1],[a,a+nu+1,a+nu+2]]
    I=np.array(I); q=P*(1+rng.normal(0,.03,3)); q[:,1]-=.025*np.cos(P[:,0]/L*math.pi)*(P[:,1]>0); n=smooth(q,I)
    if (n*q).sum()<0: I=I[:,::-1]; n=-n
    R=rot(rng.normal(0,.04),ry+rng.normal(0,.06),rng.normal(0,.04)); v=rng.uniform(.72,1.0); col=np.ones((len(q),4)); col[:,:3]=v*(.62+.38*np.clip(n@R.T[:,1]*.5+.6,0,1))[:,None] if False else v
    mb.add('sandbag',q@R.T+c,n@R.T,np.array(uv)+rng.random(2),I,col)
def bags(name,L,rows):
    m=MB()
    for r in range(rows):
        k=int(L/.58); o=.29*(r%2)
        for i in range(k+(0 if r%2 else 1)): 
            x=-L/2+i*.58+o
            if r>1 and rng.random()<.06*r: continue
            bag(m,np.array([x,.08+r*.15,rng.normal(0,.015)]),0)
            if r<2: bag(m,np.array([x+.2,.08+r*.15,.33]),0)
    m.save(name)
bags('bags_high',3.,6); bags('bags_low',3.,3)
def bunker():
    m=MB(); W,D,H,t=7.,5.,2.4,.45
    m.box('conc',(0,-.12,0),(W,.3,D)); 
    m.box('conc',(0,H+.2,0),(W+.7,.42,D+.7)); m.box('conc',(0,H+.46,0),(W-.6,.12,D-.6))
    for s in(-1,1): m.box('conc',(s*(W/2-t/2),H/2,0),(t,H,D))
    z=-D/2+t/2; m.box('conc',(0,.55,z),(W-2*t,1.1,t)); m.box('conc',(0,2.05,z),(W-2*t,.7,t))
    for x in(-2.65,0,2.65): m.box('conc',(x,1.4,z),(.5,.62,t))
    z=D/2-t/2; m.box('conc',(-1.75,H/2,z),(2.6,H,t)); m.box('conc',(2.15,H/2,z),(1.8,H,t)); m.box('conc',(.4,2.25,z),(1.72,.3,t))
    m.box('wood',(-2.6,.72,.9),(.7,.05,2.)); 
    for x,zz in((-2.9,0.),(-2.3,0.),(-2.9,1.8),(-2.3,1.8)): m.box('wood',(x,.35,zz),(.07,.7,.07))
    for x in(-2.1,2.1): m.box('steel',(x,2.72+.5,1.),(.1,1.,.1))
    m.save('bunker')
bunker()
def ruin():
    m=MB(); W,D,t=8.,6.,.3
    def wall(a,b,prof):
        a=np.array(a,float);b=np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;ry=math.atan2(-d[1],d[0]);x=0;k=0
        while x<L-1e-3:
            w=min(.4,L-x); lo,hi=prof(x+w/2)
            for y0,y1 in ((0,lo),(hi[0],hi[1])) if lo is not None else ((0,hi[1]),):
                y1=y1-(rng.random()*.22 if y1<2.75 and y1==hi[1] else 0)
                if y1-y0>.05: c=a+d*(x+w/2); m.box('conc',(c[0],(y0+y1)/2,c[1]),(w+.002,y1-y0,t),rot(0,ry,0),faces='xXYyzZ')
            x+=w
    dm=lambda x,c,w,h: h-max(0,w-abs(x-c))*.9
    win=lambda x,c: (abs(x-c)<.6)
    wall((-W/2,D/2),(W/2,D/2),lambda x:(0,(2.15,2.8)) if abs(x-4)<.6 else ((.95,(2.1,2.8)) if win(x,1.6) or win(x,6.4) else (None,(0,2.8))))
    wall((W/2,D/2),(W/2,-D/2),lambda x:(None,(0,max(.5,2.8-max(0,x-1.5)*.55))))
    wall((W/2,-D/2),(-W/2,-D/2),lambda x:(.95,(2.1,2.8)) if win(x,5.6) else (None,(0,min(2.8,.6+x*.42))))
    wall((-W/2,-D/2),(-W/2,D/2),lambda x:(None,(0,2.8)))
    m.box('conc',(0,-.1,0),(W+.3,.24,D+.3)); wall((-1.2,-D/2),(-1.2,0),lambda x:(None,(0,2.6-x*.3)))
    for i in range(5): m.beam('wood',(-3.8+i*1.05,2.86,-D/2),(-3.8+i*1.05,2.95,D/2+.3),.1,.14)
    m.grid('rust',lambda u,v:(-4.2+4.6*u,2.98+.03*math.sin(u*4.6*2*math.pi/.16),-3.2+6.7*v+0*u),120,1,(2.4,3.6)); m.box('rust',(2.4,.9,-1.9),(2.4,.03,1.7),rot(.9,.3,0))
    for i in range(26): s=rng.uniform(.12,.45); m.box('conc',(rng.uniform(.5,4.6),s*.3,rng.uniform(-3.6,-.6)),(s,s*.6,s*.8),rot(*rng.uniform(-.5,.5,3)))
    m.save('ruin')
ruin()
def tent():
    m=MB(); W,L,h,H=4.4,6.,1.35,2.5
    sg=lambda u:-.10*math.sin(math.pi*((u*3)%1))
    for s in(-1,1):
        m.grid('tent',lambda u,v:(s*(W/2)*(1-v),h+(H-h)*v+sg(u)*math.sin(math.pi*v),-L/2+L*u),18,6,(L/1.1,2.4))
        m.grid('tent',lambda u,v:(s*(W/2+.18*(1-v)+.03*math.sin(u*19)),h*v,-L/2+L*u),18,3,(L/1.1,1.2))
        for z in(-L/2,0,L/2): m.beam('wood',(s*(W/2+1.3),0,z*1.05),(s*(W/2+1.28),.25,z*1.05),.04); m.beam('tent',(s*(W/2+1.3),.15,z*1.05),(s*W/2,h,z),.012)
    top=lambda x:h+(H-h)*(1-abs(x)/(W/2))
    m.grid('tent',lambda u,v:((u-.5)*W,v*top((u-.5)*W),-L/2+.03*math.sin(u*25)),16,4,(4,2.2))
    for s in(-1,1): m.grid('tent',lambda u,v:(s*(W/2-(W/2-.75)*u),v*top(W/2-(W/2-.75)*u),L/2+.05*math.sin(u*16+v)),8,4,(1.5,2.2)); m.grid('tent',lambda u,v:(s*(.75-.05*u),v*top(.75),L/2+.6*u+.06*math.sin(u*12)),5,4,(.6,2.2))
    for z in(-L/2+.1,0,L/2-.1): m.box('wood',(0,H/2,z),(.07,H-.02,.07))
    m.save('tent')
tent()
def tower():
    m=MB(); H=5.; a,b=1.5,1.1
    for x in(-1,1):
        for z in(-1,1): m.beam('wood',(x*a,0,z*a),(x*b,H,z*b),.17); m.box('wood',(x*1.15,H+1.1,z*1.15),(.11,2.1,.11))
    for s in(-1,1):
        for y in(0.4,2.6):
            f=lambda y:a+(b-a)*y/H
            m.beam('wood',(-f(y),y,s*f(y)),(f(y+2),y+2,s*f(y+2)),.09,.05); m.beam('wood',(s*f(y),y,f(y)),(s*f(y+2),y+2,-f(y+2)),.05,.09); m.beam('wood',(-f(y+2),y+2,s*f(y+2)),(f(y+2),y+2,s*f(y+2)),.1,.06); m.beam('wood',(s*f(y+2),y+2,-f(y+2)),(s*f(y+2),y+2,f(y+2)),.06,.1)
    for i in range(12): m.box('wood',(-1.27+i*.23,H+.05,0),(.215,.05,2.7),jit=.004)
    for s in(-1,1):
        for i in range(11): 
            m.box('wood',(-1.15+i*.23,H+.55,s*1.25),(.2,.95+rng.normal(0,.03),.03))
            if s<0 or abs(i-5)>1: m.box('wood',(s*1.25,H+.55,-1.15+i*.23),(.03,.95+rng.normal(0,.03),.2))
    for s in(-1,1): m.grid('rust',lambda u,v:(-1.6+3.2*u,H+2.2+.55*(1-v)+.02*math.sin(u*3.2*2*math.pi/.16),s*1.7*v),80,1,(1.8,1.))
    for x in(-.25,.25): m.beam('wood',(x,0,2.3),(x,H+.1,1.3),.07)
    for i in range(13): y=.35+i*.37; m.box('wood',(0,y,2.3-y/H),(.5,.05,.06))
    m.save('tower')
tower()
def small():
    m=MB(); 
    for i in range(7): m.box('wood',(rng.normal(0,.01),.1+i*.235,rng.normal(0,.012)),(2.02,.215,.035),rot(0,0,rng.normal(0,.008)),jit=.004)
    for x in(-.85,.1,.9): m.box('wood',(x,.8,-.07),(.1,1.85,.1))
    m.save('trench_wall')
    m=MB(); [m.box('wood',(0,.06,-.95+i*.19),(1.1,.03,.15),rot(0,rng.normal(0,.03),0),jit=.004) for i in range(11)]; [m.box('wood',(x,.02,0),(.08,.06,2.)) for x in(-.4,.4)]; m.save('duckboard')
    m=MB(); [m.box('wood',(x,.55,0),(.1,1.3,.1),rot(0,0,rng.normal(0,.05)),jit=.01) for x in(-1.45,0,1.45)]; [m.box('wood',(0,y,.07),(3.05,.12,.035),rot(0,0,rng.normal(0,.025)),jit=.008) for y in(.45,.85)]; m.save('fence')
    m=MB(); [m.box('wood',(x,.55,0),(.1,1.3,.1),rot(0,0,rng.normal(0,.12)),jit=.01) for x in(-1.45,0,1.4)]; m.box('wood',(-.5,.8,.07),(2.,.12,.035),rot(0,0,-.12)); m.box('wood',(.9,.2,.1),(1.9,.12,.035),rot(0,.2,.3)); m.save('fence_broken')
    m=MB(); H=13.
    c=[np.array([.32*math.cos(a),0,.32*math.sin(a)]) for a in(0,2.094,4.189)]
    for k in range(3):
        m.beam('steel',c[k],c[k]*.45+[0,H,0],.045)
        for i in range(13): f=lambda y,q:c[q]*(1-.55*y/H)+np.array([0,y,0]); m.beam('steel',f(i,k),f(i+1,(k+1)%3),.02); m.beam('steel',f(i,k),f(i,(k+1)%3),.02)
    for y in(10.,11.5,12.8): m.beam('steel',(-.9,y,0),(.9,y,0),.03)
    for a in(0,2.094,4.189): m.beam('steel',(5*math.cos(a+1),0,5*math.sin(a+1)),(.1*math.cos(a+1),10,.1*math.sin(a+1)),.012)
    m.save('mast')
    m=MB(); [m.beam('metal',-v*.8+np.array([0,.55,0]),v*.8+np.array([0,.55,0]),.13,.13) for v in(np.array([.62,.55,.55]),np.array([-.62,.55,.55]),np.array([0,.55,-.84]))]; m.save('hedgehog')
    m=MB(); m.box('wood',(0,.76,0),(1.5,.05,.75)); [m.box('wood',(x,.37,z),(.07,.74,.07)) for x in(-.68,.68) for z in(-.3,.3)]; m.box('wood',(0,.6,0),(1.35,.06,.05)); m.save('table')
    m=MB(); m.beam('steel',(0,0,0),(0,7.,0),.08); m.save('pole')
    m=MB(); [m.beam('steel',(.45*math.cos(a),0,.45*math.sin(a)),(0,.75,0),.04) for a in(0,2.1,4.2)]; n=18
    R=.24
    def cyl(u,v): a=u*2*math.pi; r=[.1,R*.9,R,R*1.03][min(3,int(v*3.01))]; z=[.24,.16,-.1,-.16][min(3,int(v*3.01))]; return (r*math.cos(a),.98+r*math.sin(a),z)
    m.grid('steel',cyl,n,3,(1,1)); m.save('searchlight')
    m=MB(); k=24; a=np.linspace(0,2*math.pi,k,endpoint=False); P=np.vstack([[0,0,-.18],np.stack([.17*np.cos(a),.17*np.sin(a),0*a-.18],1)]); I=np.array([[0,1+(i+1)%k,1+i] for i in range(k)]); m.add('lens',P,np.tile([0,0,-1.],(k+1,1)),P[:,:2]*2+.5,I); m.save('searchlight_lens')
    m=MB(); k=28; a=np.linspace(0,2*math.pi,k,endpoint=False)
    for z,sg in((.012,1),(-.012,-1)): P=np.vstack([[0,0,z],np.stack([.2*np.cos(a),.2*np.sin(a),0*a+z],1)]); I=np.array([[0,1+i,1+(i+1)%k][::sg] for i in range(k)]); m.add('target',P,np.tile([0,0,float(sg)],(k+1,1)),P[:,:2]*2.5+.5,I)
    m.save('target')
    m=MB(); m.grid('flag',lambda u,v:(u*2.,-v*1.,0),16,8,(1,1),double=False); m.save('flag')
small()
def grass(name,n,h,w,sp,seed):
    r=np.random.default_rng(seed); m=MB()
    for i in range(n):
        a=r.uniform(0,6.28); q=sp*math.sqrt(r.random()); b=np.array([q*math.cos(a),0,q*math.sin(a)]); d=r.uniform(0,6.28); H=h*r.uniform(.55,1.1); ln=H*r.uniform(.15,.6); x=np.array([math.cos(d),0,math.sin(d)])*w; f=np.array([-math.sin(d),0,math.cos(d)])*ln
        P=np.array([b-x,b+x,b-x*.75+f*.3+[0,H*.55,0],b+x*.75+f*.3+[0,H*.55,0],b+f+[0,H,0]]); v=r.uniform(.75,1.15); c=np.ones((5,4)); c[:,:3]=np.array([.35,.35,.8,.8,1.0])[:,None]*v; c[:,3]=[0,0,.4,.4,1]
        m.add('grass',P,np.tile([0,1.,0],(5,1)),[[0,0],[1,0],[0,.5],[1,.5],[.5,1]],[[0,1,3],[0,3,2],[2,3,4]],np.clip(c,0,1))
    m.save(name)
grass('grass_a',16,.42,.008,.28,1); grass('grass_b',11,.68,.007,.2,2)
# ---------- Dirənişin UAZ modeli
def uaz():
    j=json.load(open(f'{SRC}/assets/models/uaz.json')); m=MB(); B=lambda s,t,k:np.frombuffer(base64.b64decode(s),t).reshape(-1,k)
    for k,mt in(('body1','uaz'),('glass1','glass')):
        d=j[k]; n=B(d['n'],'i1',4)[:,:3]/127.; m.add(mt,B(d['p'],'<i2',3)/8000.,n,B(d['u'],'<u2',2)/65535.,B(d['i'],'<u2',3))
    m.save('uaz')
uaz()
from PIL import Image
for q in 'cno': Image.open(f'{SRC}/assets/models/uaz-{q}.webp').convert('RGB').resize((1024,1024)).save(f'{G}/textures/uaz-{q}.webp',quality=90)
# ---------- Poly Haven
import bpy,bmesh
def ph(src,out,tris,pick=None,size=512,scale=1.,center=True,extra=None,recipe=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{PH}/{src}/{src}.gltf')
    O=[o for o in bpy.data.objects if o.type=='MESH' and (pick is None or any(o.name==p or o.name.startswith(p) for p in pick))]; T=sum(len(p.vertices)-2 for o in O for p in o.data.polygons); mb=MB(); mats={}
    for o in O:
        k=min(1,tris/T*1.0)
        if k<1: d=o.modifiers.new('d','DECIMATE'); d.ratio=k
        t=o.modifiers.new('t','TRIANGULATE'); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); W=np.array(o.matrix_world); N=np.linalg.inv(W[:3,:3]).T
        nl=len(me.loops); v=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)@W[:3,:3].T+W[:3,3]; li=np.zeros(nl,int); me.loops.foreach_get('vertex_index',li); nn=np.array([c.vector[:] for c in me.corner_normals])@N.T; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9); uv=np.zeros(nl*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)*[1,-1]+[0,1]
        ys=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); P=ys(v)[li]; Nn=ys(nn); mi=np.zeros(len(me.polygons),int); me.polygons.foreach_get('material_index',mi)
        for s in np.unique(mi):
            mat=o.material_slots[s].material; nm=out+('' if len(mats)==0 or mat in mats and mats[mat]==out else '_2') if mat not in mats else mats[mat]; mats[mat]=nm
            f=np.nonzero(mi==s)[0]; L=(f[:,None]*3+np.arange(3)).ravel(); K=np.round(np.hstack([P[L]*1e4,Nn[L]*100,uv[L]*4096])).astype(int); _,a,b=np.unique(K,axis=0,return_index=True,return_inverse=True); mb.add(nm,P[L][a],Nn[L][a],uv[L][a],b.reshape(-1,3))
    A=np.vstack([q for v in mb.d.values() for q in v[0]]); c=(A.min(0)+A.max(0))/2; c[1]=A[:,1].min()
    for v in mb.d.values(): v[0]=[(q-(c if center else 0))*scale for q in v[0]]
    if recipe: recipe(mb)
    mb.save(out)
    for mat,nm in mats.items():
        for n in mat.node_tree.nodes:
            if n.type=='TEX_IMAGE' and n.image:
                f=bpy.path.abspath(n.image.filepath); q='c' if '_diff' in f else 'n' if '_nor' in f else 'o' if '_arm' in f or '_rough' in f else None
                if q and os.path.exists(f):
                    im=Image.open(f); al=im.mode=='RGBA' and q=='c'; im.convert('RGBA' if al else 'RGB').resize((size,size),Image.LANCZOS).save(f'{G}/textures/{nm}-{q}.webp',quality=88)
for i,n in enumerate('146'): ph('rock_moss_set_01',f'rock_{"abc"[i]}',700,[f'rock_moss_set_01_rock0{n}'],1024 if i==0 else 8)
ph('namaqualand_boulder_02','boulder_a',650,size=1024)
ph('dead_tree_trunk','trunk',500); ph('concrete_road_barrier','barrier',600); ph('wooden_military_crate','crate_mil',1300); ph('old_military_crate','crate_old',1100,[f'old_military_crate{x}_a' for x in('','_cloth','_latch','_lid','_loop')]+['old_military_crate_a'])
ph('ammo_box','ammo_box',700); ph('metal_jerrycan_green','jerrycan',800); ph('barrel_03','barrel',900); ph('old_tyre','tyre',600); ph('vintage_radio_transceiver','radio',2600); ph('wooden_crate_01','crate',1100); ph('old_military_compressor','compressor',2600,size=1024); ph('russian_food_cans_01','cans',500,size=256); ph('wooden_lantern_01','lantern',1000); ph('folding_wooden_stool','stool',700)
def bush(mb):
    for v in mb.d.values():
        p,n,u,i=np.vstack(v[0]),np.vstack(v[1]),np.vstack(v[2]),np.vstack(v[3]); L=np.ptp(p[:,2]); R0=rot(math.pi/2,0,0); mb.d={}; p=p-[0,0,p[:,2].max()]; 
        for k in range(9): R=rot(0,k*.7+rng.random(),0)@rot(rng.uniform(.25,1.0),0,0)@R0; s=rng.uniform(.7,1.15); mb.add('bush',p@R.T*s,n@R.T,u,i)
        break
ph('dry_branches_medium_01','bush',95,['dry_branches_medium_01_a'],recipe=bush)
