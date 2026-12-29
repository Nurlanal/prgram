"""Əlavə zombilər (istifadəçinin faylları; lisenziya göstərilməyib → yalnız assets/private).
python3 -I zpack.py <Zombies.glb> <iş> <istinad murad.json> <WAW_zombie_infrantry.fbx> <tekstura qovluğu>  — sonra pack.mjs"""
import sys
from pathlib import Path
exec((Path(__file__).resolve().parent/'suits.py').read_text().split('def pic(')[0])
from PIL import ImageFilter
MX={'Hips':'root','Spine':'spine03','Spine1':'spine01','Spine2':'spine01','Neck':'neck01','Head':'head','HeadTop_End':'head','Shoulder':'clavicle','Arm':'upperarm01','ForeArm':'lowerarm01','Hand':'wrist','UpLeg':'upperleg01','Leg':'lowerleg01','Foot':'foot','ToeBase':'toe1-1','Toe_End':'toe1-1'}
def mixb(n):
    s=''
    for q in('Left','Right'):
        if n.startswith(q):s=q[0];n=n[len(q):]
    b=MX.get(n) or 'wrist';return b+('.'+s if s else '')
def img_(k):
    q=j['bufferViews'][j['images'][k]['bufferView']];return Image.open(io.BytesIO(B[q.get('byteOffset',0):][:q['byteLength']])).convert('RGB')
def go(nm,P0,MAP,parts,tex,h,ntri):
    JO={'root':(P0['LHip']+P0['RHip'])/2,'spine03':P0['spine03'],'spine01':P0['spine01'],'neck01':P0['neck01'],'head':P0['head'],'jaw':P0['jaw']};V=np.concatenate([p[0] for p in parts])
    for s in'LR':
        for k in('clavicle','upperarm01','lowerarm01','wrist','mid','upperleg01','lowerleg01','foot','toe1-1'):JO[f'{k}.{s}']=P0[f'{k}.{s}']
    lo=V[:,1].min();H_=np.ptp(V[:,1]);c=JO['root']*[1,0,1]+[0,lo,0];print(nm,V.min(0),V.max(0),{k:np.round(v,2).tolist() for k,v in JO.items() if '.R' not in k})
    retarget(nm,None,MAP,{k:x-c for k,x in JO.items()},h/H_,[(v-c,N,u,f,w) for v,N,u,f,w in parts],dict(tex=img(tex,74)),*ntri)
# ---- gəzən ölülər: hər obyekt öz skeleti ilə, T-poza (tərs bağlama matrislərindən)
def dead(nm,nodes,ims,h,dim,ntri=(5200,1800)):
    parts=[];MAP=None;C=Image.new('RGB',(1024,1024))
    C=img_(ims).resize((1024,1024),Image.LANCZOS).point(lambda t:int(t*dim))
    for nd in nodes:
        x=ND[nd];sk=j['skins'][x['skin']];JN=sk['joints'];ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float);JW=np.linalg.inv(ib);nn=[ND[i]['name'] for i in JN]
        if MAP is None:
            MAP=[BI[mixb(n)] for n in nn];P=dict(zip(nn,JW[:,3,:3]));P0={'spine03':P['Spine'],'spine01':P['Spine2'],'neck01':P['Neck'],'head':P['Head'],'jaw':P['Head']+(P['HeadTop_End']-P['Head'])*[.2,.1,1]+[0,0,np.ptp([P['HeadTop_End'][1],P['Head'][1]])*.2],'LHip':P['LeftUpLeg'],'RHip':P['RightUpLeg']}
            for s,S in(('L','Left'),('R','Right')):
                w=P[S+'Hand'];P0.update({f'clavicle.{s}':P[S+'Shoulder'],f'upperarm01.{s}':P[S+'Arm'],f'lowerarm01.{s}':P[S+'ForeArm'],f'wrist.{s}':w,f'mid.{s}':P.get(S+'HandMiddle1',w+(w-P[S+'ForeArm'])*.35),f'upperleg01.{s}':P[S+'UpLeg'],f'lowerleg01.{s}':P[S+'Leg'],f'foot.{s}':P[S+'Foot'],f'toe1-1.{s}':P[S+'ToeBase']})
        for p in j['meshes'][x['mesh']]['primitives']:
            a=p['attributes'];v=acc(a['POSITION']).astype(float);N=acc(a['NORMAL']).astype(float);I=acc(a['JOINTS_0']).astype(int);w=acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True)+1e-9;u=acc(a['TEXCOORD_0']).astype(float);f=acc(p['indices']).ravel().astype(int).reshape(-1,3)
            ww=np.zeros((len(v),len(JN)));np.add.at(ww,(np.repeat(np.arange(len(v)),4),I.ravel()),w.ravel());parts.append((v,N,u%1 if u.max()>1.01 or u.min()<-.01 else u,f,ww))
    go(nm,P0,MAP,parts,C,h,ntri)
dead('za',[242],0,1.76,.8);dead('zb',[244],1,1.74,.62);dead('zc',[246,247,248,249],2,1.78,.95);dead('zd',[251],5,1.72,.72)
# ---- köhnə hərbçilər: FBX skin klasterləri; nişanlar parça ilə örtülür
sys.argv=[sys.argv[0],sys.argv[4],sys.argv[2],sys.argv[5]];TD=sys.argv[3]
exec((Path(__file__).parent/'fbx.py').read_text().split("if __name__")[0].replace('b=open','fb=open').replace('b[','fb[').replace('ver=struct','ver=struct'))
R_=parse();g=lambda n,k:[c for c in n[2] if c[0]==k];O=[n for n in R_ if n[0]=='Objects'][0];C_=[c[1] for n in R_ if n[0]=='Connections' for c in n[2]];FN={n[1][0]:n for n in O[2] if n[1]};kid={};par={}
for c in C_:kid.setdefault(c[2],[]).append(c[1]);par.setdefault(c[1],[]).append(c[2])
CB={'j_mainroot':'root','pelvis':'root','j_spinelower':'spine03','back_low':'spine03','j_spineupper':'spine01','back_mid':'spine01','j_spine4':'spine01','j_neck':'neck01','neck':'neck01','j_head':'head','head':'head','j_jaw':'jaw','j_helmet':'head'}
def cb(n):
    n=n.split('.')[0]
    if n in CB:return CB[n]
    s='.L' if '_le' in n else '.R' if '_ri' in n else ''
    for k,b_ in(('shouldertwist','upperarm01'),('shoulderraise','clavicle'),('shoulder','upperarm01'),('clavicle','clavicle'),('elbow','lowerarm01'),('wristtwist','lowerarm01'),('wrist','wrist'),('hiptwist','upperleg01'),('hip','upperleg01'),('knee','lowerleg01'),('ankle','foot'),('ball','toe1-1')):
        if 'j_'+k in n:return b_+s
    for k in('index','mid','ring','pinky','thumb'):
        if n.startswith('j_'+k):return 'wrist'+s
    return 'jaw' if any(k in n for k in('lip_bot','chin')) else 'head'
def soldier(nm,z0,cells,tex,h,ntri=(5600,1900),skip=()):
    parts=[];JP={};names=[];ix={}
    for i,n in FN.items():
        if n[0]!='Geometry' or not g(n,'Vertices'):continue
        V=np.array(g(n,'Vertices')[0][1][0],float).reshape(-1,3);md=[p for p in par[i] if FN.get(p,[''])[0]=='Model'][0];sk=[k for k in kid.get(i,[]) if FN.get(k,[''])[0]=='Deformer'];cl=[FN[k] for s in sk for k in kid[s] if FN.get(k,[''])[0]=='Deformer'];cid=[k for s in sk for k in kid[s] if FN.get(k,[''])[0]=='Deformer']
        L=[];X=None
        for k,c in zip(cid,cl):
            TL=np.array(g(c,'TransformLink')[0][1][0]).reshape(4,4);T=np.array(g(c,'Transform')[0][1][0]).reshape(4,4);bn=[FN[q][1][1].split('\0')[0] for q in kid.get(k,[]) if FN.get(q,[''])[0]=='Model'][0];L.append((bn,TL,T@TL,g(c,'Indexes'),g(c,'Weights')))
        if not L:continue
        X=L[0][2];Q=(np.c_[V,np.ones(len(V))]@X)[:,:3]
        if abs(np.median(Q[:,FWD[1]])-z0)>SEP*.45:continue
        mats=[FN[k][1][1].split('\0')[0] for k in kid.get(md,[]) if FN.get(k,[''])[0]=='Material'];m=mats[0]
        if any(q in m for q in skip):print('buraxıldı',m);continue
        cell=next((c for k,c in cells.items() if k in m),None);print(nm,m,cell,len(V),Q.min(0).round(),Q.max(0).round())
        W_=[]
        for bn,TL,_,a,w in L:
            JP.setdefault(bn.split('.')[0],TL[3,:3])
            if bn not in ix:ix[bn]=len(names);names.append(bn)
            if a:W_.append((ix[bn],np.array(a[0][1][0]),np.array(w[0][1][0])))
        I=np.array(g(n,'PolygonVertexIndex')[0][1][0]);vi=np.where(I<0,-I-1,I);ln=g(n,'LayerElementNormal')[0];Na=np.array(g(ln,'Normals')[0][1][0],float).reshape(-1,3);mp=g(ln,'MappingInformationType')[0][1][0];ni=g(ln,'NormalsIndex');k=np.arange(len(I)) if mp=='ByPolygonVertex' else vi
        if ni:k=np.array(ni[0][1][0])[k]
        Na=Na[k]@X[:3,:3];Na/=np.linalg.norm(Na,axis=1,keepdims=True)+1e-9;lu=g(n,'LayerElementUV')[0];Ua=np.array(g(lu,'UV')[0][1][0],float).reshape(-1,2);k=np.arange(len(I));ui=g(lu,'UVIndex');Ua=Ua[np.array(ui[0][1][0])[k] if ui else k]*[1,-1]+[0,1]
        T_=[];s=0
        for e in np.nonzero(I<0)[0]:
            T_+=[(s,q,q+1) for q in range(s+1,e)];s=e+1
        if cell is None:cell=(2030,1010,8,8)
        Ua=np.clip(Ua-np.floor(Ua.mean(0)),0.002,.998);Ua=np.c_[(cell[0]+Ua[:,0]*cell[2])/2048,(cell[1]+Ua[:,1]*cell[3])/1024];parts.append((Q[vi],Na,Ua,np.array(T_),vi,len(V),W_))
    Z=[];ax=lambda v:v[:,FWD[0]]
    for v,N,u,t,vi,nv,W_ in parts:
        w=np.zeros((nv,len(names)))
        for b_,a,q in W_:w[a,b_]+=q
        w/=w.sum(1,keepdims=True)+1e-9;kq=np.round(np.c_[vi,N*20,u*4096]).astype(int);_,ii,iv=np.unique(kq,axis=0,return_index=True,return_inverse=True);t=iv.ravel()[t];Z.append((v[ii]@ROT,N[ii]@ROT,u[ii],t,w[vi[ii]]))
    P={k:v@ROT for k,v in JP.items()};top=max(p[0][:,1].max() for p in Z);P0={'spine03':P['j_spinelower'],'spine01':P['j_spineupper'],'neck01':P['j_neck'],'head':P['j_head'],'jaw':P.get('j_jaw',P['j_head']+[0,0,300]),'LHip':P['j_hip_le'],'RHip':P['j_hip_ri']}
    for s,q in(('L','le'),('R','ri')):P0.update({f'{a}.{s}':P[b_.replace('#',q)] for a,b_ in{'clavicle':'j_clavicle_#','upperarm01':'j_shoulder_#','lowerarm01':'j_elbow_#','wrist':'j_wrist_#','mid':'j_mid_#_1','upperleg01':'j_hip_#','lowerleg01':'j_knee_#','foot':'j_ankle_#','toe1-1':'j_ball_#'}.items()})
    go(nm,P0,[BI[cb(n)] for n in names],Z,tex,h,ntri)
tx=lambda f:Image.open(f'{TD}/{f}.png').convert('RGB')
def patch(im,rects,mirror=()):
    a=np.asarray(im).copy()
    for x0,y0,x1,y1 in mirror:a[y0:y1,x0:x1]=np.asarray(im)[y0:y1,1024-x1:1024-x0][:,::-1]
    im=Image.fromarray(a)
    for x0,y0,x1,y1 in rects:
        q=np.asarray(im).astype(float);t_=q[760:820,60:160];t_=np.concatenate([t_,t_[::-1]]);t_=np.concatenate([t_,t_[:,::-1]],1);src=np.tile(t_,(3,3,1))[:y1-y0,:x1-x0];im.paste(Image.fromarray(src.astype('u1')),(x0,y0))
    return im
FWD=(0,2);SEP=15000;ROT=np.array([[0,0,1],[0,1,0],[-1,0,0]],float)  # üz +x → +z
def atlas(l,dim):
    C=Image.new('RGB',(2048,1024),(26,24,22))
    for im,(x,y,w,h_) in l:C.paste(im.resize((w,h_),Image.LANCZOS),(x,y))
    return C.point(lambda t:int(t*dim))
bd=patch(tx('char_ger_honorguard_body2_c'),[(0,560,320,700),(330,900,450,1000),(660,80,770,240),(440,360,570,500),(230,340,330,410),(480,645,530,685),(728,360,775,412)],[(700,240,940,540)]);bd.save(str(W/'zebody.png'))
BC,HC,GC_,XC=(0,0,1024,1024),(1024,0,1024,512),(1024,512,512,512),(1536,512,512,512)
if __name__=='__main__':
    soldier('ze',-15000,{'linen':BC,'lthr':BC,'body':BC,'head':HC,'gear':GC_,'metal':BC},atlas([(bd,BC),(tx('char_ger_zombie_head2_c'),HC),(tx('char_ger_gear01_c'),GC_)],.95),1.77,skip=('metal','eyes'))
    soldier('zf',-75000,{'body5z':BC,'head':HC,'gear2':GC_},atlas([(tx('char_jap_impinf_body5z_1_c'),BC),(tx('char_jap_impinf2_head1z_c'),HC),(tx('char_jap_impinf_gear02_c'),GC_)],.8),1.70,skip=('metal','eyes'))
