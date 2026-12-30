// =====================================================================
//  UYĞUNLUQ: telefonun real yaddaşı, yüngül rejim, HDR yoxlaması, yarımçıq yükləmə, ekran tezliyi, Frustum Culling
// =====================================================================
if(!Array.prototype.at){const f=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]};for(const C of[Array,String,Float32Array,Uint8Array,Uint16Array])Object.defineProperty(C.prototype,'at',{value:f,configurable:true,writable:true})}
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
// ram — MB (APK bildirir; brauzerdə 0); force — bu açılışda seçilmiş keyfiyyətdən asılı olmayaraq yüngül rejim; hdr — çip HalfFloat buferə çəkə bilirmi
const DEV={ram:0,force:false,weak:false,hdr:true,small:false};
{let d={};try{if(window.AndroidApp&&AndroidApp.device)d=JSON.parse(AndroidApp.device())||{}}catch(e){}
  DEV.ram=+d.ram||0;const n=+lsGet('sm-ld')||0;lsSet('sm-ld',n+1); // yükləmə bitəndə silinir: iki dəfə yarımçıq qalıbsa, yüngül rejim
  if(n>=2)lsSet('sm-lite','1');DEV.force=!!d.lite||lsGet('sm-lite')==='1';
  const tc=matchMedia('(pointer:coarse)').matches;DEV.weak=tc&&(DEV.ram?DEV.ram<5000||!!d.low:(navigator.deviceMemory||4)<=2)}
function devUser(){DEV.force=false;lsSet('sm-lite',null);try{AndroidApp.liteOff()}catch(e){}} // keyfiyyəti özü seçdi
// yarımfloat buferə həqiqətən çəkilirmi (genişlənmənin adı kifayət deyil)
function hdrTest(g){let ok=false;try{const a=g.getExtension('EXT_color_buffer_float'),b=g.getExtension('EXT_color_buffer_half_float');if(a||b){const t=g.createTexture(),f=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,4,4,0,g.RGBA,g.HALF_FLOAT,null);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);g.deleteFramebuffer(f);g.deleteTexture(t)}}catch(e){}return ok&&!window.__nohdr}
// ---------- şəkillər: 6-6 açılır; xəta verən bir də yoxlanır, alınmasa boz ləkə qoyulur, oyun dayanmır ----------
function imgOpen(src){return new Promise(r=>{let n=0;const go=()=>{const im=new Image(),bad=()=>{if(n++<2)return setTimeout(go,60*n);const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,1024,1024);console.warn('şəkil açılmadı');r(c)},ok=()=>im.naturalWidth?r(im):bad();
  im.onload=()=>{im.onload=im.onerror=null;im.decode?im.decode().then(ok,ok):ok()};im.onerror=()=>{im.onload=im.onerror=null;bad()};im.src=src};go()})}
async function pool6(L,f){let i=0;await Promise.all(Array.from({length:6},async()=>{while(i<L.length)await f(L[i++])}))}
function shrink(im,m){const s=Math.min(1,m/Math.max(im.width,im.height));if(s>=1)return im;const c=document.createElement('canvas');c.width=Math.max(1,im.width*s|0);c.height=Math.max(1,im.height*s|0);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}
// ---------- ekranın tezliyi: 60 / 90 / 120 / 144 Hz ----------
const HZ={v:60,a:[],l:0,nx:0};
function hzAdd(t){const d=t-HZ.l;HZ.l=t;if(d<3||d>60)return;HZ.a.push(d);if(HZ.a.length<48)return;const m=HZ.a.sort((a,b)=>a-b)[12];HZ.a=[];let b=60;for(const h of[72,90,120,144,165])if(1000/m>h*.95)b=h;if(b>HZ.v)HZ.v=b}
// hədd ekranın tezliyinə tam bölünməsə də (90 Hz-də 60) orta sürət düzgün qalır
function hzSkip(t,lim){if(!lim||lim>=HZ.v*.97)return false;const T=1000/lim;if(t<HZ.nx-1.2)return true;HZ.nx+=T;if(HZ.nx<t+T*.25)HZ.nx=t+T;return false}
document.addEventListener('visibilitychange',()=>{HZ.v=60;HZ.a=[];HZ.l=0});
// ---------- köhnə WebView: "translate/scale" CSS xassələri yoxdursa, transform ilə ----------
const CSST='translate'in document.documentElement.style;
function mvEl(e,x,y,s=1){if(CSST){e.style.translate=x||y?`${x}px ${y}px`:'';e.style.scale=s!==1?s:'';return}e.style.transform='';if(!x&&!y&&s===1)return;const b=getComputedStyle(e).transform;e.style.transform=`translate(${x}px,${y}px) ${s!==1?`scale(${s}) `:''}${b&&b!=='none'?b:''}`}
// :has() əvəzi — sinif valideynə yazılır
const clsBody=(k,on)=>document.body.classList.toggle(k,!!on);
// ---------- Frustum Culling: kameranın görmədiyi heç nə çəkilmir. Three.js yalnız kürə ilə yoxlayır; uzun, yastı hissələrin kürəsi çox böyükdür,
// ona görə kürədən keçən dünya parçaları əlavə olaraq öz qutusu ilə yoxlanır (əsas kamera, əks olunma və kölgə keçidində eyni qayda) ----------
const FRC={n:0,cut:0};
function frustumInit(){const F=THREE.Frustum.prototype,f=F.intersectsObject;F.intersectsObject=function(o){if(!f.call(this,o))return false;const b=o.userData.fbx;if(!b)return true;FRC.n++;if(this.intersectsBox(b))return true;FRC.cut++;return false};
  const add=o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.fbx)return;if(o.isInstancedMesh){o.computeBoundingBox();o.computeBoundingSphere();o.userData.fbx=o.boundingBox.clone().applyMatrix4(o.matrixWorld);o.frustumCulled=true;return}const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.userData.fbx=g.boundingBox.clone().applyMatrix4(o.matrixWorld)};
  for(const m of WCH)add(m);for(const m of SHGRP)add(m);if(CT.g){CT.g.updateMatrixWorld(true);for(const m of CT.m)add(m);for(const m of CT.im2||[])add(m)}}
