// =====================================================================
//  ŞƏHƏR MƏRKƏZİ — metrodan sonra, helikopterdən əvvəl 6 missiya
//  31 Şəhər mərkəzi → 32 Yanacaq → 33 Sağ qalanlar → 34 Elektrik → 35 Siqnal mayakı → 36 Karantin darvazası
//  Model: "City" — Voxelatio (CC BY 4.0), tools/town/bake.py hazırlayır. Ərazi x>300-dədir, öz keçid xəritəsi var.
// =====================================================================
const CT={on:false,m:[],o:[],lamps:[],nav:null,old:null,im:[],j:null};
const CTK=14,CTDEF=75,CT_ON=s=>s>=31&&s<=36;
const TSEQ=[20,21,22,23,24,31,32,33,34,35,36,25];CMP.nx=s=>TSEQ[TSEQ.indexOf(s)+1];
const CTP={fuel:[[317,-64.2,.4],[399.6,-16.5,1.2],[431.5,-47.2,-.5]],sos:[[348.8,60,1.57],[463.6,136.5,-1.57],[541,64.3,Math.PI]],box:[[340.9,-19.5,Math.PI/2],[566,-48.3,Math.PI],[443.9,104,Math.PI/2]],mast:[455.4,-59.5],gate:[455.4,-146.6],end:[[455.4,-148.6,22,0],[309.4,-58.8,0,22],[570.4,-58.8,0,22],[570.4,51.5,0,30],[352.4,148.8,26,0],[455.4,148.8,22,0]]};
const ctLeft=(L,k)=>{let b=null,d=1e9;L.forEach((p,i)=>{if((CMP.st[k]||0)>>i&1)return;const q=Math.hypot(p[0]-P.p.x,p[1]-P.p.z);if(q<d){d=q;b=p}});return b},ctN=k=>{const v=CMP.st[k]||0;return(v&1)+(v>>1&1)+(v>>2&1)},ctW=(L,k,h=1.2)=>{const p=ctLeft(L,k);return p&&[p[0],h,p[1]]};
const ctNear=()=>{let b=null,d=1e9;for(const q of Z){if(q.dead)continue;const l=q.p.distanceTo(P.p);if(l<d){d=l;b=q}}return b&&d>5?[b.p.x,b.p.y+2,b.p.z]:null};
STG[31]={n:mTag(25)+'Şəhər mərkəzi',s:[348.6,131,0],o:()=>'Küçəni yoluxmuşlardan təmizlə · '+Math.min(CMP.st.ck||0,CTK)+'/'+CTK,w:()=>ctNear()||[352.4,1.5,Math.max(-50,P.p.z-30)]};
STG[32]={n:mTag(26)+'Yanacaq',s:[352.4,20,0],o:()=>'Helikopter üçün yanacaq bidonlarını tap · '+ctN('fu')+'/3',w:()=>ctW(CTP.fuel,'fu',.8)};
STG[33]={n:mTag(27)+'Sağ qalanlar',s:[425,-58,Math.PI/2],o:()=>'Sağ qalanları tap və xilas et · '+ctN('sv')+'/3',w:()=>ctW(CTP.sos,'sv')};
STG[34]={n:mTag(28)+'Elektrik',s:[520,50,Math.PI/2],o:()=>'Küçə işıqlarını qoş: elektrik lövhələri · '+ctN('el')+'/3',w:()=>ctW(CTP.box,'el')};
STG[35]={n:mTag(29)+'Siqnal mayakı',s:[455.4,20,0],o:()=>CMP.st.mk===undefined?'Yolayrıcında siqnal mayakını qur':'Mayakı qoru · '+Math.floor(Math.min(CMP.st.mk,CTDEF))+'/'+CTDEF+' san',w:()=>CMP.st.mk===undefined||Math.hypot(P.p.x-CTP.mast[0],P.p.z-CTP.mast[1])>16?[CTP.mast[0],1.6,CTP.mast[1]]:null};
STG[36]={n:mTag(30)+'Karantin darvazası',s:[455.4,-50,0],o:()=>CMP.st.br?'Darvazadan xəstəxana həyətinə keç':'Darvazanı qoruyan nəhəngi dayandır',w:()=>{const q=CT.b;return!CMP.st.br&&q&&!q.dead&&q.p.distanceTo(P.p)<45?[q.p.x,q.p.y+2.8,q.p.z]:[CTP.gate[0],1.6,CTP.gate[1]]}};
STG[25].n=mTag(31)+'Helikopter';
CMP.go=function(s){if(!SH.camp||s!==this.nx(G.stage))return false;this.st={key:this.st.key,gate:this.st.gate};enter(s);return true};

// ---------- yer və keçid xəritəsi ----------
const ctSide=(x,z)=>{const j=CT.j,i=(x-j.x0)/j.c|0,k=(z-j.z0)/j.c|0;return i>=0&&k>=0&&i<j.gx&&k<j.gz&&CT.gy[k*j.gx+i>>3]>>(7-(k*j.gx+i&7))&1};
{const f=groundY;groundY=function(x,z,y){return x>200?CT.j&&ctSide(x,z)?.15:0:f(x,z,y)}}
function ctNav(){const w=NAV.w,N={x0:CT.j.x0,z0:CT.j.z0,cs:.7,walk:new Uint8Array(w*NAV.h),cost:new Uint8Array(w*NAV.h),lk:new Map()};const o={...NAV};Object.assign(NAV,N);
  for(let k=0;k<NB;k++)for(let i=0;i<w;i++){const x=N.x0+(i+.5)*.7,z=N.z0+(k+.5)*.7;navCell(k*w+i,x,z,groundY(x,z))}
  // yalnız küçədən çatılan yer açıq qalır
  const W=N.walk,S=new Uint8Array(w*NB),q=[navB(455.4,-20)];S[q[0]]=1;while(q.length){const i=q.pop();for(const d of[1,-1,w,-w]){const j=i+d;if(j>=0&&j<w*NB&&W[j]&&!S[j]){S[j]=1;q.push(j)}}}for(let j=0;j<w*NB;j++)if(!S[j])W[j]=0;Object.assign(NAV,o);return N}
function ctSet(on){on=!!on&&!!CT.j;if(on===CT.on)return;if(on){CT.nav??=ctNav();CT.old={x0:NAV.x0,z0:NAV.z0,cs:NAV.cs,walk:NAV.walk,cost:NAV.cost,lk:NAV.lk};Object.assign(NAV,CT.nav);CT.on=true}else{Object.assign(NAV,CT.old);CT.on=false;buildNav()}
  MNM.img={};CT.g.visible=on;ctVis();for(const l of LIGHTS)if(l.ct)l.off=!on||!l.lit}
{const f=buildNav;buildNav=function(){if(!CT.on)f()}}
{const f=cityEv;cityEv=function(p,E){if(!CT.on)f(p,E)}}
{const f=zoneName;zoneName=()=>CT.on?'Şəhər mərkəzi':f()}
{const f=mapBig;mapBig=function(){if(!CT.on)return f();const c=$('bmc'),e=c.parentNode,d=Math.min(2,devicePixelRatio||1),w=e.clientWidth,h=e.clientHeight,X=NAV.w*.7,Y=NB*.7,s=Math.min(w/Y,h/X);c.width=Y*s*d;c.height=X*s*d;c.style.width=Y*s+'px';c.style.height=X*s+'px';drawMap(c.getContext('2d'),c.width,c.height,s*d,NAV.x0+X/2,NAV.z0+Y/2,Math.PI/2,d*clamp(s/1.9,.85,1.5),false);$('mpo').textContent=$('obj').textContent;$('mpz').textContent=zoneName()}}

// ---------- görünüş ----------
{const f=loadPhotos;loadPhotos=async function(){await f();if(!$('d-town'))return;CT.im=[PHO['town-a'],PHO['town-b']];delete PHO['town-a'];delete PHO['town-b'];CT.j=djson('town')}}
function ctMat(big){const m=new THREE.MeshStandardMaterial({roughness:.88,metalness:0,side:THREE.DoubleSide});let ar;
  if(big){const t=m.map=new THREE.Texture(DEV.small?shrink(CT.im[1],512):CT.im[1]);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Q.aniso;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true}
  else{const n=CT.j.nl,c=document.createElement('canvas');const S=DEV.small?128:256;c.width=S;c.height=S*n;const g=c.getContext('2d',{willReadFrequently:true});for(let i=0;i<n;i++)g.drawImage(CT.im[0],0,i*256,256,256,0,i*S,S,S);ar=new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0,0,S,S*n).data.buffer),S,S,n);ar.format=THREE.RGBAFormat;ar.colorSpace=THREE.SRGBColorSpace;ar.wrapS=ar.wrapT=THREE.RepeatWrapping;ar.minFilter=THREE.LinearMipmapLinearFilter;ar.magFilter=THREE.LinearFilter;ar.generateMipmaps=true;ar.anisotropy=Math.min(4,Q.aniso);ar.needsUpdate=true}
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
function ctVis(){const c=cam.position,D=Q.cull*(AD.k>2?.8:1.15);for(const m of CT.m){const s=m.geometry.boundingSphere;m.visible=CT.on&&Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<D}for(const o of CT.o)o.g.visible=CT.on&&!o.off&&Math.hypot(o.g.position.x-c.x,o.g.position.z-c.z)<70}
{const f=cullChunks;cullChunks=function(){f();if(CT.g&&(CT.on||CT.g.visible))ctVis()}}
// küçə lampaları: dirək, qol, başlıq (nüsxələnən tor); işıqlar elektrik missiyasında yanır
const CTL=(()=>{const L=[],row=(x0,z0,x1,z1,ry,n)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;L.push([lerp(x0,x1,t),lerp(z0,z1,t),ry])}};row(344.2,130,344.2,-30,0,7);row(361.0,117,361.0,-20,Math.PI,6);row(447.0,130,447.0,-34,0,7);row(463.8,117,463.8,70,Math.PI,2);row(463.8,15,463.8,-32,Math.PI,2);row(447.0,-84,447.0,-138,0,3);row(463.8,-96,463.8,-126,Math.PI,2);row(322,-67.4,430,-67.4,-Math.PI/2,5);row(376,-50.4,436,-50.4,Math.PI/2,3);row(478,-67.4,560,-67.4,-Math.PI/2,4);row(490,-50.4,548,-50.4,Math.PI/2,3);row(478,39.8,560,39.8,-Math.PI/2,4);row(492,63.4,550,63.4,Math.PI/2,3);return L})();
{const f=solidFix;solidFix=function(){f();if(!CT.j)return;const j=CT.j;CT.gy=new Uint8Array(b64buf(j.gy));for(const[x,z,w,d,h]of j.col)collide(x,z,w,d,-.2,h,0,h<3?{see:1}:{});
  CTL.forEach(([x,z,ry],i)=>{collide(x,z,.3,.3,0,6,0,{see:1});const lx=x+Math.cos(ry)*1.75,lz=z-Math.sin(ry)*1.75,l=light(lx,6.1,lz,0xffa858,44,18,{halo:1.4,fl:i%7===3?.5:0});l.ct=1;l.dyn=1;l.p0=i%4===1;l.sec=x<400?0:z>10||x>470&&z>0?2:1;l.off=true;CT.lamps.push(l)});
  for(const[x,z,w,d]of CTP.end)collide(x,z,w||.5,d||.5,-.2,3.6)}}
// yanan lampalar: hər lövhə öz məhəlləsini işıqlandırır
function ctLamps(){const v=G.stage===25||G.stage>34?7:CMP.st.el||0;CT.lamps.forEach((l,i)=>{l.lit=l.p0||!!(v>>l.sec&1);l.off=!CT.on||!l.lit;CT.hd.setColorAt(i,_c.setRGB(...(l.lit?[5,2.9,1.2]:[.03,.03,.035])))});CT.hd.instanceColor.needsUpdate=true}
function ctProps(g){const inst=(geo,mat,L)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((M,i)=>m.setMatrixAt(i,M));m.receiveShadow=true;g.add(m);(CT.im2??=[]).push(m);return m},st=new THREE.MeshStandardMaterial({color:0x3c4144,roughness:.6,metalness:.5}),cn=new THREE.MeshStandardMaterial({map:MAT.con.map,normalMap:MAT.con.normalMap,color:0x9a968e,roughness:.92}),A=(x,y,z,ry,lx,ly,rz=0)=>TR(x,0,z,ry).multiply(TR(lx,ly,0,0,0,rz));
  inst(new THREE.CylinderGeometry(.06,.1,6.4,8),st,CTL.map(([x,z,r])=>A(x,0,z,r,0,3.2)));inst(new THREE.CylinderGeometry(.035,.05,1.75,6),st,CTL.map(([x,z,r])=>A(x,0,z,r,.85,6.42,-1.4)));CT.hd=inst(new THREE.BoxGeometry(.62,.09,.24),new THREE.MeshBasicMaterial(),CTL.map(([x,z,r])=>A(x,0,z,r,1.75,6.5)));ctLamps();
  // karantin divarı: yolların ucundakı beton lövhələr
  const T=[];for(const[x,z,w,d]of CTP.end){const n=Math.round((w||d)/1.55);for(let i=0;i<n;i++){const u=(i+.5-n/2)*1.55,s=Math.sin(i*12.9+x)*.03;T.push(TR(x+(w?u:s*2),1.7,z+(w?s*2:u),(w?0:Math.PI/2)+s,s,s*.6))}}inst(new THREE.RoundedBoxGeometry(1.5,3.4,.34,1,.04),cn,T);inst(new THREE.RoundedBoxGeometry(1.5,.5,1.1,1,.06),cn,T.map(m=>m.clone().multiply(TR(0,-1.45,0))));
  const mk=(L,k,fn)=>L.forEach((p,i)=>{const o={g:new THREE.Group(),p,i,k,off:true};fn(o.g,o);o.g.position.set(p[0],groundY(p[0],p[1]),p[1]);o.g.rotation.y=p[2];o.g.traverse(q=>{q.castShadow=q.receiveShadow=true});g.add(o.g);CT.o.push(o)}),a=(G_,w,h,d,x,y,z,m,r=.03)=>{const o=new THREE.Mesh(new THREE.RoundedBoxGeometry(w,h,d,2,Math.min(r,h/2.2,d/2.2,w/2.2)),m);o.position.set(x,y,z);G_.add(o);return o};
  const red=new THREE.MeshStandardMaterial({color:0x9c1f14,roughness:.45,metalness:.2}),gr=new THREE.MeshStandardMaterial({color:0x4d5a55,roughness:.55,metalness:.35}),dk=GM.dark;
  mk(CTP.fuel,'fu',(q)=>{for(const[x,z]of[[0,0],[.32,.12]]){a(q,.2,.46,.36,x,.24,z,red,.05);a(q,.05,.05,.26,x,.52,z,red,.02);a(q,.07,.07,.07,x,.52,z+.17,dk,.02);a(q,.206,.03,.3,x,.32,z,dk,.01)}});
  mk(CTP.box,'el',(q,o)=>{a(q,1.0,1.7,.5,0,.9,0,gr,.03);a(q,1.08,.08,.58,0,1.78,0,dk);a(q,1.06,.1,.56,0,.05,0,dk);for(const s of[-1,1]){a(q,.46,1.5,.02,s*.245,.92,.255,gr,.01);a(q,.03,.16,.03,s*.05,.95,.28,dk,.01)}o.l=a(q,.09,.09,.04,.32,1.5,.28,new THREE.MeshStandardMaterial({color:0x080808,emissive:0xff2418,emissiveIntensity:3}),.02);a(q,.18,.16,.01,-.25,1.35,.27,new THREE.MeshStandardMaterial({color:0xd8a013,roughness:.6}),.004)});
  for(const[x,z,r]of CTP.box)collide(x,z,1,.5,0,1.8,r,{see:1});
  mk([[...CTP.mast,0]],'mk',(q,o)=>{for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.5,6),gr),r=i*2.094;l.position.set(Math.cos(r)*.32,.62,Math.sin(r)*.32);l.quaternion.setFromUnitVectors(Y1,V3(-Math.cos(r)*.45,1,-Math.sin(r)*.45).normalize());q.add(l)}const m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,2,8),gr);m.position.y=2.1;q.add(m);a(q,.34,.26,.22,0,1.15,0,dk);o.l=a(q,.14,.18,.14,0,3.15,0,new THREE.MeshStandardMaterial({color:0x080808,emissive:0xff2418,emissiveIntensity:0}),.05)});
  // sağ qalanlar
  const K_=[KIT.elvin,KIT.aysel,KIT.murad];CT.s=CTP.sos.map((p,i)=>{const k=K_[i],r=new Rig(k);r.mesh.material=k.mat.clone();r.mesh.material.color.set([0x9fa9b8,0xc2a48c,0x8f9a86][i]);r.root.visible=false;scene.add(r.root);return{r,p:V3(p[0],0,p[1]),v:V3(),g:{group:new THREE.Group(),grip:V3(),fore:V3(),mag:V3()},d:{},dir:{x:0,z:1},yaw:p[2],aimY:p[2],aimP:0,cr:0,t:i*3,ph:0,rl:0,rec:0,tz:null,act:null,at:0,st:0}})}
{const f=campBuild;campBuild=function(){if(CT.j)ctBuild();f()}}

// ---------- keçid ----------
function ctTo(s,x,z,yaw){ctSet(CT_ON(s));for(let i=Z.length-1;i>=0;i--)recycle(Z[i],i);director.q=0;const y=groundY(x,z);P.p.set(x,y,z);P.v.set(0,0,0);P.yaw=yaw;P.pit=0;
  M.forEach((m,i)=>{const q=snapNav(x+(i-1)*1.3,z+(s===25?0:1.6),y);m.p.set(q[0],groundY(q[0],q[1]),q[1]);m.v.set(0,0,0);m.act=null;m.at=0;m.tz=null;m.stk=0;m.yaw=m.aimY=yaw+Math.PI});FLOW.compute(x,z,75,y);CMP.go(s);G.safe=G.time+3;ctVis()}
function ctFade(t,s,x,z,yaw,dt){t.fd=(t.fd||0)+dt;if(!t.fs){t.fs=1;$('fade').classList.add('on')}if(t.fd>1.1&&!P.down){$('fade').classList.remove('on');ctTo(s,x,z,yaw)}}

// ---------- missiyalar ----------
{const f=campEnter;campEnter=function(s,ck){if(!CT_ON(s))return f(s,ck);G.cmd=null;G.stage=s;G.tm=0;if(!ck)G.ck=s;HUD.zone(STG[s].n);HUD.dirty=1;SH.calm=false;const t=CMP.st,p=P.p,amb=(n,k='n')=>ambient(p.x-60,p.x+60,p.z-60,p.z+60,n,k);
  if(s===31){ambient(343,362,-40,112,ck?Math.max(4,CTK-(t.ck||0)):10,'n,n,n,n,n,crw');if(!ck)say('d1',0,'Metronun yuxarı çıxışı uçub, tunel bizi şəhər mərkəzinə çıxardı. Birlikdə hərəkət edin!',4.5)}
  if(s===32){amb(7);ambient(380,440,-66,-50,3);if(!ck)say('d2',1,'Helikopterin yanacağı azdır. Üç bidon tapmalıyıq.')}
  if(s===33){amb(7);if(!ck)say('d3',2,'Kömək çağırırlar! Sağ qalanlar var, onları tapaq.')}
  if(s===34){amb(8,'n,n,n,crw');if(!ck)say('d4',1,'Qaranlıqda darvazanı görmürük. Elektrik lövhələrini qoşaq.')}
  if(s===35){amb(6);if(!ck)say('d5',0,'Yolayrıcında siqnal mayakını qurun, pilot bizi görsün.')}
  if(s===36){amb(5);if(!ck)say('d6',2,'Şimaldakı darvaza xəstəxana həyətinə çıxır. Ora gedirik.')}
  if(ck)for(let i=Z.length-1;i>=0;i--)if(Z[i].p.distanceTo(P.p)<11)recycle(Z[i],i);ctObj();ctLamps();
  if(!ck){sound('radio',null,.5);setTimeout(()=>G.mode==='play'&&toast('Yadda saxlanıldı',STG[s].n),1200)}checkpoint()}}
// hansı əşya görünür
function ctObj(){const s=G.stage,t=CMP.st;for(const o of CT.o)o.off=o.k==='fu'?s!==32||!!((t.fu||0)>>o.i&1):o.k==='mk'?!(s===35&&t.mk!==undefined||s===36):false;for(const o of CT.o)if(o.k==='el')o.l.material.emissive.set(s>34||(t.el||0)>>o.i&1?0x40ff80:0xff2418);
  CT.b=s===36?CT.b:null;CT.s.forEach((m,i)=>{const on=CT.on&&s===33&&!((t.sv||0)>>i&1);if(on){m.st=0;m.p.set(CTP.sos[i][0],0,CTP.sos[i][1]);m.p.y=groundY(m.p.x,m.p.z);m.v.set(0,0,0);m.yaw=m.aimY=CTP.sos[i][2]}else if(m.st!==1)m.r.root.visible=false;m.on=on||m.st===1&&CT.on});ctVis()}
{const f=campUpd;campUpd=function(dt){const s=G.stage,t=CMP.st;if(!CT_ON(s))return f(dt);if(!CT.on)return;const p=P.p;
  if(s===31){if(p.z<60&&!t.h1){t.h1=1;director.horde(6);director.spawn('scr')}if(G.frame%60===0&&liveZ()+director.q<Math.min(8,CTK-(t.ck||0)))director.horde(3);if((t.ck||0)>=CTK)CMP.go(32)}
  else if(s===32){if(ctN('fu')>=3)CMP.go(33)}
  else if(s===33){if(ctN('sv')>=3&&CT.s.every(m=>m.st!==1))CMP.go(34)}
  else if(s===34){if(ctN('el')>=3)CMP.go(35)}
  else if(s===35){if(t.mk!==undefined){t.mk+=dt;HUD.timer('Mayak siqnal ötürür',1-t.mk/CTDEF,Math.max(0,CTDEF-t.mk));if(G.frame%30===0)HUD.dirty=1;const W=[[2,10,0],[20,8,1],[38,9,0],[55,10,1]];t.mw=t.mw||0;while(t.mw<4&&t.mk>W[t.mw][0]){director.horde(W[t.mw][1]);if(W[t.mw][2])director.spawn(t.mw>1?'crw':'scr');t.mw++}if(director.tr>3)director.tr=3;if(t.mk>=CTDEF){HUD.timer();HUD.say('Radio','“Qartal-1” eşidir. Siqnalınızı aldıq. Xəstəxananın həyətində görüşürük.',5,'#ffcb7a');CMP.go(36)}}}
  else if(s===36){if(!t.br){if(!CT.b&&p.z<-74){const q=snapNav(455.4,-128,0),b=spawnZ('bru',q[0],q[1],{alert:true});if(b){b.hp*=1.7;b.mx=b.hp;b.sp=3.4;CT.b=b;director.horde(7);sound('roar',b.p,1.6,{ref:12});mateSay(M[0],'Nəhəng gəlir! Məsafə saxla!',3)}}if(CT.b&&CT.b.dead){t.br=1;HUD.dirty=1;HUD.zone('Darvaza açıqdır');checkpoint()}else if(CT.b&&!Z.includes(CT.b))CT.b=null}
    else if(t.fd||t.xo)ctFade(t,25,41.5,-145,-1.5,dt)}
  const mk=CT.o.find(o=>o.k==='mk');if(mk&&!mk.off)mk.l.material.emissiveIntensity=U.time.value%1<.35?7:.3;
  for(const m of CT.s)if(m.on)ctSos(m,dt);
  if((CMP.as=(CMP.as||0)+dt)>25&&!P.down&&!SH.act&&P.ground&&!G.nearZ&&!t.fd){CMP.as=0;checkpoint()}}}
// sağ qalan: oturub gözləyir, xilas olunanda qrupun arxasınca təhlükəsiz tərəfə qaçır
function ctSos(m,dt){m.t+=dt;const d=m.p.distanceTo(cam.position);m.r.root.visible=d<60;if(m.st===0){if(d<60)resAnim(m,dt,true);return}m.tm-=dt;if(m.tm<=0&&d>4||m.tm<-4){m.st=2;m.on=false;m.r.root.visible=false;return}
  if(FLOW.dir(m.p.x,m.p.z,m.dir,m.p.y)){m.v.x+=(-m.dir.x*4-m.v.x)*Math.min(1,dt*5);m.v.z+=(-m.dir.z*4-m.v.z)*Math.min(1,dt*5)}m.p.addScaledVector(m.v,dt);resolve(m.p,.3,m.p.y,1.6);m.p.y=groundY(m.p.x,m.p.z);if(m.v.length()>.4)m.aimY=Math.atan2(m.v.x,m.v.z);resAnim(m,dt)}
{const f=metaKill;metaKill=function(q,src,part){f(q,src,part);if(SH.camp&&G.stage===31&&CT.on){const t=CMP.st;t.ck=(t.ck||0)+1;HUD.dirty=1}}}
{const f=metroUpd;metroUpd=function(dt,t){if(!CT.j||t.k<MKILL||!t.boss||!t.gate2)return f(dt,t);if((t.out=(t.out||0)+dt)>2.5){if(!t.tl){t.tl=1;say('d0',0,'Tunellə şəhər mərkəzinə keçirik!')}if(t.out>4)ctFade(t,31,348.6,131,0,dt)}}}
{const f=shInter;shInter=function(chk){f(chk);if(!SH.camp||SH.act||!CT.on)return;const s=G.stage,t=CMP.st,L=(A,k,h,r,txt,sec,fn)=>A.forEach((p,i)=>{if((t[k]||0)>>i&1)return;chk(p[0],groundY(p[0],p[1])+h,p[1],r,txt,()=>{t[k]=(t[k]||0)|1<<i;fn(i,p);HUD.dirty=1;ctObj();checkpoint()},sec)});
  if(s===32)L(CTP.fuel,'fu',.4,2.6,'Yanacaq bidonu — götür',0,(i)=>{sound('pick',null,.8);HUD.note('Yanacaq: '+ctN('fu')+'/3');director.horde(5+i)});
  if(s===33)L(CTP.sos,'sv',.8,2.8,'Sağ qalana kömək et (basıb saxla)',1.6,(i)=>{const m=CT.s[i];m.st=1;m.tm=7;m.on=true;HUD.say(['Kamran','Nigar','Rauf'][i],['Sağ olun! Artıq ümidimi itirmişdim.','Allah sizi qorusun! Qaçıram, arxamı qoruyun!','Dostlar, sizi gözləyirdik!'][i],3,'#ffe9c0');sound('med',m.p,.7);director.horde(6);if(i===1)director.spawn('scr')});
  if(s===34)L(CTP.box,'el',1,2.6,'Elektrik lövhəsini qoş (basıb saxla)',1.4,()=>{sound('gen',null,.4);G.lf=.5;HUD.note('İşıq qoşuldu: '+ctN('el')+'/3');ctLamps();director.horde(7)});
  if(s===35&&t.mk===undefined)chk(CTP.mast[0],1,CTP.mast[1],3.2,'Siqnal mayakını qur (basıb saxla)',()=>{t.mk=0;t.mw=0;ctObj();sound('radio',null,.7);mateSay(M[0],'Mayak işləyir. Hamısı bura gələcək, hazır olun!',3);HUD.dirty=1},1.6);
  if(s===36&&t.br&&!t.xo)chk(CTP.gate[0],1.4,CTP.gate[1]-1.6,3.6,'Darvazadan keç',()=>{t.xo=1})}}

// ---------- yaddaş və menyu ----------
{const f=checkpoint;checkpoint=function(){if(CMP.st.fd)return;f();const o=G.save;if(SH.camp&&o&&o.st)for(const k of['mk','mw','xo','fd','fs','tl'])delete o.st[k]}}
{const f=startAt;startAt=function(s){$('fade').classList.remove('on');HUD.timer();if(CT_ON(s)&&!CT.j)s=25;ctSet(CT_ON(s));f(s);if(CT.g)ctObj(),ctLamps()}}
{const f=toMenu;toMenu=function(){ctSet(false);f()}}
