"""Kiçik GLB oxuyucu/yazıcı (numpy). Skelet, animasiya və rəng dəstəyi var."""
import json, struct, numpy as np
CT={'f4':5126,'u2':5123,'u4':5125,'u1':5121}
TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}
class Glb:
    def __init__(s): s.j=dict(asset=dict(version='2.0',generator='son-movqe'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[]); s.b=bytearray(); s.m={}
    def acc(s,a,target=None,norm=False,mm=False):
        a=np.ascontiguousarray(a); k=a.dtype.str[1:]; 
        while len(s.b)%4: s.b.append(0)
        v=dict(buffer=0,byteOffset=len(s.b),byteLength=a.nbytes)
        if target: v['target']=target
        s.b+=a.tobytes(); s.j['bufferViews'].append(v)
        n=1 if a.ndim==1 else a.shape[1]; d=dict(bufferView=len(s.j['bufferViews'])-1,componentType=CT[k],count=len(a),type=TY[n])
        if norm: d['normalized']=True
        if mm: d['min']=np.atleast_1d(a.min(0)).tolist(); d['max']=np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def mat(s,name,double=False):
        if name not in s.m: s.m[name]=len(s.j['materials']); s.j['materials'].append(dict(name=name,doubleSided=double))
        return s.m[name]
    def prim(s,mat,p,n,uv,i,si=None,sw=None,col=None,uv2=None):
        A=dict(POSITION=s.acc(p.astype('<f4'),34962,mm=True),NORMAL=s.acc(n.astype('<f4'),34962))
        if uv is not None: A['TEXCOORD_0']=s.acc(uv.astype('<f4'),34962)
        if uv2 is not None: A['TEXCOORD_1']=s.acc(uv2.astype('<f4'),34962)
        if col is not None: A['COLOR_0']=s.acc((np.clip(col,0,1)*255).round().astype('<u1'),34962,norm=True)
        if si is not None: A['JOINTS_0']=s.acc(si.astype('<u1'),34962); A['WEIGHTS_0']=s.acc(sw.astype('<f4'),34962)
        return dict(attributes=A,indices=s.acc(i.astype('<u2' if len(p)<65536 else '<u4').ravel(),34963),material=s.mat(mat))
    def mesh(s,name,prims): s.j['meshes'].append(dict(name=name,primitives=prims)); return len(s.j['meshes'])-1
    def node(s,name,parent=None,**k):
        s.j['nodes'].append(dict(name=name,**k)); i=len(s.j['nodes'])-1
        if parent is None: s.j['scenes'][0]['nodes'].append(i)
        else: s.j['nodes'][parent].setdefault('children',[]).append(i)
        return i
    def skin(s,joints,ibm): s.j.setdefault('skins',[]).append(dict(joints=joints,inverseBindMatrices=s.acc(ibm.transpose(0,2,1).reshape(-1,16).astype('<f4')))); return len(s.j['skins'])-1
    def anim(s,name,times,tr):
        """tr: [(node, 'translation'|'rotation'|'scale', array)]"""
        t=s.acc(np.asarray(times,'<f4'),mm=True); S=[];C=[]
        for n,p,a in tr:
            a=np.asarray(a,'<f4')
            if np.ptp(a,axis=0).max()<1e-6: o=s.acc(a[:1]); ti=s._t0()
            else: o=s.acc(a); ti=t
            S.append(dict(input=ti,output=o,interpolation='LINEAR')); C.append(dict(sampler=len(S)-1,target=dict(node=n,path=p)))
        s.j.setdefault('animations',[]).append(dict(name=name,samplers=S,channels=C))
    def _t0(s):
        if not hasattr(s,'t0'): s.t0=s.acc(np.zeros(1,'<f4'),mm=True)
        return s.t0
    def save(s,f):
        if not s.j['materials']: del s.j['materials']
        s.j['buffers']=[dict(byteLength=len(s.b))]; h=json.dumps(s.j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); b=bytes(s.b)+b'\0'*(-len(s.b)%4)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(h)+len(b))+struct.pack('<I4s',len(h),b'JSON')+h+struct.pack('<I4s',len(b),b'BIN\0')+b)
def read_images(f):
    """material adı → {'c','n','o','e': baytlar}"""
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
    def im(t):
        t=g['textures'][t['index']]; k=t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source')); v=g['bufferViews'][g['images'][k]['bufferView']]; o=v.get('byteOffset',0); return B[o:o+v['byteLength']]
    r={}
    for m in g['materials']:
        p=m.get('pbrMetallicRoughness',{}); d={}
        for k,t in (('c',p.get('baseColorTexture')),('o',p.get('metallicRoughnessTexture')),('n',m.get('normalTexture')),('e',m.get('emissiveTexture'))):
            if t: d[k]=im(t)
        r[m['name']]=(d,p)
    return r
