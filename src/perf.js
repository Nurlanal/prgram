// =====================================================================
//  PERFORMANS: dinamik ayırdetmə, kölgə qrupları, tekstura növbəsi, yaddaş
//  Oyun gedərkən heç nə şeyderi dəyişmir: işıq sayı və kölgə növü sabit qalır, əks halda telefon saniyələrlə donur.
// =====================================================================
const RSC=[1,.88,.77,.67];                      // daxili ayırdetmə pillələri (ekranın öz ölçüsü dəyişmir)
const AD={r:0,k:0,s:0,n:0,bad:0,ok:0,wait:14,up:0,was:0,cpu:0,low:0,pend:0}; // k — güzəşt: 1 əks olunma, 2 həcmli işıq+parıltı, 3 məsafə
function adReset(){Object.assign(AD,{r:0,k:0,s:0,n:0,bad:0,ok:0,wait:14,up:0,was:0,cpu:0});scaleR=1}
function adSet(r,k){const c=r!==AD.r;AD.r=r;AD.k=k;scaleR=RSC[r];if(c){if(post&&Q.post)sizePost();else resize()}}
function adapt(raw){if(raw>.25)return;AD.s+=raw*1000;AD.n++;if(AD.s<1100)return;const ms=AD.s/AD.n,T=SET.lim>=30?1000/SET.lim:16.7;AD.s=AD.n=0;AD.up+=1.1;
  if(AD.was){// son addım kömək etdimi? etməyibsə yük prosessordadır — ayırdetməni geri qaytar, çağırışları azalt
    if(AD.r&&ms>T*1.18&&ms>AD.was*.95){AD.cpu=1;adSet(AD.r-1,Math.min(3,AD.k+1))}AD.was=0;AD.bad=0;return}
  if(ms>T*1.18){AD.ok=0;if(++AD.bad<2)return;AD.bad=0;if(AD.up<10)AD.wait=Math.min(240,AD.wait*2);
    if(!AD.cpu&&AD.r<2){AD.was=ms;adSet(AD.r+1,AD.k)}else if(AD.k<3)adSet(AD.r,AD.k+1);else if(AD.r<3)adSet(AD.r+1,AD.k);else if(ms>T*1.5&&SET.q==='auto'&&autoQ()!=='low'&&++AD.low>3){LSN('sm-aq',1);AD.pend=1}}
  else{AD.bad=0;if(ms<T*1.07&&(AD.r||AD.k)&&(AD.ok+=1.1)>AD.wait){AD.ok=0;AD.up=0;AD.k?adSet(AD.r,AD.k-1):adSet(AD.r-1,0);if(!AD.k)AD.cpu=0}}}
// ---------- kadr statistikası: orta və ən pis 1% ----------
const FT={a:new Float32Array(300),b:new Float32Array(300),i:0,n:0};
const ftAdd=r=>{FT.a[FT.i]=r;FT.i=(FT.i+1)%300;if(FT.n<300)FT.n++};
function ftGet(){if(!FT.n)return[0,0];let s=0;for(let i=0;i<FT.n;i++)s+=FT.b[i]=FT.a[i];const b=FT.b.subarray(0,FT.n).sort(),k=Math.max(1,Math.ceil(FT.n/100));let w=0;for(let i=0;i<k;i++)w+=b[FT.n-1-i];return[Math.round(FT.n/s),Math.round(k/w)]}
// ---------- kölgə qrupları: statik kölgəsalanlar 32 m-lik hissələrə birləşdirilir (yalnız mövqe), kölgə keçidində onlarla obyekt əvəzinə bir çağırış ----------
const SHGRP=[];
function shadowGroups(){const G_=new Map();for(const m of WCH){const M_=m.material;if(!m.castShadow||M_.alphaTest>0||M_.alphaMap||M_.displacementMap||m.isInstancedMesh)continue;const s=m.geometry.boundingSphere,u=m.userData,c=u.met?'m':u.fl>=0?'f'+u.fl:u.k==='twG'?'g':u.top<-.6?'u':'',big=s.radius>40?'b':'';
    const k=c+big+(M_.side===THREE.DoubleSide?'d':'')+'|'+Math.floor(s.center.x/32)+'|'+Math.floor(s.center.z/32);let a=G_.get(k);if(!a)G_.set(k,a={c,d:M_.side===THREE.DoubleSide,l:[]});a.l.push(m)}
  const mat=[0,1].map(d=>new THREE.MeshBasicMaterial({colorWrite:false,side:d?THREE.DoubleSide:THREE.FrontSide}));
  for(const a of G_.values()){let nv=0,ni=0;for(const m of a.l){nv+=m.geometry.attributes.position.count;ni+=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count}
    const P_=new Float32Array(nv*3),I_=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,i=0;for(const m of a.l){const p=m.geometry.attributes.position,x=m.geometry.index,n=p.count;m.updateMatrixWorld(true);const id=m.matrixWorld.equals(IDM);for(let k=0;k<n;k++){_a.fromBufferAttribute(p,k);if(!id)_a.applyMatrix4(m.matrixWorld);P_[(v+k)*3]=_a.x;P_[(v+k)*3+1]=_a.y;P_[(v+k)*3+2]=_a.z}const c=x?x.count:n;for(let k=0;k<c;k++)I_[i++]=v+(x?x.getX(k):k);v+=n;m.castShadow=false}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P_,3));g.setIndex(new THREE.BufferAttribute(I_,1));g.computeBoundingSphere();const M=new THREE.Mesh(g,mat[a.d?1:0]);M.castShadow=true;M.matrixAutoUpdate=false;M.layers.set(5);M.userData.sc=a.c;scene.add(M);SHGRP.push(M)}
  // qruplar yalnız kölgə keçidində görünür
  const sm=renderer.shadowMap,r=sm.render;sm.render=function(l,s,c){c.layers.enable(5);r.call(sm,l,s,c);c.layers.disable(5)}}
const IDM=new THREE.Matrix4();
function cullShadow(c,TF,mt){for(const m of SHGRP){const k=m.userData.sc,s=m.geometry.boundingSphere;m.visible=k==='m'?mt:k[0]==='f'?TF>=0&&Math.abs(+k.slice(1)-TF)<2:k==='g'&&TF>0?false:k==='u'&&c.x<40&&!mt?false:Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<44}}
// kölgə növbəsi: əks olunma cüt, kölgə tək kadrda çəkilir ki, ağır işlər eyni kadra düşməsin
function shadowTurn(){const sm=renderer.shadowMap;sm.autoUpdate=false;sm.needsUpdate=false;if(!Q.shadow)return;const hi=Q.shadow>1,o=G.frame&1,a=moon.shadow,b=flash.shadow;a.autoUpdate=b.autoUpdate=false;const dx=moon.target.position.x-(a.lx??1e9),dz=moon.target.position.z-(a.lz??1e9),far=dx*dx+dz*dz>36;
  const F=!!(o||hi&&AD.k<1||!b.map)&&(flash.intensity>.5||!b.map),M_=far||!a.map||!!o&&(G.indoor?G.frame%8===1:hi||G.frame%4===3);if(M_){a.lx=moon.target.position.x;a.lz=moon.target.position.z}b.needsUpdate=F;a.needsUpdate=M_;sm.needsUpdate=F||M_}
// ---------- əks olunma: yer səthindən aşağı və ya görünməyəcək qədər xırda olanlar çəkilmir ----------
const RFX=new Set(['road','roadDry','pave','mark','mwet','grz','paper','leaf','shard','bottle','prod','prodE','floraG','sideP','sideL']);
const noRefl=o=>{o.traverse(q=>q.layers.set(6));return o};
// ---------- teksturalar yükləmə vaxtı GPU-ya ötürülür (oyunda ilk görünəndə donma olmasın), sonra şəkil mənbələri yaddaşdan silinir ----------
async function warmTex(bar){const T=new Set(),add=m=>{for(const k in m){const t=m[k];if(t&&t.isTexture&&t.image&&t.image.width&&!t.isRenderTargetTexture)T.add(t)}if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k].value;if(t&&t.isTexture&&!t.isDataTexture&&!t.isRenderTargetTexture&&t.image&&t.image.width)T.add(t)}};
  scene.traverse(o=>{for(const m of[].concat(o.material||[]))add(m)});for(const L of[MAT,GM])for(const k in L)L[k].isMaterial&&add(L[k]);for(const k in KIT)for(const m of[KIT[k].mat,...(KIT[k].tints||[]),KIT[k].gm])m&&add(m);
  // zəif telefonda 512-dən böyük toxumalar yarıya endirilir (videokart yaddaşı ~3 dəfə az)
  const S_=new Map();for(const t of T){const a=S_.get(t.source);a?a.push(t):S_.set(t.source,[t])}const im_=x=>x instanceof HTMLImageElement||x instanceof HTMLCanvasElement;
  let q=0,i=0;for(const[s,l]of S_){const im=s.data;let c=null;if(LITE&&im_(im)&&Math.max(im.width,im.height)>512&&!l.some(t=>t.userData.live)){const k=Math.max(im.width,im.height)>1024?1024/Math.max(im.width,im.height)*.75:.5;c=document.createElement('canvas');c.width=Math.max(4,im.width*k|0);c.height=Math.max(4,im.height*k|0);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);s.data=c;for(const k in PHO)if(PHO[k]===im)PHO[k]=c;if(im instanceof HTMLImageElement)im.removeAttribute('src');else im.width=im.height=0}
    for(const t of l){if(c)t.needsUpdate=true;renderer.initTexture(t)}i++;q+=s.data.width*s.data.height;if(c&&TOUCH){const st={width:c.width,height:c.height};s.data=st;for(const k in PHO)if(PHO[k]===c)PHO[k]=st;c.width=c.height=0}if(q>6e6){q=0;await bar(.95+.03*i/S_.size,'Teksturalar yüklənir')}}
  if(!TOUCH)return;const seen=new Set();for(const t of T){const s=t.source,im=s.data;if(seen.has(s)||!im||!(im instanceof HTMLImageElement||im instanceof HTMLCanvasElement)||t.userData.live)continue;seen.add(s);const st={width:im.width,height:im.height};s.data=st;for(const k in PHO)if(PHO[k]===im)PHO[k]=st;if(im instanceof HTMLCanvasElement)im.width=im.height=0;else im.removeAttribute('src')}
  for(const k in PHO)if(PHO[k] instanceof HTMLImageElement){const im=PHO[k];PHO[k]={width:im.width,height:im.height};im.removeAttribute('src')}}
// GPU konteksti itərsə (telefon yaddaşı boşaldanda) qara ekranda qalmaq əvəzinə yenidən açılır; oyun son yoxlama nöqtəsindən davam edir
function ctxGuard(){renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();try{if(G.save&&G.save!==SV.last)saveRun()}catch(q){}if(TOUCH&&!document.hidden)LSN('sm-lite',1);G.mode='off';if(!window.__test)setTimeout(()=>location.reload(),600)})}
// görünməyən qrupların matrisləri (hovuzdakı zombilərin sümükləri) hesablanmır
const lazyMx=o=>{const f=o.updateMatrixWorld;o.updateMatrixWorld=function(x){if(this.visible)f.call(this,x)};return o};
// eyni materiallı kiçik hissələr → rəngi təpədə saxlanan bir həndəsə
function mergeTint(L){let nv=0,ni=0;for(const[g]of L){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}const P_=new Float32Array(nv*3),N_=new Float32Array(nv*3),C_=new Float32Array(nv*3),I_=new Uint16Array(ni),c=new THREE.Color();let v=0,i=0;for(const[g,x,y,z,col]of L){const p=g.attributes.position,n=g.attributes.normal;c.set(col);for(let k=0;k<p.count;k++){const o=(v+k)*3;P_[o]=p.getX(k)+x;P_[o+1]=p.getY(k)+y;P_[o+2]=p.getZ(k)+z;N_[o]=n.getX(k);N_[o+1]=n.getY(k);N_[o+2]=n.getZ(k);C_[o]=c.r;C_[o+1]=c.g;C_[o+2]=c.b}const q=g.index?g.index.count:p.count;for(let k=0;k<q;k++)I_[i++]=v+(g.index?g.index.getX(k):k);v+=p.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P_,3));g.setAttribute('normal',new THREE.BufferAttribute(N_,3));g.setAttribute('color',new THREE.BufferAttribute(C_,3));g.setIndex(new THREE.BufferAttribute(I_,1));g.computeBoundingSphere();return g}
// ---------- Frustum Culling: kameranın görmədiyi heç nə çəkilmir. Three.js yalnız kürə ilə yoxlayır; uzun, yastı hissələrin kürəsi çox böyükdür,
// ona görə kürədən keçən dünya parçaları əlavə olaraq öz qutusu ilə yoxlanır (əsas kamera, əks olunma və kölgə keçidində eyni qayda) ----------
const FRC={n:0,cut:0};
function frustumInit(){const F=THREE.Frustum.prototype,f=F.intersectsObject;F.intersectsObject=function(o){if(!f.call(this,o))return false;const b=o.userData.fbx;if(!b)return true;FRC.n++;if(this.intersectsBox(b))return true;FRC.cut++;return false};
  const add=o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.fbx)return;if(o.isInstancedMesh){o.computeBoundingBox();o.computeBoundingSphere();o.userData.fbx=o.boundingBox.clone().applyMatrix4(o.matrixWorld);o.frustumCulled=true;return}const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.userData.fbx=g.boundingBox.clone().applyMatrix4(o.matrixWorld)};
  for(const m of WCH)add(m);for(const m of SHGRP)add(m);if(CT.g){CT.g.updateMatrixWorld(true);for(const m of CT.m)add(m);for(const m of CT.im2||[])add(m)}}
