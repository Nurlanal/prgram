// =====================================================================
//  YENİ ŞƏHƏR: qərb məhəlləsi, "Şəhər Mall" meydanı, metro stansiyası, yeni xəstəxana, yaşayış binası
//  Şəxsi tərtibdə modellər assets/private-dən gəlir; açıq tərtibdə yerlərini eyni ölçülü sadə binalar tutur.
// =====================================================================
const CITY={on:false,met:[],top:[],deep:0,solid:[]},PK={};
const pkHas=id=>!!(PK[id]||$('d-'+id));
// paketdən həndəsə: mövqe metrlə, uv təkrarı geri açılır, matris həndəsəyə hopdurulur
function pkGeo(id,k,M,clip){const D=PK[id]??=djson(id),s=D[k+'0']||D[k];if(!s)return null;const B=(x,T)=>new T(b64(x).buffer),p=B(s.p,Int16Array),n=B(s.n,Int8Array),u=B(s.u,Uint16Array),N=p.length/3,P_=new Float32Array(p.length),Nn=new Int8Array(N*3),U_=new Float32Array(N*2);let I_=B(s.i,Uint16Array);
  for(let i=0;i<N;i++){for(let j=0;j<3;j++){P_[i*3+j]=p[i*3+j]/s.s;Nn[i*3+j]=n[i*4+j]}U_[i*2]=u[i*2]/65535*s.ur;U_[i*2+1]=u[i*2+1]/65535*s.ur}
  if(clip){const o=[];for(let i=0;i<I_.length;i+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){const j=I_[i+k]*3;x+=P_[j]/3;y+=P_[j+1]/3;z+=P_[j+2]/3}if(clip(x,y,z))o.push(I_[i],I_[i+1],I_[i+2])}I_=Uint16Array.from(o)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P_,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3,true));g.setAttribute('uv',new THREE.BufferAttribute(U_,2));g.setIndex(new THREE.BufferAttribute(I_,1));if(M)g.applyMatrix4(M);return g}
const cMat=(k,o={})=>MAT[k]??=(()=>{const m=new THREE.MeshStandardMaterial({map:Object.assign(photoTex(o.t||k),{flipY:false}),roughness:o.r??.86,metalness:0,envMapIntensity:o.e??.7,side:o.ds?THREE.DoubleSide:THREE.FrontSide,...(o.a?{alphaTest:o.a}:{})});if(o.n)m.normalMap=Object.assign(photoTex(o.n,1),{flipY:false});if(o.em){m.emissive=new THREE.Color(o.ec??0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=o.em}return m})();
function cPut(id,k,mat,M,o={}){const g=pkGeo(id,k,M,o.clip);if(!g)return null;const m=new THREE.Mesh(g,mat);m.matrixAutoUpdate=false;m.castShadow=!o.ns;m.receiveShadow=true;m.userData.k=o.k||'cityB';if(o.met)m.userData.met=1;scene.add(m);STAT.tris+=g.index.count/3;if(window.__preflush&&!o.nb)addGeo('plain',g,new THREE.Matrix4(),o.bc??0x6a6660);return g}
// görünən həndəsədən toqquşma: üçbucaqlar şəbəkəyə vurulur, dolu xanalar düzbucaqlılara yığılır
function meshCol(gs,{y=0,cs=.3,lo=.4,hi=1.75,box:Bx}={}){const T=new Map(),key=(i,k)=>i*8192+k,a=[V3(),V3(),V3()],e1=V3(),e2=V3(),q=V3();for(const g of gs){if(!g)continue;const p=g.attributes.position,ix=g.index;for(let i=0;i<ix.count;i+=3){let y0=1e9,y1=-1e9;for(let k=0;k<3;k++){a[k].fromBufferAttribute(p,ix.getX(i+k));y0=Math.min(y0,a[k].y);y1=Math.max(y1,a[k].y)}if(y1<y+lo||y0>y+4)continue;
    e1.subVectors(a[1],a[0]);e2.subVectors(a[2],a[0]);const L1=e1.length(),L2=e2.length(),n1=Math.max(1,Math.ceil(L1/(cs*.6))),n2=Math.max(1,Math.ceil(L2/(cs*.6)));for(let s=0;s<=n1;s++)for(let t=0,m=Math.ceil(n2*(1-s/n1));t<=m;t++){const u=s/n1,v=Math.min(1-u,t/n2);q.copy(a[0]).addScaledVector(e1,u).addScaledVector(e2,v);const h=q.y-y;if(h<lo||h>3.6||Bx&&(q.x<Bx[0]||q.x>Bx[1]||q.z<Bx[2]||q.z>Bx[3]))continue;const K_=key(Math.floor(q.x/cs)+2048,Math.floor(q.z/cs)+2048);T.set(K_,(T.get(K_)||0)|(h<hi?1:2))}}}
  let n=0;for(const cl of[3,1]){const S=new Set();for(const[k,v]of T)if(v===cl)S.add(k);while(S.size){const k=S.values().next().value,i=Math.floor(k/8192),j=k%8192;let a0=i,a1=i,b0=j,b1=j;while(S.has(key(a1+1,j)))a1++;while(S.has(key(a0-1,j)))a0--;let c0=j,c1=j;while(S.has(key(i,c1+1)))c1++;while(S.has(key(i,c0-1)))c0--;const row=jj=>{for(let q=a0;q<=a1;q++)if(!S.has(key(q,jj)))return false;return true},col=ii=>{for(let q=c0;q<=c1;q++)if(!S.has(key(ii,q)))return false;return true};
      if(a1-a0>=c1-c0){while(row(b1+1))b1++;while(row(b0-1))b0--}else{b0=c0;b1=c1;a0=a1=i;while(col(a1+1))a1++;while(col(a0-1))a0--}for(let p=a0;p<=a1;p++)for(let r=b0;r<=b1;r++)S.delete(key(p,r));if((a1-a0+1)*(b1-b0+1)<2&&cl===1)continue;n++;collide(((a0+a1+1)/2-2048)*cs,((b0+b1+1)/2-2048)*cs,(a1-a0+1)*cs,(b1-b0+1)*cs,y-.2,y+(cl===3?9:1.7))}}return n}
// xəritə sahələri
const inPlaza=(x,z)=>x>-67&&x<=-23.4&&z>-195&&z<-105.4,inWest=(x,z)=>x>-24&&x<61&&z>-185.8&&z<-141.6||x>39.6&&x<43.4&&z>=-141.6&&z<-102||x>37.5&&x<43.4&&z>-105.7&&z<-102.1,inCity=(x,z)=>inPlaza(x,z)||inWest(x,z);
const inMet=(x,z)=>x>-22.9&&x<37.7&&z>-112.1&&z<-99.1;
function metY(x,z){if(x>39.6&&x<43.4&&z>-141.5&&z<-122.5)return-4.2*(z+141.5)/19;if(x>33.3&&x<43.5&&z>-122.6&&z<-102.1&&(x>37.7||z<=-102.1&&z>=-105.7))return-4.2;if(inMet(x,z))return x>21.3&&z>-105.75&&z<-102.15?-6+1.8*clamp((x-21.3)/12):-6;return null}

function buildCity(W,floor,ceil){const PI=Math.PI,HP=PI/2,has=pkHas('acity'),T=(x,z,ry=0,s=1,y=0)=>TR(x,y,z,ry,0,0,s);CITY.on=true;CITY.full=has;
  const it=(t,x,z,y,o)=>ITEMS.push({t,x,z,y:y??groundY(x,z),...o});
  // --- yer: yol və səki
  for(let x=-24;x<60;x+=7)for(const[z,d]of[[-182,8],[-174,8],[-166,8],[-158,8],[-150,8],[-144,4]])box('road',x+3.5,-.05,z,7,.1,d,{uv:.22,skip:['0+','0-','1-','2+','2-']});
  for(let x=-22;x<60;x+=6)decal('dash',x,-150.2,1.1,3,HP);for(const z of[-164,-170,-176,-182])decal('dash',15.6,z,1.1,3);decal('zebra',9,-150.4,6,3.2,0);decal('zebra',50,-150.4,6,3.2,0);
  for(let x=-24;x<60;x+=7)if(!(x>34&&x<43))box('pave',x+3.5,.03,-142.6,7,.12,2,{uv:.5,col:0xd8d2c8,skip:['1-']});
  // --- hasar və maneələr
  const cw=(x0,z0,x1,z1,h=3.4,c=0x8d867b)=>W('con',x0,z0,x1,z1,0,h,.4,{col:c});
  cw(-24,-186.2,-.6,-186.2);cw(25.4,-186.2,60,-186.2);cw(-24.2,-186.2,-24.2,-181);cw(-24.2,-195,-24.2,-186);cw(-67,-195.4,-24.2,-195.4);cw(-67,-105,-24.2,-105);cw(-24.2,-125.5,-24.2,-105);
  cw(60,-186.2,60,-166.4,4);cw(40.2,-164.6,41.6,-164.6);cw(60,-143.2,60,-131.6,4);cw(60,-186.2,78,-186.2,4.4,0xa9aba4);cw(98,-186.2,116,-186.2,4.4,0xa9aba4);
  for(const z of[-164.8,-162.6])box('con',60,.45,z,.7,.9,2,{c:1,col:0x9a958a,ry:0});
  signAt(15,60.3,2.6,-172,4,HP,false);signAt(15,59.7,2.6,-172,4,-HP,false);
  // --- binalar
  const cols=[];if(has){const A=T(3.9,-155);for(const[k,o]of[['f1'],['f2'],['f3'],['f5'],['f6'],['ou',{ds:1}],['rs',{ds:1}],['ru',{ds:1}],['ca',{ds:1}],['al',{a:.42,ds:1}]]){const g=cPut('acity',k,cMat('ac-'+k,o),A,{ns:k==='al',nb:k==='al'||k==='rs'});if(g)icOpen(g);if(k!=='al')cols.push(g)}}
  else{for(const[x,z,w,d,h]of[[2.5,-158,10,3.4,7.4],[32,-170,16,12,10],[-5.2,-160.4,7,6,9.5],[26.8,-178,5,14,9]]){box('office',x,h/2,z,w,h,d,{uv:1/28});collide(x,z,w,d,0,h)}/* Qoşa Qala yoluna keçid (x 11…19) açıq qalır */cw(-1,-186.2,10.9,-186.2);cw(19,-186.2,25.4,-186.2)}
  // darvazanın tayları sökülüb: arxadakı küçə Qoşa Qala qapısına çıxır
  // xəritədən kənara aparan boşluqlar bağlıdır
  collide(89,-187,24,1,0,30);collide(-11.5,-125,9,.9,0,30);
  collide(4.7,-186.4,12.4,.6,0,9);collide(22.2,-186.4,6.4,.6,0,9);collide(33,-166.6,18,.8,0,9);collide(25.6,-176,.6,20,0,9);
  const cs=(p,b,M,o={})=>{const nm=p+':'+b,g=cPut('cset',nm,cMat('cs-'+p,o),M);cPut('cset',p+'G:'+b,cMat('cs-'+p+'G',{t:'cs-'+p,em:o.em??1.1}),M,{ns:1,nb:1});if(g)cols.push(g);return g},put=(b,ps,x,z,ry,w,d,h,s=1)=>{if(pkHas('cset'))for(const p of ps)cs(p,b,T(x,z,ry,s));else{box('office',x,h/2,z,Math.abs(Math.sin(ry))>.5?d:w,h,Math.abs(Math.sin(ry))>.5?w:d,{uv:1/28});collide(x,z,Math.abs(Math.sin(ry))>.5?d:w,Math.abs(Math.sin(ry))>.5?w:d,0,h)}};
  put('par',['pr','fi'],50.5,-175,0,18.4,21,20.6);put('fila',['fi'],-15.5,-172,HP,18.4,20.6,14);put('laun',['la'],-4,-134.4,PI,18,18,9);put('filb',['fi'],53.6,-134.1,PI,18.6,18.6,17.5);put('pawn',['pa'],-23.2,-133.9,PI,18.4,17.6,15.4);
  if(pkHas('cset')){cs('bb','bask',T(.2,-174,0,.58),{ds:1});W('plaster',-5.2,-161,5.3,-161,0,6,.4,{col:0x8f897e});for(const[p,b,x,z,r]of[['pj','proj',-3,-214,-HP],['ff','fish',126,-159,-HP],['cl','clin',56,-200,0]])cs(p,b,T(x,z,r))}else box('office',131,14,-159,18,28,58,{uv:1/28});
  // yaşayış binası ("Russian Apartment Building" — uliana, CC BY 4.0)
  if(pkHas('apt')){const M=T(22,-140.1,HP),c=(x,y,z)=>Math.abs(z)<16.8,A={t:'apt-pal'};for(const[k,m,o]of[['gran',cMat('apt-gran',{r:.8})],['lime',cMat('apt-lime',{n:'apt-limen'})],['stone',cMat('apt-stone')],['roof',cMat('apt-roof')],['flat',cMat('apt-pal',{ds:1})],['glass',MAT.glass,{ns:1}],['glow',cMat('apt-glow',{...A,em:.85,ec:0xffd9a0}),{ns:1,nb:1}]]){const g=cPut('apt',k,m,M,{clip:k==='gran'||k==='flat'?c:null,...o});if(['gran','lime','stone','flat'].includes(k))cols.push(g)}}
  // xəstəxana ("hospital building" — waqasofficial93, CC BY 4.0)
  if(pkHas('hosp')){const M=T(88,-186.4);cols.push(cPut('hosp','a',cMat('hosp-a',{n:'hosp-n',ds:1}),M),cPut('hosp','b',cMat('hosp-b',{ds:1}),M));cPut('hosp','g',MAT.glass,M,{ns:1});signAt(12,88,4.6,-183.2,8,0,true,1.15);light(88,4,-181,0xdfe8ff,26,18);light(81,3.2,-181.6,0xff3020,14,11,{fl:.25})}
  // --- meydan ("Market AL_DANUBE" — sherif shawky)
  for(let x=-67;x<-24;x+=21.5)for(let z=-196;z<-105;z+=22.75){const g=new THREE.PlaneGeometry(21.5,22.75);g.rotateX(-HP);const u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<4;i++)u.setXY(i,(x+10.75+p.getX(i))*.22,-(z+11.4+p.getZ(i))*.22);addGeo('road',g,TR(x+10.75,-.002,z+11.375))}
  if(pkHas('dan')){const M=T(-37.5,-144.2,HP);cols.push(cPut('dan','w',cMat('dan-c',{ds:1,r:.8,nf:1}),M));cPut('dan','sg',cMat('dan-sg',{t:'dan-c',em:1.3,ds:1,nf:1}),M,{ns:1,nb:1});for(const[x,z,r]of[[-30,-190],[-30,-172,2],[-30,-118,1],[-52,-190,3],[-52,-112,4],[-41,-164,5],[-41,-126,.6]])cPut('dan','pm',cMat('dan-pm',{t:'dan-c',ds:1,nf:1}),TR(x,.12,z,r||0,0,0,.95)),collide(x,z,.5,.5,0,6,0,{see:1})}
  else{for(const[x,z,w,d,h]of[[-74,-150,16,100,11],[-43,-144,9,9,4]]){box('office',x,h/2,z,w,h,d,{uv:1/28});collide(x,z,w,d,0,h)}}
  // parklama: hər sırada adalar, fənərlər, işarələr
  const isl=(x,z,w,d)=>{addGeo('con',new THREE.BoxGeometry(w,.18,d),TR(x,.07,z),0xb4aea2);addGeo('floraG' in MAT?'plain':'plain',new THREE.BoxGeometry(w-.3,.02,d-.3),TR(x,.165,z),0x3a4128)};
  for(const[x,z]of[[-30,-190],[-30,-172],[-30,-118],[-52,-190],[-52,-112],[-41,-164],[-41,-126]])isl(x,z,2.6,5.4);
  for(const z of[-186,-178,-168,-160,-130,-122,-114])for(const x of[-34.6,-47.4])decal('bay',x,z,4,5.4,HP);for(const[x,z,r]of[[-41,-184,0],[-41,-156,PI],[-41,-118,0],[-28,-150,HP]])decal('arrow',x,z,2,4,r);
  const n0=LIGHTS.length;for(const[x,z,r,o]of[[-29,-184,PI,1],[-29,-160,PI,1],[-29,-130,PI,0],[-54,-176,0,1],[-54,-122,0,1],[-41,-172,0,1],[-41,-134,PI,1],[-29,-110,PI,1]])lamp(x,z,r,!!o,{i:60});for(const[x,z,c,i]of[[-58,-150,0x9fc4ff,40],[-58,-176,0xffc090,34],[-58,-124,0xffc090,34]])light(x,4.6,z,c,i,20,{halo:.8});for(let i=n0;i<LIGHTS.length;i++)LIGHTS[i].dyn=1;
  // --- küçə işıqları
  lamp(-10,-156.6,-HP,true);lamp(8.4,-145.4,HP,true,{fl:.3});lamp(27,-145.4,HP,true);lamp(37,-160.6,-HP,true);lamp(56,-145.4,HP,true);lamp(8.6,-178,0,true);lamp(23,-172,PI,false);light(50.5,4.4,-162.6,0xff7a50,26,14,{fl:.12});light(-4,3.6,-145.6,0x9fe0ff,16,11);light(-4,3,-172,0xffb070,18,12,{fl:.2});light(53,3.6,-146,0xffc890,14,11);light(22,3,-147.6,0xffc078,14,10);
  if(!has||1){fireAt(31,.7,-153.4,1);barrel(31,-153.4,0x4a3a30);fireAt(-19,.7,-155,.8);barrel(-19,-155,0x4a3a30)}
  // --- metro
  buildMetro(W,ceil);
  meshCol(cols.filter(Boolean));
  arsTables();
  // --- nəqliyyat
  auto('gcl',-11.6,-146,.1,0x15171a);auto('scl',3.2,-153.6,2.95,0x22262c);auto('zil',36.4,-153.2,-.25,null);auto('shv',56.2,-154.6,.5,0x7a2f28);auto('cor',46.6,-146.2,-.08,0x8c959c,{burnt:1});fireAt(46.2,.75,-146.2,.8);auto('a20',12.4,-179.4,1.45,0xc9ccd0);zaz(18.4,-163.6,1.7,0x9a8f5a);
  for(const[k,x,z,r,c,o]of[['cor',-34.6,-186,0,0x3a5f86],['shv',-47.4,-178,PI,0xb9bcc0],['a20',-34.6,-160,.04,0x7a1c1c],['gcl',-47.4,-160,PI,0xd8d8d4],['zaz',-34.6,-122,.05,0x5f7f6a],['scl',-47.4,-130,PI-.05,0x0f1114],['cor',-47.4,-114,PI,0x8a2a22,{burnt:1}],['bus',-60,-112,HP,0xffffff]])auto(k,x,z,r,c,o);fireAt(-47,.75,-114,.9);
  // --- maneələr, qan, zibil
  sandbags(20,-149,5,.2);sandbags(29.4,-160.4,4,-.1);sandbags(-26,-150.6,5,HP);sandbags(-38,-150.5,4,.3);for(const[x,z,s,r]of[[6,-150,2.4,1],[-14,-151,2,2],[28,-148,2.6,0],[44,-155,2.2,3],[15,-170,2.4,1.2],[-40,-168,2.8,1],[-50,-146,2.2,2],[-33,-124,2.4,.4]])decal('blood',x,z,s,s,r);
  dumpster(33.4,-162.8,0,0x4d5a66);dumpster(-11.6,-156.8,.1);trash(38.4,-162.4,6);trash(-20,-159.4,6);crate(24.9,-160.8,.9,.2);crate(-22.4,-146,.8,.5);crate(-56,-141,.9,.3);barrel(-55,-139.6,0x35506a);litter(-22,58,-157,-144,50);litter(9,22,-184,-160,16);litter(-64,-26,-192,-108,50);
  // --- əşyalar
  it('ammo',-7.4,-148.2);it('med',24.9,-160.8,.9);it('ammo',38.2,-155.8);it('molotov',-22.4,-146,.8);it('ammo',20.6,-181);it('ammo',-56,-141,.9);it('med',-41,-161);it('ammo',-31,-190);it('molotov',-53.6,-134);it('ammo',5,-109.4,-6);it('med',29,-108.6,-6);it('ammo',42.6,-103.4,-4.2);
  // zombiləri doğulmağa qoymayan qapalı həcmlər
  CITY.solid.push([40.4,60,-186,-164.6],[-13,5.2,-143.3,-125],[2,41,-143.4,-126],[44,63,-143.3,-124])}

// stansiya modelinin şərq divarı küçədən gələn dəhlizin ağzını örtürdü: həmin üçbucaqlar atılır (yanları öz divarlarımız bağlayır)
function metOpen(g){const p=g.attributes.position,I=g.index.array,o=[];for(let i=0;i<I.length;i+=3){let x0=1e9,x1=-1e9,a=0,z0=1e9,z1=-1e9;for(let k=0;k<3;k++){const x=p.getX(I[i+k]),z=p.getZ(I[i+k]);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}if(x0>37.2&&x1<38&&x1-x0<.5&&z1>-105.7&&z0<-102.2)continue;o.push(I[i],I[i+1],I[i+2])}g.setIndex(o)}
function buildMetro(W,ceil){const PI=Math.PI,HP=PI/2,full=pkHas('metro'),pc=0x9b978e,M=TR(7.6,-6,-107.5,-HP);
  if(full){for(const k of['co','c4','c5','pf','ps','fu','tr']){const g=cPut('metro',k,cMat('mt-'+k,{ds:1,em:k[0]==='c'&&k!=='co'?.30:.20,r:.7}),M,{met:1,k:'metro',ns:1,bc:0x80807a});if(k==='co'&&g)metOpen(g)}cPut('metro','gl',MAT.glassT,M,{met:1,k:'metro',ns:1,nb:1});for(const[x,z,w,d]of djson('metro-col'))collide(7.6-z,-107.5+x,d,w,-6.2,-2.9,0,w*d<.1?{see:1}:{})}
  else{const f=(m,x0,z0,x1,z1,y)=>{for(let x=x0;x<x1;x+=6)box(m,x+Math.min(3,(x1-x)/2),y-.05,(z0+z1)/2,Math.min(6,x1-x),.1,z1-z0,{uv:.5,skip:['0+','0-','1-','2+','2-']})};f('tile',-22.8,-112.1,37.7,-99.1,-6);ceil('conIn',-22.9,-112.2,37.8,-99,-2,{col:0x77736c});for(let x=-18;x<20;x+=9)box('conIn',x,-4,-104,.7,4,.7,{c:1,col:0xa29e95})
    {const L=Math.hypot(12,1.8);box('conIn',27.3,-5.15,-103.95,L,.1,3.5,{rz:Math.atan2(1.8,12),col:pc});box('conIn',35.5,-4.25,-103.95,4.4,.1,3.5,{col:pc})}}
  // görünməyən sərhədlər
  collide(7.4,-112.3,61,.4,-6.2,-1);collide(7.4,-98.9,61,.4,-6.2,-1);collide(-23,-105.5,.5,14,-6.2,-1);collide(37.9,-109,.5,6.4,-6.2,-1);collide(37.9,-100.4,.5,3.4,-6.2,-1);collide(27.3,-105.85,12.2,.2,-6.2,-3.2,0,{see:1});collide(27.3,-102.05,12.2,.2,-6.2,-3.2,0,{see:1});collide(35.6,-105.85,4.6,.25,-6.2,-1);collide(35.6,-102.05,4.6,.25,-6.2,-1);collide(19.2,-109.2,12.2,3.8,-6.2,-4.9,0,{see:1});
  if(!full){W('conIn',-22.9,-112.2,37.8,-112.2,-6,-2,.3,{col:pc});W('conIn',-22.9,-99,37.8,-99,-6,-2,.3,{col:pc});W('conIn',-22.9,-112.2,-22.9,-99,-6,-2,.3,{col:pc});W('conIn',37.8,-112.2,37.8,-105.8,-6,-2,.3,{col:pc});W('conIn',37.8,-102.1,37.8,-99,-6,-2,.3,{col:pc})}
  if(full)for(const[x,y,z,w,h,d]of[[7.4,-3.4,-98.7,61.6,5.6,.2],[7.4,-3.4,-112.6,61.6,5.6,.2],[-23.3,-3.4,-105.6,.2,5.6,14],[38,-3.4,-109.3,.1,5.6,6.6],[38,-3.4,-100.3,.1,5.6,3.4],[7.4,-.65,-105.6,61.6,.1,14]])addGeo('plain',new THREE.BoxGeometry(w,h,d),TR(x,y,z),0x1c1b1b);
  if(full)box('conIn',21.0,-1.85,-103.95,.2,2.25,4.2,{col:0x5a5a58});
  {const t=canvasTex(512,128,g=>{g.fillStyle='#0d6b3c';g.fillRect(0,0,512,128);g.fillStyle='#fff';g.font='700 88px SMFont,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ÇIXIŞ →',256,70)});MAT.mtEx=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.9,roughness:.5});for(const[x,z]of[[20.8,-104],[2,-103]])addGeo('mtEx',new THREE.PlaneGeometry(1.3,.33),TR(x,-3.22,z,-HP))}
  // keçid dəhlizi və eniş (öz tikilimiz)
  const wc=0xa8b0ac,fl=(x0,z0,x1,z1,y)=>{for(let z=z0;z<z1;z+=5){const d=Math.min(5,z1-z);box('tile',(x0+x1)/2,y-.05,z+d/2,x1-x0,.1,d,{uv:.5,col:0xb8b8b0,skip:['0+','0-','1-','2+','2-']})}};fl(37.7,-105.75,43.5,-102.1,-4.2);fl(39.55,-122.5,43.5,-105.75,-4.2);
  W('plasterIn',37.7,-102,43.7,-102,-4.2,-.8,.25,{col:wc});W('plasterIn',37.7,-105.85,39.4,-105.85,-4.2,-.8,.25,{col:wc});W('plasterIn',43.6,-122.6,43.6,-102,-4.2,-.8,.3,{col:wc});W('plasterIn',39.4,-122.6,39.4,-105.85,-4.2,-.8,.3,{col:wc});ceil('conIn',37.6,-122.6,43.8,-101.9,-1.0,{col:0x86827a});
  {const L=Math.hypot(19,4.2),a=Math.atan2(4.2,19);box('conIn',41.5,-2.15,-132,3.9,.1,L,{rx:a,uv:.3,col:0x9a968c});for(const x of[39.4,43.6]){W('plasterIn',x,-141.6,x,-122.5,-4.3,0,.3,{col:wc});W('plasterIn',x,-142.2,x,-126.6,0,3.1,.3,{col:0x8f9a9a})}for(const x of[39.75,43.25])for(let i=0;i<9;i++)box('metal',x,-4.2*(i*2.1+1)/19+.95-.05,-140.5+i*2.1,.05,.05,2.15,{rx:a,col:0x8a8f92});
    ceil('conIn',39.2,-142.6,43.8,-126.6,3.1,{col:0x86827a});W('conIn',39.4,-126.7,43.6,-126.7,-1.2,3.1,.3,{col:0x8a867e});box('conIn',41.5,-.95,-124.6,4.2,.3,4.4,{c:1,col:0x86827a});box('metal',41.5,3.55,-142.4,5.2,.9,.35,{c:1,col:0x2a2d30})}
  // "METRO" lövhəsi və qırmızı M
  {const t=canvasTex(512,128,g=>{g.fillStyle='#a3161a';g.fillRect(0,0,512,128);g.fillStyle='#fff';g.font='700 92px SMFont,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('METRO',256,70)}),t2=canvasTex(256,256,g=>{g.fillStyle='#a3161a';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.fillStyle='#fff';g.font='700 190px SMFont,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('M',128,140)});
    MAT.mtSign=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:1.2,roughness:.5});MAT.mtM=new THREE.MeshStandardMaterial({map:t2,emissiveMap:t2,emissive:0xffffff,emissiveIntensity:1.4,roughness:.5,transparent:true});
    addGeo('mtSign',new THREE.PlaneGeometry(3.6,.8),TR(41.5,3.55,-142.6,PI));for(const r of[0,PI]){addGeo('mtM',new THREE.PlaneGeometry(1.5,1.5),TR(38.4,4.3,-143.4+(r?-.04:.04),r))}cyl('metal',38.4,2,-143.4,.07,4,{col:0x555b5e});collide(38.4,-143.4,.25,.25,0,4,0,{see:1});light(41.5,2.7,-139.6,0xffe0b8,12,9);light(38.4,4.3,-144.4,0xff4030,12,9,{halo:.8});
    signAt(14,41.5,-1.75,-122.2,2.4,PI,true,.45);addGeo('mtSign',new THREE.PlaneGeometry(2.4,.54),TR(43.4,-1.9,-104,-HP))}
  for(const[x,y,z,ry]of[[41.5,-1.2,-119,HP],[41.5,-1.2,-110,HP]])tube(x,y,z,ry,true,y<-1&&z>-112?.5:.1);
  for(const[x,z,i,f]of[[33,-107,16,.1],[24,-103,14,.6],[15,-105.6,16,0],[4,-105.2,16,.15],[-8,-105.2,14,.5],[-19,-105.2,14,.1]]){light(x,-3,z,0xcfe4ff,i,13,{fl:f})}light(20,-3.4,-110,0xff3a24,9,9,{fl:.2});
  for(const[x,z,s]of[[30,-108,2.4],[10,-105,2],[-6,-105.6,2.4],[41.6,-114,2]])decal('blood',x,z,s,s,x,z<-112?-4.2:-6)}
