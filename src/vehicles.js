// =====================================================================
//  NƏQLİYYAT: sürülən minivan (Opel Zafira), qülləli zirehli maşın (yoldaş atəş açır), helikopter modeli
// =====================================================================
const VEH={c:null,on:false,av:[]},CAR_AT=[36.5,-148.2,HPI];
const vPart=(id,k,m,par,x=0,y=0,z=0)=>{let g=pkGeo(id,k);if(!g)return null;if(id==='amv')g=THREE.toCreasedNormals(g,.7);const e=new THREE.Mesh(g,m);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;par.add(e);return e};
function buildVehicles(){const zf=pkHas('zaf'),g=new THREE.Group(),c=VEH.c={g,zf,p:V3(),yaw:0,v:0,st:0,wh:[],front:[],hp:100,yr:0,col:[],spin:0,cy:0,cp:0,look:9,L:zf?2.15:2.1,W:.9};
  if(zf){const pa=new THREE.MeshStandardMaterial({color:0xe6e8e9,roughness:.3,envMapIntensity:1.1}),tr=cMat('zaf-t',{t:'zaf-p',nf:1,r:.7,ds:1}),gl=new THREE.MeshStandardMaterial({color:0x0b1214,roughness:.06,transparent:true,opacity:.30,envMapIntensity:2,depthWrite:false}),rd=c.rd=new THREE.MeshStandardMaterial({color:0x5a0806,emissive:0xff1408,emissiveIntensity:.25,roughness:.3});
    vPart('zaf','paint',pa,g);vPart('zaf','trim',tr,g);const w=vPart('zaf','glass',gl,g);w.castShadow=false;w.renderOrder=3;{// modeldə ön fara şüşələri də stop işığının materialındadır: ön tərəf (x<0) ayrıca, işıqlı fara olur
      const q=vPart('zaf','red',rd,g),G=q.geometry,I=G.index.array,X=G.attributes.position,F=[],B=[];for(let i=0;i<I.length;i+=3)(X.getX(I[i])<0?F:B).push(I[i],I[i+1],I[i+2]);const f=G.clone();f.setIndex(F);G.setIndex(B);
      const hl=c.hl=new THREE.MeshStandardMaterial({color:0xcfd8dc,emissive:0xfff0cf,emissiveIntensity:.35,roughness:.12,envMapIntensity:1.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});rd.polygonOffset=true;rd.polygonOffsetFactor=rd.polygonOffsetUnits=-2;const e=new THREE.Mesh(f,hl);e.receiveShadow=true;g.add(e)}
    for(const[x,y,z]of[[-1.357,.305,.677],[1.355,.305,.677],[-1.357,.305,-.677],[1.355,.305,-.677]]){const s=new THREE.Group(),r=new THREE.Group();s.position.set(x,y,z);if(z<0)s.scale.z=-1;s.add(r);vPart('zaf','wheel',tr,r);g.add(s);c.wh.push(r);if(x<0)c.front.push(s)}}
  else{const m=mdlMat('cor',0xe6e8e9,false),q=new THREE.Group();q.rotation.y=Math.PI;g.add(q);for(const k of['body','glass']){const e=new THREE.Mesh(uazGeo('cor:'+k+'0'),k==='glass'?MAT.carG:m);e.castShadow=k==='body';if(k==='glass')e.renderOrder=3;q.add(e)}}
  scene.add(g);
  // zirehli maşın (yalnız şəxsi tərtibdə)
  if(pkHas('amv')){const m=cMat('amv-c',{nf:1,r:.72}),ty=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.95});for(const[x,z,ry]of[[78.6,-138.4,Math.PI-.38],[1.6,-145.3,HPI]]){const a={g:new THREE.Group(),t:new THREE.Group(),u:new THREE.Group(),p:V3(x,0,z),ry,ty:0,tp:0,ft:0,b:0,m:null,cd:0,rec:0};a.g.position.copy(a.p);a.g.rotation.y=ry;vPart('amv','body',m,a.g);a.t.position.set(0,0,-.75);vPart('amv','tur',m,a.t);a.u.position.set(0,2.55,1);a.gm=vPart('amv','gun',m,a.u);a.t.add(a.u);a.g.add(a.t);for(const wz of[2.347,.92,-1.145,-2.607])for(const s of[1,-1]){const w=vPart('amv','wheel',m,a.g,s*1.21,.59,wz);if(s<0)w.scale.x=-1}
      a.f=new THREE.Sprite(FX.flashMat);a.f.scale.setScalar(1.5);a.f.visible=false;a.f.position.set(0,0,2.7);a.u.add(a.f);scene.add(a.g);a.g.updateMatrixWorld(true);collide(x,z,2.9,8.2,0,2.5,ry);STAT.tris+=22000;VEH.av.push(a)}}
  carPark(...CAR_AT)}
const carDir=(c,o)=>o.set(-Math.sin(c.yaw),0,-Math.cos(c.yaw));
function carPose(c){c.g.position.copy(c.p);c.g.rotation.set(0,c.yaw-HPI,0)}
function carPark(x,z,yaw){const c=VEH.c;for(const k of c.col)uncollide(k);c.p.set(x,groundY(x,z),z);c.yaw=yaw;c.v=c.st=0;carPose(c);const y=c.p.y,r=yaw-HPI;c.col=[collide(x,z,c.L*2,1.72,y,y+.95,r),collide(x+Math.sin(yaw)*.3,z+Math.cos(yaw)*.3,2.9,1.5,y,y+1.55,r)];for(const w of c.front)w.rotation.y=0;if(c.rd)c.rd.emissiveIntensity=.25}
// yalnız açıq səth: bina içi, dayanacaq və metro enişi maşın üçün bağlıdır
const carOk=(x,z)=>inBounds(x,z)&&Math.abs(groundY(x,z))<.05&&!(x<60&&z>-141.8&&!inPlaza(x,z))&&!(z>-133&&x>60);
function carEnter(){const c=VEH.c;if(P.down||P.rl>=0&&0)return;VEH.on=true;P.drv=c;for(const k of c.col)uncollide(k);c.v=0;c.cy=c.yaw;c.cp=-.13;c.look=9;P.aim=P.sprint=false;P.crouch=I.crouch=false;P.rl=-1;P.v.set(0,0,0);I.fire=I.fireP=I.aim=I.jump=false;VM.root.visible=false;$('touch').classList.add('drv');$('drv').hidden=false;clsBody('drv',true);
  let n=0;for(const m of M)if(!m.down&&!m.av&&!m.rest&&m.p.distanceTo(c.p)<26){m.ride=1;m.act=null;m.tz=null;n++}c.lamp={p:V3(),col:new THREE.Color(0xffe2b8),i:5,d:2.8,k:1,pr:9};LIGHTS.push(c.lamp);P.p.copy(c.p);carSeats(c);
  sound('metalDoor',c.p,.5);c.ig=sound('ignS',null,.75,{rev:0});c.it=c.ig?0:9;c.snd=sound('gen',null,c.ig?0:.32,{loop:true,rate:.8,rev:0});carDash(c,0);HUD.note(TOUCH?'Sükan — sol və sağ oxlar, qaz və əyləc — pedallar':'W/S — qaz və geri, A/D — sükan, Boşluq — əl əyləci, E — düş');if(n)mateSay(M.find(m=>m.ride),n>2?'Hamı içəridədir, sür!':'Mindik, sür!');HUD.dirty=1}
function carExit(force){const c=VEH.c;if(!VEH.on||!force&&Math.abs(c.v)>2.5)return;VEH.on=false;P.drv=null;$('touch').classList.remove('drv');$('drv').hidden=true;clsBody('drv',false);{const i=LIGHTS.indexOf(c.lamp);if(i>=0)LIGHTS.splice(i,1);c.lamp=null}seatOff(HERO);carHush(c);if(c.snd){try{c.snd.s.stop()}catch(e){}c.snd=null}carPark(c.p.x,c.p.z,c.yaw);
  const L=[[-1.5,.3],[1.5,.3],[-1.5,1.5],[1.5,1.5],[0,3],[0,-3]],put=(p,s)=>{for(let i=0;i<L.length;i++){const[a,b]=L[(i+s)%L.length],x=c.p.x+Math.cos(c.yaw)*a+Math.sin(c.yaw)*b,z=c.p.z-Math.sin(c.yaw)*a+Math.cos(c.yaw)*b,q={x,z};if(!carOk(x,z))continue;resolve(q,.35,c.p.y,1.7);if(Math.hypot(q.x-x,q.z-z)<.5&&inBounds(q.x,q.z)){p.set(q.x,groundY(q.x,q.z),q.z);return}}p.set(c.p.x-Math.cos(c.yaw)*1.5,c.p.y,c.p.z+Math.sin(c.yaw)*1.5);resolve(p,.35,p.y,1.7)};
  put(P.p,0);P.v.set(0,0,0);P.yaw=c.yaw;P.pit=0;P.ground=true;P.eye=1.5;M.forEach((m,i)=>{if(!m.ride)return;m.ride=0;seatOff(m);put(m.p,i+1);m.r.root.visible=true;m.v.set(0,0,0);m.stk=0});VM.root.visible=G.mode==='play';flash.position.set(.16,-.12,-.05);flash.target.position.set(0,-.02,-10);I.fire=I.fireP=I.jump=false;if(!force)sound('metalDoor',c.p,.45);HUD.dirty=1}
function carReset(){if(!VEH.c)return;if(VEH.on)carExit(true);carPark(...CAR_AT);for(const m of M)m.ride=0;for(const a of VEH.av){if(a.m){a.m.av=null;a.m=null}a.cd=0;a.b=0;a.f.visible=false}}
const cq=V3(),cd_=V3(),cc_=V3();
// sürüş paneli: sürət, ötürücü, mühərrik dövrləri və gedilən yol
function carDash(c,thr){const s=Math.abs(c.v),g=c.v<-.4?-1:s<.4?0:Math.min(5,1+(s/3.9|0)),r=g>0?clamp(.25+(s-(g-1)*3.9)/3.9*.7):g<0?clamp(.25+s/6.5*.6):.12+Math.abs(thr)*.3,t=(i,v)=>{const e=$(i);if(e._t!==v)e.textContent=e._t=v};c.rp=(c.rp||0)+(r-(c.rp||0))*.35;t('spd',''+Math.round(s*3.6));t('gear',g<0?'R':g?''+g:'N');t('odo',((c.odo||0)/1000).toFixed(2).replace('.',',')+' KM');$('rpm').style.transform='scaleX('+c.rp.toFixed(3)+')';$('bDl').classList.toggle('act',!!P.flash);$('bDs').classList.toggle('act',c.esp!==false)}
function carEsp(){const c=VEH.c;c.esp=c.esp===false;HUD.note(c.esp?'Sürüşmə nəzarəti açıqdır':'Sürüşmə nəzarəti bağlıdır: döngədə maşın sürüşür')}
const CCAM=[['Arxadan',5.6,1.75,.10],['Uzaqdan',8.2,2.1,.16],['Kapotdan',0,0,0]];
function carCam(){const c=VEH.c;c.cam=((c.cam||0)+1)%3;c.cd=undefined;c.look=9;c.cy=c.yaw;HUD.note('Maşın kamerası: '+CCAM[c.cam][0])}
// qaz pedalı: basanda dövrlər artır və sabit qalır, buraxanda sönür (yazı yalnız tam versiyadadır)
function carThr(c,on,dt){const X=AU.ctx,T=X&&X.currentTime,s=Math.abs(c.v),kill=(q,t)=>{try{q.q.gain.cancelScheduledValues(T);q.q.gain.setTargetAtTime(0,T,t);q.s.stop(T+t*6)}catch(e){}};if(!X)return;
  if(on){c.to=0;if(!c.tu&&AU.b.thrU){const at=s>10?1.5:s>5?.8:0,u=sound('thrU',null,0,{loop:true,rev:0,at});if(u){if(c.td)kill(c.td,.06);c.td=null;u.s.loopStart=2.8;u.s.loopEnd=8.4;c.tu=u;c.th=at}}if(c.tu){c.th+=dt;c.tu.s.playbackRate.setTargetAtTime(.86+clamp(s/19)*.34,T,.15);c.tu.q.gain.setTargetAtTime((c.v<-.3?.32:.5)*(c.dk>G.time?.35:1),T,.05)}}
  else if(c.tu&&(c.to=(c.to||0)+dt)>.07){const k=clamp(c.th/2.3);kill(c.tu,.05);c.tu=null;c.td=sound('thrD',null,.5,{rev:0,at:(1-k)*1.3,rate:.9+clamp(s/19)*.2})}}
// əyləc və əl əyləci: yalnız sürət kifayət qədərdirsə təkərlər cırıldayır, maşın dayananda səs sönür
function carBrk(c,on,dt){const X=AU.ctx,T=X&&X.currentTime,s=Math.abs(c.v);if(!X)return;
  if(on&&(c.bu?s>1:s>4.5)&&!(c.dk>G.time)){c.bo=0;if(!c.bu&&AU.b.brkU){const u=sound('brkU',null,0,{loop:true,rev:0});if(u){u.s.loopStart=.45;u.s.loopEnd=1.96396;c.bu=u;c.bg=clamp(.3+s/19*.4,.3,.65)}}if(c.bu){c.bu.s.playbackRate.setTargetAtTime(.86+clamp(s/19)*.2,T,.1);c.bu.q.gain.setTargetAtTime(c.bg*clamp(.45+s/8,.45,1),T,.03)}}
  else if(c.bu&&(c.bo=(c.bo||0)+dt)>.05){const u=c.bu;c.bu=null;u.q.gain.cancelScheduledValues(T);u.q.gain.setTargetAtTime(0,T,.04);u.s.stop(T+.3);if(!(c.dk>G.time))sound('brkD',null,c.bg*.6,{rev:0,rate:.88})}}
// siqnal düymə basılı qaldıqca səslənir; qısa toxunuş qısa siqnal verir
function carHorn(c,dt){if(I.hornP){I.hornP=0;c.hm=.22}c.hm=(c.hm||0)-dt;const on=I.horn||c.hm>0,X=AU.ctx;if(on)G.noise=40;if(!X)return;
  if(on&&!c.hn){c.hn=sound('horn',null,0,{loop:true,rev:0});if(c.hn){c.hn.s.playbackRate.value=1;c.hn.q.gain.setTargetAtTime(.42,X.currentTime,.012)}}else if(!on&&c.hn){c.hn.q.gain.setTargetAtTime(0,X.currentTime,.025);c.hn.s.stop(X.currentTime+.25);c.hn=null}}
function carHush(c){for(const k of['tu','td','bu','ig','hn'])if(c[k]){try{c[k].q.gain.setTargetAtTime(0,AU.ctx.currentTime,.06);c[k].s.stop(AU.ctx.currentTime+.4)}catch(e){}c[k]=null}}
function carOut(){const c=VEH.c;if(Math.abs(c.v)<2.5)carExit();else HUD.note('Düşmək üçün əvvəl maşını dayandır')}
function carUpd(dt){const c=VEH.c;P.t+=dt;
  const thr=clamp(-I.mz+(I.gas||0)-(I.brk||0),-1,1),str=clamp(-I.mx+(I.sl||0)-(I.sr||0),-1,1),hb=I.keys.Space||I.hb;I.jump=false;I.fire=I.fireP=false;
  // mühərrik, əyləc, sürtünmə
  const f=c.v,mx=thr<0?-6.5:19;let a=0;if(thr>.05)a=f<-.3?16:9.5*thr*(1-f/19);else if(thr<-.05)a=f>.3?-17:-6*-thr*(1+f/6.5);else a=-Math.sign(f)*Math.min(Math.abs(f)/dt,1.6+Math.abs(f)*.12);if(hb)a=-Math.sign(f)*Math.min(Math.abs(f)/dt,15);c.v=clamp(c.v+a*dt,-6.5,19);
  c.st+=(str*lerp(.56,.16,clamp(Math.abs(c.v)/17))-c.st)*Math.min(1,dt*(str?4.5:8));const sk=hb||c.esp===false&&Math.abs(str)>.5&&Math.abs(c.v)>7;c.yaw+=c.v/2.7*Math.tan(c.st)*(sk&&Math.abs(c.v)>4?hb?1.35:1.5:1)*dt;c.odo=(c.odo||0)+Math.abs(c.v)*dt;
  const n=Math.max(1,Math.ceil(Math.abs(c.v)*dt/.22));for(let i=0;i<n;i++){carDir(c,cd_);const ox=c.p.x,oz=c.p.z;c.p.x+=cd_.x*c.v*dt/n;c.p.z+=cd_.z*c.v*dt/n;let px=0,pz=0,tq=0,bad=false;for(const o of[1.32,0,-1.32]){cq.set(c.p.x+cd_.x*o,0,c.p.z+cd_.z*o);const x=cq.x,z=cq.z;if(!carOk(x+Math.sign(c.v)*cd_.x*.7,z+Math.sign(c.v)*cd_.z*.7))bad=true;if(resolve(cq,.88,c.p.y,1.5)){const ex=cq.x-x,ez=cq.z-z;px+=ex;pz+=ez;tq+=(cd_.z*ex-cd_.x*ez)*o}}
    if(bad){c.p.x=ox;c.p.z=oz;carHit(c,Math.abs(c.v));c.v*=-.18;break}
    if(px||pz){const l=Math.hypot(px,pz),k=Math.min(1,.5/Math.max(l,1e-6));c.p.x+=px*k;c.p.z+=pz*k;c.yaw+=clamp(tq*.55,-.05,.05);const nv=(px*cd_.x+pz*cd_.z)/l*Math.sign(c.v);if(nv<-.25){carHit(c,Math.abs(c.v)*-nv);c.v*=1+nv*.95}}}
  c.p.y=groundY(c.p.x,c.p.z);carPose(c);c.spin+=c.v*dt/.305;for(const w of c.wh)w.rotation.z=w.parent.scale.z<0?c.spin:c.spin;for(const w of c.front)w.rotation.y=c.st;
  c.g.rotation.x=0;c.tl=(c.tl||0)+((-c.st*c.v*.010)-(c.tl||0))*Math.min(1,dt*6);c.g.rotateX(c.tl);if(c.rd)c.rd.emissiveIntensity=thr<-.05&&f>.3||hb?4:1.1;
  if(c.snd){const t=AU.ctx.currentTime,g=Math.abs(c.v)%6.4/6.4;c.snd.s.playbackRate.setTargetAtTime(.75+g*.7+Math.abs(thr)*.25+Math.abs(c.v)*.012,t,.08);c.it+=dt;const ik=clamp((c.it-2.1)/.8);if(c.ig&&ik<1)c.ig.q.gain.setTargetAtTime(c.tu?.3:.75,t,.2);c.snd.q.gain.setTargetAtTime((c.tu?.10:.2+.2*Math.abs(thr))*ik,t,.1)}
  carThr(c,thr>.05&&f>-.3||thr<-.05&&f<.3,dt);carBrk(c,hb||thr<-.05&&f>.3||thr>.05&&f<-.3,dt);
  G.noise=Math.max(G.noise,14);
  // yoluxmuşları vurmaq
  carDir(c,cd_);for(const q of Z){if(q.dead)continue;const dx=q.p.x-c.p.x,dz=q.p.z-c.p.z,l=dx*cd_.x+dz*cd_.z,s=dx*cd_.z-dz*cd_.x;if(Math.abs(l)>2.55||Math.abs(s)>1.2)continue;const sp=Math.abs(c.v),fr=Math.sign(l)===Math.sign(c.v);if(sp>3.2&&fr&&!(q.crt>G.time)){q.crt=G.time+.35;_a.set(cd_.x*Math.sign(c.v),.15,cd_.z*Math.sign(c.v)).normalize();const big=q.t==='bru';FX.blood(q.p.x,q.p.y+.9,q.p.z,sp>8?26:12,_a);sound('head',q.p,.9);hurtZ(q,sp*(big?16:22),_a.clone(),2,P);P.shake=Math.min(1,.25+sp*.04);c.v*=big?.35:.9}
    if(!q.dead){const k=1.2-Math.abs(s);q.p.x+=cd_.z*Math.sign(s||1)*k*Math.min(1,dt*9);q.p.z-=cd_.x*Math.sign(s||1)*k*Math.min(1,dt*9);resolve(q.p,.3,q.p.y,1.6)}}
  // oyunçu və sərnişinlər maşınla gedir
  P.p.copy(c.p);P.v.set(cd_.x*c.v,0,cd_.z*c.v);P.moving=false;P.st=100;for(const m of M)if(m.ride)m.p.copy(c.p);carSeats(c);
  // izləyən kamera
  const s=SET.sens*.0022;if(I.lx||I.ly){c.look=0;c.cy-=I.lx*s;c.cp=clamp(c.cp-I.ly*s*(SET.inv?-1:1),-.75,.25);I.lx=I.ly=0}else c.look+=dt;if(c.look>1.4&&Math.abs(c.v)>1){const t=c.v<-1.5?c.yaw+Math.PI:c.yaw;c.cy=turn(c.cy,t,dt*2.4);c.cp+=(-.13-c.cp)*Math.min(1,dt*2)}
  const cm=CCAM[c.cam||0];cc_.set(c.p.x,c.p.y+cm[2],c.p.z);const D=cm[1]+Math.abs(c.v)*.05;_a.set(Math.sin(c.cy)*Math.cos(c.cp),-Math.sin(c.cp)+cm[3],Math.cos(c.cy)*Math.cos(c.cp)).normalize();const h=raycast(cc_,_a,D+.3,true),d=h?Math.max(1.2,h.t-.3):D;c.cd=c.cd===undefined||d<c.cd?d:c.cd+(d-c.cd)*Math.min(1,dt*3);P.shake*=Math.exp(-dt*8);const j=P.shake*.03;cam.position.copy(cc_).addScaledVector(_a,c.cd);cam.position.y=Math.max(cam.position.y,c.p.y+.6);if(c.cam===2){cam.position.set(c.p.x+cd_.x*.95,c.p.y+1.32+rnd(-j,j)*.3,c.p.z+cd_.z*.95);if(c.look>1.4)c.cy=turn(c.cy,c.yaw,dt*9)}cam.rotation.set(c.cp+rnd(-j,j),c.cy+rnd(-j,j),0,'YXZ');P.yaw=c.cy;P.pit=c.cp;P.roll=0;
  const tf=lensFov(SET.fov+Math.abs(c.v)*.45);P.fov+=(tf-P.fov)*Math.min(1,dt*5);if(Math.abs(cam.fov-P.fov)>.02){cam.fov=P.fov;cam.updateProjectionMatrix()}
  // fənər faralara keçir
  cam.updateMatrixWorld();flash.position.copy(cam.worldToLocal(_a.set(c.p.x+cd_.x*2.2,c.p.y+.72,c.p.z+cd_.z*2.2)));flash.target.position.copy(cam.worldToLocal(_a.set(c.p.x+cd_.x*14,c.p.y+.15,c.p.z+cd_.z*14)));flash.intensity+=((P.flash?120:0)-flash.intensity)*Math.min(1,dt*20);
  if(G.frame%4===0)carDash(c,thr);carHorn(c,dt);
  if(P.down)carExit(true)}
function carHit(c,s){if(s<2.5||c.ht>G.time)return;const hv=s>6;c.ht=G.time+(hv?.7:.35);
  // yüngül dəymə qısa, sürətli zərbə tam səslənir; mühərrik səsi zərbə anında geri çəkilir
  if(AU.b.crsA){sound(hv?'crsA':'crsB',null,hv?clamp(.6+(s-6)/13*.6,.6,1.2):clamp(s/6,.4,.85),{rate:hv?1.06-clamp((s-6)/13)*.12:1,rev:hv?undefined:0});c.dk=G.time+(hv?.8:.25)}else sound('clang',null,clamp(s/12,.2,1));P.shake=clamp(s/9,.2,1.3);buzz(40);_b.copy(c.p).addScaledVector(cd_,2.1*Math.sign(c.v));_b.y+=.6;FX.impact(_b,_a.set(-cd_.x,.3,-cd_.z))}

// ---------- zirehli maşın: yaxınlıqdakı yoldaş qülləyə minib yoluxmuşlara atəş açır ----------
const AV_SAY=['Zirehli maşın! Qülləyə qalxıram!','Burada ağır texnika var, atəşə mən keçirəm!'],avS=V3(),avD=V3();
const avSeat=(a,o)=>o.set(.42,1.72,-.62).applyAxisAngle(_u.set(0,1,0),a.ty).add(cc_.set(0,0,-.75)).applyAxisAngle(_u,a.ry).add(a.p);
function avOff(a){const m=a.m;if(!m)return;a.m=null;m.av=null;a.cd=G.time+9;a.f.visible=false;const s=Math.sin(a.ry),k=Math.cos(a.ry);for(const[x,z]of[[0,-5],[2.2,0],[-2.2,0],[0,5]]){const q={x:a.p.x+k*x+s*z,z:a.p.z-s*x+k*z};if(!inBounds(q.x,q.z))continue;resolve(q,.35,0,1.6);m.p.set(q.x,groundY(q.x,q.z),q.z);break}m.v.set(0,0,0);m.stk=0;m.tz=null}
function avUpd(dt){for(const a of VEH.av){const d=a.p.distanceTo(P.p),o=!shq()&&Math.abs(P.p.y)<1.5&&!VEH.on;a.fT=(a.fT||0)-dt;a.f.visible=a.fT>0;a.rec*=Math.exp(-dt*9);a.gm.position.z=-a.rec*.14;
    if(!a.m){if(o&&d<19&&a.cd<G.time&&G.cmd!=='hold'){let b=null,bd=24;for(const m of M){if(m.down||m.act||m.ride||m.av||m.rest)continue;const q=m.p.distanceTo(a.p)-(m.d.k==='elvin'?6:0);if(q<bd){bd=q;b=m}}if(b){a.m=b;b.av={a,on:false,t:0};b.say=0;mateSay(b,pick(AV_SAY),3)}}continue}
    const m=a.m,v=m.av;if(!v||m.down||d>34||!o||G.cmd==='hold'&&!v.on){avOff(a);continue}
    if(!v.on){v.t+=dt;const s=Math.sin(a.ry),k=Math.cos(a.ry),x=a.p.x-s*4.7,z=a.p.z-k*4.7;v.x=x;v.z=z;if(m.p.distanceTo(a.p)<5.2||v.t>7){v.on=true;m.v.set(0,0,0);sound('metalDoor',a.p,.6);m.yaw=m.aimY=a.ry}continue}
    // hədəf: oyunçuya ən yaxın görünən yoluxmuş
    a.th=(a.th||0)-dt;a.t.rotation.y=a.ty;a.u.rotation.x=-a.tp;a.g.updateMatrixWorld(true);a.u.localToWorld(avS.set(0,0,.1));if(a.th<=0){a.th=.25;a.z=null;let bs=1e9;for(const q of Z){if(q.dead||q.p.y>3)continue;const D=q.p.distanceTo(a.p);if(D>46||D<4.6)continue;const s=D*.5+q.p.distanceTo(P.p)-(q.alert?8:0);if(s<bs){eyeB.set(q.p.x,q.p.y+q.T.h*.6,q.p.z);_a.subVectors(eyeB,avS).normalize();eyeA.copy(avS).addScaledVector(_a,3.4);if(los(eyeA,eyeB)){bs=s;a.z=q}}}}
    const T=a.z;let ty=a.ty,tp=.02;if(T&&!T.dead){avD.set(T.p.x,T.p.y+T.T.h*.55,T.p.z).sub(avS);ty=Math.atan2(avD.x,avD.z)-a.ry;tp=Math.atan2(avD.y,Math.hypot(avD.x,avD.z))}else{ty+=Math.sin(G.time*.5)*.2*dt}
    a.ty=turn(a.ty,ty,dt*3.2);a.tp+=(clamp(tp,-.32,.6)-a.tp)*Math.min(1,dt*6);avSeat(a,m.p);m.aimY=m.yaw=a.ry+a.ty;m.aimP=a.tp;m.tz=T;m.moving=false;m.hp=Math.min(100,m.hp+dt*3);
    a.ft-=dt;const er=Math.abs(((ty-a.ty+9.42478)%6.28318+6.28318)%6.28318-3.14159);if(T&&!T.dead&&er<.05&&a.ft<=0)avFire(a,m)}}
function avFire(a,m){const y=a.ry+a.ty+rnd(-.012,.012),p=a.tp+rnd(-.008,.008);avD.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));eyeA.copy(avS).addScaledVector(avD,2.6);
  // oyunçu və yoldaşlar atəş xəttindədirsə gözləyir
  for(const s of[P,...M]){if(s===m||s.ride)continue;_a.set(s.p.x-eyeA.x,0,s.p.z-eyeA.z);const l=_a.x*Math.sin(y)+_a.z*Math.cos(y);if(l>0&&l<40&&Math.abs(_a.x*Math.cos(y)-_a.z*Math.sin(y))<1){a.ft=.25;return}}
  a.sh=(a.sh||0)+1;a.ft=.17;if(++a.b>4){a.b=0;a.ft=rnd(.9,1.5)}a.rec=1;a.fT=.06;a.f.material.rotation=rnd(6);sound('shotgun',eyeA,1.1,{rate:.62,ref:9,max:120});FX.mflash(eyeA.x,eyeA.y,eyeA.z,60);FX.gsmoke(eyeA,avD);if(P.p.distanceTo(a.p)<16)P.shake=Math.max(P.shake,.22);
  const w=raycast(eyeA,avD,60),wt=w?w.t:60,wn=w?w.n.clone():V3(0,1,0),h=hitZ(eyeA,avD,wt,null,.12),t=h?h.t:wt;FX.tracer(eyeA,avD,t);_b.copy(eyeA).addScaledVector(avD,t);const at=_b.clone();if(h||w){for(let i=0;i<3;i++)FX.impact(at,wn);FX.smoke(at.x,at.y,at.z);if(h){hurtZ(h.q,120,avD.clone(),h.part,m);FX.blood(at.x,at.y,at.z,16,avD)}for(const q of[...Z])if(!q.dead&&q!==h?.q&&q.p.distanceTo(at)<2.1){hurtZ(q,45,_a.subVectors(q.p,at).normalize().clone(),0,m)}}
  if(h&&h.q.dead&&Math.random()<.1)mateSay(m,pick(L_.kill),1.6);G.noise=Math.max(G.noise,26)}

// ---------- helikopter: "MH-6 Little Bird Low Poly" — Muhamad Mirza Arrafi, CC BY 4.0 ----------
function heliModel(g){if(!pkHas('heli'))return null;const m=cMat('heli-c',{nf:1,r:.5}),R=new THREE.Group(),T=new THREE.Group();vPart('heli','body',m,g);const q=vPart('heli','glass',MAT.glass,g);q.castShadow=false;vPart('heli','rot',m,R);T.position.set(4.842,1.946,.591);vPart('heli','tail',m,T);g.add(R,T);return{R,T}}
