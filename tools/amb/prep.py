"""Təcili yardım maşınını hazırlayır: python3 -I prep.py <ambulance.glb> <assets/models> <şrift.ttf>"""
import sys,json,struct,io,base64,numpy as np
from PIL import Image,ImageDraw,ImageFont
b=open(sys.argv[1],'rb').read();O=sys.argv[2];n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    s=v.get('byteStride') or np.dtype(t).itemsize*c;o=v.get('byteOffset',0)+a.get('byteOffset',0);w=np.dtype(t).itemsize*c
    return np.frombuffer(b''.join(B[o+k*s:o+k*s+w] for k in range(a['count'])),t).reshape(a['count'],c)
V=[];N=[];T=[];I=[];off=0
def walk(i,M):
    global off
    x=j['nodes'][i];M=(np.array(x['matrix']).reshape(4,4) if 'matrix' in x else np.eye(4))@M
    if 'mesh' in x:
        for p in j['meshes'][x['mesh']]['primitives']:
            if p['material']==2: continue   # saxta kölgə lövhəsi
            v=acc(p['attributes']['POSITION']);nn=acc(p['attributes']['NORMAL'])@M[:3,:3];uv=acc(p['attributes']['TEXCOORD_0']).astype('f8').copy()
            if p['material']==1: uv[:]=(.775,.775)   # qara içlik: atlasdakı qara ləkə
            V.append((np.c_[v,np.ones(len(v))]@M)[:,:3]);N.append(nn/np.linalg.norm(nn,axis=1,keepdims=True));T.append(uv);I.append(acc(p['indices']).ravel().astype(int)+off);off+=len(v)
    for c in x.get('children',[]): walk(c,M)
walk(0,np.eye(4));V=np.concatenate(V);N=np.concatenate(N);T=np.concatenate(T);I=np.concatenate(I)
print('ölçü',V.min(0),V.max(0),'uv',T.min(0),T.max(0),len(V),len(I)//3)
# oyun çərçivəsi: x uzunluq (ön = -x), y yuxarı, z en
if np.ptp(V[:,2])>np.ptp(V[:,0]): V=np.c_[-V[:,2],V[:,1],V[:,0]];N=np.c_[-N[:,2],N[:,1],N[:,0]]
c=(V.min(0)+V.max(0))/2;c[1]=V[:,1].min();V=(V-c)*.94;print('oyunda',V.min(0),V.max(0))
T-=np.floor(T+1e-6) if (T.max()>1.001 or T.min()<-.001) else 0
e=lambda a:base64.b64encode(a.tobytes()).decode()
json.dump(dict(p=e((V*8000).round().astype('<i2')),n=e(np.c_[(N*127).round(),np.zeros(len(N))].astype('i1')),u=e((np.c_[T[:,0],1-T[:,1]]*65535).clip(0,65535).round().astype('<u2')),i=e(I.astype('<u2'))),open(O+'/amb.json','w'))
def im(k):
    v=j['bufferViews'][j['images'][k]['bufferView']];return Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']])).convert('RGB')
A=im(0).transpose(Image.FLIP_TOP_BOTTOM).resize((2048,2048));d=ImageDraw.Draw(A)   # atlas baş-ayaq çəkilib
F=lambda s:ImageFont.truetype(sys.argv[3],s)
def put(x0,y0,x1,y1,t,bg,fg,pad=.9):   # 600-lük koordinat, orijinal (çevrilməmiş) y
    k=2048/600;X0,X1=x0*k,x1*k;Y0,Y1=2048-y1*k,2048-y0*k;bg=tuple(int(np.median([A.getpixel((int(x),int(y)))[c] for x in np.linspace(X0,X1,9) for y in(Y0-3,Y1+3)])) for c in range(3));d.rectangle([X0,Y0,X1,Y1],fill=bg);s=int(Y1-Y0);
    while s>8:
        q=d.textbbox((0,0),t,font=F(s))
        if q[2]-q[0]<(X1-X0)*pad and q[3]-q[1]<(Y1-Y0)*.92: break
        s-=1
    d.text(((X0+X1)/2-(q[0]+q[2])/2,(Y0+Y1)/2-(q[1]+q[3])/2),t,font=F(s),fill=fg)
W=(222,223,225);Bl=(16,16,150);R=(190,4,28);Wt=(236,236,238)
put(376,128,474,144,'TƏCİLİ YARDIM',W,Bl);put(308,305,405,320,'TƏCİLİ YARDIM',W,Bl);put(286,433,368,447,'TƏCİLİ YARDIM',W,Bl);put(88,334,184,349,'TƏCİLİ YARDIM',W,Bl)
put(300,54.8,486,65.8,'TƏCİLİ TİBBİ YARDIM',R,Wt);put(296,231.2,480,242.2,'TƏCİLİ TİBBİ YARDIM',R,Wt);put(285.5,367.5,369,382,'YOL VER',R,Wt)
put(248,104,280,121,'103',W,Bl);put(501,280,533,297,'103',W,Bl);put(379,484,410,500,'103',W,Bl)
# qapıdakı real qurum nişanı yerinə neytral 103 nişanı
d.ellipse([344,560,464,680],fill=(236,236,238));d.ellipse([354,570,454,670],fill=Bl);q=d.textbbox((0,0),'103',font=F(50));d.text((404-(q[0]+q[2])/2,620-(q[1]+q[3])/2),'103',font=F(50),fill=Wt)
A.transpose(Image.FLIP_TOP_BOTTOM).resize((1024,1024),Image.LANCZOS).save(O+'/amb-c.webp',quality=86,method=6)
im(1).resize((1024,1024),Image.LANCZOS).save(O+'/amb-n.webp',quality=80,method=6)
