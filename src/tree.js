// ============================================================
//  YENİ İL YOLKASI: yalnız atış meydanı demosunda, zombilərin arxasında (model assets/private/tree.json)
// ============================================================
const TRE={g:null,m:[],l:[],s:2.05,D:10.6};
{const p=prebuild;prebuild=()=>{p();const J=JS('tree');if(J)treeBuild(J)}}
function treeBuild(J){const g=TRE.g=new THREE.Group(),bin=(s,T)=>new T(b64buf(s)),K={
    lambert2:{alphaTest:.38,side:2,roughness:.95,color:0x6f8f72},lambert3:{alphaTest:.38,side:2,roughness:.95,color:0x6f8f72},lambert5:{roughness:.95},lambert9:{side:2,roughness:.42,color:0xd8605a,emissive:0x1c0202},
    lambert1:{roughness:.16,metalness:.25,emissive:0xffffff,emissiveIntensity:.3},lambert6:{side:2,roughness:.35,metalness:.4,color:0xffc21a,emissive:0xffa21a,emissiveIntensity:2.6},stnder:{roughness:.6,color:0x0b4a26}};
  for(const k in J){const j=J[k];if(k==='plane')continue;const G=new THREE.BufferGeometry(),P_=bin(j.p,Float32Array),N=bin(j.n,Int8Array);
    // iynə yarpaqlar: normal gövdədən kənara baxır ki, müstəvilər ayrı-ayrılıqda parıldamasın
    if(k==='lambert2'||k==='lambert3')for(let i=0;i<j.nv;i++){const v=V3(P_[i*3],.45,P_[i*3+2]).normalize();N[i*3]=v.x*127;N[i*3+1]=v.y*127;N[i*3+2]=v.z*127}
    G.setAttribute('position',new THREE.BufferAttribute(P_,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3,true));G.setAttribute('uv',new THREE.BufferAttribute(bin(j.u,Float32Array),2));G.setIndex(new THREE.BufferAttribute(bin(j.i,Uint16Array),1));
    let m;if(k==='lichter'){m=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,fog:false});m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <map_fragment>','#include <map_fragment>\n{vec2 c=floor(vMapUv*7.);float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5);diffuseColor.rgb*=7.*(.35+.65*smoothstep(-.35,.5,sin(uT*(1.6+h*2.2)+h*40.)));}')}}
    else m=new THREE.MeshStandardMaterial(K[k]);
    if(j.t)loadTex(j.t,true).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;m.map=t;if(k==='lambert1')m.emissiveMap=t;m.needsUpdate=true});
    const o=new THREE.Mesh(G,m);o.castShadow=k!=='lichter';o.receiveShadow=k!=='lichter';if(k==='lichter')o.renderOrder=3;g.add(o)}
  // sayrışan rəngli fənərlər: budaqların ucu boyunca spiral
  {const n=170,p=[],c=[],C=[[1,.05,.02],[1,.45,.03],[.03,.8,.08],[.05,.2,1],[1,.6,.25]];for(let i=0;i<n;i++){const h=.22+2.3*(1-Math.sqrt(1-i/n*.97)),a=i*.61,r=(1.02*(1-h/2.85)+.03)*rnd(.86,1.02),q=C[i%5];p.push(Math.cos(a)*r,h+rnd(-.05,.05),Math.sin(a)*r);c.push(...q,rnd())}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('aC',new THREE.Float32BufferAttribute(c,4));
    const o=new THREE.Points(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uH:FX.uH,uT:U.time},vertexShader:'attribute vec4 aC;uniform float uH,uT;varying vec3 vC;void main(){float s=.25+.75*smoothstep(-.5,.4,sin(uT*(1.3+aC.w*2.4)+aC.w*50.));vC=aC.rgb*s;vec4 m=modelViewMatrix*vec4(position,1.);m.xyz*=1.-.12/max(length(m.xyz),.5);gl_Position=projectionMatrix*m;gl_PointSize=max(3.,uH*.36/-m.z);}',fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float g=max(0.,1.-d);float k=smoothstep(.26,.14,d);gl_FragColor=vec4(vC*(g*g*.8+k*1.9),k*.7);}'}));o.renderOrder=4;g.add(o)}
  // altında qar topası
  {const G=new THREE.SphereGeometry(1.25,36,8,0,6.2832,0,1.5708),p=G.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+.09*Math.sin(a*3+1)+.06*Math.sin(a*7);p.setXYZ(i,x*k,p.getY(i)*.11-.03,z*k)}G.computeVertexNormals();const o=new THREE.Mesh(G,new THREE.MeshStandardMaterial({color:0xb9c4d0,roughness:.9}));o.receiveShadow=true;g.add(o)}
  g.scale.setScalar(TRE.s);g.visible=false;scene.add(g)}
// oyunçunun baxdığı istiqamətdə, zombi sırasının arxasında
function treePut(){const g=TRE.g;if(!g)return;const x=RG.o.x-Math.sin(RG.yaw)*TRE.D,z=RG.o.z-Math.cos(RG.yaw)*TRE.D,y=groundY(x,z);g.position.set(x,y,z);g.rotation.y=RG.yaw-Math.PI/2;g.visible=true;
  if(!TRE.c){TRE.c=collide(x,z,1.5,1.5,y,y+4);TRE.l=[light(x-1.6,y+1.5,z+2.6,0xffb45e,5,8),light(x+1.4,y+3.2,z+2.2,0xffa060,3,7)];buildNav();FLOW.compute(P.p.x,P.p.z,75,P.p.y)}}
