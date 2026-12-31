// =====================================================================
//  VIEWMODEL: hazır GLB silah və qollar (skeletli), ayrıca kamera və keçid
// =====================================================================
const VMD={gun:null,lod:null,arms:null,cam:new THREE.PerspectiveCamera(60,1.7,.012,12),L:3};
// GLB daxilindəki şəkillər data-URI-yə çevrilir ki, heç bir şəbəkə/blob sorğusu olmasın (tam oflayn)
function glbData(buf){const d=new DataView(buf),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),b0=20+n+8,bin=new Uint8Array(buf,b0,d.getUint32(20+n,true));
  for(const i of j.images||[])if(i.bufferView!==undefined){const v=j.bufferViews[i.bufferView],a=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode.apply(null,a.subarray(k,k+8192));i.uri='data:'+i.mimeType+';base64,'+btoa(s);delete i.bufferView}
  let t=new TextEncoder().encode(JSON.stringify(j));const m=Math.ceil(t.length/4)*4,o=new Uint8Array(28+m+bin.length),w=new DataView(o.buffer);o.fill(32,20,20+m);o.set(t,20);o.set(bin,28+m);w.setUint32(0,0x46546c67,true);w.setUint32(4,2,true);w.setUint32(8,o.length,true);w.setUint32(12,m,true);w.setUint32(16,0x4e4f534a,true);w.setUint32(20+m,bin.length,true);w.setUint32(24+m,0x4e4942,true);return o.buffer}
async function loadGLB(id){const e=$('d-'+id);if(!e)return null;const b=dbuf(id).buffer;const l=new THREE.GLTFLoader();l.register(p=>{p.textureLoader=new THREE.TextureLoader();return{name:'SM_img'}});const g=await l.parseAsync(glbData(b),'');g.scene.updateMatrixWorld(true);return g}
// telefonda yaddaş: "Aşağı" keyfiyyətdə teksturalar yarıya endirilir
function vmTex(m){for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap']){const t=m[k];if(!t||t.userData.ok)continue;t.userData.ok=1;t.anisotropy=Q.aniso;if(Q.post<1&&t.image&&t.image.width>256){const c=document.createElement('canvas');c.width=t.image.width/2;c.height=t.image.height/2;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c;t.needsUpdate=true}}}
function bakeGeo(m){const s=m.geometry,g=new THREE.BufferGeometry();for(const k of['position','normal','uv']){const a=s.attributes[k];if(!a)continue;const n=a.itemSize,f=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let c=0;c<n;c++)f[i*n+c]=a.getComponent(i,c);g.setAttribute(k,new THREE.BufferAttribute(f,n))}g.setIndex(s.index);g.applyMatrix4(m.matrixWorld);return g}
// fırtına fənəri (Whale Development Studios): əl fənəri modeli, içində titrək alov
async function loadLan(){const g=await loadGLB('lan').catch(()=>null);if(!g)return;VMD.lan=[];g.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;vmTex(m);if(m.name==='lan_glass'){m.color.set(0xffb866);m.emissive.set(0xff8a30);m.emissiveIntensity=.55;m.opacity=.30;m.depthWrite=false}else{m.metalness=.45;m.emissive.set(0x8a4a1c);m.emissiveMap=m.map;m.emissiveIntensity=.55}const q=bakeGeo(o);q.computeBoundingBox();q.translate(0,q.boundingBox.min.y<-.1?.371:m.name==='lan'?.214:.089,0);VMD.lan.push([q,m])})}
function lantern(x,y,z,ry=0,s=1){if(!VMD.lan)return false;const r=new THREE.Group();for(const[g,m]of VMD.lan){const q=new THREE.Mesh(g,m);q.castShadow=m.name==='lan'&&Q.shadow>1;q.receiveShadow=m.name==='lan';r.add(q)}const f=new THREE.Mesh(new THREE.SphereGeometry(.0085,8,6),MAT.emWarm);f.position.y=.135;f.scale.y=2.3;r.add(f);r.position.set(x,y,z);r.rotation.y=ry;r.scale.setScalar(s);scene.add(r);return r}
const set=(P,...n)=>{const o={};for(const k of n)if(P[k])(o[P[k][0]]??=[]).push(P[k][1]);return o};
// xidməti tapança (Mateusz Sadek, Poly Haven, CC0): sürgü, maqazin və tətik ayrıca hissələrdir, lülə yerində qalır
async function loadPs(){const g=await loadGLB('ps').catch(e=>{console.warn(e);return null});if(!g)return;const p={};g.scene.traverse(o=>{if(!o.isMesh)return;const k=o.material.name;if(!GM[k]){vmTex(o.material);o.material.aoMapIntensity=.8;GM[k]=o.material}p[o.name]=[k,bakeGeo(o)]});
  GUNS.pistol=()=>({body:set(p,'Body_pistol_a','Body_hammer_a'),slide:set(p,'Slide'),mag:set(p,'Mag'),trig:set(p,'Trigger'),low:set(p,'Low_pistol_a','Low_slide_a','Low_magazine_empty'),muzzle:V3(0,.040,-.172),eject:V3(.012,.048,-.030),grip:V3(0,-.030,.022),fore:V3(-.012,-.05,.012),magP:V3(0,-.075,.030),trigP:V3(0,.0078,-.0412),sight:.0505,slideD:.034,hip:V3(.100,-.115,-.36),adsZ:-.44,lh:'cup'})}
// Remington 870 (tris.blend, CC BY 4.0): qoruyucu və tətik ayrıca hissələrdir
async function loadLt(){const g=await loadGLB('lt').catch(e=>{console.warn(e);return null});if(!g)return;const p={};g.scene.traverse(o=>{if(!o.isMesh)return;const k=o.material.name;if(!GM[k]){vmTex(o.material);GM[k]=o.material}p[o.name]=[k,bakeGeo(o)]});
  GUNS.shotgun=()=>({body:set(p,'Body'),slide:set(p,'Pump'),trig:set(p,'Trigger'),low:set(p,'Low'),mag:{red:[cz(0,.045,-.045,.0095,.045,12)],brass:[cz(0,.045,-.020,.0100,.012,12)]},muzzle:V3(0,.100,-.70),eject:V3(.022,.092,-.10),grip:V3(0,.045,.075),fore:V3(0,.071,-.335),magP:V3(0,.045,-.05),trigP:V3(0,.0448,-.0155),sight:.1235,slideD:.070,hip:V3(.115,-.180,-.33),adsZ:-.33,lh:'pump',shell:1,lt:1})}
async function loadVM(){await loadLan();[VMD.gun,VMD.lod,VMD.arms]=await Promise.all(['m4','m4l','arms'].map(k=>loadGLB(k).catch(e=>{console.warn(k,e);return null})));
  if(VMD.gun){VMD.m4={};VMD.gun.scene.traverse(o=>{if(!o.isMesh)return;const k=o.material.name;if(!GM[k]){vmTex(o.material);o.material.aoMapIntensity=.8;GM[k]=o.material}VMD.m4[o.name]=[k,bakeGeo(o)]})}
  if(VMD.lod){VMD.m4l={};VMD.lod.scene.traverse(o=>{if(o.isMesh)VMD.m4l[o.name]=[o.material.name,bakeGeo(o)]})}
  await Promise.all([loadCarb(),loadPs(),loadLt()]);if(!VMD.m4)return;
  GUNS.rifle=()=>{const p=VMD.m4,l=VMD.m4l||p;const fd=new THREE.SphereGeometry(.0011,8,6);fd.translate(0,.1292,-.352);return{body:{...set(p,'Body_main','Body_furn','Body_sight','Dust'),dot:[fd]},slide:set(p,'Bolt'),mag:set(p,'Mag'),charge:set(p,'Charge'),trig:set(p,'Trigger'),low:set(l,'Body_main','Body_furn','Body_sight','Bolt','Charge','Mag'),
    muzzle:V3(0,.0675,-.555),eject:V3(.028,.066,-.062),grip:V3(0,-.030,.030),fore:V3(0,.0666,-.250),magP:V3(0,-.010,-.103),trigP:V3(0,.0265,-.030),sight:.1294,slideD:.062,hip:V3(.092,-.150,-.300),adsZ:-.215,lh:'fore',bolt:[-.022,.086,.036],m4:1}}}

// ---------- animasiyalı karabin (DJMaesen): öz qolları, öz skeleti, müəllifin öz klipləri ----------
// klip daxilində vaxtlar (s): atəş 0–0,25 · boş maqazin 0,25–2,25 · yarımçıq maqazin 2,25–4,46 · dayanma 5,92 · silahı çıxarma 6,92–7,4
async function loadCarb(){const c=VMD.carb=await loadGLB('carb').catch(e=>{console.warn(e);return null});if(!c){delete WP.carb;WORDER.splice(WORDER.indexOf('carb'),1);return}
  const sc=c.scene,mx=new THREE.AnimationMixer(sc),ac=mx.clipAction(c.animations[0]);ac.play();c.at=t=>{ac.time=t;mx.update(0)};c.at(5.92);
  const W=c.wrap=new THREE.Group();W.add(sc);W.rotation.y=Math.PI;W.updateMatrixWorld(true);W.scale.setScalar(.86/new THREE.Box3().setFromObject(sc.getObjectByName('base'),true).getSize(V3()).z);W.updateMatrixWorld(true);const bx=n=>new THREE.Box3().setFromObject(sc.getObjectByName(n),true),v=V3();bx('trigger').getCenter(v);W.position.set(-v.x,.0265-v.y,-.030-v.z);W.updateMatrixWorld(true);
  const P={},hid=[];sc.traverse(o=>{if(!o.isMesh)return;const m=o.material;vmTex(m);if(m.name==='cb_lens'){m.emissiveMap=m.map;m.emissiveIntensity=3;m.depthWrite=false}else m.aoMapIntensity=.8;o.frustumCulled=false;if(o.isSkinnedMesh)return;GM[m.name]??=m;(P[m.name]??=[]).push(o)});
  const at=(n)=>{const b=bx(n);return b.getCenter(V3())},B=bx('base');c.lens=at('lens');
  GUNS.carb=()=>{const body={};for(const k in P)body[k]=P[k].map(bakeGeo);return{body,slide:{},mag:{},muzzle:V3(0,.0675,B.min.z-.015),eject:at('bolt').add(V3(.025,0,0)),grip:V3(0,-.030,.030),fore:V3(0,.0666,-.250),magP:V3(0,-.01,-.1),sight:c.lens.y,slideD:0,hip:V3(.088,-.150,-.235),adsZ:-.20-c.lens.z,lh:'none',anim:c}}}
function carbAnim(){const c=VMD.carb,t=P.rl>=0?(P.rlE?lerp(.25,2.25,P.rl):lerp(2.25,4.46,P.rl)):P.dr<1?6.92+P.dr*.46:VM.fT<.13?VM.fT/.13*.25:5.92+(P.t*.35%.9);c.at(t)}

// ---------- skeletli qollar ----------
// GLB skeleti düzləşdirilir: hər sümüyün yeri birbaşa hesablanır (iki oynaqlı qol IK + barmaq bükülməsi)
const FNG=[['1_2','1_3','1_4'],['2_1','2_2','2_3'],['3_1','3_2','3_3'],['4_1','4_2','4_3'],['5_1','5_2','5_3']];
function buildArms(old){const sc=VMD.arms.scene,B={},me=[];sc.traverse(o=>{if(o.isSkinnedMesh)me.push(o);if(o.isBone)B[o.name.replace(/[.\s]/g,'')]=o});const wp=n=>V3().setFromMatrixPosition(B[n].matrixWorld),A=HD.arm={B,root:new THREE.Group(),R:{},L:{}};
  // ovuc oxları: x göstəricidən çeçələyə, y əlin üstü, z biləyə
  const fr=s=>{const W=wp('Hand_1'+s),m=wp('Finger_3_1'+s).add(wp('Finger_4_1'+s)).multiplyScalar(.5),z=W.clone().sub(m).normalize(),x=wp('Finger_5_1'+s).sub(wp('Finger_2_1'+s)).multiplyScalar(s==='L'?-1:1);x.addScaledVector(z,-x.dot(z)).normalize();const y=V3().crossVectors(z,x);return{W,m,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}};
  const f=fr('R'),oJ=old.J,k=HD.k=.98*Math.hypot(oJ[7][0]-oJ[0][0],oJ[7][1]-oJ[0][1],oJ[7][2]-oJ[0][2])/f.W.distanceTo(wp('Finger_3_1R'));
  // ovuc dərisinin səviyyəsi meşdən ölçülür
  const iq=f.q.clone().invert(),mid=f.W.clone().lerp(f.m,.5);let lo=0;const v=V3();for(const m of me){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).sub(mid).applyQuaternion(iq).multiplyScalar(k);if(Math.abs(v.x)<.022&&Math.abs(v.z)<.022&&v.y<lo&&v.y>-.06)lo=v.y}}
  for(const s of['R','L']){const F=fr(s),H=A[s];H.iq=F.q.clone().invert();H.o=F.W.clone().lerp(F.m,.5).addScaledVector(V3(0,1,0).applyQuaternion(F.q),(lo+.0165)/k);H.rel=(n)=>({p:wp(n).sub(H.o).applyQuaternion(H.iq).multiplyScalar(k),q:H.iq.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(B[n].matrixWorld))})}
  const R=A.R,J=HD.J=[R.rel('Hand_1R').p],T=HD.T=[R.rel('Finger_3_1R').p],X=HD.ax=[V3(1,0,0)],up=V3(0,-1,0);
  const chain=(s,q)=>{const H=A[s],r=FNG[q].map(n=>H.rel('Finger_'+n+s)),P=r.map(o=>o.p);P.push(H.rel('Finger_'+(q?q+1+'_4':'1_5')+s).p);return{r,P}};
  for(let q=0;q<5;q++){const{P}=chain('R',q),d=P[1].clone().sub(P[0]).normalize(),dir=q?V3(d.x,d.y*.25,d.z).normalize():d,ax=q?V3().crossVectors(dir,up).normalize():V3().crossVectors(P[1].clone().sub(P[0]),P[3].clone().sub(P[2])).normalize();let p=P[0].clone();for(let i=0;i<3;i++){J.push(p.clone());p.addScaledVector(dir,P[i].distanceTo(P[i+1]));T.push(p.clone());X.push(ax.clone())}}
  HD.ad=V3();
  for(const s of['R','L']){const H=A[s],sg=s==='L'?-1:1;H.st=['Hand_1','Hand_2','Finger_1_1'].map(n=>[B[n+s],H.rel(n+s)]);H.f=[];
    for(let q=0;q<5;q++){const{r,P}=chain(s,q),i0=1+q*3,z=HD.T[i0].clone().sub(HD.J[i0]).normalize();z.x*=sg;for(let i=0;i<3;i++){const d=P[i+1].clone().sub(P[i]).normalize();H.f.push([B['Finger_'+FNG[q][i]+s],new THREE.Quaternion().setFromUnitVectors(d,z).multiply(r[i].q)])}}
    const up=wp('Arm_1'+s),el=wp('Arm_2'+s),w=wp('Hand_1'+s),q=n=>new THREE.Quaternion().setFromRotationMatrix(B[n+s].matrixWorld);H.l1=up.distanceTo(el)*k;H.l2=el.distanceTo(w)*k;
    const u=el.clone().sub(up).normalize(),d=w.clone().sub(el).normalize(),n=V3().crossVectors(u,d).normalize(),bs=(a,b)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(a,b),a,b)).invert();
    H.fd=d.clone().applyQuaternion(H.iq);H.fq=H.iq.clone().multiply(q('Arm_2'));H.eu=bs(u,n).multiply(q('Arm_1'));H.ef=bs(d,n).multiply(q('Arm_2'));H.n1=B['Arm_1'+s];H.n2=B['Arm_2'+s];H.t1=B['Twist_1'+s];H.t2=B['Twist_2'+s];H.all=Object.keys(B).filter(n=>n.endsWith(s)).map(n=>B[n])}
  if(VMD.carb)carbRig(VMD.carb,A,wp);
  for(const n in B){const b=B[n];b.removeFromParent();b.scale.setScalar(k);A.root.add(b)}
  // GLB-nin materialları (rəng, relyef, kələ-kötürlük) olduğu kimi qalır
  const root=new THREE.Group();for(const m of me){vmTex(m.material);m.material.userData.skin=1;m.material.envMapIntensity=.6;m.removeFromParent();m.position.set(0,0,0);m.quaternion.identity();m.scale.setScalar(1);m.frustumCulled=false;m.updateMatrixWorld(true);m.bindMatrix.identity();m.bindMatrixInverse.identity();A.root.add(m)}
  VM.root.add(A.root);for(const s of['R','L'])HD[s]={g:{visible:true},left:s==='L',c:new Float32Array(16),el:V3(),arm:A[s]}}
const aq=new THREE.Quaternion(),aq2=new THREE.Quaternion(),aq3=new THREE.Quaternion(),aw=V3(),ae=V3(),ad_=V3(),au_=V3(),an_=V3(),as_=V3(),av_=V3(),ap_=V3(),aq_=V3(),am_=new THREE.Matrix4(),ax_=V3();
// çiyinlərin yeri və dirsəyin baxdığı tərəf (kamera fəzasında, metr)
const FSH={L:V3(-.215,-.300,.02),R:V3(.215,-.300,.04)},FSP={L:V3(-.17,-.50,-.02),R:V3(.17,-.50,-.02)},FSM={L:V3(-.24,-.50,.02),R:V3(.24,-.50,.02)},FPO={L:V3(-.62,-.76,.10),R:V3(.62,-.76,.10)},HEB={L:FPO.L.clone(),R:FPO.R.clone()};
const abas=(a,b,o)=>o.setFromRotationMatrix(am_.makeBasis(ax_.crossVectors(a,b),a,b));
function placeArm(H,A,g,c,on){const a=H.arm,k=on?HD.k:1e-5,sg=H.left?-1:1;H.g.visible=on;if(!on){for(const b of a.all){b.scale.setScalar(1e-5);b.position.set(0,-9,0)}return}
  hm.copy(g.matrix).multiply(A.matrix);const hp=aw.setFromMatrixPosition(hm).clone();aq.setFromRotationMatrix(hm);
  for(const[b,r]of a.st){b.position.copy(r.p).applyQuaternion(aq).add(hp);b.quaternion.copy(aq).multiply(r.q);b.scale.setScalar(k)}
  // barmaqlar: ovuc fəzasında ardıcıl bükülmə
  for(let q=0;q<5;q++){if(q)hq.identity();else hq.setFromAxisAngle(OPX,c[0]);hv.copy(HD.J[1+q*3]);hv.x*=sg;for(let i=0;i<3;i++){const j=1+q*3+i,X=HD.ax[j],[b,z]=a.f[q*3+i];hq.multiply(hq2.setFromAxisAngle(hv2.set(X.x,X.y*sg,X.z*sg),c[j]));b.position.copy(hv).applyQuaternion(aq).add(hp);b.quaternion.copy(aq).multiply(hq).multiply(z);b.scale.setScalar(k);hv2.copy(HD.T[j]).sub(HD.J[j]);hv2.x*=sg;hv.add(hv2.applyQuaternion(hq))}}
  // iki sümüklü IK: çiyin → dirsək → bilək. Kosinus teoremi dirsəyin məsafəsini verir, sonra dirsək çiyin–bilək oxu ətrafında
  // fırladılıb biləyin ən az büküldüyü yer seçilir (insan qolu da belə edir)
  hv.copy(HD.J[0]);hv.x*=sg;hv.applyQuaternion(aq).add(hp);armIK(H,a,k)}
function armIK(H,a,k){const w=hv,sd=H.left?'L':'R',S_=as_.copy((VM.mel?FSM:VM.cup?FSP:FSH)[sd]),l1=a.l1,l2=a.l2,Lm=(l1+l2)*.985;S_.x+=w.x*.25;if(VM.mel)S_.y+=VM.chop*.16;
  const v=av_.copy(w).sub(S_);let D=v.length();v.divideScalar(D);if(D>Lm){S_.addScaledVector(v,D-Lm);D=Lm}else if(D<Lm*.45){S_.addScaledVector(v,D-Lm*.45);D=Lm*.45}
  const ca=(l1*l1-l2*l2+D*D)/(2*D),r=Math.sqrt(Math.max(1e-6,l1*l1-ca*ca)),pl=ap_.copy(HEB[sd]);pl.addScaledVector(v,-pl.dot(v)).normalize();const pq=aq_.crossVectors(v,pl);
  hv2.copy(a.fd).applyQuaternion(aq);const d=ad_,u=au_,n=an_,at=th=>{u.copy(pl).multiplyScalar(Math.cos(th)).addScaledVector(pq,Math.sin(th));ae.copy(S_).addScaledVector(v,ca).addScaledVector(u,r);d.copy(w).sub(ae).divideScalar(l2);return Math.max(0,.97-d.dot(hv2))+th*th*.07};
  let bt=0,bc=9;for(let i=-6;i<=6;i++){const c_=at(i*.2);if(c_<bc){bc=c_;bt=i*.2}}{const x=at(bt-.2),y=at(bt+.2),q=x+y-2*bc;if(q>1e-6)bt+=clamp(.1*(x-y)/q,-.1,.1)}
  a.th=a.th===undefined||VM.ikS?bt:a.th+(bt-a.th)*.3;at(a.th);n.crossVectors(v,u).negate().normalize();u.copy(ae).sub(S_).normalize();
  armTail(a,k)}
// qolun iki sümüyü və burulma sümükləri: ae dirsək, ad_ saidin, au_ bazunun istiqaməti, an_ bükülmə oxu, aq ovuc, hv2 ovcun saidə uyğun oxu
function armTail(a,k){const d=ad_,u=au_,n=an_;aq2.setFromUnitVectors(hv2,d).multiply(aq).multiply(a.fq); // bilək ucunun dönməsi
  abas(d,n,aq3).multiply(a.ef);                              // dirsək ucunun dönməsi
  a.n2.position.copy(ae);a.n2.quaternion.copy(aq3).slerp(aq2,.3);a.t2.position.copy(ae).addScaledVector(d,a.l2*.9);a.t2.quaternion.copy(aq2);a.t1.position.copy(ae).addScaledVector(d,a.l2*.5);a.t1.quaternion.copy(aq3).slerp(aq2,.65);
  a.n1.position.copy(ae).addScaledVector(u,-a.l1);abas(u,n,a.n1.quaternion).multiply(a.eu);for(const b of[a.n1,a.n2,a.t1,a.t2])b.scale.setScalar(k)}

// ---------- karabinin klipi → yeni qollar ----------
// Müəllifin skeleti kadrı verir, əl və qol yeni modeldən gəlir. Hər sümüyün istiqaməti bağlama pozasında uyğunlaşdırılır, uzunluqlar yeni qolundur
const CSEG=['thumb','point','middle','ring','pink'];
function carbRig(c,A){const C={};c.scene.traverse(o=>{const m=/^([LR])_([a-z]+\d?)_/.exec(o.name);if(m&&o.userData.b)C[m[2]+m[1]]=o});
  const M=new THREE.Matrix4(),q=n=>{const s=V3(),r=new THREE.Quaternion();M.fromArray(C[n].userData.b).decompose(V3(),r,s);return r},p=n=>V3().setFromMatrixPosition(M.fromArray(C[n].userData.b));
  const fr=(d,up)=>{const x=V3().crossVectors(d,up).normalize();return new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(x,d,V3().crossVectors(x,d)))};
  for(const s of['R','L']){const H=A[s],W=p('wrist'+s),m=p('middle1'+s).add(p('ring1'+s)).multiplyScalar(.5),z=W.clone().sub(m).normalize(),x=p('pink1'+s).sub(p('point1'+s)).multiplyScalar(s==='L'?-1:1);x.addScaledVector(z,-x.dot(z)).normalize();const y=V3().crossVectors(z,x),hq0=new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(x,y,z));
    const R=H.cr={o:n=>C[n+s],w:q('wrist'+s).invert().multiply(hq0),m:H.rel('Finger_3_1'+s).p.add(H.rel('Finger_4_1'+s).p).multiplyScalar(.5),W:H.rel('Hand_1'+s).p,f:[],fs:[]};
    // əlin ölçüsü: biləkdən oynaqlara qədər məsafə müəllifin əli ilə eyniləşir; barmaqlar da onun barmaqları qədər uzanır
    c.scene.updateMatrixWorld(true);const ws=n=>V3().setFromMatrixPosition(C[n+s].matrixWorld);R.k=ws('wrist').distanceTo(ws('middle1'))/H.rel('Hand_1'+s).p.distanceTo(H.rel('Finger_3_1'+s).p);
    for(let g=0;g<5;g++){const r=FNG[g].map(n=>H.rel('Finger_'+n+s).p),L=r[0].distanceTo(r[1])+r[1].distanceTo(r[2]),l=ws(CSEG[g]+1).distanceTo(ws(CSEG[g]+2))+ws(CSEG[g]+2).distanceTo(ws(CSEG[g]+3));R.fs.push(clamp(l/L/R.k,.72,1.05))}
    for(let g=0;g<5;g++){const r=FNG[g].map(n=>H.rel('Finger_'+n+s)),e=[r[1].p,r[2].p,H.rel('Finger_'+(g?g+1+'_4':'1_5')+s).p];for(let i=0;i<3;i++){const n=CSEG[g]+(i+1)+s,a=CSEG[g]+(i<2?i+1:2)+s,b=CSEG[g]+(i<2?i+2:3)+s,dc=p(b).sub(p(a)).normalize(),dn=e[i].clone().sub(r[i].p),un=dn.clone().normalize();
      dn.multiplyScalar(R.k*R.fs[g]);R.f.push({c:C[n],b:A.B['Finger_'+FNG[g][i]+s],p:r[i].p,q:q(n).invert().multiply(fr(dc,y)).multiply(fr(un,V3(0,1,0)).invert()),r:r[i].q,d:dn})}}}}
const cri=new THREE.Matrix4(),crm=new THREE.Matrix4(),crs=V3(),crp=V3(),crq=new THREE.Quaternion(),crv=V3(),crh=V3();
function carbArms(c,g,on){for(const s of['R','L']){const H=HD[s],a=H.arm,R=a.cr;if(!on||!R){placeArm(H,null,g,null,false);continue}
  H.g.visible=true;if(s==='R'){VM.root.updateWorldMatrix(true,false);g.updateMatrixWorld(true);cri.copy(VM.root.matrixWorld).invert()}
  const get=o=>{crm.multiplyMatrices(cri,o.matrixWorld).decompose(crp,crq,crs);return crp},k=HD.k*R.k;
  const m=crh.copy(get(R.o('middle1'))).add(get(R.o('ring1'))).multiplyScalar(.5);get(R.o('wrist'));aq.copy(crq).multiply(R.w);const hp=m.sub(crv.copy(R.m).multiplyScalar(R.k).applyQuaternion(aq));
  for(const[b,r]of a.st){b.position.copy(r.p).multiplyScalar(R.k).applyQuaternion(aq).add(hp);b.quaternion.copy(aq).multiply(r.q);b.scale.setScalar(k)}
  R.f.forEach((f,i)=>{if(i%3===0)hv.copy(f.p).multiplyScalar(R.k).applyQuaternion(aq).add(hp);get(f.c);hq.copy(crq).multiply(f.q);f.b.position.copy(hv);f.b.quaternion.copy(hq).multiply(f.r);f.b.scale.setScalar(k*(.5+.5*R.fs[i/3|0]));hv.add(crv.copy(f.d).applyQuaternion(hq))});
  hv.copy(R.W).multiplyScalar(R.k).applyQuaternion(aq).add(hp);armIK(H,a,HD.k*(1+R.k)/2)}}

// hər silah üçün tutuş: ovuc yeri və istiqaməti verilir, barmaqlar modelin səthinə dəyənə qədər bükülür
function gripsArm(k,d){if(d.anim)return{R:hAnch([0,0,0],[0,0,-1],[0,-1,0]),Rc:new Float32Array(16)};const G_=d.grip,F=d.fore,all=gunPts([d.gb,d.gs,d.gt]),mg=gunPts([d.gm]),o={},gun=!WP[k].melee&&!isCon(k),cup=d.lh==='cup',TH={tt:G_.y+(cup?.050:.066),set:{1:[20,42,30]}};
  if(WP[k].melee){/* yumruq: sap ovucda çəpəki yatır, dörd barmaq sapı dolayır, baş barmaq üstdən bağlayır */const top=all.reduce((m,p)=>Math.max(m,p[1]),0);d.gy=d.one?(/Knife/.test(k)?.075:.10):/axe/i.test(k)?.27:k==='Katana_01'?-.02:clamp(top-.39,.02,k==='BaseballBat'?.07:.16);o.R=hAnch([0,d.gy,.012],[-.18,.54,-.82],[-1,0,.28]);o.Rc=fitHand(o.R,all,false,{tt:9});fitWrap(o.Rc,o.R,all,d.gy);return o}
  if(k==='molotov'){o.R=hAnch([0,-.035,.014],[0,-.1,-1],[-1,0,0]);o.Rc=fitHand(o.R,all,false,{op:45});return o}
  if(k==='frag'){o.R=hAnch([0,.002,.016],[.06,-.05,-1],[-1,0,0]);o.Rc=fitHand(o.R,all,false,{op:45});o.L=hAnch([-.030,.036,.020],[.55,.05,-.83],[.75,.62,.2]);o.Lc=new Float32Array([0,.45,.5,.4,.95,1.2,.8,1.2,1.4,.9,1.25,1.4,.9,1.25,1.4,.9]);return o}
  if(k==='med'){o.R=hAnch([.12,-.02,.03],[-.05,.1,-1],[-1,0,0]);o.L=hAnch([-.12,-.02,.03],[.05,.1,-1],[1,0,0]);o.Rc=fitHand(o.R,all,false,{});o.Lc=fitHand(o.L,all,true,{});return o}
  o.R=hAnch([G_.x,G_.y+(d.lh==='cup'?-.010:.006),G_.z+.030],[.2,-.28,-1],[-1,0,-.2]);o.Rc=fitHand(o.R,all,false,TH);
  if(d.lt){o.R=hAnch([.013,.036,.078],[.02,-.36,-.93],[-1,-.12,-.05]);o.Rc=fitHand(o.R,all,false,{tt:.075,set:{1:[12,30,25]}})}
  if(d.lh==='cup'){/* iki əlli tutuş: sağ ovuc dəstəyin arxasını örtür, sol ovuc boş qalan sol tərəfi sıxır */o.R=hAnch([G_.x+.014,G_.y-.010,G_.z+.044],[.35,.15,-.92],[-.93,0,-.35]);o.Rc=fitHand(o.R,all,false,{...TH,fix:1});o.L=hAnch([G_.x-.034,G_.y-.030,G_.z+.016],[.40,.28,-.85],[.90,0,.42]);o.Lc=fitHand(o.L,all.concat(handObst(o.R,o.Rc)),true,{tt:G_.y+.040,fix:1})}
  else{o.L=d.lh==='pump'?hAnch([F.x-.004,F.y,F.z+.012],[.70,.10,-.70],[.30,.95,.1]):hAnch([F.x-.004,F.y,F.z+.012],[.70,.10,-.70],[.34,.93,.1]);o.Lc=fitHand(o.L,all,true,{tt:F.y+.030})}
  if(mg.length&&!WP[k].shell&&k!=='ray'){const M_=d.magP;o.M=d.lh==='cup'?hAnch([M_.x,M_.y-.02,M_.z],[.35,.1,-1],[.25,1,0]):hAnch([M_.x,M_.y-(d.m4?.045:.03),M_.z+.012],[.15,.30,-1],[1,.1,.1]);o.Mc=fitHand(o.M,mg,true,{op:25})}
  if(WP[k].shell){o.M=hAnch(k!=='shotgun'?[-.012,d.magP.y-.055,-.06]:[-.012,d.lt?-.010:-.045,-.06],[.55,.25,-.8],[.2,1,0]);o.Mc=new Float32Array([.5,.2,.3,.3,.7,.8,.5,.75,.85,.5,.8,.9,.5,.9,1,.6])}
  if(d.bolt){o.B=d.m4?hAnch([-.050,.085,.062],[.62,.42,-.66],[.72,-.62,.28]):hAnch(d.bolt,[.35,.15,-1],[.75,-.6,.1]);o.Bc=new Float32Array([.5,.2,.2,.3,.9,1.1,.6,1,1.15,.6,1.05,1.2,.6,1.1,1.2,.6])}
  return o}
// atəş hərəkəti: göndərilmiş "M4A1 Animated" faylındakı Fire klipindən götürülmüş əyri (0,167 s)
const FIRE=[0,.161,.521,.895,1.071,.924,.618,.33,.141,.037,0],fireCv=t=>{const x=t/.1667*10,i=x|0;return i>=10?0:lerp(FIRE[i],FIRE[i+1],x-i)};

// ---------- ayrıca keçid: öz kamerası, öz baxış bucağı, dərinlik zolağı 0–1% → divara heç vaxt girmir ----------
function vmLayer(o,on=true){o.traverse(q=>q.layers.set(on?VMD.L:0))}
function vmLights(){scene.traverse(o=>{if(o.isLight)o.layers.enable(VMD.L)})}
function drawVM(){if(!cam.visible)return;const v=VMD.cam,gl=renderer.getContext(),vf=SET.vf||60,F=lensFov(lerp(vf,Math.min(vf,52),VM.ads));v.fov=F;v.aspect=cam.aspect;v.updateProjectionMatrix();v.matrixAutoUpdate=false;v.matrix.copy(cam.matrixWorld);v.matrixWorld.copy(cam.matrixWorld);v.matrixWorldInverse.copy(cam.matrixWorldInverse);v.matrixWorldAutoUpdate=false;v.layers.set(VMD.L);
  const bg=scene.background,ac=renderer.autoClear;scene.background=null;renderer.autoClear=false;scene.matrixWorldAutoUpdate=false;const nu=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;gl.depthRange(0,.01);renderer.render(scene,v);gl.depthRange(0,1);scene.matrixWorldAutoUpdate=true;renderer.autoClear=ac;scene.background=bg;renderer.shadowMap.needsUpdate=nu}
