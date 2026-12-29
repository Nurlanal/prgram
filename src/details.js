// =====================================================================
//  XIRDA DETALLAR: divar yazıları, otaqlı pəncərələr, zibil, kabel, boru
// =====================================================================
const GRAF=['KÖMƏK EDİN|#c9c2b4','GERİ DÖN!|#a3201a','ONLAR EŞİDİR|#a3201a','XƏSTƏXANA →|#c9c2b4','SU YOXDUR|#2f6f9a','BİZ BURDAYIQ|#c9c2b4','SƏS SALMA|#111315','İÇƏRİ GİRMƏ|#a3201a'];
function grafAtlas(){return canvasTex(1024,1024,g=>{ // 2×8 xana: 0-7 yazı, 8-15 ləkə və işarələr
  let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647;const cell=(i,f)=>{g.save();g.beginPath();g.rect(i%2*512,(i>>1)*128,512,128);g.clip();g.translate(i%2*512,(i>>1)*128);f();g.restore()};
  GRAF.forEach((t,i)=>cell(i,()=>{const[tx,c]=t.split('|');g.fillStyle=g.strokeStyle=c;let z=84;do{g.font=`700 ${z}px SMFont,sans-serif`;z-=2}while(g.measureText(tx).width>440);g.textBaseline='middle';let x=30;g.shadowColor=c;g.shadowBlur=9;for(const ch of tx){const w=g.measureText(ch).width;g.save();g.translate(x+w/2,58+(R()-.5)*9);g.rotate((R()-.5)*.13);g.globalAlpha=.86;g.fillText(ch,-w/2,0);g.restore();if(R()<.4&&ch!==' '){g.globalAlpha=.7;g.shadowBlur=2;g.fillRect(x+w*(.3+R()*.4),78,2.5,14+R()*30);g.shadowBlur=9}x+=w+2}
    g.shadowBlur=0;for(let k=0;k<70;k++){g.globalAlpha=.25*R();g.beginPath();g.arc(R()*512,R()*120,R()*2.2,0,7);g.fill()}
    g.globalCompositeOperation='destination-out';for(let k=0;k<60;k++){g.globalAlpha=.35*R();g.fillRect(R()*512,R()*128,R()*22,1+R()*3)}}));
  // 8: axtarış işarəsi (dairədə X)
  cell(8,()=>{g.strokeStyle='#c8761a';g.lineWidth=9;g.shadowColor='#c8761a';g.shadowBlur=7;g.globalAlpha=.85;g.beginPath();g.moveTo(205,14);g.lineTo(308,114);g.moveTo(308,14);g.lineTo(204,114);g.stroke();g.fillStyle='#c8761a';g.font='700 30px SMFont';g.fillText('0 SAĞ',330,72);g.fillText('4 ÖLÜ',110,72)});
  // 9: qanlı əl izləri
  cell(9,()=>{g.fillStyle='#4a0705';for(const[x,y,a]of[[120,60,-.3],[250,66,.1],[390,52,.4]]){g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=.85;g.beginPath();g.ellipse(0,14,15,17,0,0,7);g.fill();for(let f=0;f<5;f++){g.save();g.rotate((f-2)*.32);g.beginPath();g.ellipse(0,-16-(f==2?5:0),4.4,14,0,0,7);g.fill();g.restore()}g.globalAlpha=.5;g.fillRect(-8,20,5,40+R()*30);g.fillRect(4,22,4,26+R()*30);g.restore()}});
  // 10: gün sayğacı
  cell(10,()=>{g.strokeStyle='#d6d0c2';g.lineWidth=4;g.globalAlpha=.8;for(let k=0;k<4;k++){for(let q=0;q<4;q++){g.beginPath();g.moveTo(60+k*100+q*16,30+R()*6);g.lineTo(58+k*100+q*16+R()*6,96+R()*8);g.stroke()}if(k<3){g.beginPath();g.moveTo(48+k*100,86);g.lineTo(122+k*100,42);g.stroke()}}});
  // 11,12: su və pas axıntısı
  for(const i of[11,12])cell(i,()=>{for(let k=0;k<46;k++){const x=20+R()*470,w=6+R()*26,h=40+R()*88,l=g.createLinearGradient(0,0,0,h),c=i==11?'12,12,10':'74,38,18';l.addColorStop(0,`rgba(${c},${.12+R()*.32})`);l.addColorStop(1,`rgba(${c},0)`);g.fillStyle=l;g.fillRect(x,0,w,h)}});
  // 13: güllə izləri
  cell(13,()=>{for(let k=0;k<16;k++){const x=40+R()*430,y=16+R()*96,r=3+R()*3;g.globalAlpha=.6;g.fillStyle='#b8b0a2';g.beginPath();for(let q=0;q<9;q++){const a=q*.7,d=r*(1.6+R()*1.3);g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}g.fill();g.globalAlpha=1;g.fillStyle='#0c0b0a';g.beginPath();g.arc(x,y,r*.8,0,7);g.fill()}});
  // 14: his
  cell(14,()=>{for(let k=0;k<60;k++){const x=256+(R()-.5)*330,y=128-R()*110,r=20+R()*36,l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'rgba(6,5,5,.24)');l.addColorStop(1,'rgba(6,5,5,0)');g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2)}});
  // 15: xəbərdarlıq lenti
  cell(15,()=>{for(let i=-1;i<17;i++){g.fillStyle=i%2?'#14140f':'#c99a10';g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+32,0);g.lineTo(i*32+80,128);g.lineTo(i*32+48,128);g.fill()}})})}
// arxasında otaq görünən pəncərə: şüa otağın qutusu ilə kəsişdirilir (interior mapping)
function roomMat(){const m=new THREE.MeshStandardMaterial({color:0x05070a,roughness:.08,vertexColors:true,envMapIntensity:1.6});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rW,rN;varying vec2 rU;').replace('#include <project_vertex>','#include <project_vertex>\nrW=(modelMatrix*vec4(transformed,1.)).xyz;rN=objectNormal;rU=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 rW,rN;varying vec2 rU;').replace('#include <color_fragment>','').replace('#include <emissivemap_fragment>',`
    {vec3 N=normalize(rN),T=normalize(cross(vec3(0.,1.,0.),N)),V=normalize(rW-cameraPosition);vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));vec3 id=vColor.rgb;
      vec3 p=vec3((rU.x-.5)*1.5,(rU.y-.5)*1.45,0.),h=vec3(1.55,1.25,3.1);vec3 k=(sign(d)*vec3(h.x,h.y,h.z)-p)/d;float t=min(min(k.x>0.?k.x:9.,k.y>0.?k.y:9.),k.z);vec3 q=p+d*t;
      vec3 wc=mix(vec3(.62,.46,.30),mix(vec3(.36,.48,.42),vec3(.58,.36,.34),step(.66,id.g)),step(.33,id.g));vec3 c=wc;
      if(t==k.y)c=d.y>0.?vec3(.62,.58,.5):vec3(.24,.13,.07)*(.8+.4*step(.5,fract(q.x*3.)));
      else if(t==k.z){float a=q.x*(id.r>.5?1.:-1.);if(abs(a-.75)<.42&&q.y<.78)c=vec3(.20,.11,.06);else if(abs(a+.65)<.62&&q.y<.45)c=mix(vec3(.17,.10,.06),vec3(.5,.2,.1)*(.4+fract(sin(floor(q.x*14.)*37.)*91.)),step(.12,fract(q.y*2.6)));else c*=.9+.1*step(.5,fract(q.x*4.));}
      vec3 L=vec3(0.,h.y-.35,1.5);float r=length(q-L);c*=1.5/(.6+r*r);
      float ls=length(cross(p-L,d));c+=vec3(3.)*smoothstep(.16,.10,ls);
      // siluet: bəzi pəncərələrdə hərəkətsiz fiqur
      if(id.r>.80){vec2 f=(p+d*(1.7/d.z)).xy-vec2((id.g-.5)*1.2,-.12);float b=min(length(f-vec2(0.,.46))-.13,max(abs(f.x)-.24+max(0.,f.y-.1)*.5,abs(f.y+.45)-.78));c*=smoothstep(-.01,.03,b);}
      // pərdə
      float cx=rU.x<.5?rU.x:1.-rU.x,cw=.10+.24*id.g;float fo=.7+.3*sin(rU.x*70.);if(cx<cw)c=vec3(.55,.42,.30)*fo*.35;
      totalEmissiveRadiance+=c*mix(vec3(1.,.66,.34),vec3(.62,.8,1.),step(.86,id.g))*id.b*.85;}`)};
  m.customProgramCacheKey=()=>'room';return m}
const SHUT=[];
function windowRoom(x,y,z,ry,w,h,a,b,k){addGeo('room',ROOMG(),TR(x,y,z,ry,0,0,V3(w,h,1)),_rc.setRGB(a,b,k))}
const _rc=new THREE.Color(),ROOMG=()=>ROOMG.g??=new THREE.PlaneGeometry(1,1);
function detailMats(){
  MAT.graf=new THREE.MeshStandardMaterial({map:grafAtlas(),transparent:true,roughness:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  MAT.room=roomMat();
  MAT.shard=new THREE.MeshStandardMaterial({color:0x8fa6a8,roughness:.06,metalness:.85,envMapIntensity:2.6,side:THREE.DoubleSide});
  MAT.leaf=new THREE.MeshStandardMaterial({roughness:.7,vertexColors:true,side:THREE.DoubleSide});
  MAT.bottle=new THREE.MeshStandardMaterial({roughness:.08,metalness:.1,vertexColors:true,envMapIntensity:2})}
const graf=(i,x,y,z,w,ry,h)=>{const g=new THREE.PlaneGeometry(w,h||w/4),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%2+u.getX(k))/2,1-((i>>1)+1-u.getY(k))/8);addGeo('graf',g,TR(x,y,z,ry))};
function wire(pts,r=.014,mat='black'){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=b.clone().sub(a),l=d.length();if(l<.001)continue;addGeo(mat,cylG(1,1,1,4,true),new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.divideScalar(l)),V3(r,l,r)),0x24262a)}}
const sag=(a,b,s,n=7)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=Math.sin(t*Math.PI)*s;o.push(p)}return o};
const SHG=()=>SHG.g??=[0,1,2,3].map(()=>{const a=srnd()*2,g=new THREE.BufferGeometry();const p=[];for(let k=0;k<3;k++){const q=a+k*2.1+srnd()*.6,r=.4+srnd()*.6;p.push(Math.cos(q)*r,srnd()*.05,Math.sin(q)*r)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));return g});
function shards(x,z,r,n,ex=1){for(let i=0;i<n;i++){const a=srnd()*7,q=Math.sqrt(srnd())*r,X=x+Math.cos(a)*q*ex,Z=z+Math.sin(a)*q;addGeo('shard',SHG()[i%4],TR(X,groundY(X,Z)+.012,Z,srnd()*7,sr(-.12,.12),sr(-.12,.12),sr(.02,.075)))}}
const BTG=()=>BTG.g??=new THREE.LatheGeometry([[0,0],[.036,0],[.038,.01],[.038,.15],[.03,.185],[.014,.215],[.013,.27],[.016,.272],[.016,.28],[0,.28]].map(p=>new THREE.Vector2(...p)),10);
const CLG=()=>CLG.g??=(()=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.24*Math.sin(x*5+z*3)+.16*Math.sin(z*8-x*4);p.setXYZ(i,x*s*.42,Math.max(-.02,y*.09*(1+.8*Math.sin(x*9)*Math.cos(z*7))),z*s*.34)}const h=THREE.mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv'),1e-3);h.computeVertexNormals();return h})();
function debris(x0,x1,z0,z1,n){const C=[0x24491f,0x4a2a10,0x9fb4ac],K=[0xa02018,0x1f4f86,0xb8b8b4,0x2f6a3a],F=[0x3b4658,0x6a3a34,0x5b5a4a,0x2b2c30,0x7d7360];
  for(let i=0;i<n;i++){const x=sr(x0,x1),z=sr(z0,z1),y=groundY(x,z),r=srnd()*7,k=srnd();
    if(k<.30)addGeo('bottle',BTG(),TR(x,y+.038,z,r,Math.PI/2,0,1),C[i%3]);
    else if(k<.55)cyl('metal',x,y+.033,z,.033,.12,{s:10,rz:Math.PI/2,ry:r,col:K[i%4]});
    else if(k<.70)addGeo('plain',CLG(),TR(x,y+.02,z,r),F[i%5]);
    else if(k<.80){for(const s of[0,.16])rbox('plain',x+s,y+.045,z+s*.5,.10,.09,.27,.04,{ry:r+s*4,rz:s?1.3:0,col:0x1c1a1a})}
    else if(k<.92){const s=sr(.24,.44);box('plain',x,y+s*.35,z,s*1.3,s*.7,s,{ry:r,col:0x8a6a44});for(const q of[-1,1]){const d=V3(0,0,q*s*.72).applyAxisAngle(V3(0,1,0),r);box('plain',x+d.x,y+s*.62,z+d.z,s*1.3,.008,s*.45,{ry:r,rx:q*.7,col:0x967650})}}
    else{rbox('plain',x,y+.11,z,.62,.2,.42,.05,{ry:r,col:F[i%5]});rbox('black',x,y+.215,z,.18,.03,.05,.01,{ry:r})}}}
function leaves(x,z,r,n){const c=[0x5a3b16,0x6d4a1c,0x3e3116,0x7a5a20];for(let i=0;i<n;i++){const a=srnd()*7,q=Math.sqrt(srnd())*r,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q*1.5;const s=sr(.04,.085);addGeo('leaf',LFG(),TR(X,groundY(X,Z)+.013+srnd()*.008,Z,srnd()*7,sr(-.2,.2),sr(-.2,.2),s),c[i%4])}}
const LFG=()=>LFG.g??=(()=>{const g=new THREE.CircleGeometry(1,5);g.scale(1,.55,1);g.rotateX(-Math.PI/2);return g})();
function tyre(x,z,y=groundY(x,z),rx=0){addGeo('black',tyreG(),TR(x,y+.1,z,srnd()*7,rx,0,V3(.3,1.05,.3)))}
function trolley(x,z,ry,tip){const y=groundY(x,z),M=TR(x,y+(tip?.3:0),z,ry,0,tip?1.5:0),at=(a,b,c,w,h,d)=>addGeo('chrome',new THREE.BoxGeometry(w,h,d),new THREE.Matrix4().multiplyMatrices(M,TR(a,b,c)),0xffffff);
  for(let i=0;i<=8;i++){at(-.4+i*.1,.68,.26,.008,.4,.008);at(-.4+i*.1,.68,-.26,.008,.4,.008);at(-.4+i*.1,.48,0,.008,.008,.52)}for(let i=0;i<=5;i++){at(-.4,.68,-.26+i*.104,.008,.4,.008);at(.4,.68,-.26+i*.104,.008,.4,.008)}for(const v of[.48,.68,.88])for(const s of[-1,1]){at(0,v,s*.26,.82,.014,.014);at(s*.41,v,0,.014,.014,.52)}for(const a of[-.34,.34])for(const b of[-.2,.2])at(a,.28,b,.022,.4,.022);at(.5,.98,0,.03,.03,.5);
  for(const a of[-.34,.34])for(const b of[-.2,.2])addGeo('black',cylG(.055,.055,.03,10),new THREE.Matrix4().multiplyMatrices(M,TR(a,.055,b,0,Math.PI/2)))}
function manhole(x,z){const y=groundY(x,z);cyl('metal',x,y+.006,z,.36,.016,{s:20,col:0x4a4a4c});for(let i=0;i<5;i++)box('black',x,y+.016,z-.2+i*.1,.42-Math.abs(i-2)*.08,.004,.022);cyl('con',x,y+.003,z,.44,.012,{s:20,col:0x6a665e})}
function pipeRun(x,z0,z1,y,col){const s=x<0?1:-1,X=x+s*.10;cyl('metal',X,y,(z0+z1)/2,.045,Math.abs(z1-z0),{rx:Math.PI/2,s:8,col});for(let z=z0+2;z<z1;z+=6)box('metal',X-s*.05,y,z,.12,.05,.05,{col:0x4a4a48})}
function buildDetails(){detailMats();const HP=Math.PI/2;
  // divar yazıları — dükan jalüzləri üzərində
  const T=[1,0,2,6,7,5,4,3];let t=0;SHUT.forEach((s,i)=>{const n=V3(0,0,.012).applyAxisAngle(V3(0,1,0),s[2]);const X=s[0]+n.x,Z=s[1]+n.z;if(!inBounds(X+n.x*90,Z+n.z*90))return;if(i%3===0)graf(T[t++%8],X,1.75+sr(-.25,.3),Z,2.6,s[2]);else if(i%3===1)graf(12,X,2.35,Z,2.7,s[2],1.1);else if(i%6===2)graf(8,X,1.8,Z,2.4,s[2])});
  // şimal sədd, sığınacaq, market, dayanacaq, vestibül
  graf(3,-7.8,1.9,-91.98,3.6,0);graf(7,7.2,1.8,-91.98,3.6,0);graf(14,-2,1.4,-91.97,4,0,2.6);graf(3,-9.6,1.9,3.79,3.4,Math.PI);
  graf(10,3.98,1.55,6.2,1.5,-HP);graf(5,3.98,2.2,11.2,2,-HP);graf(9,-3.6,1.5,4.17,1.5,0);graf(11,-5.98,2.45,10.6,3,HP,1.1);
  graf(6,30,2.2,-87.93,3.4,0);graf(9,38.4,1.35,-64.12,1.7,Math.PI);graf(11,20,3.6,-87.93,6,0,1.8);graf(11,35,3.6,-58.07,6,Math.PI,1.8);graf(13,41.98,1.7,-72,2.6,-HP);graf(2,41.98,2.3,-79,3,-HP);
  for(const z of[-78,-96,-106])graf(z===-96?12:11,60.21,-1.6,z,5,HP,1.6);graf(0,60.21,-2.2,-73,3,HP);graf(7,99.79,-2.2,-84,3.2,-HP);graf(3,75,-2.1,-111.79,4,0);graf(9,95,-2.5,-111.79,2,0);graf(11,70,-1.6,-66.21,7,Math.PI,1.5);graf(13,90,-2.3,-66.21,3,Math.PI);graf(1,84.01,-1.0,-121,3,HP);
  graf(9,83,1.4,-195.94,2.2,0);graf(5,93,1.9,-195.94,2.6,0);graf(8,80.06,1.8,-191,2.6,HP);graf(2,68,2,-131.29,4.4,Math.PI);graf(3,103,2,-131.29,4.4,Math.PI);graf(14,109,1.6,-131.28,5,Math.PI,2.8);
  // xiyaban divarları
  graf(4,-17,1.9,-32.99,3,Math.PI);graf(0,-21.99,1.8,-34.6,2,HP);graf(8,17.5,1.8,-26-.0+.01,2.8,0);graf(12,14.5,3.4,-20.99-.02,4,Math.PI,1.7);
  // elanlar
  const post=(x,y,z,ry,c)=>{const g=new THREE.PlaneGeometry(.5,.5),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(c%2+u.getX(i))/2,1-((c>>1)+1-u.getY(i))/2);addGeo('paper',g,TR(x,y,z,ry,0,sr(-.1,.1)))};
  for(let i=0;i<7;i++)post(-11.2+i*.62,1.5+sr(-.12,.16),3.785,Math.PI,i%4);for(let i=0;i<6;i++)post(81.5+i*.55,1.6+sr(-.1,.2),-195.93,0,3);for(let i=0;i<4;i++)post(41.97,1.6+sr(-.1,.1),-66-i*.6,-HP,i);
  // sınıq şüşə
  shards(10.7,-73,2.2,130,.5);shards(13.3,-73,2,90,.6);shards(-10.6,-12,1.4,46);shards(10.6,-30,1.6,60);shards(-10.4,-47,1.5,50);shards(1.8,-24,2.6,60);shards(-1.5,-58,2.5,50);shards(4.2,-49,2.6,60);shards(5.2,-64,1.8,36);shards(82.5,-185,1.8,70);shards(93.5,-185,1.8,70);shards(109,-141,2.6,50);shards(88,-83.5,2.4,46);shards(72.2,-100,1.8,30);
  // küçə zibili
  debris(-11.6,-7.6,-90,1,64);debris(7.6,11.6,-90,1,64);debris(-6.6,6.6,-88,-2,34);debris(-21,-13,-37.4,-33.6,12);debris(13,21,-25.4,-21.6,12);debris(14,41,-87,-59,34);debris(62,98,-110,-68,34);debris(62,114,-184,-134,44);debris(82,94,-195,-187,10);debris(-5,3,5,12.4,7);
  for(const[x,z]of[[-10.3,-13],[10.3,-28.6],[-10.2,-44],[-10.3,-61],[10.4,-53],[-10.3,-85],[63.4,-147],[63.2,-174],[113,-172],[113.4,-150]])leaves(x,z,2.6,60);for(const s of[-1,1])for(let z=-88;z<0;z+=8)leaves(s*6.6,z,.7,12);
  for(const[x,z]of[[1.2,-9],[-2.6,-33],[2.2,-53],[-1.8,-75],[84,-139],[96,-176]])manhole(x,z);
  for(const[x,z]of[[-9.6,-3],[-9.5,-3.6],[10.7,-60],[62.5,-90],[98.6,-92.5],[98.4,-93.2],[112,-138],[66,-181]])tyre(x,z);tyre(-9.55,-3.3,.32);
  trolley(14.6,-70,.4);trolley(9.6,-76.5,2.2,1);trolley(31.5,-65.6,1.2,1);trolley(68.6,-79.4,.8);trolley(-8.4,-70.4,1.9,1);
  // fasad boyu qaz borusu, kabellər, elektrik qutuları
  pipeRun(-12,-92,-64.2,3.42,0xa8841c);pipeRun(-12,-63.8,-38.2,3.42,0xa8841c);pipeRun(-12,-32.8,3.6,3.42,0xa8841c);pipeRun(12,-20.8,3.6,3.42,0xa8841c);pipeRun(12,-57.4,-26.2,3.42,0xa8841c);
  for(const s of[-1,1])for(let z=-90;z<2;z+=9){if(s>0&&z<-58)continue;const X=s*11.86;wire(sag(V3(X,6.3,z),V3(X,6.1,z+9),.35));wire(sag(V3(X,6.4,z),V3(X,6.2,z+9),.55));if(((z+90)/9)%2===0){rbox('metal',s*11.8,1.35,z+1.2,.16,.62,.44,.02,{col:0x5d6a66});wire([V3(X,1.6,z+1.2),V3(X,3.3,z+1.2),V3(X,6.2,z+1)],.02)}}
  for(const z of[-20,-46,-70]){wire(sag(V3(-11.8,12,z),V3(11.8,10.6,z+5),1.6,12));wire(sag(V3(-11.8,12.2,z),V3(11.8,10.7,z+5.2),1.9,12))}
  // damlar: antena, su çəni
  for(const[x,z,h]of[[-14,-10,21],[-14,-24,21],[-14,-52,27],[-14,-72,21],[14,-8,21],[14,-40,24]]){cyl('metal',x,h+1.6,z,.03,3.2,{s:5,col:0x3a3c3e});for(let k=0;k<5;k++)box('metal',x,h+2+k*.24,z,.02,.02,1.2-k*.18,{col:0x3a3c3e});cyl('metal',x,h+.9,z+4,.8,1.6,{s:14,col:0x55605c})}
  // skamya, yol nişanı, sərhəd lenti
  const bench=(x,z,ry)=>{const y=groundY(x,z);for(let i=0;i<4;i++){const d=V3(0,0,-.18+i*.12).applyAxisAngle(V3(0,1,0),ry);box('wood',x+d.x,y+.45,z+d.z,1.7,.035,.09,{ry,col:0x7d6040})}for(let i=0;i<3;i++){const d=V3(0,0,-.25).applyAxisAngle(V3(0,1,0),ry);box('wood',x+d.x,y+.62+i*.13,z+d.z,1.7,.09,.03,{ry,col:0x7d6040})}for(const s of[-.65,.65]){const d=V3(s,0,0).applyAxisAngle(V3(0,1,0),ry);box('metal',x+d.x,y+.22,z+d.z,.05,.44,.42,{ry,col:0x2c3032})}collide(x,z,1.7,.5,y,y+.5,ry)};
  bench(-11.3,-29,HP);bench(11.3,-48,-HP);bench(-11.3,-58,HP);bench(61.2,-156,HP);bench(61.2,-161,HP);
  const post2=(x,z)=>{const y=groundY(x,z);cyl('metal',x,y+.5,z,.025,1,{s:6,col:0xb0b0ac});cyl('black',x,y+.02,z,.16,.04,{s:10})},tape=(a,b)=>{const p=V3(a[0],groundY(...a)+.9,a[1]),q=V3(b[0],groundY(...b)+.86,b[1]),L=p.distanceTo(q),n=Math.max(2,L/1.1|0),S=sag(p,q,.16,n);for(let i=1;i<=n;i++){const c=S[i-1].clone().add(S[i]).multiplyScalar(.5),d=S[i].clone().sub(S[i-1]);const g=new THREE.PlaneGeometry(d.length(),.075),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,.5+u.getX(k)*.5,.02+u.getY(k)*.05);for(const f of[0,Math.PI])addGeo('graf',g,TR(c.x,c.y,c.z,Math.atan2(-d.z,d.x)+f,0,(f?-1:1)*Math.asin(d.y/d.length())))}};
  for(const L of[[[-6.4,-16.5],[-3.2,-16.9]],[[7.6,-35.6],[10.8,-35]],[[72.5,-150],[76,-150.4]],[[100.6,-151.6],[103,-153.6]],[[80.6,-184],[83.4,-184]]]){post2(...L[0]);post2(...L[1]);tape(...L)}
  // hərbi/tibbi əşyalar — xəstəxana həyəti
  const bed=(x,z,ry,tip)=>{const y=groundY(x,z),M=TR(x,y+(tip?.36:0),z,ry,tip?1.45:0),at=(m,a,b,c,w,h,d,cl)=>addGeo(m,new THREE.BoxGeometry(w,h,d),new THREE.Matrix4().multiplyMatrices(M,TR(a,b,c)),cl);at('plain',0,.72,0,1.9,.1,.62,0xa9b2ae);at('plain',-.75,.80,0,.36,.09,.5,0xc4c8c2);at('chrome',0,.63,.33,1.95,.03,.03);at('chrome',0,.63,-.33,1.95,.03,.03);for(const s of[-.8,.8])for(const q of[-.28,.28]){at('chrome',s,.34,q,.03,.56,.03);at('black',s,.05,q,.09,.09,.03)}at('chrome',0,.2,0,1.6,.02,.02);at('plain',.2,.775,.1,.7,.015,.4,0x5a0f0c)};
  bed(84.6,-177.6,.5);bed(92.6,-175.4,2.3,1);bed(68.4,-150.4,.1);bed(90.4,-189.2,.2);bed(103,-153.8,1.2);
  const iv=(x,z)=>{const y=groundY(x,z);cyl('chrome',x,y+.95,z,.012,1.9,{s:6});box('chrome',x,y+1.88,z,.3,.015,.015);rbox('plain',x+.13,y+1.72,z,.11,.2,.04,.018,{col:0xb8c4c0});for(let k=0;k<4;k++)box('chrome',x,y+.04,z,.44,.02,.02,{ry:k*.79})};iv(85.8,-177.2);iv(69.2,-151.4);iv(91.8,-188.6);
  const mbox=(x,z,ry,y=groundY(x,z))=>{rbox('plain',x,y+.17,z,.56,.34,.38,.03,{ry,col:0xb9bdb6});for(const f of[0,Math.PI]){const d=V3(0,0,.192).applyAxisAngle(V3(0,1,0),ry+f);box('plain',x+d.x,y+.17,z+d.z,.17,.05,.006,{ry,col:0x9a1712});box('plain',x+d.x,y+.17,z+d.z,.05,.17,.006,{ry,col:0x9a1712})}};mbox(78.6,-147.2,.4);mbox(79.1,-147.8,1.2);mbox(78.8,-147.4,.7,.34);mbox(66.4,-155.6,.2);mbox(105,-152.4,1);mbox(89.6,-187.2,.3);
  // dayanacaq: yağ ləkələri, sallanan kabel; market: tavan kabelləri
  for(const[x,z]of[[66,-71],[78,-71],[90,-76],[74,-97],[82,-104],[94,-92]])decal('burn',x,z,1.7,1.7,x,-4);
  for(const[x,z]of[[71,-79],[84,-99],[93,-73]])wire(sag(V3(x,-.82,z),V3(x+3,-.85,z+1.4),1.1,9));for(const[x,z]of[[21,-75],[31,-71],[37,-85]])wire(sag(V3(x,4.48,z),V3(x+2.6,4.45,z+1),1.2,9));
}
