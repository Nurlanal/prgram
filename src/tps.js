// =====================================================================
//  3-CÜ ŞƏXS KAMERASI və maşında oturanlar
//  Oyun məntiqi (atəş, əşya, səs) göz nöqtəsindən işləyir; kamera yalnız kadrın sonunda arxaya çəkilir
// =====================================================================
const TP={on:false,tight:false,d:2.6,o:V3(),t:0},tpA=V3(),tpB=V3(),tpC=V3(),tpR=V3();
const tpWant=()=>!!SET.cam3&&G.mode==='play'&&!P.drv&&!P.sit&&!(SH.act&&SH.act.k!=='pick'&&SH.act.k!=='door')&&!(WP[P.w].zoom&&P.aim);
function tpStop(){if(!TP.on)return;TP.on=TP.tight=false;for(const m of M)layTo(m,0);HERO.r.mesh.material.envMapIntensity=.7;if(P.drv)return;flash.position.set(.16,-.12,-.05);flash.target.position.set(0,-.02,-10);VM.root.visible=G.mode==='play'&&!VM.zm}
function layTo(m,n){if((m.lay||0)===n)return;m.lay=n;m.r.root.traverse(o=>o.layers.set(n))}
function tpCam(dt){if(!tpWant())return tpStop();const a=VM.ads,f=P.p.y;if(!TP.on){TP.on=true;TP.d=1}
  cam.getWorldDirection(tpA);tpR.set(Math.cos(P.yaw),0,-Math.sin(P.yaw));tpC.copy(cam.position);
  let S=lerp(.40,.46,a),H=P.down?.9:P.prn?lerp(.42,.30,a):P.sld>0?.2:lerp(-.24,.10,a),D=P.down?3:lerp(2.5,1.35,a);const w=raycast(tpC,tpR,S+.25,false);if(w)S=Math.max(0,w.t-.25);
  tpB.copy(tpC).addScaledVector(tpR,S);tpB.y+=H;if(G.indoor)tpB.y=Math.min(tpB.y,Math.max(tpC.y,f+2.3));tpA.negate();
  if(tpA.y<-.01)D=Math.min(D,Math.max(.3,(tpB.y-f-.3)/-tpA.y));else if(G.indoor&&tpA.y>.01)D=Math.min(D,Math.max(.3,(f+2.5-tpB.y)/tpA.y));
  const h=raycast(tpB,tpA,D+.25,false);if(h)D=Math.max(.15,h.t-.25);TP.d=D<TP.d?D:TP.d+(D-TP.d)*Math.min(1,dt*6);TP.tight=TP.d<(TP.tight?.85:.7);
  cam.position.copy(tpB).addScaledVector(tpA,TP.d);TP.o.copy(cam.position).sub(tpC);cam.updateMatrixWorld();
  // fənər xarakterin çiynində qalır
  tpA.negate();flash.position.copy(cam.worldToLocal(tpB.copy(tpC).addScaledVector(tpA,.42).addScaledVector(tpR,.22)));flash.target.position.copy(cam.worldToLocal(tpB.copy(tpC).addScaledVector(tpA,10)));
  VM.root.visible=false;if(SH.act&&SH.act.m)SH.act.m.visible=false;
  // kamera ilə xarakter arasına girən yoldaş görüntünü bağlamasın
  for(const m of M){const x=m.p.x-cam.position.x,z=m.p.z-cam.position.z,X=P.p.x-cam.position.x,Z_=P.p.z-cam.position.z,L=Math.hypot(X,Z_)||1,l=(x*X+z*Z_)/L,s=Math.abs(x*Z_-z*X)/L;layTo(m,!m.ride&&l>-.5&&l<L-.35&&s<(m.lay?.65:.5)&&Math.abs(m.p.y-f)<1.5?2:0)}}
// nişan: ekranın mərkəzindəki nöqtə → gözdən ora istiqamət
function aimDir(o){cam.getWorldDirection(o);if(!TP.on)return o;const s=Math.max(0,-TP.o.dot(o));tpB.copy(cam.position).add(TP.o).addScaledVector(o,s);const w=raycast(tpB,o,60);let t=w?w.t:60;const z=hitZ(tpB,o,t);if(z)t=z.t+.12;if(o.y<-.01)t=Math.min(t,(tpB.y-P.p.y)/-o.y);return o.multiplyScalar(Math.max(t,1.5)).add(tpB).sub(cam.position).normalize()}
// ana xarakterin əlindəki silah oyunçunun seçdiyi silahdır
function heroGun(k){const h=HERO;if((h.gk||'rifle')===k)return;h.gs??={rifle:h.g};h.g.group.visible=false;const n=!h.gs[k],g=h.gs[k]??=worldGun(k);if(n){g.fore??=g.grip.clone().add(V3(0,.02,-.05));g.mag??=g.fore;h.r.root.add(g.group);g.group.traverse(o=>o.layers.set(h.lay??2))}h.g=g;h.gk=k;g.group.visible=true;if(h.fl){g.group.add(h.fl);h.fl.position.copy(g.muzzle||g.fore)}}
function heroTP(h,dt){const W=WP[P.w];h.down=P.down;heroGun(P.w);h.r.mesh.material.envMapIntensity=1.5;if(!h.fl){h.fl=new THREE.Sprite(FX.flashMat);h.fl.scale.setScalar(.55);h.g.group.add(h.fl);h.fl.position.copy(h.g.muzzle||h.g.fore)}h.fl.layers.set(h.lay);h.fl.visible=P.flT>0;
  // sakit gəzişdə silah aşağıda, döyüşdə yuxarıda
  if(P.aim||I.fire||P.rl>=0||P.thr>=0||W.melee&&P.cyc<1||G.nearZ&&G.nearZ>0)TP.t=2.2;else TP.t-=dt;h.tz=TP.t>0?P:null;h.rl=P.rl>=0?W.shell?1:2*(1-P.rl):0;h.cr+=((P.crouch&&!P.prn?1:0)-h.cr)*Math.min(1,dt*9);
  if(P.flT>.03)h.rec=1;h.rec*=Math.exp(-dt*12);if(W.melee&&P.cyc<1)h.aimP=K(P.cyc,[[0,0],[.25,1.1],[.45,-1],[.7,-.7],[1,0]]);h.g.group.visible=(P.low||0)<.5}
const heroPt=(p,o)=>{HERO.g.group.updateWorldMatrix(true,false);return o.copy(p||HERO.g.fore).applyMatrix4(HERO.g.group.matrixWorld)};

// ---------- maşında oturma: [x (ön −), y, z (sol +)] maşının öz məkanında ----------
const SEATS=[[-.20,.60,.38],[-.20,.60,-.38],[.74,.64,.37],[.74,.64,-.37]],stQ=new THREE.Quaternion().setFromAxisAngle(Y1,-Math.PI/2);
function seatPose(m,i,c,t){bagHide(m,1);const r=m.r,B=r.B,R=r.root,s=SEATS[i],dr=i===0;layTo(m,0);R.visible=true;m.g.group.visible=false;R.position.set(s[0],0,s[2]);c.g.localToWorld(R.position);R.quaternion.copy(c.g.quaternion).multiply(stQ);r.setLod(0);
  const w=Math.sin(t*1.3+i*2),b=clamp(c.v*.004,-.05,.06);B.root.position.set(r.r0.x,s[1],r.r0.z);r.torso(-.20+b,0,0,.10+w*.008,-c.st*.06,c.st*.05,.06,dr?c.st*.7:Math.sin(t*.37+i*1.9)*.45,0);const h=i<2?1.50:1.56,k=i<2?1.15:1.5;r.legs(h,k,h-.05,k-.05,.10,.35,.35);shPos(r);
  const a=dr?c.st*1.8:0;for(const q of['L','R']){const e=q==='L'?1:-1;if(dr)gp.set(e*Math.cos(a)*.17,s[1]+.36+e*Math.sin(a)*.15,.46);else gp.set(e*.13,s[1]+.10,.33);ik(r,q,gp,gt.set(e*.7,-.7,-.15));r.armDir(q,ua,fa,0,dr?-.25:.2)}}
function seatOff(m){bagHide(m,0);m.r.root.rotation.set(0,m.yaw||0,0);m.g.group.visible=true}
function carSeats(c){seatPose(HERO,0,c,P.t);M.forEach((m,i)=>{if(m.ride)seatPose(m,i+1,c,P.t)});if(c.lamp)c.lamp.p.set(0,1.33,0),c.g.localToWorld(c.lamp.p)}
