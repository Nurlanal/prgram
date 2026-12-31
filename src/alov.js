// =====================================================================
//  ALOV QÜLLƏLƏRİ — xəritənin kənarından, uzaq fonda görünür (öz modelimiz, foto konturuna görə ölçülüb)
//  Qüllələr dünyada sabit nöqtədədir; kameranın görmə həddinə sığsın deyə eyni bucaq altında yaxına kiçildilib çəkilir.
// =====================================================================
const ALV={g:null,x:120,z:-1090,y:62,D:190,k:.335,u:{uT:U.time,uD:{value:0},uF:{value:0},uH:{value:new THREE.Color()}}};
// kontur: [hündürlük, sol kənar, sağ kənar] (hündürlük = 1)
const ALP=[[0,.030,.440],[.08,.008,.418],[.16,.001,.386],[.24,0,.352],[.34,.002,.325],[.46,.008,.303],[.58,.018,.292],[.68,.031,.284],[.76,.043,.273],[.83,.053,.252],[.89,.061,.218],[.94,.067,.170],[.975,.072,.118],[1,.076,.082]];
function alvGeo(mir){const P=[],N=[],T=[],I=[],R=52,W=30,at=h=>{let i=0;while(i<ALP.length-2&&ALP[i+1][0]<h)i++;const a=ALP[i],b=ALP[i+1],t=(h-a[0])/(b[0]-a[0]);return[lerp(a[1],b[1],t),lerp(a[2],b[2],t)]};
  for(let r=0;r<=R;r++){const h=r/R,[l,q]=at(h),w=q-l,B=[];for(let k=0;k<=W;k++){const s=k/W;let x,z;
      // ön üz (LED), tilə qədər → dar yan üz → arxa
      if(s<=.5){const t=s*2;x=l+w*.80*t;z=w*(.44*Math.sin(t*1.5708)+.05*Math.sin(t*3.1416))}else if(s<=.68){const t=(s-.5)/.18;x=l+w*(.80+.20*t);z=w*lerp(.44,-.10,t)}else{const t=(s-.68)/.32;x=l+w*(1-t);z=-w*(.10*(1-t)+.34*Math.sin(t*3.1416))}
      B.push([x,z])}
    for(let k=0;k<=W;k++){const a=B[Math.max(0,k-1)],b=B[Math.min(W,k+1)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=mir?-1:1;P.push((B[k][0]-.2)*s,h,B[k][1]);N.push((a[1]-b[1])/n*s,.12,(b[0]-a[0])/n);T.push(k/W,h)}}
  for(let r=0;r<R;r++)for(let k=0;k<W;k++){const a=r*(W+1)+k,b=a+1,c=a+W+1,d=c+1;mir?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g}
// yamac və qüllələrin ətəyindəki işıqlı binalar
function alvHill(){return canvasTex(1024,192,(g,w,h)=>{let sd=77;const R=(a=0,b=1)=>a+(b-a)*((sd=(sd*16807)%2147483647)/2147483647);g.clearRect(0,0,w,h);const top=x=>h*(.60-.24*Math.sin(clamp(x/w)*3.1416)+.03*Math.sin(x*.021));g.fillStyle='#070b11';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,top(x));g.lineTo(w,h);g.fill();
  for(let i=0;i<64;i++){const x=R(20,w-60),bw=R(18,46),y=top(x+bw/2)-R(2,26),gold=i%4===0,bh=h-y;g.fillStyle=gold?'#4a3212':i%3?'#0a0f17':'#0d131c';g.fillRect(x,y,bw,bh);if(gold){const q=g.createLinearGradient(0,y,0,y+46);q.addColorStop(0,'#ffcf6a');q.addColorStop(.12,'#d99a3a');q.addColorStop(1,'rgba(90,55,15,.1)');g.fillStyle=q;g.fillRect(x,y,bw,46);g.fillStyle='#2a1a08';for(let a=3;a<bw-3;a+=5)for(let b=6;b<44;b+=7)g.fillRect(x+a,y+b,2.4,4)}else{for(let a=3;a<bw-3;a+=5)for(let b=5;b<50;b+=6)if(R()<.2){g.fillStyle=R()<.7?'#e0a852':'#b9c6d8';g.fillRect(x+a,y+b,2,2.6)}}}
  for(let i=0;i<90;i++){const x=R(0,w),y=top(x)+R(10,60);g.fillStyle='rgba(255,170,60,.9)';g.fillRect(x,y,2,2);g.fillStyle='rgba(255,150,40,.16)';g.beginPath();g.arc(x+1,y+1,6,0,7);g.fill()}
  g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.12,'#000');q.addColorStop(.88,'#000');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)})}
function alvInit(){const u=ALV.u,G_=ALV.g=new THREE.Group(),mat=k=>new THREE.ShaderMaterial({transparent:true,blending:THREE.NoBlending,fog:false,uniforms:{...u,uK:{value:k}},vertexShader:'varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform float uT,uD,uF,uK;uniform vec3 uH;varying vec2 vU;varying vec3 vN,vP;
float h1(float n){return fract(sin(n*91.345)*47453.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.x+i.y*57.;return mix(mix(h1(a),h1(a+1.),f.x),mix(h1(a+57.),h1(a+58.),f.x),f.y);}
void main(){vec3 n=normalize(vN),v=normalize(vP);float h=vU.y,fr=pow(1.-abs(dot(n,v)),3.);
  // şüşə: gecə tünd göy, kənarda səma parıltısı; gündüz açıq
  vec3 c=mix(vec3(.010,.015,.026),vec3(.030,.040,.058),uD)*(.7+.6*max(0.,n.x*.6+n.y+.3))+fr*mix(vec3(.030,.044,.075),vec3(.12,.15,.19),uD);
  // LED zolaqları; uzaqda sayrışmasın deyə piksel eninə görə yumşalır
  float N=40.,y=h*N,w=fwidth(y),s=smoothstep(.5+w,.0,abs(fract(y)-.5)/.44);s=mix(s,.34,smoothstep(.45,1.1,w));float fl=floor(y),x=vU.x*2.;
  float cy=mod(uT+uK*.0,42.),fire=smoothstep(0.,1.5,cy)*(1.-smoothstep(20.,21.5,cy)),flag=smoothstep(20.,21.5,cy)*(1.-smoothstep(34.,35.5,cy)),red=1.-min(1.,fire+flag);
  float a=n2(vec2(x*5.+uK*9.,h*7.-uT*1.5))*.6+n2(vec2(x*11.-uK*5.,h*15.-uT*2.7))*.4,f=smoothstep(0.,.42,a+.62-h*1.02);vec3 C=mix(vec3(1.,.05,.01),mix(vec3(1.,.42,.03),vec3(1.,.74,.20),smoothstep(.8,1.25,f*(1.3-h))),smoothstep(.25,.75,f))*f*1.25*fire;
  float wv=.018*sin(x*7.+uT*2.2+uK);C+=(h+wv>.665?vec3(.02,.34,1.):h+wv>.335?vec3(1.,.03,.05):vec3(.02,.72,.16))*flag;
  C+=vec3(1.,.04,.06)*(.45+.55*smoothstep(.75,.0,abs(fract(h*1.2-uT*.16)-.5)*2.))*red;
  float face=mix(1.,.45,smoothstep(.49,.52,vU.x)),tip=1.-smoothstep(.955,.985,h),led=s*face*tip*(1.+uD*1.6)*(.86+.14*h1(fl+floor(x*26.)*7.));
  c+=C*C*led*.42;c=mix(c,uH,mix(.04,.16,uD)+.35*smoothstep(.16,.0,h));c+=vec3(.4,.5,.75)*uF*.25;
  gl_FragColor=vec4(c,clamp(led*.3,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  // [x, z, hündürlük, güzgü]
  [[-112,0,205,0],[34,-26,146,1],[104,8,192,1]].forEach(([x,z,H,m],i)=>{const o=new THREE.Mesh(alvGeo(m),mat(i*1.7));o.position.set(x,i===1?10:0,z);o.scale.setScalar(H);o.renderOrder=-8.5;o.frustumCulled=false;G_.add(o)});
  const hm=new THREE.MeshBasicMaterial({map:alvHill(),transparent:true,depthWrite:false,fog:false});ALV.hm=hm;const hl=new THREE.Mesh(new THREE.PlaneGeometry(620,116),hm);hl.position.set(0,-28,46);hl.renderOrder=-8.4;hl.frustumCulled=false;G_.add(hl);ALV.hl=hl;scene.add(G_)}
{const f=zoneFx;zoneFx=function(dt){f(dt);if(!sky)return;if(!ALV.g)alvInit();const c=cam.position,g=ALV.g,x=ALV.x-c.x,z=ALV.z-c.z,q=ALV.D/Math.hypot(x,z),k=Math.max(q,ALV.k+.12*sstep(-225,-125,c.z));/* uzaqda da böyük qalır: şəhərdə binaların üstündən görünsün */g.visible=sky.ring.visible;if(!g.visible)return;g.position.set(c.x+x*q,c.y+(ALV.y-c.y)*k-(CT.on?78*k:0),c.z+z*q);g.scale.setScalar(k);g.rotation.y=Math.atan2(-x,-z)*.6;ALV.u.uH.value.copy(scene.fog.color);ALV.u.uD.value=SH.day*(1-(IC.dk||0));ALV.u.uF.value=sky.mat.uniforms.uF.value;ALV.hm.color.setScalar(1-.35*ALV.u.uD.value)}}
