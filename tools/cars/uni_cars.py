"""uni.py çıxarışı (m.json/m.bin) → oyunun maşın formatı. python3 -I uni_cars.py <u qovluğu> <tekstura kökü> <iş> <repo> <şrift> [açarlar]
Hissələr <iş>/<ad>/ içinə .v/.i, atlaslar assets/(models|private)/<ad>-{c,n,o}.webp; ön tərəf -X-ə baxır, təkər altı y=0."""
import sys,json,os,re,numpy as np
from PIL import Image,ImageDraw,ImageFont
U,TR,W,R,FT=sys.argv[1:6];ONLY=sys.argv[6:]
RZ=lambda v:v[:,[2,1,0]]*[-1,1,1]   # ön +z idi
RN=lambda v:v[:,[2,1,0]]*[1,1,-1]   # ön -z idi
RX=lambda v:v*[-1,1,-1]             # ön +x idi
# cell: material→(x,y,ölçü); flat: material→(rəng 0..1,kobudluq,metal); paint: rəng verilən material; glass; skip; t: (yaxın,uzaq) üçbucaq
C=dict(
 zil=dict(pub=0,L=7.2,rot=RZ,size=1536,on=512,cell={'zil131_army':(0,0,1536)},glass=['glass'],t={'zil131_army':(13500,3000),'glass':(300,120)}),
 cor=dict(pub=1,L=4.23,rot=RZ,size=768,on=0,cell={'Mat_2':(512,0,256),'Default_Material':(512,256,256),'Default_Material_0':(0,0,512)},glass=['material'],pr=(0,0,512,512),t={'*':(9999,1100)}),
 shvan=dict(pub=1,L=4.95,rot=RX,size=1024,on=0,cell={'UCB_BOTTOM':(0,0,512),'RB1c_Tire_1k':(512,0,512),'UCB_Interiors_1':(0,512,512),'UCB_Lights_and_Glass':(512,512,512)},paint='Shvan92_bodymat',glass=['UCB_Lights_and_Glass_Transperent'],skip=['Numberplates_Misk_U','Carbadges_misc_U'],t={'Shvan92_bodymat':(5600,1300),'UCB_BOTTOM':(3600,700),'UCB_Interiors_1':(2200,200),'RB1c_Tire_1k':(2200,500)}),
 scl=dict(pub=0,L=5.05,rot=RN,size=1024,on=0,cell={'Paint':(0,0,640),'Rim':(640,0,384),'Badges_Wheel':(640,0,384),'Interiors':(640,384,256),'Tire':(640,640,256),'Glass_Inner_Taillights':(0,640,256),'Nameplate':(256,640,256)},pr=(0,0,640,640),glass=['Window_Glass'],skip=['Badges_Interior','Badges_Body_01','Badges_Body_02','Glass_Headlights','Glass_Taillights_Clear','Glass_Taillights_Red','Glass_Taillights_Amber','Rotor','Plastic_Rim'],
  flat={'Chrome':((.62,.62,.64),.15,.95),'Chrome_Mirror':((.7,.7,.72),.05,1),'Headlights':((.62,.66,.70),.08,.5),'Glass_Inner_Headlights':((.34,.37,.40),.05,.2),'Taillights':((.32,.02,.015),.1,0),'Reverselights':((.6,.6,.6),.15,.2),'Plastic':((.05,.05,.05),.6,0),'Plastic2':((.06,.06,.06),.6,0),'Rubber':((.02,.02,.02),.8,0),'Black':((.01,.01,.01),.7,0),'Chassis':((.03,.03,.03),.9,0)},
  t={'Paint':(6200,1500),'Rim':(2600,420),'Interiors':(1900,220),'Chrome':(1300,160),'Tire':(1300,320),'Plastic':(900,160),'Rubber':(700,120),'Headlights':(260,60),'Taillights':(260,60),'Glass_Inner_Headlights':(260,60),'Glass_Inner_Taillights':(300,80),'Badges_Wheel':(120,0),'Nameplate':(160,40),'Window_Glass':(700,200),'*':(400,60)}),
 gcl=dict(pub=0,L=4.66,rot=RZ,size=64,on=0,cell={},paint='Material.001',glass=['Material.004','Material.005'],
  flat={'Material.006':((.55,.56,.58),.2,.95),'Material.007':((.02,.02,.02),.85,0),'Material.002':((.02,.02,.022),.35,.2),'Material.003':((.012,.012,.012),.6,0),'Material.008':((.01,.01,.01),.8,0),'Material.009':((.015,.015,.015),.75,0),'Material.015':((.62,.63,.65),.18,.95),'Material.014':((.55,.58,.62),.12,.3),'Material.012':((.10,.004,.004),.3,0),'Material.013':((.45,.012,.01),.15,0)},t={'Material.006':(1900,420),'Material.007':(1700,420),'Material.001':(4100,1100),'*':(9999,220)}),
 a200=dict(pub=0,L=4.55,rot=RZ,size=1024,on=0,cell={'M_Ext_Image':(0,0,512),'emiss':(0,0,512),'M_Ext_Wheel':(512,0,512),'M_Ext_ChromePlastic':(0,512,256),'M_Int_Image':(256,512,256)},paint='Car_Paint',glass=['Windwos','D_Glass','M_Ext_Glass'],
  flat={'Red_glass':((.30,.012,.01),.08,0),'M_Int_Leather':((.035,.034,.034),.6,0),'M_Int_Leather02':((.05,.045,.042),.6,0),'M_Int_Leather03':((.03,.03,.03),.6,0),'M_Int_Cloth':((.05,.05,.052),.9,0),'M_Int_Cloth02':((.12,.115,.11),.9,0),'M_Int_ChromePlastic':((.04,.04,.042),.4,.2)},skip=['M_Int_Image02'],
  t={'Car_Paint':(7000,1700),'M_Ext_ChromePlastic':(6500,1000),'M_Ext_Wheel':(2200,500),'M_Int_Leather':(1500,120),'M_Int_ChromePlastic':(700,60),'M_Int_Leather02':(400,40),'M_Int_Image':(500,0),'M_Int_Cloth02':(260,40),'M_Int_Cloth':(260,40),'M_Int_Leather03':(160,0),'M_Ext_Image':(1100,220),'emiss':(500,120),'*':(420,140)}),
 bus=dict(src='city',re='^City_Bus',pub=1,L=9.6,rot=None,size=1024,on=0,cell='auto',glass=[],t={'*':(9999,1500)}),
)
def open_(f):return Image.open(f if f.startswith('/') else TR+'/'+f)
srgb=lambda c:tuple(int(255*min(1,max(0,x))**.4545) for x in c[:3])
for k,c in C.items():
    if ONLY and k not in ONLY:continue
    s=c.get('src',k);J=json.load(open(f'{U}/{s}/m.json'));B=open(f'{U}/{s}/m.bin','rb').read();M=J['mats'];S=c['size'];out=f'{W}/{k}';os.makedirs(out,exist_ok=True)
    for f in os.listdir(out):os.remove(out+'/'+f)
    P=[p for p in J['parts'] if (not c.get('re') or re.match(c['re'],p['name'].split('GLTF_SceneRootNode/')[-1])) and p['mat'] not in c.get('skip',[])]
    G={}
    for p in P:
        n,o=p['nv'],p['o'];v=np.frombuffer(B,'f4',n*3,o).reshape(-1,3).astype(float);N=np.frombuffer(B,'f4',n*3,o+n*12).reshape(-1,3).astype(float);u=np.frombuffer(B,'f4',n*2,o+n*24).reshape(-1,2).astype(float);t=np.frombuffer(B,'u4',p['nt']*3,o+n*32).astype(int);G.setdefault(p['mat'],[]).append((v,N,u,t))
    if c['rot'] is None:   # uzun ox X-ə çevrilir
        a=np.concatenate([q[0] for g in G.values() for q in g]);e=np.ptp(a,0);c['rot']=RZ if e[2]>e[0] else (lambda v:v)
    al=np.concatenate([c['rot'](q[0]) for g in G.values() for q in g]);lo,hi=al.min(0),al.max(0);sc=c['L']/(hi[0]-lo[0]);ce=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])
    if c['cell']=='auto':   # hər teksturalı material bir xana
        ms=[m for m in G if M[m]['t']];n=int(np.ceil(np.sqrt(len(ms)+1)));q=S//n;c['cell']={m:(i%n*q,i//n*q,q) for i,m in enumerate(ms)};c['free']=(((n*n-1)%n)*q,(n-1)*q);print(k,ms)
    A=Image.new('RGB',(S,S),(30,30,30));NM=Image.new('RGB',(S,S),(128,128,255));O=Image.new('RGB',(S,S),(255,160,0));fl={};fi=0
    fx,fy=c.get('free',(S-128 if S>64 else 0,S-128 if S>64 else 0));fs=16 if S>64 else 8
    for m in G:
        q=M[m]
        if m in c['cell']:
            x,y,w=c['cell'][m]
            if q['t']:
                im=open_(q['t']).convert('RGBA').resize((w,w),Image.LANCZOS);im=Image.composite(im.convert('RGB'),Image.new('RGB',(w,w),(24,24,24)),im.getchannel('A')) if m!='Nameplate' else im.convert('RGB')
                if k!='scl' or m not in('Paint','Rim','Badges_Wheel'):im=Image.fromarray((np.asarray(im)*np.clip([z**.4545 for z in q['c'][:3]],0,1)).astype('u1'))
                A.paste(im,(x,y))
            if q.get('n') and c['on']:NM.paste(open_(q['n']).convert('RGB').resize((w,w),Image.LANCZOS),(x,y))
            if q.get('mr'):r,g,b=open_(q['mr']).convert('RGB').resize((w,w),Image.LANCZOS).split();O.paste(Image.merge('RGB',(Image.new('L',(w,w),255),g,b)),(x,y))
            else:O.paste((255,int(max(.12,q['r'])*255),int(min(q['m'],.5)*255)),(x,y,x+w,y+w))
        elif m not in c['glass']:
            col,r,me=c.get('flat',{}).get(m,(q['c'],q['r'],q['m']))
            if m==c.get('paint'):col,r,me=(1,1,1),.30,.0
            x,y=fx+fi%4*fs,fy+fi//4*fs;fi+=1;A.paste(srgb(col),(x,y,x+fs,y+fs));O.paste((255,int(r*255),int(me*255)),(x,y,x+fs,y+fs));fl[m]=((x+fs/2)/S,(y+fs/2)/S)
            if m==c.get('paint'):c['pr']=(x,y,x+fs,y+fs)
    if k=='scl':   # Azərbaycan nömrəsi
        x,y,w=c['cell']['Nameplate'];d=ImageDraw.Draw(A)
        for y0,y1 in((.36,.67),(.67,1)):
            d.rectangle((x,y+y0*w,x+w,y+y1*w),fill=(188,190,186));d.rectangle((x+2,y+y0*w+3,x+w-3,y+y1*w-3),outline=(20,20,20),width=2);d.text((x+w/2,y+(y0+y1)/2*w),'90-MS-600',font=ImageFont.truetype(FT,52),fill=(16,16,18),anchor='mm')
    meta=[]
    for i,(m,g) in enumerate(G.items()):
        vv,nn,uu,tt=[],[],[],[];o=0
        for v,N,u,t in g:
            v=(c['rot'](v)-ce)*sc;N=c['rot'](N)
            if m in c['cell']:
                x,y,w=c['cell'][m];ix=t
                if len(u) and (u.min()<-.002 or u.max()>1.002):
                    T=t.reshape(-1,3);big=np.ptp(u[T],axis=1).max(1)>1.02;sh=np.floor(u[T].mean(1)+1e-6);key=np.c_[t,np.repeat(sh,3,0)].astype(int);uq,ix=np.unique(key,axis=0,return_inverse=True);ix=ix.ravel();v,N,u=v[uq[:,0]],N[uq[:,0]],u[uq[:,0]]-uq[:,1:]
                    if big.mean()>.02:print('  təkrarlanan UV',k,m,round(float(big.mean()),2))
                u=np.clip(u,.002,.998);u=np.c_[(x+u[:,0]*w)/S,(y+u[:,1]*w)/S];t=ix
            else:u=np.tile(fl.get(m,(.5,.5)),(len(v),1))
            N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9);vv.append(v);nn.append(N);uu.append(u);tt.append(t+o);o+=len(v)
        D=np.c_[np.concatenate(vv),np.concatenate(nn),np.concatenate(uu)].astype('<f4');t=np.concatenate(tt).astype('<u4')
        # eyni təpələr birləşdirilir ki, sadələşdirmə işləsin
        q=np.c_[np.round(D[:,:3],4),np.round(D[:,3:6],1),np.round(D[:,6:],4)];_,ii,iv=np.unique(q,axis=0,return_index=True,return_inverse=True);D=D[ii];t=iv.ravel()[t].reshape(-1,3);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])].astype('<u4')
        D.tofile(f'{out}/p{i}.v');t.tofile(f'{out}/p{i}.i');meta.append(dict(f=f'p{i}',m=m,g='glass' if m in c['glass'] else 'body',t=c['t'].get(m,c['t'].get('*',(9999,300)))))
    json.dump(meta,open(out+'/meta.json','w'));json.dump({e['f']:e['t'] for e in meta},open(out+'/T.json','w'))
    d=f"{R}/assets/{'models' if c['pub'] else 'private'}";A.save(f'{d}/{k}-c.webp',quality=80,method=6);O.resize((max(64,min(512,S//2)),)*2,Image.BOX if S<=64 else Image.LANCZOS).save(f'{d}/{k}-o.webp',quality=78,method=6)
    if S<=64:A.save(f'{d}/{k}-c.webp',lossless=True);O.save(f'{d}/{k}-o.webp',lossless=True)
    if c['on']:NM.resize((c['on'],)*2,Image.LANCZOS).save(f'{d}/{k}-n.webp',quality=80,method=6)
    h=(hi-lo)*sc;print(k,'L,H,W',h.round(2),'pr',[round(x/S,4) for x in c.get('pr',(0,0,0,0))],'→',d)
