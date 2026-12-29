"""UAZ modelini hazırlayır: python3 -I prep.py <açılmış usdz qovluğu> <iş qovluğu> <usd-core yolu>"""
import sys;sys.path.insert(0,sys.argv[3])
from pxr import Usd,UsdGeom,UsdShade
from PIL import Image
import numpy as np
S,W=sys.argv[1],sys.argv[2];O='/home/user/prgram/assets/models/';st=Usd.Stage.Open(S+'/scene.usdc')
# atlas 2048×1024: kuzov 1024², qalanları 512²
CELL={'UV_Exterior':(0,0,1024),'UV_Interior':(1024,0,512),'UV_Chassis':(1536,0,512),'UV_Details':(1024,512,512),'UV_Windows':(1536,512,512)}
A={k:Image.new('RGBA' if k=='c' else 'RGB',(2048,1024)) for k in 'cno'}
def im(n,k,s,mode,d):
    for e in('jpg','png'):
        try:return Image.open(f'{S}/0/{n}_{k}.{e}').convert(mode).resize((s,s),Image.LANCZOS)
        except FileNotFoundError:pass
    return Image.new(mode,(s,s),d)
for n,(x,y,s) in CELL.items():
    c=im(n,'baseColor',s,'RGBA',(0,0,0,255));A['c'].paste(c,(x,y));A['n'].paste(im(n,'normal_norm',s,'RGB',(128,128,255)),(x,y))
    A['o'].paste(Image.merge('RGB',[im(n,'metallicRoughness_'+k,s,'L',d) for k,d in(('occl',255),('rough',128),('metal',0))]),(x,y))
al=A['c'].getchannel('A');A['c'].convert('RGB').save(O+'uaz-c.webp',quality=84,method=6);A['n'].save(O+'uaz-n.webp',quality=82,method=6);A['o'].save(O+'uaz-o.webp',quality=80,method=6)
print('details alpha min/max/mean',np.array(al)[512:,1024:1536].min(),np.array(al)[512:,1024:1536].mean(),'win',np.array(al)[512:,1536:].mean())
sc=4.05/140
for p in st.Traverse():
    if not p.IsA(UsdGeom.Mesh):continue
    n=UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0].GetPrim().GetName()
    if n not in CELL:continue
    m=UsdGeom.Mesh(p);v=np.array(m.GetPointsAttr().Get());M=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0));v=(np.c_[v,np.ones(len(v))]@M)[:,:3];N=np.array(m.GetNormalsAttr().Get())@M[:3,:3];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    ix=np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1,3);uv=np.array(UsdGeom.PrimvarsAPI(p).GetPrimvar('st0').Get())
    # oyun çərçivəsi: x uzunluq, y yuxarı, z en; mərkəz (0,0,0)
    q=np.c_[(v[:,2]+105.5)*sc,(v[:,1]+.06)*sc,-v[:,0]*sc];nn=np.c_[N[:,2],N[:,1],-N[:,0]]
    f=np.floor(uv.astype('f8')+1e-6);x,y,s=CELL[n];u=np.clip(uv-f,0,1);bad=int((f[ix].min(1)!=f[ix].max(1)).any(1).sum());a=np.c_[(x+1+u[:,0]*(s-2))/2048,1-(y+1+(1-u[:,1])*(s-2))/1024]
    print(n,len(q),len(ix),'uv keçidi',bad,q.min(0).round(2),q.max(0).round(2))
    np.c_[q,nn,a].astype('<f4').tofile(f'{W}/{n}.v');ix.astype('<u4').tofile(f'{W}/{n}.i')
