// ---------- Hazır küçə əşyaları ----------
// side: "Sidewalk" — Kadre, CC BY 4.0. city: "City Props Collection volume 1" — TampaJoey, Sketchfab Standard;
// city faylları repoda yoxdur (lisenziya icazə vermir), olmayanda həmin əşyalar sadəcə qoyulmur.
const PROP={g:{},size:{}};
function propLoad(id,mats){const e=$('d-'+id);if(!e)return false;const D=djson(id);
  for(const k in D.m){const s=D.m[k],B=(x,T)=>new T(b64(x).buffer),g=new THREE.BufferGeometry(),p=B(s.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/(s.s||6000);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(B(s.n,Int8Array),3,true));g.setAttribute('uv',new THREE.BufferAttribute(B(s.u,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(B(s.i,Uint16Array),1));const n=id+':'+k.replace('~','').split('|')[0];(PROP.g[n]??=[]).push([mats[k.endsWith('~')?1:0],g]);if(D.size[k]&&!PROP.size[n])PROP.size[n]=D.size[k]}
  return D}
const PCOL={'city:PostBarrier':0xc4beb2,'city:PostBarrier2':0xc4beb2,'city:Utility':0xcfcabc,'city:ParkBenchLong':0xc8b4aa,'side:Leaves':0xc8b8a0,'side:Tree':0xd6cab4,'side:Bin':0xc8c0b4,'city:ConcreteBench':0xd6d0c6};
const PSEE=new Set(['side:Bike','side:Lantern','side:Tree','side:Bench','city:Light','city:ParkingMeter','city:Crossing','city:ParkBenchLong','city:ParkBenchShort','city:Bench','city:FireHydrant']);
// o: s ölçü, y əlavə hündürlük, rx/rz əyilmə, col rəng çaları, nc toqquşma yoxdur
function prop(n,x,z,ry=0,o={}){const G=PROP.g[n];if(!G)return;const s=o.s||1,y=groundY(x,z)+(o.y||0),M=TR(x,y,z,ry,o.rx||0,o.rz||0,s);for(const[m,g]of G)addGeo(m,g,M,o.col??PCOL[n]??0xffffff);if(o.nc)return;
  const[w,h,d]=PROP.size[n].map(v=>v*s),f=PSEE.has(n)?{see:1}:{};if(n==='side:Tree'||n==='side:Lantern'||n==='city:Light')collide(x,z,.3,.3,y,y+3,0,f);else if(n.includes('PostBarrier'))for(let i=0;i<4;i++){const q=(i/3-.5)*(w-.22);collide(x+Math.cos(ry)*q,z-Math.sin(ry)*q,.22,.22,y,y+h,ry)}
  else collide(x,z,w*.94,d*.94,y,y+h,ry,f)}
function buildFlora(){
  if(!PHO.flora)return;const t=photoTex('flora'),mk=()=>new THREE.MeshStandardMaterial({map:t,alphaTest:.42,vertexColors:true,side:THREE.DoubleSide,roughness:.86});t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;MAT.floraT=mk();MAT.floraG=mk();
  // yarpaq arxasında normal çevrilməsin — tac bütöv işıqlansın
  for(const m of[MAT.floraT,MAT.floraG]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};m.customProgramCacheKey=()=>'flora'}
  const h=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)},T=(k,x,z,H,o={})=>{const n='xtra:T'+k;if(!PROP.g[n])return;const y=groundY(x,z),M=TR(x,y-.03,z,h(x,z)*6.28,0,0,H/5),c=new THREE.Color().setHSL(.1,.12,.80+h(z,x)*.16);for(const[m,g]of PROP.g[n])addGeo(m,g,M,c);if(!o.nc)collide(x,z,.4,.4,y,y+3,0,{see:1})};
  // küçə: dar taclı ağaclar; həyət: iri taclılar. TREES — köhnə quru ağacların yerləri (toqquşma artıq var)
  const st=[3,0,6,3,4,0],yd=[0,5,1,4];let a=0,b=0;for(const[x,z,s]of TREES)z>-133?T(st[a++%6],x,z,(a%6===2||a%6===0?5.6:8.4)*s,{nc:1}):T(yd[b++%4],x,z,7.4*s,{nc:1});
  T(5,64,-156.2,6.6);T(1,110.4,-184,8.6);T(4,61.6,-183.6,11);T(6,113.9,-178,10.5);T(2,120,-141,10);T(2,120.6,-149,9);T(6,61.8,-160.6,8);
  for(const[x,z,H]of[[62.2,-150,1.5],[112.6,-153.2,1.7],[114.2,-169.4,1.4],[61.4,-177,1.6],[101,-184.8,1.5],[74.8,-184.9,1.3]])T(7,x,z,H,{nc:1});
  // ot: həyətin kənarları, ağac dibləri, səki çatları
  const GZ=pkHas('grz')?[0,1,2,3,4,5,6,7,8].map(i=>pkGeo('grz','g'+i)):null;if(GZ){const t=photoTex('grz-c');t.flipY=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;MAT.grz=MAT.floraG.clone();MAT.grz.map=t;MAT.grz.alphaTest=.38;MAT.grz.onBeforeCompile=MAT.floraG.onBeforeCompile;MAT.grz.customProgramCacheKey=()=>'flora'}
  const G=(x,z,s=1)=>{if(GZ){const q=h(x*7,z*3);if(q<.62){const c=new THREE.Color().setHSL(.14,.10,.66+h(x,z*2)*.24);addGeo('grz',GZ[Math.floor(q/.62*8.99)],TR(x,groundY(x,z)-.02,z,h(x,z)*6.28,0,0,s*(.34+h(z*5,x)*.34)),c);return}}const y=groundY(x,z),n='xtra:Grass'+(h(x*3,z)<.6?'A':'B'),c=new THREE.Color().setHSL(.13+h(z,x)*.06,.18,.62+h(x,z*2)*.25);for(const[m,g]of PROP.g[n]||[])addGeo('floraG',g,TR(x,y-.01,z,h(x,z)*6.28,0,0,s*(.75+h(z*5,x)*.6)),c)};
  for(const[x,z]of TREES)for(let i=0;i<9;i++)G(x+(h(x+i,z)-.5)*1.5,z+(h(x,z+i)-.5)*1.5,.8);
  const strip=(x0,z0,x1,z1,w,n,s)=>{for(let i=0;i<n;i++){const u=h(i*1.7,x0+z0),v=h(x1+i,i*2.3)-.5;G(lerp(x0,x1,u)+(z1!==z0?v*w:0),lerp(z0,z1,u)+(x1!==x0?v*w:0),s)}};
  strip(61,-184.6,61,-134,1.9,95,1.1);strip(114.8,-184.6,114.8,-134,1.8,95,1.1);strip(62,-184.9,79,-184.9,1.2,30,1);strip(97.4,-184.9,114,-184.9,1.2,30,1);strip(62,-133,84,-133,1.1,28,1);strip(93,-133,114,-133,1.1,28,1);
  strip(-11.7,4,-11.7,-92,.35,60,.62);strip(11.7,4,11.7,-56,.35,36,.62);strip(-7.25,4,-7.25,-92,.2,34,.5);strip(7.25,4,7.25,-92,.2,34,.5)}
function buildProps(){
  if($('d-xtr2'))propLoad('xtr2',['metal','black']);
  if($('d-xtra'))propLoad('xtra',['cityP','floraT']);if(PHO['atm-c']){MAT.atmP=new THREE.MeshStandardMaterial({map:photoTex('atm-c'),vertexColors:true,roughness:.55,metalness:.25});MAT.atmP.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*step(.5,vMapUv.x)*(vMapUv.y<.2?1.9:1.5);')};MAT.atmP.customProgramCacheKey=()=>'atmP';for(const k in PROP.g)if(/^xtra:(Atm|L)/.test(k))for(const q of PROP.g[k])q[0]='atmP'}
  for(let i=0;i<8;i++)if(PROP.g['xtra:T'+i])PROP.g['xtra:T'+i].forEach(q=>q[0]='floraT');buildFlora();
  const std=(k,o)=>new THREE.MeshStandardMaterial({map:photoTex(k+'-c'),normalMap:photoTex(k+'-n',1),vertexColors:true,side:THREE.DoubleSide,roughness:.74,metalness:.12,...o});
  if(PHO['side-c']){MAT.sideP=std('side',{roughness:.68});MAT.sideL=new THREE.MeshStandardMaterial({map:photoTex('side-a'),alphaTest:.45,vertexColors:true,side:THREE.DoubleSide,roughness:.85});propLoad('side',['sideP','sideL'])}
  if(PHO['city-c']){MAT.cityP=std('city',{});const D=propLoad('city',['cityP','carG']),[ax,ay,as]=D.atm,r=(x0,y0,x1,y1)=>`(step(${(ax+x0/512*as).toFixed(5)},vMapUv.x)*step(vMapUv.x,${(ax+x1/512*as).toFixed(5)})*step(${(1-ay-y1/512*as).toFixed(5)},vMapUv.y)*step(vMapUv.y,${(1-ay-y0/512*as).toFixed(5)}))`;
    // bankomatın ekranı və lövhəsi öz işığı ilə yanır
    MAT.cityP.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(${r(345,300,478,430)}*1.5+${r(192,86,402,164)}*.9);`)};MAT.cityP.customProgramCacheKey=()=>'cityP'}
  for(const[x,z,r]of[[1.4,-87.6,.12],[67.2,-176.2,1.45]])if(PROP.g['xtr2:Apc']){prop('xtr2:Apc',x,z,r,{col:0x59634a});}
  const p=prop,HP=Math.PI/2,W=HP,E=-HP;p('xtra:Atm',-11.7,-27.4,W,{s:1.12});p('xtra:Atm',11.65,-46.1,E,{s:1.12});p('xtra:Atm',13.2,-84.6,0,{s:1.1});p('xtra:Atm',97.6,-185.4,0,{s:1.1});
  // bağ fənərləri: L0 kiçik daş, L1/L2 dirəkli, L3 tünd daş, L4 hündür daş, L5 orta daş, L6 dirəkli, L7 taxta, L8 kağız
  for(const[k,x,z,r,s,h]of[[6,70.9,-162.8,.4,1.1,1.9],[1,94.8,-164.6,0,1.1,1.8],[2,102.3,-182.6,2.6,1.1,1.8],[8,69.6,-181.6,.5,1.1,1.7],[4,64.4,-178.4,.2,1.15,1.1],[5,68.4,-149.6,.5,1.15,.6],[0,108.4,-181.6,.8,1.2,.55],[3,64.9,-148.2,0,1.3,.4],[7,-11.2,-33.6,.3,1.1,.3],[4,112.8,-154.9,.4,1.15,1.1]]){if(!PROP.g['xtra:L'+k])continue;p('xtra:L'+k,x,z,r,{s});if(k!==3&&k!==0)light(x,groundY(x,z)+h*s,z,0xffa040,k===7?5:8,6,{halo:.55,fl:.12})}
  
   // W: qərb divarı, üzü küçəyə; E: şərq divarı
  // --- küçə, qərb səkisi
  p('side:Bike',-11.45,-5.2,W,{rz:0});p('city:TrashCanSmall',-11.4,-10.6);p('city:FireHydrant',-7.75,-11.4,W);p('city:PostBox',-11.4,-15.3,W);p('side:Post',-11.0,-14.5,.4,{nc:1});p('side:Post',-11.45,-14.45,1.1,{nc:1,s:.8});p('city:ATM',-11.9,-21.4,W,{y:.95,nc:1});
  p('city:ParkingMeter',-7.45,-27,-W,{nc:1});p('city:ParkingMeter',-7.45,-36.4,-W,{nc:1,rx:.12});p('city:Grate',-9.7,-37.2,0,{nc:1});p('city:TrashCanCap',-11.3,-31.4);p('city:ConcreteBench',-11.35,-41.4,Math.PI);p('side:Bin',-11.4,-42.9,0,{s:1.3});p('side:Lantern',-7.65,-43.2,0);
  p('city:FireHydrant',-7.75,-57,W);p('city:BusStop',-10.85,-70,W);p('city:TrashCanLarge',-11.2,-66.4);p('side:Bike',-9.3,-75.6,.7,{rx:-1.5,y:.2});p('city:Tarp',-10.6,-82.2,.3);
  // --- şərq səkisi
  p('side:Bench',11.45,-3.6,E);p('city:TrashCommercial',11.5,-5.5);p('city:ParkingMeter',7.45,-14.6,W,{nc:1});p('city:Utility',11.35,-18.4,E);p('city:TrashCanLarge',11.3,-13.2);p('city:PostBarrier',7.5,-31.2,W);p('city:PostBox',11.4,-32.9,E);p('city:ParkingMeter',7.45,-51.5,W,{nc:1});
  p('city:TrashCommercial',11.4,-55.6);p('city:PostBarrier2',7.5,-61.4,W);p('city:PostBarrier',7.5,-78.6,W);p('city:ParkBenchShort',11.2,-79.2,0);p('side:Bin',11.3,-80.6,0,{s:1.3});p('side:Tree',9.6,-65.6,0,{s:.8});p('side:Leaves',9.4,-65.2,0,{s:.75,nc:1,y:.0});
  // --- yol
  p('city:Crossing',-6.3,-5.4,0);p('city:Crossing',.3,-6.6,.5,{rx:-1.5,y:.16,nc:1});p('city:Manhole',2.5,-30.2,.4,{nc:1});p('city:Manhole',-2.8,-52.6,1,{nc:1});p('city:StormDrain',6.4,-28.6,0,{nc:1});p('city:Drain',-6.4,-13.5,0,{nc:1});p('city:StormDrain',-6.4,-46.5,0,{nc:1});p('city:Drain',6.4,-60,0,{nc:1});
  // --- xiyabanlar
  p('city:Dumpster',14.9,-22.0,W);p('city:pallet1',-15,-37.2,.2);p('city:pallet2',-15,-37.2,.35,{y:.1,nc:1});p('city:pallet1',-15,-37.2,.1,{y:.2,nc:1});p('city:pallet2',-13.4,-37.75,0,{rx:-1.25,y:.42,nc:1});
  // --- yeraltı dayanacaq
  p('city:Tarp',72.4,-110.4,.25);p('city:pallet1',69,-110.4,.1);p('city:pallet2',69,-110.4,.3,{y:.1,nc:1});p('side:Bike',61.2,-76,W);p('city:TrashCanSmall',61,-80);p('city:Utility',98.9,-74,E);p('side:Post',69,-110.4,.5,{y:.2,nc:1,s:1.1});
  // --- xəstəxana həyəti
  p('city:Light',71.5,-156.5);p('city:Light',71.5,-170.5);p('city:Light',98,-158);p('city:Light',98,-172.5);p('side:Lantern',84,-141);
  p('side:Tree',66,-179);p('side:Tree',107.5,-180.5,1.7,{s:1.12});p('side:Tree',90,-144.5,2.6,{s:.95});p('side:Tree',62.6,-168.4,4,{s:.9});for(const[x,z,r]of[[66,-179,0],[107.5,-180.5,2],[90,-144.5,1],[63.4,-168.4,1.5]])p('side:Leaves',x,z,r,{nc:1});
  p('city:ParkBenchLong',72.8,-163,Math.PI);p('side:Bench',68.8,-183.8,Math.PI);p('side:Bin',70.8,-183.9,0,{s:1.3});p('city:ParkBenchLong',96.7,-165.4,0);p('city:TrashCanCap',96.8,-163.4);p('city:TrashCanLarge',72.8,-160.8);p('city:Bench',88.4,-168.4,.1);p('city:ConcreteBench',104.4,-183.6,HP);
  p('city:Dumpster',113.9,-143,0);p('city:Dumpster',113.9,-145.6,.12);p('city:Utility',60.95,-172.3,W);p('city:PostBox',61.1,-165.6,W);p('city:FireHydrant',79,-184.4);p('city:TrashCommercial',84.6,-184.6);p('city:TrashCommercial',95.2,-184.6);p('city:PostBarrier',77.3,-181.4);p('city:PostBarrier2',102.4,-181.6);
  p('city:Tarp',80.6,-144,1);p('city:pallet2',83.4,-143.6,.4);p('city:pallet1',83.4,-143.6,.6,{y:.1,nc:1});p('city:Manhole',86,-162,0,{nc:1});p('city:StormDrain',78,-153.8,.8,{nc:1});p('side:Bike',74.4,-183.9,0);p('city:Crossing',88.2,-148.6,-.3)}
