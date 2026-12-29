"""Binalar, mətbəx, helikopter: uni.py çıxarışı → qruplu JSON. python3 -I uni_build.py <u> <tekstura kökü> <iş> <repo> <şrift> <açar>"""
import sys,json,os,re,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
U,TR,W,R,FT,k=sys.argv[1:7];J=json.load(open(f'{U}/{k}/m.json'));B=open(f'{U}/{k}/m.bin','rb').read();M=J['mats'];out=f'{W}/{k}';os.makedirs(out,exist_ok=True)
for f in os.listdir(out):os.remove(out+'/'+f)
D=f'{R}/assets/models';op=lambda f:Image.open(f if f.startswith('/') else TR+'/'+f);srgb=lambda c:tuple(int(255*min(1,max(0,x))**.4545) for x in c[:3])
def parts():
    for p in J['parts']:
        n,o=p['nv'],p['o'];yield p,np.frombuffer(B,'f4',n*3,o).reshape(-1,3).astype(float),np.frombuffer(B,'f4',n*3,o+n*12).reshape(-1,3).astype(float),np.frombuffer(B,'f4',n*2,o+n*24).reshape(-1,2).astype(float),np.frombuffer(B,'u4',p['nt']*3,o+n*32).astype(int).reshape(-1,3)
G={};meta=[]
def put(g,v,N,u,t,f=None):G.setdefault((g,f or g),[]).append((v,N,u,t))
def flush(T):
    for i,((g,f),L) in enumerate(G.items()):
        o=0;A=[];I=[]
        for v,N,u,t in L:A.append(np.c_[v,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9),u]);I.append(t+o);o+=len(v)
        A=np.concatenate(A);t=np.concatenate(I);w=A[:,6:]
        if w.min()<-.01 or w.max()>1.01:A[:,6:]-=np.floor(w.min(0));ur=float(np.ceil(A[:,6:].max()))
        else:ur=1
        A[:,6:]=np.clip(A[:,6:]/ur,0,1);A=A.astype('<f4');q=np.c_[np.round(A[:,:3],4),np.round(A[:,3:6],1),np.round(A[:,6:],5)];_,ii,iv=np.unique(q,axis=0,return_index=True,return_inverse=True);A=A[ii];t=iv.ravel()[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])].astype('<u4');A.tofile(f'{out}/p{i}.v');t.tofile(f'{out}/p{i}.i');meta.append(dict(f=f'p{i}',g=g,ur=ur));print(k,g,f,len(t),A[:,:3].min(0).round(2),A[:,:3].max(0).round(2),'uv',ur)
    json.dump(meta,open(out+'/meta.json','w'));json.dump({m['f']:T.get(f,T.get(g,[9999,9999])) for m,(g,f) in zip(meta,G)},open(out+'/T.json','w'))
sv=lambda im,n,q=80:im.save(f'{D}/{n}.webp',quality=q,method=6)
if k=='hosp':
    a=op(M['texture01']['t']).convert('RGB');b=op(M['texture02']['t']).convert('RGBA');al=np.asarray(b.getchannel('A'))/255.;b=b.convert('RGB');s=1.024
    paper=ImageChops.multiply(b.crop((720,720,850,980)).convert('L').point(lambda v:min(255,int(v*1.55))).convert('RGB'),Image.new('RGB',(130,260),(236,230,216)))
    def sign(box,lines,tf,col,h):
        x0,y0,x1,y1=[int(v*s) for v in box];w_,h_=x1-x0,y1-y0;rot=tf=='R';W_,H_=(h_,w_) if rot else (w_,h_);t=paper.resize((W_*3,H_*3),Image.LANCZOS);d=ImageDraw.Draw(t);n=len(lines)
        for i,l in enumerate(lines):
            z=int(H_*3*h/n)
            while d.textlength(l,font=ImageFont.truetype(FT,z))>W_*3*.93:z-=1
            d.text((W_*1.5,H_*3*(i+.5)/n),l,font=ImageFont.truetype(FT,z),fill=col,anchor='mm')
        m=paper.resize(t.size).filter(ImageFilter.GaussianBlur(1)).point(lambda v:min(255,int(v*1.08)));t=ImageChops.multiply(t,m).resize((W_,H_),Image.LANCZOS)
        if rot:t=t.rotate(90,expand=True)
        t=t.transpose(Image.FLIP_TOP_BOTTOM if tf=='Y' else Image.FLIP_LEFT_RIGHT);b.paste(t,(x0,y0))
    sign((24,157,236,256),['ŞƏHƏR','XƏSTƏXANASI'],'X',(120,34,22),.78)
    sign((692,548,795,642),['EVDƏ QALIN!','VİRUSDAN QORUNUN'],'R',(24,72,104),.62)
    sign((773,428,822,453),['HƏKİM'],'Y',(20,30,44),.8);sign((863,552,901,644),['TƏCİLİ','YARDIM','103','GECƏ-','GÜNDÜZ'],'Y',(24,72,104),.7)
    # çəhrayı suvaq bir az solğunlaşdırılır ki, gecə səhnəsinə uyğun gəlsin
    x=np.asarray(a).astype(float);l=x.mean(2,keepdims=True);pk=np.clip((x[...,:1]-x[...,1:2])/60,0,1);x=x*(1-pk*.55)+(l*np.array([.98,.92,.84]))*pk*.55;a=Image.fromarray(np.clip(x*.86,0,255).astype('u1'));sv(a,'hosp-a',82);sv(b,'hosp-b',82)
    n1=op(M['texture01']['n']) if M['texture01']['n'] else None
    if n1:sv(n1.convert('RGB').resize((512,512),Image.LANCZOS),'hosp-n',78)
    V=np.concatenate([p[1] for p in parts()]);S=1.28;c=np.array([-2.0,0,-9.9+0])
    for p,v,N,u,t in parts():
        v=(v-[-2.03,0,0])*S
        if p['mat']=='texture01':put('a',v,N,u,t);continue
        f=np.floor(u[t].mean(1)*1024).astype(int)%1024;A=np.mean([al[(np.floor(u[t[:,i]][:,1]*1023).astype(int))%1024,(np.floor(u[t[:,i]][:,0]*1023).astype(int))%1024] for i in range(3)]+[al[f[:,1],f[:,0]]],0);g=A<.93
        if g.any():put('g',v,N,u,t[g])
        if (~g).any():put('b',v,N,u,t[~g])
    flush({})
if k=='apt':
    S=.068;til={'Warm_Limestone':('lime',512),'Pale_Cut_Stone':('stone',256),'Granite_Plinth':('gran',256),'Weathered_Zinc_Roof':('roof',256)};skip=re.compile('tree_|potted|Flower|Grass|Soil|Asphalt|Lettering|Address');pal={};P=Image.new('RGB',(128,128));T={'Ivory_Window_Frames':[11000,1500],'Painted_Graphite_Steel':[5000,700],'Pale_Cut_Stone':[8000,1600],'Granite_Plinth':[2200,500],'Warm_Limestone':[4400,2600]}
    for m,(n,z) in til.items():sv(op(M[m]['t']).convert('RGB').resize((z,z),Image.LANCZOS),'apt-'+n)
    sv(op(M['Warm_Limestone']['n']).convert('RGB').resize((512,512),Image.LANCZOS),'apt-limen',76)
    for p,v,N,u,t in parts():
        m=p['mat']
        if skip.search(m):continue
        q=M[m];v=(v-[236,-1.3,0])*S;v=v[:,[2,1,0]]*[1,1,-1];N=N[:,[2,1,0]]*[1,1,-1]   # +z üzü +x-ə baxır
        if m in til:put(til[m][0],v,N,u,t,m);T.setdefault(m,[9999,900]);continue
        lit=sum(q['e'])>.3
        if 'Glass' in m:put('glass',v,N,u*0,t,m);T[m]=[9999,900];continue
        if m not in pal:
            i=len(pal);pal[m]=i;c=np.array(op(q['t']).convert('RGB').resize((1,1),Image.BOX).getpixel((0,0))) if q['t'] else srgb(q['c']);P.paste(tuple(int(x) for x in c),(i%8*16,i//8*16,i%8*16+16,i//8*16+16))
        i=pal[m];put('glow' if lit else 'flat',v,N,np.tile([(i%8+.5)/8,(i//8+.5)/8],(len(v),1)),t,m);T.setdefault(m,[1500,260] if 'Curtain' in m else [9999,500])
    P.save(f'{D}/apt-pal.webp',lossless=True);flush(T)
if k=='kit':
    nm={'BAKED_arch':'arch','BAKED_fixtures':'fix','BAKED_furniture':'fur','BAKED_props':'prop','BAKED_tulle':'tulle','BAKED_glass':'glass'};T={'arch':[4200,4200],'fix':[9000,0],'fur':[13000,0],'prop':[19000,0],'tulle':[1600,0],'glass':[2600,0]}
    for m,g in nm.items():
        if g in('glass','tulle'):continue
        sv(op(M[m]['t']).convert('RGB').resize((1024,1024),Image.LANCZOS),'kit-'+g,76)
    c=op(M['BAKED_courtyard']['t']).convert('RGB').resize((1024,512),Image.LANCZOS);sv(c,'kit-yard',72)
    for p,v,N,u,t in parts():
        m=p['mat']
        if m not in nm:continue
        z=v[t][:,:,2].max(1);t=t[z<1.46]
        if len(t):put(nm[m],v,N,u,t)
    flush(T)
if k=='heli':
    sv(op(M[[m for m in M if 'ah6' in m][0]]['t']).convert('RGB').resize((768,768),Image.LANCZOS),'heli-c',80);P=[q for q in parts()]
    v=np.concatenate([q[1] for q in P]);d=np.array([-1,0,-1])/2**.5
    # burun: şüşənin istiqaməti
    g=np.concatenate([q[1] for q in P if 'color' in q[0]['mat']]);e=g.mean(0)-v.mean(0);e[1]=0;e/=np.linalg.norm(e);print('burun',e)
    X=-e;Z=np.array([-X[2],0,X[0]]);Q=np.array([X,[0,1,0],Z]).T   # yeni x = X·v (burun -x)
    import collections
    for p,v,N,u,t in P:
        _,iv=np.unique(np.round(v,4),axis=0,return_inverse=True);iv=iv.ravel();par=np.arange(iv.max()+1)
        def f(a):
            while par[a]!=a:par[a]=par[par[a]];a=par[a]
            return a
        for a,b_,c in iv[t]:
            x,y,z=f(a),f(b_),f(c);par[y]=x;par[z]=x
        r=np.array([f(a) for a in iv[t[:,0]]]);v2=v@Q;N2=N@Q
        for c in np.unique(r):
            tt=t[r==c];w=v2[np.unique(tt)];
            if len(tt)>25:print(p['mat'][:8],len(tt),w.min(0).round(3),w.max(0).round(3))
        np.savez(f'{out}/{"g" if "color" in p["mat"] else "b"}.npz',v=v2,N=N2,u=u,t=t,r=r)
