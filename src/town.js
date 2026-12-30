// =====================================================================
//  ŞƏHƏR MƏRKƏZİ — metro tunelindən girilən sərbəst ərazi (missiya yoxdur)
//  Model: "City" — Voxelatio (CC BY 4.0). Ərazi x>300-dədir, öz keçid xəritəsi var.
// =====================================================================
const CT={on:false,ich:false,m:[],lamps:[],nav:null,old:null,im:[],j:null,t:null};
const CTP={in:[-19.5,-105.5],out:[348.6,131],end:[[455.4,-148.6,22,0],[309.4,-58.8,0,22],[570.4,-58.8,0,22],[570.4,51.5,0,30],[352.4,148.8,26,0],[455.4,148.8,22,0]]};

// ---------- yer və keçid xəritəsi ----------
const ctSide=(x,z)=>{const j=CT.j,i=(x-j.x0)/j.c|0,k=(z-j.z0)/j.c|0;return i>=0&&k>=0&&i<j.gx&&k<j.gz&&CT.gy[k*j.gx+i>>3]>>(7-(k*j.gx+i&7))&1};
{const f=groundY;groundY=function(x,z,y){return x>200?CT.j&&ctSide(x,z)?.15:0:f(x,z,y)}}
function ctNav(){const w=NAV.w,N={x0:CT.j.x0,z0:CT.j.z0,cs:.7,walk:new Uint8Array(w*NAV.h),cost:new Uint8Array(w*NAV.h),lk:new Map()};const o={...NAV};Object.assign(NAV,N);
  for(let k=0;k<NB;k++)for(let i=0;i<w;i++){const x=N.x0+(i+.5)*.7,z=N.z0+(k+.5)*.7;navCell(k*w+i,x,z,groundY(x,z))}
  // yalnız küçədən çatılan yer açıq qalır
  const W=N.walk,S=new Uint8Array(w*NB),q=[navB(455.4,-20)];S[q[0]]=1;while(q.length){const i=q.pop();for(const d of[1,-1,w,-w]){const j=i+d;if(j>=0&&j<w*NB&&W[j]&&!S[j]){S[j]=1;q.push(j)}}}for(let j=0;j<w*NB;j++)if(!S[j])W[j]=0;Object.assign(NAV,o);return N}
function ctSet(on,ich){ich=!!ich;on=!!on&&!!(ich?IC.j:CT.j);if(on===CT.on&&(!on||ich===CT.ich))return;if(CT.on){Object.assign(NAV,CT.old);NB=430;CT.on=CT.ich=false;if(!on)buildNav()}if(on){const N=ich?IC.nav:CT.nav??=ctNav();CT.old={x0:NAV.x0,z0:NAV.z0,cs:NAV.cs,w:NAV.w,walk:NAV.walk,cost:NAV.cost,lk:NAV.lk};const{nb,...n}=N;Object.assign(NAV,n);NB=nb||430;CT.on=true;CT.ich=ich}
  MNM.img={};if(CT.g)CT.g.visible=on&&!ich;if(IC.g)IC.g.visible=on&&ich;ctVis();for(const l of LIGHTS)if(l.ct)l.off=!on||!l.lit||(l.ct===2)!==ich}
// hansı xəritədəyik: false — əsas, 't' — mərkəz, 'i' — İçərişəhər
const ctAt=()=>CT.on?CT.ich?'i':'t':false,ctOut=()=>CT.ich?ICP.out:CTP.out;
{const f=buildNav;buildNav=function(){if(!CT.on)f()}}
{const f=cityEv;cityEv=function(p,E){if(!CT.on)f(p,E)}}
{const f=zoneName;zoneName=()=>CT.on?CT.ich?icName():'Şəhər mərkəzi':f()}
{const f=mapBig;mapBig=function(){if(!CT.on)return f();const c=$('bmc'),e=c.parentNode,d=Math.min(2,devicePixelRatio||1),w=e.clientWidth,h=e.clientHeight,X=NAV.w*NAV.cs,Y=NB*NAV.cs,s=Math.min(w/Y,h/X);c.width=Y*s*d;c.height=X*s*d;c.style.width=Y*s+'px';c.style.height=X*s+'px';drawMap(c.getContext('2d'),c.width,c.height,s*d,NAV.x0+X/2,NAV.z0+Y/2,Math.PI/2,d*clamp(s/1.9,.85,1.5),CT.ich);$('mpo').textContent=$('obj').textContent;$('mpz').textContent=zoneName()}}

// ---------- görünüş ----------
{const f=loadPhotos;loadPhotos=async function(){await f();if(!$('d-town'))return;CT.im=[PHO['town-a'],PHO['town-b']];delete PHO['town-a'];delete PHO['town-b'];CT.j=djson('town')}}
function ctMat(big){const m=new THREE.MeshStandardMaterial({roughness:.88,metalness:0,side:THREE.DoubleSide});let ar;
  if(big){const t=m.map=new THREE.Texture(CT.im[1]);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Q.aniso;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true}
  else{const n=CT.j.nl,c=document.createElement('canvas');const S=LITE?128:256;c.width=S;c.height=S*n;const g=c.getContext('2d',{willReadFrequently:true});for(let i=0;i<n;i++)g.drawImage(CT.im[0],0,i*256,256,256,0,i*S,S,S);ar=new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0,0,S,S*n).data.buffer),S,S,n);ar.format=THREE.RGBAFormat;ar.colorSpace=THREE.SRGBColorSpace;ar.wrapS=ar.wrapT=THREE.RepeatWrapping;ar.minFilter=THREE.LinearMipmapLinearFilter;ar.magFilter=THREE.LinearFilter;ar.generateMipmaps=true;ar.anisotropy=Math.min(4,Q.aniso);ar.needsUpdate=true}
  m.onBeforeCompile=s=>{s.uniforms.uNz=U.noise;if(!big)s.uniforms.uAr={value:ar};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float lay;varying float vWi;varying vec3 vPw,vNw;'+(big?'':'varying vec3 vAr;')).replace('#include <begin_vertex>','#include <begin_vertex>\nvWi=step(127.5,lay);vPw=position;vNw=normal;'+(big?'':'vAr=vec3(uv,mod(lay,128.));'));
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWi;varying vec3 vPw,vNw;uniform sampler2D uNz;float cWn,cWt;'+(big?'':'varying vec3 vAr;uniform mediump sampler2DArray uAr;')).replace('#include <map_fragment>',(big?'#include <map_fragment>':'{vec4 t=texture(uAr,vec3(vAr.xy,floor(vAr.z+.5)));diffuseColor.rgb*=t.rgb;}')+`
      vec3 cN=abs(vNw);vec2 cU=cN.y>.5?vPw.xz:cN.x>.5?vPw.zy:vPw.xy;float cL=dot(diffuseColor.rgb,vec3(.33));
      // yaxından baxanda kiçik foto-tekstura hamar görünməsin: iki miqyaslı kir və dənə
      float n1=texture2D(uNz,cU*.11).r,n2=texture2D(uNz,cU*1.7).g;diffuseColor.rgb*=(.62+n1*.55)*(.72+n2*.56);diffuseColor.rgb*=mix(1.,clamp(vPw.y*.16+.62,0.,1.),step(.05,vPw.y)*step(cN.y,.5));
      // gecə bəzi mənzillərdə işıq qalıb
      vec2 cI=floor(vec2(cU.x/3.4,vPw.y/3.1));float cR=fract(sin(dot(cI,vec2(12.9,78.2))+floor(vNw.x*2.+vNw.z*5.)*3.7)*43758.5);cWn=vWi*step(.955,cR)*step(cN.y,.5)*step(4.5,vPw.y)*(1.-smoothstep(.22,.5,cL));{vec2 q=abs(fract(vec2(cU.x/3.4,vPw.y/3.1))-.5);cWn*=(1.-smoothstep(.26,.30,q.x))*(1.-smoothstep(.20,.24,q.y));}cWt=step(cN.y,.5)>.5?0.:smoothstep(.45,.62,n1);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,cWt*step(vPw.y,.3));roughnessFactor=mix(roughnessFactor,.22,vWi*(1.-smoothstep(.05,.22,cL)));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.1,.62,.26)*cWn;')};
  m.customProgramCacheKey=()=>'town'+(big?1:0);return m}
function ctBuild(){const j=CT.j,g=CT.g=new THREE.Group();scene.add(g);g.visible=false;const b=b64buf(j.bin),N=j.nv;let o=0;const t=(T,n)=>{const a=new T(b,o,n);o+=n*T.BYTES_PER_ELEMENT;return a},px=[t(Uint16Array,N),t(Uint16Array,N),t(Uint16Array,N)],uv=[t(Int16Array,N),t(Int16Array,N)],nn=[t(Int8Array,N),t(Int8Array,N),t(Int8Array,N)],ly=t(Uint8Array,N);if(o%2)o++;const ix=new Uint16Array(b.slice(o,o+j.ni*2)),MT=[ctMat(false),ctMat(true)];
  for(const[v0,vn,i0,ic,big]of j.ch){const p=new Float32Array(vn*3),u=new Float32Array(vn*2),n=new Int8Array(vn*3);for(let i=0;i<vn;i++){for(let k=0;k<3;k++){p[i*3+k]=j.lo[k]+px[k][v0+i]/65535*(j.hi[k]-j.lo[k]);n[i*3+k]=nn[k][v0+i]}u[i*2]=uv[0][v0+i]/6000;u[i*2+1]=uv[1][v0+i]/6000}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(p,3));e.setAttribute('uv',new THREE.BufferAttribute(u,2));e.setAttribute('normal',new THREE.BufferAttribute(n,3,true));e.setAttribute('lay',new THREE.BufferAttribute(ly.slice(v0,v0+vn),1));e.setIndex(new THREE.BufferAttribute(ix.slice(i0,i0+ic),1));e.computeBoundingSphere();const m=new THREE.Mesh(e,MT[big]);m.receiveShadow=true;m.visible=false;g.add(m);CT.m.push(m)}
  ctProps(g);j.bin=null;CT.im=[]}
function ctVis(){icVis();const c=cam.position,D=Q.cull*(AD.k>2?.8:1.15);for(const m of CT.m){const s=m.geometry.boundingSphere;m.visible=CT.on&&!CT.ich&&Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<D}}
{const f=cullChunks;cullChunks=function(){f();if(CT.on||CT.g&&CT.g.visible||IC.g&&IC.g.visible)ctVis()}}
// küçə lampaları: dirək, qol, başlıq (nüsxələnən tor); işıqlar elektrik missiyasında yanır
const CTL=(()=>{const L=[],row=(x0,z0,x1,z1,ry,n)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;L.push([lerp(x0,x1,t),lerp(z0,z1,t),ry])}};row(344.2,130,344.2,-30,0,7);row(361.0,117,361.0,-20,Math.PI,6);row(447.0,130,447.0,-34,0,7);row(463.8,117,463.8,70,Math.PI,2);row(463.8,15,463.8,-32,Math.PI,2);row(447.0,-84,447.0,-138,0,3);row(463.8,-96,463.8,-126,Math.PI,2);row(322,-67.4,430,-67.4,-Math.PI/2,5);row(376,-50.4,436,-50.4,Math.PI/2,3);row(478,-67.4,560,-67.4,-Math.PI/2,4);row(490,-50.4,548,-50.4,Math.PI/2,3);row(478,39.8,560,39.8,-Math.PI/2,4);row(492,63.4,550,63.4,Math.PI/2,3);return L})();
{const f=solidFix;solidFix=function(){f();if(!CT.j)return;const j=CT.j;CT.gy=new Uint8Array(b64buf(j.gy));for(const[x,z,w,d,h]of j.col)collide(x,z,w,d,-.2,h,0,h<3?{see:1}:{});
  CTL.forEach(([x,z,ry],i)=>{collide(x,z,.3,.3,0,6,0,{see:1});const lx=x+Math.cos(ry)*1.75,lz=z-Math.sin(ry)*1.75,l=light(lx,6.1,lz,0xffa858,44,18,{halo:1.4,fl:i%7===3?.5:0});l.ct=1;l.dyn=1;l.lit=i%5!==2;l.off=true;CT.lamps.push(l)});
  for(const[x,z,w,d]of CTP.end)collide(x,z,w||.5,d||.5,-.2,3.6)}}
function ctProps(g){const inst=(geo,mat,L)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((M,i)=>m.setMatrixAt(i,M));m.receiveShadow=true;g.add(m);(CT.im2??=[]).push(m);return m},st=new THREE.MeshStandardMaterial({color:0x3c4144,roughness:.6,metalness:.5}),cn=new THREE.MeshStandardMaterial({map:MAT.con.map,normalMap:MAT.con.normalMap,color:0x9a968e,roughness:.92}),A=(x,y,z,ry,lx,ly,rz=0)=>TR(x,0,z,ry).multiply(TR(lx,ly,0,0,0,rz));
  inst(new THREE.CylinderGeometry(.06,.1,6.4,8),st,CTL.map(([x,z,r])=>A(x,0,z,r,0,3.2)));inst(new THREE.CylinderGeometry(.035,.05,1.75,6),st,CTL.map(([x,z,r])=>A(x,0,z,r,.85,6.42,-1.4)));CT.hd=inst(new THREE.BoxGeometry(.62,.09,.24),new THREE.MeshBasicMaterial(),CTL.map(([x,z,r])=>A(x,0,z,r,1.75,6.5)));CTL.forEach((_,i)=>CT.hd.setColorAt(i,_c.setRGB(...(i%5!==2?[5,2.9,1.2]:[.03,.03,.035]))));
  // karantin divarı: yolların ucundakı beton lövhələr
  const T=[];for(const[x,z,w,d]of CTP.end){const n=Math.round((w||d)/1.55);for(let i=0;i<n;i++){const u=(i+.5-n/2)*1.55,s=Math.sin(i*12.9+x)*.03;T.push(TR(x+(w?u:s*2),1.7,z+(w?s*2:u),(w?0:Math.PI/2)+s,s,s*.6))}}inst(new THREE.RoundedBoxGeometry(1.5,3.4,.34,1,.04),cn,T);inst(new THREE.RoundedBoxGeometry(1.5,.5,1.1,1,.06),cn,T.map(m=>m.clone().multiply(TR(0,-1.45,0))));
}
{const f=buildHeli;buildHeli=function(){if(CT.j)ctBuild();f()}}

// ---------- keçid: metro ↔ şəhər ----------
const ctFree=()=>!SH.on&&!G.wave&&!G.tour&&!G.boarding&&G.ev.radio===undefined&&!bossOn();
function ctTo(on,ich){while(Z.length)recycle(Z[0],0);director.q=0;const wi=CT.ich;ctSet(on,ich);const[x,z]=on?ctOut():wi?ICP.in:CTP.in,y=groundY(x,z,on?0:-5);P.p.set(x,y,z);P.v.set(0,0,0);P.yaw=on&&!CT.ich?0:-Math.PI/2;P.pit=0;
  M.forEach((m,i)=>{const q=snapNav(x+(on?i-1:1.4+i*.5)*1.3,z+(on?1.6:(i-1)*.9),y);m.p.set(q[0],groundY(q[0],q[1],y),q[1]);m.v.set(0,0,0);m.act=null;m.at=0;m.tz=null;m.stk=0;m.yaw=m.aimY=P.yaw+Math.PI});
  FLOW.compute(x,z,75,y);G.cmd=null;G.safe=G.time+3;HUD.dirty=1;cullChunks();if(on){HUD.zone(CT.ich?'İçərişəhər':'Şəhər mərkəzi');if(CT.ich)ambient(IC.OX-190,IC.OX+20,-110,130,16,'n,n,n,n,n,crw');else ambient(338,470,-66,112,14,'n,n,n,n,n,crw');for(let i=Z.length-1;i>=0;i--)if(Z[i].p.distanceTo(P.p)<14)recycle(Z[i],i)}else HUD.zone('Metro stansiyası')}
function ctGo(on,ich){if(CT.t||P.down)return;CT.t={on,ich,t:0};$('fade').classList.add('on')}
{const f=interactables;interactables=function(){const L=f();if(L||CT.t||P.drv||P.down)return L;const D=p=>Math.hypot(P.p.x-p[0],P.p.z-p[1]);if(CT.on)return D(ctOut())<2.6?[1,'Tunellə metroya qayıt',()=>ctGo(false)]:null;if(P.p.y>=-3||!ctFree())return null;const a=CT.j?D(CTP.in):99,b=IC.j?D(ICP.in):99;return Math.min(a,b)<2.6?b<a?[1,'Tunellə İçərişəhərə keç',()=>ctGo(true,true)]:[1,'Tunellə şəhər mərkəzinə keç',()=>ctGo(true)]:null}}
// şəhərdə əsas missiya gözləyir, tapşırıq sətri və nişan qayıdış yolunu göstərir
{const f=updMission;updMission=function(dt){if(CT.t){CT.t.t+=dt;if(CT.t.t>1.3){const{on,ich}=CT.t;CT.t=null;$('fade').classList.remove('on');if(!P.down)ctTo(on,ich)}}if(!CT.on)return f(dt);G.tm+=dt}}
for(let i=1;i<5;i++){const s=STG[i],o=s.o,w=s.w;s.o=()=>CT.on?(CT.ich?'İçərişəhəri gəz və ya metroya qayıt':'Şəhər mərkəzini gəz və ya metroya qayıt'):typeof o==='function'?o():o;s.w=()=>CT.on?[ctOut()[0],1.4,ctOut()[1]]:w()}
{const f=startAt;startAt=function(s){CT.t=null;ctSet(false);f(s)}}
{const f=toMenu;toMenu=function(){CT.t=null;ctSet(false);f()}}
