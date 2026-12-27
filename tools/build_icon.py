"""Tətbiq ikonu (orijinal çəkiliş, heç bir aviaşirkət loqosu deyil): səma, dağlar, günəş və təyyarə silueti."""
import sys; from PIL import Image, ImageDraw, ImageFilter; import math
O=sys.argv[1]; N=1728
def bg():
    im=Image.new('RGB',(N,N)); d=ImageDraw.Draw(im)
    for y in range(N):
        t=y/N; a,b,c=(8,34,74),(26,122,150),(250,178,96); k=min(t/.55,1); q=max((t-.42)/.40,0); q=min(q,1)
        p=[a[i]+(b[i]-a[i])*k for i in range(3)]; d.line([(0,y),(N,y)],fill=tuple(int(p[i]+(c[i]-p[i])*q) for i in range(3)))
    g=Image.new('RGB',(N,N)); ImageDraw.Draw(g).ellipse([N*.56,N*.44,N*.80,N*.68],fill=(255,226,160)); g=g.filter(ImageFilter.GaussianBlur(26)); im=Image.composite(Image.new('RGB',(N,N),(255,232,176)),im,g.convert('L')); d=ImageDraw.Draw(im)
    def ridge(b,h,s,col): d.polygon([(0,N)]+[(x,int(N*(b-h*(abs(math.sin(x/N*s))*.6+abs(math.sin(x/N*s*2.3+1.1))*.4)))) for x in range(0,N+1,8)]+[(N,N)],fill=col)
    ridge(.74,.13,7.2,(58,96,118)); ridge(.80,.11,5.1,(28,64,90)); ridge(.88,.08,6.3,(12,38,62)); return im
def plane():
    im=Image.new('RGBA',(N,N)); d=ImageDraw.Draw(im); w=(255,255,255,255); S=N*.30; a=math.radians(-38)
    def P(pts): return [(N*.5+S*(x*math.cos(a)-y*math.sin(a)),N*.5+S*(x*math.sin(a)+y*math.cos(a))) for x,y in pts]
    body=[(1.05-.0*t,0) for t in(0,)]+[(.98,.065),(.80,.11),(-.70,.10),(-1.0,.02),(-1.0,-.02),(-.70,-.10),(.80,-.11),(.98,-.065)]
    for s in(1,-1):
        d.polygon(P([(.30,.08*s),(-.28,1.02*s),(-.44,1.02*s),(-.14,.08*s)]),fill=(224,236,244,255) if s>0 else w); d.polygon(P([(-.70,.05*s),(-.98,.40*s),(-1.08,.40*s),(-.95,.02*s)]),fill=(20,170,165,255)); d.polygon(P([(.26,.30*s),(.26,.41*s),(.0,.41*s),(.0,.30*s)]),fill=(10,44,84,255))
    d.polygon(P(body),fill=w); d.polygon(P([(-.55,.03),(-1.08,.03),(-1.08,-.03),(-.55,-.03)]),fill=(10,44,84,255)); return im
b,p=bg(),plane(); sh=Image.new('RGBA',(N,N)); sh.paste((0,20,40,110),(14,26),p.split()[3]); sh=sh.filter(ImageFilter.GaussianBlur(16))
f=Image.alpha_composite(sh,p); b.resize((432,432),3).save(f'{O}/icon_bg.png'); f.resize((432,432),3).save(f'{O}/icon_fg.png')
c=Image.alpha_composite(b.convert('RGBA'),f).crop([int(N*.12)]*2+[int(N*.88)]*2).resize((512,512),3); m=Image.new('L',(2048,2048)); ImageDraw.Draw(m).rounded_rectangle([0,0,2047,2047],430,fill=255); c.putalpha(m.resize((512,512),3)); c.save(f'{O}/icon.png')
mono=Image.new('RGBA',(N,N)); mono.paste((255,255,255,255),(0,0),p.split()[3]); mono.resize((432,432),3).save(f'{O}/icon_mono.png')
