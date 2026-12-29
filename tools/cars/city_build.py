"""Yeni şəhər, bina dəsti, metro, Zafira, ot: uni/fbxu çıxarışı → qruplu iş faylları + webp (Azərbaycan yazıları ilə).
python3 -I city_build.py <u> <iş> <repo> <şrift.ttf> <acity|cset|metro|zaf|grass>   — bütün nəticələr assets/private-dədir (lisenziyası göstərilməyib)"""
import sys,json,os,re,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
U,W,R,FT,k=sys.argv[1:6];PV=R+'/assets/private'
def load(q):
    J=json.load(open(f'{U}/{q}/m.json'));B=open(f'{U}/{q}/m.bin','rb').read();L=[]
    for p in J['parts']:
        n,o=p['nv'],p['o'];f=lambda c,s:np.frombuffer(B,'f4',n*c,o+n*s).reshape(-1,c).astype(float);L.append((p['name'],p['mat'],f(3,0),f(3,12),f(2,24),np.frombuffer(B,'u4',p['nt']*3,o+n*32).astype(int).reshape(-1,3)))
    return J,L
G={}
def put(g,v,N,u,t,f=None):
    if len(t):G.setdefault((g,f or g),[]).append((v,N,u,t))
def flush(name,T,D=(9999,9999)):
    out=f'{W}/{name}';os.makedirs(out,exist_ok=True)
    for f in os.listdir(out):os.remove(out+'/'+f)
    meta=[]
    for i,((g,f),L) in enumerate(G.items()):
        o=0;A=[];I=[]
        for v,N,u,t in L:
            z=np.unique(t);m=np.full(len(v),-1);m[z]=np.arange(len(z));A.append(np.c_[v,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9),u][z]);I.append(m[t]+o);o+=len(z)
        A=np.concatenate(A);t=np.concatenate(I)
        # uv təkrarı: hər üçbucağın uv-si [0,ur] aralığına sürüşdürülür
        uv=A[:,6:]
        if uv.min()<-.005 or uv.max()>1.005:
            A=A[t.ravel()];t=np.arange(len(A)).reshape(-1,3);uv=A[:,6:].reshape(-1,3,2);uv=uv-np.floor(uv.min(1,keepdims=True)+1e-4);A[:,6:]=uv.reshape(-1,2);ur=float(np.ceil(A[:,6:].max()-.01))
        else:ur=1
        A[:,6:]=np.clip(A[:,6:]/ur,0,1);q=np.c_[np.round(A[:,:3],4),np.round(A[:,3:6],1),np.round(A[:,6:],4)];_,ii,iv=np.unique(q,axis=0,return_index=True,return_inverse=True);A=A[ii].astype('<f4');t=iv.ravel()[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])].astype('<u4')
        A.tofile(f'{out}/p{i}.v');t.tofile(f'{out}/p{i}.i');meta.append(dict(f=f'p{i}',g=g,ur=ur));print(name,g,f,len(t),A[:,:3].min(0).round(2),A[:,:3].max(0).round(2),'uv',ur)
    json.dump(meta,open(out+'/meta.json','w'));json.dump({m['f']:T.get(f,T.get(g,D)) for m,(g,f) in zip(meta,G)},open(out+'/T.json','w'));G.clear()
sv=lambda im,n,q=78:im.convert('RGBA' if im.mode=='RGBA' else 'RGB').save(f'{PV}/{n}.webp',quality=q,method=6)
F=lambda z:ImageFont.truetype(FT,max(6,int(z)))
def text(im,box,lines,fg,bg=None,rot=0,h=.8,grain=.25,vert=False,mir=False,frame=None,al=1.,skew=0):
    """box-u bg ilə örtür (altdakı köhnəlmə toxuması qalır) və yazını rot dərəcə saat əqrəbinin əksinə çevirib yazır"""
    x0,y0,x1,y1=[int(round(a)) for a in box];w,h_=x1-x0,y1-y0;old=im.crop((x0,y0,x1,y1)).convert('RGB');tr=rot%180!=0;a,b=(h_,w) if tr else (w,h_);Z=4;t=Image.new('RGBA',(a*Z,b*Z),(0,0,0,0));d=ImageDraw.Draw(t)
    if bg:d.rectangle((0,0,a*Z,b*Z),fill=tuple(bg)+(255,))
    if frame:d.rectangle((Z*2,Z*2,a*Z-Z*2,b*Z-Z*2),outline=tuple(frame),width=Z*2)
    if vert:
        s=lines[0];st=b*Z/len(s)
        for i,c in enumerate(s):
            z=st*h
            while d.textlength(c,font=F(z))>a*Z*.8:z-=2
            d.text((a*Z/2,(i+.5)*st),c,font=F(z),fill=tuple(fg)+(255,),anchor='mm')
    else:
        n=len(lines)
        for i,l in enumerate(lines):
            c=fg
            if isinstance(l,tuple):l,c=l
            z=b*Z*h/n
            while d.textlength(l,font=F(z))>a*Z*.92:z-=1
            d.text((a*Z/2,(i+.5)*b*Z/n),l,font=F(z),fill=tuple(c)+(255,),anchor='mm')
    if mir:t=t.transpose(Image.FLIP_LEFT_RIGHT)
    t=t.rotate(rot,expand=True).resize((w,h_),Image.LANCZOS)
    if al<1:t.putalpha(t.getchannel('A').point(lambda v:int(v*al)))
    if grain:  # köhnə toxumadan yüksək tezlikli çirk
        o=np.asarray(old).astype(float).mean(2);q=np.asarray(Image.fromarray(o.astype('u1')).filter(ImageFilter.GaussianBlur(5))).astype(float);m=np.clip(1+(o-q)/128*grain*2,.6,1.3);T=np.asarray(t).astype(float).copy();T[...,:3]*=m[...,None];t=Image.fromarray(np.clip(T,0,255).astype('u1'))
    if im.mode=='RGBA':al0=im.crop((x0,y0,x1,y1)).getchannel('A');b_=old.convert('RGBA');b_.alpha_composite(t);b_.putalpha(al0);im.paste(b_,(x0,y0))
    else:b_=old.convert('RGBA');b_.alpha_composite(t);im.paste(b_.convert('RGB'),(x0,y0))
def cr(crop,disp):  # baxış şəklindəki (1975px) koordinat → tekstura
    q=2000/1975;return lambda a,b,c,d:[crop[0]+(a*q-disp[0])*(crop[2]-crop[0])/disp[2],crop[1]+(b*q-disp[1])*(crop[3]-crop[1])/disp[3],crop[0]+(c*q-disp[0])*(crop[2]-crop[0])/disp[2],crop[1]+(d*q-disp[1])*(crop[3]-crop[1])/disp[3]]
def night(im,sig=70,k=.72,sat=.72):
    """hopdurulmuş günəş ləkələrini yumşaldır: parlaqlıq yerli ortalamaya bölünür"""
    x=np.asarray(im.convert('RGB')).astype(float)/255;l=x.mean(2);z=Image.fromarray((np.minimum(1,l)*255).astype('u1'));mk=(l>.03).astype(float);bl=lambda a:np.asarray(Image.fromarray(np.clip(a*255,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(sig))).astype(float)/255
    m=(bl(l*mk)+.02)/(bl(mk)+.05);g=(.33/(m+.10))**k;x=x*g[...,None];l=x.mean(2,keepdims=True);x=l+(x-l)*sat;x=np.where(x>.6,.6+(x-.6)*.4,x);return Image.fromarray(np.clip(x*255,0,255).astype('u1'))
RED,YEL,BLK=(214,48,40),(226,184,30),(22,20,18)
if k=='acity':
    J,P=load('acity');T=lambda f:Image.open(next(m['t'] for m in J['mats'].values() if (m['t'] or '').split('/')[-1].split('.')[0]==f))
    f2=T('facade2').convert('RGB');c=cr((1040,1220,1400,1660),(0,0,490,600));text(f2,c(112,95,282,392),['ŞƏHƏR','ÇÖRƏYİ'],(70,34,26),(182,158,122),-90,.7,.9,al=.93);text(f2,c(130,405,268,485),['KARANTİN ZONASI'],BLK,(206,170,40),-90,.8,.4)
    c=cr((520,1000,1300,1060),(500,0,900,70));text(f2,c(832,10,1030,40),['KARANTİN'],(24,17,13),(62,46,36),180,.9,.6)
    f5=T('facade5').convert('RGB');c=cr((850,740,1010,1720),(500,330,150,920));text(f5,c(500,540,540,892),['DİQQƏT'],YEL,(26,24,22),-90,.9)
    for a in((348,505),(912,1070)):text(f5,c(496,a[0],544,a[1]),['DƏNİZ YEMƏKLƏRİ','HƏR GÜN TƏZƏ'],(226,196,178),(112,36,42),-90,.62)
    f3=T('facade3').convert('RGB');c=cr((1840,1120,1960,1960),(660,330,130,910));text(f3,c(668,570,728,955),['DİQQƏT'],(150,122,26),(20,18,17),90,.9)
    for a in((360,540),(985,1172)):text(f3,c(664,a[0],734,a[1]),['DƏNİZ YEMƏKLƏRİ','HƏR GÜN TƏZƏ'],(128,104,94),(70,24,28),90,.62)
    ou=T('outpost').convert('RGB');c=cr((840,1040,1060,1170),(800,330,550,325));text(ou,c(836,382,1230,624),[('DİQQƏT!',(150,24,18)),'KARANTİN ZONASI','BURAXILIŞ VƏRƏQƏSİ','OLMADAN GİRİŞ','QADAĞANDIR'],BLK,(222,190,62),90,.8,.6,frame=BLK)
    c=cr((880,820,1010,1000),(800,670,290,400));text(ou,c(850,700,1040,1020),['UZAQ'],RED,(150,150,136),82,.8,.3);c=cr((920,460,1090,680),(1100,670,300,390));text(ou,c(1125,685,1240,1010),['DURUN!'],RED,(168,166,150),92,.85,.3)
    ru=T('rubbish').convert('RGB');c=cr((570,120,760,215),(950,80,450,225));text(ru,c(1046,102,1228,166),['GİRMƏ!'],(20,16,8),(104,84,16),188,.72,.4)
    po=T('posters_grass').convert('RGBA');a=np.asarray(po).copy();s=1024/700
    text(po,[20*s,285*s,122*s,672*s],['DİQQƏT'],(34,46,44),(120,40,30),93,.74,.6)
    text(po,[352*s,385*s,512*s,640*s],['BİOLOJİ','TƏHLÜKƏ'],(110,36,26),(128,116,26),93,.72,.6)
    c=cr((620,260,1024,500),(1000,1230,400,240));text(po,c(1080,1250,1125,1418),['GİRMƏ!'],(150,20,18),(212,206,170),-88,.86,.4)
    text(po,c(1190,1250,1262,1296),['VİRUS'],(240,236,220),(176,20,22),-35,.62,.3);text(po,c(1210,1375,1270,1410),['QORUN'],(240,236,220),(176,20,22),35,.62,.3)
    for im,n,z,sg in((T('facade1').convert('RGB'),'f1',1024,34),(f2,'f2',1024,60),(f3,'f3',768,60),(f5,'f5',768,60),(T('facade6').convert('RGB'),'f6',384,40),(ou,'ou',768,60),(T('road_staff').convert('RGB'),'rs',512,60),(ru,'ru',384,40),(T('car').convert('RGB'),'ca',512,40)):
        im=im.resize((z*2,z*2),Image.LANCZOS) if im.size[0]>z*2 else im;sv(night(im,sg).resize((z,z),Image.LANCZOS),'ac-'+n,74)
    # alfa atlası: afişalar, sarmaşıq, tikanlı məftil
    At=Image.new('RGBA',(1024,1024),(0,0,0,0));pos={};sl=[(po,'posters_grass',(0,0,512,512)),(T('liana_main'),'liana_main',(512,0,512,418)),(T('liana_small'),'liana_small',(0,512,160,244)),(T('fac_side1'),'fac_side1',(160,512,170,256)),(T('fac_front1'),'fac_front1',(330,512,96,256)),(T('roof_liana'),'roof_liana',(426,512,192,168)),(T('wire'),'wire',(618,512,256,256))]
    for im,n,(x,y,w,h) in sl:
        q=np.asarray(im.convert('RGBA').resize((w,h),Image.LANCZOS)).astype(float).copy();q[...,:3]*=.62 if n!='posters_grass' else .8;At.paste(Image.fromarray(q.astype('u1')),(x,y));pos[n]=(x/1024,y/1024,w/1024,h/1024)
    b=np.asarray(At).copy();rgb=Image.fromarray(b[...,:3]).filter(ImageFilter.GaussianBlur(4));m=b[...,3]<20;b[m,:3]=np.asarray(rgb)[m];sv(Image.fromarray(b),'ac-al',74)
    K=.033;M={'facade1':'f1','facade2':'f2','facade3':'f3','facade5':'f5','facade6':'f6','outpost':'ou','road_staff':'rs','rubbish':'ru','car':'ca'}
    for n,m,v,N,u,t in P:
        q=J['mats'][m]['t'];q=(q or '').split('/')[-1].split('.')[0];v=v*K
        if n=='foreground':continue
        if q in M:put(M[q],v,N,u,t)
        elif q in pos:
            x,y,w,h=pos[q]
            if q=='wire':
                # təkrarlanan məftil: hər üçbucaq uv-si ayrıca atlas pəncərəsinə yığılır
                uu=u[t]-np.floor(u[t].min(1,keepdims=True)+1e-4);sc=np.maximum(1,uu.max(1,keepdims=True));uu=uu/sc;v=v[t].reshape(-1,3);N=N[t].reshape(-1,3);u=uu.reshape(-1,2);t=np.arange(len(v)).reshape(-1,3)
            put('al',v,N,np.clip(u,0.002,.998)*[w,h]+[x,y],t)
    flush('acity',{'ca':[1799,1799],'f2':[3306,3306]})
if k=='cset':
    J,_=load('cset');T=lambda f:Image.open(U+'/../../'+next(m['t'] for m in J['mats'].values() if f in (m['t'] or '').split('/')[-1])).convert('RGB');s=1024/1500;q=lambda *b:[v*s for v in b]
    fi=T('Filler_Buildings_1');text(fi,q(1190,8,1494,46),['CAMAŞIRXANA'],(196,28,32),(226,226,214));text(fi,q(1194,150,1494,172),['Yuma · Ütü · Kimyəvi təmizləmə'],(24,110,70),(214,224,214),h=.9)
    text(fi,q(986,146,1027,242),['TƏH-','VİL'],(36,80,130),(226,220,204));text(fi,q(1046,146,1084,242),['KÖY-','NƏK'],(200,60,50),(226,220,204));text(fi,q(1104,146,1143,242),['ÜTÜ'],(40,110,170),(226,220,204))
    text(fi,q(626,576,1002,614),['GECƏ MARKETİ'],(40,196,240),(116,122,126),h=.86);text(fi,q(1442,290,1478,418),['BAR'],(32,24,10),(232,176,22),vert=True);text(fi,q(650,848,880,896),['SƏLİM'],(214,226,218),(44,122,124),h=.92);text(fi,q(1142,752,1182,908),['OVÇU'],(214,216,206),(96,108,96),vert=True)
    text(fi,q(90,1328,384,1378),['OVÇU MAĞAZASI'],(42,38,38),(206,202,198),h=.8);text(fi,q(1088,314,1138,420),['ÇAY'],(66,44,26),(196,170,128),vert=True)
    pa=T('LM_Pawnshop');c=cr((20,170,390,512),(1410,0,590,545));text(pa,c(1440,325,1536,370),['LOMBARD'],(255,176,150),(46,18,40),h=.95,grain=0);text(pa,c(1566,372,1700,478),['ALIRIQ · SATIRIQ','QIZIL · GÜMÜŞ','TELEFON','VELOSİPED'],(196,206,206),(20,20,20),h=.72);text(pa,c(1566,308,1700,326),['ƏN SƏRFƏLİ QİYMƏT'],(110,170,220),(20,20,20),h=.95)
    la=T('LM_Laundrymat');c=cr((600,60,1024,430),(1410,560,590,515));text(la,c(1637,597,1702,743),['TƏH-','VİL'],(36,80,130),(226,220,204),h=.6);text(la,c(1733,600,1796,743),['KÖYNƏK'],(200,60,50),(226,220,204),vert=True);text(la,c(1826,600,1888,743),['ÜTÜ'],(40,110,170),(226,220,204),vert=True);text(la,c(1520,836,1830,852),['Yuma      Ütü      Kimyəvi təmizləmə'],(236,240,232),(70,170,112),h=1);text(la,c(1420,806,1950,834),['CAMAŞIRXANA'],(190,34,36),(224,222,212),h=.95);text(la,c(1762,886,1802,910),['AÇIQ'],(255,110,70),(20,30,50),h=.8,grain=0)
    pr=T('Paramount');c=cr((780,10,1010,560),(1410,1090,240,570))
    for x in(1466,1562):text(pr,c(x,1134,x+54,1590),['KİNOTEATR'],(255,220,190),(176,62,58),vert=True,grain=0,h=.86)
    ff=T('LM_FishFactory');c=cr((380,350,510,440),(1660,1090,340,235));text(ff,c(1892,1102,1948,1146),['ZİBİL'],(20,110,60),(214,220,208),h=.5)
    pj=T('LM_Projects');c=cr((130,520,420,1024),(1660,1330,300,520))
    for b in((1657,1500,1696,1536),(1782,1524,1816,1548)):text(pj,c(*b),['QƏZALI','BİNA'],(30,20,10),(232,140,30),h=.8,grain=0)
    text(pj,c(1676,1640,1716,1676),['GİRİŞ','YOXDUR'],(240,200,60),(24,24,22),h=.8,grain=0)
    TX={'FillerBuildings1':('fi',fi,1024),'Paramount':('pr',pr,768),'Pawnshop':('pa',pa,768),'Laundrymat':('la',la,768),'FishFactory':('ff',ff,768),'LMProjects':('pj',pj,768),'Clinic':('cl',T('LM_Clinic'),768),'Basketball':('bb',T('LM_Basketball'),512)}
    for g,(n,im,z) in TX.items():
        im=im.crop((0,0,im.size[0],im.size[1]));x=np.asarray(im).astype(float);l=x.mean(2,keepdims=True);x=(l+(x-l)*.8)*.82;sv(Image.fromarray(np.clip(x,0,255).astype('u1')).resize((z,int(z*im.size[1]/im.size[0])),Image.LANCZOS),'cs-'+n,76)
    for b in 'par pawn clin fish proj laun bask fila filb filc'.split():
        _,P=load('c_'+b)
        for n,m,v,N,u,t in P:
            m0=m.replace('1GLOW','').replace('GLOW','');m0='FillerBuildings1' if m0.startswith('Filler') else m0
            if m0 not in TX or b=='bask' and m0!='Basketball':continue
            if b=='laun' and m0!='Laundrymat':continue
            if b=='par' and v[:,2].min()>8.9 and v[:,1].min()<.3 and False:continue
            put(TX[m0][0]+('G' if 'GLOW' in m else ''),v-[0,.2,0],N,u,t,b+TX[m0][0]+('G' if 'GLOW' in m else ''))
        # hər bina ayrıca qrup adı ilə: "<tekstura>:<bina>"
        for key in list(G):
            if ':' not in key[0]:G[(key[0]+':'+b,key[1])]=G.pop(key)
    flush('cset',{})
if k=='metro':
    J,P=load('metro');TX={'Concourse':'co','Metro car 05':'c5','Metro car 04':'c4','Platform floor':'pf','Platform structure':'ps','Station furniture':'fu','Track and tunnel':'tr'};S0=81.;ZM=-50.6
    for m,q in J['mats'].items():
        for a,n in TX.items():
            if m.startswith(a):sv(Image.open(q['t']).convert('RGB').resize((1024,1024) if n not in('tr','co') else (512,512),Image.LANCZOS),'mt-'+n,72)
    cs=.15;X0,Z0=-3.45,-112.;H=np.zeros((int((ZM-Z0)/cs)+1,int(12.2/cs)),bool)
    for n,m,v,N,u,t in P:
        g=next((b for a,b in TX.items() if m.startswith(a)),'gl' if 'glass' in m else None)
        if g is None:continue
        # ZM müstəvisindən kəsilir
        a=v[t][:,:,2];keep=a.min(1)<ZM;t=t[keep]
        if not len(t):continue
        v=v.copy();v[:,2]=np.minimum(v[:,2],ZM)
        if g in('c4','c5','ps','fu'):
            w=v[t];w=w[(w[:,:,1].max(1)>.45)&(w[:,:,1].min(1)<1.5)]
            for a in w:
                r=max(2,int(max(np.ptp(a,axis=0))/.07)+1)
                for e in np.linspace(0,1,r):
                    q=np.linspace(0,1-e,max(1,int(r*(1-e))+1));p=a[0]+e*(a[1]-a[0])+q[:,None]*(a[2]-a[0]);p=p[(p[:,1]>.45)&(p[:,1]<1.5)];H[np.clip(((p[:,2]-Z0)/cs).astype(int),0,H.shape[0]-1),np.clip(((p[:,0]-X0)/cs).astype(int),0,H.shape[1]-1)]=1
        put(g,v+[0,0,S0],N,u if g!='gl' else u*0,t)
    # doluluq şəbəkəsi → düzbucaqlılar (acgöz birləşdirmə)
    R_=[];h=H.copy()
    while h.any():
        i,j=np.argwhere(h)[0];b=j
        while b+1<h.shape[1] and h[i,b+1]:b+=1
        e=i
        while e+1<h.shape[0] and h[e+1,j:b+1].all():e+=1
        e2=i
        while e2+1<h.shape[0] and h[e2+1,j]:e2+=1
        if (e2-i+1)>(e-i+1)*(b-j+1):b,e=j,e2
        h[i:e+1,j:b+1]=0
        if (e-i+1)*(b-j+1)>=2:R_.append([round(X0+(j+b+1)/2*cs,3),round(Z0+S0+(i+e+1)/2*cs,3),round((b-j+1)*cs,3),round((e-i+1)*cs,3)])
    json.dump(R_,open(PV+'/metro-col.json','w'),separators=(',',':'));print('toqquşma',len(R_))
    flush('metro',{'co':[4200,4200],'c5':[15000,15000],'c4':[15000,15000],'pf':[900,900],'ps':[3600,3600],'fu':[7000,7000],'tr':[1300,1300],'gl':[2600,2600]})
if k=='zaf':
    J,P=load('zaf');pal=[];PI=Image.new('RGB',(128,32));T={}
    def pc(c):
        if c not in pal:i=len(pal);pal.append(c);PI.paste(c,(i%8*16,i//8*16,i%8*16+16,i//8*16+16))
        i=pal.index(c);return[(i%8+.5)/8,(i//8+.5)/2]
    COL={'Plastico':(26,27,29),'Metal_Farol':(150,154,158),'Interno':(46,46,50),'Metal_Preto':(40,40,42),'Roda':(168,172,178),'Metal_Amarelo':(196,120,14),'Refletor':(170,174,180),'Metal_Laranja':(190,70,8),'Lanterna_Traseira':(120,18,16),'Freio':(96,96,100),'Cromado':(176,180,186),'Pneu':(17,17,18)}
    tire=np.concatenate([v[np.unique(t)] for n,m,v,N,u,t in P if m=='Carro_Pneu']);f=tire[(tire[:,2]>0)&(tire[:,0]>0)];c=(f.min(0)+f.max(0))/2;r=np.ptp(f[:,1])/2;b=tire[(tire[:,2]<0)&(tire[:,0]>0)];cb=(b.min(0)+b.max(0))/2;print('təkər',c.round(3),cb.round(3),'r',r.round(3))
    def Q(a):return np.c_[-a[:,2],a[:,1],a[:,0]]
    for n,m,v,N,u,t in P:
        m=m.replace('Carro_','');w=v[t].mean(1);wh=np.zeros(len(t),bool)
        if m in('Roda','Pneu','Freio_Disco','Cromado'):
            for C in(c,cb):wh|=(np.hypot(w[:,2]-C[2],w[:,1]-C[1])<r*1.03)&(np.abs(w[:,0])>.5)
        fl=wh&(w[:,2]>0)&(w[:,0]>0);col=next((x for a,x in COL.items() if a in m),(90,90,90))
        if wh.any():put('wheel',Q(v-c),Q(N),np.tile(pc(col),(len(v),1)),t[fl],'w'+m);T['w'+m]={'Roda':[1500,260],'Pneu':[620,160],'Freio_Disco':[80,0],'Cromado':[60,0]}[m];t=t[~wh]
        if not len(t):continue
        if m=='Vidros_Vermelhos':put('red',Q(v),Q(N),u*0,t);T['red']=[420,120]
        elif 'Vidro' in m:put('glass',Q(v),Q(N),u*0,t);T['glass']=[1300,420]
        elif m=='Pintura':put('paint',Q(v),Q(N),u*0,t);T['paint']=[8200,1800]
        else:put('trim',Q(v),Q(N),np.tile(pc(col),(len(v),1)),t,m);T[m]={'Plastico':[9500,1100],'Interno':[1800,300],'Metal_Farol':[700,120],'Refletor_Farol':[320,60]}.get(m,[300,40])
    PI.save(PV+'/zaf-p.webp',lossless=True);json.dump(dict(w=[[-c[2],c[1],c[0]],[-cb[2],cb[1],cb[0]]],r=r),open(W+'/zafw.json','w'));print(json.load(open(W+'/zafw.json')));flush('zaf',T)
if k=='grass':
    J,P=load('grz');m=next(iter(J['mats'].values()));im=Image.open(sys.argv[6]).convert('RGBA').resize((768,768),Image.LANCZOS);x=np.asarray(im).astype(float).copy();l=x[...,:3].mean(2,keepdims=True);x[...,:3]=np.clip((l+(x[...,:3]-l)*.42)*np.array([.62,.60,.50]),0,255);sv(Image.fromarray(x.astype('u1')),'grz',72)
    for i,(n,m,v,N,u,t) in enumerate(P):
        a=v[np.unique(t)];c=(a.min(0)+a.max(0))/2;c[1]=a[:,1].min();v=(v-c)/np.ptp(a[:,1]);put(f'g{i}',v,N*0+[0,1,0],u,t)
    flush('grz',{})

if k=='dan':  # ticarət mərkəzi: divarlar rəng palitrasına yığılır, yad brend lövhələri uydurma Azərbaycan lövhələri ilə əvəz olunur
    J,P=load('dan');im=Image.new('RGB',(512,512),(60,60,60));d=ImageDraw.Draw(im);pal={};SG={};y=[96]
    def sign(t,w,h,x,ls,fg,bg,hh=.72):
        q=Image.new('RGB',(w,h),bg);text(q,(0,0,w,h),ls,fg,None,0,hh,0);SG[t]=(x,y[0],w,h);im.paste(q.transpose(Image.FLIP_TOP_BOTTOM),(x,y[0]))
    sign('t5',256,64,0,['ŞƏHƏR MALL'],(120,190,255),(16,22,30));sign('t0',256,64,256,['QƏHVƏ','MAŞINA GƏTİRİRİK'],(236,232,220),(20,70,44),.8);y[0]+=66
    sign('t6',512,16,0,['İDMAN MALLARI     •     AYAQQABI     •     GEYİM     •     ENDİRİM'],(40,40,44),(206,198,180),.9);y[0]+=18
    sign('t7',512,64,0,['GEYİM   |   AYAQQABI   |   ÇANTA'],(226,220,206),(44,34,32),.6);y[0]+=66
    sign('t8',512,64,0,['MANQAL  EVİ'],(236,120,50),(46,16,14));y[0]+=66;sign('t9',512,64,0,['İDMAN  MEYDANI'],(214,216,214),(56,58,58),.6);y[0]+=66
    sign('t10',256,128,0,['ELEKTRONİKA','MƏRKƏZİ'],(40,74,130),(176,170,156),.55);sign('t11',256,128,256,['MODA'],(222,26,40),(200,196,188),.8)
    drop=('Material.045','Material.046','STONE01','Asphalt','Material.002','Material.005','Material.004','white_strips','Material.006','Material.009','Material.008','vray','Coconut','Palm_Bark','palm_leaf2','Material.066','Material.067','Material.024','Material.017','Material.016');GL=('t5','t0','t8','t11')
    from collections import Counter;one=None
    for nm,m,v,N,u,t in P:
        c=J['mats'][m];b=(c['t'] or '').split('/')[-1].split('.')[0]
        if v[:,0].max()>100 or 'Real Tree' in nm or any(m.startswith(q) for q in drop) and not nm.startswith('Trunk') or m=='Material.019' or 'Grass'==m:continue
        pm=nm.startswith(('Trunk','Leaves','Branches'))
        if pm:
            if not nm.startswith(('Trunk.011','Leaves.009')):continue
            v=v-[21.6,.1,.4]
        elif np.linalg.norm(np.ptp(v,0))<2.6 and b not in SG or len(t)>2000 and np.ptp(v[:,0])<3:continue
        else:v=v*.72
        if b in SG:
            x,yy,w,h=SG[b];uv=u-np.floor(u.min(0)+1e-4) if u.max()>1.01 or u.min()<-.01 else u;uv=np.clip(uv,0,1);u=np.c_[(x+1+uv[:,0]*(w-2))/512,(yy+1+uv[:,1]*(h-2))/512];put('sg' if b in GL else 'w',v,N,u,t,'s');continue
        if b:a=np.asarray(Image.open(c['t']).convert('RGB').resize((1,1),Image.BOX))[0,0]/255.
        else:l=np.array(c['c'][:3]);a=np.where(l>.0031,1.055*np.maximum(l,1e-6)**(1/2.4)-.055,l*12.92)
        if m=='Palm_Leaves':a=np.array([.26,.34,.13])
        a=tuple(int(q*255*(1 if pm else .82)) for q in a);i=pal.setdefault(a,len(pal));u=np.tile([(i%32*16+8)/512,(i//32*16+8)/512],(len(v),1));put('pm' if pm else 'w',v,N,u,t,'pl' if nm.startswith('Leaves') else 'pt' if pm else 'w')
    for a,i in pal.items():d.rectangle((i%32*16,i//32*16,i%32*16+15,i//32*16+15),fill=a)
    print('palitra',len(pal));sv(im,'dan-c',82);flush('dan',{'w':(15000,0),'pl':(1500,0),'pt':(260,0)})
if k=='guns':  # silah paketi: hər silah ayrıca qrup, xüsusi miqyas; lülə −z, oturacaq metrlə
    J,P=load('wpk')
    for nm,m,v,N,u,t in P:
        lo,hi=v.min(0),v.max(0);z=(lo[2]+hi[2])/2;v=np.c_[-(v[:,2]-z),v[:,1]-lo[1],v[:,0]-lo[0]]*.01;N=np.c_[-N[:,2],N[:,1],N[:,0]];put(m,v,N,u,t)
        im=Image.open(J['mats'][m]['t']).convert('RGB').resize((512,512),Image.LANCZOS);sv(im,'g-'+m,60)
    flush('guns',{})
if k=='amv':  # Patria AMV (BMP-3 qülləsi): gövdə, təkər, qüllə, lülə ayrıca; qum rəngi tünd yaşıla çevrilir
    J,P=load('amv');C=Image.new('RGB',(1536,1024),(30,30,28));cell={'body':(0,0,1024),'turret':(1024,0,512),'mg_pkt':(1024,512,256),'bmp_3_gun':(1280,512,128),'rifled':(1280,640,128),'net_f':(1408,512,128),'net_b':(1408,640,128),'headlight':(1280,768,128),'optic':(1408,768,128)};T={}
    def cl(m):
        t=(J['mats'][m]['t'] or '');return next((c for c in cell if c in t.split('/')[-1]),'optic')
    for m in J['mats']:
        t=J['mats'][m]['t']
        if not t:continue
        x,y,s=cell[cl(m)];im=Image.open(t).convert('RGB').resize((s,s),Image.LANCZOS);ao=t.replace('_c_us_camo_modern_desert_tan','_ao')
        if 'patria' in t:
            f='/'.join(U.split('/')[:-1])+'/raw/amv2/'+os.path.basename(t).split('_c_us')[0]+'_ao.jpg';a=np.asarray(im).astype(float)/255;l=a.mean(2,keepdims=True);a=np.clip((l+(a-l)*.35)*np.array([.60,.66,.48])*1.05,0,1)
            if os.path.exists(f):a=a*(.35+.65*np.asarray(Image.open(f).convert('L').resize((s,s)))[...,None]/255.)
            im=Image.fromarray((a*255).astype('u1'))
        C.paste(im,(x,y))
    sv(C.resize((1152,768),Image.LANCZOS),'amv-c',78);WH=[]
    for nm,m,v,N,u,t in P:
        n=nm.split('#')[-1]
        if 'propeller' in n or 'antenna_02' in n:continue
        x,y,s=cell[cl(m)];u=u-np.floor(u[t].mean((0,1))) if u.min()<-.02 or u.max()>1.02 else u;u=np.c_[(x+np.clip(u[:,0]%1.00001,.001,.999)*s)/1536,(y+np.clip(u[:,1]%1.00001,.001,.999)*s)/1024]
        if n.startswith('wheel'):
            c=(v.min(0)+v.max(0))/2;WH.append([round(float(q),3) for q in c])
            if 'l_01' in n:put('wheel',v-c,N,u,t);T['wheel']=(1100,0)
            continue
        if re.match(r'gun_barrel|bone_gun',n):put('gun',v-[0,2.55,.25],N,u,t,'g'+n);T['g'+n]=(500,0)
        elif re.match(r'bone_turret|.*_(8[3-9]|9\d|10[0-367])$',n):put('tur',v-[0,0,-.75],N,u,t,'t'+n);T['t'+n]=(3600 if 'bone_turret' in n else 160,0)
        else:put('body',v,N,u,t,'root' if 'root' in n else 'etc');T.update(root=(9000,0),etc=(1800,0))
    # faylda normal yoxdur: sabit yazılır ki, sadələşdirmə qırılmasın; normallar oyunda hesablanır
    for L in G.values():
        for i,(v,N,u,t) in enumerate(L):L[i]=(v,N*0+[0,1,0],u,t)
    json.dump(WH,open(W+'/amvw.json','w'));flush('amv',T)

# "MH-6 Little Bird Low Poly" — Muhamad Mirza Arrafi (CC BY 4.0): gövdə, şüşə, baş və quyruq rotoru; burun -x
if k=='heli':
    H=[-.17,-.085];b=np.load(W+'/heli/b.npz');g=np.load(W+'/heli/g.npz');v,N,u,t,r=[b[q] for q in 'vNutr'];S=3.45;y0=v[:,1].min();lab=np.zeros(len(t),int)
    for c in np.unique(r):
        q=np.unique(t[r==c]);a,z=v[q].min(0),v[q].max(0);m=(a+z)/2
        if m[0]>1.19 and z[0]<1.29 and .05<m[2]<.12:lab[r==c]=2
        elif z[1]>.31 and (r==c).sum()==44 or z[1]>.32 and np.hypot(m[0]-H[0],m[2]-H[1])<.26:lab[r==c]=1
    f=lambda v:np.c_[(v[:,0]-H[0])*S,(v[:,1]-y0)*S,(v[:,2]-H[1])*S]
    q=np.unique(t[lab==2]);tc=(f(v[q]).min(0)+f(v[q]).max(0))/2;print('quyruq',tc,'rotor',f(v[np.unique(t[lab==1])]).min(0),f(v[np.unique(t[lab==1])]).max(0))
    put('body',f(v),N,u,t[lab==0]);put('rot',f(v),N,u,t[lab==1]);put('tail',f(v)-tc,N,u,t[lab==2]);put('glass',f(g['v']),g['N'],g['u'],g['t']);flush('heli_',dict(body=(5200,0),rot=(900,0),tail=(300,0),glass=(700,0)))
