"""dump.mjs nəticəsini Godot üçün GLB və teksturalara çevirir: python3 convert.py <dump> <direnis> <game>"""
import sys,json,base64,io,os,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import Glb,read_images
D,SRC,G=sys.argv[1:4]
arr=lambda s,t,k: np.frombuffer(base64.b64decode(s),t).reshape(-1,k)
def tex(b,name,size=None):
    im=Image.open(io.BytesIO(b)); im=im.convert('RGBA' if im.mode in('RGBA','LA') and np.asarray(im.convert('RGBA'))[...,3].min()<250 and name.endswith('-c') else 'RGB')
    if size and max(im.size)>size: im=im.resize([max(4,int(v*size/max(im.size))) for v in im.size],Image.LANCZOS)
    im.save(f'{G}/textures/{name}.webp',quality=90,method=5); print(name,im.size,im.mode)
# ---- silahlar + qollar
for w in ('rifle','pistol','shotgun'):
    j=json.load(open(f'{D}/vm_{w}.json')); g=Glb(); k=j['k']
    import struct
    b=open(f'{SRC}/assets/models/fparms.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; a=json.loads(b[20:20+n]); B=b[28+n:]
    def ac(i):
        q=a['accessors'][i]; v=a['bufferViews'][q['bufferView']]; t={5126:'<f4',5123:'<u2',5122:'<i2',5125:'<u4',5121:'u1',5120:'i1'}[q['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[q['type']]
        o=v.get('byteOffset',0)+q.get('byteOffset',0); z=np.dtype(t).itemsize*c; st=v.get('byteStride',z); N=q['count']
        r=np.frombuffer(B[o:o+st*(N-1)+z]+b'\0'*(st-z),'u1').reshape(N,st)[:,:z].copy().view(t).reshape(N,c)
        return r/np.iinfo(r.dtype).max if q.get('normalized') else r
    root=g.node('Rig'); gun=g.node('Gun',root); P={'body':gun}
    P['slide']=g.node('Slide',gun); P['mag']=g.node('Mag',gun); P['charge']=g.node('Charge',gun); P['trigger']=g.node('Trigger',gun)
    for n_,s in j['parts'].items():
        if n_=='low' or not s: continue
        pr=[g.prim(q['m'],arr(q['p'],'<f4',3),arr(q['nr'],'<f4',3),arr(q['uv'],'<f4',2),arr(q['i'],'<u4',3)) for q in s]
        g.node('m_'+n_,P[n_],mesh=g.mesh(n_,pr))
    sk=a['skins'][0]; nm=[a['nodes'][q]['name'].replace('.','').replace(' ','') for q in sk['joints']]
    bi={b:i for i,b in enumerate(j['bones'])}; fr0=np.array(j['clips']['idle']['fr'][0]); off=7*3+1+14
    arm=g.node('Arms',root); joints=[]; rootj=g.node('ArmRoot',arm)
    for q in nm:
        if q in bi: o=off+bi[q]*7; joints.append(g.node(q,rootj,translation=fr0[o:o+3].tolist(),rotation=fr0[o+3:o+7].tolist()))
        else: joints.append(rootj); print('kök',q)
    ibm=ac(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float).copy(); ibm[:,:3,3]*=k
    pr=a['meshes'][0]['primitives'][0]; A=pr['attributes']
    m=g.prim('arms',ac(A['POSITION'])*k,ac(A['NORMAL']),ac(A['TEXCOORD_0']),ac(pr['indices']).reshape(-1,3),ac(A['JOINTS_0']),ac(A['WEIGHTS_0']))
    g.node('ArmsMesh',root,mesh=g.mesh('arms',[m]),skin=g.skin(joints,ibm))
    idx=[(P['body'],0),(P['slide'],7),(P['mag'],14),(P['charge'],22),(P['trigger'],29)]
    meta={q:j[q] for q in('muzzle','eject','sight','adsZ','slideD') if q in j}; meta['clips']={}
    for c,v in j['clips'].items():
        F=np.array(v['fr']); N=len(F); t=np.arange(N)/max(1,N-1)*v['sec']
        tr=[]
        for nd,o in idx+[(joints[i],off+bi[q]*7) for i,q in enumerate(nm) if q in bi]:
            q=F[:,o+3:o+7].copy(); q/=np.linalg.norm(q,axis=1,keepdims=True)
            for i in range(1,N):
                if (q[i]*q[i-1]).sum()<0: q[i]*=-1
            tr+= [(nd,'translation',F[:,o:o+3]),(nd,'rotation',q)]
        vis=F[:,21]; tr.append((P['mag'],'scale',np.repeat(np.maximum(vis,.001)[:,None],3,1)))
        g.anim(c,t,tr); meta['clips'][c]=v['sec']
    g.save(f'{G}/models/vm_{w}.glb'); json.dump(meta,open(f'{G}/data/vm_{w}.json','w')); print(w,j['parts'].keys(),{n:[q['m'] for q in s] for n,s in j['parts'].items()})
    # dünya modeli (3-cü şəxs, menyu, yerdə)
    g=Glb(); s=j['parts']['low'] or sum((j['parts'][q] for q in('body','slide','charge','trigger')),[]); s=[q for q in s if q['m'] not in('dot','lens')]
    g.node('Gun',mesh=g.mesh('w_'+w,[g.prim(q['m'],arr(q['p'],'<f4',3),arr(q['nr'],'<f4',3),arr(q['uv'],'<f4',2),arr(q['i'],'<u4',3)) for q in s])); g.save(f'{G}/models/w_{w}.glb')
for f,z in (('m4a1',1024),('pistol',1024),('r870',1024),('fparms',1024)):
    for m,(d,p) in read_images(f'{SRC}/assets/models/{f}.glb').items():
        for q,b in d.items(): tex(b,f'{m}-{q}',z if q!='o' else 512)
        print(m,{x:y for x,y in p.items() if 'Texture' not in x})
# ---- əsgərlər
for c in ('elvin','murad'):
    j=json.load(open(f'{D}/ch_{c}.json')); src=json.load(open(f'{SRC}/assets/characters/{c}.json'))
    for q,t in (('c','tex'),('n','nrm'),('o','orm')): tex(base64.b64decode(src[t].split(',')[1]),f'{c}-{q}',2048 if q=='c' else 1024)
    J=np.array(j['J']); par=j['par']; L=j['lods'][0]; p=arr(L['p'],'<f4',3); nr=arr(L['nr'],'<f4',3); uv=arr(L['uv'],'<f4',2); ix=arr(L['i'],'<u4',3); si=arr(L['si'],'u1',4); sw=arr(L['sw'],'<f4',4); sw=sw/sw.sum(1,keepdims=True)
    names=[b.replace('.','_').replace('01','').replace('1-1','') for b in j['bones']]
    def build(out,ix,clips):
        g=Glb(); r=g.node('Char'); nd=[]; 
        for i,b in enumerate(names): nd.append(g.node(b,r if par[i]<0 else nd[par[i]],translation=(J[i]-(J[par[i]] if par[i]>=0 else 0)).tolist()))
        wb=g.node('weapon',nd[names.index('spine')]); ibm=np.repeat(np.eye(4)[None],len(nd)+1,0); ibm[:len(nd),:3,3]=-J
        u=np.unique(ix); mp=np.zeros(len(p),int); mp[u]=np.arange(len(u))
        g.node('Body',mesh=g.mesh('body',[g.prim(c,p[u],nr[u],uv[u],mp[ix],si[u],sw[u])]),skin=g.skin(nd+[wb],ibm))
        for n,v in clips.items():
            F=np.array(v['fr']); N=len(F)
            if v['loop']: F=np.vstack([F,F[:1]]); t=np.arange(N+1)/N*v['sec']
            else: t=np.arange(N)/max(1,N-1)*v['sec']
            def Q(a):
                a=a/np.linalg.norm(a,axis=1,keepdims=True)
                for i in range(1,len(a)):
                    if (a[i]*a[i-1]).sum()<0: a[i]*=-1
                return a
            tr=[(nd[0],'translation',F[:,:3])]+[(nd[i],'rotation',Q(F[:,7+i*4:11+i*4].copy())) for i in range(len(nd))]
            o=7+len(nd)*4; tr+= [(wb,'translation',F[:,o:o+3]),(wb,'rotation',Q(F[:,o+3:o+7].copy()))]
            g.anim(n,t,tr)
        g.save(f'{G}/models/{out}.glb'); print(out,len(ix),'üçbucaq')
    build(c,ix,j['clips'])
    if c=='murad':  # oyunçunun öz bədəni: baş, qol və sinənin yuxarısı kameraya görə çıxarılır
        cut={i for i,b in enumerate(names) if any(x in b for x in('neck','head','jaw','clavicle','arm','wrist'))}
        dom=si[np.arange(len(p)),sw.argmax(1)]; bad=np.isin(dom,list(cut))|(p[:,1]>1.34); build('pbody',ix[~bad[ix].any(1)],{k:v for k,v in j['clips'].items() if k in('idle_low','walk_low','run_low','crouch_aim','crouch_low','strafe_l','strafe_r')})
