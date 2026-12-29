"""GLB maşınları hazırlayır: python3 -I prep.py <zaz|rust|vw> <model.glb> <iş qovluğu> <tekstura qovluğu> <şrift.ttf>
Hissələr <iş>/<ad>.v/.i fayllarına, teksturalar bir atlasa yazılır; sonra pack.mjs sadələşdirir."""
import sys,json,struct,io,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
K,F,W,O,FT=sys.argv[1:6];os.makedirs(W,exist_ok=True)
b=open(F,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
# atlas xanaları: material → (x,y,en,hünd); 'flat': düz rəng (rəng, kobudluq, metal)
C={'zaz':dict(size=(2048,1024),scale=.01,front=1,cell={'body':(0,0,1024,1024),'wheels':(1024,0,512,512),'chest':(1536,0,512,512),'interior':(1024,512,256,256),'number':(1280,512,256,256),'lights':(1024,768,512,256)},flat={'rubber':((9,9,9),.85,0),'chrome':((150,150,150),.35,.9)},glass=('glass',),skip=('shadow','lantern_wall_base_2','lantern_wall_base_1','lantern_wall_glass_1'),load=('chest','railings','wheel_004','wheel_005')),
   'rust':dict(size=(1024,1024),scale=.0072,front=1,cell={'Material_294':(0,0,1024,1024)},flat={},glass=('Material_295',),skip=('Material_316',),load=()),
   'vw':dict(size=(2048,1024),scale=1.02,front=1,cell={'carosserieLOW.1':(0,0,1024,1024),'roue':(1024,0,512,512),'pars-chocs':(1536,0,512,512),'phare_ar':(1024,512,256,256),'dessous':(1280,512,256,256),'gyro':(1024,768,256,256),'interieur_gyro':(1280,768,128,128),'logo_VW':(1408,768,128,128)},flat={'interieur':((26,26,28),.7,0),'Mat.2':((16,16,16),.8,0),'reflet':((190,190,190),.12,.9),'vitre_contour':((12,12,12),.6,0)},glass=('vitres.1','trans'),skip=('Mat.','Mat._0'),load=())}[K]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];w=np.dtype(t).itemsize*c
    s=v.get('byteStride') or w;o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(b''.join(B[o+k*s:o+k*s+w] for k in range(a['count'])),t).reshape(a['count'],c)
def img(ti):
    m=j['images'][j['textures'][ti]['source']];v=j['bufferViews'][m['bufferView']];return Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']]))
SX,SY=C['size'];A={'c':Image.new('RGB',(SX,SY)),'n':Image.new('RGB',(SX,SY),(128,128,255)),'o':Image.new('RGB',(SX,SY),(255,200,0))}
M=j['materials'];uvof={}
for m in M:
    q=m['pbrMetallicRoughness'];nm=m['name']
    if nm in C['cell']:
        x,y,w,h=C['cell'][nm];uvof[nm]=(x,y,w,h);s=(w,h);L=Image.LANCZOS
        A['c'].paste(img(q['baseColorTexture']['index']).convert('RGB').resize(s,L),(x,y))
        if 'normalTexture' in m:A['n'].paste(img(m['normalTexture']['index']).convert('RGB').resize(s,L),(x,y))
        if 'metallicRoughnessTexture' in q:
            r,g,l=img(q['metallicRoughnessTexture']['index']).convert('RGB').resize(s,L).split()
            if q.get('metallicFactor',1)==0:l=l.point(lambda v:0)
            if 'occlusionTexture' not in m:r=r.point(lambda v:255)
            A['o'].paste(Image.merge('RGB',(r,g,l)),(x,y))
        else:A['o'].paste((255,int(q.get('roughnessFactor',1)*255),int(q.get('metallicFactor',1)*255)),(x,y,x+w,y+h))
i=0
for nm,(c,r,me) in C['flat'].items():
    x,y=1536+i*64,512;i+=1;A['c'].paste(c,(x,y,x+64,y+64));A['o'].paste((255,int(r*255),int(me*255)),(x,y,x+64,y+64));uvof[nm]=(x+30,y+30,4,4,1)
Fn=lambda s:ImageFont.truetype(FT,s)
def text(box,t,fg,bg=None,rot=0,mir=0):
    """box — atlas koordinatı; model teksturaları baş-ayaq olduğundan yazı da çevrilir"""
    x0,y0,x1,y1=box;w,h=x1-x0,y1-y0
    if rot in(90,270):w,h=h,w
    k=4;T=Image.new('RGBA',(w*k,h*k),(*bg,255) if bg else (0,0,0,0));d=ImageDraw.Draw(T);s=h*k
    while s>8:
        q=d.textbbox((0,0),t,font=Fn(s))
        if q[2]-q[0]<w*k*.92 and q[3]-q[1]<h*k*.84:break
        s-=2
    d.text((w*k/2-(q[0]+q[2])/2,h*k/2-(q[1]+q[3])/2),t,font=Fn(s),fill=(*fg,255));T=T.resize((w,h),Image.LANCZOS)
    if rot:T=T.rotate(rot,expand=True)
    if mir:T=T.transpose(Image.FLIP_LEFT_RIGHT)
    T=T.transpose(Image.FLIP_TOP_BOTTOM);A['c'].paste(T,(x0,y0),T)
def cover(box):   # yazının altını ətraf rənglə bağla
    x0,y0,x1,y1=box;p=[A['c'].getpixel(q) for x in np.linspace(x0,x1,12).astype(int).tolist() for q in((x,y0-2),(x,y1+2))];A['c'].paste(tuple(int(np.median([q[k] for q in p])) for k in range(3)),box)
exec(open(os.path.dirname(os.path.abspath(__file__))+'/text_'+K+'.py').read()) if os.path.exists(os.path.dirname(os.path.abspath(__file__))+'/text_'+K+'.py') else None
G={}
def walk(i,Mx,nm):
    x=j['nodes'][i];L=np.eye(4)
    if 'matrix' in x:L=np.array(x['matrix']).reshape(4,4)
    elif 'translation' in x or 'rotation' in x or 'scale' in x:
        a,bb,c,w=x.get('rotation',[0,0,0,1]);R=np.array([[1-2*(bb*bb+c*c),2*(a*bb-c*w),2*(a*c+bb*w)],[2*(a*bb+c*w),1-2*(a*a+c*c),2*(bb*c-a*w)],[2*(a*c-bb*w),2*(bb*c+a*w),1-2*(a*a+bb*bb)]]);L[:3,:3]=(R*x.get('scale',[1,1,1])).T;L[3,:3]=x.get('translation',[0,0,0])
    Mx=L@Mx;nn=x.get('name','')
    if 'mesh' in x:
        for p in j['meshes'][x['mesh']]['primitives']:
            mt=M[p['material']]['name']
            if mt in C['skip']:continue
            v=np.c_[acc(p['attributes']['POSITION']),np.ones(j['accessors'][p['attributes']['POSITION']]['count'])]@Mx;N=acc(p['attributes']['NORMAL'])@np.linalg.inv(Mx[:3,:3]).T;N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
            u=acc(p['attributes']['TEXCOORD_0']).astype('f8') if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(v),2));ix=acc(p['indices']).ravel().astype('u4')
            g='glass' if mt in C['glass'] else 'load' if any(nn.startswith(q) for q in C['load']) else 'body'
            if mt in uvof:
                q=uvof[mt];X,Y,w,h=q[:4]
                if len(q)>4:u[:]=.5
                else:
                    if u.min()<-.001 or u.max()>1.001:   # təkrarlanan UV: hər üçbucaq öz xanasına qaytarılır
                        t=ix.reshape(-1,3);sh=np.floor(u[t].mean(1)+1e-6);key=np.c_[ix,np.repeat(sh,3,0)].astype(int);uq,ix=np.unique(key,axis=0,return_inverse=True);ix=ix.ravel().astype('u4');v=v[uq[:,0]];N=N[uq[:,0]];u=u[uq[:,0]]-uq[:,1:]
                    u=np.clip(u,0,1)
                u=np.c_[(X+.5+u[:,0]*(w-1))/SX,1-(Y+.5+u[:,1]*(h-1))/SY]
            G.setdefault((g,mt),[]).append((v[:,:3],N,u,ix))
    for c in x.get('children',[]):walk(c,Mx,nn)
for r in j['scenes'][0]['nodes']:walk(r,np.eye(4),'')
al=np.concatenate([p[0] for k,q in G.items() if k[0]!='load' for p in q]);lo,hi=al.min(0),al.max(0);ax=0 if hi[0]-lo[0]>hi[2]-lo[2] else 2;c=(lo+hi)/2;c[1]=lo[1];S=C['scale']
fl=-1 if os.environ.get('FLIP') else 1
meta=[]
for (g,mt),ps in G.items():
    V=[];I=[];o=0
    for v,N,u,ix in ps:
        v=(v-c)*S
        if ax==2:v=np.c_[v[:,2],v[:,1],-v[:,0]];N=np.c_[N[:,2],N[:,1],-N[:,0]]
        if fl<0:v=v*[-1,1,-1];N=N*[-1,1,-1]
        V.append(np.c_[v,N,u]);I.append(ix+o);o+=len(v)
    V=np.concatenate(V).astype('<f4');I=np.concatenate(I).astype('<u4');f=f'{g}__{mt}';V.tofile(f'{W}/{f}.v');I.tofile(f'{W}/{f}.i');meta.append(dict(f=f,g=g,m=mt,t=len(I)//3));print(f,len(V),len(I)//3)
json.dump(meta,open(W+'/meta.json','w'));print('ölçü',((hi-lo)*S).round(2))
A['c'].save(W+'/c.png');A['c'].save(f'{O}/{K}-c.webp',quality=86,method=6);A['n'].save(f'{O}/{K}-n.webp',quality=80,method=6);A['o'].save(f'{O}/{K}-o.webp',quality=78,method=6)
