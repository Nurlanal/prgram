"""Açıq (mağaza) tərtibinin personajları: Sketchfab CC BY 4.0 GLB → oyunun 22 sümüklü skeleti.
python3 -I store.py <GLB qovluğu (<uid6>/m.glb)> <iş qovluğu>  — sonra: node pack.mjs <iş> <meshoptimizer> 1"""
import sys,json,re,struct,io,base64
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
H=Path(__file__).resolve();M=Path(sys.argv[1]);W=Path(sys.argv[2]);REF=json.loads((H.parent/'ref.json').read_text());BN=REF['bones'];PAR=REF['par'];RJ=np.array(REF['J']);RT=np.array(REF['tail']);BI={b:i for i,b in enumerate(BN)}
src=(H.parent/'conv.py').read_text();exec(src[src.index('def swing'):src.index('def rot')]+src[src.index('def img'):src.index('# ---- ana xarakter')])
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
S_=r'(?:mixamorig:?|DEF-|CC_Base_)?'
RULES=[('head',r'(head|neck_?end|eye|jaw|lip|ponytail|tongue|teeth|facial|UpperJaw|spine\.00[56]|goggle)'),('neck01',r'(neck|subneck|NeckTwist|spine\.004)'),('spine01',r'(spine1|spine2|spine_0[345]|spine02|spine\.00[23]|chest|breast|ribs)'),('spine03',r'(spine$|spine01|spine_0[12]|spine\.001|waist)'),('root',r'(hips?$|root|pelvis|spine_0?$)')]
def bone(n):
    """oynaq adı → sümük"""
    s=re.sub(r'_0?\d+$','',re.sub(r'mixamorig:?|DEF-|CC_Base_|_Base_','',n));s=s.replace('_end','');l=s.lower()
    sd='L' if re.search(r'^left|(^|_)l_|\.l(\.|$|_)|\.l$',l) else 'R' if re.search(r'^right|(^|_)r_|\.r(\.|$|_)|\.r$',l) else None
    if sd:
        q=re.sub(r'^(left|right)|(^|_)[lr]_|\.[lr](\.\d+)?$','',l).strip('_.')
        for b,r in(('toe1-1',r'toe'),('wrist',r'hand|wrist|thumb|index|middle|ring|pink|point|finger|f_|palm|mid\d'),('lowerarm01',r'forearm|elbow'),('clavicle',r'shoulder|clavicle'),('upperarm01',r'arm'),('foot',r'foot|ankle|heel'),('lowerleg01',r'calf|shin|knee|^leg_stretch'),('upperleg01',r'thigh|upleg'),('lowerleg01',r'^leg$')):
            if re.search(r,q):return f'{b}.{sd}'
    if re.match(r'^(torso|hips?|root|root\.x|pelvis|hip)$',l):return 'root'
    for b,r in RULES:
        if re.search(r,s,re.I):return b
    return None
def glb(p):
    b=p.read_bytes();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);d=np.dtype(CT[a['componentType']]);c=NC[a['type']];st=v.get('byteStride') or d.itemsize*c
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',offset=o,count=st*(a['count']-1)+d.itemsize*c),(a['count'],d.itemsize*c),(st,1)).copy().view(d).reshape(a['count'],c);return r/np.iinfo(d).max if a.get('normalized') else r
    def im(t):
        v=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']];return Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']]))
    return j,acc,im
def person(nm,uid,Ht,cells,size,nt,skip=(),fix={},JX={},post=None,lift=1.0,up=None,orm=True,q=84):
    """cells: material adı → (x,y,en) atlasda; skip: atılan materiallar; fix: oynaq adı → sümük; JX: sümük → oynaq adı"""
    j,acc,im=glb(M/uid/'m.glb');ND=j['nodes'];par={c:i for i in range(len(ND)) for c in ND[i].get('children',[])};sk=max(j['skins'],key=lambda s:len(s['joints']));IB={}
    for s in [sk]+j['skins']:
        for a,m in zip(s['joints'],acc(s['inverseBindMatrices']).reshape(-1,4,4)):IB.setdefault(a,(m.T).astype(float))
    # çəkisi olmayan oynağın bağlama matrisi etibarsızdır: yeri ən yaxın çəkili qohumuna görə düyün ağacından götürülür
    used=set()
    for nd in ND:
        if 'mesh' in nd and 'skin' in nd:
            for p in j['meshes'][nd['mesh']]['primitives']:
                I,w=acc(p['attributes']['JOINTS_0']).astype(int),acc(p['attributes']['WEIGHTS_0']);used|={j['skins'][nd['skin']]['joints'][x] for x in np.unique(I[w>.01])}
    def loc(q):
        if 'matrix' in q:return np.array(q['matrix'],float).reshape(4,4).T
        x,y,z,w=q.get('rotation',[0,0,0,1]);L=np.eye(4);L[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(q.get('scale',[1,1,1]));L[:3,3]=q.get('translation',[0,0,0]);return L
    def wor(a):return (wor(par[a]) if a in par else np.eye(4))@loc(ND[a])
    WN={a:wor(a) for a in IB};G={a:np.linalg.inv(IB[a]) for a in IB if a in used};anc=lambda a:[a]+(anc(par[a]) if a in par else [])
    for a in IB:
        if a not in G:
            A_=anc(a);d=min(used,key=lambda u:(lambda B_:next((i+B_.index(x) for i,x in enumerate(A_) if x in B_),99))(anc(u)));G[a]=G[d]@np.linalg.inv(WN[d])@WN[a]
    P={a:g[:3,3] for a,g in G.items()};nam=lambda a:ND[a].get('name','');K={}
    for a in P:
        n=nam(a);b=next((v for k,v in fix.items() if re.search(k,n)),None) or bone(n);x=a
        while not b and x in par:x=par[x];b=bone(nam(x)) if x in P else None
        K[a]=b or 'root'
    first={}
    for a in P:
        b=K[a]
        if re.search(r'end|tweak|ik|fk|ORG|MCH|VIS|_rootJoint|BoneRoot|_parent',nam(a)):continue
        first.setdefault(b,a)
    for b,r in JX.items():first[b]=next(a for a in P if re.search(r,nam(a)))
    JO={b:P[a] for b,a in first.items()}
    for s in 'LR':
        m=[P[a] for a in P if K[a]==f'wrist.{s}' and re.search(r'(?i)middle|mid1|f_middle|point|index|ring',nam(a))];w,e=JO[f'wrist.{s}'],JO[f'lowerarm01.{s}'];JO[f'mid.{s}']=m[0] if m else w+(w-e)*.35
        f=JO[f'foot.{s}'];JO.setdefault(f'toe1-1.{s}',None)
    # oxlar: yuxarı = çanaq→baş, sol = R→L çiyin
    U=JO['head']-JO['root'];U=np.eye(3)[np.abs(U).argmax()]*np.sign(U[np.abs(U).argmax()]);L=JO['upperarm01.L']-JO['upperarm01.R'];L=L-U*(L@U);L=np.eye(3)[np.abs(L).argmax()]*np.sign(L[np.abs(L).argmax()]);Q=np.stack([L,U,np.cross(L,U)])
    JO={b:Q@v for b,v in JO.items() if v is not None};hs=JO['head'][1]-JO['foot.L'][1]
    JO.setdefault('jaw',JO['head']+np.array([0,.005,.012])*hs)
    for s in 'LR':JO.setdefault(f'toe1-1.{s}',JO[f'foot.{s}']+np.array([0,-.03,.09])*hs)
    print(nm,{b:nam(a) for b,a in first.items()},'çatmır',[b for b in BN if b not in JO]);print('   oxlar',Q.tolist())
    AT=Image.new('RGB',size,(70,66,60));NR=Image.new('RGB',size,(128,128,255));OR=Image.new('RGB',size,(255,215,0));Ms=[];done=set();reg={}
    for nd in ND:
        if 'mesh' not in nd or 'skin' not in nd:continue
        s=j['skins'][nd['skin']];T=np.array([G[a]@m.T for a,m in zip(s['joints'],acc(s['inverseBindMatrices']).reshape(-1,4,4).astype(float))])
        for p in j['meshes'][nd['mesh']]['primitives']:
            m=j['materials'][p['material']];mn=m.get('name','')
            if any(re.search(k,mn) for k in skip):continue
            c=next((v for k,v in cells.items() if re.search(k,mn)),None)
            if c is None:print('   material buraxıldı',mn);continue
            cx,cy,cs=c[:3];a=p['attributes'];v=acc(a['POSITION']).astype(float);n=acc(a['NORMAL']).astype(float) if 'NORMAL' in a else np.zeros_like(v);u=acc(a['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in a else np.full((len(v),2),.5);I=acc(a['JOINTS_0']).astype(int);w=acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True)+1e-9
            f=acc(p['indices']).ravel().astype(int).reshape(-1,3)
            V=sum(w[:,k:k+1]*np.einsum('nij,nj->ni',T[I[:,k]],np.c_[v,np.ones(len(v))])[:,:3] for k in range(4));N=sum(w[:,k:k+1]*np.einsum('nij,nj->ni',T[I[:,k]][:,:3,:3],n) for k in range(4))
            bw=np.zeros((len(v),22));bi=np.array([BI[K[x]] for x in s['joints']])
            for k in range(4):np.add.at(bw,(np.arange(len(v)),bi[I[:,k]]),w[:,k])
            if c[3:]:u[:]=c[3]
            elif u.min()<-.002 or u.max()>1.002:
                sh=np.floor(u[f].mean(1)+1e-6);kq=np.c_[f.ravel(),np.repeat(sh,3,0)].astype(int);uq,ix=np.unique(kq,axis=0,return_inverse=True);f=ix.reshape(-1,3);k0=uq[:,0];V,N,bw,u=V[k0],N[k0],bw[k0],u[k0]-uq[:,1:]
            u=np.clip(u,.002,.998)
            if mn not in done:
                done.add(mn);pb=m.get('pbrMetallicRoughness',{});sg=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness',{});t=pb.get('baseColorTexture') or sg.get('diffuseTexture');z=lambda t,md='RGB':im(t).convert(md).resize((cs,cs),Image.LANCZOS)
                fc=(pb.get('baseColorFactor') or sg.get('diffuseFactor') or [1,1,1,1])[:3];g=z(t) if t else Image.new('RGB',(cs,cs),(255,255,255));g=Image.merge('RGB',[x.point(lambda q,k=k:min(255,int(q*k**.4545*lift))) for x,k in zip(g.split(),fc)]);AT.paste(g,(cx,cy));reg[mn]=(cx,cy,cs)
                if 'normalTexture' in m:NR.paste(flipg(z(m['normalTexture'])),(cx,cy))
                if 'metallicRoughnessTexture' in pb:
                    r=z(pb['metallicRoughnessTexture']).split();OR.paste(Image.merge('RGB',[Image.new('L',(cs,cs),255),r[1].point(lambda q:max(q,70)),r[2].point(lambda q:int(q*.6))]),(cx,cy))
            Ms.append((V@Q.T,N@Q.T,(u*cs+[cx,cy])/size,f,bw,mn))
    if post:post(AT,Ms,JO,reg,size)
    half=lambda m,k=2:m.resize((size[0]//k,size[1]//k),Image.LANCZOS);h=np.concatenate([m[0][:,1] for m in Ms]);tex=dict(tex=img(AT,q),nrm=img(half(NR),78))
    if orm:tex['orm']=img(half(OR,4),72)
    retarget(nm,None,list(range(22)),JO,Ht/np.ptp(h),[m[:5] for m in Ms],tex,*nt)
rng=np.random.default_rng(5)
def noise(w,h,k):return np.array(Image.fromarray((rng.random((k*h//w+1,k))*255).astype('u1')).resize((w,h),Image.BICUBIC)).astype(float)/255
def blood(AT,box,amt,col=(74,8,6)):
    """qan və kir ləkələri (proqramla yaradılır)"""
    x,y,s=box;n=noise(s,s,9)*.55+noise(s,s,28)*.3+noise(s,s,90)*.15;t=np.quantile(n,1-amt);a=np.clip((n-t)/.05,0,1)[...,None]*.85;c=AT.crop((x,y,x+s,y+s));A=np.array(c).astype(float);A=A*(1-a)+(np.array(col)*(0.55+noise(s,s,60)[...,None]*.9))*a;AT.paste(Image.fromarray(np.clip(A,0,255).astype('u1')),(x,y))
def tint(AT,box,col,k,br=1.0,des=.5):
    x,y,s=box;A=np.array(AT.crop((x,y,x+s,y+s))).astype(float);g=A.mean(2,keepdims=True);A=A*(1-des)+g*des;A=A*(1-k)+A*np.array(col)/140*k;AT.paste(Image.fromarray(np.clip(A*br,0,255).astype('u1')),(x,y))
def cloth(AT,Ms,JO,size,lo,hi,col,pick=None):
    """çılpaq bədənin bel–diz hissəsinə cırıq şalvar/şort: üçbucaqlar teksturada tünd parça rənginə boyanır"""
    mk=Image.new('L',size,0);d=ImageDraw.Draw(mk);y0,y1=JO['lowerleg01.L'][1],JO['upperleg01.L'][1];a,b=y0+(y1-y0)*lo,y0+(y1-y0)*hi;ar=[BI[k] for k in BN if 'arm' in k or 'wrist' in k or 'clav' in k]
    for V,N,u,f,w,mn in Ms:
        ok=(V[:,1]>a+np.sin(np.arctan2(V[:,0],V[:,2])*9)*(y1-y0)*.05)&(V[:,1]<b)&(w[:,ar].sum(1)<.3)
        for t in f[ok[f].all(1)]:d.polygon([tuple(u[i]*size) for i in t],fill=255,outline=255)
    mk=mk.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1));n=noise(*size,300)*.35+noise(*size,40)*.3+.55;A=np.array(AT).astype(float);l=A.mean(2,keepdims=True)/110;C=np.array(col)*n[...,None]*(.6+.4*np.clip(l,0,1.6));k=np.array(mk)[...,None]/255.;AT.paste(Image.fromarray(np.clip(A*(1-k)+C*k,0,255).astype('u1')),(0,0))
if __name__=='__main__':
    only=sys.argv[3:];go=lambda n,*a,**k:person(n,*a,**k) if not only or n in only else None
    go('murad','ef698c',1.83,{'R5_Head':(1024,0,512),'Pads':(1536,0,512),'Puches':(1024,512,512),'Plate':(1536,512,256),'Suit_R5$':(0,0,1024),'GreenCap':(1792,512,256)},(2048,1024),(13000,3200),skip=('Headphones',),lift=1.12)
    go('elvin','4d1c5a',1.80,{'Gears':(0,0,1024),'Main':(1024,0,1024),'Glass':(0,0,8,(.5,.5))},(2048,1024),(13000,3200),JX={'spine03':r'^DEF-spine\.001','spine01':r'^DEF-spine\.003','neck01':r'^DEF-spine\.004','head':r'^DEF-spine\.006_0','root':r'^DEF-spine_0'},lift=1.12)
    go('aysel','367a37',1.72,{'olga':(0,0,1024),'pistol':(1024,0,256),'knife':(1280,0,256),'goggles':(1024,256,256)},(1536,1024),(13000,3200),lift=1.15,fix={r'^L_leg':'upperleg01.L',r'^R_leg':'upperleg01.R'})
    go('z7','49b3b4',1.80,{'HazMat':(0,0,1024),'ZombieHead':(1024,0,512)},(1536,1024),(8600,2000),post=lambda A,m,J,r,s:blood(A,(0,0,1024),.05))
    go('z8','131688',1.80,{'Body':(0,0,1024),'hands':(1024,0,256),'head':(1024,256,512),'Sphere':(1280,0,128)},(1536,1024),(8600,2000),post=lambda A,m,J,r,s:cloth(A,m,J,s,-.05,1.22,(62,60,66)))
    go('z9','6fffba',1.80,{'^zombie':(0,0,1024),'black_hair':(1024,0,128),'^material':(1152,0,128),'T_shirt':(1024,128,384),'Shorts':(1024,512,512)},(1536,1024),(8800,2000))
    go('za','5255e8',1.82,{'Scene':(0,0,1024)},(1024,1024),(8000,1900),post=lambda A,m,J,r,s:cloth(A,m,J,s,-.75,1.25,(70,58,44)),orm=False)
    def inf(A,m,J,r,s):
        b=lambda k:next(v for n,v in r.items() if k in n)
        tint(A,b('Skin_Head'),(118,140,104),.9,.9,.6);blood(A,b('Skin_Head'),.2);blood(A,b('jacket'),.16);blood(A,b('pants'),.1);blood(A,b('vest'),.08);blood(A,b('balaclava'),.14)
    go('zb','ca2962',1.82,{'Skin_Head':(1024,0,512),'vest':(1536,0,512),'junxue':(1536,512,256),'balaclava':(1024,512,512),'gloves':(1792,512,256),'jacket':(0,0,1024),'pants':(1536,768,256),'metal':(1792,768,64),'Cornea':(1856,768,64)},(2048,1024),(9000,2000),skip=('Eyelash','Brow','Occlusion','Eye_','Teeth','Tongue'),post=inf,JX={'spine03':'Waist','spine01':'Spine02','neck01':'NeckTwist01','head':'Base_Head','root':'Base_Hip','toe1-1.L':'L_ToeBase_|L_ToeBase$','toe1-1.R':'R_ToeBase_|R_ToeBase$'})
