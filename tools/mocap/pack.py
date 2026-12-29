"""CMU mocap (BVH) → assets/anim/mocap.json. İstifadə: pack.py <cmu-mocap/data>
Hər klip 30 k/s, oynaqların MODEL məkanında dönmələri (int16 kvaternion), istiqamət +z-ə çevrilib,
dövri kliplər ən oxşar iki kadr arasında kəsilib və tikişi əridilib."""
import sys,json,base64,numpy as np
from pathlib import Path
from bvh import fk
D=Path(sys.argv[1]);OUT=Path(__file__).resolve().parents[2]/'assets/anim/mocap.json';U=.056444
J=['Hips','LowerBack','Spine1','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot']
CH={5:'LeftForeArm',6:'LeftHand',7:'LeftHandIndex1',8:'RightForeArm',9:'RightHand',10:'RightHandIndex1',11:'LeftLeg',12:'LeftFoot',13:'LeftToeBase',14:'RightLeg',15:'RightFoot',16:'RightToeBase'}
# ad, fayl, pəncərə, dövr uzunluğu (0 = dövrsüz)
C=[('w0','120_22',80,300,(60,150)),('w1','91_25',170,700,(60,150)),('w2','91_24',180,860,(60,150)),('w3','104_41',95,340,(50,130)),
   ('r0','16_35',2,40,(18,30)),('r1','02_03',2,43,(18,30)),('r2','35_17',2,41,(18,28)),('r3','09_01',2,36,(18,28)),
   ('i0','137_32',420,1000,(90,170)),('i1','120_22',6,60,(24,44)),('a0','56_02',772,812,0),('a1','56_03',364,396,0),
   ('c0','133_01',134,228,(22,50)),('c1','111_03',130,330,(44,110)),
   ('s0','14_32',102,152,(24,48)),('s1','113_15',92,128,(16,34)),('f0','114_16',240,430,(50,90)),('l0','113_08',150,246,(40,90)),('b0','23_03',47,124,(36,70)),('d0','13_09',22,106,0),('e0','79_15',36,184,(50,90)),('p0','111_17',22,86,0)]
def quat(R):
    q=np.empty(R.shape[:-2]+(4,));m=R;t=np.trace(m,axis1=-2,axis2=-1)
    c=np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],1-m[...,0,0]+m[...,1,1]-m[...,2,2],1-m[...,0,0]-m[...,1,1]+m[...,2,2],1+t],-1);k=c.argmax(-1)
    a=m[...,2,1]-m[...,1,2];b=m[...,0,2]-m[...,2,0];d=m[...,1,0]-m[...,0,1];e=m[...,0,1]+m[...,1,0];f=m[...,0,2]+m[...,2,0];g=m[...,1,2]+m[...,2,1]
    V=np.stack([np.stack([c[...,0],e,f,a],-1),np.stack([e,c[...,1],g,b],-1),np.stack([f,g,c[...,2],d],-1),np.stack([a,b,d,c[...,3]],-1)],-2)
    q=np.take_along_axis(V,k[...,None,None].repeat(4,-1),-2)[...,0,:];return q/np.linalg.norm(q,axis=-1,keepdims=True)
def cont(q):
    for i in range(1,len(q)): s=np.sign((q[i]*q[i-1]).sum(-1,keepdims=True));s[s==0]=1;q[i]*=s
    return q
blob=b'';clips=[];rd=None
for nm,f,a,b,per in C:
    n,p,W,P,rest=fk(D/f'{int(f.split("_")[0]):03d}/{f}.bvh');ix=[n.index(j) for j in J];b=min(b,len(P)-1);sw=0
    if rd is None: rd={k:[round(float(v),4) for v in (lambda d:d/np.linalg.norm(d))(rest[n.index(c)]-rest[n.index(J[k])])] for k,c in CH.items()}
    leg=np.linalg.norm(rest[n.index('LeftLeg')]-rest[n.index('LeftUpLeg')])+np.linalg.norm(rest[n.index('LeftFoot')]-rest[n.index('LeftLeg')])
    ft=[n.index(j) for j in('LeftFoot','RightFoot')];kp=[n.index(j) for j in('LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','Head','LeftForeArm','RightForeArm')]
    if per:
        def feat(i):
            h=P[i,0];R=W[i,0];y=np.arctan2(R[0,2],R[2,2]);c,s=np.cos(-y),np.sin(-y);Y=np.array([[c,0,s],[0,1,0],[-s,0,c]])
            v=(P[min(i+1,len(P)-1),kp]-P[i-1,kp])*2.2;v[:]-=0;return np.concatenate([((P[i,kp]-h)@Y.T).ravel(),(v@Y.T).ravel(),[h[1]*2]])
        F=np.array([feat(i) for i in range(a-1,b+1)]);best=(1e9,);k0=min(5,a-1)
        for s in range(a,b-per[0]):
            for L in range(per[0],min(per[1],b-s)+1):
                e=np.linalg.norm(F[s-a+1]-F[s+L-a+1])
                if e<best[0]: best=(e,s,L)
        e,s,L=best;a,b=s,s+L
        k=min(8,a-1)
    h=P[a:b,0].copy();dsp=(P[b,0]-P[a,0]) if per else P[b-1,0]-P[a,0];dsp[1]=0;dist=np.linalg.norm(dsp)
    mv=per and nm[0] in'wrc'
    y=np.arctan2(dsp[0],dsp[2]) if mv else np.arctan2(W[a:b,0,0,2].mean(),W[a:b,0,2,2].mean())
    c,s_=np.cos(-y),np.sin(-y);Y=np.array([[c,0,s_],[0,1,0],[-s_,0,c]])
    q=cont(quat(Y@W[a:b][:,ix]));T=(P[a:b,0]-P[a,0])@Y.T
    N=b-a
    # mövqe: xətti irəliləmə çıxılır, yırğalanma qalır
    lin=np.arange(N)[:,None]/N*(np.array([0,0,dist]) if mv else np.zeros(3));X=(T-lin);X[:,1]=P[a:b,0,1];am=P[a:b][:,ft,1].min(1)
    if per:   # tikiş: son k kadr başlanğıcdan əvvəlki kadrlara əriyir
        pq=quat(Y@W[a-k:a][:,ix]);pT=(P[a-k:a,0]-P[a,0])@Y.T;pT=pT-(np.arange(-k,0)[:,None]/N*(np.array([0,0,dist]) if mv else 0));pT[:,1]=P[a-k:a,0,1];pa=P[a-k:a][:,ft,1].min(1)
        for i in range(k):
            w=(i+1)/(k+1);w=w*w*(3-2*w);j=N-k+i;d=np.sign((q[j]*pq[i]).sum(-1,keepdims=True));z=q[j]*(1-w)+pq[i]*d*w;q[j]=z/np.linalg.norm(z,axis=-1,keepdims=True);X[j]=X[j]*(1-w)+pT[i]*w;am[j]=am[j]*(1-w)+pa[i]*w
    X[:,[0,2]]-=X[:,[0,2]].mean(0);X/=leg;am=am/leg;am-=min(am.min(),np.percentile(am,5));xt={}
    if nm[0]=='c':  # sürünmə: dizlərin, topuqların və biləklərin yerdən hündürlüyü
        H=[]
        for j in('LeftLeg','RightLeg','LeftFoot','RightFoot','LeftHand','RightHand'):
            v=P[a:b,n.index(j),1].copy();u=P[a-k:a,n.index(j),1]
            for i in range(k): w=(i+1)/(k+1);w=w*w*(3-2*w);v[N-k+i]=v[N-k+i]*(1-w)+u[i]*w
            v/=leg;H.append(np.maximum(0,v-np.percentile(v,8)))
        xt=dict(h=[[round(float(x),3) for x in r] for r in np.array(H).T]);print('  kök',X[:,1].min(),X[:,1].max())
    pos=np.concatenate([X,am[:,None]],1)
    if not np.isfinite(pos).all(): raise SystemExit(nm)
    blob+=(np.clip(q,-1,1)*32767).round().astype('<i2').tobytes()+(np.clip(pos,-7.9,7.9)*4096).round().astype('<i2').tobytes()
    clips.append(dict(n=nm,f=N,d=round(dist/leg,3) if mv else 0,loop=1 if per else 0,**xt));print(nm,f,a,b,N,'xəta',round(best[0],2) if per else '-', 'sürət %.2f m/s'%(dist*U/(N/30)))
OUT.parent.mkdir(exist_ok=True);OUT.write_text(json.dumps(dict(clips=clips,rd=rd,bin=base64.b64encode(blob).decode())));print(OUT.stat().st_size//1024,'KB')
