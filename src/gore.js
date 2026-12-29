// =====================================================================
//  QAN: ballistik damcılar və iş geyimli yoluxmuşun qan sıçraması (bədən bütöv qalır)
// =====================================================================
const GORE={C:[],ci:0},BOOM='z7';
function initGore(){const geo=(s,d)=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+s*Math.sin(x*4.1+y*2.3)*Math.cos(z*3.7+y*3.1);p.setXYZ(i,x*n,y*n*.8,z*n)}const n=g.attributes.normal;for(let i=0;i<p.count;i++){_a.fromBufferAttribute(p,i).normalize();n.setXYZ(i,_a.x,_a.y,_a.z)}return g};
  const mt=()=>new THREE.MeshStandardMaterial({color:0x3a0706,roughness:.36,metalness:0});
  const N=GORE.N=110,I_=GORE.I=new THREE.InstancedMesh(geo(.45,1),mt(),N);I_.frustumCulled=false;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<N;i++){I_.setMatrixAt(i,z);GORE.C.push({p:V3(),v:V3(),r:V3(),w:V3(),l:0,s:0,hz:null})}scene.add(I_)}
function chunk(p,v,s,l,hz){const c=GORE.C[GORE.ci=(GORE.ci+1)%GORE.N];c.p.copy(p);c.v.copy(v);c.r.set(rnd(6),rnd(6),rnd(6));c.w.set(rnd(-14,14),rnd(-14,14),rnd(-14,14));c.s=s;c.l=l;c.hz=hz||null;c.dn=false}
const gqq=new THREE.Quaternion(),gpp=V3(),gvv=V3(),gss=V3();
// iş geyimli yoluxmuş öləndə qan sıçradır: damcılar ballistik uçur, oyunçuya düşən hər damcı canını azaldır
function boomZ(q){const x=q.p.x,z=q.p.z,y=q.p.y+q.T.h*.55,O=V3(x,y,z),hz=los(O,cam.position)?{q,sum:0}:null;
  for(let i=0;i<46;i++){const a=(i+rnd())/46*6.283,s=rnd(2.2,6.4);chunk(gpp.set(x,y+rnd(-.3,.4),z),gvv.set(Math.cos(a)*s,rnd(.4,4.6),Math.sin(a)*s),rnd(.014,.032),2.5,hz||undefined)}
  FX.gore(x,y,z);FX.mflash(x,y,z,12);sound('burst',q.p,1.7,{ref:7});G.noise=Math.max(G.noise,22);const D=O.distanceTo(cam.position);if(D<9)P.shake=Math.max(P.shake,.9*(1-D/9));FX.pool(x,z,q.p.y,2.4);for(let i=0;i<4;i++)FX.pool(x+rnd(-1.8,1.8),z+rnd(-1.8,1.8),q.p.y,.9)}
const GDMG=8,GCAP=44;
function updGore(dt){const m=_gm,I_=GORE.I;let any=false;
  for(let i=0;i<GORE.N;i++){const c=GORE.C[i];if(c.l<=0)continue;any=true;c.l-=dt;if(!c.dn){c.v.y-=9.8*dt;c.p.addScaledVector(c.v,dt);c.r.addScaledVector(c.w,dt);
      if(c.hz&&G.mode==='play'){const dx=c.p.x-P.p.x,dz=c.p.z-P.p.z,dy=c.p.y-P.p.y;if(dx*dx+dz*dz<.17&&dy>0&&dy<(P.crouch||P.down?1.2:1.75)){bloodOn(c.hz);c.l=0}}
      const g=groundY(c.p.x,c.p.z,c.p.y-.3)+c.s*.5;if(c.l>0&&c.p.y<g){c.p.y=g;c.dn=true;c.hz&&Math.random()<.3&&FX.pool(c.p.x,c.p.z,c.p.y,.28);if(c.s<.033)c.l=Math.min(c.l,.4)}}
    const k=c.l<=0?0:c.s*Math.min(1,c.l*2.5);gqq.setFromEuler(_ge.set(c.r.x,c.r.y,c.r.z));m.compose(c.p,gqq,gss.set(k,c.dn?k*.6:k,k));I_.setMatrixAt(i,m)}
  if(any)I_.instanceMatrix.needsUpdate=true;}
const _gm=new THREE.Matrix4(),_ge=new THREE.Euler();
function bloodOn(h){if(P.down||G.safe>G.time)return;if(h.sum<GCAP){const d=Math.min(GDMG,GCAP-h.sum);if(!h.sum){HUD.note('Yoluxmuş qan üstünə sıçradı!');sound('hurt',null,.5);P.shake=Math.max(P.shake,.5)}h.sum+=d;G.hurt(P,d,null,true);HUD.dmg(h.q,d*2)}HUD.splat();sound('hit',null,.45)}
function clearGore(){const z=_gm.makeScale(0,0,0);GORE.C.forEach((c,i)=>{c.l=0;GORE.I.setMatrixAt(i,z)});GORE.I.instanceMatrix.needsUpdate=true}
