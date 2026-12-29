import sys,json,struct,io;import numpy as np;from PIL import Image
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);d=np.dtype(CT[a['componentType']]);c=NC[a['type']];st=v.get('byteStride') or d.itemsize*c
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',offset=o,count=st*(a['count']-1)+d.itemsize*c),(a['count'],d.itemsize*c),(st,1)).copy().view(d).reshape(a['count'],c);return r/np.iinfo(d).max if a.get('normalized') else r
    im=lambda i:Image.open(io.BytesIO(B[(v:=J['bufferViews'][J['images'][i]['bufferView']]).get('byteOffset',0):][:v['byteLength']]))
    out=[]
    def node(i,M):
        q=J['nodes'][i]
        if 'matrix' in q:L=np.array(q['matrix'],float).reshape(4,4).T
        else:
            x,y,z,w=q.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);L=np.eye(4);L[:3,:3]=R*np.array(q.get('scale',[1,1,1]));L[:3,3]=q.get('translation',[0,0,0])
        M=M@L
        if 'mesh' in q:
            for pr in J['meshes'][q['mesh']]['primitives']:
                if 'KHR_draco_mesh_compression' in pr.get('extensions',{}):print('DRACO');continue
                A=pr['attributes'];v=acc(A['POSITION']).astype(float);v=(np.c_[v,np.ones(len(v))]@M.T)[:,:3];ix=acc(pr['indices']).reshape(-1,3).astype(int) if 'indices' in pr else np.arange(len(v)).reshape(-1,3)
                N=acc(A['NORMAL']).astype(float)@np.linalg.inv(M[:3,:3]) if 'NORMAL' in A else None;uv=acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(v),2));out.append((q.get('name','')+'/'+J['meshes'][q['mesh']].get('name',''),v,N,uv,ix,pr.get('material')))
        for c in q.get('children',[]):node(c,M)
    for r in J['scenes'][J.get('scene',0)]['nodes']:node(r,np.eye(4))
    return J,out,im
if __name__=='__main__':
    J,O,im=load(sys.argv[1]);print(J['asset'],J.get('extensionsUsed'),'anim',len(J.get('animations',[])),'skin',len(J.get('skins',[])),'nodes',len(J['nodes']))
    for n,v,N,uv,ix,m in O:print(n[:50],len(ix),v.min(0).round(3),v.max(0).round(3),'mat',m,'uv',uv.min(0).round(2),uv.max(0).round(2))
    for i,m in enumerate(J.get('materials',[])):print(i,json.dumps(m)[:420])
    for i in range(len(J.get('images',[]))):q=im(i);print('img',i,J['images'][i].get('name'),q.size,q.mode)
