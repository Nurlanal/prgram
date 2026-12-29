"""Birinci şəxs əli: MakeHuman (CC0) bədənindən sağ əl → əlcək, 16 sümüklü (bilək + 5 barmaq × 3).
Run: cd tools && python3 -W ignore hands.py  → ../assets/characters/hand.json  (data: chars.py ilə eyni)"""
import sys;sys.argv=['chars.py','none']
from chars import *
V=body(mac('male','young','max','average'));sd='R'
wr=joint(V,bhead['wrist.R']);el=joint(V,bhead['lowerarm01.R']);d=(wr-el)/np.linalg.norm(wr-el);i1=joint(V,bhead['finger2-1.R']);p1=joint(V,bhead['finger5-1.R']);m3=joint(V,bhead['finger3-1.R'])
n=-np.cross(i1-wr,p1-wr);n/=np.linalg.norm(n);fd=(m3-wr)/np.linalg.norm(m3-wr);side=np.cross(fd,-n);side/=np.linalg.norm(side);up=np.cross(side,fd);R_=np.stack([side,up,-fd]);c=(wr+m3)/2
hand_=sum(W[:,i] for i,b in enumerate(bones) if b.endswith('.R') and b.startswith(('lowerarm','wrist','finger','metacarpal')))
t=(V-wr)@d;f=(hand_[BF]>.55).all(1)&(t[BF]>-.75).all(1);F=BF[f]
# əlcək: dırnaq və qırışlar hamarlanır, səth 2.5 mm qalınlaşır
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1),axis=0);X=V.copy()
for k in range(5):
    S=np.zeros_like(X);C=np.zeros(NV)
    for a,b in((0,1),(1,0)):np.add.at(S,E[:,a],X[E[:,b]]);np.add.at(C,E[:,a],1)
    m=C>0;L=S[m]/C[m,None]-X[m];X[m]+=(.5 if k%2==0 else -.42)*L
Tn=normals(X,tris(F));X=X+Tn*.026
names=['wrist']+[f'finger{q}-{k}' for q in range(1,6) for k in(1,2,3)]
def own(b):
    b=b[:-2]
    return names.index(b) if b in names else 16 if b.startswith('lowerarm') else 0
w=np.zeros((NV,17))
for i,b in enumerate(bones):
    if b.endswith('.R'):w[:,own(b)]+=W[:,i]
w/=w.sum(1,keepdims=True)+1e-9
J=[wr]+[joint(V,bhead[b+'.R']) for b in names[1:]];TL=[m3]+[joint(V,btail[b+'.R']) for b in names[1:]]
ax=[[1,0,0]]
for b,h,tl in list(zip(names,J,TL))[1:]:
    q=tl-h;a=np.cross(q,n) if b[6]!='1' else np.cross(q,(p1-i1)/np.linalg.norm(p1-i1)*.7+n*.7);a=R_@a;ax.append((a/np.linalg.norm(a)).round(4).tolist())
key=F.astype(np.int64)*1000003+BFU[f];u,inv=np.unique(key.ravel(),return_inverse=True);vi=(u//1000003).astype(int);ui=(u%1000003).astype(int);T=tris(inv.reshape(F.shape))
P=((X[vi]-c)@R_.T)*.1;N=Tn[vi]@R_.T;UV=BUV[ui];k=np.argsort(-w[vi],1)[:,:4];x=np.take_along_axis(w[vi],k,1);x=np.round(x/x.sum(1,keepdims=True)*255).astype(int);x[:,0]+=255-x.sum(1)
to=lambda q:(((np.array(q)-c)@R_.T)*.1).round(4).tolist()
b=np.round(P*50000).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(UV*65535).astype('<u2').tobytes()+k.astype('u1').tobytes()+x.astype('u1').tobytes()+T.astype('<u2').tobytes()
json.dump(dict(nv=len(P),nt=len(T),J=to(J),T=to(TL),ax=ax,ad=(R_@d).round(4).tolist(),bin=base64.b64encode(b).decode()),open('../assets/characters/hand.json','w'),separators=(',',':'))
print(len(P),len(T),P.min(0),P.max(0),to(J)[0],to(TL)[4:7],R_@d);print(np.array(ax).round(2));print(UV.min(0),UV.max(0))
