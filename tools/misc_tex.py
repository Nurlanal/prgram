"""Kiçik köməkçi teksturalar: bayraq, tüstü, linza kiri, səs-küy, hədəf.  python3 misc_tex.py <fx_qovluğu> <game>"""
import sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as gf, zoom
F,G=sys.argv[1:3]; T=f'{G}/textures'; r=np.random.default_rng(3)
Image.open(f'{F}/FX_flashMat_map.png').save(f'{T}/fx_flash.png'); Image.open(f'{F}/FX_H_map.png').resize((128,128),Image.LANCZOS).save(f'{T}/fx_hole.png')
def tile(n,c): q=gf(r.random((n,n)),c*.42,mode='wrap'); return (q-q.mean())/q.std()*.22+.5   # kənarları birləşir
def fbm(n,c): 
    s=0;w=1;t=0
    while c>=2: s=s+tile(n,c)*w; t+=w; w*=.55; c//=2
    return s/t
n=fbm(512,128); m=fbm(512,64); nz=lambda a:(a-a.min())/np.ptp(a)
Image.fromarray((np.stack([nz(n),nz(m),r.random((512,512))],-1)*255).astype(np.uint8)).save(f'{T}/noise.png')
y,x=np.mgrid[-1:1:256j,-1:1:256j]; d=np.hypot(x,y); q=np.clip((1-d)*1.5,0,1)*np.clip(nz(fbm(256,64))*1.8-.35,0,1); Image.fromarray(np.dstack([np.full((256,256,3),235,np.uint8),(q*255).astype(np.uint8)])).save(f'{T}/fx_smoke.png')
q=np.clip(1-d,0,1)**2; Image.fromarray(np.dstack([np.full((256,256,3),255,np.uint8),(q*255).astype(np.uint8)])).resize((64,64)).save(f'{T}/fx_glow.png')
a=np.zeros((512,1024))
for i in range(150):
    cx,cy,s=r.uniform(0,1024),r.uniform(0,512),r.choice([2,3,4,7,14],p=[.35,.3,.2,.1,.05]); yy,xx=np.mgrid[0:512,0:1024]; e=np.hypot((xx-cx),(yy-cy)*r.uniform(.8,1.2)); a+=np.clip(1-np.abs(e-s*.75)/(s*.5),0,1)*r.uniform(.15,.7)
for i in range(14):
    im=Image.new('L',(1024,512)); p=[(r.uniform(0,1024),r.uniform(0,512))]; an=r.uniform(0,6.28)
    for _ in range(22): an+=r.normal(0,.25); p.append((p[-1][0]+7*math.cos(an),p[-1][1]+7*math.sin(an)))
    ImageDraw.Draw(im).line(p,fill=130,width=1); a+=np.asarray(im)/255.*.6
a=gf(a,1.1)+zoom(r.random((6,10)),(512/6,1024/10),order=3)[:512,:1024]*.12; Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{T}/lens_dirt.png')
W,H=1024,512; im=Image.new('RGB',(W*2,H*2)); dr=ImageDraw.Draw(im)
for i,c in enumerate([(0,146,188),(228,0,43),(0,175,102)]): dr.rectangle([0,i*H*2/3,W*2,(i+1)*H*2/3],fill=c)
c=(W-H*2/60*1.0,H); R=H*2*.15; dr.ellipse([c[0]-R,c[1]-R,c[0]+R,c[1]+R],fill='white'); c2=(c[0]+H*2/30,c[1]); R2=H*2*.125; dr.ellipse([c2[0]-R2,c2[1]-R2,c2[0]+R2,c2[1]+R2],fill=(228,0,43))
s=(c[0]+H*2*.15*.72+H*2/60,c[1]); R3=H*2/12; dr.polygon([(s[0]+(R3 if i%2==0 else R3*.5)*math.cos(i*math.pi/8),s[1]+(R3 if i%2==0 else R3*.5)*math.sin(i*math.pi/8)) for i in range(16)],fill='white')
im.resize((512,256),Image.LANCZOS).save(f'{T}/flag.png')
im=Image.new('RGB',(256,256),(205,200,185)); dr=ImageDraw.Draw(im)
for i,(k,cc) in enumerate([(120,(60,60,58)),(88,(200,195,180)),(58,(60,60,58)),(28,(190,60,40))]): dr.ellipse([128-k,128-k,128+k,128+k],fill=cc)
im.filter(ImageFilter.GaussianBlur(.6)).save(f'{T}/target-c.png')
