// =====================================================================
//  PARÇALANMA: qopan əzalar (öz modelindən), ət parçaları, qan damcıları,
//  iş geyimli yoluxmuşun partlayışı
// =====================================================================
const GORE={L:[],li:0,C:[],ci:0},GLB={head:'head','arm.L':'upperarm.L','arm.R':'upperarm.R','leg.L':'upperleg.L','leg.R':'upperleg.R'},LIMBS=Object.keys(GLB),BOOM='z7';
// hər model üçün əzaların üçbucaqlarını sümük çəkisinə görə ayır (atributlar ortaqdır)
function cutKit(k){const nm=k.bones.map(n=>n.replace('01','').replace('1-1','')),own=nm.map((_,i)=>{for(let j=i;j>=0;j=k.par[j])for(const l in GLB)if(nm[j]===GLB[l])return l;return'torso'});
  const g=k.lods[0],ix=g.index.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,ps=g.attributes.position.array,vo=i=>{let b=0,w=-1;for(let e=0;e<4;e++)if(sw[i*4+e]>w){w=sw[i*4+e];b=si[i*4+e]}return own[b]},A={};
  for(let t=0;t<ix.length;t+=3){const a=vo(ix[t]),b=vo(ix[t+1]),c=vo(ix[t+2]),o=a===b||a===c?a:b===c?b:a;(A[o]||=[]).push(ix[t],ix[t+1],ix[t+2])}
  k.cut={};for(const l in A){const G_=new THREE.BufferGeometry();for(const n of['position','uv','normal'])G_.setAttribute(n,g.attributes[n]);G_.setIndex(new THREE.BufferAttribute(new Uint16Array(A[l]),1));const c=V3();for(const i of A[l]){c.x+=ps[i*3];c.y+=ps[i*3+1];c.z+=ps[i*3+2]}c.multiplyScalar(1/A[l].length);G_.boundingSphere=new THREE.Sphere(c.clone(),.8);
    const bi=l==='torso'?0:nm.indexOf(GLB[l]),J=V3(...k.J[bi]);k.cut[l]={g:G_,c,o:c.clone().sub(J),ax:l==='torso'?V3(0,1,0):c.clone().sub(J).normalize(),b:l==='torso'?'spine':GLB[l],r:l==='torso'?.13:l==='head'?.1:.055}}
  k.cut.torso&&(k.cut.torso.o=k.cut.torso.c.clone().sub(V3(...k.J[nm.indexOf('spine')])));
  k.gm=k.mat.clone()}
function initGore(){const ks=Object.keys(KIT).filter(k=>/^(z|scr|crw)/.test(k));for(const k of ks)cutKit(KIT[k]);
  for(let i=0;i<Math.max(ks.length,16);i++){const k=KIT[ks[i%ks.length]],g=new THREE.Group(),m=new THREE.Mesh(k.cut.head.g,k.gm);g.add(m);g.visible=false;scene.add(g);GORE.L.push({g,m,v:V3(),w:V3(),l:0,rest:0})}
  const geo=(s,d)=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+s*Math.sin(x*4.1+y*2.3)*Math.cos(z*3.7+y*3.1);p.setXYZ(i,x*n,y*n*.8,z*n)}const n=g.attributes.normal;for(let i=0;i<p.count;i++){_a.fromBufferAttribute(p,i).normalize();n.setXYZ(i,_a.x,_a.y,_a.z)}return g};
  const mt=()=>new THREE.MeshStandardMaterial({color:0x3a0706,roughness:.36,metalness:0});
  GORE.st=geo(.3,2);GORE.sm=mt();{const s=new THREE.Mesh(GORE.st,GORE.sm);s.visible=false;scene.add(s)}
  const N=GORE.N=110,I_=GORE.I=new THREE.InstancedMesh(geo(.45,1),mt(),N);I_.frustumCulled=false;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<N;i++){I_.setMatrixAt(i,z);GORE.C.push({p:V3(),v:V3(),r:V3(),w:V3(),l:0,s:0,hz:null})}scene.add(I_)}
function chunk(p,v,s,l,hz){const c=GORE.C[GORE.ci=(GORE.ci+1)%GORE.N];c.p.copy(p);c.v.copy(v);c.r.set(rnd(6),rnd(6),rnd(6));c.w.set(rnd(-14,14),rnd(-14,14),rnd(-14,14));c.s=s;c.l=l;c.hz=hz||null;c.dn=false}
const gqq=new THREE.Quaternion(),gq2=new THREE.Quaternion(),gpp=V3(),gvv=V3(),gss=V3();
function limbFly(q,l,vx,vy,vz){const c=q.r.k.cut&&q.r.k.cut[l];if(!c)return;const o=GORE.L[GORE.li=(GORE.li+1)%GORE.L.length],b=q.r.B[c.b],s=q.r.root.scale.x;b.updateWorldMatrix(true,false);b.matrixWorld.decompose(gpp,gqq,gss);
  o.g.position.copy(c.o).multiplyScalar(s).applyQuaternion(gqq).add(gpp);o.g.quaternion.copy(gqq);o.g.scale.setScalar(s);o.m.geometry=c.g;o.m.material=q.r.k.gm;o.m.position.copy(c.c).negate();o.ax=c.ax;o.r=c.r;o.g.visible=true;o.v.set(vx,vy,vz);o.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();o.sp=rnd(5,13);o.l=11;o.rest=0;o.tr=.7}
const stumpR={head:.062,'arm.L':.058,'arm.R':.058,'leg.L':.088,'leg.R':.088};
function sever(q,l,dir,pw=1){q.cut||=[];if(q.gone||q.cut.includes(l)||!q.r.k.cut?.[l])return;const b=q.r.B[GLB[l]],sd=l.endsWith('L')?1:l.endsWith('R')?-1:0;if(b.scale.x<.5)return;bonePos(b,gvv);const x=gvv.x,y=gvv.y,z=gvv.z,c=Math.cos(q.yaw)*sd,s=-Math.sin(q.yaw)*sd,dx=dir?dir.x:0,dz=dir?dir.z:0;
  limbFly(q,l,dx*2.6*pw+c*1.5+rnd(-.7,.7),rnd(1.6,3.6)*pw,dz*2.6*pw+s*1.5+rnd(-.7,.7));q.cut.push(l);PROF.cut=(PROF.cut||0)+1;if(PROF.cut>=30)ach('tear');b.scale.setScalar(.001);
  const m=new THREE.Mesh(GORE.st,GORE.sm);m.position.copy(b.position);m.scale.setScalar(stumpR[l]);b.parent.add(m);(q.stp||=[]).push(m);(q.jet||=[]).push(m);q.jt=1.5;
  FX.blood(x,y,z,16,dir);for(let i=0;i<4;i++)chunk(gpp.set(x,y,z),gvv.set(dx*2+rnd(-1.6,1.6),rnd(.8,3.2),dz*2+rnd(-1.6,1.6)),rnd(.018,.04),rnd(4,7))}
// ağır silah: məsafə yaxın olduqca daha çox əza qopur
function tear(q,D,dir,part){if(q.gone||q.am||q.t==='bru')return;const n=D<4?rnd()<.5?4:3:D<9?2:1,first=part===1?'head':part===2?pick(['leg.L','leg.R']):pick(['arm.L','arm.R','arm.L','arm.R','head']);const L=[first,...LIMBS.filter(l=>l!==first).sort(()=>Math.random()-.5)].slice(0,q.dead?n:1);
  if(!q.dead){sever(q,pick(['arm.L','arm.R']),dir,.8);sound('head',q.p,.8);return}
  for(const l of L)sever(q,l,dir,D<4?1.25:.9);sound('burst',q.p,D<4?.9:.6,{rate:1.35});if(D<4)for(let i=0;i<8;i++)chunk(gpp.set(q.p.x,q.p.y+q.T.h*.6,q.p.z),gvv.set((dir?dir.x*3:0)+rnd(-2,2),rnd(1,4),(dir?dir.z*3:0)+rnd(-2,2)),rnd(.025,.06),rnd(5,8))}
// iş geyimli yoluxmuş: partlayır, qan damcıları ballistik uçur; oyunçuya düşən hər damcı canını azaldır
function boomZ(q){const x=q.p.x,z=q.p.z,y=q.p.y+q.T.h*.55;for(const l of['torso',...LIMBS]){if(q.cut&&q.cut.includes(l))continue;const a=rnd(6.28),s=l==='torso'?1.4:rnd(2.5,5);limbFly(q,l,Math.cos(a)*s,l==='torso'?2.6:rnd(2.5,5.5),Math.sin(a)*s)}
  q.gone=true;q.r.root.visible=false;const O=V3(x,y,z),hz=los(O,cam.position)?{q,sum:0}:null;
  for(let i=0;i<18;i++){const a=rnd(6.28),s=rnd(1,5);chunk(gpp.set(x+rnd(-.15,.15),y+rnd(-.4,.4),z+rnd(-.15,.15)),gvv.set(Math.cos(a)*s,rnd(1,6),Math.sin(a)*s),rnd(.03,.08),rnd(6,10))}
  for(let i=0;i<46;i++){const a=(i+rnd())/46*6.283,s=rnd(2.2,6.4);chunk(gpp.set(x,y+rnd(-.3,.4),z),gvv.set(Math.cos(a)*s,rnd(.4,4.6),Math.sin(a)*s),rnd(.014,.032),2.5,hz||undefined)}
  FX.gore(x,y,z);FX.mflash(x,y,z,12);sound('burst',q.p,1.7,{ref:7});G.noise=Math.max(G.noise,22);const D=O.distanceTo(cam.position);if(D<9)P.shake=Math.max(P.shake,.9*(1-D/9));FX.pool(x,z,q.p.y,2.4);for(let i=0;i<4;i++)FX.pool(x+rnd(-1.8,1.8),z+rnd(-1.8,1.8),q.p.y,.9)}
const GDMG=8,GCAP=44;
function updGore(dt){const m=_gm,I_=GORE.I;let any=false;
  for(const o of GORE.L){if(o.l<=0)continue;o.l-=dt;if(o.l<=0){o.g.visible=false;continue}const p=o.g.position;if(o.l<1){p.y-=dt*.22;continue}if(o.rest>1)continue;
    if(o.rest>0){o.rest+=dt;gvv.copy(o.ax).applyQuaternion(o.g.quaternion);gss.set(gvv.x,0,gvv.z);if(gss.lengthSq()<.01)gss.set(1,0,0);gss.normalize();gqq.setFromUnitVectors(gvv,gss).multiply(o.g.quaternion);o.g.quaternion.slerp(gqq,Math.min(1,dt*9));p.y+=(groundY(p.x,p.z)+o.r-p.y)*Math.min(1,dt*12);continue}
    o.v.y-=9.8*dt;const sp=Math.hypot(o.v.x,o.v.z);if(sp>.2){gvv.set(o.v.x/sp,0,o.v.z/sp);const h=raycast(p,gvv,sp*dt+.18);if(h){const d=o.v.x*h.n.x+o.v.z*h.n.z;if(d<0){o.v.x-=1.4*d*h.n.x;o.v.z-=1.4*d*h.n.z;o.v.x*=.5;o.v.z*=.5}}}
    p.addScaledVector(o.v,dt);gqq.setFromAxisAngle(o.w,o.sp*dt);o.g.quaternion.premultiply(gqq);if((o.tr-=dt)>0&&Math.random()<dt*40*Q.partK)FX.blood(p.x,p.y,p.z,1.2);
    const g=groundY(p.x,p.z)+o.r;if(p.y<g){p.y=g;if(o.v.y<-1.6){o.v.y*=-.28;o.v.x*=.55;o.v.z*=.55;o.sp*=.5;sound('hit',p,.35)}else{o.rest=.01;FX.pool(p.x,p.z,p.y,.5)}}}
  for(let i=0;i<GORE.N;i++){const c=GORE.C[i];if(c.l<=0)continue;any=true;c.l-=dt;if(!c.dn){c.v.y-=9.8*dt;c.p.addScaledVector(c.v,dt);c.r.addScaledVector(c.w,dt);
      if(c.hz&&G.mode==='play'){const dx=c.p.x-P.p.x,dz=c.p.z-P.p.z,dy=c.p.y-P.p.y;if(dx*dx+dz*dz<.17&&dy>0&&dy<(P.crouch||P.down?1.2:1.75)){bloodOn(c.hz);c.l=0}}
      const g=groundY(c.p.x,c.p.z)+c.s*.5;if(c.l>0&&c.p.y<g){c.p.y=g;c.dn=true;c.hz&&Math.random()<.3&&FX.pool(c.p.x,c.p.z,c.p.y,.28);if(c.s<.033)c.l=Math.min(c.l,.4)}}
    const k=c.l<=0?0:c.s*Math.min(1,c.l*2.5);gqq.setFromEuler(_ge.set(c.r.x,c.r.y,c.r.z));m.compose(c.p,gqq,gss.set(k,c.dn?k*.6:k,k));I_.setMatrixAt(i,m)}
  if(any)I_.instanceMatrix.needsUpdate=true;
  for(const q of Z)if(q.jt>0){q.jt-=dt;for(const s of q.jet)if(Math.random()<dt*26*Q.partK*q.jt){s.getWorldPosition(gpp);FX.blood(gpp.x,gpp.y,gpp.z,1.5)}}}
const _gm=new THREE.Matrix4(),_ge=new THREE.Euler();
function bloodOn(h){if(P.down||G.safe>G.time)return;if(h.sum<GCAP){const d=Math.min(GDMG,GCAP-h.sum);if(!h.sum){HUD.note('Yoluxmuş qan üstünə sıçradı!');sound('hurt',null,.5);P.shake=Math.max(P.shake,.5)}h.sum+=d;G.hurt(P,d,null,true);HUD.dmg(h.q,d*2)}HUD.splat();sound('hit',null,.45)}
function ungore(q){if(q.cut){for(const l of q.cut)q.r.B[GLB[l]].scale.setScalar(1);q.cut=null}if(q.stp){for(const s of q.stp)s.removeFromParent();q.stp=q.jet=null;q.jt=0}}
function clearGore(){for(const o of GORE.L){o.l=0;o.g.visible=false}const z=_gm.makeScale(0,0,0);GORE.C.forEach((c,i)=>{c.l=0;GORE.I.setMatrixAt(i,z)});GORE.I.instanceMatrix.needsUpdate=true}
