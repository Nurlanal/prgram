"""Yükləmə ekranının fonu: səma, kran, ot, yağış, işıq ləkələri + sq_rgb.png/sq_dep.png → load.webp"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W,H=2000,1000;R=np.random.RandomState(11)
def noise(w,h,cx,cy,o=6,p=.55,seed=1):
    r=np.random.RandomState(seed);a=np.zeros((h,w));k=1;t=0
    for i in range(o):
        g=r.rand(int(cy*2**i)+3,int(cx*2**i)+3)*255
        a+=k*np.asarray(Image.fromarray(g.astype('uint8')).resize((w,h),Image.BICUBIC),float)/255;t+=k;k*=p
    return a/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y,X=np.mgrid[0:H,0:W];u=X/W;v=Y/H
n=noise(W,H,4,3,7,.55,3);n2=noise(W,H,7,3,6,.5,9)
glow=np.exp(-(((u-.60)/.33)**2+((v-.20)/.42)**2))
cl=ss(.38,.66,n*.65+n2*.35+glow*.10)
lum=.15+.32*cl+glow*(.30+.34*cl)
sky=np.stack([lum*.80+.01,lum*.93+.025,lum*.97+.045],-1)
sky*= (1-.45*ss(.25,.7,np.abs(u-.55))*(1-cl*.4))[...,None]
haze=np.exp(-((v-.74)/.16)**2)*(.25+.5*np.exp(-((u-.6)/.4)**2))
sky=sky*(1-haze[...,None]*.6)+np.array([.50,.58,.62])*haze[...,None]*.6
img=sky
def layer(draw,col,blur,op=1.):
    global img
    m=Image.new('L',(W,H),0);draw(ImageDraw.Draw(m));m=np.asarray(m.filter(ImageFilter.GaussianBlur(blur)),float)/255*op
    img=img*(1-m[...,None])+np.array(col)*m[...,None]
def trees(base,amp,seed,a=0,b=W):
    r=np.random.RandomState(seed);prof=noise(W,1,9,1,7,.62,seed)[0]
    def d(D):
        D.polygon([(a,H)]+[(x,base-amp*(prof[x]*1.7-.4)-r.rand()*5) for x in range(a,b,3)]+[(b,H)],fill=255)
        for _ in range(26):
            x=r.randint(a,b);h=amp*(.5+r.rand()*.8);y=base-amp*.35
            for k in range(26):
                t=r.rand();w=h*.35*(1-t)*r.rand();D.ellipse([x-w-9+r.randint(-14,14),y-h*t-9,x+w+9,y-h*t+13],fill=255)
    return d
layer(trees(770,70,21),(.27,.33,.36),3)
def crane(D):
    def lat(p,q,w0,w1,nn,t):
        p=np.array(p,float);q=np.array(q,float);d=(q-p)/np.linalg.norm(q-p);nr=np.array([-d[1],d[0]]);P=[];Q=[]
        for i in range(nn+1):
            k=i/nn;c=p+(q-p)*k;w=w0+(w1-w0)*k;P.append(tuple(c+nr*w));Q.append(tuple(c-nr*w))
        for i in range(nn):
            D.line([P[i],P[i+1]],fill=255,width=t);D.line([Q[i],Q[i+1]],fill=255,width=t);D.line([P[i],Q[i+1]] if i%2 else [Q[i],P[i+1]],fill=255,width=max(1,t-2));D.line([P[i],Q[i]],fill=255,width=max(1,t-2))
    lat((330,800),(20,190),20,9,20,5);lat((330,800),(395,560),16,8,8,4);D.line([(20,190),(395,560)],fill=255,width=3);D.line([(20,190),(330,500),(395,560)],fill=255,width=2);D.line([(24,190),(24,420)],fill=255,width=2);D.rectangle([285,745,400,830],fill=255)
layer(crane,(.13,.17,.19),1.6,.88)
def tower(D):
    x=1822
    for y0,y1,w in[(515,800,13)]:
        D.line([(x-w,y1),(x-w+3,y0)],fill=255,width=4);D.line([(x+w,y1),(x+w-3,y0)],fill=255,width=4)
        ys=np.arange(y0,y1,22)
        for i,y in enumerate(ys):
            D.line([(x-w,y),(x+w,y+22)] if i%2 else [(x+w,y),(x-w,y+22)],fill=255,width=2);D.line([(x-w,y),(x+w,y)],fill=255,width=2)
    D.rectangle([x-27,492,x+27,517],fill=255);D.rectangle([x-20,474,x+20,494],fill=200);D.line([(x-27,480),(x+27,480)],fill=255,width=3);D.line([(x,474),(x,440)],fill=255,width=3)
layer(tower,(.12,.16,.18),1.3,.92)
layer(trees(850,115,33,0,560),(.095,.125,.13),3);layer(trees(845,120,35,1450,W),(.085,.115,.12),3)
layer(lambda D:D.polygon([(0,H),(0,815)]+[(x,820+10*np.sin(x*.006)) for x in range(0,W,10)]+[(W,810),(W,H)],fill=255),(.085,.10,.085),6)
hz=np.exp(-((v-.80)/.07)**2)*(.35+.3*noise(W,H,5,8,4,.5,17));img=img*(1-hz[...,None]*.55)+np.array([.42,.49,.52])*hz[...,None]*.55
# dəstə
S=np.asarray(Image.open('sq_rgb.png').convert('RGBA'),float)/255;D_=np.asarray(Image.open('sq_dep.png').convert('L'),float)/25
al=S[...,3:4];c=S[...,:3]**1.12
g=c.mean(-1,keepdims=True);c=g+(c-g)*.72;c=c*np.array([.90,.99,1.02])
dz=np.clip((D_-3.2)/3.2,0,1)[...,None]*.42;c=c*(1-dz)+np.array([.36,.43,.46])*dz
sh=1-.55*ss(.62,1.0,v)[...,None];c*=sh
bl=np.asarray(Image.fromarray((img.clip(0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(26)),float)/255
am=np.asarray(Image.fromarray((al[...,0]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(7)),float)/255
wrap=((1-am)*al[...,0])[...,None];c=c+bl*wrap*.9
img=img*(1-al)+c*al
# ot
def grass(n,y0,y1,h0,h1,w,cols,blur,seed,op=1.):
    global img
    r=np.random.RandomState(seed);L=Image.new('RGBA',(W,H),(0,0,0,0));D=ImageDraw.Draw(L)
    for _ in range(n):
        x=r.uniform(-40,W+40);y=r.uniform(y0,y1);h=r.uniform(h0,h1)*(.6+.8*abs(np.sin(x*.004+seed)));b=r.normal(.12,.28)*h;c0=np.array(cols[r.randint(len(cols))])*r.uniform(.6,1.25);pts=[]
        for k in range(8):
            t=k/7;pts.append((x+b*t*t,y-h*t*(1-.12*abs(b/h)*t)))
        ww=r.uniform(.6,1.)*w
        poly=[(px-ww*(1-i/7)**.7,py) for i,(px,py) in enumerate(pts)]+[(px+ww*(1-i/7)**.7,py) for i,(px,py) in reversed(list(enumerate(pts)))]
        D.polygon(poly,fill=tuple(int(np.clip(q,0,255)) for q in c0)+(255,))
        if r.rand()<.1:D.ellipse([pts[-1][0]-w*.6,pts[-1][1]-w*2.4,pts[-1][0]+w*.6,pts[-1][1]+w],fill=tuple(int(np.clip(q*1.3,0,255)) for q in c0)+(255,))
    A=np.asarray(L,float)/255;a=A[...,3:4];pm=np.concatenate([A[...,:3]*a,a],-1);pm=np.stack([np.asarray(Image.fromarray((pm[...,i]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur)),float)/255 for i in range(4)],-1)
    img=img*(1-pm[...,3:4]*op)+pm[...,:3]*op
grass(3200,850,960,30,90,2.0,[(38,48,34),(52,62,38),(30,38,30)],1.0,5)
grass(2600,930,1040,60,150,2.8,[(30,40,26),(46,56,32),(64,70,44),(22,29,22)],.7,6)
grass(420,1000,1090,120,260,6,[(20,27,17),(33,41,22),(14,19,13)],6,8,.95)
# yağış
rl=np.zeros((H,W));
for cnt,l0,l1,wd,br,bk,sd in[(1500,10,26,1,.42,.6,1),(300,24,52,2,.55,1.0,2),(38,40,90,5,.85,2.6,3)]:
    r=np.random.RandomState(sd);m=Image.new('L',(W,H),0);D=ImageDraw.Draw(m)
    for _ in range(cnt):
        x,y,l=r.uniform(0,W),r.uniform(0,H),r.uniform(l0,l1);D.line([(x,y),(x-l*.55,y+l)],fill=int(255*r.uniform(.3,1)*br),width=wd)
    rl=np.maximum(rl,np.asarray(m.filter(ImageFilter.GaussianBlur(bk)),float)/255)
img=1-(1-img)*(1-rl[...,None]*np.array([.80,.88,.92])*.75)
# işıq ləkələri
r=np.random.RandomState(23);bk=np.zeros((H,W,3))
P=[(35,120,62,.34),(110,70,40,.28),(250,860,95,.30),(150,930,60,.2),(455,330,46,.24),(520,480,30,.2),(1050,955,46,.32),(1110,985,38,.28),(1570,900,58,.24),(1660,640,40,.2),(1740,95,26,.3),(1930,90,50,.24),(1880,560,60,.14),(700,60,36,.2),(1350,140,24,.25),(860,900,34,.18)]+[(r.uniform(0,W),r.uniform(0,H),r.uniform(6,20),r.uniform(.1,.3)) for _ in range(46)]
for x,y,q,b in P:
    d=np.hypot(X-x,Y-y);e=(1-ss(q-2.5,q+1.5,d))*(.55+.45*ss(q*.55,q,d));bk+=(e*b)[...,None]*(np.array([.86,.93,.95]) if y<700 else np.array([.86,.90,.72]))
img=1-(1-img.clip(0,1))*(1-bk.clip(0,1)*.85)
# rəng və haşiyə
img=img.clip(0,1);l=img.mean(-1,keepdims=True);img=img+(np.array([-.012,.006,.016])*(1-l));img=(img-.5)*1.06+.505
vg=1-.55*ss(.45,1.05,np.hypot((u-.52)*1.35,(v-.48)*1.15))[...,None];img=img*vg+R.normal(0,.010,(H,W,1))
Image.fromarray((img.clip(0,1)*255).astype('uint8')).save('load.png')
Image.open('load.png').resize((1600,800),Image.LANCZOS).save('load.webp',quality=74,method=6)
