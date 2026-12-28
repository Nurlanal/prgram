"""Orijinal livreya ("XƏZƏR SƏMA"), kabinə panelləri və səth teksturaları. Rəsmi AZAL materialı YOXDUR."""
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter,zoom
from aircraft_specs import S
G=sys.argv[1]; T=G+'/tex/'; os.makedirs(T,exist_ok=True); F=G+'/fonts/'
def font(n,s,w=None):
    f=ImageFont.truetype(F+n,s)
    if w: f.set_variation_by_axes([w])
    return f
PEARL=(232,235,238);NAVY=(10,38,74);TEAL=(0,140,158);GOLD=(214,164,74);POM=(158,28,52)
def livery(k,p):
    W,H=4096,1024; L=p['L']; px=W/L; im=Image.new('RGB',(W,H),PEARL); d=ImageDraw.Draw(im)
    em=Image.new('L',(W,H),0); e=ImageDraw.Draw(em); mr=Image.new('RGB',(W,H),(0,70,0)) # G=roughness
    m=ImageDraw.Draw(mr)
    # hər tərəf: v 0..0.5 (sağ), 1..0.5 (sol). ayrı-ayrı yarım şəkil çəkib yerləşdiririk
    def side(right):
        h=H//2; a=Image.new('RGB',(W,h),PEARL); d=ImageDraw.Draw(a); g=Image.new('L',(W,h),0); eg=ImageDraw.Draw(g); r=Image.new('L',(W,h),64); rd=ImageDraw.Draw(r)
        x=np.arange(0,W+8,8); t=x/W
        def band(c,y0,am,ph,th,x0,x1):
            y=h*(y0-am*np.sin((t*2.2+ph)*np.pi)-.55*np.clip(t-.62,0,1)**1.5*2.2); th_=h*th*np.clip((t-x0)/.12,0,1)
            pts=[(a_,b) for a_,b,q in zip(x,y,t) if q>=x0]+[(a_,b+c_) for a_,b,c_,q in list(zip(x,y,th_,t))[::-1] if q>=x0]; d.polygon(pts,fill=c)
        d.rectangle([0,h*.80,W,h],fill=(206,213,219))
        band(NAVY,.86,.035,.10,1.2,.40,1); band(TEAL,.83,.035,.10,.035,.34,1); band(GOLD,.875,.03,.14,.010,.38,1)
        # qapılar
        dr=[.115,.45,.845] if L<50 else [.12,.36,.60,.86]
        dh=1.9/(np.pi*p['fh']/1)*H
        wy=h*(.5-.045 if False else .43)
        for q in dr: d.rounded_rectangle([q*W,wy-dh*.42,q*W+.9*px,wy+dh*.62],10,outline=(120,128,136),width=3)
        # pəncərələr
        n0,n1=.145*W,.835*W; st=.533*px; ww,wh=.25*px,.36/(np.pi*p['fh'])*H*1.15; X=n0
        while X<n1:
            if all(abs(X-(q*W+.45*px))>.8*px for q in dr):
                b=[X-ww/2,wy-wh/2,X+ww/2,wy+wh/2]; d.rounded_rectangle([b[0]-2,b[1]-2,b[2]+2,b[3]+2],8,fill=(196,202,208)); d.rounded_rectangle(b,7,fill=(22,28,36)); eg.rounded_rectangle(b,7,fill=int(150+100*((X*7.3)%1.0))); rd.rounded_rectangle(b,7,fill=20)
            X+=st
        # panel birləşmələri
        for X in np.arange(.06*W,.95*W,W*.047): d.line([(X,0),(X,h)],fill=(184,190,196),width=2); 
        for y in(.2,.62,.76): d.line([(0,h*y),(W,h*y)],fill=(190,196,201),width=2)
        # kokpit şüşəsi (xaricdən): qövs üzrə 3 panel
        fh=p['fh']; x0=fh*.30*px; 
        gl=(16,20,27)
        V=lambda xm,v:(xm*px,v*2*h/1)
        u=fh/4.14; q=[[(.95,.012),(1.62,.012),(1.90,.105),(1.30,.150)],[(1.36,.156),(1.96,.112),(2.52,.122),(2.42,.190)],[(2.50,.190),(2.60,.124),(3.02,.134),(3.02,.186)]]
        for poly in q:
            pts=[V(a_*u,b_) for a_,b_ in poly]; d.polygon(pts,fill=gl); d.line(pts+[pts[0]],fill=(130,136,142),width=5); rd.polygon(pts,fill=14)
        # yazı
        f=font('Exo2.ttf',int(H*.105),800); tx=Image.new('L',(W//2,int(H*.16)),0); ImageDraw.Draw(tx).text((0,0),'XƏZƏR SƏMA',font=f,fill=255); bb=tx.getbbox(); tx=tx.crop(bb); tx=tx.resize((int(tx.width*1.0*(H/np.pi/fh)**-1*px),tx.height)) 
        if right: tx=tx.transpose(Image.FLIP_LEFT_RIGHT)
        a.paste(Image.new('RGB',tx.size,NAVY),(int(.17*W),int(h*.175)),tx)
        reg=Image.new('L',(600,90),0); ImageDraw.Draw(reg).text((0,0),{'a320':'4K-XS20','a321':'4K-XS21','b787':'4K-XS87','b767':'4K-XS67','e190':'4K-XS90'}[k],font=font('Exo2.ttf',52,700),fill=255); reg=reg.crop(reg.getbbox())
        if right: reg=reg.transpose(Image.FLIP_LEFT_RIGHT)
        a.paste(Image.new('RGB',reg.size,PEARL),(int(.80*W),int(h*.47)+20),reg)
        return a,g,r
    # sağ tərəfdə burun sağdadır: xaricdən baxanda u tərsinə görünür → yazı güzgülənir
    R=side(True); Lf=side(False)
    im.paste(R[0],(0,0)); im.paste(Lf[0].transpose(Image.FLIP_TOP_BOTTOM),(0,H//2)); em.paste(R[1],(0,0)); em.paste(Lf[1].transpose(Image.FLIP_TOP_BOTTOM),(0,H//2)); rg=Image.new('L',(W,H)); rg.paste(R[2],(0,0)); rg.paste(Lf[2].transpose(Image.FLIP_TOP_BOTTOM),(0,H//2))
    a=np.asarray(im).astype(float); rng=np.random.default_rng(3); n=gaussian_filter(rng.random((H//4,W//4)),(1,14),mode='wrap'); n=(n-n.mean())/n.std(); a*=1+.010*np.kron(n,np.ones((4,4)))[...,None]
    s=gaussian_filter(rng.random((H//4,W//4)),(1.2,40),mode='wrap'); s=np.clip((s-s.mean())/s.std(),0,2.5); v=np.abs(np.linspace(-1,1,H//4)); lo=np.clip(1-v/.55,0,1)[:,None]      # qarın tərəfdə kir izləri
    a*=1-(np.kron(s*lo,np.ones((4,4)))*.055)[...,None]*np.array([.8,1,1.2]); a*=1-.05*np.kron(lo,np.ones((4,W)))[...,None]
    Image.fromarray(a.clip(0,255).astype('uint8')).save(f'{T}{k}_body.webp',quality=90); em.resize((2048,512)).save(f'{T}{k}_emis.webp',quality=80); rg.resize((2048,512)).save(f'{T}{k}_rough.webp',quality=80)
def fin():
    n=1024; im=Image.new('RGB',(n,n),NAVY); d=ImageDraw.Draw(im); y=np.arange(0,n+1,8)
    for c,o,w in((TEAL,.16,.30),((0,176,186),.30,.10),(GOLD,.415,.022),(POM,.56,.05)):
        q=[(n*(o+.62*(1-v/n)+.07*np.sin(v/n*5.2)),v) for v in y]; d.polygon(q+[(a+n*w,b) for a,b in q[::-1]],fill=c)
    # orijinal emblem: səkkizguşəli ulduz + dalğa
    c=(n*.60,n*.40); 
    for r,cl in((150,PEARL),(112,NAVY)):
        for a0 in(0,np.pi/4): d.polygon([(c[0]+r*np.cos(a0+i*np.pi/2),c[1]+r*np.sin(a0+i*np.pi/2)) for i in range(4)],fill=cl)
    for j in range(3): d.line([(c[0]-72+i*6,c[1]-26+j*28+10*np.sin(i*.52)) for i in range(25)],fill=(GOLD,PEARL,TEAL)[j],width=11,joint='curve')
    im.save(T+'fin.webp',quality=92)
def noise_tex(n,octs,seed,aniso=(1,1)):
    rng=np.random.default_rng(seed); o=np.zeros((n,n)); 
    for i,w in octs: q=gaussian_filter(rng.standard_normal((n,n)),(i*aniso[0],i*aniso[1]),mode='wrap'); o+=w*q/q.std()
    return (o-o.min())/(o.max()-o.min())
def normal(h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; n=np.stack([-gx,gy,np.ones_like(h)],2); n/=np.linalg.norm(n,axis=2,keepdims=True); return ((n*.5+.5)*255).astype('uint8')
def surf():
    n=512
    a=noise_tex(n,[(.6,1),(3,.5),(24,.8)],1); g=np.random.default_rng(21).random((n,n)); c=62+a*20+(g>.93)*26*g-(g<.10)*20; Image.fromarray(np.stack([c*1.02,c,c*.965],2).astype('uint8')).save(T+'asphalt.webp',quality=88); Image.fromarray(normal(noise_tex(n,[(.8,1),(2,.6)],2),9)).save(T+'asphalt_n.webp',quality=92)
    c=150+noise_tex(n,[(.6,.7),(8,.6),(40,1)],3)*40; q=Image.fromarray(np.stack([c,c*.985,c*.95],2).astype('uint8')); d=ImageDraw.Draw(q)
    for i in(0,256): d.line([(i,0),(i,n)],fill=(92,90,86),width=3);d.line([(0,i),(n,i)],fill=(92,90,86),width=3)
    q.save(T+'concrete.webp',quality=88)
    # təkrarlanan səth detalı (RGB = 3 miqyas)
    Image.fromarray((np.stack([noise_tex(n,[(1,1),(4,.8)],4),noise_tex(n,[(2,1),(10,1)],5),noise_tex(n,[(6,1),(30,1.5)],6)],2)*255).astype('uint8')).save(T+'detail.webp',quality=90)
    # su dalğası normalı
    h=noise_tex(n,[(2.2,.25),(6,.6),(16,1)],7,(1,1.8)); Image.fromarray(normal(h,14)).save(T+'waves_n.webp',quality=94)
    # fasad: 8×8 pəncərə; RGB rəng, ayrıca işıq maskası
    n=512; f=Image.new('RGB',(n,n),(205,198,186)); d=ImageDraw.Draw(f); e=Image.new('RGB',(n,n),0); ed=ImageDraw.Draw(e); rng=np.random.default_rng(9); s=n//8
    for y in range(8):
        d.line([(0,y*s),(n,y*s)],fill=(176,168,156),width=4)
        for x in range(8):
            b=[x*s+15,y*s+14,x*s+s-15,y*s+s-12]; d.rectangle([b[0]-3,b[1]-3,b[2]+3,b[3]+3],fill=(228,224,216)); v=int(rng.integers(30,70)); d.rectangle(b,fill=(v,v+10,v+20)); d.line([((b[0]+b[2])//2,b[1]),((b[0]+b[2])//2,b[3])],fill=(215,212,205),width=3)
            if y%2 and x in(2,5): d.rectangle([b[0]-7,b[3]-16,b[2]+7,b[3]+5],fill=(186,176,162)); d.line([(b[0]-7,b[3]-16),(b[2]+7,b[3]-16)],fill=(120,112,104),width=2)      # eyvan
            elif rng.random()<.35: d.rectangle([b[2]-14,b[3]+1,b[2]+2,b[3]+10],fill=(168,170,172)); d.line([(b[2]-13,b[3]+10),(b[2]-13,min(b[3]+40,n-1))],fill=(182,172,158),width=2)      # kondisioner
            if rng.random()<.45: q=rng.random(); c=(255,int(190+40*q),int(110+110*q)); w=.35+.65*rng.random(); ed.rectangle(b,fill=tuple(int(v*w) for v in c))
    f.save(T+'facade.webp',quality=88); e.save(T+'facade_e.webp',quality=85)
    g=Image.new('RGB',(256,256),(70,98,116)); d=ImageDraw.Draw(g)
    for i in range(0,257,64): d.line([(i,0),(i,256)],fill=(196,200,204),width=6); d.line([(0,i),(256,i)],fill=(196,200,204),width=5)
    g.save(T+'curtain.webp',quality=90)
    trees()
    # yumşaq işıq ləkəsi
    y,x=np.mgrid[-1:1:64j,-1:1:64j]; r=np.hypot(x,y); q=np.clip(1-r,0,1)**2.2; Image.fromarray(np.stack([q*255]*3,2).astype('uint8')).save(T+'glow.webp',lossless=True)
def trees():
    """Ağac atlası 1024² (alfa): yuxarı sıra enliyarpaq, qovaq, Eldar şamı, küknar; aşağı sıra iki meşə topası. Tam prosedur."""
    im=Image.new('RGBA',(2048,2048),(46,62,28,0)); rng=np.random.default_rng(4)
    def leaves(d,pts,s,hue,cx,cy,rx,ry):
        # arxadan önə; işıq sol-yuxarıdan, içəridə kölgə
        o=np.argsort(rng.random(len(pts))+pts[:,2]*1.2)
        for x,y,z in pts[o]:
            l=.34+.40*z+.34*np.clip((cy-y)/ry,-1,1)+.12*np.clip((cx-x)/rx,-1,1)+rng.normal(0,.09); l=np.clip(l,.12,1.25); q=s*rng.uniform(.5,1.15); a=rng.random()*3.14; c=tuple(int(np.clip(v*l*rng.uniform(.93,1.07),0,255)) for v in hue)
            ca,sa=np.cos(a),np.sin(a); d.polygon([(x+ca*q*u-sa*q*.55*v,y+sa*q*u+ca*q*.55*v) for u,v in((-1,0),(-.3,.9),(.6,.7),(1,0),(.5,-.8),(-.4,-.8))],fill=c+(255,))
    def blobs(cx,cy,rx,ry,n,m,r):
        p=[]
        for _ in range(n):
            a=rng.random()*6.283; k=rng.random()**.5*.80; bx,by=cx+k*rx*np.cos(a),cy+k*ry*np.sin(a); bz=rng.random(); q=r*rng.uniform(.65,1.2)
            t=rng.random(m)*6.283; u=rng.random(m)**.5; p.append(np.stack([bx+q*u*np.cos(t),by+q*.8*u*np.sin(t),np.clip(bz*.7+.3*(1-u)-.25*np.sin(t)*u,0,1)],1))
        return np.concatenate(p)
    def trunk(d,x,y0,y1,w,c=(74,60,46)):
        d.polygon([(x-w,y0),(x-w*.45,y1),(x+w*.45,y1),(x+w,y0)],fill=c+(255,)); d.polygon([(x,y0),(x+w*.1,y1),(x+w*.45,y1),(x+w,y0)],fill=tuple(int(v*.6) for v in c)+(255,))
    def broad(d,x,y,s,hue):
        trunk(d,x,y,y-210*s,13*s)
        for k in(-1,1,-.5,.6): d.line([(x,y-150*s),(x+k*110*s,y-270*s)],fill=(62,50,38,255),width=max(int(7*s),1))
        leaves(d,blobs(x,y-300*s,185*s,165*s,30,110,62*s),9*s+2,hue,x,y-300*s,185*s,165*s)
    def poplar(d,x,y,s): trunk(d,x,y,y-150*s,9*s,(120,112,98)); leaves(d,blobs(x,y-265*s,62*s,215*s,30,100,40*s),8*s+2,(98,128,56),x,y-265*s,70*s,215*s)
    def pine(d,x,y,s):
        trunk(d,x,y,y-260*s,11*s,(104,74,54))
        for k in range(7): b=y-(150+k*46)*s; w=(165-k*17)*s; leaves(d,blobs(x+rng.normal(0,14)*s,b,w,30*s,9,70,40*s),7*s+2,(74,98,52),x,y-280*s,w,180*s)
    def spruce(d,x,y,s):
        trunk(d,x,y,y-120*s,10*s,(70,54,42))
        for k in range(13):
            b=y-(60+k*33)*s; w=(150-k*11.2)*s; m=int(260*(1-k/16)); u=rng.uniform(-1,1,m); p=np.stack([x+u*w,b+np.abs(u)*26*s-rng.random(m)*36*s,.25+.6*rng.random(m)],1); leaves(d,p,8*s+2,(52,80,50),x,y-260*s,w,240*s)
    d=ImageDraw.Draw(im)
    broad(d,256,1016,1.0,(92,116,50)); poplar(d,768,1016,1.0); pine(d,1280,1016,1.0); spruce(d,1792,1016,1.0)
    for x0,mix in((0,0),(1024,1)):
        L=Image.new('RGBA',(1024,1024),(46,62,28,0)); dl=ImageDraw.Draw(L)
        for row in range(3):
            for k in range(7+row):
                x=90+(k+.5*(row%2)+rng.uniform(-.2,.2))*850/(6.5+row); s=rng.uniform(.52,.66)*(1.12-.20*row)*(1.25 if row==0 else 1.15); x=np.clip(x,130,894); y=1010-(2-row)*38
                (spruce if mix else broad)(dl,x,y,s*(1.25 if mix else 1.2),*(() if mix else ((int(80+rng.uniform(-12,22)),int(106+rng.uniform(-10,14)),int(44+rng.uniform(-6,10))),)))
        im.paste(L,(x0,1024),L)
    im=im.resize((1024,1024),Image.LANCZOS); a=np.asarray(im).copy(); m=a[...,3]<8; f=np.stack([gaussian_filter(a[...,c].astype(float)*(a[...,3]/255.),6) for c in range(3)],2)/(gaussian_filter(a[...,3]/255.,6)[...,None]+1e-3); a[m,:3]=np.clip(f,20,140)[m]      # kənarda tünd haşiyə qalmasın
    Image.fromarray(a).save(T+'trees.webp',quality=90,exact=True)
def panels():
    """Kabinə panelləri: rəngli + işıqlanan yazılar"""
    BG=(74,82,92)
    def mk(name,w,h,fn,bg=BG):
        a=Image.new('RGB',(w,h),bg); e=Image.new('RGB',(w,h),0); fn(ImageDraw.Draw(a),ImageDraw.Draw(e),w,h); n=np.asarray(a).astype(float); rng=np.random.default_rng(1); n*=1+.03*(rng.random((h,w,1))-.5); a=Image.fromarray(n.clip(0,255).astype('uint8')); a.save(f'{T}p_{name}.webp',quality=90); e.save(f'{T}p_{name}_e.webp',quality=88)
    fs=lambda s:font('B612Mono-Bold.ttf',s); WH=(222,226,228)
    def lab(d,e,x,y,s,z=15,c=WH,a='mm'): d.text((x,y),s,font=fs(z),fill=c,anchor=a); e.text((x,y),s,font=fs(z),fill=tuple(int(v*.7) for v in c),anchor=a)
    def btn(d,e,x,y,s,on=None,w=52,h=40):
        d.rounded_rectangle([x-w/2-3,y-h/2-3,x+w/2+3,y+h/2+3],5,fill=(30,33,37)); d.rounded_rectangle([x-w/2,y-h/2,x+w/2,y+h/2],4,fill=(52,56,61)); lab(d,e,x,y-h/2-13,s,12)
        if on: c={'g':(60,220,110),'w':(230,230,230),'b':(70,170,255),'a':(255,170,40)}[on]; d.rectangle([x-14,y+3,x+14,y+9],fill=c); e.rectangle([x-14,y+3,x+14,y+9],fill=c)
    def knob(d,e,x,y,s,r=20): d.ellipse([x-r-5,y-r-5,x+r+5,y+r+5],fill=(48,53,59)); d.ellipse([x-r,y-r,x+r,y+r],fill=(26,28,31)); d.line([(x,y),(x+r*.5,y-r*.8)],fill=WH,width=4); lab(d,e,x,y-r-15,s,12)
    def frame(d,b,t,e): d.rounded_rectangle(b,8,outline=(150,158,166),width=2); lab(d,e,(b[0]+b[2])/2,b[1]+2,' '+t+' ',14)
    def over(d,e,w,h):
        cols=[['ADIRS',['IR 1','IR 2','IR 3','ON BAT','ADR 1','ADR 2']],['HYD',['ENG 1','ELEC','ENG 2','PTU','BLUE','YEL']],['FUEL',['L TK 1','L TK 2','CTR 1','CTR 2','R TK 1','R TK 2']],['ELEC',['BAT 1','BAT 2','GEN 1','GEN 2','APU GEN','EXT PWR']],['AIR',['PACK 1','PACK 2','ENG BLD1','ENG BLD2','APU BLD','X BLEED']],['ANTI ICE',['WING','ENG 1','ENG 2','PROBE','WSHLD L','WSHLD R']],['EXT LT',['STROBE','BEACON','NAV','LAND','TAXI','LOGO']],['SIGNS',['BELTS','SMOKE','EMER','COCKPIT','DOME','STBY']],['APU',['MASTER','START','FIRE','CALL','FLT REC','EVAC']]]
        for i,(t,b) in enumerate(cols):
            cx,cy=(i%3)*w/3,(i//3)*h/3; frame(d,[cx+10,cy+16,cx+w/3-10,cy+h/3-8],t,e)
            for j,s in enumerate(b): btn(d,e,cx+w/3*(.2+.3*(j%3)),cy+h/3*(.40+.36*(j//3)),s,'gwbg'[(i+j)%4] if (i*7+j)%3==0 else None)
    mk('overhead',1024,1024,over)
    def ped(d,e,w,h):
        for s in(0,1):
            x=w*(.25+.5*s); d.rounded_rectangle([x-108,18,x+108,330],8,fill=(40,44,49)); d.rectangle([x-86,36,x+86,170],fill=(6,10,10))
            for r in range(5):
                for c in range(7): d.rounded_rectangle([x-95+c*28,184+r*28,x-95+c*28+21,184+r*28+20],3,fill=(82,88,94)); lab(d,e,x-84+c*28,194+r*28,'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[r*7+c],11)
            y0=690
            for j,t in enumerate(['VHF 1','ILS','XPDR']):
                y=y0+j*105; d.rounded_rectangle([x-112,y,x+112,y+92],6,outline=(140,146,152),width=2); d.rectangle([x-92,y+12,x+30,y+44],fill=(5,8,8)); lab(d,e,x+72,y+26,t[:5],15); [d.ellipse([x-92+k*46,y+54,x-62+k*46,y+84],fill=(28,30,33)) for k in range(4)]
        d.rectangle([14,350,w-14,670],fill=(58,64,72)); 
        for i,t in enumerate(['TOGA','FLX','CLB','','IDLE','REV']): lab(d,e,w*.5,375+i*52,t,16)
        for i,t in enumerate(['0','1','2','3','FULL']): lab(d,e,w*.93,390+i*58,t,18)
        for i,t in enumerate(['RET','1/2','FULL']): lab(d,e,w*.07,400+i*110,t,15)
        lab(d,e,w*.93,362,'FLAPS',14); lab(d,e,w*.085,362,'SPD BRK',14)
    mk('pedestal',512,1024,ped)
    def main(d,e,w,h):
        frame(d,[w*.545,h*.12,w*.63,h*.90],'LDG GEAR',e); 
        for i in range(3): d.rectangle([w*(.553+.024*i),h*.2,w*(.572+.024*i),h*.27],fill=(12,14,16))
        lab(d,e,w*.595,h*.36,'UP',18); lab(d,e,w*.595,h*.86,'DOWN',18); btn(d,e,w*.565,h*.5,'BRK MED','b',40,30); btn(d,e,w*.565,h*.70,'ANTISKID','w',40,30)
        for x in(.022,.978): knob(d,e,w*x,h*.3,'PFD',14); knob(d,e,w*x,h*.6,'ND',14)
    mk('main',2048,512,main)
    def fcu(d,e,w,h):
        d.rectangle([w*.08,h*.14,w*.92,h*.46],fill=(8,9,8))
        for x,s in((.16,'SPD'),(.38,'HDG'),(.62,'ALT'),(.84,'V/S')): knob(d,e,w*x,h*.74,'',20); lab(d,e,w*x,h*.07,s,18)
        for x,s,c in((.27,'LOC',None),(.46,'AP1','g'),(.54,'AP2',None),(.73,'APPR',None)): btn(d,e,w*x,h*.76,'',c,56,38); lab(d,e,w*x,h*.70,s,15)
    mk('fcu',1024,256,fcu)
    # material: kabinə plastiki / parça / dəri
    c=noise_tex(256,[(.7,1),(2,.7)],11); Image.fromarray(normal(c,5)).save(T+'plastic_n.webp',quality=92)
    y,x=np.mgrid[0:256,0:256]; q=((np.sin(x*np.pi/8)+np.sin(y*np.pi/8+(x//16%2)*np.pi))*.5); c=.5+.2*q+.15*noise_tex(256,[(.6,1),(20,1)],12); Image.fromarray(np.stack([c*62,c*84,c*112],2).clip(0,255).astype('uint8')).save(T+'fabric.webp',quality=88)
if __name__=='__main__':
    [livery(k,p) for k,p in S.items()]; fin(); surf(); panels(); os.system(f'du -sh {T}')
