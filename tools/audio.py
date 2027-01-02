"""Səslər: Dirənişdən (CC0) götürülən + hesablanan mühit, radio, nəfəs, musiqi.  python3 audio.py <direnis> <game>"""
import sys,os,subprocess,glob,numpy as np
import tempfile as _tf; TS=_tf.mktemp('.wav'); TL=_tf.mktemp('.wav')
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SRC,G=sys.argv[1:3]; O=f'{G}/audio'; sr=44100; r=np.random.default_rng(5)
def ff(i,o,*a): subprocess.run(['ffmpeg','-v','error','-y','-i',i,*a,'-c:a','libvorbis','-q:a','4',o],check=True)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=sr,output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a,fs=sr,output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a,'high',fs=sr,output='sos'),x)
def save(n,x,pk=.8,loop=0,ch=None):
    x=np.asarray(x,float)
    if loop:  # təkrar üçün uc-uca keçid
        k=int(loop*sr); w=np.linspace(0,1,k); w=w[:,None] if x.ndim>1 else w; x[:k]=x[:k]*np.sqrt(w)+x[-k:]*np.sqrt(1-w); x=x[:-k]
    x=x/np.abs(x).max()*pk; wavfile.write(TS,sr,(x*32767).astype(np.int16)); ff(TS,f'{O}/{n}.ogg')
T=lambda s:np.arange(int(s*sr))/sr; W=lambda s:r.standard_normal(int(s*sr))
def slow(s,f): 
    k=int(s*f)+3; return np.interp(np.arange(int(s*sr))/sr*f,np.arange(k),r.random(k))
for f in glob.glob(f'{SRC}/assets/snd/*.mp3'):
    n=os.path.basename(f)[:-4]
    if n.split('_')[0] in('rifle','pistol','shotgun','magIn','magOut','bolt','pump','shell','step','stepIn','hit','clang','slam','glass','punch','gren'): ff(f,f'{O}/{n}.ogg')
s=34; L=lambda: bp(W(s),90,420)*(.25+slow(s,.35)**2*1.3)+bp(W(s),500,1500)*slow(s,.5)**3*.35+lp(W(s),70)*.8; save('wind',np.stack([L(),L()],1),.7,4)
x=np.zeros(int(14*sr)); 
for c,f in((0,4300),(1,3900),(2,4700)):
    t=T(14); g=(np.sin(2*np.pi*(18+c*3)*t)>0)*(slow(14,1.1)>.45); x+=np.sin(2*np.pi*f*t)*lp(g.astype(float),90)*(.5-.13*c)
save('crickets',x,.35,1)
# radio: qıcıltı, klik, kəsilmə
t=T(3); save('static',bp(W(3),400,3200)*(.4+.6*slow(3,9)),.5,.3); t=T(.16); save('squelch',np.concatenate([bp(W(.05),700,3000)*.8,np.sin(2*np.pi*1150*T(.05))*.5,bp(W(.09),500,2800)*np.linspace(1,0,int(.09*sr))]),.5)
x=bp(W(1.3),300,3000)*(slow(1.3,14)>.4)*np.linspace(1,.1,int(1.3*sr)); save('radio_lost',x,.55)
# uzaq danışıq təəssüratı: format süzgəcli boğuq səs (söz deyil)
def mumble(s,f0,seed):
    q=np.random.default_rng(seed); t=T(s); f=f0*(1+.12*np.interp(t,np.linspace(0,s,9),q.uniform(-1,1,9))); p=np.cumsum(f)/sr; src=((p%1)<.12).astype(float)-.12; out=np.zeros_like(t); k=0
    while k<len(t)-4000:
        n=int(q.uniform(.07,.2)*sr); e=min(len(t),k+n); w=np.hanning(e-k); F1,F2=q.choice([(700,1200),(400,2000),(300,2300),(450,900),(600,1700)]); g=src[k:e]; out[k:e]+=(bp(g,F1*.8,F1*1.25)+.7*bp(g,F2*.85,F2*1.15))*w*q.uniform(.5,1); k+=int(n*q.uniform(.7,1.4))
    return out
for i in range(4): x=mumble(2.2,[118,105,128,98][i],i); x=bp(np.tanh(x/np.abs(x).max()*3),380,2900)+bp(W(2.2),500,2800)*.05; save(f'radio_talk_{i+1}',x,.5)
# nəfəs: içəri-çölə
def br(s,hard):
    o=np.zeros(int(s*sr)); a=int(s*.42*sr); b=int(s*.5*sr); q=bp(W(s*.42)[:a],600,2600)*np.hanning(a)*.7; z=bp(W(s*.5)[:b],300,1700)*np.hanning(b)**.8; o[:a]+=q; o[a:a+b]+=z; return o
save('breath',np.concatenate([br(2.1,0) for _ in range(3)]),.35); save('breath_run',np.concatenate([br(.82,1) for _ in range(6)]),.5)
for i in range(3): x=bp(W(.28),1200,6000)*np.hanning(int(.28*sr))*slow(.28,40)**2; save(f'cloth_{i+1}',x,.35)
t=T(.9); save('heart',(np.sin(2*np.pi*52*t)*np.exp(-t*16)+np.roll(np.sin(2*np.pi*46*t)*np.exp(-t*18),int(.24*sr))*.7),.9)
for i in range(2):
    s=7; t=T(s); save(f'thunder_{i+1}',lp(W(s),110)*np.exp(-t*.55)*(1-np.exp(-t*3))*(.4+slow(s,5)),.8)
def verb(x,s=2.8,cut=1800): 
    ir=W(s)*np.exp(-T(s)*5/s); return fftconvolve(x,lp(ir,cut))[:len(x)+int(s*sr)]
# uzaq atəş: real atəşin boğulmuş, əks-sədalı variantı
def load(n): subprocess.run(['ffmpeg','-v','error','-y','-i',f'{SRC}/assets/snd/{n}.mp3','-ac','1','-ar',str(sr),TL],check=True); return wavfile.read(TL)[1]/32768.
for i in(1,2,3): x=load(f'rifle_{i}'); y=verb(np.pad(lp(x,1400),(0,sr)),2.2,900); y=y/np.abs(y).max(); y[:len(x)]+=lp(x,1100)*.9; save(f'rifle_far_{i}',y[:int(2.3*sr)]*np.linspace(1,0,int(2.3*sr))**.6,.8)
# uzaq döyüş uğultusu
s=40; x=np.zeros(int(s*sr)); far=[lp(load(f'rifle_{i}'),500) for i in(1,2,3)]; k=sr
while k<len(x)-3*sr:
    for _ in range(r.integers(1,7)):
        q=far[r.integers(3)]*r.uniform(.2,1); x[k:k+len(q)]+=q[:len(x)-k]; k+=int(r.uniform(.09,.25)*sr)
        if k>len(x)-3*sr: break
    if r.random()<.35 and k<len(x)-3*sr: q=lp(load('slam'),220)*2.2; e=min(len(x),k+len(q)); x[k:e]+=q[:e-k]
    k+=int(r.uniform(1.5,5)*sr)
save('battle_far',verb(x,3,500)[:len(x)],.6,3)
save('crack',hp(W(.03),2500)*np.exp(-T(.03)*180),.8); t=T(.5); save('ricochet',np.sin(2*np.pi*np.cumsum(2600*np.exp(-t*2.2)+500)/sr)*np.exp(-t*9)*.5+hp(W(.5),2000)*np.exp(-t*60),.5)
t=T(.22); save('ui',np.sin(2*np.pi*720*t)*np.exp(-t*38)*.6+bp(W(.22),1500,5000)*np.exp(-t*90)*.5,.4); save('flash',bp(W(.05),1500,7000)*np.exp(-T(.05)*130),.5)
save('med',np.concatenate([bp(W(.5),900,5000)*slow(.5,18)**2,bp(W(.9),500,4000)*slow(.9,12)**2*.8]),.45); save('pickup',np.concatenate([bp(W(.08),800,4000)*.7,np.sin(2*np.pi*240*T(.12))*np.exp(-T(.12)*40)]),.5)
# ---------- musiqi: orijinal, kiçik septaklı (şüştər/çahargah rəngi: yarım ton + artırılmış sekunda), yay pad + ney kimi solo
A=440.; hz=lambda n:A*2**(n/12)
def strv(f,s,a=.9,rl=1.6,br_=900):
    t=T(s); x=np.zeros_like(t)
    for d in(-.16,-.05,.06,.17): ph=np.cumsum(f*2**(d/12*.9)*(1+.0025*np.sin(2*np.pi*(4.6+d)*t+d*9)))/sr+r.random(); x+=2*(ph%1)-1
    e=np.minimum(1,t/a)*np.minimum(1,(s-t)/rl); return lp(x,br_,3)*np.clip(e,0,1)**1.3
def ney(f,s,f0=None):
    t=T(s); g=f if f0 is None else f0+(f-f0)*np.clip(t/.16,0,1); v=1+.006*np.sin(2*np.pi*5.1*t)*np.clip((t-.35)/.5,0,1); p=2*np.pi*np.cumsum(g*v*np.ones_like(t))/sr; e=np.clip(t/.11,0,1)*np.clip((s-t)/.3,0,1)
    return (np.sin(p)+.33*np.sin(2*p)+.14*np.sin(3*p)+.05*np.sin(4*p)+bp(W(s),f*.9,min(f*2.4,9000))*.10)*e
def mix(buf,x,at,g): i=int(at*sr); e=min(len(buf),i+len(x)); buf[i:e]+=x[:e-i]*g
def music(name,bar,prog,mel,drum=0,g=1.,br_=900):
    S=bar*len(prog)+4; b=np.zeros((int(S*sr),2))
    for i,c in enumerate(prog):
        for k,n in enumerate(c): x=strv(hz(n-12 if k else n-24),bar+1.6,br_=br_); pan=.5+.28*(k-1); mix(b[:,0],x,i*bar,.10*(1-pan)*(1.5 if k==0 else 1)); mix(b[:,1],x,i*bar,.10*pan*(1.5 if k==0 else 1))
        if drum:
            for h in drum: t=T(1.4); q=np.sin(2*np.pi*(44*t+5*(1-np.exp(-t*22))))*np.exp(-t*5)+lp(W(1.4),300)*np.exp(-t*18)*.5; mix(b[:,0],q,i*bar+h*bar,.55); mix(b[:,1],q,i*bar+h*bar,.55)
    m=np.zeros(len(b)); at=0; pv=None
    for n,d in mel:
        if n is not None: mix(m,ney(hz(n),d*bar+.15,pv),at,.16); pv=hz(n)
        else: pv=None
        at+=d*bar
    for c in(0,1): b[:,c]+=m*(.55 if c else .45); b[:,c]+=verb(b[:,c]+m*.5,3.6,2600)[:len(b)]*.035
    save(name,b[:int(bar*len(prog)*sr+3*sr)],.8,3)
# re: -7 d, mib -6, fa# -3, sol -2, la 0, sib 1, do 3, re 5
D=[-7,0,5,8]; Eb=[-6,1,6,10]; Gm=[-2,1,5,10]; A_=[0,4,7,12]; Bb=[1,5,8,13]; Cm=[-9,-2,3,6]
music('mus_menu',6.,[D,D,Gm,D,Bb,Eb,A_,D],[(None,1),(5,.5),(6,.25),(5,.25),(3,.5),(1,.5),(0,1),(1,.25),(3,.25),(5,.5),(6,.5),(4,.5),(5,1.0)],0)
music('mus_tense',4.,[D,D,Eb,D,D,Cm,Eb,D],[],[0,.07],br_=420)
music('mus_last',5.,[D,Gm,Bb,A_,D,Eb,Gm,D],[(None,2),(5,.5),(8,.5),(6,.25),(5,.25),(4,.5),(5,1),(10,.5),(8,.5),(6,.5),(5,.25),(4,.25),(5,1)],[0,.25,.5,.875],br_=1100)
music('mus_memory',7.,[D,Gm,Eb,D,Bb,Gm,A_,D],[(5,.75),(4,.25),(5,.5),(8,.5),(6,.5),(5,.25),(4,.25),(5,1),(13,.5),(12,.25),(10,.25),(8,.5),(6,.5),(4,.5),(6,.25),(4,.25),(5,1)],0,br_=750)
print(len(os.listdir(O)))
