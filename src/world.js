// =====================================================================
//  DÜNYA: prosedur PBR teksturaları, həndəsə, toqquşma, naviqasiya
// =====================================================================
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let _seed=7;const srnd=()=>{_seed=(_seed*1664525+1013904223)>>>0;return _seed/4294967296};
const sr=(a,b)=>a+srnd()*(b-a), rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];

// ---------- təkrarlanan səs-küy (tileable noise) ----------
function noiseField(S,base,oct,seed,gain=.5){
  const out=new Float32Array(S*S);let amp=1,tot=0;
  for(let o=0;o<oct;o++){const P=base<<o;if(P>S)break;const g=new Float32Array(P*P);let s=seed*9973+o*131+1;
    for(let i=0;i<P*P;i++){s=(s*1664525+1013904223)>>>0;g[i]=s/4294967296}
    const xi=new Int32Array(S),xf=new Float32Array(S);for(let x=0;x<S;x++){const f=x*P/S;xi[x]=f|0;const t=f-xi[x];xf[x]=t*t*(3-2*t)}
    for(let y=0;y<S;y++){const a=xi[y]*P,b=((xi[y]+1)%P)*P,ty=xf[y];for(let x=0;x<S;x++){const i=xi[x],j=(i+1)%P,tx=xf[x];const p=g[a+i]+(g[a+j]-g[a+i])*tx,q=g[b+i]+(g[b+j]-g[b+i])*tx;out[y*S+x]+=amp*(p+(q-p)*ty)}}
    tot+=amp;amp*=gain}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out}
function mkTex(S,fn,data){ // fn(i,x,y)->[r,g,b]
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data;
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const r=fn(i,x,y);d[i*4]=r[0];d[i*4+1]=r[1];d[i*4+2]=r[2];d[i*4+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Q.aniso;if(!data)t.colorSpace=THREE.SRGBColorSpace;return t}
function normalFrom(S,h,k){return mkTex(S,(i,x,y)=>{const l=h[y*S+(x+S-1)%S],r=h[y*S+(x+1)%S],u=h[((y+S-1)%S)*S+x],d=h[((y+1)%S)*S+x];let nx=(l-r)*k,ny=(d-u)*k;const q=1/Math.sqrt(nx*nx+ny*ny+1);return[(nx*q*.5+.5)*255,(ny*q*.5+.5)*255,(q*.5+.5)*255]},true)}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=Q.aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}

const U={time:{value:0},noise:{value:null},wet:{value:1},refl:{value:null},reflOn:{value:0},reflM:{value:new THREE.Matrix4()},reflY:{value:0},det:{value:1},lit:{value:1}};
const MAT={},NOFOG={};
// ümumi dünya şeyderi: çirk, yaşlıq, gölməçə, əks olunma
function enhance(m,o={}){const rf=o.puddle||o.refl;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.time,uNoise:U.noise,uRefl:U.refl,uReflOn:U.reflOn,uReflM:U.reflM,uReflY:U.reflY,uDet:U.det});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*objectNormal;');
    let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform float uTime,uReflOn,uReflY,uDet;uniform sampler2D uNoise,uRefl;uniform mat4 uReflM;float pud=0.;vec2 rip=vec2(0.),bmp=vec2(0.);');
    f=f.replace('#include <color_fragment>',`#include <color_fragment>
      float up=smoothstep(.6,.95,normalize(vWN).y);
      vec2 mp=abs(vWN.y)>.6?vW.xz:(abs(vWN.x)>abs(vWN.z)?vW.zy:vW.xy);
      float mac=texture2D(uNoise,mp*.041).r*.6+texture2D(uNoise,mp*.23+.3).g*.4;
      diffuseColor.rgb*=mix(1.,.45+1.05*mac,${(o.macro??.8).toFixed(2)});
      ${o.grime?`float st=texture2D(uNoise,vec2(mp.x*.35,mp.y*.03)).g;diffuseColor.rgb*=mix(1.,.45,smoothstep(.5,.72,st)*(1.-up)*.8);diffuseColor.rgb*=mix(.55,1.,smoothstep(0.,1.3,abs(vW.y+.1)));`:''}
      ${o.puddle?`float pn=texture2D(uNoise,vW.xz*.055).r*.65+texture2D(uNoise,vW.xz*.19+.5).r*.35;pud=up*smoothstep(${(o.pl??.458).toFixed(3)},${((o.pl??.458)+.06).toFixed(3)},pn);diffuseColor.rgb*=mix(${o.still?'1.,.4':'.62,.28'},pud);`:o.wet?`diffuseColor.rgb*=mix(1.,.72,up);`:''}`);
    // yaş səth: rütubət pürüzlülüyü azaldır, gölməçə onu demək olar sıfırlayır
    f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      ${o.puddle?`roughnessFactor=mix(roughnessFactor*${o.still?'1.':'.62'},.05,pud);`:o.wet?`roughnessFactor*=mix(.95,.45,up);`:''}`);
    f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      #ifdef USE_NORMALMAP_TANGENTSPACE
      {float nd=length(vViewPosition),df=uDet*(1.-smoothstep(2.5,9.,nd));if(df>.01){vec2 dn=texture2D(normalMap,vNormalMapUv*5.37+.21).xy*2.-1.;normal=normalize(normal+tbn*vec3(dn*df*.55,0.));}}
      #endif
      bmp=(vec4(normal-normalize(vNormal),0.)*viewMatrix).xz;
      ${o.puddle?`${o.still?'':`{vec2 c=vW.xz*2.2;for(int k=0;k<2;k++){vec2 id=floor(c),fr=fract(c)-.5;vec4 h=texture2D(uNoise,(id+.5)/64.);fr+=(h.rg-.5)*.7;float t=fract(uTime*1.3+h.b*7.+h.r*13.);float d=length(fr);float w=sin((d-t*.5)*42.)*smoothstep(.09,0.,abs(d-t*.5))*(1.-t);rip+=normalize(fr+1e-4)*w;c=c*1.7+13.;}}`}
      vec3 vn=(viewMatrix*vec4(normalize(vec3(rip.x*.35,1.,rip.y*.35)),0.)).xyz;normal=normalize(mix(normal,vn,pud*.94));`:''}`);
    // müstəvi əks olunma: dünya nöqtəsi güzgü kamerasına proyeksiya edilir, bulanıqlıq pürüzlülükdən asılıdır
    if(rf)f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(uReflOn>.5&&up>.5&&abs(vW.y-uReflY)<.2){vec3 vd=cameraPosition-vW;float vl=length(vd);vd/=vl;float fr=pow(1.-clamp(vd.y,0.,1.),4.);
        vec2 o=mix(bmp*.32,rip*.10,pud)*min(vl,9.);vec2 al=normalize(vd.xz+1e-4)*min(vl,14.)*.05*(1.-pud);float ld=mix(${o.puddle?'1.3':'1.0'}+roughnessFactor*1.4,.0,pud);vec3 r=vec3(0.);
        for(int k=0;k<3;k++){vec2 pw=vW.xz+o+al*(float(k)-1.);vec4 q=uReflM*vec4(pw.x,uReflY,pw.y,1.);r+=textureLod(uRefl,clamp(q.xy/q.w,.002,.998),ld).rgb;}r/=3.;
        totalEmissiveRadiance+=min(r,vec3(1.8))*mix(${o.puddle&&!o.still?'.13+.45*fr':o.still?'.02+.16*fr':'.09+.60*fr'},.20+.75*fr,pud);}`);
    s.fragmentShader=f};
  m.customProgramCacheKey=()=>JSON.stringify(o);return m}

// AO (R), pürüzlülük (G), metallıq (B) bir teksturada; AO hündürlük xəritəsinin oyuqlarından hesablanır
function ormFrom(S,h,rough,metal){const R=Math.max(2,S>>7),n=2*R+1,t=new Float32Array(S*S),b=new Float32Array(S*S);
  for(let y=0;y<S;y++){let a=0;for(let k=-R;k<=R;k++)a+=h[y*S+(k+S)%S];for(let x=0;x<S;x++){t[y*S+x]=a/n;a+=h[y*S+(x+R+1)%S]-h[y*S+(x-R+S)%S]}}
  for(let x=0;x<S;x++){let a=0;for(let k=-R;k<=R;k++)a+=t[((k+S)%S)*S+x];for(let y=0;y<S;y++){b[y*S+x]=a/n;a+=t[((y+R+1)%S)*S+x]-t[((y-R+S)%S)*S+x]}}
  return mkTex(S,(i,x,y)=>[clamp(1-Math.max(0,b[i]-h[i])*2.6,.25,1)*255,clamp(rough(i,x,y),.04,1)*255,metal?clamp(metal(i,x,y))*255:0],true)}
const pbr=(orm,o)=>new THREE.MeshStandardMaterial({roughness:1,roughnessMap:orm,aoMap:orm,vertexColors:true,...o});
// ambientCG foto-skanları (CC0): səki daşı və ofis fasadı
const PHO={};
async function loadPhotos(){await Promise.all(['pave-c','pave-n','pave-o','office-c','office-e','office-o'].map(async k=>{const im=new Image();im.src=$('d-'+k).textContent;await im.decode();$('d-'+k).remove();PHO[k]=im}))}
function photoTex(k,data){const t=new THREE.Texture(PHO[k]);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Q.aniso;if(!data)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
function photoPix(im,S,sy=0,sh=im.height){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,sy,im.width,sh,0,0,S,S);return g.getImageData(0,0,S,S).data}
function photoORM(k,S=1024){const[a,r,m]=[0,1,2].map(i=>photoPix(PHO[k],S,i*1024,1024)),c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S);for(let i=0;i<S*S*4;i+=4){im.data[i]=a[i];im.data[i+1]=r[i];im.data[i+2]=m[i];im.data[i+3]=255}g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Q.aniso;return t}
function buildMaterials(){
  const S=Q.tex,NK=S/512>1?S/512:1;
  const n1=noiseField(256,4,6,3),n2=noiseField(256,8,5,9),n3=noiseField(256,64,2,5);
  U.noise.value=mkTex(256,i=>[clamp((n1[i]-.5)*1.7+.5)*255,clamp((n2[i]-.5)*1.7+.5)*255,n3[i]*255],true);
  const fine=noiseField(S,S>>2,2,11,.8),mid=noiseField(S,16,5,21),big=noiseField(S,4,6,31);
  const crack=noiseField(S,6,5,41),cr=i=>1-sstep(0,.018,Math.abs(crack[i]-.5));
  // asfalt
  let h=new Float32Array(S*S);for(let i=0;i<h.length;i++)h[i]=fine[i]*.7+mid[i]*.5-cr(i)*.6;
  const asphN=normalFrom(S,h,2.6*NK),asph=mkTex(S,i=>{const v=38+fine[i]*46+(mid[i]-.5)*30-cr(i)*24;return[v,v*.99,v*.97]});
  const asphR=ormFrom(S,h,i=>.93-fine[i]*.3+cr(i)*.08+(mid[i]-.5)*.22);
  MAT.road=enhance(pbr(asphR,{map:asph,normalMap:asphN}),{puddle:1,macro:.55});
  MAT.roadDry=enhance(pbr(asphR,{map:asph,normalMap:asphN,roughness:.8}),{macro:.9,puddle:1,still:1,pl:.56});
  // beton
  h=new Float32Array(S*S);for(let i=0;i<h.length;i++)h[i]=mid[i]*.6+fine[i]*.18-cr(i)*.35-Math.pow(clamp((fine[i]-.78)*5),2)*.7;
  const conN=normalFrom(S,h,2.6*NK),con=mkTex(S,i=>{const v=112+(big[i]-.5)*70+(fine[i]-.5)*26-cr(i)*55;return[v,v*.975,v*.93]});
  const conR=ormFrom(S,h,i=>.88+(big[i]-.5)*.3-(fine[i]-.5)*.12+cr(i)*.1);
  MAT.con=enhance(pbr(conR,{map:con,normalMap:conN}),{grime:1,wet:1});
  MAT.conIn=enhance(pbr(conR,{map:con,normalMap:conN,roughness:.94}),{macro:.9});
  // suvaq (soyulmuş, altından kərpic görünür)
  h=new Float32Array(S*S);const pe=new Float32Array(S*S),bh=8,bw=4,PB=photoPix(PHO['pave-c'],S>>1),PA=photoPix(PHO['pave-o'],S>>1,0,1024),pi_=(x,y)=>((y%(S>>1))*(S>>1)+x%(S>>1))*4;
  const br=(x,y)=>{const r=(y/S*bh*2)|0,fy=y/S*bh*2-r;let u=x/S*bw+(r&1)*.5;const c=Math.floor(u),fx=u-c;const m=Math.min(fx,1-fx)*2.2<.09||Math.min(fy,1-fy)<.085;return[m,((c%bw+bw)%bw*7+r*13)%11/11]};
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){pe[i]=sstep(.63,.645,big[i]*.75+mid[i]*.25);h[i]=pe[i]?(PA[pi_(x,y)]/255-1)*.8+fine[i]*.12:.55+mid[i]*.22+fine[i]*.12-cr(i)*.25}
  const plN=normalFrom(S,h,2.8*NK),pl=mkTex(S,(i,x,y)=>{if(pe[i]>.5){const k=pi_(x,y);return[PB[k]*1.02,PB[k+1]*.92,PB[k+2]*.88]}const v=150+(big[i]-.5)*60+(fine[i]-.5)*18-cr(i)*60;return[v,v*.97,v*.9]});
  const plR=ormFrom(S,h,i=>pe[i]>.5?.96:.80+(mid[i]-.5)*.3+cr(i)*.12);
  MAT.plaster=enhance(pbr(plR,{map:pl,normalMap:plN}),{grime:1,wet:1});
  MAT.plasterIn=enhance(pbr(plR,{map:pl,normalMap:plN,roughness:.95}),{macro:.9});
  const paveO=photoORM('pave-o');MAT.pave=enhance(pbr(paveO,{map:photoTex('pave-c'),normalMap:photoTex('pave-n',1)}),{puddle:1,pl:.50,macro:.55});
  MAT.office=new THREE.MeshStandardMaterial({map:photoTex('office-c'),emissiveMap:photoTex('office-e'),emissive:0xffffff,emissiveIntensity:.34,vertexColors:true});{const o=photoORM('office-o');MAT.office.roughnessMap=MAT.office.metalnessMap=MAT.office.aoMap=o;MAT.office.roughness=1;MAT.office.metalness=.8;MAT.office.envMapIntensity=1.6}
  // işıqlı pəncərələr seyrəkdir: şəhər qaralıb
  MAT.office.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{vec2 id=floor(vEmissiveMapUv*vec2(8.,8.));float r=fract(sin(dot(id,vec2(12.7,78.2)))*43758.5);totalEmissiveRadiance*=step(.80,r)*(.5+.8*fract(r*37.))*mix(vec3(1.),vec3(1.25,.92,.6),step(.9,r));}')};
  // kafel
  h=new Float32Array(S*S);const tl=(x,y)=>{const u=x/S*4%1,v=y/S*4%1;return Math.min(u,1-u,v,1-v)<.018};
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++)h[i]=tl(x,y)?0:.4+mid[i]*.05-cr(i)*.4;
  MAT.tile=enhance(pbr(ormFrom(S,h,(i,x,y)=>tl(x,y)?.9:.16+sstep(.42,.68,big[i]*.6+mid[i]*.4)*.5+cr(i)*.4),{map:mkTex(S,(i,x,y)=>{const q=((x/S*4|0)*3+(y/S*4|0)*5)%7;const v=tl(x,y)?52:138+q*4+(mid[i]-.5)*50-cr(i)*70;return[v,v*.98,v*.92]}),normalMap:normalFrom(S,h,2*NK),}),{macro:1,refl:1});
  // metal, taxta
  h=new Float32Array(S*S);for(let i=0;i<h.length;i++)h[i]=mid[i]*.4+fine[i]*.15;const rustN=normalFrom(S,h,1.6*NK);
  const rs=i=>sstep(.52,.62,big[i]*.6+mid[i]*.4),metR=ormFrom(S,h,i=>lerp(.36+fine[i]*.18,.93,rs(i)),i=>lerp(.85,.06,rs(i)));
  MAT.metal=enhance(pbr(metR,{metalness:1,metalnessMap:metR,map:mkTex(S,i=>{const r=sstep(.52,.62,big[i]*.6+mid[i]*.4),v=.8+fine[i]*.4;return[lerp(150,104,r)*v,lerp(150,58,r)*v,lerp(152,34,r)*v]}),normalMap:rustN}),{macro:.6});
  h=new Float32Array(S*S);const wn=(x,y)=>big[((y*.15|0)%S)*S+(x*3)%S];for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++)h[i]=(x/S*4%1<.03?-.6:0)+wn(x,y)*.6;
  MAT.wood=enhance(pbr(ormFrom(S,h,(i,x,y)=>x/S*4%1<.03?.95:.52+wn(x,y)*.42),{map:mkTex(S,(i,x,y)=>{const g=.55+wn(x,y)*.7,k=x/S*4%1<.03?.25:1;return[122*g*k,86*g*k,56*g*k]}),normalMap:normalFrom(S,h,2*NK),}),{macro:.6});
  // hamar rəngli
  MAT.plain=new THREE.MeshStandardMaterial({roughness:.82,roughnessMap:conR,metalness:0,vertexColors:true,normalMap:conN,normalScale:new THREE.Vector2(.22,.22)});
  MAT.black=new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:.8});
  MAT.chrome=new THREE.MeshStandardMaterial({color:0x9a9da2,roughness:.22,metalness:1});
  MAT.glass=new THREE.MeshStandardMaterial({color:0x06090c,roughness:.06,metalness:.1,envMapIntensity:2.2});
  MAT.glassT=new THREE.MeshStandardMaterial({color:0x223038,roughness:.05,transparent:true,opacity:.24,envMapIntensity:2.5,depthWrite:false,side:THREE.DoubleSide});
  const ct=carTexture();const P={map:ct,vertexColors:true,roughness:1,roughnessMap:ct.orm,metalness:1,metalnessMap:ct.orm};
  MAT.paint=Q.clear?new THREE.MeshPhysicalMaterial({...P,clearcoat:.9,clearcoatRoughness:.12}):new THREE.MeshStandardMaterial({...P,roughness:.7});
  MAT.burnt=new THREE.MeshStandardMaterial({map:MAT.metal.map,normalMap:rustN,color:0x5a4a42,roughness:.92,metalness:.3,vertexColors:true});
  for(const[k,c,i]of[['emWarm',0xffb060,3.2],['emCool',0xbfe0ff,3.4],['emRed',0xff2418,3.4],['emGreen',0x40ff80,2],['emWin',0xffa552,.75],['emTail',0x7a0606,.5]])MAT[k]=new THREE.MeshStandardMaterial({color:0x080808,emissive:c,emissiveIntensity:i,roughness:.6});
  MAT.sign=new THREE.MeshStandardMaterial({map:signAtlas(),roughness:.55});MAT.sign.emissiveMap=MAT.sign.map;MAT.sign.emissive=new THREE.Color(0xffffff);MAT.sign.emissiveIntensity=.10;
  MAT.signLit=MAT.sign.clone();MAT.signLit.emissiveIntensity=1.25;
  MAT.goods=new THREE.MeshStandardMaterial({map:goodsAtlas(),roughness:.5});
  MAT.paper=new THREE.MeshStandardMaterial({map:paperAtlas(),roughness:.9,side:THREE.DoubleSide,alphaTest:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  MAT.mark=new THREE.MeshStandardMaterial({map:markAtlas(),transparent:true,roughness:.4,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,depthWrite:false});
}
function carTexture(){const oc=document.createElement('canvas');oc.width=512;oc.height=256;const og=oc.getContext('2d'),oi=og.createImageData(512,256);const ct=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#e8e8e8';g.fillRect(0,0,w,h);
  const n=noiseField(256,6,6,77);const im=g.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=n[((y>>1)%256)*256+((x>>2)%256)],i=(y*w+x)*4;const low=sstep(.55,1,y/h);const d=clamp(1-(sstep(.45,.75,v)*.45+low*.55*v*1.4));const rust=sstep(.64,.70,v+low*.10);im.data[i]=lerp(228*d,96,rust);im.data[i+1]=lerp(226*d,50,rust);im.data[i+2]=lerp(222*d,30,rust);if(!(x&1)&&!(y&1)){const k=((y>>1)*512+(x>>1))*4;oi.data[k]=255;oi.data[k+1]=lerp(lerp(.85,.30,d),.95,rust)*255;oi.data[k+2]=lerp(.35*d,.05,rust)*255;oi.data[k+3]=255}}g.putImageData(im,0,0);
  g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=3;const X=x=>x*w,Y=y=>h-y*h;
  for(const[a,b]of[[.31,.515],[.515,.72]]){g.beginPath();g.moveTo(X(a),Y(.17));g.lineTo(X(a),Y(.56));g.moveTo(X(b),Y(.56));g.lineTo(X(b),Y(.17));g.lineTo(X(a),Y(.17));g.stroke();g.fillStyle='#1a1a1a';g.fillRect(X(b)-58,Y(.475),40,9)}
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,Y(.345),w,6)});og.putImageData(oi,0,0);ct.orm=new THREE.CanvasTexture(oc);return ct}
const SIGNS=['ÇÖRƏK EVİ|#8c4a16|#ffe9c8','APTEK +|#0f5a38|#eafff2','ÇAYXANA|#6b1f1a|#ffdf9e','BƏRBƏR|#1b2c4e|#ffffff','TELEFON TƏMİRİ|#1d1d20|#ffcb3d','QƏNNADI|#7c2850|#ffe3f0','ƏT DÜKANI|#861c1c|#ffffff','DƏRZİ|#2d2f36|#e6d7b0','KİTAB EVİ|#264a4d|#fff4d2','XAŞ EVİ|#4c2a12|#ffd98a','ULDUZ MARKET|#a01818|#ffffff','TƏCİLİ YARDIM|#b31313|#ffffff','MƏRKƏZİ XƏSTƏXANA|#e9ecec|#a51616','YERALTI DAYANACAQ|#123f86|#ffffff','← TƏXLİYƏ →|#c98a08|#161106','KARANTİN ZONASI|#c98a08|#161106'];
function signAtlas(){return canvasTex(1024,1024,(g,w,h)=>{const n=noiseField(256,8,5,55);SIGNS.forEach((s,i)=>{const[t,b,f]=s.split('|'),x=(i%2)*512,y=(i>>1)*128;g.fillStyle=b;g.fillRect(x,y,512,128);g.strokeStyle=f;g.globalAlpha=.6;g.lineWidth=5;g.strokeRect(x+9,y+9,494,110);g.globalAlpha=1;g.fillStyle=f;let z=76;do{g.font=`700 ${z}px SMFont, "Arial Narrow", sans-serif`;z-=2}while(g.measureText(t).width>450);g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+256,y+68)});
  const im=g.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=n[(y%256)*256+(x%256)],i=(y*w+x)*4,k=1-.4*sstep(.6,.72,v);for(let c=0;c<3;c++)im.data[i+c]*=k}g.putImageData(im,0,0)})}
const GOODS=['SÜD','ÇAY','DUZ','ŞƏKƏR','UN','YAĞ','SABUN','DÜYÜ','AYRAN','MÜRƏBBƏ','PENDİR','QƏHVƏ','SU','KÖKƏ','NOXUD','LOBYA'];
function goodsAtlas(){return canvasTex(512,512,(g)=>{const c=['#d9dde0','#7a1f16','#dfe6ee','#c9a24a','#e8e0cc','#d8a514','#3f7fae','#c9462c','#e9efe8','#8b2148','#f0d48a','#3b2417','#2f7fc4','#b5712d','#5e8d3a','#7a3b2a'];GOODS.forEach((t,i)=>{const x=i%4*128,y=(i>>2)*128;g.fillStyle=c[i];g.fillRect(x,y,128,128);g.fillStyle='rgba(255,255,255,.82)';g.beginPath();g.ellipse(x+64,y+58,52,26,0,0,7);g.fill();g.fillStyle='#231512';g.font='700 27px SMFont,sans-serif';g.textAlign='center';g.fillText(t,x+64,y+67,96);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,y+104,128,24)})})}
function paperAtlas(){return canvasTex(512,512,(g)=>{const H=[['KARANTİN','Şəhər bağlanır'],['TƏXLİYƏ','Xəstəxana həyəti'],['EVDƏ QALIN','Yoluxma artır'],['İTKİN','Onu görmüsünüz?']];H.forEach((t,i)=>{const x=i%2*256,y=(i>>1)*256;g.save();g.translate(x,y);g.fillStyle=['#b9b09a','#c2baa6','#a89f8b','#d0cab8'][i];g.fillRect(6,6,244,244);g.fillStyle='#1c1814';g.font='700 40px SMFont,serif';g.textAlign='center';g.fillText(t[0],128,48,228);g.font='600 20px SMFont,serif';g.fillText(t[1],128,72);g.fillStyle=i==3?'#6b6258':'#5a5146';g.fillRect(20,86,i==3?216:100,i==3?110:80);g.fillStyle='rgba(28,24,20,.6)';for(let k=0;k<(i==3?3:15);k++){if(i!=3&&k<8)g.fillRect(130,88+k*10,104-(k*37%40),4);else g.fillRect(20,i==3?206+k*12:182+(k-8)*9,214-(k*53%60),4)}g.restore()})})}
function markAtlas(){return canvasTex(1024,1024,(g)=>{const n=noiseField(256,16,4,91);
  // 0: kəsik xətt 1: zebra 2: ox 3: H, 4: P, 5: qan, 6: yanıq, 7: şotlandka
  g.fillStyle='#cfcabd';g.fillRect(110,8,36,240);for(let i=0;i<5;i++)g.fillRect(262+i*50,8,28,240);
  g.beginPath();g.moveTo(640,10);g.lineTo(700,90);g.lineTo(655,90);g.lineTo(655,246);g.lineTo(625,246);g.lineTo(625,90);g.lineTo(580,90);g.fill();
  g.save();g.translate(896,128);g.strokeStyle='#cfcabd';g.lineWidth=12;g.beginPath();g.arc(0,0,112,0,7);g.stroke();g.fillRect(-52,-66,22,132);g.fillRect(30,-66,22,132);g.fillRect(-40,-11,80,22);g.restore();
  g.fillRect(8,262,8,244);g.fillRect(240,262,8,244);
  const im=g.getImageData(0,0,1024,512);for(let y=0;y<512;y++)for(let x=0;x<1024;x++){const v=n[(y%256)*256+x%256];im.data[(y*1024+x)*4+3]*=1-.85*sstep(.5,.62,v)}g.putImageData(im,0,0);
  const blob=(ox,oy,col,r,seed,a)=>{const m=noiseField(256,5,6,seed),im=g.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const d=Math.hypot(x-128,y-128)/128,v=m[y*256+x],k=sstep(0,.12,r-d+(v-.5)*1.5)*(1-sstep(.85,1,d)),i=(y*256+x)*4;im.data[i]=col[0]*(.6+v*.6);im.data[i+1]=col[1]*(.6+v*.6);im.data[i+2]=col[2];im.data[i+3]=k*a}g.putImageData(im,ox,oy)};
  blob(256,256,[66,5,4],.5,12,235);blob(512,256,[9,8,7],.62,14,225);blob(768,256,[58,4,3],.3,18,240);
  for(let i=0;i<16;i++){g.fillStyle=i%2?'#111':'#c79a12';g.beginPath();const x=i*32-16;g.moveTo(x,512);g.lineTo(x+32,512);g.lineTo(x+48,544);g.lineTo(x+16,544);g.fill()}
})}
const MUV={dash:[0,0],zebra:[1,0],arrow:[2,0],H:[3,0],bay:[0,1],blood:[1,1],burn:[2,1],spat:[3,1]};

// ---------- həndəsə yığıcısı (materiala və bloka görə birləşdirir) ----------
const BK=new Map(),CH=30;
function bucket(mat,x,z){const k=mat+'|'+Math.floor(x/CH)+'|'+Math.floor(z/CH);let b=BK.get(k);if(!b)BK.set(k,b={mat,p:[],n:[],u:[],c:[],i:[]});return b}
const _m=new THREE.Matrix4(),_nm=new THREE.Matrix3(),_v=V3(),_c=new THREE.Color();
function addGeo(mat,g,M,col=0xffffff,uvs){const e=M.elements,b=bucket(mat,e[12],e[14]),o=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv,C=g.attributes.color;_nm.getNormalMatrix(M);_c.set(col);
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(M);b.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_nm).normalize();b.n.push(_v.x,_v.y,_v.z);b.u.push(T?T.getX(i):0,T?T.getY(i):0);b.c.push(_c.r*(C?C.getX(i):1),_c.g*(C?C.getY(i):1),_c.b*(C?C.getZ(i):1))}
  if(g.index)for(let i=0;i<g.index.count;i++)b.i.push(o+g.index.getX(i));else for(let i=0;i<P.count;i++)b.i.push(o+i)}
const TR=(x,y,z,ry=0,rx=0,rz=0,s=1)=>new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?V3(s,s,s):s);
const FACES=[[0,1,2,1],[0,-1,2,1],[1,1,0,2],[1,-1,0,2],[2,1,0,1],[2,-1,0,1]];
// künc dünya ölçülü UV-li qutu
function box(mat,x,y,z,w,h,d,o={}){const M=TR(x,y,z,o.ry||0,o.rx||0,o.rz||0),b=bucket(mat,x,z),s=[w/2,h/2,d/2],uvS=o.uv||.33;_nm.getNormalMatrix(M);_c.set(o.col??0xffffff);const dx=o.ox??x,dy=y,dz=o.ox!==undefined?0:z;
  for(const[ax,sg,ua,va]of FACES){if(o.skip&&o.skip.includes(ax+(sg>0?'+':'-')))continue;const q=b.p.length/3;(b.q||=[]).push(q);for(let k=0;k<4;k++){const u=(k==1||k==2)?1:-1,v=k>1?1:-1,p=[0,0,0];p[ax]=sg*s[ax];p[ua]=u*s[ua];p[va]=v*s[va];_v.set(...p).applyMatrix4(M);b.p.push(_v.x,_v.y,_v.z);
    const wp=[p[0]+(o.ry?0:dx),p[1]+dy,p[2]+(o.ry?0:dz)];if(o.cell!==undefined){const cx=o.cell%o.cn,cy=o.cell/o.cn|0,rw=1/o.cn,rh=1/(o.cr||o.cn);b.u.push((cx+(u*.5+.5)*.98+.01)*rw,1-(cy+1-(v*.5+.5)*.98-.01)*rh)}else b.u.push(wp[ua]*uvS,wp[va]*uvS);b.c.push(_c.r,_c.g,_c.b);_v.set(0,0,0);_v.setComponent(ax,sg);_v.applyMatrix3(_nm);b.n.push(_v.x,_v.y,_v.z)}
    const fl=(sg>0)!==(ax===1?false:true);const ccw=ax===1?sg<0:ax===0?sg<0:sg>0;if(ccw)b.i.push(q,q+1,q+2,q,q+2,q+3);else b.i.push(q,q+2,q+1,q,q+3,q+2)}
  if(o.c)collide(x,z,w,d,y-h/2,y+h/2,o.ry||0,o.cf)}
function quad(mat,x,y,z,w,h,o={}){ // üfüqi dekal; cell=[cx,cy] atlas
  const g=new THREE.PlaneGeometry(w,h);if(o.cell){const[a,b]=o.cell,n=o.n||4,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(a+u.getX(i))/n,1-(b+1-u.getY(i))/n)}
  addGeo(mat,g,new THREE.Matrix4().multiplyMatrices(TR(x,y,z,o.ry||0),new THREE.Matrix4().makeRotationX(-Math.PI/2+(o.rx||0))),o.col)}
function signAt(i,x,y,z,w,ry,lit,h){const g=new THREE.PlaneGeometry(w,h||w/4),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%2+u.getX(k))/2,1-((i>>1)+1-u.getY(k))/8);const M=TR(x,y,z,ry);addGeo(lit?'signLit':'sign',g,M);const n=V3(0,0,-.07).applyMatrix4(new THREE.Matrix4().makeRotationY(ry));box('metal',x+n.x,y,z+n.z,w+.12,(h||w/4)+.12,.1,{ry,col:0x333333})}
const CYL={};const cylG=(r0,r1,h,s=12,open)=>CYL[[r0,r1,h,s,open]]??=new THREE.CylinderGeometry(r0,r1,h,s,1,!!open);
const cyl=(mat,x,y,z,r,h,o={})=>addGeo(mat,cylG(o.r1??r,r,h,o.s||12),TR(x,y,z,o.ry||0,o.rx||0,o.rz||0),o.col);
const RBX={};const rbox=(mat,x,y,z,w,h,d,r,o={})=>addGeo(mat,RBX[[w,h,d,r]]??=new THREE.RoundedBoxGeometry(w,h,d,2,r),TR(x,y,z,o.ry||0,o.rx||0,o.rz||0),o.col);

// ---------- toqquşma ----------
const COL=[],HASH=new Map(),HC=4;
function collide(x,z,w,d,y0,y1,ry=0,f={}){const c={x,z,hx:w/2,hz:d/2,c:Math.cos(ry),s:Math.sin(ry),y0,y1,on:true,...f};COL.push(c);const ex=Math.abs(c.c)*c.hx+Math.abs(c.s)*c.hz,ez=Math.abs(c.s)*c.hx+Math.abs(c.c)*c.hz;
  for(let i=Math.floor((x-ex-.7)/HC);i<=Math.floor((x+ex+.7)/HC);i++)for(let k=Math.floor((z-ez-.7)/HC);k<=Math.floor((z+ez+.7)/HC);k++){const q=i*4096+k;let a=HASH.get(q);if(!a)HASH.set(q,a=[]);a.push(c)}return c}
const NONE=[];const near=(x,z)=>HASH.get(Math.floor(x/HC)*4096+Math.floor(z/HC))||NONE;
const INR=[{n:'safe',x0:-6,x1:4,z0:4,z1:13,top:3.1},{n:'market',x0:12,x1:42,z0:-88,z1:-58,top:4.6},{n:'ramp1',x0:42,x1:60,z0:-86,z1:-81,top:3},{n:'park',x0:60,x1:100,z0:-112,z1:-66,top:-.6},{n:'lobby',x0:80,x1:96,z0:-196,z1:-186,top:3.6}];
function groundY(x,z){if(x>42&&x<60&&z>-86.2&&z<-80.8)return -4*clamp((x-44)/15.5);if(x>=60&&x<=100&&z>=-112&&z<=-66)return -4;if(x>84&&x<92&&z>=-132&&z<-112)return -4+4*clamp((-112.5-z)/19);if(z>-92&&z<4&&Math.abs(x)>7&&Math.abs(x)<=12.05)return .12;return 0}
function supportY(x,z,y,r=.25){let g=groundY(x,z);for(const c of near(x,z)){if(!c.on||c.y1>y+.42||c.y1<g||c.y1>50)continue;const dx=x-c.x,dz=z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;if(Math.abs(lx)<c.hx+r&&Math.abs(lz)<c.hz+r)g=c.y1}return g}
// dairə–OBB həlli; p.x,p.z dəyişir
function resolve(p,r,y,h){let hit=false;for(let it=0;it<2;it++)for(const c of near(p.x,p.z)){if(!c.on||c.y0>=y+h||c.y1<=y+.4)continue;const dx=p.x-c.x,dz=p.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hx,c.hx),qz=clamp(lz,-c.hz,c.hz);let ex=lx-qx,ez=lz-qz,d2=ex*ex+ez*ez;if(d2>=r*r)continue;hit=true;
    if(d2>1e-8){const d=Math.sqrt(d2),k=(r-d)/d;ex*=k;ez*=k}else{const px=c.hx-Math.abs(lx),pz=c.hz-Math.abs(lz);if(px<pz){ex=(px+r)*Math.sign(lx||1);ez=0}else{ez=(pz+r)*Math.sign(lz||1);ex=0}}
    p.x+=ex*c.c+ez*c.s;p.z+=-ex*c.s+ez*c.c}return hit}
const _hit={t:0,n:V3(),c:null};
function raycast(o,d,max,sight){ // DDA ilə heş hüceyrələri boyunca
  let best=max;_hit.c=null;_hit.n.set(0,1,0);const seen=raycast.s=(raycast.s||0)+1;
  let ix=Math.floor(o.x/HC),iz=Math.floor(o.z/HC);const sx=d.x>0?1:-1,sz=d.z>0?1:-1,ax=Math.abs(d.x)<1e-6?1e9:Math.abs(HC/d.x),az=Math.abs(d.z)<1e-6?1e9:Math.abs(HC/d.z);let tx=Math.abs(d.x)<1e-6?1e9:((ix+(sx>0?1:0))*HC-o.x)/d.x,tz=Math.abs(d.z)<1e-6?1e9:((iz+(sz>0?1:0))*HC-o.z)/d.z,t=0;
  for(let g=0;g<80&&t<best;g++){for(const c of HASH.get(ix*4096+iz)||NONE){if(c.q===seen||!c.on||(sight&&c.see))continue;c.q=seen;const dx=o.x-c.x,dz=o.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,rx=d.x*c.c-d.z*c.s,rz=d.x*c.s+d.z*c.c;let t0=0,t1=best,ax_=-1,sg=0;
      const L=[lx,o.y-(c.y0+c.y1)/2,lz],R=[rx,d.y,rz],H=[c.hx,(c.y1-c.y0)/2,c.hz];let ok=true;for(let k=0;k<3;k++){if(Math.abs(R[k])<1e-7){if(Math.abs(L[k])>H[k]){ok=false;break}continue}let a=(-H[k]-L[k])/R[k],b=(H[k]-L[k])/R[k],s=-1;if(a>b){const q=a;a=b;b=q;s=1}if(a>t0){t0=a;ax_=k;sg=s}if(b<t1)t1=b;if(t0>t1){ok=false;break}}
      if(ok&&ax_>=0&&t0<best){best=t0;_hit.c=c;if(ax_===1)_hit.n.set(0,sg,0);else if(ax_===0)_hit.n.set(sg*c.c,0,-sg*c.s);else _hit.n.set(sg*c.s,0,sg*c.c)}}
    if(tx<tz){t=tx;tx+=ax;ix+=sx}else{t=tz;tz+=az;iz+=sz}}
  if(!sight&&d.y<0){for(let s=0;s<best;s+=.8){const y=o.y+d.y*s;if(y<groundY(o.x+d.x*s,o.z+d.z*s)){let a=Math.max(0,s-.8),b=s;for(let k=0;k<6;k++){const m=(a+b)/2;o.y+d.y*m<groundY(o.x+d.x*m,o.z+d.z*m)?b=m:a=m}if(b<best){best=b;_hit.c=null;_hit.n.set(0,1,0)}break}}}
  _hit.t=best;return best<max?_hit:null}
const _d=V3();function los(a,b){_d.subVectors(b,a);const l=_d.length();if(l<.01)return true;_d.multiplyScalar(1/l);return !raycast(a,_d,l-.05,true)}

// ---------- naviqasiya şəbəkəsi + axın sahəsi (flow field) ----------
const NAV={x0:-24,z0:-198,cs:.5,w:286,h:430,walk:null,cost:null};
function buildNav(){const{w,h,cs,x0,z0}=NAV;NAV.walk=new Uint8Array(w*h);NAV.cost=new Uint8Array(w*h);const p={x:0,z:0};
  for(let k=0;k<h;k++)for(let i=0;i<w;i++){const x=x0+(i+.5)*cs,z=z0+(k+.5)*cs;const y=groundY(x,z);let free=inBounds(x,z);if(free)for(const c of near(x,z)){if(!c.on||c.y0>=y+1.6||c.y1<=y+.45)continue;const dx=x-c.x,dz=z-c.z,lx=Math.abs(dx*c.c-dz*c.s)-c.hx,lz=Math.abs(dx*c.s+dz*c.c)-c.hz;const m=Math.hypot(Math.max(lx,0),Math.max(lz,0));if(m<.36){free=false;break}if(m<.8)NAV.cost[k*w+i]=Math.max(NAV.cost[k*w+i],3)}NAV.walk[k*w+i]=free?1:0}}
function inBounds(x,z){if(x>-6&&x<4&&z>3.6&&z<13)return true;if(z>=-92&&z<=4&&Math.abs(x)<12.4)return true;if(x<=-12&&x>-22&&z>-38&&z<-33)return true;if(x>=12&&x<22&&z>-26&&z<-21)return true;for(let i=1;i<5;i++){const r=INR[i];if(x>r.x0-.6&&x<r.x1+.6&&z>r.z0-.6&&z<r.z1+.6)return true}if(x>84&&x<92&&z<-111&&z>-133)return true;return x>60&&x<116&&z>-186.6&&z<-132}
const navI=(x,z)=>{const i=Math.floor((x-NAV.x0)/NAV.cs),k=Math.floor((z-NAV.z0)/NAV.cs);return i<0||k<0||i>=NAV.w||k>=NAV.h?-1:k*NAV.w+i};
class Field{constructor(){this.d=new Uint16Array(NAV.w*NAV.h);this.q=Array.from({length:32},()=>new Int32Array(16384));this.n=new Int32Array(32)}
  compute(x,z,maxD=420){const{walk,cost,w}=NAV,D=this.d;D.fill(65535);let s=navI(x,z);if(s<0)return;if(!walk[s]){let b=-1,bd=99;for(let a=-4;a<=4;a++)for(let c=-4;c<=4;c++){const j=s+a*w+c;if(walk[j]&&a*a+c*c<bd){bd=a*a+c*c;b=j}}if(b<0)return;s=b}
    // Dial alqoritmi: 32 dairəvi vedrə; düz addım 5, çəp addım 7
    const Bq=this.q,N=this.n;N.fill(0);D[s]=0;Bq[0][N[0]++]=s;let left=1;const nb=[1,-1,w,-w,w+1,w-1,-w+1,-w-1];
    for(let dist=0;left>0&&dist<maxD*10;dist++){const b=dist&31,L=Bq[b];for(let m=0;m<N[b];m++){const i=L[m];left--;if(D[i]!==dist)continue;for(let k=0;k<8;k++){const j=i+nb[k];if(!walk[j])continue;if(k>3){const dz=nb[k]>0?w:-w,dx=nb[k]-dz;if(!walk[i+dx]||!walk[i+dz])continue}const nd=dist+(k>3?7:5)+cost[j];if(nd<D[j]){D[j]=nd;const t=nd&31;if(N[t]<16384){Bq[t][N[t]++]=j;left++}}}}N[b]=0}}
  at(x,z){const i=navI(x,z);return i<0?65535:this.d[i]} // ~10 vahid = 1 m
  dir(x,z,out){const i=navI(x,z),w=NAV.w;if(i<0)return false;let b=this.d[i],bi=-1;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){if(!a&&!c)continue;const j=i+a*w+c;if(a&&c&&(!NAV.walk[i+a*w]||!NAV.walk[i+c]))continue;if(this.d[j]<b){b=this.d[j];bi=j}}if(bi<0){return false}
    // bir addım da irəli baxış — hamar istiqamət
    let b2=b,b3=bi;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const j=bi+a*w+c;if(this.d[j]<b2){b2=this.d[j];b3=j}}
    const cx=(j)=>NAV.x0+(j%w+.5)*NAV.cs,cz=j=>NAV.z0+((j/w|0)+.5)*NAV.cs;out.x=(cx(bi)+cx(b3))/2-x;out.z=(cz(bi)+cz(b3))/2-z;const l=Math.hypot(out.x,out.z)||1;out.x/=l;out.z/=l;return true}}

// ---------- avtomobil: kəsiklər üzrə loft edilmiş kuzov ----------
const kf=(a,x)=>{if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<=a[i][0]){const t=(x-a[i-1][0])/(a[i][0]-a[i-1][0]);return lerp(a[i-1][1],a[i][1],t)}return a[a.length-1][1]};
const CARS={
  lada:{L:4.1,W:1.62,belt:.86,sill:.24,roof:.60,T:[[-2.05,.62],[-2.02,.78],[-1.0,.875],[-.42,1.37],[-.3,1.41],[.72,1.42],[.85,1.38],[1.3,.93],[2.0,.87],[2.05,.6]],ws:[-1.0,-.42],rw:[.85,1.3],wh:[-1.27,1.17],r:.29,win:[-.72,1.0],pil:[.12],round:.02,lamp:'round'},
  opel:{L:4.05,W:1.7,belt:.90,sill:.22,roof:.60,T:[[-2.02,.48],[-1.96,.66],[-1.8,.76],[-1.05,.93],[-.2,1.38],[0,1.43],[.9,1.43],[1.35,1.36],[1.78,.98],[1.95,.86],[2.02,.55]],ws:[-1.05,-.2],rw:[1.35,1.78],wh:[-1.25,1.25],r:.31,win:[-.6,1.45],pil:[.25,1.05],round:.09,lamp:'rect'},
  opelS:{L:4.45,W:1.72,belt:.90,sill:.22,roof:.58,T:[[-2.22,.48],[-2.15,.68],[-1.95,.78],[-1.1,.94],[-.3,1.38],[-.1,1.42],[.75,1.42],[1.0,1.37],[1.6,1.0],[2.1,.96],[2.22,.6]],ws:[-1.1,-.3],rw:[1.0,1.6],wh:[-1.35,1.32],r:.31,win:[-.75,1.2],pil:[.2,.95],round:.1,lamp:'rect'},
  van:{L:5.2,W:1.95,belt:1.22,sill:.3,roof:.86,T:[[-2.6,.7],[-2.52,1.0],[-1.95,1.2],[-1.25,2.12],[-1.0,2.22],[2.45,2.25],[2.6,2.1]],ws:[-1.95,-1.25],rw:[9,9],wh:[-1.7,1.6],r:.35,win:[-1.6,-.6],pil:[],round:.05,lamp:'rect'},
  bus:{L:10.4,W:2.45,belt:1.25,sill:.36,roof:1.12,T:[[-5.2,.9],[-5.18,1.3],[-4.95,2.8],[-4.7,2.95],[4.9,2.95],[5.1,2.8],[5.2,1.2]],ws:[-5.18,-4.95],rw:[4.9,5.1],wh:[-3.3,2.9],r:.48,win:[-4.6,4.7],pil:[-3.1,-1.6,-.1,1.4,2.9],round:.04,lamp:'rect'}};
const CARG={};
function carGeo(type){if(CARG[type])return CARG[type];const c=CARS[type],hw=c.W/2,xs=new Set();for(let i=0;i<=30;i++)xs.add(+(-c.L/2+c.L*i/30).toFixed(3));for(const t of c.T)xs.add(t[0]);const R=c.r+.07;for(const w of c.wh)for(let k=-5;k<=5;k++)xs.add(+(w+R*Math.sin(k/5*Math.PI/2)).toFixed(3));for(const p of[...c.pil,c.win[0],c.win[1]]){xs.add(p-.045);xs.add(p+.045)}
  const X=[...xs].filter(x=>Math.abs(x)<=c.L/2+1e-6).sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.012),G={paint:[],glass:[],black:[]},sec=[];
  for(const x of X){const T=kf(c.T,x),e=Math.abs(x)/(c.L/2),w=hw*(1-.10*Math.pow(e,5)-c.round*Math.pow(e,3)),bl=Math.min(T-.004,c.belt+.02*Math.sin(x)),gh=clamp((T-bl)/.42);let yb=c.sill+.10*Math.pow(e,8);let arch=false;for(const q of c.wh){const dx=x-q;if(Math.abs(dx)<=R){const a=Math.sqrt(Math.max(0,R*R-dx*dx))+c.r+.0;if(a>yb){yb=a;arch=true}}}yb=Math.min(yb,bl-.08);
    const wr=lerp(w*.90,c.roof,gh),y6=lerp(bl+.006,T-.06,gh),m=lerp(yb,bl,.5);
    sec.push([[w*.45,yb+.05],[w*.93,yb],[w*.985,yb+.035],[w,Math.max(yb+.05,m)],[w*.985,bl-.05],[w*.95,bl],[lerp(w*.93,w*.90,gh),bl+.012*gh],[wr,y6],[wr-.055,lerp(T,T-.012,gh)],[wr*.5,T+.006],[0,T+.012]])}
  const np=sec[0].length;for(let i=0;i<X.length-1;i++){const xm=(X[i]+X[i+1])/2,inWs=xm>c.ws[0]&&xm<c.ws[1],inRw=xm>c.rw[0]&&xm<c.rw[1],T=kf(c.T,xm),side=xm>c.win[0]&&xm<c.win[1]&&!c.pil.some(p=>Math.abs(p-xm)<.045)&&T-c.belt>.12;
    for(let k=0;k<np-1;k++){let m='paint';if(k===0)m='black';else if(k===6&&side)m='glass';else if(k>=8&&(inWs||inRw))m='glass';for(const s of[1,-1]){const a=[X[i],sec[i][k][1],s*sec[i][k][0]],b=[X[i+1],sec[i+1][k][1],s*sec[i+1][k][0]],d=[X[i],sec[i][k+1][1],s*sec[i][k+1][0]],e=[X[i+1],sec[i+1][k+1][1],s*sec[i+1][k+1][0]];if(s>0)G[m].push(a,b,e,a,e,d);else G[m].push(a,e,b,a,d,e)}}}
  for(const[i,s]of[[0,-1],[X.length-1,1]]){const S=sec[i];for(let k=1;k<np-1;k++){const a=[X[i],S[k][1],S[k][0]],b=[X[i],S[k+1][1],S[k+1][0]],a2=[X[i],S[k][1],-S[k][0]],b2=[X[i],S[k+1][1],-S[k+1][0]];s<0?G.paint.push(a,b,b2,a,b2,a2):G.paint.push(a,b2,b,a,a2,b2)}}
  const out=[];for(const m in G){if(!G[m].length)continue;let g=new THREE.BufferGeometry();const p=new Float32Array(G[m].length*3),u=new Float32Array(G[m].length*2);G[m].forEach((q,i)=>{p.set(q,i*3);u[i*2]=q[0]/c.L+.5;u[i*2+1]=q[1]/1.55*(c.T.length>8?1:.6)});g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g=THREE.toCreasedNormals(THREE.mergeVertices(g,1e-3),c.round>.06?.75:.5);out.push([m,THREE.mergeVertices(g,1e-4)])}
  return CARG[type]=out}
const tyreG=()=>tyreG.g??=new THREE.LatheGeometry([[.0,-.09],[.62,-.09],[.66,-.1],[.9,-.1],[.99,-.075],[1,0],[.99,.075],[.9,.1],[.66,.1],[.62,.07],[0,.05]].map(p=>new THREE.Vector2(p[0],p[1])),20);
function car(type,x,z,ry,col,o={}){const c=CARS[type],y=(o.y??groundY(x,z)),B=TR(x,y,z,ry,0,o.roll||0),bt=o.burnt;if(o.pitch)B.multiply(new THREE.Matrix4().makeRotationZ(o.pitch));const at=(m,g,M,cl)=>addGeo(m,g,new THREE.Matrix4().multiplyMatrices(B,M),cl);
  for(const[m,g]of carGeo(type)){if(bt&&m==='glass'){at('black',g,TR(0,0,0,0,0,0,V3(1,1,.97)));continue}at(bt&&m==='paint'?'burnt':m,g,TR(0,0,0),m==='paint'?(bt?0x6a5c52:col):0xffffff)}
  const hw=c.W/2;c.wh.forEach((w,i)=>{for(const s of[1,-1]){if(o.flat===i+(s>0?0:2))continue;const sz=V3(c.r,1.05,c.r);at('black',tyreG(),TR(w,c.r,s*(hw-.13),0,s*Math.PI/2,0,sz));at(bt?'burnt':'chrome',CYL.rim??=new THREE.CylinderGeometry(.58,.62,.02,14),TR(w,c.r,s*(hw-.05),0,Math.PI/2,0,sz),0x888888);at('black',CYL.hub??=new THREE.TorusGeometry(.38,.07,5,14),TR(w,c.r,s*(hw-.037),0,0,0,c.r))}});
  const F=c.L/2,rb=(m,X,Y,Z,w,h,d,r,cl)=>at(m,RBX[[w,h,d,r]]??=new THREE.RoundedBoxGeometry(w,h,d,2,r),TR(X,Y,Z),cl);
  const bm=bt?'burnt':type==='lada'?'chrome':'black';rb(bm,-F-.03,.40,0,.14,.13,c.W*.97,.04);rb(bm,F+.03,.42,0,.14,.13,c.W*.97,.04);
  rb('black',-F-.005,.62,0,.05,.13,c.W*.42,.015);
  if(!bt){for(const s of[1,-1]){if(c.lamp==='round'){for(const q of[.57,.40]){at('chrome',cylG(.085,.085,.05,14),TR(-F-.005,.64,s*q,0,0,Math.PI/2));at(o.lights?'emWarm':'glass',cylG(.07,.07,.052,14),TR(-F-.01,.64,s*q,0,0,Math.PI/2))}}else rb(o.lights?'emWarm':'chrome',-F+.05,type==='bus'?.8:.63,s*(hw-.28),.16,.13,.34,.04);rb('emTail',F-.02,type==='bus'?.9:.70,s*(hw-.22),.09,.15,.24,.02);if(type!=='bus')rb('black',c.ws[0]+.42,c.belt+.08,s*(hw+.07),.09,.12,.17,.03)}
    for(const s of[-1,1]){const g=PLG();at('paper',g,TR(s*(F+.105),.42,0,s*Math.PI/2))}}
  if(type==='van'){rb('emRed',-1.0,2.3,.5,.18,.12,.3,.03);rb(o.police?'emCool':'emRed',-1.0,2.3,-.5,.18,.12,.3,.03);if(!bt){for(const s of[1,-1]){rb('plain',.8,1.35,s*(hw*.97),.62,.16,.03,.01,0xb01212);rb('plain',.8,1.35,s*(hw*.97),.16,.62,.03,.01,0xb01212)}}}
  if(type==='bus'&&!bt)rb('emWarm',-F+.12,2.62,0,.06,.2,1.2,.02);
  if(!o.nc){const H=kf(c.T,.2);if(type==='bus'||type==='van')collide(x,z,c.L,c.W,y,y+H,ry);else{collide(x,z,c.L,c.W,y,y+c.belt+.02,ry);const cx=(c.ws[0]+c.rw[1])/2*.8+.1;collide(x+Math.cos(ry)*cx,z-Math.sin(ry)*cx,1.7,c.W*.8,y,y+H,ry)}}}
const PLG=()=>PLG.g??=(()=>{const g=new THREE.PlaneGeometry(.46,.11),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,.03+u.getX(i)*.4,.53+u.getY(i)*.02);return g})();

// ---------- binalar ----------
const LIGHTS=[],FIRES=[],HALOS=[],CONES=[],ITEMS=[],DOORS={};
function light(x,y,z,col,i,d,o={}){const l={p:V3(x,y,z),col:new THREE.Color(col),i,d,...o,k:1};LIGHTS.push(l);if(o.halo)HALOS.push({l,s:o.halo});return l}
const FACADE=[0xb8a98c,0xa39a8e,0xb59a7c,0x9aa09c,0xad8f78,0xa8a594];
// f: fasadın lokal çərçivəsi: u eni boyunca, xaricə normal n
function facade(x0,z0,ux,uz,nx,nz,len,floors,o={}){const mw=3.2,n=Math.round(len/mw),w=len/n,fh=2.9,ry=Math.atan2(nx,nz),col=o.col??FACADE[sr(0,6)|0],g0=3.6;
  const P=(u,out)=>[x0+ux*u+nx*out,z0+uz*u+nz*out];const bx=(m,u,y,out,W,H,D,c,ex={})=>{const[a,b]=P(u,out);box(m,a,y,b,W,H,D,{ry,col:c,ox:u,uv:.3,...ex})};
  const hole=o.hole||[];
  for(let i=0;i<n;i++){const u=(i+.5)*w;
    if(!(o.open||[]).some(r=>u>r[0]&&u<r[1])){ // birinci mərtəbə: dükan
      const k=srnd();bx('con',u,.35,-.2,w,.7,.4,0x8d8880);bx('plaster',u,g0-.35,-.2,w,.7,.4,col);bx('plaster',u-w/2+.2,g0/2,-.18,.42,g0,.42,col);
      if(k<.55){{const[a,b]=P(u,-.225);SHUT.push([a,b,ry])}bx('metal',u,1.8,-.3,w-.4,2.2,.06,[0x6d7a80,0x7c6a58,0x5b6a5e][sr(0,3)|0]);for(let q=0;q<9;q++)bx('metal',u,.85+q*.24,-.255,w-.42,.05,.03,0x777777)}
      else{bx('glass',u,1.8,-.36,w-.4,2.2,.04,0xffffff);bx('metal',u,1.8,-.3,.06,2.2,.08,0x444444);bx('metal',u,2.35,-.3,w-.4,.06,.08,0x444444);if(srnd()<.5){bx('wood',u,1.6+srnd()*.6,-.22,w-.2,.22,.05,0x9a8a78,{rz:sr(-.2,.2)});bx('wood',u,1.2+srnd()*.4,-.2,w-.2,.22,.05,0x9a8a78,{rz:sr(-.2,.2)})}}}
    for(let f=0;f<floors;f++){const y=g0+f*fh,dead=hole.some(h=>i>=h[0]&&i<=h[1]&&f>=h[2]&&f<=h[3]);
      if(dead){bx('con',u,y+.1,-1.6,w,.22,3,0x77726a,{rx:sr(-.05,.12),rz:sr(-.1,.1)});bx('plasterIn',u,y+1.5,-3,w,fh,.2,0x4d463e);for(let q=0;q<5;q++){const[a,b]=P(u+sr(-1.4,1.4),sr(-.3,.4));cyl('burnt',a,y+sr(0,.5),b,.012,sr(.6,1.5),{s:4,rz:sr(-1.2,1.2),rx:sr(-1,1)})}
        if(srnd()<.8)bx('con',u+sr(-1,1),y+sr(.6,2.6),-.2,sr(.6,1.4),sr(.4,1.1),.3,0x8b8378,{rz:sr(-.6,.6)});continue}
      const ww=1.5,wh=1.45,wy=y+1.55,c=col;bx('plaster',u,y+.41,-.15,w,.82,.3,c);bx('plaster',u,y+fh-.31,-.15,w,.62,.3,c);const sw=(w-ww)/2;bx('plaster',u-w/2+sw/2,wy,-.15,sw,wh,.3,c);bx('plaster',u+w/2-sw/2,wy,-.15,sw,wh,.3,c);
      bx('con',u,y+.02,.0,w,.09,.08,0x9a958c);bx('con',u,y+.80,.03,ww+.2,.06,.2,0x9a958c);
      const L=srnd();if(L<.16&&!o.dark){const[a,b]=P(u,-.215);windowRoom(a,wy,b,ry,ww,wh,L*997%1,L*631%1,L<.05?1:L<.075?.5:L*433%1*.07)}else bx('glass',u,wy,-.24,ww,wh,.04,0xffffff);bx('plain',u,wy,-.19,.07,wh,.06,0x9c978d);bx('plain',u-ww/2+.03,wy,-.19,.06,wh,.07,0x9c978d);bx('plain',u+ww/2-.03,wy,-.19,.06,wh,.07,0x9c978d);bx('plain',u,wy+wh/2-.03,-.19,ww,.06,.07,0x9c978d);
      const r=srnd();if((i+ (o.bo||0))%3===1){ // eyvan
        bx('con',u,y+.06,.55,w-.3,.14,1.15,0x8f8a80);const t=(i*7+f*3)%5;if(t<2){bx('metal',u,y+.6,1.08,w-.34,.95,.05,[0x6f7f86,0x86725c,0x5d7264][(i+f)%3]);bx('glass',u,y+1.75,1.08,w-.4,1.3,.04,0xffffff);for(let q=0;q<4;q++)bx('plain',u-w/2+.2+q*(w-.4)/3,y+1.75,1.09,.06,1.35,.06,0xa9a397);for(const s of[-1,1]){bx('metal',u+s*(w/2-.17),y+.6,.55,.05,.95,1.06,0x6b7478);bx('glass',u+s*(w/2-.17),y+1.75,.55,.04,1.3,1.02,0xffffff)}bx('metal',u,y+2.46,.55,w-.28,.07,1.2,0x67625a)}
        else{for(let q=0;q<=9;q++)bx('metal',u-w/2+.18+q*(w-.36)/9,y+.6,1.08,.03,.95,.03,0x50504e);bx('metal',u,y+1.08,1.08,w-.32,.05,.06,0x50504e);if(t===3)for(let q=0;q<4;q++)bx('plain',u-1+q*.55,y+1.25,1.16,.42,.62+(q*31%3)*.12,.02,[0x8b8576,0x4d5a6b,0x7a4038,0x8f8c86][q],{rx:.05})}}
      else if(r<.34){bx('plain',u+w/2-.42,y+.45,.16,.72,.5,.3,0xa9a79e);const[a,b]=P(u+w/2-.42,.32);cyl('black',a,y+.45,b,.19,.02,{rx:Math.PI/2,ry})}
      else if(r<.4){const[a,b]=P(u-w/2+.4,.3);addGeo('plain',DISH(),TR(a,y+1.1,b,ry,-.5),0xb5b5b0)}}}
  const H=g0+floors*fh;bx('con',len/2,H+.3,-.25,len+.3,.7,.7,0x857f76);for(let i=0;i<n;i+=3){const[a,b]=P(i*w+.1,.09);cyl('metal',a,H/2,b,.055,H,{s:7,col:0x6e6a62})}
  return H}
const DISH=()=>DISH.g??=new THREE.SphereGeometry(.42,12,5,0,7,0,.9).rotateX(-Math.PI/2);
function rubble(x,z,r,n,h=1){const y=groundY(x,z);for(let i=0;i<n;i++){const a=srnd()*7,q=Math.sqrt(srnd())*r,s=sr(.15,.75)*(1.25-q/r*.7);addGeo(srnd()<.75?'con':'plaster',ROCK(i%4),TR(x+Math.cos(a)*q,y+Math.max(0,(1-q/r))*h*srnd(),z+Math.sin(a)*q,srnd()*7,srnd()*7,srnd()*7,V3(s,s*sr(.35,.8),s*sr(.6,1))),[0x8d867b,0x9c8d7a,0x7c766e][i%3])}for(let i=0;i<n/7;i++){const a=srnd()*7,q=srnd()*r*.7;box('con',x+Math.cos(a)*q,y+h*sr(.3,.8),z+Math.sin(a)*q,sr(1,2.2),.2,sr(.8,1.8),{ry:srnd()*7,rx:sr(-.7,.7),rz:sr(-.5,.5),col:0x8d867b});cyl('burnt',x+Math.cos(a)*q,y+h*.8,z+Math.sin(a)*q,.013,1.4,{s:4,rx:sr(-1,1),rz:sr(-1,1)})}}
const ROCK=i=>(ROCK.g??=[0,1,2,3].map(k=>{let g=new THREE.IcosahedronGeometry(.6,1);g=THREE.mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv'));const p=g.attributes.position;for(let j=0;j<p.count;j++){const s=sr(.72,1.25);p.setXYZ(j,p.getX(j)*s,p.getY(j)*s,p.getZ(j)*s)}g=g.toNonIndexed();g.computeVertexNormals();const P=g.attributes.position,u=new Float32Array(P.count*2);for(let j=0;j<P.count;j++){u[j*2]=P.getX(j)*.4+P.getZ(j)*.3;u[j*2+1]=P.getY(j)*.4+P.getZ(j)*.2}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g}))[i];
function lamp(x,z,ry,on,o={}){const y=groundY(x,z),t=o.tilt||0;const M=TR(x,y,z,ry,0,t),at=(m,g,L,c)=>addGeo(m,g,new THREE.Matrix4().multiplyMatrices(M,L),c);at('metal',cylG(.06,.10,6.4,10),TR(0,3.2,0),0x555b5e);at('con',cylG(.2,.24,.5,10),TR(0,.2,0),0x8a867e);at('metal',cylG(.04,.05,1.7,8),TR(.75,6.5,0,0,0,-1.35),0x555b5e);at('metal',new THREE.RoundedBoxGeometry(.7,.12,.26,2,.05),TR(1.6,6.62,0),0x4a4f52);at(on?'emWarm':'black',new THREE.BoxGeometry(.5,.03,.18),TR(1.6,6.55,0));collide(x,z,.3,.3,y,y+6,0,{see:1});
  if(on){const p=V3(1.6,6.4,0).applyMatrix4(M);light(p.x,p.y-.2,p.z,0xffa050,o.i||46,17,{halo:1.5,fl:o.fl,cone:1});CONES.push([p.x,p.y,p.z])}}
function tree(x,z,s=1){const y=groundY(x,z),rec=(p,d,l,r,k)=>{const e=p.clone().addScaledVector(d,l),q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d);addGeo('wood',cylG(.7,1,1,k>3?7:4,true),new THREE.Matrix4().compose(p.clone().lerp(e,.5),q,V3(r,l,r)),0x4a4038);if(k<=0)return;for(let i=0;i<(k>3?3:2);i++){const n=d.clone().add(V3(sr(-.8,.8),sr(-.1,.5),sr(-.8,.8))).normalize();rec(e,n,l*sr(.62,.82),r*.62,k-1)}};rec(V3(x,y,z),V3(sr(-.1,.1),1,sr(-.1,.1)).normalize(),1.7*s,.15*s,4);collide(x,z,.4,.4,y,y+3,0,{see:1})}
function sandbags(x,z,len,ry,rows=3){const y=groundY(x,z);for(let r=0;r<rows;r++)for(let i=0;i<len/.62;i++){const u=(i+.5+(r%2)*.5)*.62-len/2;if(u>len/2)continue;addGeo('plain',SB(),TR(x+Math.cos(ry)*u,y+.12+r*.2,z-Math.sin(ry)*u,ry+sr(-.08,.08),0,sr(-.05,.05)),[0x8a7a58,0x7d7053,0x93835f][i%3])}collide(x,z,len,.5,y,y+rows*.2+.06,ry,{see:1})}
const SB=()=>SB.g??=(()=>{const g=new THREE.SphereGeometry(1,10,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const s=v=>Math.sign(v)*Math.pow(Math.abs(v),.6);p.setXYZ(i,s(p.getX(i))*.33,s(p.getY(i))*.12,s(p.getZ(i))*.2)}g.computeVertexNormals();return g})();
function dumpster(x,z,ry,col=0x3f5d48){const y=groundY(x,z);rbox('metal',x,y+.65,z,1.7,1.0,1.0,.05,{ry,col});rbox('metal',x,y+1.2,z,1.78,.12,1.08,.05,{ry,rx:.06,col:0x2c2f2f});collide(x,z,1.7,1,y,y+1.25,ry)}
function trash(x,z,n){const y=groundY(x,z);for(let i=0;i<n;i++)addGeo('glassBag',BAG(),TR(x+sr(-.8,.8),y+.2,z+sr(-.8,.8),srnd()*7,sr(-.3,.3),0,sr(.6,1.1)))}
const BAG=()=>BAG.g??=(()=>{const g=new THREE.IcosahedronGeometry(.42,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=.86+.1*Math.sin(x*17+y*9)+.08*Math.sin(z*21-y*13);p.setXYZ(i,x*s,y*s*.78+(y>.3?.1:0),z*s)}const h=THREE.mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv'),1e-3);h.computeVertexNormals();return h})();
function barrel(x,z,col,o={}){const y=o.y??groundY(x,z);cyl('metal',x,y+.45,z,.29,.88,{s:18,col});for(const q of[.17,.45,.73])cyl('metal',x,y+q,z,.305,.03,{s:18,col});collide(x,z,.52,.52,y,y+.9)}
function crate(x,z,s,ry,y=groundY(x,z)){box('wood',x,y+s/2,z,s,s,s,{ry,c:1,uv:.8});for(const a of[-1,1])for(const b of[-1,1]){const d=V3(a*s/2,0,b*s/2).applyAxisAngle(V3(0,1,0),ry);box('wood',x+d.x,y+s/2,z+d.z,.07,s+.02,.07,{ry,col:0xc0a080,uv:.8})}}
function fireAt(x,y,z,s,o={}){FIRES.push({p:V3(x,y,z),s,on:true});light(x,y+.9,z,0xff6a1c,38*s,15,{fire:1,halo:2.2*s})}
function litter(x0,x1,z0,z1,n){for(let i=0;i<n;i++){const x=sr(x0,x1),z=sr(z0,z1),y=groundY(x,z);quad('paper',x,y+.012+srnd()*.01,z,.42,.42,{ry:srnd()*7,rx:sr(-.05,.12),cell:[i%2,(i>>1)%2],n:2})}for(let i=0;i<n;i++){const x=sr(x0,x1),z=sr(z0,z1),s=sr(.04,.16);addGeo('con',ROCK(i%4),TR(x,groundY(x,z)+s*.2,z,srnd()*7,0,0,s),0x8d867b)}}
const decal=(c,x,z,w,h,ry=0,y)=>quad('mark',x,(y??groundY(x,z))+.014+srnd()*.006,z,w,h,{ry,cell:MUV[c]});
function shelf(x,z,len,ry,full=.75){box('metal',x,1.05,z,len,2.1,.05,{ry,col:0x8f9699});for(const q of[.14,.62,1.1,1.58]){box('metal',x,q,z,len,.05,.92,{ry,col:0xa9afb2});for(const s of[-1,1])for(let u=-len/2+.15;u<len/2-.1;){const w=sr(.12,.26),h=sr(.16,.36);if(srnd()<full){const p=V3(u+w/2,0,s*sr(.2,.34)).applyAxisAngle(V3(0,1,0),ry);box('goods',x+p.x,q+.025+h/2,z+p.z,w*.94,h,.16,{ry:ry+sr(-.12,.12)+(s<0?Math.PI:0),cell:sr(0,16)|0,cn:4})}u+=w+(srnd()<.2?.2:.01)}}for(const e of[-1,1]){const p=V3(e*len/2,0,0).applyAxisAngle(V3(0,1,0),ry);box('metal',x+p.x,1.05,z+p.z,.05,2.12,.94,{ry,col:0x6f7679})}collide(x,z,len+.1,.95,0,2.12,ry)}
function tube(x,y,z,ry,on,fl){box('metal',x,y+.05,z,1.6,.08,.3,{ry,col:0xb5b5b0});box(on?'emCool':'black',x,y-.01,z,1.45,.05,.1,{ry});if(on)light(x,y-.5,z,0xbfdcff,on===true?20:on,12,{fl,halo:.9})}

// ---------- xəritənin yığılması ----------
function buildWorld(){
  MAT.glassBag=new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.28});
  // === 1. Təhlükəsiz otaq ===
  const W=(m,x0,z0,x1,z1,y0,y1,t=.3,o={})=>{const hz=Math.abs(x1-x0)>Math.abs(z1-z0);box(m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,hz?Math.abs(x1-x0):t,y1-y0,hz?t:Math.abs(z1-z0),{c:1,...o})};
  const floor=(m,x0,z0,x1,z1,y,seg=6,uv=.25,col=0xffffff)=>{const nx=Math.ceil((x1-x0)/seg),nz=Math.ceil((z1-z0)/seg);for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const ax=x0+i*seg,az=z0+k*seg,w=Math.min(seg,x1-ax),d=Math.min(seg,z1-az);box(m,ax+w/2,y-.05,az+d/2,w,.1,d,{uv,col,skip:['0+','0-','1-','2+','2-']})}};
  const ceil=(m,x0,z0,x1,z1,y,o={})=>box(m,(x0+x1)/2,y+.15,(z0+z1)/2,x1-x0,.3,z1-z0,{c:1,col:0x9a968e,...o});
  floor('wood',-6,4,4,13,0,5,.3,0x8a7a6a);ceil('plasterIn',-6.3,3.8,4.3,13.3,3);
  const wc=0x8f9a88;W('plasterIn',-6.15,4,-6.15,13.2,0,3,.3,{col:wc});W('plasterIn',4.15,4,4.15,13.2,0,3,.3,{col:wc});W('plasterIn',-6.3,13.15,4.3,13.15,0,3,.3,{col:wc});
  W('plasterIn',-6.3,4,-1.6,4,0,3,.3,{col:wc});W('plasterIn',0,4,4.3,4,0,3,.3,{col:wc});W('plasterIn',-1.6,4,0,4,2.25,3,.3,{col:wc});
  box('wood',-3.9,.42,8.6,1,.1,2,{col:0x5c5046});rbox('plain',-4.6,.38,10.2,1.1,.22,2.1,.08,{col:0x6c6a58});rbox('plain',-4.6,.55,11,.7,.14,.4,.06,{col:0x9a968a});box('metal',-4.6,.16,10.2,1.1,.2,2.1,{c:1,col:0x555555});
  // silah masası
  box('wood',3.1,.86,8.2,1.0,.07,2.8,{col:0xa08a70});for(const a of[-.4,.4])for(const b of[-1.3,1.3])box('wood',3.1+a,.42,8.2+b,.08,.84,.08,{col:0x8a7660});collide(3.1,8.2,1,2.8,0,.9);
  for(let i=0;i<5;i++)rbox('plain',2.9+srnd()*.5,.97,9.0+i*.12,.2,.14,.1,.01,{ry:srnd(),col:[0x4d5a3c,0x6b5a36][i%2]});
  shelf(-1,12.6,4,0,.45);crate(-5.4,5.1,.8,.2);crate(-5.3,5.9,.55,.6);barrel(3.5,11.9,0x52605c);
  for(const[y,z,c]of[[1.7,7.0,1],[1.6,7.7,0],[1.75,8.4,2]]){const g=new THREE.PlaneGeometry(.55,.55),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(c%2+u.getX(i))/2,1-((c>>1)+1-u.getY(i))/2);addGeo('paper',g,TR(-5.98,y,z,Math.PI/2,0,sr(-.08,.08)))}
  signAt(14,2.1,2.1,4.17,2.2,0,false);rbox('metal',-2.2,1.35,4.24,.28,.4,.12,.02,{col:0x8a2020});
  cyl('metal',-.6,2.75,8.4,.18,.14,{r1:.05,col:0x444444});cyl('emWarm',-.6,2.66,8.4,.07,.06);light(-.6,2.4,8.4,0xffb468,16,10,{halo:.7,fl:.12});
  rbox('metal',3.2,1.03,7.1,.42,.26,.2,.03,{col:0x3f463c});cyl('metal',3.36,1.4,7.1,.005,.6,{s:4});decal('blood',-1,6,1.6,1.6,1);litter(-5,3,5,12,10);
  // === 2. Küçə ===
  for(let z=-92;z<4;z+=8)box('road',0,-.05,z+4,14,.1,8,{uv:.22,skip:['0+','0-','1-','2+','2-']});
  for(const s of[-1,1]){for(let z=-92;z<4;z+=8)box('pave',s*9.55,.02,z+4,4.9,.2,8,{uv:.5,col:0xd8d2c8,skip:['1-','2+','2-']});for(let z=-92;z<4;z+=2)box('con',s*7.02,.035,z+1,.2,.21,1.96,{col:0xa6a298})}
  for(let z=-88;z<0;z+=6)decal('dash',0,z,1.1,3.2);decal('zebra',-3,-3.5,6,3.2,Math.PI/2);decal('zebra',3,-3.5,6,3.2,Math.PI/2);decal('arrow',3.4,-14,2,4,Math.PI);
  facade(14.4,4,-1,0,0,-1,12.4,5,{col:0xa8a08c,open:[[-1,14]]});facade(-14.4,4,1,0,0,-1,28.8,5,{col:0xa8a08c,open:[[8,20]],hole:[[7,8,2,3]]}); // cənub
  W('plaster',4.3,4.05,12.4,4.05,0,3.6,.5,{col:0xa8a08c});W('plaster',-12.4,4.05,-6.3,4.05,0,3.6,.5,{col:0xa8a08c});box('plaster',-1,3.4,4.05,11,.9,.5,{col:0xa8a08c});signAt(9,7.8,3,3.77,3.4,Math.PI,true);light(7.8,3.1,2.8,0xffc070,10,8,{fl:.4});
  const west=(a,b,f,o)=>{facade(-12,b,0,-1,1,0,b-a,f,o);collide(-12.4,(a+b)/2,.8,b-a,0,30)},east=(a,b,f,o)=>{facade(12,a,0,1,-1,0,b-a,f,o);collide(12.4,(a+b)/2,.8,b-a,0,30)};
  west(-33,4,6,{hole:[[4,6,1,3]],bo:1});west(-64,-38,8,{hole:[[2,3,4,6]]});west(-92,-64,6,{bo:2,hole:[[5,7,0,2]]});
  east(-21,4,6,{hole:[[1,2,3,4]]});east(-58,-26,7,{bo:1,hole:[[5,6,1,2]]});
  // xiyabanlar
  for(const[x0,x1,z0,z1]of[[-22,-12,-38,-33],[12,22,-26,-21]]){floor('roadDry',x0,z0,x1,z1,.0,5,.25);W('plaster',x0,z0-.2,x1,z0-.2,0,17,.4,{col:0x9a9284});W('plaster',x0,z1+.2,x1,z1+.2,0,17,.4,{col:0x9a9284});const e=x0<0?x0-.2:x1+.2;W('plaster',e,z0,e,z1,0,17,.4,{col:0x8a8276})}
  dumpster(-19,-34,0);trash(-17,-34,6);dumpster(19,-22,0,0x5d4a3c);trash(16.5,-25,5);light(-19,3.4,-35.5,0xff3a20,9,9,{fl:.5});cyl('emRed',-21.8,3.4,-35.5,.08,.2);
  // ULDUZ MARKET üstü
  facade(12,-88,0,1,-1,0,30,4,{col:0xb0a894,open:[[-1,31]]});
  for(let i=0;i<10;i++){const zz=-86.5+i*3;if(zz>-75.4&&zz<-70.6)continue;box('metal',12.1,2,zz,.1,3.2,.1,{col:0x44484a});box('metal',12.1,.5,zz,.12,.9,2.9,{col:0x5a3030});if(i%3!==1)box('glassT',12.1,2.3,zz,.03,2.6,2.9);collide(12.1,zz,.3,3,0,.95,0,{see:1});if(i%3!==1)collide(12.1,zz,.1,3,.95,3.6,0,{see:1})}
  collide(12.1,-88.5,.4,3,0,20);collide(12.1,-57.7,.4,1,0,20);box('metal',12.1,3.65,-73,.3,.3,30,{col:0x44484a});box('plaster',12.05,4.4,-73,.5,1.6,30.4,{c:1,col:0xb0a894});
  signAt(10,10.7,4.6,-73,9,-Math.PI/2,true,1.5);light(10.4,3.9,-73,0xff5040,26,14,{fl:.25});signAt(0,-11.68,3.1,-8,3,Math.PI/2,false);signAt(1,-11.68,3.1,-18,3.2,Math.PI/2,true);light(-10.6,3,-18,0x50ff9a,12,9,{fl:.3});signAt(2,-11.68,3.1,-46,3.2,Math.PI/2,false);signAt(3,-11.68,3.1,-55,2.8,Math.PI/2,false);signAt(8,-11.68,3.1,-72,3.2,Math.PI/2,false);
  signAt(4,11.68,3.1,-6,3.4,-Math.PI/2,false);signAt(5,11.68,3.1,-15,3,-Math.PI/2,true);light(10.6,3,-15,0xff80b0,9,8,{fl:.6});signAt(6,11.68,3.1,-32,3,-Math.PI/2,false);signAt(7,11.68,3.1,-41,2.6,-Math.PI/2,false);signAt(8,11.68,3.1,-50,3,-Math.PI/2,false);
  // nəqliyyat
  car('lada',-4.4,-9,1.75,0x8c1f1a);car('opel',4.6,-13,-1.5,0x3a5f86,{lights:0});car('lada',8.6,-24.5,1.45,0xc9c1a6,{flat:0,roll:.03});car('opelS',1.8,-24,-.5,0x2c2c2e,{burnt:1});fireAt(1.4,.8,-24.2,1.15);decal('burn',1.8,-24,6,6);
  car('lada',-5.2,-28,1.5,0xd8d4ca);car('van',-3.8,-40.2,.35,0xe4e4e0);car('bus',4.2,-47,.42,0x9a7a2c);car('lada',9.4,-39,1.6,0x39583f);car('opel',-8.8,-50,1.5,0x9b9ea2);car('lada',-1.5,-58,2.6,0x35507a,{burnt:1});fireAt(-1.2,.75,-58.2,1);decal('burn',-1.5,-58,5,5);
  car('opelS',5.2,-64,1.2,0x7c1f22);car('lada',-6.5,-68,-1.3,0xb6a36a);car('opelS',-4.2,-80,.6,0xdedcd6);car('lada',5,-83,1.9,0x5c2b24,{burnt:1});
  fireAt(5.2,.75,-83.1,.9);
  // şimal sədd
  W('con',-12,-92.3,12,-92.3,0,3,.6,{col:0x8d867b});rubble(-6,-91,5,60,3.4);rubble(5,-91,6,70,4.2);collide(-6,-91.3,9,1.8,0,3);collide(6,-91.3,10,1.8,0,3);facade(-12.5,-93.5,1,0,0,1,25,5,{hole:[[0,8,0,1],[2,5,2,4]],open:[[-1,30]],dark:1});box('con',2,2.6,-90.4,7,.3,3.6,{rx:.6,rz:.1,col:0x7f786e});
  signAt(15,0,2.2,-89.6,4.4,0,true);
  lamp(-7.6,-6,0,true);lamp(7.6,-19,Math.PI,true,{fl:.35});lamp(-7.6,-31,0,false,{tilt:-.12});lamp(7.6,-43.8,Math.PI,true);lamp(-7.6,-55.5,0,false);lamp(-7.6,-73.5,0,true,{fl:.2});lamp(7.6,-54.5,Math.PI,false,{tilt:.35});lamp(7.7,-86,Math.PI,true);
  tree(-10.3,-13);tree(10.3,-28.6,.9);tree(-10.2,-44,1.1);tree(-10.3,-61);tree(10.4,-53,.9);tree(-10.3,-85);
  dumpster(10.6,-9,1.57);trash(10,-10.8,5);dumpster(-10.8,-24,1.57);trash(-10.4,-26,4);dumpster(-10.8,-78,1.57,0x4d5a66);trash(10.3,-36,5);
  sandbags(-4.6,-20.5,4,.1);sandbags(5.6,-34.5,4.4,-.15);sandbags(-7.5,-64.6,3,.9);barrel(-1.9,-20.2,0x8a3a20);barrel(3,-35,0x3a5a7a);barrel(9.8,-67,0x7a6a30);
  rubble(-9.8,-17.5,1.9,34,1);rubble(10,-46,2.2,40,1.2);rubble(-10,-52.6,1.4,20,.7);rubble(-9.4,-88,2.4,30,1.4);
  for(const[x,z]of[[1.6,-5.2],[2.6,-5.8],[-.8,-42],[7.9,-70],[7.8,-76]]){cyl('plain',x,groundY(x,z)+.28,z,.13,.52,{r1:.025,col:0xc24a18});box('plain',x,groundY(x,z)+.02,z,.34,.04,.34,{col:0x222222})}
  for(const[x,z,s,r]of[[-2,-12,1.6,0],[3,-18,2.2,1],[-6,-34,2.4,2],[1.6,-37,1.5,3],[6.4,-57,2.4,.4],[-3,-73,2.2,1.4],[9,-73,2.5,2],[-9,-7,1.6,2.2]])decal(srnd()<.5?'blood':'spat',x,z,s,s,r);
  litter(-11.5,11.5,-88,2,70);
  // sallanan kabellər
  for(const z of[-12,-37,-62,-78]){let p=null;for(let i=0;i<=12;i++){const t=i/12,q=V3(lerp(-11.9,11.9,t),lerp(9,8.2,t)-Math.sin(t*Math.PI)*2.2,z+t*3);if(p){const d=q.clone().sub(p),l=d.length();addGeo('black',cylG(1,1,1,4,true),new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.normalize()),V3(.018,l,.018)))}p=q}}
  // === 3. Supermarket ===
  floor('tile',12,-88,42,-58,.0,6,.5);ceil('conIn',12,-88.2,42.3,-57.8,4.5,{col:0x6a6a66});W('plasterIn',12,-88.1,42.2,-88.1,0,4.5,.3,{col:0xb0b4a8});W('plasterIn',12,-57.9,42.2,-57.9,0,4.5,.3,{col:0xb0b4a8});W('plasterIn',42.15,-81.2,42.15,-57.8,0,4.5,.3,{col:0xb0b4a8});W('plasterIn',42.15,-88.2,42.15,-85.2,0,4.5,.3,{col:0xb0b4a8});W('plasterIn',42.15,-85.2,42.15,-81.2,2.5,4.5,.3,{col:0xb0b4a8});
  for(const x of[22,33])for(const z of[-80.3,-65.7])box('conIn',x,2.25,z,.5,4.5,.5,{c:1,col:0xa8a69e});
  shelf(26.5,-84.2,13,0,.6);shelf(24.5,-78,9,0,.5);shelf(27.6,-73.4,11,0,.65);shelf(27.6,-69,11,0,.35);shelf(24.6,-63.4,9,0,.7);shelf(27,-60.2,14,0,.5);
  for(const z of[-83,-79,-67.5,-63.5]){box('plain',16.4,.48,z,1,.92,2.6,{c:1,col:0x9a2a22});box('metal',16.4,.96,z,1.1,.05,2.7,{col:0x33383a});rbox('plain',16.4,1.2,z+.7,.4,.34,.4,.04,{ry:.4,col:0x2b2d2e})}
  // soyuducular
  for(let i=0;i<5;i++){const z=-77+i*2.6;if(z>-63)break;box('metal',41.4,1.05,z,1.1,2.1,2.5,{c:1,col:0xc6cac8});box('glass',40.83,1.15,z,.03,1.6,2.2);box('emCool',40.86,2.02,z,.03,.05,i%2?0:2.2)}
  // işçi otağı (açar)
  W('plasterIn',36,-64,42,-64,0,3,.2,{col:0x9aa49a});W('plasterIn',36,-61.4,36,-58,0,3,.2,{col:0x9aa49a});box('wood',40.6,.78,-59.4,1.8,.06,.9,{col:0xa08a70});collide(40.6,-59.4,1.8,.9,0,.82);box('wood',39.8,.38,-59.4,.06,.76,.8,{col:0x8a7660});box('wood',41.4,.38,-59.4,.06,.76,.8,{col:0x8a7660});rbox('plain',40.9,1.02,-59.3,.5,.4,.36,.03,{ry:.3,col:0x24282a});
  tube(18,4.3,-73,0,true,.1);tube(25,4.3,-66,0,true,.5);tube(25,4.3,-81,0,false);tube(34,4.3,-76.5,.12,true,.7);tube(34,4.3,-67,0,false);tube(39,2.9,-61,0,true,.25);
  box('metal',19,.6,-71,.9,.5,.55,{ry:.6,col:0x9aa0a3});box('metal',20.6,.35,-75.5,.9,.5,.55,{ry:2,rz:1.3,col:0x9aa0a3});
  signAt(13,41.95,3,-83.2,2.6,-Math.PI/2,true);light(40.6,2.8,-83.2,0x5a90ff,9,8);litter(13,41,-87,-59,45);for(const[x,z,s]of[[20,-72,2],[31,-81,2.2],[36,-71,1.8],[24,-66,2]])decal('blood',x,z,s,s,x);rubble(33,-86.6,1.5,16,.5);
  for(let i=0;i<40;i++){const x=sr(19,38),z=sr(-87,-59);box('goods',x,.08,z,.2,.14,.14,{ry:srnd()*7,rz:srnd()<.5?1.57:0,cell:sr(0,16)|0,cn:4})}
  DOORS.back=door(42.15,-83.2,.12,4,2.5,0x6a4a34);
  // === 4. Eniş + yeraltı dayanacaq ===
  {const L=Math.hypot(15.5,4),a=Math.atan2(4,15.5);box('conIn',43,-.05,-83.5,2,.1,5,{uv:.3,col:0x8a867e});box('conIn',44+7.75,-2.05,-83.5,L,.1,5,{rz:-a,uv:.3,col:0x8a867e});box('conIn',59.8,-4.05,-83.5,.7,.1,5,{col:0x8a867e});W('conIn',42,-86.15,60.2,-86.15,-4.2,3,.3,{col:0x9b978e});W('conIn',42,-80.85,60.2,-80.85,-4.2,3,.3,{col:0x9b978e});ceil('conIn',42,-86.3,60.2,-80.7,2.8,{col:0x807c74});box('conIn',60.1,1,-83.5,.3,3.9,5.3,{c:1,col:0x9b978e});
    tube(48,2.6,-83.5,1.57,true,.3);cyl('emRed',56.6,-.6,-80.98,.09,.16);light(56.6,-1,-81.6,0xff2a18,11,9)}
  floor('roadDry',60,-112,100,-66,-4,8,.2,0x8f8f8f);ceil('conIn',59.8,-112.2,100.2,-65.8,-.8,{col:0x77736c});
  const pc=0x9b978e;W('conIn',60,-66,100,-66,-4,-.8,.4,{col:pc});W('conIn',100,-112,100,-66,-4,-.8,.4,{col:pc});W('conIn',60,-112,60,-86.2,-4,-.8,.4,{col:pc});W('conIn',60,-80.8,60,-66,-4,-.8,.4,{col:pc});W('conIn',60,-112,84,-112,-4,-.8,.4,{col:pc});W('conIn',92,-112,100,-112,-4,-.8,.4,{col:pc});box('conIn',88,-1.1,-112,8,.6,.4,{c:1,col:pc});
  for(let x=68;x<98;x+=8)for(let z=-105;z<-68;z+=9){box('conIn',x,-2.4,z,.7,3.2,.7,{c:1,col:0xa29e95});box('plain',x,-3.35,z,.72,.5,.72,{col:0xb08a18});box('plain',x,-3.35,z,.73,.16,.73,{col:0x151515})}
  for(let z=-105;z<-68;z+=9)box('conIn',80,-1.02,z,40,.44,.5,{col:0x827e76});for(const z of[-71,-90,-101]){cyl('metal',80,-1.35,z+1.5,.09,40,{rz:Math.PI/2,s:8,col:0x7a2a20});cyl('metal',80,-1.3,z+1.9,.06,40,{rz:Math.PI/2,s:8,col:0x8a8a86})}
  for(const[t,x,z,r,c,o]of[['lada',64,-70.5,1.57,0x7a7f84],['opel',72,-70.8,-1.5,0x7a2620],['lada',84.6,-70.6,1.62,0x2f4a66],['opelS',92,-71,1.5,0xb9b6ae],['opel',96.6,-79,.1,0x2f4a3a],['lada',96.4,-88,3.1,0xa89a70],['van',96,-97,.05,0xd8d8d2],['lada',76.4,-88,.4,0x54504a],['opelS',83.6,-96,1.2,0x46607e],['lada',72.2,-100,1.7,0x8c2a20],['opel',64,-92,.1,0x9a9ea0],['lada',88,-83.5,-.7,0x2a2a2c,{burnt:1}]])car(t,x,z,r,c,{y:-4,...o});
  for(let x=62;x<98;x+=4){decal('bay',x+2,-70,4,5.4,0,-4)}for(let z=-108;z<-76;z+=4)decal('bay',96.4,z+2,4,5.4,1.57,-4);decal('arrow',80,-78,2,4,-1.57,-4);decal('arrow',88,-104,2,4,Math.PI,-4);
  tube(66,-1.35,-83.5,0,14,.6);tube(80,-1.35,-76,0,false);tube(80,-1.35,-94,0,9,.8);tube(92,-1.35,-83,0,false);signAt(14,88,-1.15,-111.75,2.6,0,true,.5);cyl('emRed',83.4,-1.6,-111.7,.09,.16);light(84,-1.7,-110.6,0xff2a18,10,10);
  crate(62,-108,.9,.1);crate(62.2,-107,.7,.5);barrel(63.4,-110.5,0x35506a);barrel(64.1,-110.7,0x8a3a20);litter(62,98,-110,-68,40);trash(98,-108,5);for(const[x,z,s]of[[70,-83,2.4],[80,-90,2],[90,-100,2.6],[74,-94,1.8],[86,-76,2]])decal('blood',x,z,s,s,z,-4);
  // generator
  {const x=66,z=-108.6,y=-4;rbox('metal',x,y+.62,z,2.2,1,1.05,.05,{col:0xb0861c});rbox('metal',x,y+1.18,z,2.0,.12,.95,.03,{col:0x2f3232});for(let i=0;i<7;i++)box('black',x-.9+i*.14,y+.7,z+.53,.05,.6,.02);cyl('metal',x+.8,y+1.5,z-.2,.06,.6,{s:8,col:0x333333});rbox('metal',x+.62,y+.75,z+.55,.5,.5,.06,.02,{col:0x2f3232});cyl('emRed',x+.5,y+.86,z+.59,.035,.02,{rx:1.57});collide(x,z,2.2,1.05,y,y+1.3)}
  DOORS.gate=door(88,-112,8,.16,2.8,0x7b8083,-4,true);
  // çıxış enişi
  {const L=Math.hypot(19,4),a=Math.atan2(4,19);box('road',88,-2.03,-122,8,.1,L,{rx:a,uv:.22});box('roadDry',88,-4.05,-112.2,8,.1,.8);W('conIn',83.85,-132.2,83.85,-112,-4.2,1,.3,{col:pc});W('conIn',92.15,-132.2,92.15,-112,-4.2,1,.3,{col:pc});for(const x of[70,104])box('plaster',x,4,-131.6,28,8,.6,{col:0x9a9284});collide(71.8,-131.8,24,.8,0,12);collide(104.1,-131.8,24,.8,0,12);box('office',71.6,12.5,-122,24,25,18.2,{uv:1/28});box('office',104.4,16.5,-122,24,33,18.2,{uv:1/28})}
  // arxa plandakı qüllələr
  for(const[x,z,W_,h,d]of[[-7,-122,20,52,20],[19,-128,18,38,18],[-34,-112,20,44,20],[74,-218,22,46,18],[108,-222,24,62,20],[40,-180,18,48,24],[-40,-22,18,58,22],[38,-8,20,50,18]])box('office',x,h/2,z,W_,h,d,{uv:1/28,skip:['1-']})
  // === 5. Xəstəxana həyəti ===
  for(let x=60;x<116;x+=8)for(let z=-188;z<-132;z+=8)box('road',x+4,-.05,z+4,8,.1,8,{uv:.22,skip:['0+','0-','1-','2+','2-']});
  facade(60,-186,1,0,0,1,20,5,{col:0xc4c8c2});facade(96,-186,1,0,0,1,20,5,{col:0xc4c8c2,hole:[[3,4,1,3]]});facade(80,-186,1,0,0,1,16,5,{col:0xc4c8c2,open:[[-1,17]]});collide(69.8,-186.4,20.4,.8,0,20);collide(106.2,-186.4,20.4,.8,0,20);
  facade(60,-132,0,-1,1,0,54,4,{col:0xa39a8e,hole:[[6,8,1,2]]});collide(59.6,-159,.8,55,0,20);
  // giriş vestibülü
  floor('tile',80,-196,96,-186,.0,6,.5);ceil('conIn',79.8,-196.2,96.2,-185.6,3.6,{col:0x9a9a96});W('plasterIn',80,-196.1,96,-196.1,0,3.6,.3,{col:0xaab4b2});W('plasterIn',79.9,-196,79.9,-186,0,3.6,.3,{col:0xaab4b2});W('plasterIn',96.1,-196,96.1,-186,0,3.6,.3,{col:0xaab4b2});for(const x of[80.6,84.4,91.6,95.4])box('metal',x,1.8,-186,.14,3.6,.14,{c:1,col:0xb0b5b5});for(const x of[82.5,93.5]){box('glassT',x,1.7,-186,3.6,3.2,.03);collide(x,-186,3.6,.2,0,3.2,0,{see:1})}
  box('plain',88,.55,-193.4,5,1.1,.8,{c:1,col:0x8ea09c});tube(88,3.4,-190,0,18,.55);box('con',88,3.75,-183.4,18,.35,5.6,{c:1,col:0xb0aea6});for(const x of[80.4,95.6])cyl('con',x,1.8,-181.2,.22,3.6,{col:0xb0aea6}),collide(x,-181.2,.45,.45,0,3.6);
  signAt(11,88,4.35,-180.55,7,0,true,1.0);light(88,3.4,-179.2,0xff3020,24,13);signAt(12,88,8.3,-184.3,12,0,true,1.7);light(88,6.5,-181,0xdfe8ff,24,17);
  // şərq hasarı
  for(let z=-184;z<-132;z+=4){box('con',116,.4,z+2,.4,.8,4,{col:0x8b867d});for(let k=0;k<12;k++)box('metal',116,1.7,z+.2+k*.33,.03,1.9,.03,{col:0x4a4f50});box('metal',116,2.6,z+2,.05,.05,4,{col:0x4a4f50})}collide(116,-159,.5,54,0,3,0,{see:1});box('office',131,14,-159,18,28,58,{uv:1/28});box('pave',88,.012,-181.6,16,.03,8.4,{uv:.5,col:0xd8d2c8,skip:['1-']});
  // helikopter meydançası
  decal('H',88,-160,17,17,0,.0);for(let i=0;i<10;i++){const a=i/10*6.283;cyl('emGreen',88+Math.cos(a)*8.8,.06,-160+Math.sin(a)*8.8,.08,.1)}
  car('van',74,-176,.5,0xe8e8e4);car('van',103,-177,2.6,0xe8e8e4);car('lada',66,-140,1.2,0xc8c0a4);car('opelS',109,-141,-1.1,0x22262c,{burnt:1});fireAt(109,.8,-141,1);decal('burn',109,-141,6,6);car('opel',65.5,-166,1.6,0x6a2a26);car('bus',111.4,-162,1.57,0x3a6a86);
  sandbags(80,-150.6,6,.15);sandbags(97,-151,6,-.2);sandbags(76.6,-165,5,1.5);sandbags(99.6,-167,5,1.6);
  // hərbi çadırlar + radio masası
  for(const[x,z]of[[67,-153],[104,-150]]){const g=new THREE.CylinderGeometry(2.1,2.1,4.6,3,1,true);addGeo('tent',g,TR(x,1.02,z,0,Math.PI/2,0,V3(1,1,1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)),0x4d5640);collide(x,z,3.4,4.6,0,2.4)}
  MAT.tent=new THREE.MeshStandardMaterial({color:0x59614a,roughness:.9,side:THREE.DoubleSide,normalMap:MAT.con.normalMap});
  {const x=80,z=-146;box('metal',x,.78,z,1.8,.05,.8,{col:0x5a614e});for(const a of[-.8,.8])for(const b of[-.33,.33])box('metal',x+a,.38,z+b,.05,.76,.05,{col:0x444444});collide(x,z,1.8,.8,0,.82);rbox('metal',x,.98,z,.7,.36,.36,.03,{col:0x3f4a38});for(let i=0;i<4;i++)cyl('chrome',x-.22+i*.14,.94,z+.19,.025,.03,{rx:1.57});cyl('emGreen',x+.26,1.08,z+.185,.02,.02,{rx:1.57});cyl('metal',x+.3,2,z,.008,1.9,{s:5});crate(82,-146.4,.7,.3)}
  for(const[x,z,r]of[[72,-147,.8],[104,-160,-1.6],[72,-168,.6]]){cyl('metal',x,2,z,.05,4,{col:0x4a4f50});box('metal',x,4.1,z,.9,.5,.2,{ry:r,col:0x33383a});const n=V3(0,0,1).applyAxisAngle(V3(0,1,0),r);box('emCool',x+n.x*.11,4.1,z+n.z*.11,.8,.4,.02,{ry:r});light(x+n.x,3.9,z+n.z,0xcfe4ff,44,20,{halo:1.6});collide(x,z,.3,.3,0,4,0,{see:1})}
  tree(63.4,-147);tree(63.2,-174,1.1);tree(113,-172);tree(113.4,-150,.9);litter(62,114,-184,-134,46);rubble(113,-183,2.4,30,1);barrel(83.6,-149.6,0x8a3a20);barrel(94.5,-149.8,0x3a5a7a);crate(70,-158,1,.3);crate(70.8,-159.2,.8,1);crate(105.5,-168,1,.6);for(const[x,z,s]of[[86,-140,2.4],[78,-157,2],[95,-172,2.6],[88,-181,3],[70,-172,2]])decal('blood',x,z,s,s,x);
  // əşyalar
  const it=(t,x,z,y,o)=>ITEMS.push({t,x,z,y:y??groundY(x,z)+.0,...o});
  it('smg',3.05,7.75,.92);it('shotgun',3.0,8.6,.92);it('ammo',3.1,9.3,.9);it('med',-5.3,5.9,.55);it('molotov',-5.5,5.0,.8);
  it('ammo',-10,-21);it('molotov',-20,-36.6);it('med',18.5,-24.4);it('ammo',7.4,-36.4);it('med',-9.6,-57);it('ammo',10,-70);it('molotov',9.8,-68.2);
  it('rifle',16.4,-63.2,.99);it('ammo',16.4,-79.6,.99);it('med',39.8,-59.7,.82);it('key',41.1,-59.8,.82);it('ammo',34,-87.2);it('molotov',39.4,-66);
  it('ammo',62.2,-107,-3.3);it('med',99,-104);it('molotov',99,-102.6);it('ammo',61.4,-88);it('med',73,-67);
  it('ammo',82,-146.4,.7);it('ammo',79.4,-146.2,.82);it('med',70,-158,1);it('med',105.5,-168,1);it('molotov',70.8,-159.2,.8);it('molotov',97,-150.2);it('ammo',98.4,-165);it('ammo',76,-163.4);it('med',86,-193.2,1.1);
  buildDetails();
}
function door(x,z,w,d,h,col,y=0,shutter){const g=new THREE.Group();const m=MAT.metal.clone();m.vertexColors=false;m.color.set(col);m.metalness=.12;m.roughness=.85;m.onBeforeCompile=()=>{};if(shutter){const n=14;for(let i=0;i<n;i++){const b=new THREE.Mesh(new THREE.RoundedBoxGeometry(w,h/n*.96,d,1,.02),m);b.position.y=(i+.5)*h/n;g.add(b)}}else{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.y=h/2;g.add(b);const s=w>d;for(const q of[.3,.7]){const r=new THREE.Mesh(new THREE.BoxGeometry(s?w*.8:w+.04,.12,s?d+.04:d*.8),MAT.chrome);r.position.y=h*q;g.add(r)}}g.position.set(x,y,z);g.traverse(o=>{o.castShadow=o.receiveShadow=true});scene.add(g);const c=collide(x,z,Math.max(w,.3),Math.max(d,.3),y,y+h,0,{door:1});return{g,c,open:0,t:0,h,w,d,shutter,x,y,z}}
function flushWorld(){for(const b of BK.values()){const m=MAT[b.mat];if(!m){console.warn('mat',b.mat);continue}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));const N=new Int8Array(b.n.length);for(let i=0;i<N.length;i++)N[i]=Math.round(b.n[i]*127);g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));if(b.lm)g.setAttribute('lm',new THREE.BufferAttribute(b.lm,2,true));if(m.vertexColors){const C=new Uint8Array(b.c.length);for(let i=0;i<C.length;i++)C[i]=Math.min(255,b.c[i]*255);g.setAttribute('color',new THREE.BufferAttribute(C,3,true))}g.setIndex(b.p.length/3>65535?new THREE.Uint32BufferAttribute(b.i,1):new THREE.Uint16BufferAttribute(b.i,1));g.computeBoundingSphere();const M=new THREE.Mesh(g,m);M.matrixAutoUpdate=false;const flat=['paper','mark','glassT','graf','shard','leaf','room'].includes(b.mat);M.castShadow=!flat&&b.mat!=='road'&&!b.mat.startsWith('em');M.receiveShadow=true;if(b.mat==='mark')M.renderOrder=1;if(b.mat==='graf')M.renderOrder=2;if(b.mat==='glassT')M.renderOrder=3;M.userData.k=b.mat;scene.add(M);STAT.tris+=b.i.length/3;STAT.meshes++}BK.clear()}
const STAT={tris:0,meshes:0};
