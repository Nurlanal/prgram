"""Aysel = "tara" (freenomad, CC BY 4.0; Daz Genesis 8 əsaslı) + üst geyim/çəkmə/çanta "Apocalypse: Geared Survivor" (CatBYTE Studio, CC BY-NC 4.0). Yalnız assets/private.
python3 -I tara.py <cam.glb> <iş> <istinad murad.json> <fem.glb> <tara.glb> <sadələşdirilmiş m.json qovluğu>; sonra pack.mjs"""
import sys
from pathlib import Path
SRC=(Path(__file__).resolve().parent/'suits.py').read_text();exec(SRC.split('\nA,Bc,D,E,F_=')[0].replace('Path(__file__)','Path(%r)'%__file__))
CAP={};retarget0=retarget
def retarget(nm,J,MAP,JO,scale,Ms,tex,n0,n1):CAP[nm]=(MAP,JO,scale,Ms)
_img=img;img=lambda m,q=80:m
COAT=[71,81,83,91,95,97,99];_p=person
def person(nm,objs,H_,cells,size,**k):
    global ATL
    CAP['f']=1;return _p(nm,COAT,H_,cells,size,**k)
_C=Image.new;exec(SRC.split('CC BY-NC 4.0 →')[1].split('\n',1)[1]);Image.new=_C
fMAP,fJ,fs,fP=CAP['aysel'];b=open(sys.argv[4],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
tx={m['name']:pic(m['pbrMetallicRoughness']['baseColorTexture'],1024 if m['name']=='Apoca_Gear' else 512) for m in j['materials'] if m['name'] in('Apoca_Gear','Hoodie')}
nx={m['name']:flipg(pic(m['normalTexture'],1024 if m['name']=='Apoca_Gear' else 512)) for m in j['materials'] if m['name'] in tx and 'normalTexture' in m}
# ---- tara ----
b=open(sys.argv[5],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];ND=j['nodes'];G.clear()
for r in j['scenes'][0]['nodes']:walk(r,np.eye(4))
P0={re.sub(r'_\d+$','',x.get('name','')):G[i][3,:3] for i,x in enumerate(ND) if i in G}
def bone(n):
    n=re.sub(r'_\d+$','',n);q={'hip':'root','pelvis':'root','abdomenLower':'spine03','abdomenUpper':'spine03','chestLower':'spine01','chestUpper':'spine01','neckLower':'neck01','neckUpper':'neck01','head':'head'}.get(n)
    if q:return q
    m=re.match(r'([lr])(Collar|Shldr|Forearm|Hand|Thumb|Carpal|Index|Mid|Ring|Pinky|Thigh|Shin|Foot|Metatarsals|Toe|SmallToe|BigToe)',n)
    if m:return {'Collar':'clavicle','Shldr':'upperarm01','Forearm':'lowerarm01','Thigh':'upperleg01','Shin':'lowerleg01','Foot':'foot','Metatarsals':'foot','Toe':'toe1-1','SmallToe':'toe1-1','BigToe':'toe1-1'}.get(m[2],'wrist')+'.'+m[1].upper()
    return 'spine01' if 'Pectoral' in n else 'head'
JO={'root':(P0['lThighBend']+P0['rThighBend'])/2,'spine03':P0['abdomenLower'],'spine01':P0['chestLower'],'neck01':P0['neckLower'],'head':P0['head'],'jaw':P0['head']+[0,.02,.05]}
for s in'LR':
    for k,v in{'clavicle':'Collar','upperarm01':'ShldrBend','lowerarm01':'ForearmBend','wrist':'Hand','mid':'Mid2','upperleg01':'ThighBend','lowerleg01':'Shin','foot':'Foot','toe1-1':'Toe'}.items():JO[f'{k}.{s}']=P0[s.lower()+v]
for q in('spine03','spine01'):JO[q]=JO['root']+(JO['neck01']-JO['root'])*((fJ[q]-fJ['root'])[1]/(fJ['neck01']-fJ['root'])[1])   # onurğa bölgüsü gödəkçəninki ilə eyni
CH={'clavicle':'upperarm01','upperarm01':'lowerarm01','lowerarm01':'wrist','upperleg01':'lowerleg01','lowerleg01':'foot','foot':'toe1-1'};ch=lambda b:BI.get({'root':'spine03','spine03':'spine01','spine01':'neck01','neck01':'head'}.get(b)or(CH.get(b.split('.')[0],'?')+'.'+b.split('.')[-1]),-1)
def frame(JO):
    old=np.array([JO[b] for b in BN]);new=np.zeros_like(old);Rm=[np.eye(3)]*22
    for i,b in enumerate(BN):
        p=PAR[i];new[i]=old[i] if p<0 else new[p]+Rm[p]@(old[i]-old[p]);s,_,sd=b.partition('.')
        if sd and s in CH:c=BI[f'{CH[s]}.{sd}'];Rm[i]=swing(old[c]-old[i],RJ[c]-RJ[i])
        elif s=='wrist':Rm[i]=swing(JO['mid.'+sd]-old[i],RT[i]-RJ[i])
    return old,new,Rm
def skin(v,N,bw,old,new,Rm,Sm=None):
    vv=np.zeros_like(v);nn=np.zeros_like(v)
    for i in range(22):
        q=bw[:,i:i+1]
        if q.any():
            x=(v-old[i])@Rm[i].T
            if Sm is not None:x=x@Sm[i]
            vv+=q*(x+new[i]);nn+=q*(N@Rm[i].T)
    return vv,nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-9)
to,tn,tR=frame(JO)
# sadələşdirilmiş hissələr
Q=sys.argv[6];mj=json.load(open(Q+'/m.json'));mb=open(Q+'/m.bin','rb').read();PT={}
for p in mj['parts']:
    n,o=p['nv'],p['o'];PT[p['mat']]=(np.frombuffer(mb,'<f4',n*3,o).reshape(-1,3).astype(float),np.frombuffer(mb,'<f4',n*3,o+n*12).reshape(-1,3).astype(float),np.frombuffer(mb,'<f4',n*2,o+n*24).reshape(-1,2).astype(float),np.frombuffer(mb,'<u4',p['nt']*3,o+n*32).astype(int).reshape(-1,3))
# bədən çəkiləri (paltar üçün ən yaxın nöqtə)
bv,bw_=[],[]
for x in ND:
    if 'skin' not in x:continue
    JN=j['skins'][x['skin']]['joints'];MP=np.array([BI[bone(ND[i].get('name',''))] for i in JN])
    for p in j['meshes'][x['mesh']]['primitives']:
        a=p['attributes'];v=acc(a['POSITION']).astype(float);I=acc(a['JOINTS_0']).astype(int);w=acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True)+1e-9;ib=acc(j['skins'][x['skin']]['inverseBindMatrices']).reshape(-1,4,4).astype(float);A=np.einsum('nij,njk->nik',ib,np.array([G[i] for i in JN]));M=np.einsum('nk,nkij->nij',w,A[I]);v=np.einsum('ni,nij->nj',np.c_[v,np.ones(len(v))],M)[:,:3]
        W2=np.zeros((len(v),22));np.add.at(W2,(np.repeat(np.arange(len(v)),4),MP[I].ravel()),w.ravel());bv.append(v);bw_.append(W2)
bv=np.concatenate(bv);bw_=np.concatenate(bw_)
def near(v):
    o=np.zeros((len(v),22))
    for i in range(0,len(v),400):
        d=((v[i:i+400,None]-bv[None])**2).sum(2);k=np.argpartition(d,6,1)[:,:6];x=1/(np.take_along_axis(d,k,1)+1e-6);x/=x.sum(1,keepdims=True);o[i:i+400]=(bw_[k]*x[...,None]).sum(1)
    return o
SX,SY=2048,1024;C=Image.new('RGBA',(SX,SY),(30,28,26,255));NMAP=Image.new('RGB',(SX,SY),(128,128,255));cell={'Apoca_Gear':(0,0,1024),'Hoodie':(1024,0,512),'Face':(1536,0,512),'Arms':(1024,512,512),'Hair_Base':(1536,512,256),'Scalp':(1792,512,256),'Irises':(1536,768,128),'Eyelashes':(1664,768,128),'Torso':(1792,768,256),'pants':(1536,896,128)}
for m in j['materials']:
    k=m['name']
    if k not in cell or k=='pants':continue
    x,y,s=cell[k];t=pic(m['pbrMetallicRoughness']['baseColorTexture'],s,'RGBA')
    if k=='Eyelashes':t=Image.merge('RGBA',[Image.new('L',(s,s),14)]*3+[t.getchannel('A').point(lambda v:min(255,v*2))])
    if k in('Hair_Base','Scalp'):
        r,g,b_,a=t.split();t=Image.merge('RGBA',(r.point(lambda v:int(v*.95)+14),g.point(lambda v:int(v*.8)+9),b_.point(lambda v:int(v*.68)+6),a.point(lambda v:min(255,int(v*(1.5 if k=='Hair_Base' else 1.7))))))
    if k in('Face','Arms','Torso'):t=t.point(lambda v:int(v*.78)).convert('RGB').convert('RGBA')
    C.paste(t,(x,y))
for k,t in tx.items():C.paste(t,cell[k][:2])
for k,t in nx.items():NMAP.paste(t,cell[k][:2])
# şalvar: tünd boz-yaşıl kətan toxunuşu
rg=np.random.default_rng(3);z=rg.normal(0,5,(128,128,1))+np.sin(np.arange(128)*np.pi/2)[None,:,None]*3;C.paste(Image.fromarray(np.clip(np.array([54,55,47])+z,0,255).astype('u1')),cell['pants'][:2])
def uvc(k,u):x,y,s=cell[k];u=np.clip(u%1.0 if (u.min()<-.01 or u.max()>1.01) else u,.003,.997);return np.c_[(x+u[:,0]*s)/SX,(y+u[:,1]*s)/SY]
O=[];TW={}
H22=lambda n:np.eye(22)[np.full(n,BI['head'])]
for k,(v,N,u,f) in PT.items():
    if k in('Hair_Base','Scalp','Eyelashes','defaultMat'):w=H22(len(v))
    elif k in('Irises','Sclera','Pupils','EyeSocket'):w=H22(len(v))
    else:w=near(v)
    c={'Lips':'Face','Ears':'Face','EyeSocket':'Face','Sclera':'Irises','Pupils':'Irises','Fingernails':'Arms','belt':'pants'}.get(k,k)
    if k=='defaultMat':u=u*0+[.5,.5];c='Eyelashes'
    if c=='pants':
        u=(np.c_[np.arctan2(v[:,2],np.abs(v[:,0])-.1)*.32,v[:,1]*1.1]);t=np.floor(u[f].mean(1)*2)/2;kq=np.c_[f.ravel(),np.repeat(t*2,3,0).astype(int)];uq,ix=np.unique(kq,axis=0,return_inverse=True);u=(u[uq[:,0]]-uq[:,1:]/2)*1.6+.05;v,N,w=v[uq[:,0]],N[uq[:,0]],w[uq[:,0]];f=ix.reshape(-1,3);u=np.clip(u,0,1)
    else:u=uvc(c,u);
    if c=='pants':x,y,s=cell['pants'];u=np.c_[(x+4+u[:,0]*(s-8))/SX,(y+4+u[:,1]*(s-8))/SY]
    if k=='Arms' or k=='Fingernails':q=w[:,[BI['wrist.L'],BI['wrist.R']]].sum(1);f=f[(q[f].min(1)>.25)]
    if k=='Torso':f=f[v[f][:,:,1].min(1)>JO['neck01'][1]-.035]
    if k=='pants':f=f[v[f][:,:,1].max(1)<JO['root'][1]+.10]
    if k=='pants':   # balaqlar çəkmənin içinə yığılır
        f=f[v[f][:,:,1].max(1)>.47];q=np.clip((.75-v[:,1])/.2,0,1)[:,None]*(v[:,1]<.75)[:,None];sd=np.where(v[:,:1]>0,1,-1);a_,b_=JO['lowerleg01.L'],JO['foot.L'];t=np.clip((a_[1]-v[:,1])/(a_[1]-b_[1]),0,1)[:,None];cx=np.c_[sd[:,0]*(a_[0]+(b_[0]-a_[0])*t[:,0]),v[:,1],a_[2]+(b_[2]-a_[2])*t[:,0]-.01];d=(v-cx)*[1,0,1];r=np.linalg.norm(d,axis=1,keepdims=True)+1e-6;v=v-d*(1-np.minimum(1,.062/r))*q
    if k=='belt':continue
    V,NN=skin(v,N,w,to,tn,tR);O.append((V,NN,u,f,w))
allV=np.concatenate([o[0][np.unique(o[3])] for o in O]);top=PT['Scalp'][0][:,1].max();sc=1.70/(tn[BI['head']][1]+top-JO['head'][1]-min(bv[:,1].min(),0));print('miqyas',sc)
# gödəkçə: sağqalan modelin bədəni taranın oynaqlarına oturdulur
fo,fn,fR=frame(fJ);Sm=[]
for i,b_ in enumerate(BN):
    c=ch(b_);s=b_.split('.')[0]
    if c<0:Sm.append(np.eye(3)*fs);continue
    a=fn[c]-fn[i];t=tn[c]-tn[i];d=a/np.linalg.norm(a);k=np.linalg.norm(t)*sc/np.linalg.norm(a);wd={'root':1.12,'spine03':1.12,'spine01':1.10,'upperarm01':1.0,'lowerarm01':1.02,'clavicle':1.08}.get(s,1.05)*fs;Sm.append(np.eye(3)*wd+np.outer(d,d)*(k-wd));print(b_,round(k/fs,2),end=' ')
print();FA={(1024,0):'Hoodie',(0,0):'Apoca_Gear'}
newF=tn*sc
for v,N,u,f,w in fP:
    bw=np.zeros((len(v),22));[bw.__setitem__((slice(None),fMAP[q]),bw[:,fMAP[q]]+w[:,q]) for q in range(w.shape[1])];bw/=bw.sum(1,keepdims=True)+1e-9
    V,NN=skin(v,N,bw,fo,newF,fR,Sm);O.append((V/sc,NN,u,f,bw))
V=np.concatenate([o[0] for o in O])*sc;F=[];o_=0
for o in O:F.append(o[3]+o_);o_+=len(o[0])
F=np.concatenate(F);us=np.unique(F);y0=V[us][:,1].min();V[:,1]-=y0;new=tn*sc;new[:,1]-=y0;print('üçb.',len(F),V[us].min(0).round(2),V[us].max(0).round(2))
dump('aysel',V,np.concatenate([o[1] for o in O]),np.concatenate([o[2] for o in O]),F,np.concatenate([o[4] for o in O]),dict(name='aysel',bones=BN,par=PAR,J=new.round(4).tolist(),tail=(new+(RT-RJ)).round(4).tolist(),t0=len(F),t1=4200,tex=_img(C,80),nrm=_img(NMAP.resize((1024,512),Image.LANCZOS),76)))
