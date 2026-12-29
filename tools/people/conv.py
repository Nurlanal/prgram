"""Sketchfab xarakterləri → oyunun 22 sümüklü skeleti. python3 -I conv.py <cyb qovluğu> <zombi> <iş qovluğu> <usd-core> <zombi_1> <zombi qadın>
hero: "Cyberpunk character" — 4d_Bob, CC BY 4.0; z4: "Zombie" — pxltiger; z5: "Zombie" — DJMaesen; z6: "Zombie Woman" — samsikua (hamısı CC BY 4.0)"""
import sys,json,io,base64;sys.path.insert(0,sys.argv[4])
from pathlib import Path
from pxr import Usd,UsdGeom,UsdShade
from PIL import Image
import numpy as np
W=Path(sys.argv[3]);R=Path(__file__).resolve().parents[2];REF=json.loads((R/'assets/characters/murad.json').read_text());BN=REF['bones'];PAR=REF['par'];RJ=np.array(REF['J']);RT=np.array(REF['tail']);BI={b:i for i,b in enumerate(BN)}
def swing(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def rot(ax,deg):
    ax=ax/np.linalg.norm(ax);t=np.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def load(path):
    st=Usd.Stage.Open(path+'/scene.usdc');sk=None;M=[]
    for p in st.Traverse():
        if p.GetTypeName()=='Skeleton':sk=p;js=list(p.GetAttribute('joints').Get());J=np.array(p.GetAttribute('bindTransforms').Get())[:,3,:3]
    pr=[js.index('/'.join(j.split('/')[:-1])) if '/' in j and '/'.join(j.split('/')[:-1]) in js else -1 for j in js]
    for p in st.Traverse():
        if not p.IsA(UsdGeom.Mesh):continue
        m=UsdGeom.Mesh(p);v=np.array(m.GetPointsAttr().Get(),float);N=np.array(m.GetNormalsAttr().Get(),float);f=np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1,3);uv=UsdGeom.PrimvarsAPI(p).GetPrimvar('st0');uv=np.array(uv.Get(),float) if uv and uv.Get() is not None else np.zeros((len(v),2))
        w=np.zeros((len(v),len(js)));a=p.GetAttribute('primvars:skel:jointIndices')
        if a and a.Get() is not None:
            I=np.array(a.Get()).reshape(len(v),-1);X=np.array(p.GetAttribute('primvars:skel:jointWeights').Get()).reshape(len(v),-1);g=p.GetAttribute('primvars:skel:geomBindTransform').Get();g=np.array(g) if g is not None else np.eye(4);v=(np.c_[v,np.ones(len(v))]@g)[:,:3];N=N@np.linalg.inv(g[:3,:3]).T
            for k in range(I.shape[1]):np.add.at(w,(np.arange(len(v)),I[:,k]),X[:,k])
        else:w=None;q=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0));v=(np.c_[v,np.ones(len(v))]@q)[:,:3];N=N@np.linalg.inv(q[:3,:3]).T
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;M.append((p.GetName(),UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0].GetPrim().GetName(),v,N,uv,f,w))
    return js,J,pr,M
def img(q,quality=84):
    b=io.BytesIO();q.save(b,'WEBP',quality=quality,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def dump(nm,v,N,uv,f,w,meta):
    k=np.argsort(-w,1)[:,:4];x=np.take_along_axis(w,k,1);x/=x.sum(1,keepdims=True)+1e-9
    np.c_[v,N,uv,k,x].astype('<f4').tofile(W/f'{nm}.v');f.astype('<u4').tofile(W/f'{nm}.i');(W/f'{nm}.json').write_text(json.dumps(meta))
def retarget(nm,J,MAP,JO,scale,Ms,tex,n0,n1,extra=None):
    """MAP: mənbə oynağı→sümük; JO: sümük→mənbə yeri (sm)"""
    old=np.array([JO[b] for b in BN]);new=np.zeros_like(old);Rm=[np.eye(3)]*22;CH={'clavicle':'upperarm01','upperarm01':'lowerarm01','lowerarm01':'wrist','upperleg01':'lowerleg01','lowerleg01':'foot','foot':'toe1-1'}
    for i,b in enumerate(BN):
        p=PAR[i];new[i]=old[i] if p<0 else new[p]+Rm[p]@(old[i]-old[p]);s,_,sd=b.partition('.')
        if sd and s in CH:c=BI[f'{CH[s]}.{sd}'];Rm[i]=swing(old[c]-old[i],RJ[c]-RJ[i])
        elif s=='wrist':Rm[i]=swing(JO['mid.'+sd]-old[i],RT[i]-RJ[i])
        elif s.startswith('toe'):Rm[i]=np.eye(3)
    V,NN,U,F,WW=[],[],[],[],[];o=0
    for v,N,uv,f,w in Ms:
        bw=np.zeros((len(v),22));
        for j in range(w.shape[1]):bw[:,MAP[j]]+=w[:,j]
        bw/=bw.sum(1,keepdims=True)+1e-9;vv=np.zeros_like(v);nn=np.zeros_like(v)
        for i in range(22):
            q=bw[:,i:i+1]
            if q.any():vv+=q*((v-old[i])@Rm[i].T+new[i]);nn+=q*(N@Rm[i].T)
        V.append(vv);NN.append(nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-9));U.append(uv);F.append(f+o);WW.append(bw);o+=len(v)
    V=np.concatenate(V);y0=V[:,1].min();V[:,1]-=y0;new[:,1]-=y0;V*=scale;new*=scale;tail=new+(RT-RJ)
    print(nm,'təpə',len(V),'üçb.',sum(map(len,F)),V.min(0).round(2),V.max(0).round(2))
    dump(nm,V,np.concatenate(NN),np.concatenate(U),np.concatenate(F),np.concatenate(WW),dict(name=nm,bones=BN,par=PAR,J=new.round(4).tolist(),tail=tail.round(4).tolist(),t0=n0,t1=n1,**tex))
def flipg(m):r,g,b=m.convert('RGB').split();return Image.merge('RGB',(r,g.point(lambda v:255-v),b))
sides=lambda d,m:{f'{k}.{s}':m[v[i]] for k,v in d.items() for i,s in enumerate('LR')}
# ---- ana xarakter ----
D=sys.argv[1];js,J,pr,Ms=load(D);o=lambda k,s,md='RGB':Image.open(f'{D}/0/{k}.jpg').convert(md).resize((s,s),Image.LANCZOS)
def two(a,b,s):q=Image.new('RGB',(2*s,s));q.paste(a,(0,0));q.paste(b,(s,0));return q
orm=lambda n,r,s:Image.merge('RGB',[o(n+'_metallicRoughness_occl',s,'L'),o(n+'_metallicRoughness_'+r,s,'L'),o(n+'_metallicRoughness_metal',s,'L')])
lift=lambda m:m.point(lambda v:min(255,int(255*(v/255)**.86*1.12)))
HT=dict(tex=img(two(lift(o('material_3_baseColor',1024)),lift(o('material_baseColor',1024)),1024),86),nrm=img(flipg(two(o('material_3_normal',512),o('CPP_Glasses_normal',512),512))),orm=img(two(orm('material_3','rough',512),orm('material','rough_scale1',512),512),80))
P=[];
for n,mt,v,N,uv,f,w in Ms:
    if mt=='EyeTransparent':continue
    if w is None:v=v*[-1,1,-1]/1.678;N=N*[-1,1,-1];w=np.zeros((len(v),len(js)));w[:,5]=1
    u=uv%1.0 if uv.max()>1.01 else uv;u=np.c_[u[:,0]*.5+(.5 if mt!='material_3' else 0),1-u[:,1]]
    if mt=='CPP_Glasses':u[:]=[.5+.5*.35,.12]  # tünd şüşə: atlasın qara sahəsi
    P.append((v,N,u,f,w))
MAP=[0]*len(js)
for j in range(len(js)):
    MAP[j]=BI[{0:'root',1:'root',2:'spine03',3:'spine01',4:'neck01',5:'head',6:'head',7:'head',8:'clavicle.R',9:'upperarm01.R',10:'lowerarm01.R',27:'clavicle.L',28:'upperarm01.L',29:'lowerarm01.L',46:'lowerarm01.L',47:'upperleg01.L',48:'lowerleg01.L',49:'foot.L',50:'toe1-1.L',51:'upperleg01.R',52:'lowerleg01.R',53:'foot.R',54:'toe1-1.R'}.get(j,'wrist.R' if j<27 else 'wrist.L')]
JO={'root':J[0],'spine03':J[2],'spine01':J[3]+[0,7,0],'neck01':J[4],'head':J[5],'jaw':J[5]+[0,.7,1.7],'mid.L':J[37],'mid.R':J[21]};JO.update(sides({'clavicle':(27,8),'upperarm01':(28,9),'lowerarm01':(29,10),'wrist':(30,11),'upperleg01':(47,51),'lowerleg01':(48,52),'foot':(49,53),'toe1-1':(50,54)},J))
retarget('hero',J,MAP,JO,.0099,P,HT,11000,3200)
# ---- qollar: barmaqlar bükülür, sərt mesh kimi saxlanır ----
def hand(nm,sd,curl,thumb):
    wr,el,fing,th=(30,29,[(43,44,45),(40,41,42),(37,38,39),(34,35,36)],(31,32,33)) if sd=='L' else (11,10,[(15,16,17),(18,19,20),(21,22,23),(24,25,26)],(12,13,14))
    d=J[wr]-J[el];d/=np.linalg.norm(d);n=np.cross(J[fing[0][0]]-J[wr],J[fing[3][0]]-J[wr]);n/=np.linalg.norm(n);n=-n if sd=='R' else n # n: ovuc tərəf
    ax=J[fing[3][0]]-J[fing[0][0]];ax/=np.linalg.norm(ax);fd=J[fing[1][0]]-J[wr]
    if np.cross(ax,fd)@n<0:ax=-ax
    A={}
    for q,ch in enumerate(fing):
        Rr=np.eye(3);p=J[ch[0]].copy()
        for i,j in enumerate(ch):
            if i:p=p+Rr@(J[j]-J[ch[i-1]])
            Rr=rot(ax,curl[i]+q*2)@Rr;A[j]=(Rr,p)
    Rr=np.eye(3);p=J[th[0]].copy();tx=np.cross(J[th[1]]-J[th[0]],n)
    for i,j in enumerate(th):
        if i:p=p+Rr@(J[j]-J[th[i-1]])
        Rr=rot(tx,thumb[i])@Rr;A[j]=(Rr,p)
    arm=set([wr,el,28 if sd=='L' else 9]+([46] if sd=='L' else [])+[j for c in fing+[th] for j in c]);V,NN,U,F=[],[],[],[];o_=0
    for v,N,u,f,w in P:
        s=w[:,sorted(arm)].sum(1);t=(v-J[wr])@d;ok=(s[f]>.6).all(1)&(t[f]>-29).all(1)
        if not ok.any():continue
        vv=np.zeros_like(v);nn=np.zeros_like(v);rest=1-w[:,list(A)].sum(1,keepdims=True);vv+=rest*v;nn+=rest*N
        for j,(Rj,pj) in A.items():
            q=w[:,j:j+1]
            if q.any():vv+=q*((v-J[j])@Rj.T+pj);nn+=q*(N@Rj.T)
        V.append(vv);NN.append(nn);U.append(u);F.append(f[ok]+o_);o_+=len(v)
    V=np.concatenate(V);NN=np.concatenate(NN);side=np.cross(d,-n);side/=np.linalg.norm(side);up=np.cross(side,d);Q=np.stack([side,up,-d]);c=(J[wr]+J[fing[1][0]])/2;X=(V-c)@Q.T*.0099;NN=NN@Q.T;NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9;F=np.concatenate(F)
    k=np.unique(F);print(nm,len(F),X[k].min(0).round(3),X[k].max(0).round(3));dump(nm,X,NN,np.concatenate(U),F,np.tile(np.eye(22)[0],(len(X),1)),dict(t0=4200))
hand('gripR','R',(56,66,44),(24,24,18));hand('foreL','L',(46,54,34),(6,8,8));hand('fistL','L',(60,70,46),(28,32,26))
# ---- zombi ----
D=sys.argv[2];js,J,pr,Ms=load(D);q=lambda k,md='RGB':Image.open(f'{D}/0/Zombie_{k}.jpg').convert(md);S=min(1024,q('baseColor').size[0]);r=lambda m,s:m.resize((s,s),Image.LANCZOS)
em=np.array(r(q('emissive'),S)).astype(int);bc=np.array(r(q('baseColor'),S)).astype(int);bc=np.clip((255*(bc/255)**.8*1.1),0,255).astype(int)
ZT=dict(tex=img(Image.fromarray(np.clip(bc+em,0,255).astype('u1')),86),nrm=img(flipg(r(q('normal'),512))),orm=img(Image.merge('RGB',[r(q('metallicRoughness_occl','L'),512),r(q('metallicRoughness_rough','L'),512),Image.new('L',(512,512),0)]),80))
MAP=[0]*len(js)
for j in range(len(js)):MAP[j]=BI[{0:'root',1:'upperleg01.R',2:'lowerleg01.R',3:'foot.R',4:'toe1-1.R',5:'root',6:'spine03',7:'spine01',8:'neck01',9:'head',10:'jaw',11:'head',12:'head',13:'head',14:'head',15:'clavicle.R',16:'upperarm01.R',17:'lowerarm01.R',33:'clavicle.L',34:'upperarm01.L',35:'lowerarm01.L',51:'upperleg01.L',52:'lowerleg01.L',53:'foot.L',54:'toe1-1.L'}.get(j,'wrist.R' if j<33 else 'wrist.L')]
JO={'root':J[0],'spine03':np.array([0,113,-1.]),'spine01':np.array([0,131,-4.]),'neck01':J[8],'head':J[9],'jaw':J[10],'mid.L':J[42],'mid.R':J[24]};JO.update(sides({'clavicle':(33,15),'upperarm01':(34,16),'lowerarm01':(35,17),'wrist':(36,18),'upperleg01':(51,1),'lowerleg01':(52,2),'foot':(53,3),'toe1-1':(54,4)},J))
retarget('z4',J,MAP,JO,.0099,[(v,N,np.c_[uv[:,0],1-uv[:,1]],f,w) for _,_,v,N,uv,f,w in Ms],ZT,4824,1900)
# ---- zombi 1 (DJMaesen) ----
D=sys.argv[5];js,J,pr,Ms=load(D);g=lambda f,s:Image.open(f'{D}/0/{f}.jpg').convert('RGB').resize((s,s),Image.LANCZOS)
MAP=[0]*len(js)
for j in range(len(js)):MAP[j]=BI[{0:'root',1:'upperleg01.L',2:'lowerleg01.L',3:'foot.L',4:'toe1-1.L',5:'toe1-1.L',6:'upperleg01.R',7:'lowerleg01.R',8:'foot.R',9:'toe1-1.R',10:'toe1-1.R',11:'spine03',12:'spine01',13:'clavicle.L',14:'upperarm01.L',15:'lowerarm01.L',37:'clavicle.R',38:'upperarm01.R',39:'lowerarm01.R',61:'neck01',65:'jaw',66:'jaw'}.get(j,'head' if j>60 else 'wrist.L' if j<37 else 'wrist.R')]
JO={'root':J[0],'spine03':J[11],'spine01':J[12],'neck01':J[61],'head':J[62],'jaw':J[65],'mid.L':J[25],'mid.R':J[49]};JO.update(sides({'clavicle':(13,37),'upperarm01':(14,38),'lowerarm01':(15,39),'wrist':(16,40),'upperleg01':(1,6),'lowerleg01':(2,7),'foot':(3,8),'toe1-1':(4,9)},J))
retarget('z5',J,MAP,JO,.0092,[(v,N,np.c_[uv[:,0],1-uv[:,1]],f,w) for _,_,v,N,uv,f,w in Ms],dict(tex=img(g('zombie1_diffuse',1024).point(lambda v:int(v*.92)),84),nrm=img(flipg(g('zombie1_normal',512)))),7000,1900)
# ---- zombi qadın (samsikua): skeletsizdir, oynaqlar ölçü ilə, çəkilər zonalarla ----
D=sys.argv[6];Ms=[];st=Usd.Stage.Open(D+'/scene.usdc');ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
JO={'root':[0,163,0],'spine03':[0,188,-1],'spine01':[0,215,-2],'neck01':[0,254,-7],'head':[0,268,-3],'jaw':[0,269,1]}
for s_,sd in((1,'L'),(-1,'R')):
    for b,q in{'clavicle':(5,246,-6),'upperarm01':(25,244,-9),'lowerarm01':(63,243,-10),'wrist':(104,242,-9),'mid':(122,240,-9),'upperleg01':(13,158,0),'lowerleg01':(13,88,-5),'foot':(14,13,-13),'toe1-1':(16,4,8)}.items():JO[f'{b}.{sd}']=[q[0]*s_,q[1],q[2]]
JO={k:np.array(v,float) for k,v in JO.items()}
for p in st.Traverse():
    if not p.IsA(UsdGeom.Mesh):continue
    m=UsdGeom.Mesh(p);q=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0));v=np.array(m.GetPointsAttr().Get());v=(np.c_[v,np.ones(len(v))]@q)[:,:3];N=np.array(m.GetNormalsAttr().Get())@np.linalg.inv(q[:3,:3]).T;uv=np.array(UsdGeom.PrimvarsAPI(p).GetPrimvar('st0').Get(),float);f=np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1,3)
    uv=np.c_[uv[:,0]*.5,1-uv[:,1]] if not Ms else np.c_[.5+uv[:,0],.5-2*uv[:,1]]
    x,y,z=np.abs(v[:,0]),v[:,1],v[:,2];w=np.zeros((len(v),22));Lf=v[:,0]>=0;arm=ss(17,33,x)*ss(219,233,y);leg=(1-ss(146,170,y));T=(1-arm)*(1-leg)
    a,b,c,d=ss(170,200,y),ss(198,222,y),ss(248,259,y),ss(262,273,y)*ss(-14,-4,z+(y-262)*.6)
    w[:,0]=T*(1-a);w[:,1]=T*a*(1-b);w[:,2]=T*a*b*(1-c);w[:,3]=T*a*b*c*(1-d);w[:,4]=T*a*b*c*d
    e,h=ss(56,70,x),ss(99,109,x);k,n,t=1-ss(80,97,y),1-ss(8,19,y),ss(2,10,z)*(1-ss(8,16,y));mid=ss(-5,5,v[:,0])
    for sd,g_,lg in(('L',Lf,mid),('R',~Lf,1-mid)):
        A=arm*g_;w[:,BI['upperarm01.'+sd]]+=A*(1-e);w[:,BI['lowerarm01.'+sd]]+=A*e*(1-h);w[:,BI['wrist.'+sd]]+=A*e*h
        B_=leg*lg;w[:,BI['upperleg01.'+sd]]+=B_*(1-k);w[:,BI['lowerleg01.'+sd]]+=B_*k*(1-n);w[:,BI['foot.'+sd]]+=B_*k*n*(1-t);w[:,BI['toe1-1.'+sd]]+=B_*k*n*t
    Ms.append((v,N,uv,f,w))
o=lambda i,k:Image.open(f'{D}/0/PackedMaterial{i}_{k}.jpg').convert('RGB')
def at(k,s,bg):q=Image.new('RGB',(2*s,s),bg);q.paste(o(0,k).resize((s,s),Image.LANCZOS),(0,0));q.paste(o(1,k).crop((0,1536,1024,2048)).resize((s,s//2),Image.LANCZOS),(s,0));return q
retarget('z6',None,list(range(22)),JO,.00575,Ms,dict(tex=img(at('diffuse',1024,(60,56,50)).point(lambda v:int(v*.78)),84),nrm=img(flipg(at('normal',512,(128,128,255))))),8200,2000)
if len(sys.argv)<9:sys.exit()
# ==== yalnız şəxsi tərtib (assets/private): z7 — kaskalı fəhlə (skeletsiz, mənbə/lisenziya məlum deyil), z8 — "Zombie", David Glynch (Sketchfab Standard) ====
sys.path.insert(0,str(R/'tools/extra'));from glb import load as gload
_,O,im=gload(sys.argv[7]);_,v,N,uv,f,_=O[0];X=lambda a,b,c:np.array([a,b,c],float)
if N is None:
    N=np.zeros_like(v);q=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);[np.add.at(N,f[:,j],q) for j in range(3)];_,a,b=np.unique(v.round(5),axis=0,return_index=True,return_inverse=True);S_=np.zeros((len(a),3));np.add.at(S_,b.ravel(),N);N=S_[b.ravel()]
N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
JO={'root':X(0,-.08,-.06),'spine03':X(0,.10,-.05),'spine01':X(0,.33,-.06),'neck01':X(0,.60,-.05),'head':X(0,.69,-.02),'jaw':X(0,.68,.03)}
for s_,sd in((1,'L'),(-1,'R')):
    for b,q in{'clavicle':(.07,.55,-.05),'upperarm01':(.29,.52,-.07),'lowerarm01':(.44,.25,-.04),'wrist':(.51,-.04,.12),'mid':(.51,-.19,.17),'upperleg01':(.15,-.14,-.07),'lowerleg01':(.20,-.50,-.06),'foot':(.24,-.84,-.10),'toe1-1':(.25,-.95,.08)}.items():JO[f'{b}.{sd}']=X(q[0]*s_,q[1],q[2])
x,y,z=np.abs(v[:,0]),v[:,1],v[:,2];w=np.zeros((len(v),22));L_=v[:,0]>=0
bd=np.interp(y,[.30,.42,.62],[.378,.335,.225]);wd=np.interp(y,[.2,.5],[.022,.07]);arm=ss(bd-wd,bd+wd,x)*(1-ss(.60,.68,y))*ss(-.34,-.30,y);leg=1-ss(-.32,-.04,y);leg*=1-arm;T=(1-arm)*(1-leg)
a,b,c,d=ss(-.02,.18,y),ss(.22,.44,y),ss(.54,.64,y)*(1-ss(.16,.22,x)),ss(.64,.72,y);w[:,0]=T*(1-a);w[:,1]=T*a*(1-b);w[:,2]=T*a*b*(1-c);w[:,3]=T*a*b*c*(1-d);w[:,4]=T*a*b*c*d
e,h=1-ss(.17,.33,y),1-ss(-.08,.0,y);k,n,t=1-ss(-.60,-.42,y),1-ss(-.86,-.76,y),ss(.02,.10,z)*(1-ss(-.86,-.8,y));mid=ss(-.03,.03,v[:,0])
for sd,g_,lg in(('L',L_,mid),('R',~L_,1-mid)):
    A=arm*g_;w[:,BI['upperarm01.'+sd]]+=A*(1-e);w[:,BI['lowerarm01.'+sd]]+=A*e*(1-h);w[:,BI['wrist.'+sd]]+=A*e*h
    B_=leg*lg;w[:,BI['upperleg01.'+sd]]+=B_*(1-k);w[:,BI['lowerleg01.'+sd]]+=B_*k*(1-n);w[:,BI['foot.'+sd]]+=B_*k*n*(1-t);w[:,BI['toe1-1.'+sd]]+=B_*k*n*t
g=lambda i,s:im(i).convert('RGB').resize((s,s),Image.LANCZOS)
retarget('z7',None,list(range(22)),JO,.93,[(v,N,uv,f,w)],dict(tex=img(g(0,1024).point(lambda q:int(q*.86)),72),nrm=img(g(2,512),70)),7600,2000)
D=sys.argv[8];js,J,pr,Ms=load(D);MAP=[0]*len(js);jn=lambda j:BI[{0:'root',1:'root',2:'spine03',3:'spine01',4:'neck01',5:'head',6:'head',7:'clavicle.L',8:'upperarm01.L',9:'lowerarm01.L',31:'clavicle.R',32:'upperarm01.R',33:'lowerarm01.R',55:'upperleg01.L',56:'lowerleg01.L',57:'foot.L',58:'toe1-1.L',59:'toe1-1.L',60:'upperleg01.R',61:'lowerleg01.R',62:'foot.R',63:'toe1-1.R',64:'toe1-1.R'}.get(j,'wrist.L' if j<31 else 'wrist.R')]
MAP=[jn(j) for j in range(len(js))];JO={'root':J[0],'spine03':J[2],'spine01':J[3],'neck01':J[4],'head':J[5],'jaw':J[5]+[0,.0,.12],'mid.L':J[19],'mid.R':J[43]};JO.update(sides({'clavicle':(7,31),'upperarm01':(8,32),'lowerarm01':(9,33),'wrist':(10,34),'upperleg01':(55,60),'lowerleg01':(56,61),'foot':(57,62),'toe1-1':(58,63)},J))
V=np.concatenate([m[2] for m in Ms]);retarget('z8',J,MAP,JO,1.80/np.ptp(V[:,1]),[(v,N,np.c_[uv[:,0],1-uv[:,1]],f,w) for _,_,v,N,uv,f,w in Ms],dict(tex=img(Image.open(D+'/0/deadman_baseColor.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS).point(lambda q:int(q*.8)),70)),7000,1900)
