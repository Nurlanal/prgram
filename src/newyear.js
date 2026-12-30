// ============================================================
//  YENİ İL: zombilərin şaxta baba geyimi (palto, xəz, kəmər, çəkmə, papaq, saqqal)
//  geyim ayrıca model deyil, zombinin öz səthini şişirdib boyayır, ona görə yaralar geyimi də deşir
// ============================================================
const NYW=new Set(['z7','z9']);// iri gövdələr: ayrıca ətək əyiləndə qalxır, kənar xəz bədənin üstündə çəkilir
const NY={K:new Map(),fly:[]};
const nyS=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// hər təpə üçün: aNy — geyimin qalınlığı (vektor), aNz — (geyim payı, xəz oxu: qol boyu, ayaq payı, gövdə payı)
function nyGeo(K){if(NY.K.has(K))return;const g=K.lods[0].attributes,N=g.position.count,D=new Float32Array(N*3),C=new Float32Array(N*4),J=K.J,v=V3(),a=V3(),d=V3(),s=V3(),V=i=>V3(...J[i]),hip=J[0][1],nk=J[3][1],kn=(J[15][1]+J[19][1])/2,k_=(nk-hip)/.6;
  const ax=(p,A,B,o)=>{const u=B.clone().sub(A),L=u.lengthSq(),t=p.clone().sub(A).dot(u)/L;o.copy(p).sub(A).addScaledVector(u,-t);return t};
  for(let i=0;i<N;i++){v.fromBufferAttribute(g.position,i);const W=new Float32Array(26);for(let j=0;j<4;j++)W[g.skinIndex.getComponent(i,j)]+=g.skinWeight.getComponent(i,j);
    const hd=W[4]+W[5]+W[3]*nyS(nk-.01,nk+.05,v.y),T=W[0]+W[1]+W[2]+W[3]*(1-nyS(nk-.01,nk+.05,v.y))+W[6]+W[10],R=v.x<0;let arm=W[7]+W[8]+W[9]+W[11]+W[12]+W[13],leg=0;for(let j=14;j<22;j++)leg+=W[j];
    d.set(0,0,0);let u=-1,cl=clamp(1-hd*1.6);
    // gövdə: bel oxundan kənara; qarın bir az dolğun
    {const y=v.y,t=clamp((y-hip)/(nk-hip)),z=t<.5?lerp(J[0][2],J[1][2],t*2):lerp(J[1][2],J[3][2],t*2-1);a.set(v.x,0,v.z-z);const l=a.length()||1;a.multiplyScalar(1/l);const b=Math.exp(-(((y-hip-.1*k_)/(.15*k_))**2))*Math.max(0,a.z);d.addScaledVector(a,T*(.024+b*.045+.02*nyS(hip+.05,hip-.08,y)))}
    if(arm>0){const e=R?11:7,t2=ax(v,V(e+1),V(e+2),a);if(t2<0)ax(v,V(e),V(e+1),a);else u=t2;const l=a.length()||1;a.multiplyScalar(1/l);const cu=nyS(.68,.74,u)*(1-nyS(.93,.97,u));d.addScaledVector(a,arm*(u>.97?0:.017+cu*.016));u=arm>.4?u:-1;if(arm>.5&&u>.955)cl=0}
    if(leg>0){const e=R?18:14,t2=ax(v,V(e+1),V(e+2),a);if(t2<0)ax(v,V(e),V(e+1),a);a.y=0;const l=a.length()||1;a.multiplyScalar(1/l);const hm=nyS(hip-.27*k_,hip-.17*k_,v.y),bt=Math.exp(-(((v.y-kn*.82)/.035)**2));d.addScaledVector(a,leg*(v.y<J[16][1]?.006:.012+hm*.024+bt*.018))}
    d.multiplyScalar(cl);D.set([d.x,d.y,d.z],i*3);C.set([cl,u,leg,T],i*4)}
  const A=new THREE.BufferAttribute(D,3),B=new THREE.BufferAttribute(C,4);for(const l of K.lods){l.setAttribute('aNy',A);l.setAttribute('aNz',B)}
  NY.K.set(K,{hip,nk,kn,k:k_,z:J[1][2],...nyHead(K)})}
function nyMat(m,K){const o=m.onBeforeCompile,ck=m.customProgramCacheKey,I=NY.K.get(K);const u={uNa:{value:new THREE.Vector4(I.hip,I.nk,I.kn,I.k)},uNb:{value:I.z},uNh:{value:NYW.has(K.name)?1:0}};
  m.onBeforeCompile=function(s,r){o.call(this,s,r);Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aNy;attribute vec4 aNz;varying vec4 vNz;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float l=length(aNy);if(l>.004)objectNormal=normalize(mix(objectNormal,aNy/l,.45*aNz.x));}').replace('#include <begin_vertex>','#include <begin_vertex>\nvNz=aNz;transformed+=aNy;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vNz;uniform vec4 uNa;uniform float uNb,uNh;float nC=0.,nF=0.,nM=0.,nL=0.;').replace('#include <map_fragment>',`#include <map_fragment>
nC=smoothstep(.45,.55,vNz.x);if(nC>0.){vec3 p=vWP;float H=uNa.x,k=uNa.w,n1=texture2D(uHN,p.xy*3.+p.z*2.).g,n2=texture2D(uHN,p.xy*21.+p.zz*17.).g,n3=texture2D(uHN,p.zy*46.+p.x*31.).g,j=(n2-.5)*.016;
float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),bd=step(vNz.y,-.5),y=p.y+j;
float hem=H-.17*k;nF=max(nF,uNh*bd*smoothstep(hem-.055*k,hem-.05*k,y)*(1.-smoothstep(hem+.005,hem+.01,y)));
nF=max(nF,bd*step(H,y)*step(uNb,p.z)*(1.-smoothstep(.034,.038,abs(p.x)+j)));
nF=max(nF,step(.5,vNz.w)*smoothstep(uNa.y-.05*k,uNa.y-.045*k,y-abs(p.x)*.35));
nF=max(nF,smoothstep(.70,.72,vNz.y+j*3.));
float by=uNa.z*.82,leg=step(.5,vNz.z);nF=max(nF,leg*(1.-smoothstep(.026,.03,abs(y-by))));
nL=max(nL,leg*step(y,by-.026));
float be=H+.055*k;float blt=bd*step(.4,vNz.w)*(1.-smoothstep(.026,.028,abs(p.y-be)));nL=max(nL,blt);
vec2 q=abs(vec2(p.x,p.y-be));float bk=max(q.x-.048,q.y-.036);nM=bd*step(uNb,p.z)*step(bk,0.)*step(-.012,bk);
vec3 red=vec3(.26,.007,.009)*(.72+.45*n1)*(.82+.3*n3)*(.75+.5*smoothstep(.0,.35,lum));
vec3 c=mix(red,vec3(.40,.38,.345)*(.55+.65*n2)*(.8+.4*n3),nF);c=mix(c,vec3(.018,.015,.014)*(.7+.8*n1),nL*(1.-nF*(1.-blt)));c=mix(c,vec3(.75,.48,.12),nM);
// il boyu gəzib: kir və qurumuş qan
c*=mix(1.,.42,smoothstep(.52,.75,n1)*.8);c=mix(c,vec3(.07,.006,.005),smoothstep(.60,.72,texture2D(uHN,p.yx*2.3+p.z).g)*.75*(1.-nM));
diffuseColor.rgb=mix(diffuseColor.rgb,c,nC);diffuseColor.a=max(diffuseColor.a,nC);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(mix(.88,.42,nL),.3,nM),nC);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,nM*.8,nC);').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(nC>0.){vec3 a=vec3(texture2D(uHN,vWP.xy*24.+vWP.z*19.).g,texture2D(uHN,vWP.zy*27.).g,texture2D(uHN,vWP.yx*25.).g)-.5;normal=normalize(mix(normal,normalize(mix(normal,nonPerturbedNormal,.75)+a*mix(.12,.9,nF)),nC));}`)};
  m.customProgramCacheKey=function(){return ck.call(this)+'ny'};m.needsUpdate=true}
// papaq və saqqal: baş ölçüsünə görə qurulur, baş sümüyünə bağlanır
const nyM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide});
// parça və xəz dənəvərliyi paltodakı ilə eyni toxumadan gəlir
nyM.onBeforeCompile=s=>{s.uniforms.uHN=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNp=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNp;uniform sampler2D uHN;').replace('#include <color_fragment>','#include <color_fragment>\n{float a=texture2D(uHN,vNp.xy*3.+vNp.z*2.).g,b=texture2D(uHN,vNp.xy*21.+vNp.zz*17.).g,c=texture2D(uHN,vNp.zy*46.+vNp.x*31.).g;diffuseColor.rgb*=(.55+.35*a+.3*b)*(.8+.4*c)*mix(1.,.45,smoothstep(.52,.75,a)*.8);}').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(texture2D(uHN,vNp.xy*24.+vNp.z*19.).g,texture2D(uHN,vNp.zy*27.).g,texture2D(uHN,vNp.yx*25.).g)-.5)*.4);')};nyM.customProgramCacheKey=()=>'nyM';
function nyB(){return{p:[],c:[],i:[]}}
function nyGrid(b,nu,nv,f,col,wrap){const o=b.p.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v=f(wrap&&i===nu?0:i/nu,j/nv);b.p.push(v.x,v.y,v.z);const k=col(i/nu,j/nv);b.c.push(...k)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i;b.i.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}}
function nyEnd(b){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeVertexNormals();return g}
const nyR=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5;return x-Math.floor(x)};
function nyHead(K){const D=headDim(K),J=K.J[4],g=K.lods[0].attributes,c=D.c.clone().sub(V3(...J)),h=D.h.clone(),Y=[];for(let i=0;i<g.position.count;i++){let w=0;for(let j=0;j<4;j++){const b=g.skinIndex.getComponent(i,j);if(b===4||b===5)w+=g.skinWeight.getComponent(i,j)}if(w>.6&&g.position.getZ(i)>D.c.z+h.z*.45&&Math.abs(g.position.getX(i)-D.c.x)<h.x*.5)Y.push(g.position.getY(i))}
  // çənənin altı və təpə: ağız və papaq hündürlüyü buradan çıxır
  Y.sort((a,b)=>a-b);const tp=D.c.y+h.y,cn=clamp(Y[Y.length*.02|0]??D.c.y-h.y,tp-h.x*3.6,tp-h.x*2.3),my=cn+(tp-cn)*.25;h.y=(tp-cn)/2;c.y=(tp+cn)/2-J[1];let fz=-9,mz=-9;for(let i=0;i<g.position.count;i++){const y=g.position.getY(i),z=g.position.getZ(i),x=Math.abs(g.position.getX(i)-D.c.x);if(x<.025&&Math.abs(y-my)<.02)fz=Math.max(fz,z);if(x<.03&&Math.abs(y-(D.c.y+h.y*.45))<.02)mz=Math.max(mz,z)}if(fz<-8)fz=D.c.z+h.z;fz=clamp(fz-J[2],c.z+h.z*.55,c.z+h.z*1.05);
  const fur=(a,b)=>{const k=.26+.24*nyR(a*97,b*53);return[k,k*.96,k*.88]},red=(a,b)=>{const k=.7+.5*nyR(Math.round(a*9),Math.round(b*7));return[.24*k,.007,.009]};
  const H=nyB(),rx=h.x*1.13+.006,rz=h.z*1.10+.006,y0=c.y+h.y*.50,tl=(z)=>(z-c.z)*.30,L=h.y*2.3;
  // konus yuxarı qalxıb yana əyilir
  const cv=t=>V3(c.x+L*.62*t*t*t,y0+L*(.80*t-.62*t*t*t),c.z-L*.30*t*t);nyGrid(H,20,12,(u,t)=>{const a=u*6.2832,r=t<.3?1-.14*t/.3:.86*Math.max(0,1-(t-.3)/.7)**.8+.12,w=1+.05*Math.sin(a*3+t*9)*t;const p=cv(t);p.x+=Math.cos(a)*rx*r*w;p.z+=Math.sin(a)*rz*r*w;p.y+=tl(c.z+Math.sin(a)*rz)*(1-t);return p},red,true);
  nyGrid(H,40,9,(u,v)=>{const a=u*6.2832,b=v*6.2832,n=.8+.45*nyR(Math.round(u*40)%40,Math.round(v*9)%9),r=.021*n;return V3(c.x+Math.cos(a)*(rx+Math.cos(b)*r+.004),y0+Math.sin(b)*r*1.35+tl(c.z+Math.sin(a)*rz),c.z+Math.sin(a)*(rz+Math.cos(b)*r+.004))},fur,true);
  {const e=cv(1);nyGrid(H,14,10,(u,v)=>{const a=u*6.2832,b=v*3.1416,r=.036*(.84+.36*nyR(Math.round(u*14)%14,Math.round(v*10)));return V3(e.x+Math.sin(b)*Math.cos(a)*r,e.y+Math.cos(b)*r,e.z+Math.sin(b)*Math.sin(a)*r)},fur,true)}
  // saqqal: yanaqdan yanağa, aşağı daralan, tel-tel uclu
  const S=nyB(),ym=my-J[1]+.004,wd=c.x+0,dz=fz-c.z;const fb=(a,b)=>{const k=(.24+.24*nyR(a*131,3))*(1-.25*b),d=nyR(a*17,b*11)>.86?.45:1;return[k*d,k*.95*d*d,k*.86*d*d]};
  nyGrid(S,30,12,(u,v)=>{const a=(u-.5)*3.0,ca=Math.cos(a),sa=Math.sin(a),st=nyR(Math.round(u*30),1),len=h.y*(.55+1.15*Math.max(0,ca)**.8)*(.88+.24*st),w=1-.62*v*v,top=ym+h.y*.42*Math.abs(sa)**1.5,b=.014+.030*Math.sin(Math.min(1,v*1.4)*3.14)+.006*(nyR(Math.round(u*30),Math.round(v*12))-.5)+.007*Math.sin(u*94);return V3(wd+sa*(h.x*.98+b)*w,top-v*len,c.z+ca*(dz+b)*(1-.12*v)+.012*v)},fb);
  for(const s of[-1,1])nyGrid(S,10,10,(u,v)=>{const b=v*3.1416,a=u*6.2832,r=.013*Math.max(0,Math.sin(b))**.7*(.85+.3*nyR(Math.round(u*10)%10,Math.round(v*10)));return V3(c.x+s*(.004+v*h.x*.72),ym+.012-.030*v*v+Math.sin(a)*r,c.z+Math.sqrt(Math.max(.05,1-(v*.62)**2))*dz+.012+Math.cos(a)*r)},fb,true);
  return{H:nyEnd(H),S:nyEnd(S),E:nySkirt(K,fur)}}
// paltonun ətəyi: çanaq sümüyünə bağlı qısa, aşağı açılan halqa, altı xəzli
function nySkirt(K,fur){const g=K.lods[0].attributes,J=K.J[0],k=(K.J[3][1]-J[1])/.6,n=28,ex=(y,w)=>{const E=new Float32Array(n).fill(.05);for(let i=0;i<g.position.count;i++){if(Math.abs(g.position.getY(i)-y)>w)continue;let s=0;for(let j=0;j<4;j++){const b=g.skinIndex.getComponent(i,j);if(b<3||b>13)s+=g.skinWeight.getComponent(i,j)}if(s<.6)continue;const x=g.position.getX(i)-J[0],z=g.position.getZ(i)-J[2],a=((Math.atan2(z,x)/6.28318)%1+1)%1,q=Math.round(a*n)%n;E[q]=Math.max(E[q],Math.hypot(x,z))}
    let o=E;for(let p=0;p<4;p++)o=o.map((v,i)=>Math.max(v*.96,(o[(i+n-1)%n]+v*2+o[(i+1)%n])/4));return o};
  const A=ex(J[1]-.01,.05),B_=ex(J[1]-.17*k,.05),b=nyB(),at=(e,u)=>{const q=u*n,i=Math.floor(q)%n;return lerp(e[i],e[(i+1)%n],q-Math.floor(q))};
  const P_=(u,v,d)=>{const a=u*6.28318,r=lerp(at(A,u)+.026,Math.max(at(B_,u),at(A,u)*.95)+.058,v)+d+.010*v*Math.sin(a*9);return V3(Math.cos(a)*r,-.0+.012-v*.235*k,Math.sin(a)*r)};
  nyGrid(b,56,6,(u,v)=>P_(u,v,0),(u,v)=>{if(Math.abs(u-.25)<.045)return fur(u,v);const q=(.75+.4*nyR(Math.round(u*56),Math.round(v*6)))*(1-.15*v);return[.24*q,.007,.009]},true);
  nyGrid(b,56,7,(u,v)=>{const a=v*6.2832,r=.024*(.8+.45*nyR(Math.round(u*56)%56,Math.round(v*7)%7)),p=P_(u,1,Math.cos(a)*r);p.y+=Math.sin(a)*r*1.25;return p},fur,true);
  // ətək ayaqlarla birlikdə əyilir: yuxarısı çanağa, aşağısı budlara bağlıdır
  const G_=nyEnd(b),N=b.p.length/3,I=new Uint8Array(N*4),W=new Float32Array(N*4),h=.223*k;for(let i=0;i<N;i++){const x=b.p[i*3],v=clamp((.012-b.p[i*3+1])/h),l=.95*v**.55,r=nyS(-.10,.10,x);I.set([0,14,18,0],i*4);W.set([1-l,l*r,l*(1-r),0],i*4)}
  G_.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));G_.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));G_.translate(J[0],J[1],J[2]);G_.boundingSphere=new THREE.Sphere(V3(0,.9,0),1.8);return G_}
{const h=headMat;headMat=(m,n)=>{h(m,n);for(const k in KIT){const K=KIT[k];if(K.tints&&K.tints.includes(m)){nyGeo(K);nyMat(m,K);break}}}}
{const p=prebuild;prebuild=()=>{p();for(const t in FREE)for(const r of FREE[t]){nyGeo(r.k);const I=NY.K.get(r.k),H=r.nyH=new THREE.Mesh(I.H,nyM),S=new THREE.Mesh(I.S,nyM);H.castShadow=S.castShadow=H.receiveShadow=S.receiveShadow=true;r.B.head.add(H,S);if(NYW.has(r.k.name))continue;const E=new THREE.SkinnedMesh(I.E,nyM);E.castShadow=E.receiveShadow=true;E.boundingSphere=I.E.boundingSphere;r.mesh.parent.add(E);E.bind(r.mesh.skeleton,r.mesh.bindMatrix)}}}
// başa ilk güllə dəyəndə papaq uçub yerə düşür ki, yara görünsün; zombi təzələnəndə geri qayıdır
{const h=headHit;headHit=(q,dir)=>{const b=q.wn||0;h(q,dir);const r=q.r,H=r.nyH;if(!b&&q.wn&&H&&H.parent===r.B.head){scene.updateMatrixWorld();scene.attach(H);NY.fly.push({H,v:V3(dir.x*2+rnd(-.6,.6),rnd(2.2,3),dir.z*2+rnd(-.6,.6)),w:V3(rnd(-7,7),rnd(-4,4),rnd(-7,7)),b:q.p.y})}}
 const c=headClear;headClear=r=>{c(r);const H=r.nyH;if(H&&H.parent!==r.B.head){NY.fly=NY.fly.filter(f=>f.H!==H);r.B.head.add(H);H.position.set(0,0,0);H.rotation.set(0,0,0);H.scale.setScalar(1)}}
 const u=updGore;updGore=dt=>{u(dt);for(const f of NY.fly){if(f.d)continue;const p=f.H.position;f.v.y-=9.8*dt;p.addScaledVector(f.v,dt);f.H.rotation.x+=f.w.x*dt;f.H.rotation.y+=f.w.y*dt;f.H.rotation.z+=f.w.z*dt;const g=groundY(p.x,p.z,f.b+.5)+.03;if(p.y<g&&f.v.y<0){p.y=g;f.d=1;f.H.rotation.set(rnd(-.3,.3),f.H.rotation.y,1.45)}f.H.updateMatrixWorld()}}}
