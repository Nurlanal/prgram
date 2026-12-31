// ---------- parçalayıcı qumbara (M67): atılır, səkir, 2,6 s sonra partlayır ----------
// Molotovla eyni düyməni bölüşür: toxunuş – at, basılı saxla – Molotov ⇄ Qumbara
const GRNS=[],SCO=[],FRV={m:null,i:0},TKN={molotov:'Molotov',frag:'Qumbara'};
const tkN=k=>P.own[k]&&P.ammo[k]?P.ammo[k].m:0,tkCur=()=>{const k=P.tk==='frag'?'frag':'molotov',o=k==='frag'?'molotov':'frag';return tkN(k)<1&&tkN(o)>0?o:k};
const tkBoth=()=>tkN('molotov')>0&&tkN('frag')>0;
function tkSwap(){if(!tkBoth())return HUD.note(tkN('molotov')+tkN('frag')>0?'Yalnız '+TKN[tkCur()]+' var':'Qumbara yoxdur');P.tk=tkCur()==='frag'?'molotov':'frag';HUD.note(TKN[P.tk]+' seçildi');sound('pick',null,.35);buzz(20);HUD.dirty=1;if(isTK(P.w)&&P.w!==P.tk&&!P.qm)equip(P.tk)}
// düymə: ikisi də varsa buraxanda atılır (basılı saxlamaq növü dəyişir), biri varsa dərhal
const TKB={t:-1};function tkPress(on){if(on){if(tkBoth())TKB.t=0;else quickThrow()}else if(TKB.t>=0){TKB.t=-1;quickThrow()}}
function tkUpd(dt){if(TKB.t>=0&&(TKB.t+=dt)>.38){TKB.t=-1;tkSwap()}if(TOUCH&&!TKB.h&&tkBoth()&&HUD.nt<=0&&G.mode==='play'){TKB.h=1;if(!LS.get('sm-tk',0)){LS.set('sm-tk',1);HUD.note('Qumbara düyməsini basılı saxla: növü dəyişir')}}}
function tkGive(n){P.own.frag=1;(P.ammo.frag??={m:0,r:0}).m=clamp(P.ammo.frag.m+n,0,GK.frg)}
// xəritədə hər Molotovun yanında bir qumbara da olur (siyahının sonunda, köhnə yadda saxlamalar pozulmasın)
{const o=arsPlace;arsPlace=()=>{const L=ITEMS.filter(i=>i.t==='molotov');o();for(const i of L)ITEMS.push({t:'frag',x:i.x+.17,y:i.y,z:i.z+.12,g:null,got:false})}}
{const o=resetPlayer;resetPlayer=full=>{o(full);if(full){P.tk='frag';P.own.frag=1;P.ammo.frag={m:lvl()>=5?3:2,r:0}}P.ammo.frag??={m:0,r:0}}}
GUNS.frag=()=>{GM.frag??=(()=>{const f=(k,d)=>Object.assign(photoTex(k,d),{flipY:false}),r=f('frag-o',1);return new THREE.MeshStandardMaterial({map:f('frag-c'),normalMap:f('frag-n',1),roughnessMap:r,metalnessMap:r,aoMap:r,roughness:1,metalness:1})})();
  const g=k=>[pkGeo('frag',k,new THREE.Matrix4().makeRotationY(-HPI)).toNonIndexed()];return{body:{frag:g('b')},slide:{},mag:{},charge:{frag:g('l')},trig:{frag:g('p')},muzzle:V3(),grip:V3(0,0,0),fore:V3(),magP:V3(),sight:0,hip:V3(.15,-.155,-.40),adsZ:-.4,lh:'none',eject:V3()}};
// atış pozası: sol əl halqanı dartır, sağ əl arxaya çəkilib atır
function fragPose(g,v,L,R){const t=P.thr;g.rotation.x-=.05;g.rotation.z+=.12;v.tg.position.set(0,0,0);v.tg.visible=t<.34;v.L.visible=true;for(const c of g.children)if(c!==R&&c!==L&&c!==v.tg)c.visible=t<.62;if(t<0)return;
  const near=K(t,[[0,0],[.16,1],[.36,1],[.5,0],[1,0]]),back=K(t,[[0,0],[.36,0],[.54,1],[.68,0],[1,0]]),go=K(t,[[0,0],[.54,0],[.68,1],[1,.9]]),pull=K(t,[[0,0],[.2,0],[.33,1],[1,1]]),gone=K(t,[[0,1],[.16,0],[.3,0],[.44,1],[1,1]]);
  g.position.x-=near*.07;g.position.y+=near*.045+back*.11-go*.16;g.position.z+=near*-.02+back*.15-go*.30;g.rotation.x+=back*.7-go*.95;g.rotation.y+=near*.25;
  L.position.x-=pull*.10+gone*.18;L.position.y-=pull*.02+gone*.30;L.position.z+=gone*.05;v.tg.position.x=-pull*.10;v.tg.position.y=-pull*.02}
function throwFrag(){cam.getWorldDirection(fwd);const d=gunDef('frag'),g=new THREE.Group();for(const[m,q]of d.gb){const o=new THREE.Mesh(q,GM[m]);o.castShadow=Q.shadow>1;g.add(o)}scene.add(g);const v=fwd.clone().multiplyScalar(15);v.y+=3.4;v.x+=P.v.x*.5;v.z+=P.v.z*.5;
  const p=cam.position.clone().addScaledVector(fwd,.35);GRNS.push({g,p,v,t:2.6,r:V3(rnd(6,11),rnd(-4,4),rnd(-5,5)),n:0});g.position.copy(p);
  // qolu ayrılıb yana uçur
  if(d.gc[0]){const o=new THREE.Mesh(d.gc[0][1],GM.frag);scene.add(o);const s=V3().crossVectors(fwd,V3(0,1,0)).multiplyScalar(1.6);GRNS.push({g:o,lv:1,p:p.clone(),v:s.add(v.clone().multiplyScalar(.35)),t:2.5,r:V3(14,9,5),n:0})}
  P.ammo.frag.m--;sound('swing',null,.5);HUD.dirty=1}
const _fd=V3();
function frgUpd(dt){tkUpd(dt);for(let i=GRNS.length-1;i>=0;i--){const b=GRNS[i];b.t-=dt;if(b.t<=0){scene.remove(b.g);GRNS.splice(i,1);if(!b.lv)fragBoom(b.p);continue}
    // kiçik addımlarla: sürətli qumbara nazik divardan keçməsin
    const n=Math.min(6,Math.ceil(b.v.length()*dt/.18)||1),h=dt/n;if(!b.st)for(let k=0;k<n;k++){b.v.y-=12*h;const sp=b.v.length();if(sp<.01)continue;_fd.copy(b.v).multiplyScalar(1/sp);const w=raycast(b.p,_fd,sp*h+.05),gy=groundY(b.p.x,b.p.z,b.p.y+.05),z=b.lv?null:hitZ(b.p,_fd,sp*h+.05);let nn=null;
      if(z){b.v.multiplyScalar(-.18);b.v.y=.5}else if(w&&w.n)nn=w.n;
      if(nn){const d=b.v.dot(nn);if(d<0){b.v.addScaledVector(nn,-1.38*d);frgHit(b,-d)}}else b.p.addScaledVector(b.v,h);
      if(b.p.y<gy+.034){b.p.y=gy+.034;if(b.v.y<0){const d=-b.v.y;b.v.y=d>1.1?d*.36:0;b.v.x*=.72;b.v.z*=.72;b.r.multiplyScalar(.7);if(d>1.1)frgHit(b,d);else if(Math.hypot(b.v.x,b.v.z)<.25)b.st=1;else{b.v.x*=1-4*h;b.v.z*=1-4*h}}}}
    b.g.position.copy(b.p);if(!b.st){b.g.rotation.x+=b.r.x*dt;b.g.rotation.y+=b.r.y*dt;b.g.rotation.z+=b.r.z*dt}}
  for(let i=SCO.length-1;i>=0;i--){const s=SCO[i];s.t-=dt;s.l.i=170*clamp(s.t/.24)**2;if(s.t<=0){LIGHTS.splice(LIGHTS.indexOf(s.l),1);SCO.splice(i,1)}}}
function frgHit(b,s){if(b.lv){if(!b.n++)sound('shell',b.p,.35);return}if(b.n++<5)sound('clang',b.p,clamp(s/9,.08,.5),{rate:1.9});G.noise=Math.max(G.noise,5)}
const FRF={};
function fragBoom(p){const o=V3(p.x,p.y+.35,p.z),D=o.distanceTo(cam.position),kq=Q.partK;
  FRF.f??={c:[2.3,.78,.13],c1:[.55,.06,.01],s0:.55,s1:1.9,a:.9,g:-1.6,dr:5,fp:1.1,r:2};FRF.s??={c:[.022,.020,.018],c1:[.075,.070,.066],s0:.9,s1:3.8,a:.95,g:-.5,dr:2.4,fi:.05,fp:.9,r:.5};FRF.d??={c:[.24,.21,.17],s0:.3,s1:1.5,a:.5,g:1.2,dr:3.2,r:.6};FRF.k??={c:[5,2.8,1],s0:.055,s1:.012,a:1,g:7,dr:.6};
  const n=k=>Math.max(4,k*kq|0),R=(a,b)=>rnd(a,b);
  for(let i=0;i<n(13);i++){const a=R(0,6.28),s=R(1,8);FX.A.add(o.x+R(-.2,.2),o.y+R(-.1,.3),o.z+R(-.2,.2),Math.cos(a)*s,R(.5,5.5),Math.sin(a)*s,R(.14,.40),FRF.f)}
  for(let i=0;i<n(46);i++){const a=R(0,6.28),s=R(5,17);FX.A.add(o.x,o.y,o.z,Math.cos(a)*s,R(.5,10),Math.sin(a)*s,R(.25,.8),FRF.k)}
  for(let i=0;i<n(26);i++){const a=R(0,6.28),s=R(.4,3.4);FX.N.add(o.x+R(-.4,.4),o.y+R(0,.6),o.z+R(-.4,.4),Math.cos(a)*s,R(.6,3),Math.sin(a)*s,R(1.6,3.4),FRF.s)}
  for(let i=0;i<n(20);i++){const a=R(0,6.28),s=R(4,9);FX.N.add(o.x,p.y+.1,o.z,Math.cos(a)*s,R(.3,2.6),Math.sin(a)*s,R(.5,1.2),FRF.d)}
  // qəlpələr: ətrafdakı səthlərdə izlər
  for(let i=0;i<8;i++){const a=(i+rnd())/8*6.283;_fd.set(Math.cos(a),R(-.15,.45),Math.sin(a)).normalize();const w=raycast(o,_fd,7);if(w&&w.n)FX.impact(V3().copy(o).addScaledVector(_fd,w.t),w.n.clone())}
  scorch(p);FX.mflash(o.x,o.y+.4,o.z,46);const l={p:V3(o.x,o.y+.8,o.z),col:new THREE.Color(0xffa050),i:170,d:22,k:1};LIGHTS.push(l);SCO.push({l,t:.24});
  sound('gren',p,2.6,{ref:9,max:160});G.noise=Math.max(G.noise,46);
  if(D<16){P.shake=Math.max(P.shake,1.5*(1-D/16));buzz(D<8?[70,30,50]:40)}
  let kl=0;for(const q of Z.slice()){if(q.dead)continue;const c=V3(q.p.x,q.p.y+q.T.h*.5,q.p.z),d=c.distanceTo(o);if(d>8.5||!(los(o,c)||los(o,V3(c.x,q.p.y+q.T.h*.9,c.z))))continue;
    const f=clamp((8.5-d)/4.5),dir=c.sub(o).setY(.15).normalize(),hv=q.boss||q.t==='bru';hurtZ(q,(hv?430:420)*(d<4?1:f*f),dir,0,P);if(q.dead)kl++;else if(!hv)q.stag=Math.max(q.stag,.9)}
  if(!P.down&&!P.drv){const c=V3(P.p.x,P.p.y+.9,P.p.z),d=c.distanceTo(o);if(d<5.5&&(los(o,c)||los(o,cam.position)))G.hurt(P,125*(1-d/5.5),null)}
  return kl}
// yerdə yanıq ləkəsi
function scorch(p){const M=FRV.m??=(()=>{const t=canvasTex(128,128,g=>{for(let i=0;i<70;i++){const a=Math.random()*6.28,r=Math.random()*40,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=8+Math.random()*16,q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,'rgba(6,5,4,.62)');q.addColorStop(1,'rgba(8,7,6,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}}),m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),g=new THREE.PlaneGeometry(3,3);g.rotateX(-HPI);return[0,1,2,3,4,5].map(()=>{const q=new THREE.Mesh(g,m);q.visible=false;q.receiveShadow=true;scene.add(q);return q})})();
  const y=groundY(p.x,p.z,p.y+.2);if(p.y-y>.8)return;const q=M[FRV.i++%6];q.position.set(p.x,y+.02,p.z);q.rotation.y=rnd(6.28);q.visible=true}
{const o=updThrown;updThrown=dt=>{o(dt);frgUpd(dt)}}
{const o=clearWorld;clearWorld=()=>{for(const b of GRNS)scene.remove(b.g);GRNS.length=0;for(const s of SCO){const i=LIGHTS.indexOf(s.l);if(i>=0)LIGHTS.splice(i,1)}SCO.length=0;TKB.t=-1;for(const q of FRV.m||[])q.visible=false;o()}}
