// =====================================================================
//  HESABLANMIŞ İŞIQ: böyük səthlər üçün lightmap, qalanları üçün 3D işıq şəbəkəsi
//  (tools/bake.cpp hesablayır; burada yalnız yerləşmə və oxunma var)
// =====================================================================
const LM={S:2048,R:8,E:10,on:false,mats:['road','roadDry','con','conIn','plaster','plasterIn','tile','wood','metal','pave','mtile','mwall'],q:[],V:{x0:-24,z0:-198,nx:142,nz:212,ny:8}};
const BK_U={a:{value:null},b:{value:null},va:{value:null},vb:{value:null},sky:{value:new THREE.Color()},fire:{value:new THREE.Vector3()},on:{value:0}};
LM.baked=l=>!l.off&&!l.dyn&&(!l.fl||l.fl<=.3);
// namizəd dördbucaqlar: qutu üzləri, sahəsi kifayət qədər böyük olanlar
function lmQuads(){const Q_=[];for(const b of BK.values()){if(!LM.mats.includes(b.mat)||!b.q||b.fl>=0)continue;for(const q of b.q){const P=k=>[b.p[(q+k)*3],b.p[(q+k)*3+1],b.p[(q+k)*3+2]],o=P(0),a=P(1),c=P(3),eu=a.map((v,i)=>v-o[i]),ev=c.map((v,i)=>v-o[i]),lu=Math.hypot(...eu),lv=Math.hypot(...ev);if(lu*lv<.2||Math.min(lu,lv)<.12)continue;Q_.push({b,q,o,eu,ev,lu,lv,n:[b.n[q*3],b.n[q*3+1],b.n[q*3+2]]})}}return Q_}
// sinif: 0 görünmür, 1 uzaq, 2 orta, 3 yaxın → teksel sıxlığı
function lmPack(Q_,cls){const S=LM.S,L=[];Q_.forEach((q,i)=>{const c=cls[i];if(!c)return;const d=LM.R/[0,4,2,1][c],f=v=>Math.max(2,Math.min(S>>1,Math.ceil(Math.round(v*d*64)/64)+1));q.w=f(q.lu);q.h=f(q.lv);q.id=i;L.push(q)});
  L.sort((a,b)=>b.h-a.h||b.w-a.w||a.id-b.id);let x=0,y=0,r=0;for(const q of L){if(x+q.w+1>S){x=0;y+=r+1;r=0}q.x=x;q.y=y;x+=q.w+1;r=Math.max(r,q.h)}LM.h=y+r;return L}
function lmAttr(L){for(const q of L){const l=q.b.lm||=new Uint16Array(q.b.p.length/3*2),s=65535/LM.S,x0=(q.x+.5)*s,x1=(q.x+q.w-.5)*s,y0=(q.y+.5)*s,y1=(q.y+q.h-.5)*s;[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].forEach((v,k)=>{l[(q.q+k)*2]=Math.round(v[0]);l[(q.q+k)*2+1]=Math.round(v[1])})}}
const b64=s=>typeof s==='string'?b64u(s):s;
async function lmPixels(id){const im=new Image();im.src=$('d-'+id).textContent;await imReady(im);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);$('d-'+id).remove();return{d:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}}
async function loadLight(){if(!$('d-lmeta')||window.__nolm)return;
  try{const m=djson('lmeta'),Q_=lmQuads();if(Q_.length!==m.n)throw Error('quad '+Q_.length+'≠'+m.n);const c=b64(m.cls),cls=Uint8Array.from({length:m.n},(_,i)=>c[i>>2]>>(i%4*2)&3);const L=lmPack(Q_,cls);if(L.length!==m.used||LM.h!==m.h)throw Error('yerləşmə');lmAttr(L);
    const[A,B,VA,VB]=await Promise.all(['lma','lmb','lva','lvb'].map(lmPixels));const S=LM.S,H=m.th,a=new Uint8Array(S*H*4),b=new Uint8Array(S*H*2);
    for(let i=0,n=S*H;i<n;i++){a[i*4]=A.d[i*4];a[i*4+1]=A.d[i*4+1];a[i*4+2]=A.d[i*4+2];a[i*4+3]=B.d[i*4];b[i*2]=B.d[(i+n)*4];b[i*2+1]=B.d[(i+2*n)*4]}
    const t=(d,w,h,f)=>{const x=new THREE.DataTexture(d,w,h,f);x.minFilter=x.magFilter=THREE.LinearFilter;x.unpackAlignment=1;x.needsUpdate=true;return x},{nx,ny,nz}=LM.V,N=nx*ny*nz,va=new Uint8Array(N*4),vb=new Uint8Array(N*2);
    for(let i=0;i<N;i++){va[i*4]=VA.d[i*4];va[i*4+1]=VA.d[i*4+1];va[i*4+2]=VA.d[i*4+2];va[i*4+3]=VB.d[i*4];vb[i*2]=VB.d[i*4+1];vb[i*2+1]=VB.d[i*4+2]}
    const t3=(d,f)=>{const x=new THREE.Data3DTexture(d,nx,nz,ny);x.format=f;x.minFilter=x.magFilter=THREE.LinearFilter;x.wrapS=x.wrapT=x.wrapR=THREE.ClampToEdgeWrapping;x.unpackAlignment=1;x.needsUpdate=true;return x};
    BK_U.a.value=t(a,S,H,THREE.RGBAFormat);BK_U.b.value=t(b,S,H,THREE.RGFormat);BK_U.va.value=t3(va,THREE.RGBAFormat);BK_U.vb.value=t3(vb,THREE.RGFormat);/* videoçipə ötürüləndən sonra RAM nüsxəsi (17 MB) silinir */for(const k of['a','b','va','vb']){const t=BK_U[k].value;t.onUpdate=()=>{const i=t.image;BT.mb+=i.data?i.data.byteLength/1048576:0;t.source.data={width:i.width,height:i.height,depth:i.depth,data:null};t.onUpdate=null}}LM.vs=S/H;LM.on=true;for(const l of LIGHTS)l.bk=LM.baked(l)}
  catch(e){console.warn('lightmap',e.message)}for(const k of['lmeta','lma','lmb','lva','lvb'])$('d-'+k)?.remove()}
// materiala hesablanmış işığı qoşur; lm=true olduqda həndəsədə "lm" atributu var
function bakeLit(m,lm){if(!LM.on||m.userData.bk)return m;m.userData.bk=1;const ob=m.onBeforeCompile,ok=m.customProgramCacheKey,V=LM.V;
  m.onBeforeCompile=function(s,r){ob&&ob.call(this,s,r);Object.assign(s.uniforms,{bA:BK_U.a,bB:BK_U.b,bVA:BK_U.va,bVB:BK_U.vb,bSky:BK_U.sky,bFire:BK_U.fire,bOn:BK_U.on});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 bP,bN;${lm?'attribute vec2 lm;varying vec2 bL;':''}`).replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 nn=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;\n#endif\nbP=(modelMatrix*q).xyz;bN=normalize(mat3(modelMatrix)*nn);}${lm?`bL=lm*vec2(1.,${LM.vs.toFixed(6)});`:''}`);
    const ch=THREE.ShaderChunk;let lb=ch.lights_fragment_begin;
    lb=lb.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=mix(1.,bS.g,bOn);');
    if(lm){const i=lb.indexOf('getPointLightInfo('),j=lb.indexOf(';',i)+1,k=lb.indexOf('RE_Direct(',j),e=lb.indexOf(';',k)+1;lb=lb.slice(0,j)+'bD=reflectedLight.directDiffuse;bSp=reflectedLight.directSpecular;'+lb.slice(j,e)+`if(bH>.5&&pointLight.decay<1.695){float w=dot(directLight.color,vec3(.33))*max(dot(bN,normalize(pointLight.position-geometryPosition)*mat3(viewMatrix)),0.);float v=clamp(dot(bE,vec3(.33))/(w*.7+2e-3),0.,1.);reflectedLight.directDiffuse=bD;reflectedLight.directSpecular=mix(bSp,reflectedLight.directSpecular,v*v);}`+lb.slice(e)}
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 bP,bN;${lm?'varying vec2 bL;uniform sampler2D bA,bB;':''}uniform mediump sampler3D bVA,bVB;uniform vec3 bSky,bFire;uniform float bOn;vec3 bD,bSp,bE;vec2 bS;float bH;`)
      .replace('#include <lights_fragment_begin>',`{vec4 a;bH=0.;
        ${lm?'if(bL.x>0.){a=texture2D(bA,bL);bS=texture2D(bB,bL).rg;bH=1.;}else':''}
        {vec3 p=bP+normalize(bN)*.45;float ly=p.y<-.6?clamp((p.y+3.3)/1.5,0.,1.):2.+clamp((p.y-.6)/1.5,0.,5.);vec3 c=vec3((p.x-(${V.x0.toFixed(1)}))/${V.nx.toFixed(1)},(p.z-(${V.z0.toFixed(1)}))/${V.nz.toFixed(1)},(ly+.5)/${V.ny.toFixed(1)});a=texture(bVA,c);bS=texture(bVB,c).rg;}
        if(bP.x<-23.5&&bP.z<-90.){a=vec4(0.);bS=vec2(.85,.9);}
        a*=a*${LM.E.toFixed(1)};bS*=bS;bE=a.rgb+bFire*a.a;}\n`+lb)
      .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
        if(bOn>.5){vec3 bG=normalize((viewMatrix*vec4(normalize(bN),0.)).xyz);float k=clamp(dot(normal,bG),0.,1.);
          // market qaranlıqdır: ümumi işıq yalnız onun içində azaldılır
          float mk=step(12.05,bP.x)*step(bP.x,42.1)*step(-88.,bP.z)*step(bP.z,-57.9)*step(-.5,bP.y)*step(bP.y,3.55);float mE=1.-.62*mk,mA=1.-.86*mk;
          #if defined(RE_IndirectDiffuse)
          irradiance=(bE*1.25*mE+bSky*bS.r*mE+mA*vec3(.085,.105,.135)*(bP.y<-.4?2.8:1.)*(1.+1.7*(1.-clamp(bS.r*3.,0.,1.))))*mix(.45,1.,k*k);
          #endif
          #if defined(USE_ENVMAP)&&defined(STANDARD)
          float so=clamp(bS.r*1.3+dot(bE,vec3(.33))*1.2+.10,0.,1.15)*mE;radiance*=so;
          #ifdef USE_CLEARCOAT
          clearcoatRadiance*=so;
          #endif
          #endif
        }`)};
  m.customProgramCacheKey=function(){return'bk2'+(lm?1:0)+(ok?ok.call(this):'')+(ob?ob.toString().length:0)};m.needsUpdate=true;return m}
