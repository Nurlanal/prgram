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
// ---------- BAŞ YARASI: güllə dəyən tərəf çökür, qalan tərəf yerində qalır (baş qopmur) ----------
// yara məlumatı skeletin əlavə "sümüyündə" daşınır (hər zombi üçün ayrı, material ortaq qalır): sütun 0/2 — mərkəz+radius, 1/3 — istiqamət
const HW={D:new Map()};
function headDim(k){let d=HW.D.get(k);if(d)return d;const h=k.bones.indexOf('head'),g=k.lods[0].attributes,J=k.J[h],X=[],Y=[],Z_=[];for(let i=0;i<g.position.count;i++){let w=0;for(let j=0;j<4;j++)if(g.skinIndex.getComponent(i,j)===h)w+=g.skinWeight.getComponent(i,j);if(w>.6&&g.position.getY(i)>J[1]+.03){X.push(g.position.getX(i));Y.push(g.position.getY(i));Z_.push(g.position.getZ(i))}}
  const q=(a,u)=>{a.sort((x,y)=>x-y);return a[Math.min(a.length-1,a.length*u|0)]},m=a=>[(q(a,.03)+q(a,.97))/2,(q(a,.97)-q(a,.03))/2],x=m(X),y=m(Y),z=m(Z_);d={c:V3(x[0],y[0],z[0]),h:V3(x[1],y[1],z[1]),r:clamp(x[1],.06,.13)};HW.D.set(k,d);return d}
function headMat(m,n){const o=m.onBeforeCompile,ck=m.customProgramCacheKey;m.onBeforeCompile=function(s,r){o&&o.call(this,s,r);s.uniforms.uHN=U.noise;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
flat varying vec4 vW0;flat varying vec4 vW1;flat varying vec4 vW2;varying vec3 vWP;varying float vAr;
float wJag(vec3 p){return .86+.16*sin(p.x*91.+p.y*57.)*sin(p.z*83.-p.y*71.)+.10*sin(p.y*143.+p.x*39.);}
void wCut(inout vec3 t,vec3 p,vec4 W,vec3 n){if(W.w<=0.)return;vec3 d=p-W.xyz;float R=W.w*wJag(p),a=dot(d,n);vec3 l=d-n*a;float q=R*R-dot(l,l);if(q<=0.)return;float h=-.72*sqrt(q);if(a>h&&a<R*1.6)t=W.xyz+l+n*h;}
// qol: dirsəkdən .2 aşağı kəsilir, qalan ucdan sümük qırığı çıxır; E.w — kəsik yeri (0: qol bütövdür), U — dirsəkdən biləyə
float wArm(inout vec3 t,vec3 p,vec4 E,vec3 U,float b){if(E.w<=0.)return -1.;float w=0.;for(int i=0;i<4;i++)if(abs(skinIndex[i]-b)<.6||abs(skinIndex[i]-b-1.)<.6)w+=skinWeight[i];if(w<.35)return -1.;
float L=length(U);vec3 u=U/L,d=p-E.xyz;float a=dot(d,u)/L,c=E.w+(wJag(p*1.7)-.9)*.35;if(a>c){vec3 l=d-u*a*L;float k=min((a-c)*1.6,1.);t=E.xyz+u*L*(c+.26*k*k)+l*mix(.8,.2,smoothstep(0.,.2,a-c))*min(1.,.075/max(length(l),.001));}return a-c;}
void wNrm(inout vec3 o,vec3 p,vec4 W,vec3 n){if(W.w<=0.)return;vec3 t=p;wCut(t,p,W,n);if(t!=p)o=normalize(W.xyz+n*W.w*.35-t);}`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
mat4 wM=getBoneMatrix(${n}.);wNrm(objectNormal,position,wM[0],wM[1].xyz);wNrm(objectNormal,position,wM[2],wM[3].xyz);mat4 wB=getBoneMatrix(${n+1}.),wA=getBoneMatrix(${n+2}.);wNrm(objectNormal,position,wB[0],wB[1].xyz);`).replace('#include <begin_vertex>',`#include <begin_vertex>
vW0=wM[0];vW1=wM[2];vWP=position;vW2=wB[0];wCut(transformed,position,wB[0],wB[1].xyz);vAr=max(wArm(transformed,position,wA[0],wA[1].xyz,8.),wArm(transformed,position,wA[2],wA[3].xyz,12.));wCut(transformed,position,wM[0],wM[1].xyz);wCut(transformed,position,wM[2],wM[3].xyz);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
flat varying vec4 vW0;flat varying vec4 vW1;flat varying vec4 vW2;varying vec3 vWP;varying float vAr;uniform sampler2D uHN;float wK=0.,wN=0.;`).replace('#include <map_fragment>',`#include <map_fragment>
if(vW0.w>0.||vW2.w>0.||vAr>-.9){float n1=texture2D(uHN,vWP.xy*5.+vWP.z*3.).g,n2=texture2D(uHN,vWP.zy*17.+vWP.x*9.).g;wN=n2;float e=9.;if(vW0.w>0.)e=length(vWP-vW0.xyz)/vW0.w;if(vW2.w>0.)e=min(e,length(vWP-vW2.xyz)/vW2.w);if(vAr>-.9)e=min(e,vAr>0.?.72-min(vAr,.3)*.4:1.-vAr*1.4);if(vW1.w>0.)e=min(e,length(vWP-vW1.xyz)/vW1.w);e+=(n1-.5)*.34;
wK=1.-smoothstep(.93,.99,e);float sp=(1.-smoothstep(.98,1.55,e+(n2-.5)*.5))*.7;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.008,.006),sp);
vec3 fl=mix(vec3(.06,.004,.004),vec3(.135,.011,.009),n2);fl=mix(fl,vec3(.022,.002,.002),smoothstep(.62,.2,e)*.75);float bn=smoothstep(.74,.80,e)*(1.-smoothstep(.90,.95,e))*smoothstep(.35,.6,n1+n2*.4);fl=mix(fl,vec3(.25,.18,.12)*(.5+.6*n2),bn*.85);
if(vAr>.12)fl=mix(fl,vec3(.27,.20,.13)*(.45+.7*n2),smoothstep(.12,.3,vAr)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,fl,wK);if(wK>.5)diffuseColor.a=1.;if(vAr>.40+n2*.22)diffuseColor.a=0.;}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.28+.3*wN,wK);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-wK;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(wK>.01){vec3 wf=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(wf,vViewPosition)<0.)wf=-wf;vec3 nb=normalize(mix(wf,nonPerturbedNormal,.6)+(vec3(wN,texture2D(uHN,vWP.yx*23.).g,wN)-.5)*.75);normal=normalize(mix(normal,nb,wK));}`)};
  m.customProgramCacheKey=function(){return(ck?ck.call(this):'')+'hw'+n};m.needsUpdate=true}
function headRig(r){const s=r.mesh.skeleton,W=[0,1,2].map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;b.matrixWorld.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);s.bones.push(b);s.boneInverses.push(new THREE.Matrix4());return b.matrixWorld.elements});s.boneMatrices=new Float32Array(s.bones.length*16);if(s.boneTexture){s.boneTexture.dispose();s.boneTexture=null}[r.wd,r.wb,r.wa]=W}
const hwq=new THREE.Quaternion(),hwd=V3(),hwn=V3(),hwc=V3();
function headHit(q,dir){const r=q.r,D=headDim(r.k),W=r.wd;if(!W||q.wt>G.time)return;q.wt=G.time+.09;const n=q.wn=(q.wn||0)+1;if(n>3)return;
  if(n===1){r.B.head.getWorldQuaternion(hwq).invert();hwd.copy(dir).applyQuaternion(hwq);q.ws=Math.abs(hwd.x)>.45?-Math.sign(hwd.x):Math.random()<.5?1:-1;hwn.set(q.ws*.88,rnd(.3,.62),clamp(-hwd.z,-1,1)*rnd(.25,.5)).normalize();W[4]=hwn.x;W[5]=hwn.y;W[6]=hwn.z}
  else if(n===3){hwn.set(W[4]*.75,-.12,Math.sign(W[6]||1)*.75).normalize();W[12]=hwn.x;W[13]=hwn.y;W[14]=hwn.z}
  const o=n===3?8:0;hwc.copy(D.h).multiply(hwn.set(W[o+4],W[o+5],W[o+6])).add(D.c);W[o]=hwc.x;W[o+1]=hwc.y;W[o+2]=hwc.z;W[o+3]=D.r*(n===1?.92:n===2?0:.55);if(n===2){W[0]-=W[4]*D.r*.08;W[1]-=W[5]*D.r*.08;W[2]-=W[6]*D.r*.08}W[3]=D.r*(n===1?.92:1.08);
  hwn.set(W[4],W[5],W[6]).applyQuaternion(r.B.head.getWorldQuaternion(hwq));bonePos(r.B.head,hwc);hwc.y+=.09;hwc.addScaledVector(hwn,.08);const N=Math.round((n===1?9:6)*Q.partK)+2;for(let i=0;i<N;i++)chunk(hwc,gvv.set(hwn.x*rnd(.6,2.6)+dir.x*rnd(0,2)+rnd(-.7,.7),rnd(.6,2.8),hwn.z*rnd(.6,2.6)+dir.z*rnd(0,2)+rnd(-.7,.7)),rnd(.004,.012),1.4);
  FX.blood(hwc.x,hwc.y,hwc.z,n===1?16:9,dir);if(n===1)sound('head',q.p,.8)}
// gövdə: qarın nahiyəsinə dəyən güllə məhz dəydiyi yeri dağıdır; hər növbəti güllə oyuğu böyüdür
function bellyHit(q,dir){const r=q.r,K=r.k,W=r.wb;if(!W||!q.ip||q.bt>G.time)return;if(W[3]>0){q.bt=G.time+.09;const D=headDim(K).r;if(W[3]<D*1.35){W[3]*=1.22;for(let i=0;i<3;i++)W[i]-=W[4+i]*D*.06}hwc.copy(q.ip);wSpray(hwc,dir,5);return}
  let T=HW.T??=new Map(),I=T.get(K);if(!I){const g=K.lods[0].attributes;I=[];for(let i=0;i<g.position.count;i++){let w=0;for(let j=0;j<4;j++)if(g.skinIndex.getComponent(i,j)<3)w+=g.skinWeight.getComponent(i,j);if(w>.6)I.push(i)}T.set(K,I)}
  const s=r.mesh.skeleton;hwm.multiplyMatrices(s.bones[1].matrixWorld,s.boneInverses[1]).invert();hwc.copy(q.ip).applyMatrix4(hwm);hwd.copy(dir).transformDirection(hwm);
  const y0=K.J[0][1]-.07,y1=lerp(K.J[0][1],K.J[3][1],.66);let b=-1,bs=-1e9;const P_=K.lods[0].attributes.position;for(const i of I){hwn.fromBufferAttribute(P_,i).sub(hwc);const a=hwn.dot(hwd),l=Math.sqrt(Math.max(0,hwn.lengthSq()-a*a)),v=-a-l*5;if(v>bs){bs=v;b=i}}if(b<0)return;hwc.fromBufferAttribute(P_,b);if(hwc.y<y0||hwc.y>y1)return;
  q.bt=G.time+.09;hwd.y*=.3;hwd.normalize();W[0]=hwc.x;W[1]=hwc.y;W[2]=hwc.z;W[3]=headDim(K).r*.85;W[4]=-hwd.x;W[5]=-hwd.y;W[6]=-hwd.z;wSpray(hwc.copy(q.ip),dir,11);sound('head',q.p,.7,{rate:.85})}
// qol: hansı qola dəyibsə, dirsəkdən aşağısı parçalanır
function armHit(q,dir,R){const r=q.r,K=r.k,W=r.wa,o=R?8:0,e=R?12:8;if(!W||W[o+3]>0)return;const E=K.J[e],H=K.J[e+1];for(let i=0;i<3;i++){W[o+i]=E[i];W[o+4+i]=H[i]-E[i]}W[o+3]=.2;
  const S=R?'R':'L';bonePos(r.B['lowerarm.'+S],hwn);bonePos(r.B['wrist.'+S],hwd);for(let k=0;k<4;k++)wSpray(hwc.lerpVectors(hwn,hwd,.25+k*.3),dir,k?3:5,k?.016:.012);sound('head',q.p,.85,{rate:1.15})}
function wSpray(c,dir,n,s=.012){n=Math.round(n*Q.partK)+1;for(let i=0;i<n;i++)chunk(c,gvv.set(dir.x*rnd(-1.2,2)+rnd(-1.1,1.1),rnd(.3,2.6),dir.z*rnd(-1.2,2)+rnd(-1.1,1.1)),rnd(.004,s),1.4);FX.blood(c.x,c.y,c.z,n+3,dir)}
const hwm=new THREE.Matrix4();
function wound(q,dir,part){part===1?headHit(q,dir):part===0?bellyHit(q,dir):part>2&&armHit(q,dir,part===4)}
const headClear=r=>{for(const k of['wd','wb','wa'])if(r[k])r[k].fill(0)};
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
