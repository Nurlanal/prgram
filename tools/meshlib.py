"""Kiçik mesh kitabxanası + GLB yazıcı. Oxlar (Godot): +X sağ, +Y yuxarı, -Z irəli."""
import numpy as np,json,struct
A=np.asarray
class Mesh:
    def __init__(s): s.v=[];s.n=[];s.t=[];s.i=[];s.c=0
    def add(s,v,n,t,i):
        v,n,t,i=A(v,float).reshape(-1,3),A(n,float).reshape(-1,3),A(t,float).reshape(-1,2),A(i,int).reshape(-1)
        s.v.append(v);s.n.append(n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9));s.t.append(t);s.i.append(i+s.c);s.c+=len(v);return s
    def grid(s,P,uv=None,flip=False,N=None,wrap=False):
        """P[r,c,3] səthi, hamar normallar"""
        P=A(P,float);R,C=P.shape[:2]
        if N is None:
            if wrap: du=np.roll(P[:,:-1],-1,1)-np.roll(P[:,:-1],1,1); du=np.concatenate([du,du[:,:1]],1)
            else: du=np.gradient(P,axis=1)
            dv=np.gradient(P,axis=0); N=np.cross(du,dv); z=np.linalg.norm(N,axis=2)<1e-9
            if z.any():
                for r,c in zip(*np.where(z)): N[r,c]=N[min(r+1,R-1),c] if r==0 else N[max(r-1,0),c]
            if flip: N=-N
        if uv is None: g=np.meshgrid(np.linspace(0,1,C),np.linspace(0,1,R)); uv=np.stack(g,2)
        a=np.arange(R*C).reshape(R,C); q=np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[:-1,:-1],a[1:,1:],a[1:,:-1]],2)
        if not flip: q=q[...,::-1]          # Godot: saat əqrəbi = ön üz, glTF: əksinə
        return s.add(P,N,uv,q[...,::-1].reshape(-1))
    def poly(s,P,uv=None,n=None,two=False):
        P=A(P,float);m=len(P); n=np.cross(P[1]-P[0],P[2]-P[0]) if n is None else A(n,float)
        if uv is None: uv=[[0,1],[1,1],[1,0],[0,0]] if m==4 else np.zeros((m,2))
        i=[];[i.extend((0,k,k+1)) for k in range(1,m-1)]
        if np.dot(np.cross(P[1]-P[0],P[2]-P[0]),n)<0: i=i[::-1]
        s.add(P,np.tile(n,(m,1)),uv,i)
        if two: s.poly(P,uv,-n)
        return s
    def rbox(s,c,size,r=.01,R=None):
        c,h=A(c,float),A(size,float)/2; r=min(r,h.min()*.99); an=[0,np.pi/4,np.pi/2]
        lo=[(q*np.pi/2+a,q) for q in range(4) for a in an]; la=[(-np.pi/2+a,-1) for a in an]+[(a,1) for a in an]
        S=[(1,1),(-1,1),(-1,-1),(1,-1)]; P=[];N=[]
        for t,sy in la:
            for a,q in lo+[lo[0]]:
                n=np.array([np.cos(t)*np.cos(a),np.sin(t),np.cos(t)*np.sin(a)]); sg=np.array([S[q][0],sy,S[q][1]]); P.append(sg*(h-r)+n*r);N.append(n)
        P,N=A(P),A(N)
        if R is not None: P,N=P@A(R).T,N@A(R).T
        k=len(lo)+1; uv=np.column_stack([P[:,0]/size[0]+.5,.5-P[:,1]/size[1]])
        return s.grid((P+c).reshape(6,k,3),uv.reshape(6,k,2),N=N.reshape(6,k,3),flip=False)
    def lathe(s,prof,seg=24,axis='z',c=(0,0,0),flip=False,arc=(0,2*np.pi),uvs=(1,1)):
        """prof: [(eksen, radius)]"""
        a=np.linspace(*arc,seg+1); p=A(prof,float); X=p[:,1,None]*np.cos(a);Y=p[:,1,None]*np.sin(a);Z=np.repeat(p[:,:1],seg+1,1)
        P={'z':(X,Y,Z),'y':(Y,Z,X),'x':(Z,X,Y)}[axis]; P=np.stack(P,2)+A(c,float)
        g=np.meshgrid(np.linspace(0,uvs[0],seg+1),np.linspace(0,uvs[1],len(p)));
        return s.grid(P,np.stack(g,2),flip=flip,wrap=abs(arc[1]-arc[0]-2*np.pi)<1e-6)
    def cyl(s,a,b,r,seg=12,r2=None,caps=True):
        a,b=A(a,float),A(b,float); d=b-a;L=np.linalg.norm(d);d/=L; u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(d,u); t=np.linspace(0,2*np.pi,seg+1)
        o=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w; r2=r if r2 is None else r2
        s.grid(np.stack([a+o*r,b+o*r2]),N=np.stack([o,o]))
        if caps:
            for c,rr,sg in((a,r,-1),(b,r2,1)):
                if rr>1e-4: s.add(np.vstack([c,c+o*rr]),np.tile(d*sg,(seg+2,1)),np.full((seg+2,2),.5),sum(([0,k+2,k+1] if sg<0 else [0,k+1,k+2] for k in range(seg)),[]))
        return s
    def beam(s,a,b,w,h,up=(0,1,0),r=.008):
        a,b=A(a,float),A(b,float);d=b-a;L=np.linalg.norm(d);z=d/L;x=np.cross(up,z);x/=np.linalg.norm(x);y=np.cross(z,x)
        return s.rbox((a+b)/2,(w,h,L),r,np.stack([x,y,z],1))
    def xf(s,R=None,t=(0,0,0)):
        R=np.eye(3) if R is None else A(R,float); s.v=[v@R.T+A(t,float) for v in s.v]; s.n=[n@R.T for n in s.n]; return s
    def mirror(s):
        m=Mesh(); M=A([-1,1,1.])
        for v,n,t,i in zip(s.v,s.n,s.t,s.i): m.add(v*M,n*M,t,0*i)
        m.i=[i.reshape(-1,3)[:,::-1].reshape(-1) for i in s.i]; return m
    def arr(s): return np.vstack(s.v).astype('f4'),np.vstack(s.n).astype('f4'),np.vstack(s.t).astype('f4'),np.concatenate(s.i).astype('u4')
def fixwind(v,n,i):
    """üçbucaq istiqamətini normalla uyğunlaşdır (glTF: CCW ön üz)"""
    T=i.reshape(-1,3); g=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]); k=(np.linalg.norm(g,axis=1)>1e-10); f=(g*(n[T].sum(1))).sum(1)<0; T=T.copy(); T[f]=T[f][:,::-1]; return T[k].reshape(-1)
class Glb:
    def __init__(s): s.nodes=[];s.meshes=[];s.mats=[];s.acc=[];s.bv=[];s.bin=b'';s.root=[]
    def _b(s,a,comp,typ,mm=False,tgt=34962):
        while len(s.bin)%4: s.bin+=b'\0'
        s.bv.append(dict(buffer=0,byteOffset=len(s.bin),byteLength=a.nbytes,target=tgt)); s.bin+=a.tobytes()
        d=dict(bufferView=len(s.bv)-1,componentType=comp,count=len(a),type=typ)
        if mm: d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        s.acc.append(d); return len(s.acc)-1
    def mat(s,n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def node(s,name,parts=None,pos=(0,0,0),rot=None,parent=None):
        """parts: {material: Mesh}, həndəsə valideyn koordinatında deyil, düyünün lokal koordinatında"""
        d=dict(name=name,translation=[float(p) for p in pos])
        if rot is not None:
            from scipy.spatial.transform import Rotation; d['rotation']=Rotation.from_matrix(rot).as_quat().tolist()
        if parts:
            pr=[]
            for m,me in parts.items():
                if not me.v: continue
                v,n,t,i=me.arr(); i=fixwind(v,n,i)
                pr.append(dict(attributes=dict(POSITION=s._b(v,5126,'VEC3',True),NORMAL=s._b(n,5126,'VEC3'),TEXCOORD_0=s._b(t,5126,'VEC2')),indices=s._b(i.astype('u4'),5125,'SCALAR',tgt=34963),material=s.mat(m)))
            s.meshes.append(dict(name=name,primitives=pr)); d['mesh']=len(s.meshes)-1
        s.nodes.append(d); k=len(s.nodes)-1
        if parent is None: s.root.append(k)
        else: s.nodes[parent].setdefault('children',[]).append(k)
        return k
    def save(s,fn):
        while len(s.bin)%4: s.bin+=b'\0'
        j=dict(asset=dict(version='2.0',generator='prgram meshlib'),scene=0,scenes=[dict(nodes=s.root)],nodes=s.nodes,meshes=s.meshes,materials=[dict(name=m,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.5)) for m in s.mats],accessors=s.acc,bufferViews=s.bv,buffers=[dict(byteLength=len(s.bin))])
        J=json.dumps(j).encode(); J+=b' '*(-len(J)%4)
        open(fn,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(s.bin))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(s.bin),b'BIN\0')+s.bin)
        print(fn,len(s.bin)//1024,'KB',sum(a['count'] for a in s.acc if a['type']=='SCALAR')//3,'tri')
