"""Zombi qadın (istifadəçinin faylı, lisenziya göstərilməyib → yalnız assets/private). python3 -I zgirl.py <glb> <iş> <istinad murad.json>; sonra pack.mjs"""
import sys
from pathlib import Path
exec((Path(__file__).resolve().parent/'suits.py').read_text().split('def pic(')[0])
sk=j['skins'][0];JN=sk['joints'];JW=np.array([G[i] for i in JN]);nm=[ND[i]['name'][4:] if ND[i]['name'][:4]=='CHR_' else ND[i]['name'] for i in JN];P0=dict(zip(nm,JW[:,3,:3]))
def bone(n):
    if 'HeadJAW' in n:return 'jaw'
    for k,v in(('Neck','neck01'),('Head','head'),('Spine1','root'),('walk','root'),('Stomach','spine03'),('Spine2','spine03')):
        if n==k:return v
    for k,v in(('ArmCollar','clavicle'),('ArmUpper','upperarm01'),('ArmForeArm','lowerarm01'),('ArmPalm','wrist'),('ArmDigit','wrist'),('Thigh','upperleg01'),('Calf','lowerleg01'),('Ankle','foot'),('Toe','toe1-1')):
        if n[1:].startswith(k):return v+'.'+n[0]
    return 'root' if 'Ass' in n else 'spine01'
MAP=[BI[bone(n)] for n in nm];JO={'root':(P0['LThigh']+P0['RThigh'])/2,'spine03':P0['Spine2'],'spine01':P0['Spine3'],'neck01':P0['Neck'],'head':P0['Head'],'jaw':P0['HeadJAW']}
for s in'LR':
    for k,v in{'clavicle':'ArmCollar','upperarm01':'ArmUpper','lowerarm01':'ArmForeArm','wrist':'ArmPalm','upperleg01':'Thigh','lowerleg01':'Calf','foot':'Ankle','toe1-1':'Toe1'}.items():JO[f'{k}.{s}']=P0[s+v]
JO['toe1-1.L']=JO['foot.L']+[0,-11,1.5]  # itələyən ayaq: yalnız x oxu ətrafında dönsün
JO['mid.R']=P0['RArmDigit31'];w=JO['wrist.L']-JO['lowerarm01.L'];JO['mid.L']=JO['wrist.L']+w*.35
p=j['meshes'][0]['primitives'][0];a=p['attributes'];v=acc(a['POSITION']).astype(float);N=acc(a['NORMAL']).astype(float);I=acc(a['JOINTS_0']).astype(int);w=acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True)+1e-9
A=np.einsum('nij,njk->nik',acc(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float),JW);M=np.einsum('nk,nkij->nij',w,A[I]);v=np.einsum('ni,nij->nj',np.c_[v,np.ones(len(v))],M)[:,:3];N=np.einsum('ni,nij->nj',N,M[:,:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
print(v.min(0),v.max(0),{k:np.round(x).tolist() for k,x in JO.items()});u=acc(a['TEXCOORD_0']).astype(float);f=acc(p['indices']).ravel().astype(int).reshape(-1,3);ww=np.zeros((len(v),len(JN)));np.add.at(ww,(np.repeat(np.arange(len(v)),4),I.ravel()),w.ravel())
q=j['bufferViews'][j['images'][0]['bufferView']];T=Image.open(io.BytesIO(B[q.get('byteOffset',0):][:q['byteLength']])).convert('RGB').resize((1024,1024),Image.LANCZOS).point(lambda t:int(t*.62))
c=(JO['root'])*[1,0,1];retarget('z9',None,MAP,{k:x-c for k,x in JO.items()},1.72/np.ptp(v[:,1]),[(v-c,N,u%1 if u.max()>1.01 or u.min()<-.01 else u,f,ww)],dict(tex=img(T,76)),5765,1900)
