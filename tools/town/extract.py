"""şəhər: glb → düz üçbucaqlar (material üzrə) npz"""
import json,struct,sys,io,numpy as np
from PIL import Image
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];ND=j['nodes']
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];w=np.dtype(t).itemsize*c;s=v.get('byteStride') or w;o=v.get('byteOffset',0)+a.get('byteOffset',0)
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',count=s*(a['count']-1)+w,offset=o),(a['count'],w),(s,1)).copy();return x.view(t).reshape(a['count'],c)
def loc(x):
    if 'matrix' in x:return np.array(x['matrix']).reshape(4,4).T
    A=np.eye(4);a,b_,c,d=x.get('rotation',[0,0,0,1]);R=np.array([[1-2*(b_*b_+c*c),2*(a*b_-c*d),2*(a*c+b_*d)],[2*(a*b_+c*d),1-2*(a*a+c*c),2*(b_*c-a*d)],[2*(a*c-b_*d),2*(b_*c+a*d),1-2*(a*a+b_*b_)]]);A[:3,:3]=R*np.array(x.get('scale',[1,1,1]));A[:3,3]=x.get('translation',[0,0,0]);return A
P=[];U=[];T=[];M=[];O=[];nv=0;names=[]
def go(i,W,path):
    global nv
    x=ND[i];W=W@loc(x);path=path+'/'+x.get('name','')
    if 'mesh' in x:
        for p in j['meshes'][x['mesh']]['primitives']:
            v=acc(p['attributes']['POSITION']).astype(float);v=(np.c_[v,np.ones(len(v))]@W.T)[:,:3];u=acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(v),2));t=acc(p['indices']).reshape(-1,3).astype(int)
            if np.linalg.det(W[:3,:3])<0:t=t[:,::-1]
            P.append(v);U.append(u);T.append(t+nv);M.append(np.full(len(t),p['material']));O.append(np.full(len(t),len(names)));names.append(path);nv+=len(v)
    for k in x.get('children',[]):go(k,W,path)
for i in j['scenes'][0]['nodes']:go(i,np.eye(4),'')
P=np.concatenate(P);U=np.concatenate(U);T=np.concatenate(T);M=np.concatenate(M);O=np.concatenate(O);np.savez('ct/city.npz',P=P,U=U,T=T,M=M,O=O,names=names)
im=j['images'];S=[]
for k,m in enumerate(j['materials']):
    q=T[M==k];p=m.get('pbrMetallicRoughness',{});tx=p.get('baseColorTexture');uu=U[q.ravel()];e=''
    if tx:
        s=im[j['textures'][tx['index']]['source']];v=j['bufferViews'][s['bufferView']];I=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]));I.save(f'ct/m{k}.png');e=(I.size,I.mode)
    y=P[q.ravel(),1];print(k,m['name'][:38],len(q),e,m.get('alphaMode',''),p.get('baseColorFactor'),'uv',uu.min(0).round(1) if len(uu) else '',uu.max(0).round(1) if len(uu) else '','y',y.min().round(3),y.max().round(3), 'KHR' if tx and 'extensions' in tx else '')
print(sorted(set(n.split('/')[-1].split('_')[0][:20] for n in names))[:60])
