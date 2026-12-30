"""Hərbi forma (istifadəçinin faylı, lisenziya göstərilməyib → yalnız assets/private). Skeletsizdir: oynaqlar ölçü ilə, qollar səth məsafəsi ilə ayrılır.
python3 -I forma.py <glb> <iş> <istinad murad.json>; sonra pack.mjs"""
import sys
from pathlib import Path
exec((Path(__file__).resolve().parent/'suits.py').read_text().split('def pic(')[0])
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
p=j['meshes'][0]['primitives'][0];a=p['attributes'];v=acc(a['POSITION']).astype(float);N=acc(a['NORMAL']).astype(float);u=acc(a['TEXCOORD_0']).astype(float);f=acc(p['indices']).ravel().astype(int).reshape(-1,3)
X=lambda *q:np.array(q,float)
JO={'root':X(0,.92,-.01),'spine03':X(0,1.02,-.02),'spine01':X(0,1.18,-.03),'neck01':X(0,1.46,-.01),'head':X(0,1.53,.01),'jaw':X(0,1.54,.06)}
for s_,sd in((1,'L'),(-1,'R')):
    for b,q in{'clavicle':(.05,1.42,-.02),'upperarm01':(.175,1.39,-.03),'lowerarm01':(.285,1.13,-.015),'wrist':(.365,.94,.055),'mid':(.375,.85,.09),'upperleg01':(.10,.90,0),'lowerleg01':(.14,.49,.03),'foot':(.19,.12,-.01),'toe1-1':(.205,.04,.11)}.items():JO[f'{b}.{sd}']=X(q[0]*s_,q[1],q[2])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
x,y,z=v.T;_,id_=np.unique(v.round(4),axis=0,return_inverse=True);id_=id_.ravel();n=id_.max()+1;P=np.zeros((n,3));P[id_]=v
# qol ilə gövdə arasındakı sərhəd (hündürlüyə görə x): modeldə əlcək bel cibinə yapışıqdır, sərhədi kəsən üzlər atılır
xb=lambda q:np.interp(q[:,1],[1.0,1.1,1.2,1.3],[.280,.258,.226,.196]);out=(np.abs(x)>xb(v))&(y>.66);low=y<1.24
cut=(out[f].any(1)&~out[f].all(1))&low[f].all(1);print('kəsilən üz',cut.sum(),'sol',(cut&(x[f].mean(1)>0)).sum());f=f[~cut]
e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=id_[e];d=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)+1e-6;Gm=csr_matrix((d,(e[:,0],e[:,1])),shape=(n,n))
w=np.zeros((len(v),22));arm={}
for s_,sd in((1,'L'),(-1,'R')):
    h=np.where((P[:,0]*s_>.33)&(P[:,1]<.86)&(P[:,1]>.7))[0];g=dijkstra(Gm,directed=False,indices=h,min_only=True)[id_]
    sh=JO['upperarm01.'+sd];near=np.linalg.norm(v-sh,axis=1)<.12;D=np.median(g[near]);print(sd,'əl təpələri',len(h),'çiyin məsafəsi',round(D,3),'əlaqəsiz',np.isinf(g).sum())
    # qol: ələ səth üzrə yaxın VƏ çiyin xəttindən kənarda
    A,Bq=JO['upperarm01.'+sd],JO['lowerarm01.'+sd];t=(v-A)@(Bq-A)/((Bq-A)@(Bq-A));lat=np.where(np.isinf(g),0,1-ss(D-.03,D+.10,g))
    arm[sd]=np.where(low&(y<1.18),out*1.,lat*ss(-.28,.16,t))*(x*s_>.05)
mid=ss(-.02,.02,x);AR=arm['L']+arm['R'];leg=(1-ss(.76,.97,y))*(1-AR);T=(1-AR)*(1-leg)
a_,b_,c_,d_=ss(.94,1.08,y),ss(1.08,1.24,y),ss(1.43,1.49,y)*(1-ss(.13,.18,abs(x))),ss(1.485,1.535,y)
w[:,0]=T*(1-a_);w[:,1]=T*a_*(1-b_);w[:,2]=T*a_*b_*(1-c_);w[:,3]=T*a_*b_*c_*(1-d_);w[:,4]=T*a_*b_*c_*d_
for s_,sd,lg in((1,'L',mid),(-1,'R',1-mid)):
    A,E,Wr=JO['upperarm01.'+sd],JO['lowerarm01.'+sd],JO['wrist.'+sd];up=(E-A)/np.linalg.norm(E-A);lo=(Wr-E)/np.linalg.norm(Wr-E);q=up+lo;q/=np.linalg.norm(q)
    el=ss(-.055,.055,(v-E)@q);wr=ss(-.025,.025,(v-Wr)@lo);Q=arm[sd]
    w[:,BI['upperarm01.'+sd]]+=Q*(1-el);w[:,BI['lowerarm01.'+sd]]+=Q*el*(1-wr);w[:,BI['wrist.'+sd]]+=Q*el*wr
    k=1-ss(.42,.56,y);n_=1-ss(.09,.17,y);t=ss(.05,.12,z)*(1-ss(.08,.14,y));B_=leg*lg
    w[:,BI['upperleg01.'+sd]]+=B_*(1-k);w[:,BI['lowerleg01.'+sd]]+=B_*k*(1-n_);w[:,BI['foot.'+sd]]+=B_*k*n_*(1-t);w[:,BI['toe1-1.'+sd]]+=B_*k*n_*t
q=j['bufferViews'][j['images'][0]['bufferView']];T_=Image.open(io.BytesIO(B[q.get('byteOffset',0):][:q['byteLength']])).convert('RGB').resize((1024,1024),Image.LANCZOS)
retarget('forma',None,list(range(22)),JO,1.79/np.ptp(y),[(v,N,u,f,w)],dict(tex=img(T_,80)),10500,3000)
