"""Prosedur səslər (tam orijinal sintez): mühərrik qatları, külək, yağış, təkər, şassi, flap, salon, hava limanı, xəbərdarlıqlar"""
import numpy as np,sys,subprocess,os
from scipy.signal import butter,sosfiltfilt,sosfilt
O=sys.argv[1]; sr=32000; rng=np.random.default_rng(2)
def noise(n,color=0):
    f=np.fft.rfftfreq(n,1/sr); s=(rng.standard_normal(len(f))+1j*rng.standard_normal(len(f)))/np.maximum(f,20)**(color/2); x=np.fft.irfft(s,n); return x/x.std()     # dövri → tikişsiz təkrar
def band(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/sr); g=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); y=np.fft.irfft(X*g,len(x)); return y/y.std()
def save(n,x,g=.8,q=4):
    x=x/np.abs(x).max()*g; x=np.tanh(x*1.05)/np.tanh(1.05); w=f'/tmp/{n}.raw'; (x*32767).astype('<i2').tofile(w); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','1','-i',w,'-c:a','libvorbis','-q:a',str(q),f'{O}/{n}.ogg'],check=True); os.remove(w)
def tone(T,parts):
    t=np.arange(int(T*sr))/sr; return sum(a*np.sin(2*np.pi*round(f*T)/T*t+rng.random()*6.28) for f,a in parts)
T=6;n=T*sr;t=np.arange(n)/sr; lfo=lambda f,d:1+d*np.sin(2*np.pi*round(f*T)/T*t+rng.random()*6)
save('eng_rumble',band(noise(n,1.4),28,240)*lfo(.5,.12)+.25*band(noise(n,1),200,900))
save('eng_fan',tone(T,[(420,.5),(841,.35),(1262,.25),(1683,.16),(2524,.12),(3366,.06)])*lfo(1.3,.10)*lfo(.33,.12)+.30*band(noise(n),700,3800))
save('eng_buzz',sum(np.sin(2*np.pi*round(62*k*T)/T*t+rng.random()*6)*(1/k**.8)*(.5+.5*rng.random()) for k in range(1,34))*lfo(2.1,.08)+.3*band(noise(n,1),90,1400))
save('wind',band(noise(n,.7),180,2600)*lfo(.17,.10)*lfo(.5,.06)); save('rain',band(noise(n),900,9000)*.5+band((rng.random(n)<.004)*rng.random(n),1200,8000)*1.0+.5*band(noise(n,1),150,900)*lfo(.33,.2))
save('cabin',band(noise(n,1.2),60,700)+.18*band(noise(n),1500,5200)+.05*tone(T,[(400,1),(800,.4)])); save('roll',band(noise(n,1.5),22,190)*lfo(3,.25)+.25*band(noise(n,1),200,900)*lfo(7,.3)); save('turb',band(noise(n,1.8),14,90)*(.6+.4*band(noise(n,2),.3,3)))
save('airport',band(noise(n,1.2),70,900)*.6+.25*tone(T,[(118,.5),(236,.3),(355,.2)])*lfo(.33,.5)+.1*band(noise(n),2000,6000))
def env(n,a,d): k=np.arange(n)/sr; return np.minimum(k/a,1)*np.exp(-np.maximum(k-a,0)/d)
def shot(T): return int(T*sr)
m=shot(1.1); save('touch',band(noise(m,1.6),25,160)*env(m,.004,.16)+.55*band(noise(m),900,4200)*env(m,.01,.13)*(1+np.sin(np.arange(m)/sr*2*np.pi*48))); save('bump',band(noise(shot(.4),1.6),25,170)*env(shot(.4),.003,.06))
m=shot(3.4); k=np.arange(m)/sr; e=np.clip(k/.25,0,1)*np.clip((3.4-k)/.4,0,1); g=(.5*band(noise(m,1),90,1100)+.35*np.sign(np.sin(2*np.pi*np.cumsum(150+14*np.sin(k*2))/sr))*.4+.25*np.sin(2*np.pi*612*k))*e; b=np.zeros(m)
for a in(.05,2.95): j=int(a*sr); w=band(noise(shot(.35),1.6),30,260)*env(shot(.35),.003,.06)*4; b[j:j+len(w)]+=w[:m-j]
save('gear',g+b); m=shot(2.2);k=np.arange(m)/sr; save('flaps',(.6*np.sin(2*np.pi*np.cumsum(np.full(m,238.))/sr)+.35*np.sin(2*np.pi*476*k)+.35*band(noise(m,1),200,1900))*np.clip(k/.12,0,1)*np.clip((2.2-k)/.2,0,1))
def beep(fs,d): return np.concatenate([np.sin(2*np.pi*f*np.arange(int(d*sr))/sr)*np.clip(np.minimum(np.arange(int(d*sr)),int(d*sr)-np.arange(int(d*sr)))/200,0,1) for f in fs])
save('chime',beep([880],.9)*np.exp(-np.arange(int(.9*sr))/sr/.3)); save('crc',beep([988,784]*4,.13)); save('apoff',beep([1180,940,1180,940,740],.11)); save('click',band(noise(shot(.05)),1500,7000)*env(shot(.05),.001,.007)); save('wiper',band(noise(shot(.9)),250,2200)*np.sin(np.linspace(0,np.pi,shot(.9)))**.7*(1+.5*np.sin(np.arange(shot(.9))/sr*2*np.pi*31)),.5)
m=shot(5.5); save('thunder',band(noise(m,1.9),18,190)*(env(m,.02,.9)+.6*np.roll(env(m,.1,1.1),shot(.8))+.4*np.roll(env(m,.2,1.0),shot(1.9)))+.3*band(noise(m),700,5000)*env(m,.002,.09)); m=shot(3); save('crash',band(noise(m,1.4),25,900)*env(m,.004,.6)+.5*band(noise(m),700,6000)*env(m,.003,.3))
