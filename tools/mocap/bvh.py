"""BVH oxuyucu və düz kinematika (CMU mocap, cgspeed 2010 çevirməsi)."""
import numpy as np
def load(f):
    names=[];par=[];off=[];ch=[];st=[];end=False;it=open(f)
    for ln in it:
        t=ln.split()
        if not t: continue
        if t[0] in('ROOT','JOINT'): names.append(t[1]);par.append(st[-1] if st else -1);off.append(None);ch.append(None);cur=len(names)-1
        elif t[0]=='End': end=True
        elif t[0]=='{': st.append(-9 if end else cur)
        elif t[0]=='}':
            if st.pop()==-9: end=False
        elif t[0]=='OFFSET' and not end: off[cur]=[float(v) for v in t[1:4]]
        elif t[0]=='CHANNELS': ch[cur]=t[2:]
        elif t[0]=='Frames:': n=int(t[1])
        elif t[0]=='Frame': break
    D=np.array([[float(v) for v in l.split()] for l in it if l.strip()])[1:]   # 0-cı kadr T-pozadır
    return names,par,np.array(off),ch,D
def rot(ax,d):
    a=np.radians(d);c,s=np.cos(a),np.sin(a);o=np.ones_like(a);z=np.zeros_like(a)
    m={'X':[o,z,z,z,c,-s,z,s,c],'Y':[c,z,s,z,o,z,-s,z,c],'Z':[c,-s,z,s,c,z,z,z,o]}[ax]
    return np.stack(m,-1).reshape(-1,3,3)
def fk(f,step=4):
    names,par,off,ch,D=load(f);D=D[::step];n=len(D);W=[];P=[];k=0
    for j in range(len(names)):
        R=np.tile(np.eye(3),(n,1,1));T=np.zeros((n,3))
        for c in ch[j]:
            if c.endswith('position'): T['XYZ'.index(c[0])==np.arange(3)] if 0 else T.__setitem__((slice(None),'XYZ'.index(c[0])),D[:,k])
            else: R=R@rot(c[0],D[:,k])
            k+=1
        if par[j]<0: W.append(R);P.append(T)
        else: W.append(W[par[j]]@R);P.append(P[par[j]]+(W[par[j]]@off[j]))
    rest=np.zeros((len(names),3))
    for j in range(len(names)): rest[j]=off[j]+(rest[par[j]] if par[j]>=0 else 0)
    return names,par,np.stack(W,1),np.stack(P,1),rest
