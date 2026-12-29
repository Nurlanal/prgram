"""Komanda yoldaşları: "All the suits Models for cameramen" → oyunun 22 sümüklü skeleti (yalnız assets/private).
python3 -I suits.py <cam.glb> <iş qovluğu> <istinad skelet: ilkin murad.json>  — sonra pack.mjs"""
import sys,json,struct,io
from pathlib import Path
import numpy as np
from PIL import Image
H=Path(__file__).resolve();src=(H.parent/'conv.py').read_text().split('# ---- ana xarakter')[0].replace('from pxr import Usd,UsdGeom,UsdShade','').replace("sys.path.insert(0,sys.argv[4])","pass").replace('sys.argv[3]','sys.argv[2]').replace("(R/'assets/characters/murad.json')","Path(sys.argv[3])")
exec(src.replace('__file__',repr(str(H))));Image.MAX_IMAGE_PIXELS=None
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];ND=j['nodes'];W.mkdir(parents=True,exist_ok=True)
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];w=np.dtype(t).itemsize*c;s=v.get('byteStride') or w;o=v.get('byteOffset',0)+a.get('byteOffset',0)
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',count=s*(a['count']-1)+w,offset=o),(a['count'],w),(s,1)).copy();return x.view(t).reshape(a['count'],c)
def loc(x):
    if 'matrix' in x:return np.array(x['matrix']).reshape(4,4)
    a,b_,c,w=x.get('rotation',[0,0,0,1]);R_=np.array([[1-2*(b_*b_+c*c),2*(a*b_-c*w),2*(a*c+b_*w)],[2*(a*b_+c*w),1-2*(a*a+c*c),2*(b_*c-a*w)],[2*(a*c-b_*w),2*(b_*c+a*w),1-2*(a*a+b_*b_)]]);L=np.eye(4);L[:3,:3]=(R_*x.get('scale',[1,1,1])).T;L[3,:3]=x.get('translation',[0,0,0]);return L
G={}
def walk(i,X):
    X=loc(ND[i])@X;G[i]=X
    for c in ND[i].get('children',[]):walk(c,X)
for r in j['scenes'][0]['nodes']:walk(r,np.eye(4))
def pic(t,s,md='RGB'):
    v=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']];m=Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']]));return m.convert(md).resize((s,s),Image.LANCZOS)
NM={x.get('name'):i for i,x in enumerate(ND)}
VB={'Pelvis':'root','Spine':'spine03','Spine1':'spine03','Spine2':'spine01','Spine4':'spine01','Neck1':'neck01','Head1':'head','Clavicle':'clavicle','UpperArm':'upperarm01','Forearm':'lowerarm01','Ulna':'lowerarm01','Wrist':'lowerarm01','Hand':'wrist','Thigh':'upperleg01','Calf':'lowerleg01','Foot':'foot','Toe0':'toe1-1'}
import re
from PIL import ImageDraw
def bone(nm):
    m=re.search(r'Bip01_(?:([LR])_)?([A-Za-z]+\d?)',nm or '')
    if not m:return None
    s,k=m.groups();q=VB.get(k) or VB.get(re.sub(r'\d$','',k))
    if q is None and k.startswith('Finger'):q='wrist'
    return q and (q+'.'+s if s else q)
def person(nm,objs,H_,cells,size,wide=1,shade=1,ntri=(9000,2400)):
    """objs: Object_N nömrələri; cells: material → (x,y,s) atlasda"""
    sk=j['skins'][ND[NM[f'Object_{objs[0]}']]['skin']];JN=sk['joints'];JW=np.array([G[i] for i in JN]);names=[ND[i].get('name') for i in JN];par={c:i for i in range(len(ND)) for c in ND[i].get('children',[])}
    def up(i):
        while i is not None:
            q=bone(ND[i].get('name'))
            if q:return q
            i=par.get(i)
        return 'head'
    # adsız sümüklər (üz, kürək) ən yaxın valideynə bağlanır
    MAP=[BI[up(i)] for i in JN];pos=lambda s:JW[next(i for i,q in enumerate(names) if s in (q or '')),3,:3]
    J={k:pos('Bip01_'+v) for k,v in {'root':'Pelvis','spine03':'Spine_','spine01':'Spine2','neck01':'Neck1','head':'Head1'}.items()};J['jaw']=J['head']+[0,.02,.05]
    for s in 'LR':
        for k,v in {'clavicle':'Clavicle','upperarm01':'UpperArm','lowerarm01':'Forearm','wrist':'Hand_','mid':'Finger2_','upperleg01':'Thigh','lowerleg01':'Calf','foot':'Foot','toe1-1':'Toe0'}.items():J[f'{k}.{s}']=pos(f'Bip01_{s}_{v}')
    P=[];SX,SY=size;C=Image.new('RGB',size,(20,20,22));N_=Image.new('RGB',size,(128,128,255));done=set()
    for o in objs:
        x=ND[NM[f'Object_{o}']];ib=acc(j['skins'][x['skin']]['inverseBindMatrices']).reshape(-1,4,4).astype(float);A=np.einsum('nij,njk->nik',ib,JW)
        for p in j['meshes'][x['mesh']]['primitives']:
            a=p['attributes'];v=acc(a['POSITION']).astype(float);n_=acc(a['NORMAL']).astype(float);I=acc(a['JOINTS_0']).astype(int);w=acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True)+1e-9
            M=np.einsum('nk,nkij->nij',w,A[I]);v=np.einsum('ni,nij->nj',np.c_[v,np.ones(len(v))],M)[:,:3];n_=np.einsum('ni,nij->nj',n_,M[:,:3,:3]);n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9
            m=j['materials'][p['material']];mt=re.sub(r'\.\d+$','',m['name']);key=mt if mt in cells else '*';cx,cy,cs=cells[key];q=m.get('pbrMetallicRoughness') or (lambda e:{('baseColorTexture' if k=='diffuseTexture' else 'baseColorFactor' if k=='diffuseFactor' else k):x_ for k,x_ in e.items()})(m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness',{}))
            if key!='*' and key not in done and 'baseColorTexture' not in q:
                done.add(key);C.paste(tuple(int(255*min(1,c)**.4545) for c in q.get('baseColorFactor',[1,1,1,1])[:3]),(cx,cy,cx+cs,cy+cs))
            if key!='*' and key not in done:
                done.add(key);g=.55 if mt in('Suit_Shirt','suit_shirt') else shade
                C.paste(pic(q['baseColorTexture'],cs).point(lambda t:min(255,int(t*g))),(cx,cy))
                if 'normalTexture' in m:N_.paste(flipg(pic(m['normalTexture'],cs)),(cx,cy))
            u=acc(a['TEXCOORD_0']).astype(float);f=acc(p['indices']).ravel().astype(int).reshape(-1,3)
            if u.min()<-.002 or u.max()>1.002:
                sh=np.floor(u[f].mean(1)+1e-6);kq=np.c_[f.ravel(),np.repeat(sh,3,0)].astype(int);uq,ix=np.unique(kq,axis=0,return_inverse=True);f=ix.reshape(-1,3);k0=uq[:,0];v,n_,I,w=v[k0],n_[k0],I[k0],w[k0];u=u[k0]-uq[:,1:]
            if 'eyeball' in mt:   # faylda göz teksturası yoxdur: qabaqdan proyeksiya və çəkilmiş qəhvəyi bəbək
                c0=(v.min(0)+v.max(0))/2;R0=np.ptp(v,axis=0).max()/2;u=np.c_[.5+(v[:,0]-c0[0])/R0*.49,.5-(v[:,1]-c0[1])/R0*.49];n0,n1=128,(cx,cy);E=Image.new('RGB',(512,512),(196,186,176));d=ImageDraw.Draw(E)
                for r_,cl in((132,(38,24,16)),(122,(74,44,24)),(84,(98,60,32)),(56,(8,7,7))):d.ellipse([256-r_,256-r_,256+r_,256+r_],fill=cl)
                d.ellipse([206,196,232,222],fill=(225,225,225));C.paste(E.resize((cs,cs),Image.LANCZOS),(cx,cy))
            u=np.clip(u,.002,.998);u=np.c_[(cx+u[:,0]*cs)/SX,(cy+u[:,1]*cs)/SY] if key!='*' else np.tile([(cx+cs/2)/SX,(cy+cs/2)/SY],(len(v),1))
            ww=np.zeros((len(v),len(JN)));np.add.at(ww,(np.repeat(np.arange(len(v)),4),I.ravel()),w.ravel());P.append((v,n_,u,f,ww));print(nm,o,mt,len(f))
    V=np.concatenate([p[0] for p in P]);h=np.ptp(V[:,1]);cx,cz=J['root'][0],J['root'][2];K=np.array([wide,1,wide]);P=[((v-[cx,0,cz])*K,n_,u,f,w) for v,n_,u,f,w in P];J={k:(np.array(v)-[cx,0,cz])*K for k,v in J.items()}
    retarget(nm,None,MAP,J,H_/h,P,dict(tex=img(C,80),nrm=img(N_.resize((SX//2,SY//2),Image.LANCZOS),78)),*ntri)
A,Bc,D,E,F_=(0,0,1024),(1024,0,512),(1536,0,512),(1024,512,512),(1536,512,256)
person('murad',[7,8,9,15,16,17,18,20],1.82,{'coat':A,'suit_sheet':Bc,'van_facemap':D,'arms_black':(1792,512,256),'arms_gloves':(1792,512,256),'mouth':F_,'dark_eyeball_l':(1536,768,128),'dark_eyeball_r':(1664,768,128),'tiesandties':(1024,512,512),'tiesandties2':(1024,512,512),'*':(2000,1000,16)},(2048,1024),shade=1.05)
person('elvin',[1013,1015,1016,1036,1037,1038,1039,1040,1042],1.80,{'suit_sheet7':(0,0,512),'suit_shirt':(512,0,512),'kevlar_vest':(0,512,512),'hockey':(512,512,512),'balaclava':(1024,0,512),'ted_facemap':(1536,0,512),'sportbag':(1024,512,512),'arms':(1536,512,256),'arms_gloves':(1536,512,256),'eyeball_l':(1536,768,128),'eyeball_r':(1664,768,128),'*':(2000,1000,16)},(2048,1024),shade=1.0)
person('aysel',[1140,1142,1143,1144,1145,1146,1147,1148,1150,1151],1.70,{'suit_sheet':(0,0,1024),'kevlarvest':(1024,0,512),'gasmask':(1536,0,512),'balaclava':(1024,512,512),'sportbag':(1536,512,256),'arms_gloves':(1792,512,256),'ted_facemap':(1536,768,256),'eyeball_l':(1792,768,128),'eyeball_r':(1920,768,128),'*':(2000,1000,16)},(2048,1024),wide=.92)
# ==== Aysel: "Apocalypse: Geared Survivor [Female]" — CatBYTE Studio (K3NMA), CC BY-NC 4.0 → suits.py ... <fem.glb> ====
if len(sys.argv)>4:
    b=open(sys.argv[4],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];ND=j['nodes'];G.clear();NM.clear();NM.update({x.get('name'):i for i,x in enumerate(ND)})
    for r in j['scenes'][0]['nodes']:walk(r,np.eye(4))
    MX={'Hips':'root','Spine':'spine03','Spine1':'spine01','Spine2':'spine01','Neck':'neck01','Head':'head','HeadTop':'head','Shoulder':'clavicle','Arm':'upperarm01','ForeArm':'lowerarm01','Hand':'wrist','UpLeg':'upperleg01','Leg':'lowerleg01','Foot':'foot','ToeBase':'toe1-1','Toe':'toe1-1'}
    def bone(nm):
        m=re.search(r'mixamorig:(Left|Right)?([A-Za-z]+\d?)',nm or '')
        if not m:return None
        s,k=m.groups();q=MX.get(k) or ('wrist' if k.startswith('Hand') else MX.get(re.sub(r'\d$','',k)))
        return q and (q+'.'+s[0] if s else q)
    SRC={'Pelvis':'Hips_','Spine_':'Spine_','Spine2':'Spine2','Neck1':'Neck_','Head1':'Head_','Clavicle':'Shoulder','UpperArm':'Arm_','Forearm':'ForeArm','Hand_':'Hand_','Finger2_':'HandIndex1','Thigh':'UpLeg','Calf':'Leg_','Foot':'Foot','Toe0':'ToeBase'}
    objs=[71,73,75,77,79,81,83,85,87,89,91,93,95,97,99];sk=j['skins'][ND[NM['Object_71']]['skin']]
    # adları Valve sxeminə uyğunlaşdır ki, eyni person() işləsin
    real=bone;OLD={}
    for i in sk['joints']:
        nm=ND[i].get('name','');OLD[i]=nm
        m=re.search(r'mixamorig:(Left|Right)?(.+)$',nm)
        if not m:continue
        s,r_=m.groups();r2=next((a for a,q in SRC.items() if (r_+'_').startswith(q) and (q!='Spine_' or r_.startswith('Spine_'))),None)
        ND[i]['name']=nm+'|Bip01_'+((s[0]+'_') if s else '')+(r2 if r2 else 'x')+('_' if r2 and not r2.endswith('_') else '')
    person('aysel',objs,1.72,{'Apoca_Gear':(0,0,1024),'Hoodie':(1024,0,512),'young_caucasian_female':(1536,0,512),'Facial_Detail':(1024,512,512),'*':(2000,1000,16)},(2048,1024),shade=1.0,ntri=(9500,2600))
