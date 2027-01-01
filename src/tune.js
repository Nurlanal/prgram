// ---------- cihaza uyğunlaşma: çip/yaddaş analizi, ilk açılış testi, tekstura sıxılması, örtülənlərin atılması, istilik ----------
const TXZ={on:TOUCH&&(WEAK||GRK===2||GRK!==3&&MEM>0&&MEM<7000),a:0,b:0,n:0};
const curQ=()=>SET.q==='auto'?autoQ():SET.q==='vlow'||SET.q==='xlow'?'low':SET.q;
// kadr hədəfi: Aşağı və Orta 30, Yüksək və Ultra 60 (oyunçu "FPS həddi"ni özü seçməyibsə)
const fLim=()=>AD.lk||(TH.l>1||PW.l?30:SET.lim<0?TOUCH?curQ()==='low'||curQ()==='med'?30:60:0:SET.lim);
const andr=f=>{try{return JSON.parse(window.AndroidApp[f]())}catch(e){return null}};
const DEV=(()=>{const d=andr('device')||{},c=navigator.hardwareConcurrency||0;return{model:d.model||'',soc:d.soc||'',cores:d.cores||c,mhz:d.mhz||0,ram:MEM||(navigator.deviceMemory||0)*1024,hz:d.hz||[],os:d.sdk||0,wv:d.wv||'',gpu:GPU}})();
// ---------- ETC2: teksturalar yükləmə vaxtı videoçipin özündə sıxılır (rəng 8 dəfə, şəffaf və relyef 4 dəfə az yer tutur) ----------
const ETC_FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D t;uniform int lv,md,sr,y0;out uvec4 o;
const int A[8]=int[8](2,5,9,13,18,24,33,47);const int B[8]=int[8](8,17,29,42,60,80,106,183);
const int E[32]=int[32](-3,-7,-10,-13,2,6,9,12,-2,-4,-6,-13,1,3,5,12,-1,-2,-3,-10,0,1,2,9,-3,-5,-7,-9,2,4,6,8);const int EI[4]=int[4](1,3,13,15);
vec4 px[16];
uint bs(uint v){return(v>>24)|((v>>8)&0xff00u)|((v<<8)&0xff0000u)|(v<<24);}
void col(int f,out uvec2 r,out float er){vec3 a[2];a[0]=a[1]=vec3(0.);for(int i=0;i<16;i++)a[f==0?i>>3:(i&3)>>1]+=px[i].rgb/8.;
  ivec3 p=ivec3(floor(a[0]*31./255.+.5)),q=ivec3(floor(a[1]*31./255.+.5)),d=q-p;uint hi;vec3 c[2];
  if(all(greaterThanEqual(d,ivec3(-4)))&&all(lessThanEqual(d,ivec3(3)))){c[0]=vec3((p<<3)|(p>>2));c[1]=vec3((q<<3)|(q>>2));uvec3 u=uvec3(p),e=uvec3(d&7);hi=u.r<<27|e.r<<24|u.g<<19|e.g<<16|u.b<<11|e.b<<8|2u;}
  else{p=ivec3(floor(a[0]*15./255.+.5));q=ivec3(floor(a[1]*15./255.+.5));c[0]=vec3(p*17);c[1]=vec3(q*17);uvec3 u=uvec3(p),e=uvec3(q);hi=u.r<<28|e.r<<24|u.g<<20|e.g<<16|u.b<<12|e.b<<8;}
  hi|=uint(f);uint lo=0u;er=0.;float v[16];for(int i=0;i<16;i++){vec3 w=px[i].rgb-c[f==0?i>>3:(i&3)>>1];er+=dot(w,w);v[i]=w.r+w.g+w.b;}
  for(int s=0;s<2;s++){float be=1e18;int bt=0;for(int k=0;k<8;k++){float m=float(A[k]),n=float(B[k]),e=0.;for(int j=0;j<8;j++){int i=f==0?s*8+j:(j>>1)*4+s*2+(j&1);float w=abs(v[i]),g=w>1.5*(m+n)?n:m;e+=3.*g*g-2.*g*w;}if(e<be){be=e;bt=k;}}
    er+=be;hi|=uint(bt)<<(s==0?5:2);float h=1.5*float(A[bt]+B[bt]);for(int j=0;j<8;j++){int i=f==0?s*8+j:(j>>1)*4+s*2+(j&1);if(v[i]<0.)lo|=1u<<(16+i);if(abs(v[i])>h)lo|=1u<<i;}}
  r=uvec2(bs(hi),bs(lo));}
uvec2 eac(){float mn=255.,mx=0.;for(int i=0;i<16;i++){mn=min(mn,px[i].a);mx=max(mx,px[i].a);}int bt=2,bm=1,bb=int(mn+.5);
  if(mx-mn>.5){float be=1e18;for(int k=0;k<4;k++){float lo=float(E[k*8+3]),hi=float(E[k*8+7]);int m=clamp(int((mx-mn)/(hi-lo)+.7),1,15);int b=clamp(int((mx+mn-(hi+lo)*float(m))*.5+.5),0,255);float e=0.;for(int i=0;i<16;i++){float q=1e9;for(int j=0;j<8;j++)q=min(q,abs(clamp(float(b+E[k*8+j]*m),0.,255.)-px[i].a));e+=q*q;}if(e<be){be=e;bt=k;bm=m;bb=b;}}}
  uint hi=uint(bb)<<24|uint(bm)<<20|uint(EI[bt])<<16,lo=0u;for(int i=0;i<16;i++){float q=1e9;int x=4;for(int j=0;j<8;j++){float d=abs(clamp(float(bb+E[bt*8+j]*bm),0.,255.)-px[i].a);if(d<q){q=d;x=j;}}
    for(int b=0;b<3;b++)if((x>>b&1)==1){int s=45-3*i+b;if(s>31)hi|=1u<<(s-32);else lo|=1u<<s;}}
  return uvec2(bs(hi),bs(lo));}
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*4,S=textureSize(t,lv)-1;b.y-=y0*4;for(int i=0;i<16;i++){vec4 c=texelFetch(t,min(b+ivec2(i>>2,i&3),S),lv);if(sr==1)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,1e-5),vec3(1./2.4))-.055,step(.0031308,c.rgb));if(md==2)c=vec4(c.ggg,min(c.r,.98));px[i]=floor(c*255.+.5);}
  uvec2 p,q;float e,f;col(0,p,e);col(1,q,f);if(f<e)p=q;o=md==0?uvec4(p,0u,0u):uvec4(eac(),p);}`;
function etcInit(){const g=renderer.getContext();TXZ.on=TXZ.on&&!!g.getExtension('WEBGL_compressed_texture_etc');if(!TXZ.on||TXZ.p)return TXZ.on;try{const s=(t,c)=>{const h=g.createShader(t);g.shaderSource(h,c);g.compileShader(h);return h},p=g.createProgram();g.attachShader(p,s(g.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'));g.attachShader(p,s(g.FRAGMENT_SHADER,ETC_FS));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw g.getProgramInfoLog(p);
  TXZ.p=p;TXZ.u={};for(const k of['t','lv','md','sr','y0'])TXZ.u[k]=g.getUniformLocation(p,k);TXZ.f=g.createFramebuffer();TXZ.v=g.createVertexArray()}catch(e){TXZ.on=false;TXZ.err=String(e)}return TXZ.on}
// l — eyni şəkli paylaşan teksturalar; nrm — relyef xəritəsidir. Uğursuz olsa, tekstura olduğu kimi qalır
function texZip(l,nrm){const t=l[0],im=t.image,w=im.width,h=im.height;if(w<64||h<64||nrm&&!WEAK||l.some(x=>x.isDataTexture||x.isCompressedTexture||x.userData.live||x.colorSpace!==t.colorSpace||x.generateMipmaps!==t.generateMipmaps||x.type!==THREE.UnsignedByteType||x.format!==THREE.RGBAFormat))return false;
  const g=renderer.getContext(),T=renderer.properties.get(t).__webglTexture;if(!T)return false;while(g.getError()&&!g.isContextLost());// köhnə WebView yalnız tərəfləri 4-ə bölünən pillələri qəbul edir
  let n=0;while((!n||t.generateMipmaps)&&!((w>>n)%4)&&!((h>>n)%4)&&w>>n&&h>>n)n++;if(!n||t.generateMipmaps&&Math.min(w>>n,h>>n)>16)return false;const L=[];let W=0,H=0;for(let i=0;i<n;i++){const a=Math.max(1,w>>i),b=Math.max(1,h>>i),x=Math.ceil(a/4),y=Math.ceil(b/4);L.push([a,b,x,y,H]);W=Math.max(W,x);H+=y}
  g.bindVertexArray(TXZ.v);g.bindFramebuffer(g.FRAMEBUFFER,TXZ.f);for(const k of[g.BLEND,g.DEPTH_TEST,g.CULL_FACE,g.SCISSOR_TEST,g.STENCIL_TEST])g.disable(k);g.colorMask(true,true,true,true);
  // şəffaflıq varmı: kiçik pillə oxunur
  let md=nrm?2:1;if(!nrm&&n>3){const k=Math.max(0,n-5),q=L[k],b=new Uint8Array(q[0]*q[1]*4);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,T,k);if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE){g.readPixels(0,0,q[0],q[1],g.RGBA,g.UNSIGNED_BYTE,b);md=0;for(let i=3;i<b.length;i+=4)if(b[i]<255){md=1;break}}}
  const D=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,D);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32UI,W,H);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,D,0);let ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
  if(ok){g.useProgram(TXZ.p);g.bindTexture(g.TEXTURE_2D,T);g.bindSampler(0,null);const u=TXZ.u;g.uniform1i(u.t,0);g.uniform1i(u.md,md);g.uniform1i(u.sr,t.colorSpace===THREE.SRGBColorSpace?1:0);L.forEach((q,i)=>{g.viewport(0,q[4],q[2],q[3]);g.uniform1i(u.lv,i);g.uniform1i(u.y0,q[4]);g.drawArrays(g.TRIANGLES,0,3)});
    const R=new Uint32Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA_INTEGER,g.UNSIGNED_INT,R);ok=!g.getError()&&!g.isContextLost();
    if(ok){const mp=L.map(q=>{const k=md?4:2,o=new Uint32Array(q[2]*q[3]*k);let j=0;for(let y=0;y<q[3];y++)for(let x=0;x<q[2];x++){const i=((q[4]+y)*W+x)*4;for(let c=0;c<k;c++)o[j++]=R[i+c]}return{data:new Uint8Array(o.buffer),width:q[0],height:q[1]}});
      const st={width:w,height:h};t.source.data=st;for(const x of l){x.dispose();x.isCompressedTexture=true;x.format=md?THREE.RGBA_ETC2_EAC_Format:THREE.RGB_ETC2_Format;x.mipmaps=mp;x.generateMipmaps=false;x.needsUpdate=true}
      TXZ.a+=w*h*4*(n>1?1.33:1)/1e6;TXZ.b+=mp.reduce((s,m)=>s+m.data.length,0)/1e6;TXZ.n++}}
  g.deleteTexture(D);renderer.resetState();if(ok)for(const x of l){renderer.initTexture(x)}if(ok)for(const x of l)x.mipmaps=x.mipmaps.map(m=>({width:m.width,height:m.height}));return ok}
// ---------- ilk istifadədə yığılan şeyderlər əvvəlcədən hazırlanır (oyunun ortasında ilişmə olmasın) ----------
function warmExtra(){const g=new THREE.Group(),q=new THREE.PlaneGeometry(.1,.1),un=[];for(const k in GM)if(GM[k].isMaterial)g.add(new THREE.Mesh(q,GM[k]));if(WP.AK47)try{vmGun('AK47')}catch(e){}const r=FREE.n&&FREE.n[0];if(r&&ASH.m[0]){const m=r.mesh.material;r.mesh.material=ASH.m[0];un.push(()=>r.mesh.material=m)}g.position.y=-50;scene.add(g);scorch(V3(0,0,-20));for(const x of FRV.m)x.visible=false;return()=>{scene.remove(g);q.dispose();for(const f of un)f()}}
// ---------- Occlusion Culling: divarın arxasında tam gizlənən obyekt çəkilmir. Qutusu dərinlik buferinə qarşı videoçipdə yoxlanır, cavab gözlənilmir;
// qutu 0,9 m şişirdilir və iki ardıcıl "görünmür" cavabı tələb olunur ki, küncdən çıxanda obyekt gec görünməsin ----------
const OC={on:false,f:0,l:[],w:[],p:[],s:null,cut:0,mv:0,x:0,y:0,z:0};
function ocInit(){OC.s=new THREE.Scene();OC.s.matrixWorldAutoUpdate=false;const b=new THREE.BoxGeometry(1,1,1),m=new THREE.ShaderMaterial({colorWrite:false,depthWrite:false,fog:false,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'}),g=renderer.getContext();
  for(let i=0;i<28;i++){const o=new THREE.Mesh(b,m);o.frustumCulled=false;o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;o.visible=false;o.onBeforeRender=()=>g.beginQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE,o.c.q);o.onAfterRender=()=>{g.endQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE);o.c.w=1;OC.w.push(o.c)};OC.s.add(o);OC.p.push(o)}}
// çəkiliş siyahısı qurulanda çağırılır: false — obyekt gizlidir
function ocSee(o,s){let c=o._oc;if(!c)c=o._oc={h:0,f:-9,q:null,w:0,o,id:OC.id=(OC.id||0)+1,x:0,y:0,z:0,a:0,b:0,d:0,n:0};const F=OC.f;if(F-c.f>2)c.h=0;c.f=F;const b=o.userData.fbx,M=.9;if(b){c.x=(b.min.x+b.max.x)/2;c.y=(b.min.y+b.max.y)/2;c.z=(b.min.z+b.max.z)/2;c.a=b.max.x-c.x+M;c.b=b.max.y-c.y+M;c.d=b.max.z-c.z+M}else{c.x=s.center.x;c.y=s.center.y;c.z=s.center.z;c.a=c.b=c.d=s.radius+M}
  const p=FRC.c;if(Math.abs(p.x-c.x)<c.a+.3&&Math.abs(p.y-c.y)<c.b+.3&&Math.abs(p.z-c.z)<c.d+.3){c.h=0;return true}if(!c.w&&(F+c.id)%(c.h<1?OC.mv?16:40:c.h<2?1:OC.mv?3:9)===0)OC.l.push(c);if(c.h>1){OC.cut++;return false}return true}
function ocRun(){const g=renderer.getContext();/* cavablar növbə ilə gəlir: birincisi hazır deyilsə, qalanı soruşulmur */let k=0;for(;k<OC.w.length;k++){const c=OC.w[k];if(!g.getQueryParameter(c.q,g.QUERY_RESULT_AVAILABLE))break;c.w=0;c.h=g.getQueryParameter(c.q,g.QUERY_RESULT)||c.jp?0:c.h+1;c.jp=0}if(k)OC.w.splice(0,k)
  if(!OC.l.length)return;OC.l.sort((a,b)=>(b.h>0)-(a.h>0)||a.n-b.n);let n=0;for(const o of OC.p){const c=OC.l[n++];o.visible=!!c;if(!c)continue;c.n=OC.f;c.q??=g.createQuery();o.c=c;const e=o.matrixWorld.elements;e[0]=c.a*2;e[5]=c.b*2;e[10]=c.d*2;e[12]=c.x;e[13]=c.y;e[14]=c.z}
  const ac=renderer.autoClear,sn=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;renderer.autoClear=false;renderer.render(OC.s,cam);renderer.autoClear=ac;renderer.shadowMap.needsUpdate=sn}
function ocFrame(){OC.f++;OC.l.length=0;OC.cut=0;const c=FRC.c;/* kamera sıçradı: köhnə cavablar etibarsızdır */const mv=Math.hypot(c.x-OC.x,c.y-OC.y,c.z-OC.z);OC.mv=mv>.004?8:Math.max(0,OC.mv-1);if(mv>1.5){OC.f+=9;for(const w of OC.w)w.jp=1}OC.x=c.x;OC.y=c.y;OC.z=c.z;OC.on=!!OC.s&&TOUCH&&SET.oc!==false&&(Q.post<2)&&!CT.t}
// ---------- matrislər kadrda bir dəfə yenilənir; gizli obyektlər (hovuzdakı zombilər və s.) növbə ilə 8 kadrdan bir ----------
let mu_=0;function matUpd(){mu_++;const L=scene.children;for(let i=0;i<L.length;i++){const o=L[i];if(o.visible||!(i+mu_&7))o.updateMatrixWorld()}}
// zəif çipdə çəkiliş sırası: əvvəl yaxın məsafə qatları (arxadakı piksellər boş yerə hesablanmasın), qatın içində eyni şeyder və material yanaşı
const zBk=z=>z<6?0:z<14?1:z<30?2:3,pgId=m=>{const p=renderer.properties.get(m).currentProgram;return p?p.id:0};
function weakSort(a,b){if(a.groupOrder!==b.groupOrder)return a.groupOrder-b.groupOrder;if(a.renderOrder!==b.renderOrder)return a.renderOrder-b.renderOrder;const d=zBk(a.z)-zBk(b.z);if(d)return d;const m=a.material,n=b.material;if(m!==n)return pgId(m)-pgId(n)||m.id-n.id;return a.z-b.z||a.id-b.id}
// ---------- rejim oyunda dəyişəndə işıq/kölgə sayı dəyişir və bütün şeyderlər yenidən yığılmalıdır: oyunun ortasında donmasın deyə hamısı seçim anında hazırlanır ----------
const QW={on:false,ok:false,re:0,seen:new Set()},qwSig=()=>[Q.lights,+!!Q.shadow,Q.post,+!!Q.refl,Q.vol,+!!Q.bloom,Q.msaa].join();
async function qWarm(){if(!QW.ok)return;if(QW.on){QW.re=1;return}const sg=qwSig();if(QW.seen.has(sg))return;QW.on=true;const e=$('qwm'),k0=AD.k,w=ms=>new Promise(r=>setTimeout(r,ms));e.hidden=false;
  try{await w(60);AD.k=0;await warmDraw()}catch(x){console.error(x)}AD.k=k0;QW.seen.add(sg);e.hidden=true;last=performance.now();fa_=16;AD.s=AD.n=AD.bad=0;QW.on=false;if(QW.re){QW.re=0;qWarm()}}
// bütün materialların və kölgə variantlarının şeyderi; silahların görünüşü sonra əvvəlki halına qayıdır
async function warmDraw(){const R=VM.root,v0=R.visible,gs=Object.values(VM.guns).map(g=>[g.g,g.g.visible]),cv=cam.visible;R.visible=cam.visible=true;for(const[g]of gs)g.visible=true;const wx=warmExtra();scene.updateMatrixWorld();
  try{renderer.setRenderTarget(post&&Q.post?post.rt:null);const cp=renderer.compileAsync(scene,cam).catch(()=>{});renderer.setRenderTarget(null);await cp;const f0=G.frame;for(let i=0;i<4;i++){G.frame++;draw(.016)}G.frame=f0}finally{wx();R.visible=v0;cam.visible=cv;for(const k in VM.guns){const q=VM.guns[k].g,a=gs.find(x=>x[0]===q);q.visible=!!a&&a[1]}draw(.016)}}
// ---------- istilik: telefon qızanda qrafika yükü azaldılır, soyuyandan 60 saniyə sonra qaytarılır ----------
const TH={s:-1,l:0,t:0,c:0};
function thUpd(raw){if((TH.t-=raw)>0)return;TH.t=5;pwUpd();hzUpd(fLim());let s=TH.tst??-1;if(TH.tst===undefined)try{s=window.AndroidApp.thermal()}catch(e){return}TH.s=s;const w=s>=3?2:s===2?1:0;if(w>=TH.l)TH.c=0;else if((TH.c+=5)<60)return;if(w===TH.l)return;TH.l=w;TH.c=0;adFl();if(SET.adapt)adSet(AD.r,AD.k);if(w)HUD.note('Telefon qızıb: qrafika yüngülləşdirildi')}
// ---------- ilk açılış testi: eyni küçə səhnəsi real keyfiyyətlə çəkilir, vaxtı ölçülür və rejim ona görə seçilir ----------
const BMK='3|'+GPU/* ilk rəqəm çəkiliş ciddi dəyişəndə artırılır: telefon yenidən ölçülür */,bmGet=()=>LS.get('sm-bm');
async function firstBench(bar){const b=bmGet();if(!TOUCH||SET.q!=='auto'||b&&b.k===BMK&&!window.__bench)return;const g=renderer.getContext(),px=new Uint8Array(4),pp=cam.position.clone(),pr=cam.rotation.clone(),R=[];
  const run=async()=>{cam.position.set(0,1.62,-25);cam.rotation.set(0,.6,0);cullChunks();const T=[];let s=0;for(let i=0;i<16&&(s<900||T.length<2);i++){const t=performance.now();G.frame++;draw(.016);renderer.setRenderTarget(null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const d=performance.now()-t;if(i>2||d>250&&i){T.push(d);s+=d}if(i%4===3)await new Promise(r=>setTimeout(r,0))}return T.sort((a,b)=>a-b)[T.length>>1]};
  await bar(.985,'Telefonun gücü ölçülür');LSN('sm-aq',0);LSN('sm-ar',0);LSN('sm-ax',0);applyQ();let q=curQ(),ms=0;const t0=performance.now();for(let n=1;;n++){await bar(.985,'Telefonun gücü ölçülür ('+n+')');ms=await run();R.push([q,+ms.toFixed(1)]);if(q==='low'||ms<=(q==='high'?GRK===3?42:21:36))break;LSN('sm-aq',LSN('sm-aq')+1);q=curQ();applyQ()}
  // Aşağı rejim də ağırdırsa, başlanğıc görüntü miqyası ona uyğun götürülür
  // (iki ölçüdə çəkib sabit xərc piksel xərcindən ayrılır)
  let r0=0;if(q==='low'&&ms>34&&performance.now()-t0<25e3){adSet(2,0);const m2=await run(),k=RSC[2]**2,b_=Math.max(0,(ms-m2)/(1-k)),a_=ms-b_;R.push(['low400',+m2.toFixed(1)]);if(m2>36)LSN('sm-ax',m2>48?2:1);while(r0<2&&a_+b_*RSC[r0]**2>34)r0++}LSN('sm-ar',q==='low'?r0:0);LS.set('sm-bm',{k:BMK,q,ms:+ms.toFixed(1),all:R,wk:WEAK});cam.position.copy(pp);cam.rotation.copy(pr);
  if(q==='low'&&ms>34&&!WEAK&&!LSN('sm-wf')){LSN('sm-wf',1);if(!window.__test){await bar(1,'Yüngül rejim seçildi, oyun yenidən açılır');location.reload();/* yenidən açılma alınmasa, oyun bu açılışda davam edir */await new Promise(r=>setTimeout(r,5000));$('ldt').textContent='Hazırlanır'}}applyQ()}
