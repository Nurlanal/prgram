"""fixuv.py <json> <qrup=tekstura>... — sadələşdirmədən sonra UV adaları arasında qalan üçbucaqları bir nöqtənin rənginə yığır"""
import sys,json,base64,numpy as np
from PIL import Image
f=sys.argv[1];d=json.load(open(f));E=lambda a:base64.b64encode(a.tobytes()).decode();B=lambda x,t:np.frombuffer(base64.b64decode(x),t)
for a in sys.argv[2:]:
    k,t=a.split('=');g=d.get(k+'0')
    if not g:continue
    p=B(g['p'],'<i2').reshape(-1,3);n=B(g['n'],'i1').reshape(-1,4);u=B(g['u'],'<u2').reshape(-1,2);i=B(g['i'],'<u2').reshape(-1,3).copy()
    im=np.asarray(Image.open(t).convert('L').resize((1024,1024))).astype(float);uv=u/65535
    e=lambda x:np.stack([np.linalg.norm(x[i[:,j]].astype(float)-x[i[:,(j+1)%3]],axis=1) for j in range(3)],1)
    L=e(uv).max(1);r=L/np.maximum(e(p).max(1)/g['s'],2e-3);T=uv[i];W=np.array([[.34,.33,.33],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]);Q=np.einsum('sk,tkc->tsc',W,T);K=im[np.clip((Q[...,1]*1024).astype(int),0,1023),np.clip((Q[...,0]*1024).astype(int),0,1023)]<3;bad=np.where((r>4*np.median(r))&(L>.004)&(K.sum(1)>=3))[0]
    P,N,U=[p],[n],[u];m=len(p);C=im[np.clip((uv[:,1]*1024).astype(int),0,1023),np.clip((uv[:,0]*1024).astype(int),0,1023)]
    for b in bad:
        v=i[b];q=v[np.argsort(C[v])[1]];
        if C[q]<6:q=v[np.argmax(C[v])]
        if m+3>65535:break
        P.append(p[v]);N.append(n[v]);U.append(np.repeat(u[q][None],3,0));i[b]=[m,m+1,m+2];m+=3
    p,n,u=map(np.concatenate,(P,N,U));o,inv=np.unique(np.hstack([p,n,u.astype(int)]),axis=0,return_inverse=True);us=np.unique(inv[i]);mp=np.full(len(o),-1);mp[us]=range(len(us));o=o[us]
    g.update(p=E(o[:,:3].astype('<i2')),n=E(o[:,3:7].astype('i1')),u=E(o[:,7:].astype('<u2')),i=E(mp[inv[i]].astype('<u2')));print(k,len(i),'pis',len(bad),'təpə',len(o))
json.dump(d,open(f,'w'),separators=(',',':'))
