import numpy as np, json, heapq, os, sys, io, base64
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance
from mhp import load, A
MH='/home/user/makehumancommunity/makehuman/makehuman/data/'
TEX=A+'textures/'
OUT='../out/'; os.makedirs(OUT,exist_ok=True)
meta,B,_=load('base.pack')
P0=B['positions'].reshape(-1,3).astype(np.float64)
NV=len(P0); BF=B['faceVerts'].reshape(-1,4).astype(int); BFU=B['faceUVs'].reshape(-1,4).astype(int); BUV=B['uvs'].reshape(-1,2)
bones=[b['name'] for b in meta['bones']]; bpar={b['name']:b['parent'] for b in meta['bones']}
bhead={b['name']:b['head'] for b in meta['bones']}; btail={b['name']:b['tail'] for b in meta['bones']}
W=np.zeros((NV,len(bones)),np.float32)
off=B['wOff']
vi=np.repeat(np.arange(NV),np.diff(off)); np.add.at(W,(vi,B['wBone']),B['wVal'])
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
KEEP=['root','spine03','spine01','neck01','head','jaw','clavicle.L','upperarm01.L','lowerarm01.L','wrist.L','clavicle.R','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','toe1-1.L','upperleg01.R','lowerleg01.R','foot.R','toe1-1.R']
def kept(n):
    if n.startswith('toe') : return 'toe1-1'+n[-2:]
    while n not in KEEP:
        n=bpar[n]
        if n is None: return 'root'
    return n
KM=np.array([KEEP.index(kept(b)) for b in bones])
KP=[]
for k in KEEP:
    p=bpar[k]
    KP.append(-1 if k=='root' else KEEP.index(kept(p)))
def tgt(name):
    d=np.zeros((NV,3))
    for l in open(MH+'targets/'+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        s=l.split(); d[int(s[0])]+=[float(x) for x in s[1:4]]
    return d
def body(spec):
    V=P0.copy()
    for n,w in spec.items(): V+=tgt(n)*w
    return V
def joint(V,j): return V[meta['joints'][j]].mean(0)
def rotm(ax,a):
    ax=ax/np.linalg.norm(ax); x,y,z=ax; c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def pose_fingers(V,poses):
    """poses: {side: {finger:(a1,a2,a3)}} degrees; bakes the curl in the rest mesh"""
    M={b:np.eye(4) for b in bones}
    loc={}
    for s,p in poses.items():
        w=joint(V,bhead['wrist.'+s]); i1=joint(V,bhead['finger2-1.'+s]); p1=joint(V,bhead['finger5-1.'+s])
        n=np.cross(i1-w,p1-w); n/=np.linalg.norm(n)
        if s=='R': n=-n     # palm normal
        for f,ang in p.items():
            for k in range(3):
                b=f'finger{f}-{k+1}.{s}'; h=joint(V,bhead[b]); t=joint(V,btail[b]); d=t-h
                if f==1:
                    ax=np.cross(d,p1-i1) if len(ang)<4 else np.cross(d,n)
                    ax=np.cross(d,(p1-i1)/np.linalg.norm(p1-i1)*.7+n*.7)
                else: ax=np.cross(d,n)
                R=np.eye(4); R[:3,:3]=rotm(ax,np.radians(ang[k])); T=np.eye(4);T[:3,3]=h;Ti=np.eye(4);Ti[:3,3]=-h
                loc[b]=T@R@Ti
    order=[];seen=set()
    def visit(b):
        if b in seen: return
        if bpar[b]: visit(bpar[b])
        seen.add(b);order.append(b)
    for b in bones: visit(b)
    for b in order:
        pm=M[bpar[b]] if bpar[b] else np.eye(4)
        M[b]=pm@loc.get(b,np.eye(4))
    MM=np.stack([M[b] for b in bones])
    Vh=np.c_[V,np.ones(NV)]
    return np.einsum('vb,bij,vj->vi',W,MM[:,:3],Vh)
def fit(f,V):
    m,a,_=load('proxies/'+f+'.pack')
    r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).astype(np.float64)
    sc=np.array([abs(V[int(s[0]),i]-V[int(s[1]),i])/s[2] for i,s in enumerate(m['scale'])])
    X=np.einsum('vi,vij->vj',w,V[r])+o*sc
    wt=np.clip(np.einsum('vi,vij->vj',w,W[r]),0,None); wt/=np.maximum(wt.sum(1,keepdims=True),1e-6)
    return dict(V=X,W=wt,F=a['faceVerts'].reshape(-1,4).astype(int),FU=a['faceUVs'].reshape(-1,4).astype(int),UV=a['uvs'].reshape(-1,2),delv=a['deleteVerts'].astype(int),meta=m)
def compf(F,n):
    p=np.arange(n)
    def fd(x):
        while p[x]!=x: p[x]=p[p[x]]; x=p[x]
        return x
    for f in F:
        a=fd(f[0])
        for b in f[1:]: p[fd(b)]=a
    return np.array([fd(i) for i in range(n)])
def tris(F): 
    t=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def normals(V,T):
    n=np.zeros_like(V); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for i in range(3): np.add.at(n,T[:,i],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def simplify(V,T,target,locked,imp):
    """half-edge collapse with quadrics; keeps only original vertices so UVs/weights stay exact"""
    T=[list(t) for t in T]; alive=[True]*len(T); nt=len(T)
    vt=[set() for _ in range(len(V))]
    for i,t in enumerate(T):
        for v in t: vt[v].add(i)
    Q=np.zeros((len(V),4,4))
    TT=np.array(T); fn=np.cross(V[TT[:,1]]-V[TT[:,0]],V[TT[:,2]]-V[TT[:,0]]); ar=np.linalg.norm(fn,axis=1); fn/=np.maximum(ar,1e-12)[:,None]
    pl=np.c_[fn,-(fn*V[TT[:,0]]).sum(1)]; q=np.einsum('ij,ik->ijk',pl,pl)
    for i in range(3): np.add.at(Q,TT[:,i],q)
    ver=[0]*len(V); H=[]
    def push(a,b):  # a -> b
        if locked[a]: return
        h=np.append(V[b],1); L=((V[a]-V[b])**2).sum()
        c=float(h@(Q[a]+Q[b])@h)*imp[a]+L*3e-3*imp[a]
        heapq.heappush(H,(c,a,b,ver[a],ver[b]))
    ed=set()
    for t in T:
        for i in range(3):
            a,b=t[i],t[(i+1)%3]; ed.add((min(a,b),max(a,b)))
    for a,b in ed: push(a,b);push(b,a)
    while nt>target and H:
        c,a,b,x,y=heapq.heappop(H)
        if ver[a]!=x or ver[b]!=y or not vt[a]: continue
        na={v for i in vt[a] for v in T[i]}-{a}; nb={v for i in vt[b] for v in T[i]}-{b}
        if len(na&nb)>2: continue
        ok=True
        for i in vt[a]:
            t=T[i]
            if b in t: continue
            p=[V[v] for v in t]; n0=np.cross(p[1]-p[0],p[2]-p[0]); p=[V[b] if v==a else V[v] for v in t]; n1=np.cross(p[1]-p[0],p[2]-p[0])
            if n0@n1 < .3*np.linalg.norm(n0)*np.linalg.norm(n1) or np.linalg.norm(n1)<1e-9: ok=False;break
        if not ok: continue
        for i in list(vt[a]):
            t=T[i]
            if b in t:
                alive[i]=False; nt-=1
                for v in t: vt[v].discard(i)
            else:
                t[t.index(a)]=b; vt[b].add(i)
        vt[a]=set(); Q[b]+=Q[a]; ver[a]+=1; ver[b]+=1
        for v in {v for i in vt[b] for v in T[i]}-{b}: push(b,v);push(v,b)
    return np.array([t for i,t in enumerate(T) if alive[i]])
class Mesh:
    def __init__(s): s.parts=[]
    def add(s,V,Wt,F,FU,UV,img,nimg=None,scale=1.,imp=1.,tag='',cap=0):
        if cap:
            kk=F.astype(np.int64)*1000003+FU; u,inv=np.unique(kk.ravel(),return_inverse=True); T2=tris(inv.reshape(F.shape)); vi=(u//1000003).astype(int)
            if len(T2)>cap:
                cn=np.bincount(vi,minlength=len(V)); lk=cn[vi]>1; ec={}
                for t in T2:
                    for i in range(3):
                        e=(min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3])); ec[e]=ec.get(e,0)+1
                for (a,b),c in ec.items():
                    if c==1: lk[a]=lk[b]=True
                T2=simplify(V[vi],T2,cap,lk,np.ones(len(vi)))
            Q=T2[:,[0,1,2,2]]; F=vi[Q]; FU=(u%1000003).astype(int)[Q]
        """split per (vertex,uv) pair"""
        key={}; F2=np.zeros_like(F)
        kk=F.astype(np.int64)*1000003+FU; u,inv=np.unique(kk.ravel(),return_inverse=True)
        F2=inv.reshape(F.shape); vi=(u//1000003).astype(int); ui=(u%1000003).astype(int)
        s.parts.append(dict(V=V[vi],W=Wt[vi],F=F2,UV=UV[ui].astype(np.float64).copy(),src=vi,img=img,nimg=nimg,scale=scale,imp=imp,tag=tag))
def pack(parts,size):
    """repack used UV islands"""
    isl=[]
    for pi,p in enumerate(parts):
        c=compf(p['F'],len(p['V'])); used=np.unique(p['F'])
        w,h=p['img'].size
        for r in np.unique(c[used]):
            ix=used[c[used]==r]; uv=p['UV'][ix]; lo=np.clip(uv.min(0),0,1); hi=np.clip(uv.max(0),0,1)
            isl.append([pi,ix,lo,hi,(hi[0]-lo[0])*p['scale']*1024,(hi[1]-lo[1])*p['scale']*1024])
    # merge islands almost fully contained in another (reduces count)
    isl.sort(key=lambda i:-(i[4]*i[5])); keep=[]
    for i in isl:
        for k in keep:
            if k[0]==i[0] and (i[2]>=k[2]-.004).all() and (i[3]<=k[3]+.004).all(): k[1]=np.r_[k[1],i[1]]; break
        else: keep.append(i)
    isl=keep; pad=3
    s=2.5
    while True:
        isl.sort(key=lambda i:-i[5]); x=y=rh=0; pos=[]; ok=True
        # skyline packing
        sky=np.zeros(size,int); 
        for i in isl:
            w=int(np.ceil(i[4]*s))+2*pad; h=int(np.ceil(i[5]*s))+2*pad
            if w>size: ok=False;break
            best=None
            for X in range(0,size-w+1,8):
                Y=sky[X:X+w].max()
                if best is None or Y<best[1]: best=(X,Y)
            X,Y=best
            if Y+h>size: ok=False;break
            sky[X:X+w]=Y+h; pos.append((X,Y,w,h))
        if ok: break
        s*=.97
    at=Image.new('RGBA',(size,size),(60,50,48,255)); nt=Image.new('RGB',(size,size),(128,128,255))
    for i,(X,Y,w,h) in zip(isl,pos):
        p=parts[i[0]]; W_,H_=p['img'].size; lo,hi=i[2],i[3]
        iw,ih=w-2*pad,h-2*pad; ex=(hi[0]-lo[0])/iw*pad; ey=(hi[1]-lo[1])/ih*pad
        box=((lo[0]-ex)*W_,(1-hi[1]-ey)*H_,(hi[0]+ex)*W_,(1-lo[1]+ey)*H_)
        box=(max(0,box[0]),max(0,box[1]),min(W_,box[2]),min(H_,box[3]))
        if box[2]-box[0]<1 or box[3]-box[1]<1: box=(max(0,box[0]-1),max(0,box[1]-1),min(W_,box[0]+1),min(H_,box[1]+1))
        at.paste(p['img'].convert('RGBA').resize((w,h),Image.LANCZOS,box),(X,Y))
        if p['nimg'] is not None:
            a,b=p['nimg'].size; nt.paste(p['nimg'].convert('RGB').resize((w,h),Image.LANCZOS,(box[0]/W_*a,box[1]/H_*b,box[2]/W_*a,box[3]/H_*b)),(X,Y))
        uv=p['UV'][i[1]]
        q=np.c_[(uv[:,0]-lo[0])/max(hi[0]-lo[0],1e-6)*iw+X+pad,(hi[1]-uv[:,1])/max(hi[1]-lo[1],1e-6)*ih+Y+pad]/size
        p.setdefault('NUV',np.zeros_like(p['UV']))[i[1]]=np.c_[q[:,0],q[:,1]]   # flipY=false convention
    print('   pack scale %.2f islands %d'%(s,len(isl)))
    return at,nt
def nfromlum(im,k):
    g=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(1)),float)/255; g=g-np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(9)),float)/255
    dx=np.roll(g,-1,1)-np.roll(g,1,1); dy=np.roll(g,-1,0)-np.roll(g,1,0)
    n=np.dstack([-dx*k,dy*k,np.ones_like(g)]); n/=np.linalg.norm(n,axis=2,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def noise(size,seed,oct=5,base=4):
    r=np.random.default_rng(seed); o=np.zeros((size,size)); a=1;t=0
    for i in range(oct):
        n=base*2**i
        if n>size: break
        o+=a*np.asarray(Image.fromarray(r.random((n,n)).astype(np.float32)).resize((size,size),Image.BICUBIC));t+=a;a*=.55
    return o/t
def finish(name,mesh,V,tri0,tri1,size=1024,nsize=512,blood=0,q=82,dirt=0,seed=1):
    at,nt=pack(mesh.parts,size)
    if blood or dirt:
        a=np.asarray(at).astype(float); 
        d=noise(size,seed+9,6,6); k=np.clip((d-.46)*4,0,1)[...,None]*dirt; a[...,:3]=a[...,:3]*(1-k)+np.array([34,29,24])*k
        n=noise(size,seed,6,9)*.62+noise(size,seed+77,4,64)*.38; th=np.quantile(n,1-blood); m=np.clip((n-th)*22,0,1)[...,None]; col=np.array([62,7,5])+np.clip((n-th)*300,0,40)[...,None]*np.array([-.8,-.1,-.1])
        a[...,:3]=a[...,:3]*(1-m*.9)+col*m*.9; at=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    V0=[];WW=[];UU=[];T=[];im=[];n=0
    for p in mesh.parts:
        V0.append(p['V']);WW.append(p['W']);UU.append(p['NUV']);T.append(tris(p['F'])+n);im.append(np.full(len(p['V']),p['imp']) if np.isscalar(p['imp']) else p['imp'][p['src']]);n+=len(p['V'])
    X=np.concatenate(V0);wt=np.concatenate(WW);uv=np.concatenate(UU);T=np.concatenate(T);im=np.concatenate(im)
    # welded normals before decimation
    _,inv=np.unique(np.round(X*2000).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel()
    Nn=np.zeros((inv.max()+1,3)); fn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])
    for i in range(3): np.add.at(Nn,inv[T[:,i]],fn)
    N=Nn[inv]; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    # lock seams: welded groups with >1 member, and open borders
    cnt=np.bincount(inv); seam=cnt[inv]>1
    ec={}
    for t in T:
        for i in range(3):
            e=(min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3])); ec[e]=ec.get(e,0)+1
    brd=np.zeros(len(X),bool)
    for (a,b),c in ec.items():
        if c==1: brd[a]=brd[b]=True
    t0=simplify(X,T,tri0,seam|brd,im) if len(T)>tri0 else T
    seaml=seam|brd
    # LOD1: weld seams (tiny uv smear is invisible at distance)
    first={}; rep=np.arange(len(X))
    t1=simplify(X,t0,tri1,np.zeros(len(X),bool),np.where(seaml,6,1)*im)
    used=np.unique(np.r_[t0.ravel(),t1.ravel()]); mp=np.full(len(X),-1); mp[used]=np.arange(len(used))
    X,wt,uv,N=X[used],wt[used],uv[used],N[used]; t0=mp[t0];t1=mp[t1]
    kw=np.zeros((len(X),len(KEEP)))
    for b in range(len(bones)): kw[:,KM[b]]+=wt[:,b]
    ix=np.argsort(-kw,1)[:,:4]; w4=np.take_along_axis(kw,ix,1); w4/=w4.sum(1,keepdims=True)
    w8=np.round(w4*255).astype(int); w8[:,0]+=255-w8.sum(1)
    J=np.array([joint(V,bhead[k]) for k in KEEP]); tails=np.array([joint(V,btail[k]) for k in KEEP])
    gy=X[:,1].min(); X=X-[0,gy,0]; J=J-[0,gy,0]; tails=tails-[0,gy,0]
    X*=.1;J*=.1;tails*=.1
    lo,hi=X.min(0),X.max(0); q16=np.round((X-lo)/(hi-lo)*65535).astype('<u2')
    buf=q16.tobytes()+np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes()+np.round(N*127).astype(np.int8).tobytes()+ix.astype(np.uint8).tobytes()+w8.astype(np.uint8).tobytes()
    if len(buf)%2: buf+=b'\0'
    buf+=t0.astype('<u2').tobytes()+t1.astype('<u2').tobytes()
    def enc(i,s,qq):
        b=io.BytesIO(); i.resize((s,s),Image.LANCZOS).save(b,'WEBP',quality=qq,method=6,alpha_quality=60); return b.getvalue()
    tx,nx=enc(at,size,q),enc(nt,nsize,72)
    json.dump(dict(name=name,nv=len(X),n0=len(t0),n1=len(t1),lo=lo.tolist(),hi=hi.tolist(),bones=KEEP,par=KP,J=np.round(J,4).tolist(),tail=np.round(tails,4).tolist(),
      bin=base64.b64encode(buf).decode(),tex='data:image/webp;base64,'+base64.b64encode(tx).decode(),nrm='data:image/webp;base64,'+base64.b64encode(nx).decode()),open(OUT+name+'.json','w'))
    at.convert('RGB').resize((512,512)).save(OUT+name+'.jpg')
    print(name,'verts',len(X),'tris',len(t0),len(t1),'h %.2f'%hi[1],'bin %dK tex %dK nrm %dK'%(len(buf)//1024,len(tx)//1024,len(nx)//1024))
def visible_body(delv,extra=None):
    m=np.zeros(NV,bool); m[delv]=True; f=~m[BF].all(1)
    if extra is not None: f&=extra
    return f
FACEIMP=np.ones(NV)
hd=W[:,bones.index('head')]+sum(W[:,i] for i,b in enumerate(bones) if kept(b) in('head','jaw'))
FACEIMP[hd>.3]=5
fingers=sum(W[:,i] for i,b in enumerate(bones) if b.startswith('finger')); FACEIMP[fingers>.4]=3
def im(n):
    i=Image.open(TEX+n)
    if i.mode=='P': i=i.convert('RGBA')
    return i if max(i.size)<=1024 else i.resize((1024,1024),Image.LANCZOS)
def grade(i,col,sat=1,gain=1,mix=0):
    a=np.asarray(i.convert('RGB')).astype(float); g=a.mean(2,keepdims=True); a=g+(a-g)*sat; a=a*gain*(1-mix)+g*np.array(col)/255*1.3*mix; return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def dye(name,col,gain=1.25):
    """recolour with logo-free shading map"""
    a=np.asarray(im(name).convert('L')).astype(float)/255; return Image.fromarray(np.clip(a[...,None]*np.array(col)*gain,0,255).astype(np.uint8))
def uvat(V,test): 
    ids=np.where(test)[0]; m=np.isin(BF,ids); return BUV[np.unique(BFU[m])]
def zskin(name,V,seed,tone=(126,140,124),open_=1.):
    i=im(name).convert('RGB'); a=np.asarray(i).astype(float); g=a.mean(2,keepdims=True); a=g*.86*np.array(tone)/140*.80+(a-g)*.55
    s=a.shape[0]; n=noise(s,seed,6,8); v=np.abs(noise(s,seed+3,5,14)-.5); vein=np.clip(1-v*55,0,1)[...,None]*.30
    a=a*(1-vein)+np.array([46,44,60])*vein; bl=np.clip((n-.55)*5,0,1)[...,None]*.5; a=a*(1-bl)+np.array([78,58,60])*bl
    im2=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    lay=Image.new('L',(s,s),0); d=ImageDraw.Draw(lay)
    def blot(j,r,dy=0):
        c=joint(V,j); d2=((V[:13380]-c)**2).sum(1); ids=np.argsort(d2)[:40]; uv=uvat(V,np.isin(np.arange(NV),ids)); 
        uv=uv[uv[:,0]>.8]
        if len(uv)==0: return None
        x,y=np.median(uv,0); return x*s,(1-y)*s+dy
    for e in ('eye.L____head','eye.R____head'):
        c=blot(e,1)
        if c: d.ellipse((c[0]-s*.026,c[1]-s*.022,c[0]+s*.026,c[1]+s*.022),fill=215)
    im2=Image.composite(Image.new('RGB',(s,s),(24,11,12)),im2,lay.filter(ImageFilter.GaussianBlur(s*.008)))
    # blood around the mouth
    mouth=[k for k in meta['joints'] if k.startswith('oris')or k.startswith('jaw____tail') or k.startswith('special03')]
    pts=[blot(k,1) for k in mouth]; pts=[p for p in pts if p]
    lay=Image.new('L',(s,s),0); d=ImageDraw.Draw(lay); r=np.random.default_rng(seed)
    if pts:
        cx,cy=np.median([p[0] for p in pts]),np.median([p[1] for p in pts])
        for _ in range(60):
            x,y=cx+r.normal(0,s*.016),cy+abs(r.normal(0,s*.018))-s*.006; q=r.uniform(.002,.011)*s; d.ellipse((x-q,y-q,x+q,y+q*1.8),fill=int(r.uniform(150,235)))
        im2=Image.composite(Image.new('RGB',(s,s),(58,6,5)),im2,lay.filter(ImageFilter.GaussianBlur(1.6)))
    return im2
def paint(i,faces,col,al,stip=False):
    s=i.size[0]; lay=Image.new('L',(s,s),0); d=ImageDraw.Draw(lay)
    for f in BFU[faces]:
        uv=BUV[f]
        if np.ptp(uv,0).max()<.1: d.polygon([(u*s,(1-v)*s) for u,v in uv],fill=int(255*al))
    lay=lay.filter(ImageFilter.GaussianBlur(5))
    if stip: lay=Image.fromarray((np.asarray(lay)*(.55+.9*(np.random.default_rng(1).random((s,s))-.3)).clip(0,1)).astype(np.uint8))
    return Image.composite(Image.new('RGB',(s,s),col),i,lay)
def wipe(i,boxes):
    a=np.asarray(i.convert('RGB')).astype(np.float32); s=a.shape[0]; yy,xx=np.mgrid[:s,:s]/s; m=np.ones((s,s),np.float32)
    for x,y,r in boxes: m[(xx-x)**2+(yy-y)**2<r*r]=0
    def f(z,r=140):
        for ax in (0,1):
            c=np.cumsum(np.pad(z.astype(np.float64),[(r+1,r) if k==ax else (0,0) for k in (0,1)],'edge'),ax); n=z.shape[ax]
            z=(np.take(c,np.arange(n)+2*r+0,ax)-np.take(c,np.arange(n),ax))/(2*r)
        return z
    den=f(m); b=np.dstack([f(a[...,k]*m)/np.maximum(den,1e-4) for k in range(3)]); hp=np.random.default_rng(5).normal(0,2.2,(s,s,1))
    mm=np.asarray(Image.fromarray(((1-m)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)[...,None]/255
    return Image.fromarray(np.clip(a*(1-mm)+(b+hp)*mm,0,255).astype(np.uint8))
LOGO={'male_casualsuit04':[(.558,.164,.072)],'male_casualsuit02':[(.556,.165,.07)],'female_casualsuit01':[(.787,.231,.085)],'female_casualsuit02':[(.782,.231,.085)],'female_sportsuit01':[]}
def outfit2(name,top,low,lowtint=None,cut=.42,sat=.6):
    '''shirt recoloured, denim kept from the source'''
    t=np.asarray(wipe(dye('outfit_'+name+'_dye.jpg',top),LOGO[name])); o=im('outfit_'+name+'.jpg').convert('RGB'); l=np.asarray(grade(o,lowtint or (0,0,0),sat,low,.6 if lowtint else 0))
    s=t.shape[0]; yy,xx=np.mgrid[:s,:s]/s; m=(yy>cut)
    if name.startswith('female'): m&=(xx<.73)
    if name=='male_casualsuit02': m&=(xx<.75)
    return Image.fromarray(np.where(m[...,None],l,t))
def zeye(): 
    i0=im('eyes_ice.png').convert('RGBA'); i=i0.convert('RGB'); a=np.asarray(i).astype(float); g=a.mean(2,keepdims=True); a=np.clip(g*np.array([1.05,.98,.72])*1.05,0,255); r=Image.fromarray(a.astype(np.uint8)).convert('RGBA'); r.putalpha(i0.split()[3]); return r
OPEN={}
def char(name,spec,outfit,skin,tri0,tri1,shoe=None,hair=None,oimg=None,haircol=None,zomb=True,curl=(18,28,22),onlylow=False,seed=1,blood=.1,dirt=.5,vest=None,teeth=True,lowcut=None,skinimg=None,tone=(126,140,124),brows=None,eye=None,beard=0,size=1024,scale=1.,grip=None,pants_tex=None):
    V=body(spec)*scale
    if grip: V=pose_fingers(V,grip)
    elif curl: V=pose_fingers(V,{s:{f:tuple(c+(f*2 if s=='L' else -f) for c in curl) for f in (2,3,4,5)}|{1:(8,12,12)} for s in 'LR'})
    M=Mesh(); O=fit('outfit_'+outfit,V); delv=set(O['delv'])
    F=O['F'];FU=O['FU']
    if onlylow:
        # keep only trousers; the body stays visible above
        c=compf(F,len(O['V'])); hipy=joint(V,bhead['upperleg01.L'])[1]; keep=[]
        for r in np.unique(c[np.unique(F)]):
            y=O['V'][c==r][:,1]
            if y.min()<hipy-3: keep.append(r)
        k=np.isin(c[F[:,0]],keep); F=F[k];FU=FU[k]
        top=O['V'][np.unique(F)][:,1].max(); delv={v for v in delv if V[v,1]<top-.6}
    if shoe:
        S=fit('shoes_'+shoe,V); delv|=set(S['delv'])
    vis=visible_body(np.array(sorted(delv)))
    head=joint(V,bhead['head'])
    sk=skinimg or (zskin(skin,V,seed,tone) if zomb else im(skin).convert('RGB'))
    hf=(hd[BF]>.5).all(1); sn=nfromlum(sk,7 if zomb else 4)
    if hair:
        hh=fit('hair_'+hair,V)['V']; hv=np.where(hd>.5)[0]; near=np.zeros(NV,bool)
        for v in hv: near[v]=((hh-V[v])**2).sum(1).min()<.022
        ey=joint(V,bhead['eye.L']); near&=~((V[:,2]>ey[2]-.35)&(V[:,1]<ey[1]+.75))
        sk=paint(sk,near[BF].all(1),tuple(int(c*.55) for c in haircol or (50,42,36)),.95)
    if beard:
        hj=joint(V,bhead['head']); ey=joint(V,bhead['eye.L']); mo=joint(V,btail['jaw'])
        near=(hd>.5)&(V[:,1]<ey[1]-.62)&(V[:,2]>hj[2]-.1)&(V[:,1]>mo[1]-.5)
        near&=~((np.abs(V[:,0])<.28)&(np.abs(V[:,1]-(mo[1]+.28))<.13)); sk=paint(sk,near[BF].all(1),(38,30,26),beard,True)
    M.add(V,W,BF[vis&hf],BFU[vis&hf],BUV,sk,sn,scale=3.0,imp=FACEIMP)
    M.add(V,W,BF[vis&~hf],BFU[vis&~hf],BUV,sk,sn,scale=.95 if not onlylow else 1.3,imp=FACEIMP)
    oi=oimg or im('outfit_'+outfit+'.jpg').convert('RGB'); nn=O['meta']['material'].get('normal')
    M.add(O['V'],O['W'],F,FU,O['UV'],oi,im(nn) if nn else nfromlum(oi,6),scale=1.)
    if shoe:
        n=S['meta']['material']; si=im(n['diffuse']).convert('RGB'); M.add(S['V'],S['W'],S['F'],S['FU'],S['UV'],grade(si,(70,60,50),.5,.7),nfromlum(si,5),scale=.35,imp=.5,cap=700)
    E_=fit('eyes_high-poly',V); ea=np.asarray(im('eyes_ice.png').convert('RGBA'))[...,3]; c_=E_['UV'][E_['FU']].mean(1); kp=ea[((1-c_[:,1])*1023).astype(int),(c_[:,0]*1023).astype(int)]>100; E_['F'],E_['FU']=E_['F'][kp],E_['FU'][kp]; M.add(E_['V'],E_['W'],E_['F'],E_['FU'],E_['UV'],zeye() if zomb else im(eye or 'eyes_brown.png').convert('RGBA'),None,scale=.16,imp=.3,cap=260)
    if teeth:
        t=fit('teeth_teeth_base',V); ti=im('teeth_teeth_base.png').convert('RGB'); M.add(t['V'],t['W'],t['F'],t['FU'],t['UV'],grade(ti,(120,105,60),.8,.62,.35) if zomb else ti,None,scale=.22,imp=.4,cap=500)
    if brows:
        t=fit('eyebrows_'+brows,V); M.add(t['V'],t['W'],t['F'],t['FU'],t['UV'],im('eyebrows_'+brows+'.png').convert('RGBA'),None,scale=.25,imp=20)
    if hair:
        h=fit('hair_'+hair,V); hi=im('hair_'+hair+'.png').convert('RGBA')
        if haircol: 
            al=hi.split()[3]; g=np.asarray(hi.convert('L')).astype(float); g=g/max(1,np.percentile(g[np.asarray(al)>128],90)); hi=Image.fromarray(np.clip(g[...,None]*np.array(haircol),0,255).astype(np.uint8)).convert('RGBA'); hi.putalpha(al)
        M.add(h['V'],h['W'],h['F'],h['FU'],h['UV'],hi,None,scale=.7,imp=.8,cap=3200 if not zomb else 1500)
    if vest:
        # armoured carrier: offset shell of the outfit torso
        mo=O; Tn=normals(mo['V'],tris(mo['F'])); chest=joint(V,bhead['neck01'])[1]; hip=joint(V,bhead['upperleg01.L'])[1]
        armx=abs(joint(V,bhead['upperarm01.L'])[0])
        y=mo['V'][:,1]; tw=sum(mo['W'][:,i] for i,b in enumerate(bones) if kept(b) in('root','spine03','spine01','clavicle.L','clavicle.R'))
        ok=(y<chest+.6)&(y>hip+.9)&(abs(mo['V'][:,0])<armx*1.02)&(tw>.45)
        f=ok[mo['F']].all(1); g=vest['g']; VV=mo['V'].copy()
        for _ in range(5):
            s=np.zeros_like(VV);c=np.zeros(len(VV))
            for i in range(4):
                a,b=mo['F'][:,i],mo['F'][:,(i+1)%4]; np.add.at(s,a,VV[b]);np.add.at(s,b,VV[a]);np.add.at(c,a,1);np.add.at(c,b,1)
            VV=np.where(ok[:,None],s/np.maximum(c,1)[:,None],VV)
        VV=VV+Tn*g
        S_=512; vi=np.ones((S_,S_,3))*np.array(vest['col'],float); vi*=(.74+.5*noise(S_,seed+4,7,8))[...,None]
        yy,xx=np.mgrid[:S_,:S_]
        web=((yy//13)%2==0)&(yy>S_*.42); vi[web]*=.66; vi[(yy%13<2)&(yy>S_*.42)]*=.45; vi[web&(xx%22<3)]*=.5
        al=Image.new('L',(S_,S_),0); d=ImageDraw.Draw(al); vm=Image.fromarray(np.clip(vi,0,255).astype(np.uint8)); dv=ImageDraw.Draw(vm)
        H=S_//2
        for k in (0,1):
            pts=[(0,1),(1,1),(1,.44),(.90,.40),(.83,.30),(.82,.0),(.63,.0),(.60,.16),(.5,.20),(.40,.16),(.37,.0),(.18,.0),(.17,.30),(.10,.40),(0,.44)]
            d.polygon([(k*H+x*H,y*S_) for x,y in pts],fill=255)
            c=vest['col']; dk=tuple(int(v*.35) for v in c); lt=tuple(int(v*1.15) for v in c)
            for x in ((.13,.33,.53,.73) if k==0 else (.3,)):
                w=.155 if k==0 else .4; q=(k*H+x*H,S_*.55,k*H+(x+w)*H,S_*.80); dv.rounded_rectangle((q[0]-3,q[1]-3,q[2]+4,q[3]+7),8,fill=dk); dv.rounded_rectangle(q,6,fill=c); dv.rounded_rectangle((q[0],q[1],q[2],q[1]+S_*.07),5,fill=lt); dv.line((q[0],q[1]+S_*.072,q[2],q[1]+S_*.072),fill=dk,width=3)
            dv.rectangle((k*H+.28*H,S_*.25,k*H+.72*H,S_*.33),fill=lt)
        vi=vm.convert('RGBA'); vi.putalpha(al)
        lo=VV[ok].min(0);hi=VV[ok].max(0)
        FF=mo['F'][f]; back=np.stack([Tn[FF[:,i],2] for i in range(4)],1).mean(1)<=0
        u=np.clip((VV[:,0]-lo[0])/(hi[0]-lo[0]),0,1); v=np.clip((VV[:,1]-lo[1])/(hi[1]-lo[1]),0,1)
        uvf=np.c_[u*.496+.002,v]; uvb=uvf+[.5,0]
        M.add(VV,mo['W'],FF,np.where(back[:,None],FF+len(VV),FF),np.r_[uvf,uvb],vi,nfromlum(vm,16),scale=.85,imp=1)
    finish(name,M,V,tri0,tri1,blood=blood,dirt=dirt,seed=seed,size=size)
    return V
def mac(g,age,mus,wt,extra={}):
    r={f'macrodetails/caucasian-{g}-{age}':1,f'macrodetails/universal-{g}-{age}-{mus}muscle-{wt}weight':1}; r.update(extra); return r
JAW='expression/units/caucasian/mouth-open'
if __name__=='__main__':
    only=sys.argv[1:]
    import glob
    def go(n,*a,**k):
        if not only or n in only: char(n,*a,**k)
    want=lambda n:not only or n in only
    # curl=claws for the infected
    claw=(30,44,34)
    lod=(8800,1800)
    if want('z0'): go('z0',mac('male','young','average','average'),'male_casualsuit04','skin_middleage_caucasian_male_bare.jpg',*lod,shoe='shoes02',hair='short02',haircol=(70,55,45),oimg=outfit2('male_casualsuit04',(112,108,98),.62),curl=claw,seed=3,blood=.12)
    if want('z1'): go('z1',mac('male','old','min','average'),'male_casualsuit03','skin_old_caucasian_male_bare.jpg',*lod,shoe='shoes01',oimg=grade(im('outfit_male_casualsuit03.jpg'),(0,0,0),.45,.75),hair='short04',haircol=(120,116,110),curl=claw,seed=11,blood=.11,tone=(136,142,130))
    if want('z2'): go('z2',mac('male','young','max','average'),'male_worksuit01','skin_young_caucasian_male_bare.jpg',*lod,shoe='shoes04',hair='short04',haircol=(74,62,50),oimg=grade(im('outfit_male_worksuit01.jpg'),(96,82,56),.5,.62,.6),curl=claw,seed=21,blood=.13,tone=(120,136,122))
    if want('z3'): go('z3',mac('female','young','average','average'),'female_casualsuit01','skin_young_caucasian_female_bare.jpg',*lod,shoe='shoes05',hair='ponytail01',haircol=(70,48,34),oimg=outfit2('female_casualsuit01',(118,66,66),.6),curl=claw,seed=31,blood=.11,tone=(130,140,130))
    if want('scr'): go('scr',mac('female','old','min','min',{'macrodetails/height/female-old-minmuscle-minweight-maxheight':.7}),'female_casualsuit02','skin_old_caucasian_female_bare.jpg',*lod,shoe='shoes05',hair='long01',haircol=(76,72,66),oimg=outfit2('female_casualsuit02',(150,146,134),.7,(110,108,100)),curl=(12,20,14),seed=41,blood=.15,tone=(156,162,158))
    if want('crw'): go('crw',mac('male','young','min','min'),'male_casualsuit04','skin_young_caucasian_male2_bare.jpg',*lod,oimg=outfit2('male_casualsuit04',(80,80,80),.45),onlylow=True,curl=claw,seed=51,blood=.17,tone=(138,136,132))
    if want('bru'): go('bru',mac('male','young','max','max',{'macrodetails/height/male-young-maxmuscle-maxweight-maxheight':.6}),'male_casualsuit06','skin_middleage_caucasian_male_bare.jpg',9500,2200,oimg=grade(im('outfit_male_casualsuit06.jpg'),(70,66,60),.3,.42),shoe='shoes04',onlylow=True,curl=claw,seed=61,blood=.13,tone=(126,130,118),scale=1.12)
    g=(48,60,40); hold={'R':{2:(12,22,18),3:g,4:g,5:g,1:(16,16,12)},'L':{2:(42,52,34),3:(44,54,36),4:(46,54,36),5:(48,54,36),1:(8,10,8)}}
    if want('murad'): go('murad',mac('male','young','max','average'),'male_casualsuit05','skin_middleage_caucasian_male.jpg',11000,3000,shoe='shoes04',hair='short04',haircol=(44,38,34),oimg=grade(im('outfit_male_casualsuit05.jpg'),(110,96,70),.45,.7,.3),zomb=False,grip=hold,brows='eyebrow004',seed=71,blood=.004,dirt=.3,beard=.75,vest=dict(g=.3,col=(82,84,66)))
    if want('elvin'): go('elvin',mac('male','young','average','min'),'male_casualsuit02','skin_young_caucasian_male.jpg',11000,3000,shoe='shoes01',hair='short02',haircol=(66,50,38),oimg=outfit2('male_casualsuit02',(122,58,42),.6),zomb=False,grip=hold,brows='eyebrow002',seed=81,blood=.003,dirt=.25,vest=dict(g=.26,col=(50,54,62)))
    if want('aysel'): go('aysel',mac('female','young','average','average'),'female_casualsuit01','skin_young_caucasian_female.jpg',11000,3000,shoe='shoes05',hair='ponytail01',haircol=(58,38,26),oimg=outfit2('female_casualsuit01',(58,92,92),.42,sat=.3),zomb=False,grip=hold,brows='eyebrow010',seed=91,blood=.003,dirt=.25,vest=dict(g=.2,col=(96,86,66)))

    if want('arms'):
        # first person forearms: separate rigid meshes with baked grips
        V=body(mac('male','young','max','average')); parts={}
        sk=im('skin_young_caucasian_male.jpg').convert('RGB')
        g1=(50,62,42)
        P={'gripR':('R',{2:(22,30,22),3:g1,4:g1,5:g1,1:(20,20,14)}),'foreL':('L',{2:(38,46,30),3:(40,48,32),4:(42,50,32),5:(44,52,34),1:(4,6,6)}),
           'fistL':('L',{2:(54,64,44),3:(56,66,46),4:(58,68,46),5:(60,70,48),1:(26,30,24)})}
        out=[]
        for nm,(sd,po) in P.items():
            X=pose_fingers(V,{sd:po})
            aw=sum(W[:,i] for i,b in enumerate(bones) if b.endswith('.'+sd) and (b.startswith(('lowerarm','wrist','finger','metacarpal'))))
            f=(aw[BF]>.55).all(1); wr=joint(X,bhead['wrist.'+sd]); el=joint(X,bhead['lowerarm01.'+sd]); d=(wr-el)/np.linalg.norm(wr-el)
            t=(X-wr)@d
            i1=joint(V,bhead['finger2-1.'+sd]);p1=joint(V,bhead['finger5-1.'+sd]);n=np.cross(i1-wr,p1-wr);n/=np.linalg.norm(n); n=-n if sd=='R' else n
            tip=sum(W[:,i] for i,b in enumerate(bones) if b.startswith('finger') and b[8]in'23' and b[6]!='1')+sum(W[:,i] for i,b in enumerate(bones) if b.startswith('finger1-3'))
            m3=joint(V,bhead['finger3-1.'+sd])
            out.append((nm,sd,X,f,wr,d,n,m3,t,tip))
        res={}
        for nm,sd,X,f,wr,d,n,m3,t,tip in out:
            F=BF[f]; used=np.unique(F); Tn=normals(X,tris(BF[:13378]))
            glove=(tip<.35)&(t>-.55); sleeve=t<-.35
            X=X+Tn*np.where(glove,.035,0)[:,None]
            col=np.zeros((NV,1)); mt=np.where(tip>.35,0,np.where(t>-.55,1,2))
            key=F.astype(np.int64)*1000003+BFU[f]; u,inv=np.unique(key.ravel(),return_inverse=True); vi=(u//1000003).astype(int); ui=(u%1000003).astype(int)
            T=tris(inv.reshape(F.shape)); 
            Y=(d+n*0); up=-n; # frame: z=-d (barrel fwd = -z), y up = back of hand
            side=np.cross(d,up); up2=np.cross(side,d); R_=np.stack([side/np.linalg.norm(side),up2/np.linalg.norm(up2),-d])
            c=(wr+m3)/2
            Q=((X[vi]-c)@R_.T)*.1; Nn=Tn[vi]@R_.T
            keep=(t[vi][T]>-2.6).all(1); T=T[keep]
            # drop fingernail-level detail
            cn=np.bincount(vi,minlength=NV); T=simplify(X[vi],T,4200,(cn[vi]>1),np.ones(len(vi)))
            us=np.unique(T); mp=np.full(len(vi),-1); mp[us]=np.arange(len(us))
            res[nm]=dict(p=Q[us],n=Nn[us],uv=np.c_[BUV[ui[us]][:,0],1-BUV[ui[us]][:,1]],m=mt[vi[us]],i=mp[T])
            print(nm,len(us),len(T),Q[us].min(0),Q[us].max(0),'wrist',((wr-c)@R_.T*.1))
        # hand skin crop
        hb=np.unique(BFU[(W[:,bones.index('wrist.R')]+fingers+W[:,bones.index('wrist.L')])[BF].min(1)>.5]); 
        b=io.BytesIO(); uvb=BUV[hb]; print('hand uv',uvb.min(0),uvb.max(0)); y0=.80
        full=im('skin_young_caucasian_male.jpg').convert('RGB'); 
        allu=np.concatenate([r['uv'] for r in res.values()]); lo,hi=allu.min(0),allu.max(0); print(lo,hi)
        s0=full.size[0]; cr=full.crop((int(lo[0]*s0),int(lo[1]*s0),int(np.ceil(hi[0]*s0)),int(np.ceil(hi[1]*s0))))
        for k,r in list(res.items()):
            bb=np.round(r['p']*50000).astype('<i2').tobytes()+np.round((r['uv']-lo)/(hi-lo)*65535).astype('<u2').tobytes()+r['i'].astype('<u2').tobytes()+np.round(r['n']*127).astype(np.int8).tobytes()+r['m'].astype(np.uint8).tobytes()
            res[k]=dict(nv=len(r['p']),nt=len(r['i']),bin=base64.b64encode(bb).decode())
        cr.resize((1024,512),Image.LANCZOS).save(b,'WEBP',quality=80); res['tex']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
        json.dump(res,open(OUT+'arms.json','w'),separators=(',',':')); print('arms',os.path.getsize(OUT+'arms.json')//1024,'K')
