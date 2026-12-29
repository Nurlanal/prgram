// =====================================================================
//  PERSONAJLAR: prosedur skelet animasiyası, yoluxmuşların və komandanın Sİ-si
// =====================================================================
const KIT={},_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_e=new THREE.Euler(),_a=V3(),_b=V3(),_cc=V3(),_dd=V3(),_ee=V3(),X1=V3(1,0,0),Y1=V3(0,1,0),Z1=V3(0,0,1);
const setE=(b,x,y=0,z=0)=>b.quaternion.setFromEuler(_e.set(x,y,z,'YXZ'));
class Rig{
  constructor(k,lod=0){const c=makeChar(k,lod);Object.assign(this,c);const J=n=>V3(...k.J[k.bones.indexOf(n)]),T=n=>V3(...k.tail[k.bones.indexOf(n)]);this.lod=lod;
    this.hipH=J('upperleg01.L').y;this.L1=J('upperleg01.L').distanceTo(J('lowerleg01.L'));this.L2=J('lowerleg01.L').distanceTo(J('foot.L'));this.ank=J('foot.L').y;this.rootY=J('root').y;this.r0=J('root');
    this.arm={};for(const s of'LR'){const u=J('upperarm01.'+s),l=J('lowerarm01.'+s),w=J('wrist.'+s);this.arm[s]={u0:l.clone().sub(u).normalize(),f0:w.clone().sub(l).normalize(),h0:T('wrist.'+s).sub(w).normalize(),a:u.distanceTo(l),b:l.distanceTo(w)}}
    this.cq=new THREE.Quaternion();this.mesh.castShadow=Q.shadow>0;this.mesh.receiveShadow=Q.shadow>0}
  torso(rx,ry,rz,sx,sy,sz,hx,hy,hz){const B=this.B;setE(B.root,rx,ry,rz);setE(B.spine03,sx*.45,sy*.5,sz*.5);setE(B.spine,sx*.55,sy*.5,sz*.5);setE(B.neck,hx*.4,hy*.4,hz*.4);setE(B.head,hx*.6,hy*.6,hz*.6);this.cq.copy(B.root.quaternion).multiply(B.spine03.quaternion).multiply(B.spine.quaternion)}
  // qol istiqamətləri model məkanında
  armDir(s,u,f,tw=0,hand=0){const A=this.arm[s],B=this.B;_q.copy(this.cq).invert();_dd.copy(u).applyQuaternion(_q).normalize();const ub=B['upperarm.'+s],lb=B['lowerarm.'+s];ub.quaternion.setFromUnitVectors(A.u0,_dd);_ee.copy(f).applyQuaternion(_q).normalize();_q2.copy(ub.quaternion).invert();_ee.applyQuaternion(_q2);lb.quaternion.setFromUnitVectors(A.f0,_ee);if(tw){_q2.setFromAxisAngle(A.f0,tw);lb.quaternion.multiply(_q2)}setE(B['wrist.'+s],hand,0,0)}
  legs(hL,kL,hR,kR,sp=.04,fL=0,fR=0){const B=this.B,rx=0;setE(B['upperleg.L'],-hL,0,sp);setE(B['lowerleg.L'],kL);setE(B['foot.L'],hL-kL+fL);setE(B['upperleg.R'],-hR,0,-sp);setE(B['lowerleg.R'],kR);setE(B['foot.R'],hR-kR+fR)}
  ground(hL,kL,hR,kR){const y=(h,k)=>this.L1*Math.cos(h)+this.L2*Math.cos(h-k);return Math.max(y(hL,kL),y(hR,kR))-(this.L1+this.L2)}
  setLod(l){if(l!==this.lod){this.lod=l;this.mesh.geometry=this.k.lods[l]}}
}
// ---------------- YOLUXMUŞLAR ----------------
const ZT={
  n:{hp:62,bl:3,sp:[3.1,4.7],dmg:7,r:.33,reach:1.35,cd:1.0,h:1.75,kit:['z0','z1','z2','z3','z4','z5','z6','z7','z8'],sc:[.95,1.06]},
  scr:{hp:130,bl:5,sp:[3.2,3.8],dmg:6,r:.33,reach:1.5,cd:1.1,h:2.05,kit:['scr'],sc:[.95,1]},
  crw:{hp:48,bl:3,sp:[5.0,5.8],dmg:9,r:.36,reach:1.5,cd:.8,h:.75,kit:['crw'],sc:[.98,1.05]},
  bru:{hp:1150,sp:[3.5,3.9],dmg:26,r:.5,reach:2.2,cd:1.7,h:2.45,kit:['bru'],sc:[1,1]}};
const Z=[];const FREE={};
function prebuild(){for(const t in ZT){FREE[t]=[]}const mk=(t,k,n)=>{for(let i=0;i<n;i++){const r=new Rig(KIT[k]);r.mesh.material=KIT[k].tints[i%KIT[k].tints.length];r.root.visible=false;scene.add(r.root);FREE[t].push(r)}};const N=Math.ceil(Q.maxZ/ZT.n.kit.length)+2;for(const k of ZT.n.kit)mk('n',k,N);mk('scr','scr',2);mk('crw','crw',5);mk('bru','bru',2)}
let zid=0;
function spawnZ(t,x,z,o={}){const F=FREE[t];if(!F||!F.length){// ən köhnə cəsədi təkrar istifadə et
    const i=Z.findIndex(q=>q.dead&&q.t===t&&q.dt>1.5);if(i<0)return null;recycle(Z[i],i)}
  if(!FREE[t].length)return null;const T=ZT[t],r=FREE[t].splice(Math.random()*FREE[t].length|0,1)[0];const s=rnd(...T.sc);r.root.visible=true;r.root.scale.setScalar(s);r.B.head.scale.setScalar(1);r.root.position.set(x,groundY(x,z),z);
  const q={id:zid++,t,T,r,p:V3(x,groundY(x,z),z),v:V3(),yaw:rnd(6.28),hp:T.hp*(t==='bru'?DDA.k*.35+.65:1),sp:rnd(...T.sp),ph:rnd(6.28),alert:!!o.alert,dead:false,dt:0,atk:-1,cd:rnd(.6),think:rnd(.4),tgt:null,see:false,stag:0,hx:0,hy:0,burn:0,vo:rnd(1,6),idle:rnd(9),gait:rnd()<.75?1:0,scr:0,scd:0,y:groundY(x,z),dir:{x:0,z:1},style:rnd(),mv:0,stuck:0,lx:x,lz:z,crouch:0};
  if(t==='n'&&q.gait===0)q.sp*=.72;q.r.root.rotation.y=q.yaw;Z.push(q);return q}
function recycle(q,i){ungore(q);if(q.am){q.r.mesh.material=q.m0;q.r.mesh.castShadow=Q.shadow>0;q.am=null}q.r.root.visible=false;FREE[q.t].push(q.r);Z.splice(i,1)}
const liveZ=()=>{let n=0;for(const q of Z)if(!q.dead)n++;return n};
function alertZ(p,rad){for(const q of Z)if(!q.dead&&!q.alert&&q.p.distanceToSquared(p)<rad*rad){q.alert=true;q.see=false}}
const eyeA=V3(),eyeB=V3();
function updZ(dt){
  const S=G.surv;let nearN=0;
  for(let i=Z.length-1;i>=0;i--){const q=Z[i],T=q.T;q.dt+=dt;
    if(q.dead&&q.am){ashUpd(q,dt);if(q.dt>1.6)recycle(q,i);continue}if(q.dead){if(q.gone){if(q.dt>1.5)recycle(q,i);continue}if(q.dt>14||(q.dt>5&&Z.length>Q.maxZ+10)){q.r.root.position.y-=dt*.25;if(q.dt>17||Z.length>Q.maxZ+14){recycle(q,i);continue}}animZ(q,dt);continue}
    if(q.burn>0){q.burn-=dt;hurtZ(q,45*dt,null,0,null,true);if(Math.random()<dt*16)FX.fire(q.p.x+rnd(-.2,.2),q.p.y+rnd(.3,1.5),q.p.z+rnd(-.2,.2),.35);if(q.dead)continue}
    q.cd-=dt;q.stag=Math.max(0,q.stag-dt);q.scd-=dt;q.think-=dt;
    if(q.think<=0){q.think=rnd(.25,.45);let b=null,bd=1e9;for(const s of S){if(s.gone)continue;let d=q.p.distanceToSquared(s.p);if(s.isP)d*=.72;if(s.down)d*=2.2;if(d<bd){bd=d;b=s}}q.tgt=b;const D=Math.sqrt(bd);if(q.see&&D<15&&!G.ev.z7&&q.r.k.name===BOOM){G.ev.z7=1;mateSay(M.find(m=>!m.down)||M[0],'İş geyimli yoluxmuşa yaxınlaşma! Öləndə partlayır.',3.2)}
      if(b){eyeA.set(q.p.x,q.p.y+T.h*.85,q.p.z);eyeB.set(b.p.x,b.p.y+(b.down?.4:1.3),b.p.z);const L=D<34&&los(eyeA,eyeB);q.see=L;
        if(!q.alert){const ns=G.noise;if(L&&D<(b.crouch?6:b.moving?17:11)||D<ns&&D<26&&(L||ns>14)||(L&&D<20&&P.flash&&b.isP)){q.alert=true;alertZ(q.p,7);if(Math.random()<.6)sound('snarl',q.p,.8)}}}}
    // istiqamət
    let mvx=0,mvz=0,want=0;const t=q.tgt;
    if(q.alert&&t){const dx=t.p.x-q.p.x,dz=t.p.z-q.p.z,D=Math.hypot(dx,dz),dy=Math.abs(t.p.y-q.p.y);nearN+=D<14?1:0;
      if(q.t==='scr'&&q.scd<=0&&q.see&&D<24&&D>3&&q.scr<=0){q.scr=2.3;q.scd=rnd(20,28);sound('scream',q.p,1.5,{ref:9,max:120});HUD.say('','Çığırqan! Onu susdurun!',2.4)}
      if(q.scr>0){q.scr-=dt;q.yaw=turn(q.yaw,Math.atan2(dx,dz),dt*6);if(q.scr<=0&&!q.dead){alertZ(q.p,60);director.horde(6+DDA.k*4|0,'scr')}}
      else if(q.atk>=0){q.atk+=dt;q.yaw=turn(q.yaw,Math.atan2(dx,dz),dt*7);const hitT=q.t==='bru'?.55:.34;if(q.atk>=hitT&&!q.done){q.done=true;if(D<T.reach+.45&&dy<2.3&&(q.see||D<1.2))G.hurt(t,T.dmg*DDA.dmg*rnd(.8,1.2),q)}if(q.atk>(q.t==='bru'?1.15:.75)){q.atk=-1;q.cd=T.cd*rnd(.7,1.3)}want=.25}
      else if(D<T.reach&&dy<2.2&&q.stag<=0){if(q.cd<=0){q.atk=0;q.done=false;if(Math.random()<.6||q.t==='bru')sound(q.t==='bru'?'roar':'snarl',q.p,q.t==='bru'?1.4:.9,{ref:q.t==='bru'?8:3.5})}q.yaw=turn(q.yaw,Math.atan2(dx,dz),dt*8)}
      if(q.scr<=0&&D>T.reach*.72){want=want||1;if((q.see&&D<9&&directFree(q.p,t.p,.32))||D<2){mvx=dx/D;mvz=dz/D}else{if(!FLOW.dir(q.p.x,q.p.z,q.dir)){q.dir.x=dx/D;q.dir.z=dz/D}mvx=q.dir.x;mvz=q.dir.z}}
      if(q.burn>0){mvx+=Math.sin(q.dt*6+q.id)*.8;mvz+=Math.cos(q.dt*5+q.id)*.8}
    }else{q.idle-=dt;if(q.idle<0){q.idle=rnd(3,8);q.iy=rnd(6.28);q.im=Math.random()<.45?1:0}if(q.im){mvx=Math.sin(q.iy||0);mvz=Math.cos(q.iy||0);want=.16}}
    // ayrılma
    let sx=0,sz=0;for(const w of Z){if(w===q||w.dead)continue;const ex=q.p.x-w.p.x,ez=q.p.z-w.p.z,d=ex*ex+ez*ez,R=T.r+w.T.r+.22;if(d<R*R&&d>1e-5){const l=Math.sqrt(d),k=(R-l)/R;sx+=ex/l*k;sz+=ez/l*k}}
    for(const s of S){const ex=q.p.x-s.p.x,ez=q.p.z-s.p.z,d=Math.hypot(ex,ez),R=T.r+.42;if(d<R&&d>1e-4){sx+=ex/d*(R-d)*6;sz+=ez/d*(R-d)*6}}
    const l=Math.hypot(mvx,mvz)||1;let sp=q.sp*want*(q.stag>0?.15:1);if(!q.alert)sp=.7*want*6;mvx/=l;mvz/=l;
    q.v.x+=((want?mvx*sp:0)+sx*2.6-q.v.x)*Math.min(1,dt*7);q.v.z+=((want?mvz*sp:0)+sz*2.6-q.v.z)*Math.min(1,dt*7);
    q.p.x+=q.v.x*dt;q.p.z+=q.v.z*dt;const h=resolve(q.p,T.r,q.p.y,T.h*.8);if(h&&!q.alert)q.idle=0;
    const gy=supportY(q.p.x,q.p.z,q.p.y,.05);q.p.y+=clamp(gy-q.p.y,-dt*7,dt*5);
    // ilişib qalma
    q.stuck+=dt;if(q.stuck>1.2){const m=Math.hypot(q.p.x-q.lx,q.p.z-q.lz);if(q.alert&&m<.25&&q.atk<0&&q.scr<=0&&t&&t.p.distanceTo(q.p)>3){q.p.x+=rnd(-.4,.4);q.p.z+=rnd(-.4,.4);resolve(q.p,T.r,q.p.y,T.h*.8);q.far=(q.far||0)+1}else q.far=0;q.stuck=0;q.lx=q.p.x;q.lz=q.p.z;
      if((q.far>4||(t&&q.p.distanceTo(P.p)>62&&q.alert))&&q.t!=='bru'){eyeA.copy(q.p).y+=1;if(!los(eyeA,cam.position)||q.p.distanceTo(P.p)>40){recycle(q,i);continue}}}
    q.mv=Math.hypot(q.v.x,q.v.z);if(q.mv>.35&&q.atk<0)q.yaw=turn(q.yaw,Math.atan2(q.v.x,q.v.z),dt*7);
    q.vo-=dt;if(q.vo<0){q.vo=rnd(3,9);if(q.p.distanceTo(P.p)<28)sound(q.t==='bru'?'roar':q.alert?(Math.random()<.5?'snarl':'groan'):'groan',q.p,q.t==='bru'?.9:.55,{rate:q.t==='crw'?1.35:q.t==='scr'?1.6:1})}
    animZ(q,dt)}
  G.nearZ=nearN}
const turn=(a,b,k)=>{let d=(b-a)%6.28318;if(d>3.14159)d-=6.28318;if(d<-3.14159)d+=6.28318;return a+d*Math.min(1,k)};
function directFree(a,b,r){const i0=navI(a.x,a.z);const D=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(D/.4);for(let i=1;i<n;i++){const t=i/n,j=navI(lerp(a.x,b.x,t),lerp(a.z,b.z,t));if(j<0||!NAV.walk[j])return false}return true}
const ua=V3(),fa=V3();
function animZ(q,dt){const r=q.r,R=r.root,B=r.B;const far=q.p.distanceTo(cam.position);r.setLod(far>Q.lodD?1:0);if(far>24&&(q.id+G.frame)%2)return void R.position.set(q.p.x,R.position.y,q.p.z);
  q.hx*=Math.exp(-dt*9);q.hy*=Math.exp(-dt*9);const br=Math.sin(q.dt*1.7+q.id);
  if(q.dead){deathZ(q);return}
  R.position.set(q.p.x,q.p.y,q.p.z);R.rotation.y=q.yaw;setE(B.jaw,q.scr>0?.55:q.atk>=0?.42:.14+.08*br);
  if(q.t==='crw'){animCrawl(q,dt);return}
  const run=clamp((q.mv-1)/2.6),mv=clamp(q.mv/.6),st=1.05+q.mv*.42*(q.t==='bru'?.78:1);q.ph+=dt*(q.mv>.1?st*Math.PI*(run>.3?1.18:.95)*(q.mv<1?.8:1):0);const p=q.ph,s=Math.sin(p),c=Math.cos(p),lim=q.style;
  const A=lerp(.32,.82,run)*mv,bias=lerp(0,.16,run),kb=lerp(.12,.38,run),ka=lerp(.75,1.35,run)*mv,kn=x=>kb+ka*Math.pow(Math.max(0,x),1.25);
  let hL=A*s+bias,hR=-A*s+bias,kL=kn(Math.cos(p+.3)),kR=kn(-Math.cos(p+.3))*(lim<.35?.45:1);if(lim<.35)hR*=.6;
  if(q.t==='bru'){hL*=.85;hR*=.85}
  const gy=r.ground(hL,kL,hR,kR),fl=run*.05*Math.abs(c)*mv;B.root.position.set(r.r0.x+Math.sin(p)*.02,r.r0.y+gy+fl,r.r0.z);
  const lean=lerp(.12,.36,run)*(q.t==='bru'?.8:1),wob=(1-run)*.1;let at=q.atk>=0?q.atk/(q.t==='bru'?1.15:.75):0;const lunge=q.atk>=0?Math.sin(clamp(at*1.25)*Math.PI):0;
  let hd=-lean*.75+q.hx*.8+.08*br;if(q.scr>0){hd=-.5}
  r.torso(lean*.35+lunge*.12,s*.12*mv,Math.sin(p)*.06*mv+wob*br*.5,lean*.7+lunge*.32-q.hx*.9+(q.scr>0?-.3:0),-s*.24*mv+q.hy,wob*Math.sin(q.dt*1.1),hd,q.hy*.6+(1-run)*.25*Math.sin(q.dt*.7+q.id),(lim-.5)*.5);
  r.legs(hL,kL,hR,kR,q.t==='bru'?.1:.05,.12*mv,.12*mv);
  // qollar
  for(const k of'LR'){const sd=k==='L'?1:-1,sw=k==='L'?-s:s;
    if(q.scr>0){const v=Math.sin(q.dt*30)*.05;ua.set(sd*.95,-.25+v,-.1);fa.set(sd*.6,.55,.5)}
    else if(q.atk>=0){const a=at,up=k==='L'?Math.sin(clamp(a*1.5)*Math.PI):Math.sin(clamp(a*1.5-.25)*Math.PI);if(q.t==='bru'){const w=clamp(a/.45),d=clamp((a-.45)/.15);ua.set(sd*.5,lerp(-.5,1.1,w)-d*1.5,lerp(.2,.35,w)+d*.7);fa.set(sd*.1,lerp(0,1.3,w)-d*2,lerp(.5,.1,w)+d*.9)}else{ua.set(sd*.35,-.45+up*.75,.65+up*.5);fa.set(-sd*.15,.1+up*.35-a*.4,1)}}
    else if(q.alert&&(run>.25||q.see)){const rc=lim>.45?1:.35;if(q.t==='bru'){ua.set(sd*.72,-.85,.15+sw*.5);fa.set(sd*.2,-.55,.75+sw*.35)}else{ua.set(sd*(.32+.15*lim),lerp(-.95,-.38,rc)+.08*br,lerp(.1,.85,rc)+sw*lerp(.65,.12,rc)*mv);fa.set(sd*.02,lerp(-.35,.08,rc)+sw*.12,1)}}
    else{ua.set(sd*.22,-1,.05+sw*.25*mv+.04*br);fa.set(sd*.05,-1,.28+sw*.2*mv)}
    r.armDir(k,ua,fa,sd*-.5,.2)}
}
function animCrawl(q,dt){const r=q.r,B=r.B,mv=clamp(q.mv/1.5);q.ph+=dt*(3+q.mv*2.3)*(mv>.05?1:.25);const p=q.ph,s=Math.sin(p),c=Math.cos(p),lg=q.atk>=0?Math.sin(clamp(q.atk/.6)*Math.PI):0;
  B.root.position.set(Math.sin(p)*.03,.36+.05*Math.abs(c)*mv+lg*.22,-.28+lg*.2);r.torso(1.24-lg*.45,s*.12,s*.12*mv,.12-q.hx*.5,-s*.3*mv,0,-1.0+lg*.2+q.hx*.5,q.hy+.15*Math.sin(q.dt*2),.2*Math.sin(q.dt*1.3));
  const hL=1.75+s*.62*mv,hR=1.75-s*.62*mv,kL=1.95-c*.5*mv,kR=1.95+c*.5*mv;setE(B['upperleg.L'],-hL,.2,.55);setE(B['lowerleg.L'],kL);setE(B['foot.L'],.55);setE(B['upperleg.R'],-hR,-.2,-.55);setE(B['lowerleg.R'],kR);setE(B['foot.R'],.55);
  for(const k of'LR'){const sd=k==='L'?1:-1,w=k==='L'?-1:1,sw=s*w*mv,lift=Math.max(0,c*w)*mv;if(lg>.02&&k==='R'){ua.set(-.35,.2+lg*.3,.9);fa.set(.15,.3-lg*.5,1)}else{ua.set(sd*.62,-.42+lift*.25,.45+sw*.55);fa.set(sd*.02,-.95+lift*.3,.42+sw*.5)}r.armDir(k,ua,fa,0,-.7)}}
// kül: donur, közərir, yuxarıdan aşağı ovulub tökülür
const ASH={m:[],i:0};
function initAsh(){for(let i=0;i<10;i++){const u={uK:{value:0},uH:{value:V3()},uN:U.noise},m=new THREE.MeshStandardMaterial({color:0x4a4541,roughness:1,side:THREE.DoubleSide});m.userData.u=u;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAW;').replace('#include <project_vertex>','#include <project_vertex>\nvAW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAW;uniform float uK;uniform vec3 uH;uniform sampler2D uN;float aE;').replace('#include <color_fragment>','#include <color_fragment>\nfloat aN=texture2D(uN,vAW.xy*.9+vAW.z*.7).g*.6+texture2D(uN,vAW.zy*3.1).g*.4,aT=1.-(vAW.y-uH.x)/uH.y;aE=aT*.72+aN*.5-uK*1.45+.22;if(aE<0.)discard;diffuseColor.rgb*=.35+aN*.9;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(5.,1.35,.18)*(1.-smoothstep(0.,.07,aE))+vec3(2.4,.6,.08)*uH.z*smoothstep(.35,.75,aN);')};m.customProgramCacheKey=()=>'ash';ASH.m.push(m)}}
function ashZ(q,dir){if(q.stp){for(const s of q.stp)s.removeFromParent();q.stp=null;q.jt=0}q.dead=true;q.dt=0;q.hp=0;q.scr=0;const m=q.am=ASH.m[ASH.i=(ASH.i+1)%ASH.m.length];for(const o of Z)if(o!==q&&o.am===m)o.dt=9;q.m0=q.r.mesh.material;q.r.mesh.material=m;m.userData.u.uH.value.set(q.p.y,q.T.h*q.r.root.scale.x*1.03,1);m.userData.u.uK.value=0;q.pd=V3(dir?dir.x:0,0,dir?dir.z:0);sound('ash',q.p,1);FX.mflash(q.p.x,q.p.y+1.2,q.p.z,34);for(let i=0;i<14*Q.partK;i++)FX.ember(q.p.x+rnd(-.25,.25),q.p.y+rnd(.2,q.T.h),q.p.z+rnd(-.25,.25))}
function ashUpd(q,dt){const u=q.am.userData.u,k=clamp((q.dt-.18)/1.25),h=u.uH.value;u.uK.value=k*(q.t==='bru'?1:1);h.z=Math.exp(-q.dt*6);q.r.mesh.castShadow=k<.4&&Q.shadow>0;
  if(k>0&&k<.95)for(let n=dt*95*Q.partK*(q.t==='bru'?2:1);n>0;n--)if(Math.random()<n)FX.ash(q.p.x+rnd(-.28,.28),q.p.y+h.y*(1-k)*rnd(.75,1.05)+.05,q.p.z+rnd(-.28,.28),q.pd,q.p.y);
  if(k>.45&&!q.pl){q.pl=1;FX.pile(q.p.x,q.p.z,q.t==='bru'?1.7:1)}}
function deathZ(q){const r=q.r,B=r.B,t=clamp(q.dt/(q.crumple?.62:.85)),d=q.dk||0,e=t*t*(1.0+.0*t),b=t>=1?Math.exp(-(q.dt-.85)*6)*Math.sin((q.dt-.85)*18)*.05:0;const R=r.root;R.rotation.y=q.yaw;
  if(q.t==='crw'){B.root.position.y=lerp(.36,.13,t);r.torso(1.45,0,lerp(0,q.fs*.9,e),0,0,0,lerp(-1,.1,t),.5*t,0);for(const k of'LR'){const s=k==='L'?1:-1;ua.set(s*.9,-.1,.4);fa.set(s*.4,-.15,.8);r.armDir(k,ua,fa)}R.position.set(q.p.x,q.p.y,q.p.z);return}
  const bk=q.back?-1:1,ang=(q.crumple?lerp(0,1.52,sstep(.25,1,t)):1.54*e)*bk+b*bk,ks=Math.sin(clamp(t*1.3)*Math.PI*.5),kL=(q.crumple?1.6*Math.sin(t*Math.PI*.62):.35+.5*q.f1)*ks,kR=(q.crumple?1.3*Math.sin(t*Math.PI*.6):.15+.9*q.f2)*ks,hL=kL*(q.back?.6:.25)*(1-.3*t),hR=kR*(q.back?.55:.2);
  const len=r.hipH*Math.cos(ang)*(q.crumple?lerp(1,.35,sstep(0,.55,t)):1),y=Math.max(q.t==='bru'?.24:.13,len);B.root.position.set(0,y-(r.hipH-r.r0.y)*(1-e),Math.sin(ang)*r.hipH*(q.crumple?.45:.95));
  r.torso(ang,q.fs*.35*e,q.fs*.22*e,(q.back?.12:-.12)*e,q.fs*.4*e,0,(q.back?-.2:.25)*e,q.fs*1.1*e,.35*q.fs*e);setE(B['upperleg.L'],-hL,.3*e,.12+.12*q.f1);setE(B['lowerleg.L'],kL);setE(B['foot.L'],.5*e);setE(B['upperleg.R'],-hR,-.3*e,-.14-.15*q.f2);setE(B['lowerleg.R'],kR);setE(B['foot.R'],.5*e);
  const up=(1-e);for(const k of'LR'){const s=k==='L'?1:-1,f=k==='L'?q.f1:q.f2;ua.set(s*lerp(.4,.6+f*.5,e),lerp(-.6,.02,e),lerp(.5,bk*lerp(-.5,.75,f),e));fa.set(s*lerp(.1,.55-f*.7,e),lerp(-.1,.0,e),lerp(.9,bk*(.35+f*.7)*(f>.5?1:-1),e));r.armDir(k,ua,fa)}
  setE(B.jaw,.35);R.position.set(q.p.x,R.position.y>q.p.y-3&&q.dt<14?q.p.y:R.position.y,q.p.z)}
// zərər. part: 0 gövdə, 1 baş, 2 ayaq
// güllə: adi yoluxmuş düz 3 güllədən (oyunçu) ölür, komanda gülləsi də bu həddi keçmir
function hurtZ(q,d,dir,part,src,quiet,bul){if(q.dead)return;if(q.ash){ashZ(q,dir);G.onKill(q,src,part);return}q.hp-=bul&&q.T.bl?(src===P?q.T.hp/q.T.bl+.01:Math.min(d,q.T.hp/q.T.bl)):d;q.alert=true;if(!quiet){const k=clamp(d/40)*(q.t==='bru'?.25:1);q.hx+=k*(part===1?1.2:.7);q.hy+=rnd(-.6,.6)*k;if(d>16&&q.t!=='bru'){q.stag=Math.max(q.stag,part===2?.5:.28);if(q.scr>0&&Math.random()<.3)q.scr=0}if(dir){q.v.x+=dir.x*k*2.4;q.v.z+=dir.z*k*2.4}}
  if(q.hp<=0){q.dead=true;q.dt=0;q.scr=0;q.f1=rnd();q.f2=rnd();q.fs=rnd(-1,1);q.crumple=part===1&&Math.random()<.7||Math.random()<.2;q.back=dir?(dir.x*Math.sin(q.yaw)+dir.z*Math.cos(q.yaw)<0):Math.random()<.5;if(q.r.k.name===BOOM){boomZ(q);G.onKill(q,src,part);return}if(part===1&&d>70&&bul&&q.t!=='bru'){q.r.B.head.scale.setScalar(.001);sound('head',q.p,1);FX.blood(q.p.x,q.p.y+q.T.h*.93,q.p.z,18,dir)}
    sound(q.t==='bru'?'roar':'zdie',q.p,.9);FX.pool(q.p.x+rnd(-.3,.3),q.p.z+rnd(-.3,.3),q.p.y,q.t==='bru'?2:1.2);G.onKill(q,src,part)}}
// şüa ilə yoluxmuşun kəsişməsi (baş kürəsi, gövdə və ayaq kapsulları)
const hb=V3(),pb=V3(),kb_=V3();
function segDist(o,d,a,b){ // şüa–parça ən yaxın məsafə → [dist,t]
  const ux=d.x,uy=d.y,uz=d.z,vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z,wx=o.x-a.x,wy=o.y-a.y,wz=o.z-a.z,B_=ux*vx+uy*vy+uz*vz,C=vx*vx+vy*vy+vz*vz,D=ux*wx+uy*wy+uz*wz,E=vx*wx+vy*wy+vz*wz,den=C-B_*B_;let s=den>1e-6?clamp((E-B_*D)/den):0;let t=Math.max(0,B_*s-D);const px=wx+ux*t-vx*s,py=wy+uy*t-vy*s,pz=wz+uz*t-vz*s;return[Math.sqrt(px*px+py*py+pz*pz),t]}
const bonePos=(b,o)=>o.setFromMatrixPosition(b.matrixWorld);
function hitZ(o,d,max,skip,assist=0){let best=null,bt=max,part=0;for(const q of Z){if(q.dead||skip&&skip.includes(q))continue;const dx=q.p.x-o.x,dy=q.p.y+1-o.y,dz=q.p.z-o.z,t=dx*d.x+dy*d.y+dz*d.z;if(t<-1.5||t>bt+1.5)continue;const ex=o.x+d.x*t-q.p.x,ey=o.y+d.y*t-q.p.y-1,ez=o.z+d.z*t-q.p.z;if(ex*ex+ey*ey+ez*ez>4)continue;
    const B=q.r.B,m=q.t==='bru'?1.55:1;bonePos(B.head,hb);const up=q.t==='crw'?0:.09*m;hb.y+=up;let r=segDist(o,d,hb,_a.copy(hb).addScalar(.001));if(r[0]<.155*m+assist&&r[1]<bt){bt=r[1];best=q;part=1;continue}
    bonePos(B.root,pb);bonePos(B.neck,kb_);r=segDist(o,d,pb,kb_);if(r[0]<.24*m+assist&&r[1]<bt){bt=r[1];best=q;part=0;continue}
    for(const k of['L','R']){bonePos(B['upperleg.'+k],pb);bonePos(B['foot.'+k],kb_);r=segDist(o,d,pb,kb_);if(r[0]<.13*m+assist*.5&&r[1]<bt){bt=r[1];best=q;part=2}}}
  return best?{q:best,t:Math.max(0,bt-.12),part}:null}
// ---------------- KOMANDA ----------------
const MATES=[{k:'murad',n:'Murad',gun:'rifle',dmg:17,rof:.125,mag:30,acc:.034,off:[-2,1.6],col:'#c8d08a'},{k:'elvin',n:'Elvin',gun:'shotgun',dmg:9,rof:.85,mag:8,acc:.07,pel:8,off:[2.1,1.4],col:'#ff9d78'},{k:'aysel',n:'Aysel',gun:'smg',dmg:12,rof:.09,mag:32,acc:.036,off:[.4,2.8],col:'#7fd6d0'}];
const M=[];
function buildMates(){for(const d of MATES){const r=new Rig(KIT[d.k]);scene.add(r.root);const g=worldGun(d.gun);r.root.add(g.group);const fl=new THREE.Sprite(FX.flashMat);fl.visible=false;fl.scale.setScalar(.55);g.group.add(fl);fl.position.copy(g.muzzle);M.push({d,r,g,fl,name:d.n,p:V3(),v:V3(),yaw:Math.PI,aimY:Math.PI,aimP:0,hp:100,down:false,med:1,ph:rnd(6),mag:d.mag,rl:0,ft:0,tz:null,think:rnd(.3),dir:{x:0,z:1},act:null,at:0,burst:0,rec:0,say:0,gone:false,bleed:0,stk:0,cr:0,t:rnd(9),fT:0})}}
// ana xarakter: menyuda görünür, oyunda yalnız gölməçələrin əksində (2-ci təbəqə)
let HERO=null;
function buildHero(){const r=new Rig(KIT.hero);scene.add(r.root);const g=worldGun('rifle');r.root.add(g.group);r.root.visible=false;HERO={d:{},r,g,p:V3(),v:V3(),yaw:0,aimY:0,aimP:0,down:false,ph:0,rl:0,act:null,at:0,rec:0,cr:0,t:2,tz:null}}
function heroLayer(n){HERO.r.root.traverse(o=>o.layers.set(n))}
function updHero(dt){const h=HERO;if(!h)return;const on=Q.refl>0&&!P.down;h.r.root.visible=on;if(!on)return;h.p.copy(P.p);h.v.copy(P.v);h.yaw=h.aimY=P.yaw+Math.PI;h.aimP=P.pit;h.tz=P;h.rl=P.rl>0?1:0;h.t+=dt;animM(h,dt)}
function mateSay(m,t,d=2.6){if(m.say>0)return false;m.say=rnd(5,9);HUD.say(m.name,t,d,m.d.col);sound('radio',null,.12,{rev:0});return true}
const L_={kill:['Birini vurdum!','Yaxşı atış!','Düşdü!','Yerə sərdim!'],many:['Çoxdurlar!','Hər tərəfdən gəlirlər!','Arxanı qoru!'],rl:['Daraq dəyişirəm!','Yüklənirəm!'],back:['Diqqət, arxandadır!','Arxaya bax!'],bru:['Nəhəng gəlir! Məsafə saxla!','Başına atəş açın!'],low:['Yaralanmışam...','Dərman lazımdır!']};
function updM(dt){const revT=G.surv.find(s=>s.down&&!s.beingRev);
  for(const m of M){if(!m.r.root.visible)continue;m.t+=dt;m.say-=dt;m.ft-=dt;m.think-=dt;m.rec*=Math.exp(-dt*12);m.fT-=dt;m.fl.visible=m.fT>0;
    if(m.down){m.v.set(0,0,0);m.hp=0;m.act=null;animM(m,dt);continue}
    if(m.hp<45&&m.hp>0&&m.med<=0&&G.nearZ===0)m.hp=Math.min(45,m.hp+dt*1.2);
    if(m.think<=0){m.think=rnd(.18,.32);let b=null,bs=1e9;eyeA.set(m.p.x,m.p.y+1.45,m.p.z);for(const q of Z){if(q.dead)continue;const D=q.p.distanceTo(m.p);if(D>(q.alert?27:9))continue;let s=D-(q.p.distanceTo(P.p)<3?7:0)-(q.t==='scr'?6:0)-(q===m.tz?2:0);if(s<bs){eyeB.set(q.p.x,q.p.y+q.T.h*.62,q.p.z);if(los(eyeA,eyeB)){bs=s;b=q}}}m.tz=b;
      if(b){if(b.t==='bru'&&Math.random()<.05)mateSay(m,pick(L_.bru));else if(G.nearZ>8&&Math.random()<.03)mateSay(m,pick(L_.many));if(b.p.distanceTo(P.p)<2.6){_a.set(b.p.x-P.p.x,0,b.p.z-P.p.z).normalize();cam.getWorldDirection(_b);if(_a.dot(_b)<-.4&&Math.random()<.25)mateSay(m,pick(L_.back),1.6)}}}
    // hərəkət hədəfi
    let gx,gz,stop=.8,run=false,useF=true;const pd=m.p.distanceTo(P.p);const i=M.indexOf(m);
    const threat=m.tz&&m.tz.p.distanceTo(m.p);
    // yaralıya kömək
    if(!m.act&&revT&&revT!==m&&!revT.beingRev&&(!threat||threat>2.6||revT.isP)){let bestM=null,bd=1e9;for(const w of M){if(w.down||w.act)continue;const d=w.p.distanceTo(revT.p);if(d<bd){bd=d;bestM=w}}if(bestM===m){m.act={k:'rev',s:revT};revT.beingRev=m;m.at=0;mateSay(m,revT.isP?'Dözün, sizi qaldırıram!':'Dayan, '+revT.name+', gəlirəm!')}}
    if(!m.act&&m.med>0&&G.nearZ<3){if(m.hp<38){m.act={k:'self'};m.at=0;m.med--;mateSay(m,'Özümü sarıyıram, qoruyun!')}else if(P.hp<34&&!P.down&&pd<14&&!M.some(w=>w.act&&w.act.k==='heal')){m.act={k:'heal',s:P};m.at=0;mateSay(m,'Tərpənmə, yaranı sarıyım!')}}
    if(m.act){const a=m.act;if(a.k==='self'){m.at+=dt;gx=m.p.x;gz=m.p.z;if(m.at>3){m.hp=Math.min(100,m.hp+55);sound('med',m.p,.8);m.act=null}}
      else{const s=a.s;gx=s.p.x;gz=s.p.z;stop=1.1;run=true;useF=s.isP;const D=Math.hypot(gx-m.p.x,gz-m.p.z);if(a.k==='rev'&&!s.down||a.k==='heal'&&(P.hp>60||P.down)){if(s.beingRev===m)s.beingRev=null;m.act=null}
        else if(D<1.5){m.at+=dt;if(s.isP)HUD.prog(a.k==='rev'?m.name+' səni qaldırır':m.name+' yaranı sarıyır',m.at/(a.k==='rev'?3.6:2.6));if(m.at>(a.k==='rev'?3.6:2.6)){if(a.k==='rev'){G.revive(s,m)}else{P.hp=Math.min(100,P.hp+50);m.med--;sound('med',null,.8);HUD.say(m.name,'Hazırdır. İrəli!',2,m.d.col)}s.beingRev=null;m.act=null}}else m.at=Math.max(0,m.at-dt)}}
    else{const y=P.yaw,ox=m.d.off[0],oz=m.d.off[1];const fx=P.p.x+Math.cos(y)*ox+Math.sin(y)*oz,fz=P.p.z-Math.sin(y)*ox+Math.cos(y)*oz;const j=navI(fx,fz);if(pd<7&&j>=0&&NAV.walk[j]&&directFree(m.p,{x:fx,z:fz})){gx=fx;gz=fz;stop=.5;useF=false}else{gx=P.p.x;gz=P.p.z;stop=2.6}run=pd>6||P.sprint;if(G.hold&&pd<13&&m.tz){gx=m.p.x;gz=m.p.z}
      if(m.tz&&threat<(m.tz.t==='bru'?5.5:1.9)){gx=m.p.x*2-m.tz.p.x;gz=m.p.z*2-m.tz.p.z;useF=false;stop=0;run=true}}
    if(!m.act&&pd>30&&FLOW.at(m.p.x,m.p.z)>330){m.stk+=dt;if(m.stk>2.5)mateWarp(m,i)}else if(pd>9&&m.v.length()<.25){m.stk+=dt;if(m.stk>5)mateWarp(m,i)}else m.stk=0;
    let dx=gx-m.p.x,dz=gz-m.p.z,D=Math.hypot(dx,dz),sp=0;if(D>stop){if(useF&&D>1.6&&FLOW.dir(m.p.x,m.p.z,m.dir)){dx=m.dir.x;dz=m.dir.z}else{dx/=D;dz/=D}sp=run?5.4:clamp(D*1.6,1.2,3.4)}
    if(m.act&&m.act.k==='self')sp=0;let sx=0,sz=0;for(const w of G.surv){if(w===m)continue;const ex=m.p.x-w.p.x,ez=m.p.z-w.p.z,d=Math.hypot(ex,ez);if(d<.95&&d>1e-3&&!(m.act&&m.act.s===w)){sx+=ex/d*(.95-d)*5;sz+=ez/d*(.95-d)*5}}
    m.v.x+=((sp?dx*sp:0)+sx-m.v.x)*Math.min(1,dt*8);m.v.z+=((sp?dz*sp:0)+sz-m.v.z)*Math.min(1,dt*8);m.p.x+=m.v.x*dt;m.p.z+=m.v.z*dt;resolve(m.p,.32,m.p.y,1.6);const gy=supportY(m.p.x,m.p.z,m.p.y,.05);m.p.y+=clamp(gy-m.p.y,-dt*8,dt*6);m.moving=m.v.length()>1;
    // atəş
    m.cr+=((m.act&&m.act.k!=='self'&&m.at>0||m.act&&m.act.k==='self'?1:0)-m.cr)*Math.min(1,dt*7);
    if(m.rl>0){m.rl-=dt;if(m.rl<=0){m.mag=m.d.mag;sound('magIn',m.p,.5)}}
    const T=m.tz;if(T&&!T.dead&&!(m.act&&m.at>0)){const ey=m.p.y+1.4,ty=T.p.y+T.T.h*(T.t==='crw'?.5:.66),ex=T.p.x-m.p.x,ez=T.p.z-m.p.z,H=Math.hypot(ex,ez),ay=Math.atan2(ex,ez),ap=Math.atan2(ty-ey,H);m.aimY=turn(m.aimY,ay,dt*9);m.aimP+=(ap-m.aimP)*Math.min(1,dt*9);let da=Math.abs(((ay-m.aimY+9.42478)%6.28318)-3.14159);
      if(da<.12&&m.ft<=0&&m.rl<=0){if(m.mag<=0){m.rl=2;sound('magOut',m.p,.5);if(Math.random()<.35)mateSay(m,pick(L_.rl),1.6)}else mateFire(m)}}
    else{m.aimY=turn(m.aimY,m.v.length()>.6?Math.atan2(m.v.x,m.v.z):m.act&&m.act.s?Math.atan2(m.act.s.p.x-m.p.x,m.act.s.p.z-m.p.z):P.yaw+Math.PI+Math.sin(m.t*.4+i*2)*.9,dt*4);m.aimP+=(-.25-m.aimP)*Math.min(1,dt*4);if(m.mag<m.d.mag*.5&&m.rl<=0){m.rl=2}}
    animM(m,dt)}}
function mateWarp(m,i){for(let k=0;k<40;k++){const a=rnd(6.28),d=rnd(4,11),x=P.p.x+Math.cos(a)*d,z=P.p.z+Math.sin(a)*d,j=navI(x,z);if(j<0||!NAV.walk[j]||FLOW.d[j]>200)continue;eyeA.set(x,groundY(x,z)+1.2,z);cam.getWorldDirection(_b);_a.copy(eyeA).sub(cam.position).normalize();if(_a.dot(_b)>.45&&los(cam.position,eyeA))continue;m.p.set(x,groundY(x,z),z);m.stk=0;m.v.set(0,0,0);return}}
function mateFire(m){const d=m.d;m.ft=d.rof*rnd(.9,1.25);if(d.k!=='elvin'&&++m.burst>5+Math.random()*5){m.burst=0;m.ft+=rnd(.25,.6)}m.mag--;m.rec=1;m.fT=.045;sound(d.gun,m.p,.5,{ref:5,max:60});eyeA.set(m.p.x+Math.sin(m.aimY)*.6,m.p.y+1.42,m.p.z+Math.cos(m.aimY)*.6);const n=d.pel||1;
  for(let k=0;k<n;k++){const y=m.aimY+(rnd()+rnd()-1)*d.acc*1.6,p=m.aimP+(rnd()+rnd()-1)*d.acc*1.6;_cc.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));const w=raycast(eyeA,_cc,45),wt=w?w.t:45,wn=w?w.n.clone():null;const h=hitZ(eyeA,_cc,wt);if(h){hurtZ(h.q,d.dmg*(h.part===1?2.2:1)*DDA.mate,_cc,h.part,m,false,!d.pel);if(d.pel&&h.q.dead)tear(h.q,h.t,_cc,h.part);_b.copy(eyeA).addScaledVector(_cc,h.t);FX.blood(_b.x,_b.y,_b.z,4,_cc);if(h.q.dead&&Math.random()<.12)mateSay(m,pick(L_.kill),1.6)}else if(w&&k%3===0){_b.copy(eyeA).addScaledVector(_cc,wt);FX.impact(_b,wn)}if(k===0&&Math.random()<.5)FX.tracer(eyeA,_cc,Math.min(wt,h?h.t:99))}
  G.noise=Math.max(G.noise,16);FX.mflash(eyeA.x,eyeA.y,eyeA.z)}
const gp=V3(),gt=V3(),el=V3(),sh=V3();
function ik(r,s,target,pole){ik0(r,s,target,pole);_ikT.copy(target).addScaledVector(fa,-.075);return ik0(r,s,_ikT,pole)}
const _ikT=V3();
function ik0(r,s,target,pole){const A=r.arm[s];// bütün hesab model məkanında
  sh.copy(r.shPos[s]);_a.copy(target).sub(sh);let D=_a.length(),mx=(A.a+A.b)*.995;if(D>mx){_a.multiplyScalar(mx/D);D=mx}const d=_a.clone().multiplyScalar(1/D),ca=(A.a*A.a+D*D-A.b*A.b)/(2*A.a*D),h=A.a*Math.sqrt(Math.max(0,1-ca*ca));_b.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();el.copy(d).multiplyScalar(A.a*ca).addScaledVector(_b,h);ua.copy(el).normalize();fa.copy(_a).sub(el).normalize();return A}
function animM(m,dt){const r=m.r,B=r.B,R=r.root;const far=m.p.distanceTo(cam.position);r.setLod(far>22?1:0);
  if(m.down){R.position.copy(m.p);R.rotation.y=m.yaw;const b=Math.sin(m.t*2);B.root.position.set(0,.17,0);r.torso(-1.35+b*.02,.15,.1,.35,.1,0,.35,.5+.2*Math.sin(m.t*.7),0);setE(B['upperleg.L'],-1.0,.2,.15);setE(B['lowerleg.L'],1.4);setE(B['upperleg.R'],-.2,-.1,-.15);setE(B['lowerleg.R'],.3);ua.set(.7,.1,.3);fa.set(-.6,.45,.5);r.armDir('L',ua,fa);ua.set(-.9,.05,-.2);fa.set(-.7,.1,.6);r.armDir('R',ua,fa);m.g.group.position.set(-.7,.06,.25);m.g.group.rotation.set(0,1,1.5);return}
  const sp=m.v.length();m.yaw=turn(m.yaw,m.aimY,dt*8);R.position.copy(m.p);R.rotation.y=m.yaw;const lf=(m.v.x*Math.sin(m.yaw)+m.v.z*Math.cos(m.yaw)),sd=(m.v.x*Math.cos(m.yaw)-m.v.z*Math.sin(m.yaw)),mv=clamp(sp/.8),run=clamp((sp-1.8)/2.8);
  m.ph+=dt*(1.15+sp*.42)*Math.PI*(lf<-.4?-1:1)*mv;const p=m.ph,s=Math.sin(p),c=Math.cos(p),A=lerp(.36,.74,run)*mv*(Math.abs(sd)>Math.abs(lf)?.5:1),kn=x=>.14+m.cr*0+lerp(.6,1.2,run)*mv*Math.pow(Math.max(0,x),1.25);
  let hL=A*s+.12,hR=-A*s+.05,kL=kn(Math.cos(p+.3)),kR=kn(-Math.cos(p+.3));const cr=m.cr;hL=lerp(hL,1.5,cr);kL=lerp(kL,1.6,cr);hR=lerp(hR,.1,cr);kR=lerp(kR,1.65,cr);
  B.root.position.set(r.r0.x,r.r0.y+r.ground(hL,kL,hR,kR)*(1-cr)-cr*.46+run*.035*Math.abs(c)*mv,r.r0.z);
  const br=Math.sin(m.t*1.6)*.015,ln=.08+run*.2+cr*.35;r.torso(ln*.4,clamp(sd*.16,-.5,.5)*mv-.25*(1-run),Math.sin(p)*.03*mv,ln*.6+br-m.rec*.05,-clamp(sd*.16,-.5,.5)*mv+.1,0,-ln*.55-m.aimP*.6,.12,.06);r.legs(hL,kL,hR,kR,.07);
  // çiyin mövqeləri (model məkanı)
  r.shPos??={L:V3(),R:V3()};for(const k of'LR'){_a.set(0,0,0);let b=B['upperarm.'+k];const ch=[];while(b!==r.mesh){ch.push(b);b=b.parent}_q.identity();_cc.set(0,0,0);for(let i=ch.length-1;i>=0;i--){_dd.copy(ch[i].position).applyQuaternion(_q);_cc.add(_dd);_q.multiply(ch[i].quaternion)}r.shPos[k].copy(_cc)}
  const low=m.act&&m.at>0?1:0,busy=m.rl>0?Math.sin(clamp(1-m.rl/2)*Math.PI):0;const up=m.tz&&!low?1:0;m.up=(m.up??0)+(up-(m.up??0))*Math.min(1,dt*7);const u=m.up,g=m.g.group;
  g.rotation.set(-lerp(-.42,m.aimP,u)-m.rec*.06*u+busy*.25,Math.PI+lerp(.75,0,u),busy*.5,'YXZ');sh.copy(r.shPos.R);g.position.set(lerp(-.03,sh.x*.55,u),sh.y+lerp(-.34,-.055,u)-busy*.06,sh.z+lerp(.24,.34,u)-m.rec*.035+Math.abs(s)*.01*mv);if(low){g.position.set(-.2,.55,-.1);g.rotation.set(-.9,Math.PI-.4,0)}g.updateMatrix();
  if(low){const w=Math.sin(m.t*7)*.06;gp.set(-.12,.35+w,.62);ik(r,'R',gp,gt.set(-.7,-.6,-.2));r.armDir('R',ua,fa);gp.set(.12,.35-w,.6);ik(r,'L',gp,gt.set(.7,-.6,-.2));r.armDir('L',ua,fa);return}
  gp.copy(m.g.grip).applyMatrix4(g.matrix);ik(r,'R',gp,gt.set(-.75,-.75,-.25));r.armDir('R',ua,fa,.9,.15);gp.copy(busy>.3?m.g.mag:m.g.fore).applyMatrix4(g.matrix);ik(r,'L',gp,gt.set(.6,-.9,0));r.armDir('L',ua,fa,-1.1,0)}
