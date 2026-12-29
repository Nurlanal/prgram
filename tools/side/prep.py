"""Sidewalk (Kadre, CC BY 4.0) → ayrı əşyalar: python3 -I prep.py <usdz qovluğu> <iş qovluğu> <usd-core>"""
import sys,json,glob;sys.path.insert(0,sys.argv[3])
from pathlib import Path
from pxr import Usd,UsdGeom,UsdShade
from PIL import Image
import numpy as np
S,W=sys.argv[1],Path(sys.argv[2]);O=Path(__file__).resolve().parents[2]/'assets/models';AW,AH=2048,1024
CELL={'Byc_Set_1':(0,0,512),'Byc_Set_3':(512,0,512),'Byc_Set_4':(1024,0,512),'Bench':(1536,0,512),'TreeBark':(0,512,512),'TrashBin':(512,512,512),'PostBox':(1024,512,256),'Lantern':(1280,512,256),'Byc_Set_2':(1024,768,256),'Branch_001_low_side1':(0,0,1024),'Branch_002_low_side1':(1024,0,1024),'leafs_set1':(1536,512,512),'leafs_set3':(1536,512,512)}
ALPHA=('Branch_001_low_side1','Branch_002_low_side1');LEAF=('leafs_set1','leafs_set3')
def im(k,kind,mode='RGB'):
    f=glob.glob(f'{S}/0/{k}_{kind}*');return Image.open(f[0]).convert(mode).transpose(1) if f else None
C=Image.new('RGB',(AW,AH));N=Image.new('RGB',(AW,AH),(128,128,255));L=Image.new('RGBA',(1024,1024))
for k,(x,y,s) in CELL.items():
    if k in ALPHA:
        c=im(k,'baseColor');m=im(k,'metallicRoughness_rough','L').point(lambda v:255 if v>60 else 0);a=np.array(c).astype(float);h=np.array(m)>0
        a[~h]=a[h].mean(0);c=Image.fromarray(a.astype('u1'));c.putalpha(m);L.paste(c.resize((512,512),Image.LANCZOS),(x//2,0));continue
    if k in LEAF:
        c=im(k,'baseColor','RGBA');a=np.array(c);h=a[...,3]>120;a[~h,:3]=a[h][:,:3].mean(0);L.paste(Image.fromarray(a).resize((512,512),Image.LANCZOS),(0 if k=='leafs_set1' else 512,512));continue
    C.paste(im(k,'baseColor').resize((s,s),Image.LANCZOS),(x,y));n=im(k,'normal')
    if n:N.paste(n.resize((s,s),Image.LANCZOS),(x,y))
C.save(O/'side-c.webp',quality=84,method=6);N.resize((1024,512),Image.LANCZOS).save(O/'side-n.webp',quality=82,method=6);L.save(O/'side-a.webp',quality=84,method=6)
GR={'Bench':'Bench','TreeBark':'Tree','TrashBin':'Bin','PostBox':'Post','Lantern':'Lantern','Byc_Set_1':'Bike','Byc_Set_2':'Bike','Byc_Set_3':'Bike','Byc_Set_4':'Bike',ALPHA[0]:'Tree~',ALPHA[1]:'Tree~',LEAF[0]:'Leaves~',LEAF[1]:'Leaves~'}
G={};st=Usd.Stage.Open(S+'/scene.usdc')
for p in st.Traverse():
    if not p.IsA(UsdGeom.Mesh):continue
    m=UsdGeom.Mesh(p);k=UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0].GetPrim().GetName()
    if k not in GR:continue
    v=np.array(m.GetPointsAttr().Get());M=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0));v=(np.c_[v,np.ones(len(v))]@M)[:,:3]/100;n=np.array(m.GetNormalsAttr().Get())@np.linalg.inv(M[:3,:3]).T;n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    ix=np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1,3);uv=np.array(UsdGeom.PrimvarsAPI(p).GetPrimvar('st0').Get()).astype(float)
    r=(uv.min(0).round(2).tolist(),uv.max(0).round(2).tolist())
    if min(r[0])<-.01 or max(r[1])>1.01:
        if k not in LEAF:print('  təkrar uv',p.GetName(),k,r)
        # üçbucağı bütöv halda ilk xanaya sürüşdürürük
        q=uv[ix];f=np.floor(q.mean(1)+1e-6);v=v[ix].reshape(-1,3);n=n[ix].reshape(-1,3);uv=(q-f[:,None]).reshape(-1,2);ix=np.arange(len(v)).reshape(-1,3)
    uv=uv.clip(0,1)
    if k in ALPHA+LEAF:x,y,s=((0,512)[k in(ALPHA[1],LEAF[1])],512 if k in LEAF else 0,512);A,B=1024,1024
    else:x,y,s=CELL[k];A,B=AW,AH
    pd=2.;a=np.c_[(x+pd+uv[:,0]*(s-2*pd))/A,1-(y+pd+uv[:,1]*(s-2*pd))/B];G.setdefault(GR[k],[]).append((v,n,a,ix,p.GetName()))
def cards(v,n,a,ix):  # əyri budaq kartı (12–20 üçbucaq) → düz dördbucaq; hər ikinci kart, 1.3 dəfə iri
    _,w=np.unique(np.c_[v.round(4),a.round(4)],axis=0,return_inverse=True);w=w.ravel();par=list(range(w.max()+1))
    def f(x):
        while par[x]!=x:par[x]=par[par[x]];x=par[x]
        return x
    for t in w[ix]:
        for q in t[1:]:par[f(q)]=f(t[0])
    r=np.array([f(x) for x in w[ix[:,0]]]);V,N_,A_,I=[],[],[],[]
    for j,k in enumerate(np.unique(r)):
        if j%2:continue
        q=np.unique(ix[r==k]);T=np.c_[a[q],np.ones(len(q))];X=np.linalg.lstsq(T,v[q],rcond=None)[0];u0,u1=a[q].min(0),a[q].max(0);U=np.array([[u0[0],u0[1]],[u1[0],u0[1]],[u1[0],u1[1]],[u0[0],u1[1]]]);P=np.c_[U,np.ones(4)]@X;e=(np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[3]-P[0]))
        if max(e)>1.15 or max(e)>3*min(e) or P[:,1].min()<v[:,1].min()+.9:continue
        c=P.mean(0);P=c+(P-c)*1.3
        nn=c-np.array([v[:,0].mean(),v[:,1].min(),v[:,2].mean()]);nn/=np.linalg.norm(nn);o=len(V)*4;V.append(P);N_.append(np.tile(nn,(4,1)));A_.append(U);I+=[[o,o+1,o+2],[o,o+2,o+3]]
    return np.concatenate(V),np.concatenate(N_),np.concatenate(A_),np.array(I),'cards'
G['Tree~']=[cards(*q[:4]) for q in G['Tree~']]
info={}
for g in('Bench','Tree','Bin','Post','Lantern','Bike','Leaves~'):
    P=np.concatenate([q[0] for q in G[g]]);best=(1e9,0)
    if g in('Bike','Post','Bench'):
        for t in np.radians(np.arange(0,180,.5)):
            X=P[:,0]*np.cos(t)-P[:,2]*np.sin(t);Z=P[:,0]*np.sin(t)+P[:,2]*np.cos(t);w,h=np.ptp(X),np.ptp(Z)
            if w>=h-1e-6 and w*h<best[0]-1e-6:best=(w*h,t)
    t=best[1];Rm=np.array([[np.cos(t),0,-np.sin(t)],[0,1,0],[np.sin(t),0,np.cos(t)]]);Q=P@Rm.T;c=(Q.min(0)+Q.max(0))/2;c[1]=Q[:,1].min()
    if g=='Tree':b=Q[Q[:,1]<Q[:,1].min()+.4];c[0],c[2]=b[:,0].mean(),b[:,2].mean()
    if g=='Leaves~':c[1]=np.percentile(Q[:,1],30)
    for q in([g,'Tree~'] if g=='Tree' else [g]):
        V,I=[],[];o=0
        for v,n,a,ix,nm in G[q]:
            if g=='Leaves~':
                lf=globals().get('lf',0)+1
                if v[:,1].min()>.14 or lf%4:continue
            V.append(np.c_[(v@Rm.T-c),n@Rm.T,a]);I.append(ix+o);o+=len(v)
        V=np.concatenate(V);np.asarray(V,'<f4').tofile(W/f'{q}.v');np.concatenate(I).astype('<u4').tofile(W/f'{q}.i');info[q]=[round(float(z),3) for z in np.ptp(V[:,:3],axis=0)];print(q,info[q],len(V),V[:,:3].min(0).round(2))
json.dump({'size':info,'glass':[],'k':{'Bike':5200,'Bench':1100,'Tree':2600,'Tree~':9999,'Bin':1100,'Post':600,'Lantern':700,'Leaves~':9999}},open(W/'info.json','w'))
