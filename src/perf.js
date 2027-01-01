// =====================================================================
//  PERFORMANS: dinamik ayırdetmə, kölgə qrupları, tekstura növbəsi, yaddaş
//  Oyun gedərkən heç nə şeyderi dəyişmir: işıq sayı və kölgə növü sabit qalır, əks halda telefon saniyələrlə donur.
// =====================================================================
// zəif çipdə şəkil 400 sətirdən aşağı düşmür (bulanıq olmasın); 348 sətir yalnız 22 kadrdan aşağıda
// son güzəşt pilləsi: zəif çipdə 4 — uzaqdakı xırda əşyalar çəkilmir, cəsədlər tez yığışdırılır
const ktop=()=>WEAK?4:3;
const ms_=ms=>ms>45||AD.r>2?3:2;
const RSC=[1,.88,.77,.67,.58,.5];                      // daxili ayırdetmə pillələri (ekranın öz ölçüsü dəyişmir)
// ---------- zəif çiplər üçün işıq hesablaması: eyni material və xəritələr, yüngül düsturlar ----------
function weakShade(C){let s=C.lights_physical_pars_fragment;const body=(n,b)=>{const i=s.indexOf(n+'('),j=s.indexOf('{',i);if(i<0)return;let d=0,k=j;do{if(s[k]==='{')d++;else if(s[k]==='}')d--;k++}while(d);s=s.slice(0,j)+'{'+b+'}'+s.slice(k)};
  body('vec3 BRDF_GGX','vec3 h=normalize(lightDir+viewDir);float a=max(material.roughness,.08);a*=a;float a2=a*a,d=max(dot(normal,h),0.),v=max(dot(lightDir,h),.32);d=d*d*(a2-1.)+1.;return material.specularColorBlended*(a2*RECIPROCAL_PI/(d*d*v*v*(a*4.+2.)));');
  body('void RE_Direct_Physical','float nl=dot(geometryNormal,directLight.direction);if(nl>0.&&directLight.color.r+directLight.color.g+directLight.color.b>.0004){vec3 r=min(nl,1.)*directLight.color;reflectedLight.directSpecular+=r*BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material);reflectedLight.directDiffuse+=r*BRDF_Lambert(material.diffuseContribution)*.95;}');
  body('void RE_IndirectDiffuse_Physical','reflectedLight.indirectDiffuse+=irradiance*BRDF_Lambert(material.diffuseContribution)*.95;');
  body('void RE_IndirectSpecular_Physical','float r=material.roughness,v=clamp(dot(geometryNormal,geometryViewDir),0.,1.);vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float q=min(k.x*k.x,exp2(-9.28*v))*k.x+k.y;reflectedLight.indirectSpecular+=radiance*(material.specularColorBlended*(-1.04*q+k.z)+(1.04*q+k.w));');
  C.lights_physical_pars_fragment=s;
  // sönük və əhatəsindən kənar lampa, konusdan kənar fənər dərhal buraxılır (pow, normalize və xəritə oxunmadan)
  s=C.lights_pars_begin;const pre=(n,b)=>{const i=s.indexOf(n+'('),j=s.indexOf('{',i);if(i>0)s=s.slice(0,j+1)+b+s.slice(j+1)};
  pre('void getPointLightInfo','{vec3 dv=pointLight.position-geometryPosition;if(pointLight.color.r+pointLight.color.g+pointLight.color.b<1e-3||pointLight.distance>0.&&dot(dv,dv)>pointLight.distance*pointLight.distance){light.color=vec3(0.);light.direction=vec3(0.,1.,0.);light.visible=false;return;}}');
  pre('void getSpotLightInfo','{vec3 dv=spotLight.position-geometryPosition;float dd=dot(dv,spotLight.direction);if(spotLight.color.r+spotLight.color.g<1e-3||dd<=0.||dd*dd<spotLight.coneCos*spotLight.coneCos*dot(dv,dv)){light.color=vec3(0.);light.direction=vec3(0.,1.,0.);light.visible=false;return;}}');
  C.lights_pars_begin=s;
  // çoxsəpilmə cədvəli və iki kub oxuması lazım deyil
  let b=C.lights_fragment_begin;const i=b.indexOf('float dotNVms'),j=b.indexOf('#endif',b.indexOf('multiScatteringCompensation',i))+6;if(i>0&&j>i)b=b.slice(0,i)+b.slice(j);C.lights_fragment_begin=b;
  // sıxılmış relyef: x — alfa kanalında, y — yaşılda, z hesablanır
  C.normal_fragment_maps=C.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec4 nT=texture2D(normalMap,vNormalMapUv);vec3 mapN=nT.xyz*2.-1.;if(nT.a<.99){mapN.xy=nT.ag*2.-1.;mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));}')}
// zəif çipdə əlavə səth xəritələri (AO, pürüzlülük, metallıq) sabit qiymətlərlə əvəz olunur; rəng, relyef və bişmiş işıq qalır
function weakMats(){const vm=new Set(),D=new Set();VM.root.traverse(o=>{for(const m of[].concat(o.material||[]))vm.add(m)});const f=m=>{if(!m||!m.isMeshStandardMaterial||D.has(m))return;D.add(m);m.aoMap=null;if(vm.has(m))return;if(m.roughnessMap){m.roughnessMap=null;m.roughness=Math.max(.2,m.roughness*.74)}if(m.metalnessMap){m.metalnessMap=null;m.metalness*=.3}m.needsUpdate=true};
  scene.traverse(o=>{for(const m of[].concat(o.material||[]))f(m)});for(const k in MAT)f(MAT[k]);for(const k in KIT)for(const m of[KIT[k].mat,...(KIT[k].tints||[]),KIT[k].gm])f(m)}
const AD={r:0,k:0,s:0,n:0,bad:0,ok:0,wait:14,up:0,was:0,cpu:0,low:0,pend:0,lk:0,t:0,fr:0,fk:0}; // fr, fk — istilik zamanı aşağı hədd; k — güzəşt: 1 əks olunma, 2 həcmli işıq+parıltı, 3 məsafə; lk — sabit 30 kadr
function adReset(){adFl();const r0=Math.max(AD.fr,curQ()==='low'?LSN('sm-ar'):0);Object.assign(AD,{r:r0,k:AD.fk,s:0,n:0,bad:0,ok:0,wait:30,up:0,was:0,cpu:0,lk:0,t:0});scaleR=RSC[r0]}
function adSet(r,k){r=Math.max(r,AD.fr);k=Math.max(k,AD.fk);const c=r!==AD.r;AD.r=r;AD.k=k;scaleR=RSC[r];if(c){if(post&&Q.post)sizePost();else resize()}}
// telefonda ilk 30 saniyə tez qərar verir; çox ləng kadrda pillələri iki-iki enir. Hədəf rejimə görədir (30 və ya 60); 60 alınmırsa,
// arada titrəmək əvəzinə düz 30 kadra bağlanır. Geri qalxma 30 saniyə sabit kadr istəyir və hər uğursuz cəhddə bu müddət ikiqat artır
function adapt(raw){if(raw>1)return;raw=Math.min(raw,.3);const quick=TOUCH&&GRK!==3&&AD.t<30;AD.t+=raw;AD.s+=raw*1000;AD.n++;if(AD.s<(quick?700:1100))return;const L=fLim(),T=L?1000/L:16.7,ms=AD.s/AD.n,top=WEAK?ms_(ms):Q.post?RSC.length-1:3,win=AD.s/1000;AD.s=AD.n=0;AD.up+=win;
  if(AD.was){// son addım kömək etdimi? etməyibsə yük prosessordadır — ayırdetməni geri qaytar, çağırışları azalt
    if(AD.r&&ms>T*1.18&&ms>AD.was*.95){AD.cpu=1;adSet(AD.r-1,Math.min(ktop(),AD.k+1))}AD.was=0;AD.bad=0;return}
  if(ms>T*1.18){AD.ok=0;if(++AD.bad<(quick?1:2))return;AD.bad=0;if(AD.up<10)AD.wait=Math.min(240,AD.wait*2);const st=ms>T*1.7?2:1;
    if(!AD.cpu&&AD.r<2){AD.was=ms;adSet(Math.min(top,AD.r+st),AD.k)}else if(AD.k<ktop())adSet(AD.r,Math.min(ktop(),AD.k+st));else if(AD.r<top)adSet(Math.min(top,AD.r+st),AD.k);else{if(TOUCH&&!AD.lk&&L!==30)AD.lk=30;if(ms>33&&SET.q==='auto'&&autoQ()!=='low'&&++AD.low>1){LSN('sm-aq',LSN('sm-aq')+1);AD.pend=1}/* ən yüngül vəziyyətdə də 24 kadrdan azdır: növbəti başlanğıcda bir pillə aşağı */else if(TOUCH&&ms>42&&SET.q==='auto'&&autoQ()==='low'&&QX.n<2&&++AD.low>2){AD.low=0;LSN('sm-ax',QX.n+1);AD.pend=1}}}
  else{AD.bad=0;if(!AD.lk&&ms<T*1.07&&(AD.r>AD.fr||AD.k>AD.fk)&&(AD.ok+=win)>AD.wait){AD.ok=0;AD.up=0;AD.k>AD.fk?adSet(AD.r,AD.k-1):adSet(AD.r-1,AD.k);if(!AD.k)AD.cpu=0}}}
// ---------- kadr statistikası: orta və ən pis 1% ----------
const FT={a:new Float32Array(300),b:new Float32Array(300),i:0,n:0};
const ftAdd=r=>{FT.a[FT.i]=r;FT.i=(FT.i+1)%300;if(FT.n<300)FT.n++};
function ftGet(){if(!FT.n)return[0,0];let s=0;for(let i=0;i<FT.n;i++)s+=FT.b[i]=FT.a[i];const b=FT.b.subarray(0,FT.n).sort(),k=Math.max(1,Math.ceil(FT.n/100));let w=0;for(let i=0;i<k;i++)w+=b[FT.n-1-i];return[Math.round(FT.n/s),Math.round(k/w)]}
// ---------- kölgə qrupları: statik kölgəsalanlar 20 m-lik hissələrə birləşdirilir (yalnız mövqe), kölgə keçidində onlarla obyekt əvəzinə bir çağırış ----------
const SHGRP=[],SHC=20;
function shadowGroups(){const G_=new Map();for(const m of WCH){const M_=m.material;if(!m.castShadow||M_.alphaTest>0||M_.alphaMap||M_.displacementMap||m.isInstancedMesh)continue;const s=m.geometry.boundingSphere,u=m.userData,c=u.met?'m':u.fl>=0?'f'+u.fl:u.k==='twG'?'g':u.top<-.6?'u':'',big=s.radius>40?'b':'';
    const k=c+big+(M_.side===THREE.DoubleSide?'d':'')+'|'+Math.floor(s.center.x/SHC)+'|'+Math.floor(s.center.z/SHC);let a=G_.get(k);if(!a)G_.set(k,a={c,d:M_.side===THREE.DoubleSide,l:[]});a.l.push(m)}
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
  const F=!!(o||hi&&AD.k<1||!b.map)&&(flash.intensity>.5||!b.map),M_=moon.castShadow&&(far||!a.map||(AD.k>0&&!hi?/* əks olunma sönülüdür: ay kölgəsi fənər kölgəsi ilə eyni kadra düşmür */G.frame%(G.indoor?8:4)===2:!!o&&(G.indoor?G.frame%8===1:hi||G.frame%4===3)));if(M_){a.lx=moon.target.position.x;a.lz=moon.target.position.z}b.needsUpdate=F;a.needsUpdate=M_;sm.needsUpdate=F||M_}
// ---------- əks olunma: yer səthindən aşağı və ya görünməyəcək qədər xırda olanlar çəkilmir ----------
const RFX=new Set(['road','roadDry','pave','mark','mwet','grz','paper','leaf','shard','bottle','prod','prodE','floraG','sideP','sideL']);
const noRefl=o=>{o.traverse(q=>q.layers.set(6));return o};
// ---------- teksturalar yükləmə vaxtı GPU-ya ötürülür (oyunda ilk görünəndə donma olmasın), sonra şəkil mənbələri yaddaşdan silinir ----------
async function warmTex(bar){const T=new Set(),add=m=>{for(const k in m){const t=m[k];if(t&&t.isTexture&&t.image&&t.image.width&&!t.isRenderTargetTexture)T.add(t)}if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k].value;if(t&&t.isTexture&&!t.isDataTexture&&!t.isRenderTargetTexture&&t.image&&t.image.width)T.add(t)}};
  scene.traverse(o=>{for(const m of[].concat(o.material||[]))add(m)});for(const L of[MAT,GM])for(const k in L)L[k].isMaterial&&add(L[k]);for(const k in KIT)for(const m of[KIT[k].mat,...(KIT[k].tints||[]),KIT[k].gm])m&&add(m);
  // zəif telefonda 512-dən böyük toxumalar yarıya endirilir (videokart yaddaşı ~3 dəfə az)
  const S_=new Map();for(const t of T){const a=S_.get(t.source);a?a.push(t):S_.set(t.source,[t])}const im_=x=>x instanceof HTMLImageElement||x instanceof HTMLCanvasElement;
  const zip=etcInit(),NR=new Set();if(zip){const f=m=>m&&m.normalMap&&NR.add(m.normalMap.source);scene.traverse(o=>{for(const m of[].concat(o.material||[]))f(m)});for(const L of[MAT,GM])for(const k in L)f(L[k]);for(const k in KIT)for(const m of[KIT[k].mat,...(KIT[k].tints||[]),KIT[k].gm])f(m)}
  const US=new Map();for(const s of S_.keys())US.set(s.data,(US.get(s.data)||0)+1);
  let q=0,i=0;for(const[s,l]of S_){const im=s.data;let c=null;if(txHalf()&&im_(im)&&Math.max(im.width,im.height)>512&&!l.some(t=>t.userData.live)){const k=Math.max(im.width,im.height)>1024?1024/Math.max(im.width,im.height)*.75:.5;c=document.createElement('canvas');c.width=Math.max(4,im.width*k|0);c.height=Math.max(4,im.height*k|0);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);s.data=c;for(const k in PHO)if(PHO[k]===im)PHO[k]=c;if(im instanceof HTMLImageElement)im.removeAttribute('src');else im.width=im.height=0}
    for(const t of l)if(c)t.needsUpdate=true;renderer.initTexture(l[0]);if(zip&&texZip(l,NR.has(s))){/* açılmış şəkil dərhal yaddaşdan silinir (başqa tekstura eyni şəkli gözləmirsə) */US.set(im,US.get(im)-1);if(!US.get(im)){const st=s.data;for(const k in PHO)if(PHO[k]===im)PHO[k]=st;if(im instanceof HTMLImageElement)im.removeAttribute('src');else if(im instanceof HTMLCanvasElement)im.width=im.height=0}}else for(const t of l)renderer.initTexture(t);i++;q+=s.data.width*s.data.height;if(c&&TOUCH){const st={width:c.width,height:c.height};s.data=st;for(const k in PHO)if(PHO[k]===c)PHO[k]=st;c.width=c.height=0}if(q>6e6){q=0;await bar(.95+.03*i/S_.size,'Teksturalar yüklənir')}}
  if(!TOUCH)return;const seen=new Set();for(const t of T){const s=t.source,im=s.data;if(seen.has(s)||!im||!(im instanceof HTMLImageElement||im instanceof HTMLCanvasElement)||t.userData.live)continue;seen.add(s);const st={width:im.width,height:im.height};s.data=st;for(const k in PHO)if(PHO[k]===im)PHO[k]=st;if(im instanceof HTMLCanvasElement)im.width=im.height=0;else im.removeAttribute('src')}
  for(const k in PHO)if(PHO[k] instanceof HTMLImageElement){const im=PHO[k];PHO[k]={width:im.width,height:im.height};im.removeAttribute('src')}}
// GPU konteksti itərsə (telefon yaddaşı boşaldanda) qara ekranda qalmaq əvəzinə yenidən açılır; oyun son yoxlama nöqtəsindən davam edir
function ctxGuard(){renderer.debug.onShaderError=(g,p,v,f)=>{const s=(g.getShaderInfoLog(v)||'')+(g.getShaderInfoLog(f)||'')+(g.getProgramInfoLog(p)||'');console.error('şeyder',s);jlog('şeyder',s||'yığılmadı')};renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();jlog('videoçip','görüntü konteksti itdi');try{if(G.save&&G.save!==SV.last)saveRun()}catch(q){}if(TOUCH&&!document.hidden)LSN('sm-lite',1);G.mode='off';if(!window.__test)setTimeout(()=>location.reload(),600)})}
// görünməyən qrupların matrisləri (hovuzdakı zombilərin sümükləri) hesablanmır
const lazyMx=o=>{const f=o.updateMatrixWorld;o.updateMatrixWorld=function(x){if(this.visible&&!(this.frz&&this.mxd)){f.call(this,x);this.mxd=1}};return o};
// eyni materiallı kiçik hissələr → rəngi təpədə saxlanan bir həndəsə
function mergeTint(L){let nv=0,ni=0;for(const[g]of L){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}const P_=new Float32Array(nv*3),N_=new Float32Array(nv*3),C_=new Float32Array(nv*3),I_=new Uint16Array(ni),c=new THREE.Color();let v=0,i=0;for(const[g,x,y,z,col]of L){const p=g.attributes.position,n=g.attributes.normal;c.set(col);for(let k=0;k<p.count;k++){const o=(v+k)*3;P_[o]=p.getX(k)+x;P_[o+1]=p.getY(k)+y;P_[o+2]=p.getZ(k)+z;N_[o]=n.getX(k);N_[o+1]=n.getY(k);N_[o+2]=n.getZ(k);C_[o]=c.r;C_[o+1]=c.g;C_[o+2]=c.b}const q=g.index?g.index.count:p.count;for(let k=0;k<q;k++)I_[i++]=v+(g.index?g.index.getX(k):k);v+=p.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P_,3));g.setAttribute('normal',new THREE.BufferAttribute(N_,3));g.setAttribute('color',new THREE.BufferAttribute(C_,3));g.setIndex(new THREE.BufferAttribute(I_,1));g.computeBoundingSphere();return g}
// ---------- Frustum Culling: kameranın görmədiyi heç nə çəkilmir. Three.js yalnız kürə ilə yoxlayır; uzun, yastı hissələrin kürəsi çox böyükdür,
// ona görə kürədən keçən dünya parçaları əlavə olaraq öz qutusu ilə yoxlanır (əsas kamera, əks olunma və kölgə keçidində eyni qayda) ----------
// Bundan əlavə: (1) dumanın tam örtdüyü və ekranda 2 pikseldən xırda olanlar, (2) kölgəsi kadra düşə bilməyən kölgəsalanlar,
// (3) əks olunmada uzaq və xırda obyektlər çəkilmir. Hamısı ehtiyatlı hesablanır: şübhə varsa, obyekt çəkilir.
const FRC={n:0,cut:0,m:0,fd:1e9,off:false,F:new THREE.Frustum(),M:new THREE.Matrix4(),L:V3(),s:new THREE.Sphere(),c:V3(),e:V3(),px:.004};
// hər kadrın əvvəlində: kameranın öz piramidası, dumanın görünmə həddi, ayın istiqaməti
function frcFrame(){const f=FRC;f.M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert());f.F.setFromProjectionMatrix(f.M);f.c.setFromMatrixPosition(cam.matrixWorld);f.fd=scene.fog?2.3/scene.fog.density:1e9;f.L.copy(moon.target.position).sub(moon.position).normalize();f.px=(AD.k>3?5.5:1.1)/Math.max(1,RH()/(2*Math.tan(cam.fov*Math.PI/360)))}
const frcSee=(p,r)=>{const P_=FRC.F.planes;for(let i=0;i<6;i++)if(P_[i].distanceToPoint(p)<-r)return false;return true};
// kölgə silindri (kürə ay istiqamətində yerə qədər sürüşür) kadrın piramidasına toxunurmu
function frcShadow(s){const f=FRC,l=Math.max(0,(s.center.y+s.radius+4)/Math.max(.05,-f.L.y)),r=s.radius+2,P_=f.F.planes;f.e.copy(s.center).addScaledVector(f.L,l);for(let i=0;i<6;i++)if(P_[i].distanceToPoint(s.center)<-r&&P_[i].distanceToPoint(f.e)<-r)return false;return true}
function frustumInit(){const F=THREE.Frustum.prototype,f=F.intersectsObject;F.intersectsObject=function(o){const se=o.userData.see;if(se)return se(this,o);/* hərəkətsiz obyektin dünya kürəsi hazırdır: matrisə vurmaq lazım deyil */const b=o.userData.fbx;if(b){if(!this.intersectsSphere(o.userData.fbs))return false;FRC.n++;if(!this.intersectsBox(b)){FRC.cut++;return false}}else{if(!f.call(this,o))return false;FRC.n++}
    if(FRC.off||!FRC.m)return true;let s=o.userData.fbs;if(!s){const g=o.boundingSphere||o.geometry&&o.geometry.boundingSphere;if(!g)return true;s=FRC.s.copy(g).applyMatrix4(o.matrixWorld)}
    let ok=true;const mn=FRC.m===1&&this!==moon.shadow._frustum&&this!==flash.shadow._frustum;if(this===moon.shadow._frustum)ok=Q.shadow<2||G.indoor||frcShadow(s);else if(this!==flash.shadow._frustum&&!(o.material&&o.material.fog===false)){const d=s.center.distanceTo(FRC.c)-s.radius;ok=d<1||d<FRC.fd&&s.radius>d*(FRC.m===2?FRC.px*4:FRC.px)&&(FRC.m!==2||!TOUCH||d<50)}
    if(ok&&mn&&OC.on&&!ocSee(o,s))ok=false;if(!ok)FRC.cut++;return ok};
  const add=o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.fbx)return;if(o.isInstancedMesh){o.computeBoundingBox();o.computeBoundingSphere();o.userData.fbx=o.boundingBox.clone().applyMatrix4(o.matrixWorld);o.frustumCulled=true}else{const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.userData.fbx=g.boundingBox.clone().applyMatrix4(o.matrixWorld)}o.userData.fbs=o.userData.fbx.getBoundingSphere(new THREE.Sphere())};
  for(const m of WCH)add(m);for(const m of SHGRP)add(m);for(const m of IC.m)add(m);if(CT.g){CT.g.updateMatrixWorld(true);for(const m of CT.m)add(m);for(const m of CT.im2||[])add(m)}}
