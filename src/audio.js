// =====================================================================
//  SƏS: əvvəlcə sintez olunur, sonra assets/snd-dəki real yazılar (d-sn) onların yerinə keçir
// =====================================================================
const AU={ctx:null,b:{},vol:.8,mus:.6,n:0};
function synth(sr,dur,fn){const n=sr*dur|0,a=new Float32Array(n);fn(a,n,sr);let m=0;for(let i=0;i<n;i++){const v=Math.abs(a[i]);if(v>m)m=v}if(m>0)for(let i=0;i<n;i++)a[i]*=.95/m;const b=AU.ctx.createBuffer(1,n,sr);b.copyToChannel(a,0);return b}
const nz=()=>Math.random()*2-1;
class BP{constructor(f,q,sr){this.sr=sr;this.a=this.b=0;this.set(f,q)}set(f,q){const w=2*Math.PI*f/this.sr;this.r=Math.exp(-w/(2*q));this.c=2*this.r*Math.cos(w);this.g=1-this.r}p(x){const y=x*this.g+this.c*this.a-this.r*this.r*this.b;this.b=this.a;this.a=y;return y}}
class LP{constructor(f,sr){this.k=1-Math.exp(-2*Math.PI*f/sr);this.y=0}p(x){return this.y+=this.k*(x-this.y)}}
function gunBuf(o){return synth(44100,o.d,(a,n,sr)=>{const l1=new LP(o.lp,sr),l2=new LP(o.lp*.35,sr),l3=new LP(420,sr);let ph=0;for(let i=0;i<n;i++){const t=i/sr;const x=nz();const crack=(x-l1.p(x)*.5)*Math.exp(-t*o.c)*1.1,body=l2.p(x)*Math.exp(-t*o.b)*3.2,tail=l3.p(x)*Math.exp(-t*o.t)*2.2*(1-Math.exp(-t*60));ph+=2*Math.PI*(o.s*Math.exp(-t*18)+38)/sr;const sub=Math.sin(ph)*Math.exp(-t*o.b*.8)*o.sub;let v=crack+body+tail+sub;if(t<.004)v*=t/.004;a[i]=Math.tanh(v*1.7)}})}
function voice(dur,o){return synth(22050,dur,(a,n,sr)=>{const F=[new BP(500,6,sr),new BP(1100,8,sr),new BP(2500,9,sr)];let ph=0,jit=0,gr=0;const s0=Math.random()*9;for(let i=0;i<n;i++){const u=i/n,t=i/sr;if(i%64===0){jit=jit*.8+nz()*.2;const w=o.w(u,t+s0);F[0].set(w[0],6);F[1].set(w[1],8);F[2].set(w[2],8)}const f=o.f(u,t+s0)*(1+jit*(o.j||.18));ph+=f/sr;const p=ph%1;let g=(p<.6?Math.sin(p/.6*Math.PI)**2:0)*2-.6;gr=Math.floor(ph)%2?.55:1;g=g*gr+nz()*(o.n||.35);const e=o.e(u);const v=F[0].p(g)*1+F[1].p(g)*.8+F[2].p(g)*.5+(o.x||0)*g*.12;a[i]=Math.tanh(v*(o.dr||5))*e}})}
const env=(a,r)=>u=>Math.min(1,u/a)*Math.pow(Math.max(0,1-u),r);
function initAudio(){
  if(AU.ctx){AU.ctx.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  AU.ctx=new C();const c=AU.ctx;AU.master=c.createGain();AU.comp=c.createDynamicsCompressor();AU.comp.threshold.value=-14;AU.comp.ratio.value=5;AU.comp.release.value=.18;AU.lim=c.createDynamicsCompressor();AU.lim.threshold.value=-3;AU.lim.knee.value=2;AU.lim.ratio.value=20;AU.lim.attack.value=.002;AU.lim.release.value=.12;AU.lim.connect(c.destination);AU.bed=c.createGain();AU.master.connect(AU.comp).connect(AU.bed).connect(AU.lim);
  AU.vox=c.createGain();AU.vc=c.createDynamicsCompressor();AU.vc.threshold.value=-22;AU.vc.ratio.value=4;AU.vc.attack.value=.004;AU.vc.release.value=.15;AU.vc.connect(AU.vox).connect(AU.lim);
  AU.sfx=c.createGain();AU.sfx.gain.value=SET.sfx;AU.sfx.connect(AU.master);AU.amb=c.createGain();AU.amb.connect(AU.master);AU.music=c.createGain();AU.music.connect(AU.master);
  AU.rev=c.createConvolver();const ir=c.createBuffer(2,c.sampleRate*1.8,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k),l=new LP(3000,c.sampleRate);for(let i=0;i<d.length;i++)d[i]=l.p(nz())*Math.pow(1-i/d.length,3.2)}AU.rev.buffer=ir;AU.wet=c.createGain();AU.wet.gain.value=.22;AU.wet.connect(AU.rev).connect(AU.master);setVol();loadHelp();loadZs();loadVoices();loadSn();
  const B=AU.b;
  B.pistol=gunBuf({d:.5,lp:6500,c:60,b:26,t:9,s:170,sub:.8});B.smg=gunBuf({d:.32,lp:8000,c:85,b:38,t:14,s:200,sub:.5});B.rifle=gunBuf({d:.75,lp:7000,c:48,b:20,t:6,s:140,sub:1.1});B.shotgun=gunBuf({d:1.1,lp:4500,c:26,b:11,t:4.5,s:110,sub:1.7});
  B.sniper=B.rifle;B.pump=B.slam=null;B.sup=gunBuf({d:.26,lp:2400,c:130,b:55,t:18,s:115,sub:.3});B.ray=synth(44100,.55,(a,n,sr)=>{const l=new LP(2600,sr);let p=0,p2=0;for(let i=0;i<n;i++){const t=i/sr,f=180+1500*Math.exp(-t*17);p+=2*Math.PI*f/sr;p2+=2*Math.PI*(f*1.507+30*Math.sin(t*190))/sr;a[i]=(Math.sin(p+1.8*Math.sin(p2))*Math.exp(-t*9)+Math.sin(2*Math.PI*58*t)*Math.exp(-t*12)*.9+l.p(nz())*Math.exp(-t*22)*1.4)*Math.min(1,t*600)}});
  B.ash=synth(22050,1.3,(a,n,sr)=>{const h=new BP(3200,1.1,sr),l=new LP(380,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=h.p(nz()*(Math.random()<.08?3:.5))*Math.min(1,t*30)*Math.exp(-t*2.6)*1.5+l.p(nz())*Math.exp(-t*9)*2.4}});
  B.rayUp=synth(44100,1.1,(a,n,sr)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr,u=i/n;p+=2*Math.PI*(150+850*u*u)/sr;a[i]=(Math.sin(p)+.5*Math.sin(p*2.01)+.3*Math.sin(p*3.02))*Math.min(1,u*8)*Math.pow(1-u,.8)}});
  const click=(f,d,g)=>synth(44100,d,(a,n,sr)=>{const b=new BP(f,7,sr),b2=new BP(f*2.3,9,sr);for(let i=0;i<n;i++){const t=i/sr,x=nz()*Math.exp(-t*g);a[i]=b.p(x)+b2.p(x)*.7}});
  B.magOut=synth(44100,.3,(a,n,sr)=>{const b=new BP(1400,5,sr),l=new LP(900,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=b.p(nz()*Math.exp(-t*70))*2+l.p(nz())*Math.exp(-Math.pow((t-.1)*22,2))*.4}});
  B.magIn=synth(44100,.3,(a,n,sr)=>{const b=new BP(900,5,sr),b2=new BP(2600,8,sr);for(let i=0;i<n;i++){const t=i/sr,q=t>.09?t-.09:9;a[i]=b.p(nz()*Math.exp(-t*60))*.8+b2.p(nz()*Math.exp(-q*80))*1.5+b.a*Math.exp(-q*40)}});
  B.bolt=synth(44100,.36,(a,n,sr)=>{const b=new BP(2100,7,sr),b2=new BP(1200,5,sr);for(let i=0;i<n;i++){const t=i/sr,q=t>.15?t-.15:9;a[i]=b.p(nz()*Math.exp(-t*45))+b2.p(nz()*Math.exp(-q*55))*1.6}});
  B.shell=click(1700,.16,60);B.dry=click(3200,.07,120);B.casing=synth(44100,.35,(a,n,sr)=>{for(let i=0;i<n;i++){const t=i/sr;for(const[o,f]of[[0,5200],[.09,5600],[.16,5100]])if(t>o)a[i]+=Math.sin(2*Math.PI*f*(t-o))*Math.exp(-(t-o)*60)*(1-o*3)}});
  const step=(f,w)=>synth(22050,.24,(a,n,sr)=>{const l=new LP(f,sr),h=new BP(3400,1.4,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*38)*3+h.p(nz())*Math.exp(-Math.pow((t-.05)*26,2))*w}});
  B.step=[0,1,2,3].map(i=>step(260+i*50,1.3));B.stepIn=[0,1,2,3].map(i=>step(380+i*70,.15));
  B.hit=synth(22050,.22,(a,n,sr)=>{const l=new LP(700,sr),b=new BP(1500,2,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*30)*2+b.p(nz()*(Math.random()<.3?2:.2))*Math.exp(-t*24)}});
  B.head=synth(22050,.34,(a,n,sr)=>{const l=new LP(1200,sr),b=new BP(800,2,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*20)*2+b.p(nz()*(Math.random()<.12?5:0))*Math.exp(-t*11)*1.5}});
  B.burst=synth(22050,.9,(a,n,sr)=>{const l=new LP(210,sr),m=new LP(1300,sr),b=new BP(620,2,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*13)*6+m.p(nz())*Math.exp(-t*20)*1.6+b.p(nz()*(Math.random()<.1?6:0))*Math.exp(-t*4.5)*1.3*Math.min(1,t*14)}});
  B.punch=synth(22050,.25,(a,n,sr)=>{const l=new LP(300,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*24)*3+Math.sin(2*Math.PI*70*t)*Math.exp(-t*22)}});
  B.swing=synth(22050,.32,(a,n,sr)=>{const b=new BP(800,1.4,sr);for(let i=0;i<n;i++){const u=i/n;if(i%32===0)b.set(500+1400*Math.sin(u*Math.PI),1.5);a[i]=b.p(nz())*Math.sin(u*Math.PI)**2}});
  B.clang=synth(22050,.5,(a,n,sr)=>{for(let i=0;i<n;i++){const t=i/sr;for(const[f,d]of[[620,9],[1480,13],[2310,17],[3170,24]])a[i]+=Math.sin(2*Math.PI*f*t)*Math.exp(-t*d);a[i]+=nz()*Math.exp(-t*90)}});
  B.glass=synth(44100,.8,(a,n,sr)=>{const p=Array.from({length:26},()=>[Math.random()*.4,2500+Math.random()*6000,18+Math.random()*40]);for(let i=0;i<n;i++){const t=i/sr;a[i]=nz()*Math.exp(-t*30)*.8;for(const q of p)if(t>q[0])a[i]+=Math.sin(2*Math.PI*q[1]*(t-q[0]))*Math.exp(-(t-q[0])*q[2])*.25}});
  B.whoosh=synth(22050,1.4,(a,n,sr)=>{const l=new LP(500,sr);for(let i=0;i<n;i++){const u=i/n;a[i]=l.p(nz())*Math.min(1,u*14)*Math.pow(1-u,1.6)*3}});
  const gw=(a,b)=>(u,t)=>[a+90*Math.sin(t*5),b+260*Math.sin(t*3.1),2300+300*Math.sin(t*2)];
  B.groan=[78,92,66,104].map((f,i)=>voice(1.5+i*.25,{f:(u)=>f*(1+.25*Math.sin(u*3.1)-.2*u),w:gw(430+i*40,980),e:env(.15,.8),n:.4}));
  B.snarl=[120,145,105].map((f,i)=>voice(.7+i*.1,{f:(u)=>f*(1+.7*Math.sin(u*3.14)),w:gw(680,1350),e:env(.06,.7),n:.8,j:.4,dr:9}));
  B.zdie=[110,90,130].map((f,i)=>voice(1.0,{f:(u)=>f*(1.5-.9*u),w:(u)=>[700-350*u,1300-500*u,2400],e:env(.04,1),n:.6,j:.3,dr:7}));
  B.scream=voice(2.4,{f:(u,t)=>560+420*Math.sin(Math.min(1,u*2.2)*1.57)+60*Math.sin(t*38),w:(u,t)=>[1050,1900+200*Math.sin(t*20),3300],e:env(.05,.45),n:.55,j:.12,dr:12,x:2});
  B.roar=voice(1.9,{f:(u,t)=>52*(1+.6*Math.sin(u*3.14))+5*Math.sin(t*30),w:gw(420,820),e:env(.1,.6),n:.9,j:.35,dr:12});
  B.far=voice(3,{f:(u,t)=>420+190*Math.sin(u*3.1)+20*Math.sin(t*30),w:()=>[800,1500,2700],e:env(.3,1.2),n:.25,j:.05,dr:3});
  B.hurt=[150,165,140].map(f=>voice(.38,{f:u=>f*(1.3-.5*u),w:()=>[620,1150,2500],e:env(.05,1),n:.25,j:.06,dr:3}));
  B.rain=synth(22050,4,(a,n,sr)=>{const l=new LP(5200,sr),b=new BP(900,.7,sr);for(let i=0;i<n;i++){a[i]=l.p(nz())*.5+b.p(nz())*.5}for(let k=0;k<900;k++){const s=Math.random()*(n-400)|0,f=1200+Math.random()*3000,g=Math.random()*.35;for(let i=0;i<260;i++)a[s+i]+=Math.sin(2*Math.PI*f*i/sr)*Math.exp(-i/45)*g}for(let i=0;i<2000;i++){const u=i/2000;a[i]=a[i]*u+a[n-2000+i]*(1-u)}});
  B.rainIn=synth(22050,4,(a,n,sr)=>{const l=new LP(380,sr);for(let i=0;i<n;i++)a[i]=l.p(nz());for(let i=0;i<2000;i++){const u=i/2000;a[i]=a[i]*u+a[n-2000+i]*(1-u)}});
  B.thunder=synth(22050,5,(a,n,sr)=>{const l=new LP(160,sr),l2=new LP(900,sr);let e=0;for(let i=0;i<n;i++){const t=i/sr;if(i%900===0)e=e*.5+Math.random()*.5;a[i]=(l.p(nz())*4*e+l2.p(nz())*Math.exp(-t*5)*.7)*Math.min(1,t*12)*Math.exp(-t*.75)}});
  B.fire=synth(22050,3,(a,n,sr)=>{const l=new LP(300,sr);for(let i=0;i<n;i++)a[i]=l.p(nz())*1.6;for(let k=0;k<70;k++){const s=Math.random()*(n-600)|0,g=.3+Math.random();for(let i=0;i<300;i++)a[s+i]+=nz()*Math.exp(-i/(12+Math.random()*20))*g}for(let i=0;i<1500;i++){const u=i/1500;a[i]=a[i]*u+a[n-1500+i]*(1-u)}});
  B.heli=synth(22050,2,(a,n,sr)=>{const l=new LP(240,sr),l2=new LP(1600,sr);for(let i=0;i<n;i++){const t=i/sr,p=(t*11)%1;a[i]=l.p(nz())*5*Math.exp(-p*5)+Math.sin(2*Math.PI*46*t)*Math.exp(-p*6)*1.2+l2.p(nz())*.22+(Math.sin(2*Math.PI*620*t)+Math.sin(2*Math.PI*931*t)*.5)*.035}});
  B.gen=synth(22050,2,(a,n,sr)=>{const l=new LP(420,sr);for(let i=0;i<n;i++){const t=i/sr,p=(t*26)%1;a[i]=l.p(nz())*2*Math.exp(-p*4)+Math.sin(2*Math.PI*52*t)*.6+Math.sin(2*Math.PI*104*t)*.3}});
  // maşın siqnalı: iki tonlu buynuz (415 + 520 Hz, zəngin harmoniklər); tam dövrlü olduğu üçün qüsursuz təkrarlanır
  B.horn=synth(24000,1,(a,n,sr)=>{for(const[f,g]of[[415,1],[520,.9]])for(let k=1;k*f<5200;k++){const q=k*f,A=g*Math.pow(k,-.55)*(1+1.5*Math.exp(-(((q-2300)/900)**2)))*(q>3400?Math.exp(-(q-3400)/900):1),w=2*Math.PI*q/sr,h=k*k*.7+f;for(let i=0;i<n;i++)a[i]+=A*Math.sin(w*i+h)}for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]*.32)});
  B.alarm=synth(22050,1.2,(a,n,sr)=>{let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=(t%.6<.3?980:760)/sr;a[i]=(ph%1<.5?1:-1)*.5+Math.sin(ph*6.283)*.5}});
  B.doorW=synth(22050,.9,(a,n,sr)=>{const b=new BP(520,16,sr),l=new LP(900,sr);for(let i=0;i<n;i++){const t=i/sr;if(i%32===0)b.set(430+170*Math.sin(t*5.5)+60*Math.sin(t*17),16);const cr=(Math.sin(t*2*Math.PI*(38+18*t))>.72?1:0);a[i]=b.p(nz()*cr)*2.2*Math.sin(Math.min(1,t/.85)*Math.PI)+l.p(nz())*Math.exp(-t*60)*2}});
  B.doorShut=synth(22050,.6,(a,n,sr)=>{const l=new LP(240,sr),b=new BP(1700,5,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=l.p(nz())*Math.exp(-t*18)*5+Math.sin(2*Math.PI*74*t)*Math.exp(-t*20)+b.p(nz())*Math.exp(-Math.abs(t-.05)*70)*1.2}});
  B.bolt2=synth(22050,.5,(a,n,sr)=>{const b=new BP(2100,7,sr),c=new BP(900,9,sr);for(let i=0;i<n;i++){const t=i/sr;for(const o of[0,.17,.30])if(t>o){const e=Math.exp(-(t-o)*70);a[i]+=b.p(nz())*e*2+c.p(nz())*e}}});
  B.eat=synth(22050,.6,(a,n,sr)=>{const b=new BP(1500,2,sr);for(let i=0;i<n;i++){const t=i/sr;const k=Math.exp(-((t%.2))*22);a[i]=b.p(nz())*k*(Math.random()<.4?1.6:.4)}});
  B.gulp=synth(22050,1.2,(a,n,sr)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr,u=t%.4;p+=(170+240*u/.4)/sr;a[i]=Math.sin(p*6.283)*Math.exp(-Math.abs(u-.12)*26)+nz()*.05*Math.exp(-u*14)}});
  B.breath=synth(22050,2.6,(a,n,sr)=>{const b=new BP(900,1.1,sr);for(let i=0;i<n;i++){const t=i/sr,u=t%1.3/1.3;if(i%64===0)b.set(u<.45?1300:760,1.1);a[i]=b.p(nz())*Math.pow(Math.sin(Math.PI*(u<.45?u/.45:(u-.45)/.55)),2)*(u<.45?.6:1)}});
  B.mCalm=synth(16000,9.6,(a,n,sr)=>{const ch=[[50,57,62,66],[47,54,62,66],[43,50,59,62],[45,52,61,64]],hz=m=>440*Math.pow(2,(m-69)/12);for(let i=0;i<n;i++){const t=i/sr;let v=0;for(let c=0;c<4;c++){let d=t-c*2.4;if(c===3&&d<-3)d+=9.6;if(d<0&&t<1.2&&c===3)d+=9.6;if(d<0||d>3.6)continue;const e=Math.min(1,d/.7)*Math.min(1,(3.6-d)/1.2);ch[c].forEach((m,k)=>{v+=Math.sin(2*Math.PI*hz(m)*t+k)*e*.18+(d>k*.6?Math.sin(2*Math.PI*hz(m+12)*t)*Math.exp(-(d-k*.6)*2.2)*.16:0)})}a[i]=v}});
  B.beep=synth(22050,.16,(a,n,sr)=>{for(let i=0;i<n;i++){const t=i/sr;a[i]=Math.sin(2*Math.PI*(t<.07?880:1320)*t)*Math.min(1,(n-i)/600)}});B.radio=synth(22050,.9,(a,n,sr)=>{const b=new BP(1600,1.5,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=b.p(nz())*(.5+.5*Math.sign(Math.sin(t*40+Math.sin(t*9)*4)))+(t<.08||t>.82?Math.sin(2*Math.PI*1200*t)*.4:0)}});
  B.pick=click(1500,.2,34);B.med=synth(22050,.7,(a,n,sr)=>{const b=new BP(3000,1,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=b.p(nz())*(.5+.5*Math.sin(t*26))*Math.exp(-t*2)}});B.metalDoor=synth(22050,1.6,(a,n,sr)=>{const l=new LP(500,sr),b=new BP(340,14,sr);for(let i=0;i<n;i++){const t=i/sr;b.set(300+90*Math.sin(t*7),14);a[i]=l.p(nz())*.7*Math.exp(-t*1.5)+b.p(nz()*(Math.sin(t*90)>.3?1:0))*3*Math.exp(-t*1.2)+(t>1.3?l.p(nz())*3*Math.exp(-(t-1.3)*18):0)}});
  B.heart=synth(22050,.9,(a,n,sr)=>{for(let i=0;i<n;i++){const t=i/sr;for(const o of[0,.24])if(t>o)a[i]+=Math.sin(2*Math.PI*(52-14*(t-o))*(t-o))*Math.exp(-(t-o)*16)}});
  // --- musiqi: üç eyni uzunluqlu qat (100 BPM, 4 takt) ---
  const SR=16000,D=9.6,bt=.6,hz=m=>440*Math.pow(2,(m-69)/12);
  B.mPad=synth(SR,D,(a,n,sr)=>{const ch=[[38,45,50,53],[38,44,50,56],[36,43,51,55],[37,44,49,52]];const l=new LP(620,sr);for(let i=0;i<n;i++){const t=i/sr;let v=0;for(let c=0;c<4;c++){let d=t-c*2.4;if(d<-.6)d+=D;if(d>2.4+.6&&c===3)d-=D;const e=clamp((d+.6)/1.2)*clamp((3.0-d)/1.2);if(e<=0)continue;for(const m of ch[c]){const f=hz(m);v+=e*(((t*f)%1)-((t*f*1.006)%1)+.4*Math.sin(6.283*f*2*t+Math.sin(t*4)))}}a[i]=l.p(v)}});
  B.mPulse=synth(SR,D,(a,n,sr)=>{const sq=[38,38,38,41,38,38,37,38,38,38,43,38,36,36,37,37],l=new LP(520,sr);for(let i=0;i<n;i++){const t=i/sr,s=Math.floor(t/(bt/2)),d=t-s*bt/2,f=hz(sq[(s>>1)%16]-(s%2?0:12));a[i]=l.p(((t*f)%1<.5?1:-1)*Math.exp(-d*9))+.05*nz()*Math.exp(-d*60)*(s%2)}});
  B.mDrum=synth(SR,D,(a,n,sr)=>{const K=[1,0,0,1,0,0,1,0,1,0,0,1,0,1,1,1],l=new LP(1400,sr);const st=[50,51,50,53,50,51,56,55];for(let i=0;i<n;i++){const t=i/sr,s=Math.floor(t/(bt/2)),d=t-s*bt/2;let v=0;if(K[s%16])v+=Math.sin(2*Math.PI*(46*d+22*(1-Math.exp(-d*30))/3))*Math.exp(-d*9)*1.6;if(s%4===2)v+=l.p(nz())*Math.exp(-d*14)*1.1;v+=nz()*Math.exp(-d*70)*.12;const f=hz(st[(Math.floor(t/bt))%8]+12);v+=(((t*f)%1)-.5)*.32*Math.exp(-(t%(bt/2))*7)*(.6+.4*Math.sin(t*50));a[i]=Math.tanh(v)}});
  const loop=(b,dst,g,rate=1)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;if(b.lp){s.loopStart=b.lp[0];s.loopEnd=b.lp[1]}s.playbackRate.value=rate;const q=c.createGain();q.gain.value=g;s.connect(q).connect(dst);s.start();return q.gain};
  AU.loop=loop;AU.L={calm:loop(B.mCalm,AU.music,0),breath:loop(B.breath,AU.sfx,0),rain:loop(B.rain,AU.amb,.0),rainIn:loop(B.rainIn,AU.amb,.0),pad:loop(B.mPad,AU.music,.0),pulse:loop(B.mPulse,AU.music,0),drum:loop(B.mDrum,AU.music,0),fire:loop(B.fire,AU.amb,0),heart:loop(B.heart,AU.sfx,0)};
}
function setVol(){if(!AU.ctx)return;AU.master.gain.value=AU.vol;AU.vox.gain.value=AU.vol*(SET.vx??1)*1.7;AU.music.gain.value=AU.mus*.55}
const _ls={t:0};
// danışıq zamanı qalan bütün səslər geri çəkilir, sonra yumşaq qayıdır
function duck(on,k=.1){if(!AU.bed)return;const g=AU.bed.gain,t=AU.ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(on?k:1,t,on?.05:.35)}
function sound(name,pos,g=1,o={}){const c=AU.ctx;if(!c||c.state!=='running'||AU.n>34&&!o.vo)return null;let b=AU.b[name];if(Array.isArray(b))b=pick(b);if(!b)return null;let d=0;if(pos){d=pos.distanceTo(cam.position);if(d>(o.max||70))return null}
  const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=(o.rate||1)*rnd(.95,1.05);const q=c.createGain();q.gain.value=g*(b.sn||1);s.connect(q);let out=q;
  if(pos){const p=c.createPanner();p.panningModel=Q.hrtf?'HRTF':'equalpower';p.distanceModel='inverse';p.refDistance=o.ref||3.5;p.rolloffFactor=o.vo?.35:1.1;if(p.positionX){p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z}else p.setPosition(pos.x,pos.y,pos.z);q.connect(p);out=p}
  out.connect(o.to||(o.vo?AU.vc:AU.sfx));if(o.rev!==0&&!o.vo)out.connect(AU.wet);AU.n++;s.onended=()=>{AU.n--;out.disconnect();q.disconnect()};s.loop=!!o.loop;if(o.loop&&b.lp){s.loopStart=b.lp[0];s.loopEnd=b.lp[1]}s.start(0,o.at||0);return{s,q,p:out}}
// oyunçu yıxılanda kömək çağırışı (hazır səs yazısı; fayl yoxdursa, sintez olunmuş qışqırıq)
function loadHelp(){const e=$('d-help');if(!e)return;const b=dbuf('help').buffer;AU.ctx.decodeAudioData(b).then(x=>{AU.b.help=x}).catch(()=>{})}
// zombi səsləri: istifadəçinin göndərdiyi yazılar sintez olunmuş səsləri əvəz edir
function loadZs(){const e=$('d-zs');if(!e)return;const d=JSON.parse(e.textContent),N={};e.remove();for(const k in d){const n=k.replace(/\d+$/,'');AU.ctx.decodeAudioData(b64buf(d[k])).then(x=>{(N[n]??=[]).push(x);AU.b[n]=N[n]}).catch(()=>{})}}
// real CC0 yazıları (assets/snd): ad_1, ad_2… variantlarından hər dəfə biri təsadüfi səslənir; təkrarlananlar .1 s-dən fırlanır
const SNLEN={rain:14,rainIn:14,heli:3,boss:57.6},SNG={rifle:1.9,pistol:1.9,smg:1.5,shotgun:2.1,sniper:1.7,gren:2.6};
function loadSn(){const e=$('d-sn');if(!e)return;const d=JSON.parse(e.textContent),N={};e.remove();for(const k in d){const n=k.replace(/_\d+$/,'');/* uzun fon səsləri zəif telefonda 22 kHz açılır: yarı yaddaş */(WEAK&&SNLEN[n]>10?new(window.OfflineAudioContext||webkitOfflineAudioContext)(1,1,22050):AU.ctx).decodeAudioData(b64buf(d[k])).then(x=>{if(SNLEN[n]){x.lp=[.1,.1+SNLEN[n]];AU.b[n]=x;if(n!=='heli'){const o=AU.L[n],g=AU.loop(x,n==='boss'?AU.music:AU.amb,0);AU.L[n]=g;if(o)o.setTargetAtTime(0,AU.ctx.currentTime,.4)}}else{x.sn=SNG[n];(N[n]??=[]).push(x);AU.b[n]=N[n]}}).catch(()=>{})}}
let helpS=null;
function callHelp(){helpOff();const h=sound('help',null,1.1,{rate:1,vo:1});if(!h){sound('hurt',null,.9);return}helpS=h;duck(1,.2);h.s.playbackRate.value=1;h.s.addEventListener('ended',()=>{if(helpS===h){helpS=null;duck(0)}})}
function helpOff(){if(!helpS)return;const h=helpS,t=AU.ctx.currentTime;helpS=null;duck(0);h.q.gain.setTargetAtTime(0,t,.08);try{h.s.stop(t+.5)}catch(e){}}
const _f=new THREE.Vector3(),_u=new THREE.Vector3();
// təcili yardım maşınının sireni: xəritənin hər yerində çox zəif, maşına yaxınlaşdıqca orta səviyyəyə qədər güclənir
const SIR={n:null,g:0,z:null,up:0};
function updSiren(){const c=AU.ctx;if(!c||c.state!=='running'||!AMB.list.length||!AU.b.sirA)return;let N=SIR.n;
  if(!N){const s=c.createBufferSource();s.buffer=AU.b.sirA[0];s.loop=true;s.loopStart=.1;s.loopEnd=7.8;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1800;const q=c.createGain();q.gain.value=0;const p=c.createStereoPanner?c.createStereoPanner():c.createGain();s.connect(f).connect(q).connect(p).connect(AU.sfx);s.start();N=SIR.n={f,q,p}}
  const o=cam.position;let a=null,d=1e9;for(const k of AMB.list){const l=Math.hypot(k.x-o.x,k.z-o.z,o.y-1.6);if(l<d){d=l;a=k}}
  const k=clamp(1-d/75),n=k*k,T=c.currentTime,on=G.mode==='play'||G.mode==='cine'||G.mode==='pause';SIR.d=d;
  // başlanğıc sığınacaqda siren yoxdur; oradan (və binadan) küçəyə çıxanda bir neçə saniyə aydın eşidilir, sonra məsafəyə görə yerinə oturur
  const z=G.zone||null;if(z!==SIR.z){if(!z&&(SIR.z==='safe'||SIR.z==='tower'))SIR.up=G.time;SIR.z=z}
  const up=SIR.up?clamp(1-(G.time-SIR.up-6)/8)*(G.time>=SIR.up?1:0):0;
  SIR.g=on&&z!=='safe'?(.10+.32*n+.16*up*(1-n))*(G.indoor?.6:1):0;
  N.q.gain.setTargetAtTime(SIR.g,T,.5);N.f.frequency.setTargetAtTime((2400+6000*Math.max(n,up*.5))*(G.indoor?.7:1),T,.5);if(N.p.pan){const r=((a.x-o.x)*Math.cos(cam.rotation.y)-(a.z-o.z)*Math.sin(cam.rotation.y))/Math.max(d,1);N.p.pan.setTargetAtTime(clamp(r,-1,1)*.6*clamp(d/6),T,.12)}}
function listener(){const c=AU.ctx;if(!c)return;const l=c.listener;cam.getWorldDirection(_f);_u.set(0,1,0).applyQuaternion(cam.quaternion);const p=cam.position;if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=_f.x;l.forwardY.value=_f.y;l.forwardZ.value=_f.z;l.upX.value=_u.x;l.upY.value=_u.y;l.upZ.value=_u.z}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(_f.x,_f.y,_f.z,_u.x,_u.y,_u.z)}}
