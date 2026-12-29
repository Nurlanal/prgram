// =====================================================================
//  AVTOMOBİLLƏR: hazır modellər (ikisəviyyəli detal), rəngləmə, palçıq, yanmış variant
// =====================================================================
function crackTex(){return canvasTex(512,256,(g,w,h)=>{g.clearRect(0,0,w,h);let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;for(const[cx,cy,n,L]of[[330,120,24,170],[120,170,15,85]]){const A=[];for(let i=0;i<n;i++)A.push(i/n*6.283+R()*.22);g.lineCap='round';for(const a of A){g.strokeStyle=`rgba(225,238,240,${.45+R()*.4})`;g.lineWidth=.7+R()*1.3;g.beginPath();let x=cx,y=cy,d=a;g.moveTo(x,y);const l=L*(.4+R()*.9);for(let k=0;k<8;k++){d+=(R()-.5)*.24;x+=Math.cos(d)*l/8;y+=Math.sin(d)*l/8;g.lineTo(x,y)}g.stroke()}
  for(const r of[9,17,28,42,60]){g.lineWidth=.9;for(let i=0;i<n;i++){if(R()<.28)continue;g.strokeStyle=`rgba(225,238,240,${.5*R()+.15})`;g.beginPath();g.moveTo(cx+Math.cos(A[i])*r,cy+Math.sin(A[i])*r);const b=A[(i+1)%n];g.lineTo(cx+Math.cos(b)*r*.97,cy+Math.sin(b)*r*.97);g.stroke()}}
  const q=g.createRadialGradient(cx,cy,0,cx,cy,26);q.addColorStop(0,'rgba(240,248,248,.75)');q.addColorStop(1,'rgba(230,240,240,0)');g.fillStyle=q;g.fillRect(cx-30,cy-30,60,60)}})}
function carMats(){
  MAT.carG=new THREE.MeshStandardMaterial({color:0x0a1012,roughness:.05,metalness:0,transparent:true,opacity:.50,envMapIntensity:2.6,depthWrite:false});
  MAT.carX=new THREE.MeshStandardMaterial({map:crackTex(),roughness:.3,transparent:true,depthWrite:false,envMapIntensity:1.5});
  MAT.carD=new THREE.MeshBasicMaterial({color:0x020202});}
const CGE={},cge=(k,f)=>CGE[k]??=f();
const carTyre=()=>cge('ty',()=>{const g=new THREE.LatheGeometry([[.62,-.09],[.93,-.100],[1,-.06],[1,-.030],[.965,-.024],[.965,.024],[1,.030],[1,.06],[.975,.088],[.80,.108],[.66,.098],[.60,.085]].map(p=>new THREE.Vector2(...p)),24);return g});
const HPI=Math.PI/2;

// ---------- UAZ: "Red Expedition (UAZ Hunter)" — tafooR, CC BY 4.0 (sadələşdirilib, rəngi dəyişdirilib) ----------
const UAZ={L:4.05,W:1.80,H:1.92,g:{},list:[],mats:new Map(),q:[]};
function uazGeo(k){if(UAZ.g[k])return UAZ.g[k];const s=k==='amb'?(UAZ.amb??=djson('amb')):k[3]===':'?mdlD(k.slice(0,3))[k.slice(4)]:(UAZ.d??=djson('uaz'))[k],B=(x,T)=>{const a=b64(x);return new T(a.buffer)},g=new THREE.BufferGeometry(),p=B(s.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/(s.s||8000);const n4=B(s.n,Int8Array),N=new Int8Array(P.length);for(let i=0;i<P.length/3;i++)for(let j=0;j<3;j++)N[i*3+j]=n4[i*4+j];
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('uv',new THREE.BufferAttribute(B(s.u,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(B(s.i,Uint16Array),1));g.computeBoundingSphere();return UAZ.g[k]=g}
function uazMat(col){if(UAZ.mats.has(col))return UAZ.mats.get(col);const T=UAZ.t??=[photoTex('uaz-c'),photoTex('uaz-n',1),photoTex('uaz-o',1)],m=new THREE.MeshStandardMaterial({map:T[0],normalMap:T[1],roughnessMap:T[2],metalnessMap:T[2],aoMap:T[2],metalness:1,roughness:.82,envMapIntensity:1.4}),tint={value:new THREE.Color(col)};
  // narıncı boya maskalanıb istənilən rəngə çevrilir, altına palçıq vurulur
  m.onBeforeCompile=s=>{s.uniforms.uTint=tint;s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vU;').replace('#include <project_vertex>','#include <project_vertex>\nvU=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vU;uniform vec3 uTint;uniform sampler2D uNoise;float uMud=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {float mx=max(diffuseColor.r,.02),k=smoothstep(.55,.85,(diffuseColor.r-diffuseColor.b)/mx)*smoothstep(.10,.26,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*clamp(mx/.68,.25,1.25),k);
      vec4 n=texture2D(uNoise,vU.xy*.55+vU.z*.31);uMud=clamp(smoothstep(1.05,.30,vU.y)*(.15+.95*n.r)+.25*smoothstep(.5,.75,n.g),0.,.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.056,.042)*(.7+.6*n.b),uMud);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,uMud);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-uMud;')};
  m.customProgramCacheKey=()=>'uaz';UAZ.mats.set(col,m);return m}
function uaz(x,z,ry,col){const y=groundY(x,z),M=TR(x,y,z,ry),o={x,z,m:[]};for(const l of[0,1])for(const k of['body','glass']){const e=new THREE.Mesh(uazGeo(k+l),k==='glass'?MAT.carG:uazMat(col));e.matrixAutoUpdate=false;e.matrix.copy(M);e.castShadow=k==='body';e.receiveShadow=true;if(k==='glass')e.renderOrder=3;scene.add(e);o.m.push(e);STAT.tris+=l?0:e.geometry.index.count/3}UAZ.list.push(o);
  if(window.__preflush)addGeo('plain',uazGeo('body1'),M,col); // yalnız işıq hesablananda: kölgə üçün
  collide(x,z,UAZ.L,UAZ.W,y,y+1.15,ry);const cx=.45;collide(x+Math.cos(ry)*cx,z-Math.sin(ry)*cx,2.7,1.5,y,y+UAZ.H,ry)}
// ---------- göndərilmiş maşınlar: zaz (toivo, CC BY), rst (Renafox, CC BY-NC), pol (Mickael Boitte, CC BY-NC) ----------
const MDL={zaz:{f:'zaz',L:3.25,W:1.40,H:1.35,belt:.88,cab:[.35,1.9]},rst:{f:'rust',L:5.1,W:1.80,H:1.32,belt:.92,cab:[.25,2.5]},pol:{f:'vw',L:4.7,W:1.88,H:2.1,big:1},
 cor:{f:'cor',L:4.23,W:1.72,H:1.42,belt:.92,cab:[.3,2.2],pr:[0,0,.6667,.6667]},shv:{f:'shvan',L:4.95,W:2.0,H:1.95,big:1,pr:[.875,.875,.8906,.8906]},bus:{f:'bus',L:9.6,W:2.7,H:2.9,big:1},
 scl:{f:'scl',L:5.05,W:1.85,H:1.51,belt:.95,cab:[.3,2.6],pr:[0,0,.625,.625]},a20:{f:'a200',L:4.55,W:1.80,H:1.45,belt:.95,cab:[.3,2.4],pr:[.875,.875,.8906,.8906]},gcl:{f:'gcl',L:4.66,W:1.9,H:1.95,big:1,pr:[.375,0,.5,.125]},zil:{f:'zil',L:7.2,W:2.5,H:2.9,big:1}},MDS=[],MDD={},MDM=new Map();
const mdlD=k=>MDD[k]??=djson(MDL[k].f),hasM=k=>!!(MDD[k]||$('d-'+MDL[k].f));
function mdlMat(k,col,bt){const id=k+col+bt;if(MDM.has(id))return MDM.get(id);const f=MDL[k].f,T=MDL[k].t??=[photoTex(f+'-c'),PHO[f+'-n']?photoTex(f+'-n',1):null,photoTex(f+'-o',1)],m=new THREE.MeshStandardMaterial({map:T[0],normalMap:T[1],roughnessMap:T[2],metalnessMap:T[2],aoMap:T[2],metalness:1,roughness:1,envMapIntensity:1.3,side:THREE.DoubleSide}),tint={value:new THREE.Color(col??0xffffff)},c=k+(col!=null?1:0)+(bt?1:0);
  m.onBeforeCompile=s=>{s.uniforms.uTint=tint;s.uniforms.uNoise=U.noise;s.uniforms.uT=U.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vU;').replace('#include <project_vertex>','#include <project_vertex>\nvU=position;');
    const paint=k==='zaz'&&col!=null?'float mx=max(diffuseColor.r,.01),k=smoothstep(.62,.80,(diffuseColor.r-diffuseColor.b)/mx)*smoothstep(.10,.20,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*clamp(mx/.30,.2,1.3),k);':k==='rst'&&col!=null?'float k=smoothstep(-.02,.06,diffuseColor.b-diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*dot(diffuseColor.rgb,vec3(.33))/.26,k);':MDL[k].pr&&col!=null?`if(vMapUv.x>${MDL[k].pr[0].toFixed(4)}&&vMapUv.x<${MDL[k].pr[2].toFixed(4)}&&vMapUv.y>${MDL[k].pr[1].toFixed(4)}&&vMapUv.y<${MDL[k].pr[3].toFixed(4)}){float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));${k==='cor'||k==='scl'?'float k=smoothstep(.09,.3,hi)*(1.-smoothstep(.1,.35,(hi-lo)/max(hi,.01)));diffuseColor.rgb=mix(diffuseColor.rgb,uTint*clamp(hi/.6,.4,1.2),k);':'diffuseColor.rgb=uTint;'}}`:'';
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vU;uniform vec3 uTint;uniform float uT;uniform sampler2D uNoise;float uMud=0.,uBl=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {${paint}${k==='pol'?'uBl=smoothstep(.05,.16,diffuseColor.b-diffuseColor.r*2.)*step(1.9,vU.y);diffuseColor.rgb*=.62;':''}
      vec4 n=texture2D(uNoise,vU.xy*.55+vU.z*.31);uMud=clamp(smoothstep(.95,.22,vU.y)*(.12+.9*n.r)+.22*smoothstep(.5,.75,n.g),0.,.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.056,.042)*(.7+.6*n.b),uMud);
      ${bt?'float g=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(g)*.16+.008,vec3(.085,.042,.024)*(.4+n.r),smoothstep(.35,.95,texture2D(uNoise,vU.xz*.9+vU.y*1.7).r*.6+n.b*.5)*.7);uMud=1.;':''}}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(max(roughnessFactor,.12),.92,uMud);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-uMud;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${k==='pol'?'totalEmissiveRadiance+=vec3(.12,.5,6.5)*uBl*step(0.,sin(uT*6.5+sign(vU.z)*1.57))*step(0.,sin(uT*24.));':''}`)};
  m.customProgramCacheKey=()=>'mdl'+c;MDM.set(id,m);return m}
function mdl(k,x,z,ry,col,o={}){const c=MDL[k],y=o.y??groundY(x,z),bt=!!o.burnt,M=TR(x,y,z,ry,0,o.roll||0),D=mdlD(k),mt=mdlMat(k,col,bt),e={x,z,l:[[],[]]};
  for(const l of[0,1])for(const g of['body','glass','load']){if(!D[g+l]||g==='glass'&&bt||g==='load'&&!o.load)continue;const m=new THREE.Mesh(uazGeo(k+':'+g+l),g==='glass'?MAT.carG:mt);m.matrixAutoUpdate=false;m.matrix.copy(M);m.castShadow=g!=='glass';m.receiveShadow=true;if(g==='glass')m.renderOrder=3;m.visible=false;scene.add(m);e.l[l].push(m);if(!l)STAT.tris+=m.geometry.index.count/3}
  MDS.push(e);if(window.__preflush)addGeo('plain',uazGeo(k+':body1'),M,bt?0x1a1715:col??0x9a9a98);
  if(c.big)collide(x,z,c.L,c.W,y,y+c.H,ry);else{collide(x,z,c.L,c.W,y,y+c.belt,ry);collide(x+Math.cos(ry)*c.cab[0],z-Math.sin(ry)*c.cab[0],c.cab[1],c.W*.82,y,y+c.H+(o.load?.3:0),ry)}}
// model bu tərtibdə yoxdursa, ən yaxın açıq lisenziyalı modellə əvəz olunur
const MFB={scl:'cor',a20:'cor',gcl:'shv',zil:'uaz',rst:'cor',pol:'shv',bus:'shv'};
function auto(k,x,z,ry,col,o={}){while(MDL[k]&&!hasM(k))k=MFB[k]||'zaz';if(k==='uaz')return uaz(x,z,ry,col??0x4a5638);mdl(k,x,z,ry,o.burnt?null:col,o)}
const zaz=(x,z,ry,col,o)=>mdl('zaz',x,z,ry,col,o),rusty=(x,z,ry,col,o={})=>auto('rst',x,z,ry,col,o),police=(x,z,ry,o={})=>auto('pol',x,z,ry,hasM('pol')?null:0xc9ccd0,o);
// ---------- TƏCİLİ YARDIM: "Ambulance" — mk2design, CC BY 4.0 (yazıları azərbaycancalaşdırılıb) ----------
const AMB={L:6.1,W:2.3,H:2.45,list:[],on:{value:0},m:null};
function ambMat(){if(AMB.m)return AMB.m;const m=AMB.m=new THREE.MeshStandardMaterial({map:photoTex('amb-c'),color:0x8f908e,normalMap:photoTex('amb-n',1),metalness:.12,roughness:.42,envMapIntensity:1.5,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vA;attribute float blk;varying float vK;').replace('#include <project_vertex>','#include <project_vertex>\nvA=position;vK=blk;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vA;varying float vK;uniform float uT;uniform sampler2D uNoise;float gA=0.,mA=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b));gA=(1.-smoothstep(.10,.30,mx))*smoothstep(1.0,1.12,vA.y)*step(c.r,c.b*1.02);
      vec4 n=texture2D(uNoise,vA.xy*.5+vA.z*.33);mA=clamp(smoothstep(1.25,.25,vA.y)*(.12+.9*n.r)+.22*smoothstep(.5,.8,n.g),0.,.75);diffuseColor.rgb=mix(c,vec3(.070,.058,.045)*(.7+.6*n.b),mA*(1.-gA*.6));}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.9,mA),.07,gA);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float r=smoothstep(.12,.3,diffuseColor.r-diffuseColor.g),b=step(0.,sin(uT*7.+sign(vA.z)*1.57))*step(.0,sin(uT*21.));totalEmissiveRadiance+=vec3(5.5,.16,.08)*r*vK*b;}`)};m.customProgramCacheKey=()=>'amb';return m}
function amb(x,z,ry,o={}){const y=o.y??groundY(x,z),M=TR(x,y,z,ry),g=uazGeo('amb');
  // tavandakı işıq zolağı atlasdakı yerinə görə tanınır; yalnız "on" maşında yanıb-sönür
  const G=o.on?g.clone():g,u=g.attributes.uv,k=new Uint8Array(u.count);if(o.on)for(let i=0;i<u.count;i++){const X=u.getX(i),Y=u.getY(i);if(X>.09&&X<.365&&Y>.375&&Y<.45||X>.095&&X<.155&&Y>.68)k[i]=255}if(o.on||!g.attributes.blk)G.setAttribute('blk',new THREE.BufferAttribute(k,1,true));
  const e=new THREE.Mesh(G,ambMat());e.matrixAutoUpdate=false;e.matrix.copy(M);e.castShadow=e.receiveShadow=true;scene.add(e);AMB.list.push({x,z,e});STAT.tris+=g.index.count/3;if(window.__preflush)addGeo('plain',g,M,0xb8b0ae);
  collide(x,z,AMB.L,AMB.W,y,y+AMB.H,ry)}
function uazLod(c,far){const nr=Q.cull<80?10:19;for(const u of MDS){const d=Math.hypot(u.x-c.x,u.z-c.z),on=d<far;for(const m of u.l[0])m.visible=on&&d<nr;for(const m of u.l[1])m.visible=on&&d>=nr}for(const a of AMB.list)a.e.visible=Math.hypot(a.x-c.x,a.z-c.z)<far+3;for(const u of UAZ.list){const d=Math.hypot(u.x-c.x,u.z-c.z),on=d<far,n=d<(Q.cull<80?13:22);u.m[0].visible=u.m[1].visible=on&&n;u.m[2].visible=u.m[3].visible=on&&!n}}
