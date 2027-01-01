// =====================================================================
//  ŞƏHƏR MƏRKƏZİ — metro tunelindən girilən sərbəst ərazi (missiya yoxdur)
//  Model: "City" — Voxelatio (CC BY 4.0). Ərazi x>300-dədir, öz keçid xəritəsi var.
// =====================================================================
const CT={on:false,m:[],lamps:[],nav:null,old:null,j:null,t:null};
const CTP={in:[-19.5,-105.5],out:[348.6,131],end:[[455.4,-148.6,22,0],[309.4,-58.8,0,22],[570.4,-58.8,0,22],[570.4,51.5,0,30],[352.4,148.8,26,0],[455.4,148.8,22,0]]};

// ---------- yer və keçid xəritəsi ----------
const ctSide=(x,z)=>{const j=CT.j,i=(x-j.x0)/j.c|0,k=(z-j.z0)/j.c|0;return i>=0&&k>=0&&i<j.gx&&k<j.gz&&CT.gy[k*j.gx+i>>3]>>(7-(k*j.gx+i&7))&1};
{const f=groundY;groundY=function(x,z,y){return x>200&&z>-200?CT.j&&ctSide(x,z)?.15:0:f(x,z,y)}}
function ctNav(){const w=378,nb=430,N={x0:CT.j.x0,z0:CT.j.z0,cs:.7,w,h:484,walk:new Uint8Array(w*484),cost:new Uint8Array(w*484),lk:new Map()};const o={...NAV},B=NB;Object.assign(NAV,N);NB=nb;
  for(let k=0;k<NB;k++)for(let i=0;i<w;i++){const x=N.x0+(i+.5)*.7,z=N.z0+(k+.5)*.7;navCell(k*w+i,x,z,groundY(x,z))}
  // yalnız küçədən çatılan yer açıq qalır
  const W=N.walk,S=new Uint8Array(w*NB),q=[navB(455.4,-20)];S[q[0]]=1;while(q.length){const i=q.pop();for(const d of[1,-1,w,-w]){const j=i+d;if(j>=0&&j<w*NB&&W[j]&&!S[j]){S[j]=1;q.push(j)}}}for(let j=0;j<w*NB;j++)if(!S[j])W[j]=0;Object.assign(NAV,o);NB=B;return N}
function ctSet(on){on=!!on&&!!CT.j;if(on===CT.on)return;NAV.go=null;if(CT.on){Object.assign(NAV,CT.old);NB=CT.old.nb;CT.on=false;buildNav()}else{const N=CT.nav??=ctNav();CT.old={x0:NAV.x0,z0:NAV.z0,cs:NAV.cs,w:NAV.w,h:NAV.h,walk:NAV.walk,cost:NAV.cost,lk:NAV.lk,nb:NB};Object.assign(NAV,N);NB=430;CT.on=true}
  {const i=MNM.img;MNM.img=CT.mi||{};CT.mi=i}/* hər ərazinin xəritə şəkli saxlanır */if(CT.g)CT.g.visible=on;ctVis();for(const l of LIGHTS)if(l.ct)l.off=!on||!l.lit}
// hansı xəritədəyik: false — əsas (İçərişəhər də daxil), 't' — mərkəz
const ctAt=()=>CT.on?'t':false;
{const f=buildNav;buildNav=function(){if(!CT.on)f()}}
{const f=cityEv;cityEv=function(p,E){if(!CT.on)f(p,E)}}
{const f=zoneName;zoneName=()=>CT.on?'Şəhər mərkəzi':f()}
{const f=mapBig;mapBig=function(){const c=$('bmc'),e=c.parentNode,d=Math.min(2,devicePixelRatio||1),w=e.clientWidth,h=e.clientHeight,X=NAV.w*NAV.cs,Y=NB*NAV.cs,s=Math.min(w/Y,h/X);c.width=Y*s*d;c.height=X*s*d;c.style.width=Y*s+'px';c.style.height=X*s+'px';drawMap(c.getContext('2d'),c.width,c.height,s*d,NAV.x0+X/2,NAV.z0+Y/2,Math.PI/2,d*clamp(s/1.9,CT.on?.85:.8,1.5),!CT.on);$('mpo').textContent=$('obj').textContent;$('mpz').textContent=zoneName()}}

// ---------- görünüş ----------
{const f=loadPhotos;loadPhotos=async function(){await f();if($('d-town'))CT.j=djson('town')}}
// Səth teksturaları: əsl beton, suvaq, asfalt və metal şəkillərinin üstündə pəncərə, eyvan və vitrinlər çəkilir (rəng + şüşə maskası).
// Qatlar: 0 asfalt, 1 səki, 2 dam, 3 metal, 4 suvaq, 5 beton, 6 kərpic, 7–10 fasadlar, 11–13 vitrinlər, 14 tək pəncərələr
function ctTex(){const S=WEAK||TXZ.on||!TOUCH&&Q.tex<1024?512:1024,N=15,D=new Uint8Array(S*S*4*N),mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.scale(S/1024,S/1024);return g},g=mk(),m=mk();let sd=9;
  const R=(a=0,b=1)=>a+(b-a)*((sd=sd*16807%2147483647)/2147483647),r=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},gl=(x,y,w,h,v=255)=>{m.fillStyle=`rgb(${v},${v},${v})`;m.fillRect(x,y,w,h)},lg=(x,y,x1,y1,...c)=>{const q=g.createLinearGradient(x,y,x1,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q},
   ph=(k,t=1,f='')=>{const im=PHO[k];if(im&&im.width&&(im instanceof HTMLImageElement||im instanceof HTMLCanvasElement)){g.filter=f||'none';for(let i=0;i<t;i++)for(let j=0;j<t;j++)g.drawImage(im,i*1024/t,j*1024/t,1024/t+1,1024/t+1);g.filter='none'}else r('#8a8780',0,0,1024,1024)},
   sh=(x,y,w,h,a,b=10)=>{g.fillStyle=lg(0,y,0,y+h,`rgba(0,0,0,${a})`,'rgba(0,0,0,0)');g.fillRect(x-b,y,w+b*2,h)},
   // pəncərə: oyuq kölgəsi, çərçivə, şüşədə səma əksi, pərdə
   win=(x,y,w,h,n=2,fr='#cfcac0',o={})=>{r('rgba(0,0,0,.55)',x-7,y-9,w+14,h+13);r(fr,x,y,w,h);const e=o.e||9,cw=(w-e*(n+1))/n,tp=o.tp?h*.26:0;for(let i=0;i<n;i++)for(const[a,b]of tp?[[0,tp],[tp+e,h-tp-e]]:[[0,h]]){const X=x+e+i*(cw+e),Y=y+e+a,H=b-(tp&&!a?e:e*2)+(tp&&a?0:0);if(H<4)continue;const k=R(.7,1.15);g.fillStyle=lg(X,Y,X+cw*.4,Y+H,`rgb(${70*k|0},${82*k|0},${92*k|0})`,`rgb(${26*k|0},${33*k|0},${39*k|0})`,`rgb(${15*k|0},${19*k|0},${23*k|0})`);g.fillRect(X,Y,cw,H);gl(X,Y,cw,H);
      if(R()<.5){const cH=H*R(.35,1),c=['#8d8576','#6f6a62','#7d5f52','#9a958a'][R(0,4)|0],cw2=cw*R(.35,1);g.globalAlpha=.62;r(c,X,Y,cw2,cH);g.globalAlpha=.25;for(let q=4;q<cw2;q+=11)r('#000',X+q,Y,4,cH);g.globalAlpha=1}
      if(R()<.16){r('rgba(3,4,5,.9)',X+cw*.2,Y+H*.15,cw*.6,H*.6);gl(X+cw*.2,Y+H*.15,cw*.6,H*.6,60);g.strokeStyle='rgba(190,205,210,.5)';g.lineWidth=2;g.beginPath();for(let q=0;q<6;q++){g.moveTo(X+cw*.5,Y+H*.4);g.lineTo(X+R(0,cw),Y+R(0,H))}g.stroke()}
      g.fillStyle='rgba(200,215,225,.10)';g.beginPath();g.moveTo(X+cw*.15,Y);g.lineTo(X+cw*.5,Y);g.lineTo(X+cw*.1,Y+H);g.lineTo(X,Y+H);g.lineTo(X,Y+H*.4);g.fill()}
     r('rgba(0,0,0,.4)',x,y,w,7);r('rgba(0,0,0,.25)',x,y,6,h);if(!o.ns){r('#a39e94',x-16,y+h,w+32,13);r('rgba(255,255,255,.18)',x-16,y+h,w+32,3);sh(x-16,y+h+13,w+32,34,.42,0);for(let i=0;i<4;i++){const X=x+R(0,w);g.fillStyle=lg(0,y+h+13,0,y+h+R(90,210),'rgba(30,26,20,.32)','rgba(30,26,20,0)');g.fillRect(X,y+h+13,R(4,12),200)}}},
   ac=(x,y)=>{r('rgba(0,0,0,.45)',x+6,y+8,118,82);r('#b9b8b2',x,y,118,78);g.fillStyle='#4c4f50';g.beginPath();g.arc(x+44,y+39,31,0,7);g.fill();g.strokeStyle='#9b9d9b';g.lineWidth=3;for(let i=6;i<32;i+=8){g.beginPath();g.arc(x+44,y+39,i,0,7);g.stroke()}for(let i=0;i<6;i++)r('#7d7f7d',x+84,y+12+i*10,26,4);g.fillStyle=lg(0,y+78,0,y+190,'rgba(70,42,20,.5)','rgba(70,42,20,0)');g.fillRect(x+20,y+78,10,112)},
   brick=(c0,h=34,w=102)=>{r('#6e6961',0,0,1024,1024);for(let y=0,i=0;y<1024;y+=h,i++)for(let x=(i&1?-w/2:0);x<1024;x+=w){const k=R(.78,1.16);sd=(sd*7+i*13+1)%2147483647;r(`rgb(${c0[0]*k|0},${c0[1]*k|0},${c0[2]*k|0})`,x+3,y+3,w-6,h-6);r('rgba(255,255,255,.08)',x+3,y+3,w-6,3);r('rgba(0,0,0,.2)',x+3,y+h-7,w-6,4)}},
   dirt=(n,a=.2)=>{for(let i=0;i<n;i++){const x=R(0,1024),y=R(0,1024),q=R(30,150),c=g.createRadialGradient(x,y,0,x,y,q);c.addColorStop(0,`rgba(34,29,22,${a*R(.4,1)})`);c.addColorStop(1,'rgba(34,29,22,0)');g.fillStyle=c;g.fillRect(x-q,y-q,q*2,q*2)}},
   shop=(x,nm,bg,fc,t)=>{// bir vitrin: 512×1024 = 3,4×4,1 m
     r(lg(0,150,0,1024,'#3a3936','#2c2b29'),x,150,512,874);r('#4b4843',x,150,20,874);r('#4b4843',x+492,150,20,874);
     if(t===0||t===3){// dəmir jalüz
       for(let y=270;y<1000;y+=20){r('#7c7d7a',x+34,y,444,13);r('#a3a49f',x+34,y,444,3);r('#3b3c3b',x+34,y+13,444,7)}r('#55564f',x+34,985,444,18);r('#2a2a28',x+226,960,60,16);
       g.save();g.beginPath();g.rect(x+34,270,444,730);g.clip();for(let i=0;i<5;i++){g.fillStyle=lg(0,270,0,1000,'rgba(96,54,26,0)','rgba(96,54,26,.55)');g.fillRect(x+R(34,440),270,R(12,60),730)}if(t===3){g.font='700 120px SMFont,sans-serif';g.fillStyle='rgba(170,30,26,.75)';g.textAlign='center';g.save();g.translate(x+256,690);g.rotate(-.09);g.fillText('BAĞLIDIR',0,0,420);g.restore()}g.restore()}
     else{const dw=t===1?300:200;win(x+34,300,dw,560,t===1?2:1,'#59544c',{ns:1,e:12});r('#6a655c',x+34,866,dw,134);r('rgba(255,255,255,.07)',x+34,866,dw,6);const X=x+34+dw+22,W=512-34-dw-22-34;win(X,300,W,700,1,'#474239',{ns:1,e:13,tp:1});r('#b7b1a4',X+W-30,640,8,70);
       g.fillStyle='rgba(214,205,186,.8)';for(let i=0;i<3;i++){g.save();g.translate(x+60+R(0,dw-80),420+R(0,300));g.rotate(R(-.12,.12));g.fillRect(0,0,46,62);g.fillStyle='rgba(60,54,46,.7)';for(let q=0;q<5;q++)g.fillRect(6,10+q*10,R(18,34),3);g.restore();g.fillStyle='rgba(214,205,186,.8)'}}
     // lövhə və markiz
     r('rgba(0,0,0,.5)',x+14,172,484,100);r(bg,x+14,160,484,96);r('rgba(255,255,255,.12)',x+14,160,484,5);r('rgba(0,0,0,.25)',x+14,246,484,10);g.font='700 74px SMFont,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fc;g.fillText(nm,x+256,212,440);g.fillStyle='rgba(30,24,16,.28)';for(let i=0;i<5;i++)g.fillRect(x+R(14,480),160,R(3,16),96);sh(x+14,256,484,60,.5,0);r('rgba(18,15,11,.35)',x,975,512,49)},
   cor=()=>{ph('conc-c',1,'brightness(.92)');r('#8d887e',0,0,1024,60);r('rgba(255,255,255,.14)',0,0,1024,6);sh(0,60,1024,70,.5,0)};
  // suvaq: foto-ləkələr yumşaldılır ki, təkrarlanan naxış gözə dəyməsin
  const pl=(a=.55)=>{ph('plast-c');g.globalAlpha=1-a;r('#a39d92',0,0,1024,1024);g.globalAlpha=1};
  const L=[()=>ph('asph-c'),()=>ph('pave-c'),()=>{ph('conc-c',1,'brightness(.62) saturate(.6)');for(let i=0;i<4;i++){r('rgba(12,12,12,.5)',0,i*256,1024,9);r('rgba(255,255,255,.07)',0,i*256+9,1024,4)}for(let i=0;i<5e3;i++)r(R()<.5?'rgba(190,188,180,.35)':'rgba(8,8,8,.4)',R(0,1024),R(0,1024),4,4);dirt(14,.45)},
   ()=>{ph('metl-c',1,'brightness(1.1)');for(let x=0;x<1024;x+=64){r('rgba(0,0,0,.42)',x,0,14,1024);r('rgba(255,255,255,.16)',x+18,0,14,1024)}for(let i=0;i<26;i++){g.fillStyle=lg(0,0,0,600,'rgba(104,54,24,.6)','rgba(104,54,24,0)');const y=R(0,1024);g.save();g.translate(R(0,1024),y);g.fillRect(0,0,R(8,50),600);g.restore()}for(const y of[0,512])r('rgba(0,0,0,.4)',0,y,1024,8)},
   ()=>{pl(.42);dirt(5,.12)},()=>{ph('conc-c');for(const k of[0,512]){r('rgba(0,0,0,.35)',k,0,7,1024);r('rgba(0,0,0,.35)',0,k,1024,7);r('rgba(255,255,255,.12)',k+7,0,3,1024);r('rgba(255,255,255,.12)',0,k+7,1024,3)}},()=>{brick([146,122,108]);dirt(10)},
   // 7: panel bina
   ()=>{ph('conc-c');dirt(8);for(const y of[0,512]){for(const x of[0,512]){r('rgba(0,0,0,.42)',x,y,8,512);r('rgba(255,255,255,.12)',x+8,y,3,512);win(x+(y?120:96),y+110,x?210:270,250,x?2:3,x===y?'#d2cec4':'#6f5f4e',{tp:x!==y})}r('rgba(0,0,0,.42)',0,y,1024,9);r('rgba(255,255,255,.12)',0,y+9,1024,3)}ac(884,150);ac(392,690)},
   // 8: eyvanlı yaşayış binası
   ()=>{pl(.3);dirt(8);for(const y of[0,512]){win(620,y+90,250,270,2,'#d8d4ca',{tp:1});r('rgba(0,0,0,.72)',46,y+60,470,330);win(80,y+78,150,300,1,'#b9b3a6',{ns:1,tp:1});win(252,y+78,230,212,2,'#b9b3a6',{ns:1});g.fillStyle=lg(0,y+60,0,y+200,'rgba(0,0,0,.7)','rgba(0,0,0,0)');g.fillRect(46,y+60,470,140);
      r('#9d978b',30,y+290,502,120);r('rgba(255,255,255,.16)',30,y+290,502,7);if(y)for(let x=40;x<520;x+=26){r('rgba(0,0,0,.4)',x,y+306,7,92)}else{r('#7f857f',30,y+300,502,106);for(let x=30;x<532;x+=126)r('rgba(0,0,0,.35)',x,y+300,6,106)}r('#77726a',22,y+410,518,22);sh(22,y+432,518,66,.6,0);for(let i=0;i<4;i++)r(['#a34d42','#cfcabd','#4d6480','#8f8a55'][i],96+i*92,y+232+(i&1)*8,R(34,60),58)}ac(884,640)},
   // 9: daş ev, hündür pəncərə
   ()=>{pl(.3);for(let y=0;y<1024;y+=128){r('rgba(0,0,0,.20)',0,y,1024,5);r('rgba(255,255,255,.12)',0,y+5,1024,3);for(let x=(y/128&1)*85;x<1024;x+=170)r('rgba(0,0,0,.16)',x,y,4,128)}dirt(8);for(const y of[0,512]){for(const x of[96,608]){r('#b5afa1',x-34,y+58,388,34);r('rgba(255,255,255,.25)',x-34,y+58,388,6);sh(x-34,y+92,388,26,.5,0);r('#a8a294',x-22,y+92,364,320);win(x,y+106,320,290,2,x>500===!!y?'#e2ded4':'#5a4334',{tp:1})}r('#a9a396',0,y+470,1024,30);r('rgba(255,255,255,.2)',0,y+470,1024,5);sh(0,y+500,1024,12,.5,0)}},
   // 10: lent pəncərəli ofis
   ()=>{ph('conc-c',1,'brightness(.9)');dirt(6);for(const y of[0,512]){win(0,y+96,1024,280,8,'#8e9496',{ns:1,e:10});r('#8b877d',0,y+376,1024,26);r('rgba(255,255,255,.2)',0,y+376,1024,5);sh(0,y+402,1024,50,.5,0);for(const x of[0,512]){r('#979287',x,y,44,512);r('rgba(0,0,0,.4)',x+44,y,9,512);r('rgba(255,255,255,.14)',x,y,4,512);m.fillStyle='#000';m.fillRect(x,y,44,512)}}},
   ()=>{cor();shop(0,'MARKET','#1f5a3a','#efe9da',1);shop(512,'APTEK','#e2ded2','#1d6b3f',2)},()=>{cor();shop(0,'GEYİM','#6e2027','#efe3cf',0);shop(512,'KAFE','#3a2c20','#e7b45c',1)},()=>{cor();shop(0,'TELEFON','#1d3f66','#f0efe8',2);shop(512,'ÇÖRƏK','#a8752a','#2a1a0c',3)},
   ()=>{r('#8d887e',0,0,1024,1024);[[0,0,2,'#d2cec4',1],[512,0,2,'#6b5848',0],[0,512,3,'#c4c0b6',0],[512,512,1,'#7b8182',1]].forEach(([x,y,n,c,tp])=>win(x+3,y+3,506,506,n,c,{ns:1,e:22,tp}))}];
  L.forEach((f,i)=>{m.fillStyle='#000';m.fillRect(0,0,1024,1024);f();const a=g.getImageData(0,0,S,S).data,b=m.getImageData(0,0,S,S).data;for(let y=0;y<S;y++){let o=(i*S+S-1-y)*S*4,k=y*S*4;for(let x=0;x<S;x++,o+=4,k+=4){D[o]=a[k];D[o+1]=a[k+1];D[o+2]=a[k+2];D[o+3]=b[k]}}});
  const t=new THREE.DataArrayTexture(D,S,S,N);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=WEAK?2:Q.aniso;t.needsUpdate=true;t.onUpdate=()=>{t.image={width:S,height:S,depth:N,data:null};t.onUpdate=null};return t}
CT.u={value:0};
function ctMat(){const m=new THREE.MeshStandardMaterial({roughness:.88,metalness:0,side:THREE.DoubleSide}),ar=CT.tx=ctTex(),bp=!WEAK;
  // rənglər: krem, qum, açıq boz, bej, solğun yaşıl, solğun mavi, gil, tünd boz, ağımtıl, sarımtıl | kərpic, dam pası, dam boz, dam yaşıl, avadanlıq
  const PL=[0xd8c9a8,0xc4ad88,0xbab9b4,0xcab9a4,0xa9b5a0,0xa5b1b9,0xb98d74,0x8f8f8d,0xd6d3cb,0xcfb985,0xb4543e,0x9c5a40,0x9a9d9c,0x74857a,0xa8a9a6,0xffffff].map(h=>new THREE.Color(h));
  m.onBeforeCompile=s=>{s.uniforms.uNz=U.noise;s.uniforms.uAr={value:ar};s.uniforms.uPl={value:PL};s.uniforms.uDy=CT.u;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float lay;uniform vec3 uPl[16];varying vec3 vPw,vNw,vCl;varying vec3 vFa;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float t=floor(lay/16.+.01),p=lay-t*16.;vPw=position;vNw=normal;vCl=t<1.5?vec3(1.):t<2.5?vec3(.86)+p*.05:uPl[int(p+.5)];vFa=vec3(uv,t+(t<.5?p*.1:t>13.5?p*.1:0.));if(t>13.5)vCl=vec3(1.);}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vPw,vNw,vCl;varying vec3 vFa;uniform sampler2D uNz;uniform float uDy;uniform mediump sampler2DArray uAr;float cGl=0.,cWn=0.,cWt=0.;vec2 cBp=vec2(0.);float cH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}`).replace('#include <map_fragment>',`{
      float T=floor(vFa.z+.05),pp=floor((vFa.z-T)*10.+.5);vec3 N=normalize(vNw);bool up=abs(N.y)>.5;vec3 tx=up?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x));vec2 w=vec2(dot(vPw,tx),up?vPw.z:vPw.y),uv=w,dx,dy;float l=T,k=1.;
      if(T>6.5){vec2 q=vFa.xy;float ns=1.;if(T<13.5){q*=6.;if(dot(N,vPw-cameraPosition)>0.)q.x=-q.x;/* arxa üzdə yazı tərs düşməsin */}dx=dFdx(q);dy=dFdy(q);uv=q;
        if(T<10.5&&q.y<0.){l=11.+floor(cH(vec2(floor(q.x),floor(dot(vPw,N)*.5)))*2.99);uv.y=1.+q.y/.66;dx.y/=.66;dy.y/=.66;}else if(T>10.5&&T<13.5)l=11.+floor(cH(vec2(floor(q.x),floor(dot(vPw,N)*.5)))*2.99);
        else if(T>13.5){vec2 c=vec2(mod(pp,2.),1.-floor(pp*.5));uv=(clamp(q,.012,.988)+c)*.5;dx*=.5;dy*=.5;}}
      else{k=T<.5?.27:T<1.5?.42:T<2.5?.16:T<3.5?.25:T<4.5?.3:T<5.5?.22:.38;uv=w*k;dx=dFdx(uv);dy=dFdy(uv);}
      vec4 t=${WEAK?'T<6.5?texture(uAr,vec3(uv,l)):':''}textureGrad(uAr,vec3(uv,l),dx,dy);cGl=t.a*step(6.5,T);
      ${bp?`{float e=1.4/float(textureSize(uAr,0).x),h=dot(t.rgb,vec3(.33)),fd=1.-smoothstep(.0,.02,max(length(dx),length(dy)));if(fd>.01&&cGl<.5){float hx=dot(textureGrad(uAr,vec3(uv+vec2(e,0.),l),dx,dy).rgb,vec3(.33)),hy=dot(textureGrad(uAr,vec3(uv+vec2(0.,e),l),dx,dy).rgb,vec3(.33));cBp=vec2(hx-h,hy-h)*fd;}}`:''}
      float n1=texture2D(uNz,w*.045).r,n2=texture2D(uNz,w*.31+n1*.2).g,n3=${WEAK?'.5':'texture2D(uNz,w*1.9).b'};
      vec3 tc=l>10.5?mix(vec3(1.),vCl,.25):vCl;diffuseColor.rgb*=t.rgb*mix(tc,vec3(1.),cGl);
      diffuseColor.rgb*=mix((.80+n1*.36)*(.86+n2*.28),1.,cGl)*(T<1.5?1.:.95+n3*.1);
      if(!up){// divarın ətəyində kir, yuxarıdan axan ləkə
        float st=${WEAK?'n2*.5+n1*.4':'texture2D(uNz,vec2(w.x*.23,w.y*.018)).g'};diffuseColor.rgb*=mix(1.,mix(.52,1.,smoothstep(.0,1.7,vPw.y-n2*1.1)),1.-cGl*.6);diffuseColor.rgb*=1.-smoothstep(.52,.85,st)*.30*(1.-cGl);}
      if(T<.5){// yol: zolaqlar, yamaqlar, çatlar
        diffuseColor.rgb*=mix(1.,.72,smoothstep(.55,.6,n1));vec2 q=vFa.xy;float a=max(fwidth(q.x),1e-4),b=max(fwidth(q.y),1e-4),ln=0.,x=q.x,y=fract(q.y);
        if(pp>1.5){float d=min(abs(x-.375),abs(x-.71))-.0085;d=min(abs(fract(x)-.375),abs(fract(x)-.71))-.0085;float ds=pp<2.5?max(step(.37,y)*step(y,.80),step(.88,y)):step(.18,y)*step(y,.32);ln=(1.-smoothstep(-a,a,d))*ds;if(pp<2.5)ln=max(ln,1.-smoothstep(-b,b,abs(y-.205)-.012));}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.38),ln*smoothstep(.28,.5,n2+.12)*.85);cWt=smoothstep(.60,.70,n1);}
      else if(T<1.5)cWt=smoothstep(.64,.72,n1)*.8;
      diffuseColor.rgb*=1.-cWt*.38;
      // gecə bəzi mənzillərdə işıq qalıb
      if(T>6.5&&l<10.5||T>13.5){vec2 c=T>13.5?floor(vPw.xz*.5)+floor(vPw.y/3.):floor(uv*2.)+floor(dot(vPw,N)*.3);cWn=cGl*step(.93,cH(c))*(1.-uDy)*step(4.,vPw.y);}}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.90,.10,cGl);roughnessFactor=mix(roughnessFactor,.14,cWt);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${bp?'{vec3 N=normalize(vNw);bool up=abs(N.y)>.5;vec3 tx=up?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x)),ty=up?vec3(0.,0.,1.):vec3(0.,1.,0.);vec3 dn=(viewMatrix*vec4(tx*cBp.x+ty*cBp.y,0.)).xyz;normal=normalize(normal-dn*3.2*(1.-cWt));}':''}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.1,.62,.26)*cWn*(.35+diffuseColor.rgb*2.);')};
  m.customProgramCacheKey=()=>'town2'+(bp?1:0);return m}
function ctBuild(){const j=CT.j,g=CT.g=new THREE.Group();scene.add(g);g.visible=false;const b=b64buf(j.bin),N=j.nv;let o=0;const t=(T,n)=>{const a=new T(b,o,n);o+=n*T.BYTES_PER_ELEMENT;return a},px=[t(Uint16Array,N),t(Uint16Array,N),t(Uint16Array,N)],uv=[t(Int16Array,N),t(Int16Array,N)],nn=[t(Int8Array,N),t(Int8Array,N),t(Int8Array,N)],ly=t(Uint8Array,N);if(o%2)o++;const ix=new Uint16Array(b.slice(o,o+j.ni*2)),MT=ctMat();
  for(const[v0,vn,i0,ic]of j.ch){const p=new Float32Array(vn*3),u=new Float32Array(vn*2),n=new Int8Array(vn*3);for(let i=0;i<vn;i++){for(let k=0;k<3;k++){p[i*3+k]=j.lo[k]+px[k][v0+i]/65535*(j.hi[k]-j.lo[k]);n[i*3+k]=nn[k][v0+i]}u[i*2]=uv[0][v0+i]/6000;u[i*2+1]=uv[1][v0+i]/6000}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(p,3));e.setAttribute('uv',new THREE.BufferAttribute(u,2));e.setAttribute('normal',new THREE.BufferAttribute(n,3,true));e.setAttribute('lay',new THREE.BufferAttribute(ly.slice(v0,v0+vn),1));e.setIndex(new THREE.BufferAttribute(ix.slice(i0,i0+ic),1));e.computeBoundingSphere();const m=new THREE.Mesh(e,MT);m.receiveShadow=true;m.visible=false;g.add(m);CT.m.push(m)}
  ctProps(g);ctCars();j.bin=null}
// qutu maşınların yerində oyunun öz maşınları durur (yerlər modeldən götürülüb)
function ctCars(){let sd=5,nb=0;const R=()=>(sd=sd*16807%2147483647)/2147483647,K=['cor','zaz','scl','cor','a20','shv','zaz','cor','rst','gcl'],PC=[0xb9bcc0,0x2c4a66,0x6e2420,0xa6a49e,0x46583c,0x191b1f,0x8a8f94,0x7d6a45,0x35507a,0x9c9d99];
  (CT.j.car||[]).forEach(([t,x,z,v],i)=>{const k=t===1?['shv','zil','bus'][nb++%3]:t===2?'shv':K[i*7%10],f=R()<.5?Math.PI:0,b=t===0&&R()<.1;auto(k,x+(R()-.5)*.25,z+(R()-.5)*.25,(v?HPI:0)+f+(R()-.5)*(t===1?.02:.09),k==='bus'?0xffffff:PC[R()*10|0],b?{burnt:1}:{})})}
function ctVis(){icVis();CT.u.value=SH.day;if(ALV.hl)ALV.hl.visible=!CT.on;const c=cam.position,D=Q.cull*(AD.k>2?.8:1.15);for(const m of CT.m){const s=m.geometry.boundingSphere;m.visible=CT.on&&Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<D}}
{const f=cullChunks;cullChunks=function(){f();ctVis()}}
// küçə lampaları: dirək, qol, başlıq (nüsxələnən tor); işıqlar elektrik missiyasında yanır
const CTL=(()=>{const L=[],row=(x0,z0,x1,z1,ry,n)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;L.push([lerp(x0,x1,t),lerp(z0,z1,t),ry])}};row(344.2,130,344.2,-30,0,7);row(361.0,117,361.0,-20,Math.PI,6);row(447.0,130,447.0,-34,0,7);row(463.8,117,463.8,70,Math.PI,2);row(463.8,15,463.8,-32,Math.PI,2);row(447.0,-84,447.0,-138,0,3);row(463.8,-96,463.8,-126,Math.PI,2);row(322,-67.4,430,-67.4,-Math.PI/2,5);row(376,-50.4,436,-50.4,Math.PI/2,3);row(478,-67.4,560,-67.4,-Math.PI/2,4);row(490,-50.4,548,-50.4,Math.PI/2,3);row(478,39.8,560,39.8,-Math.PI/2,4);row(492,63.4,550,63.4,Math.PI/2,3);return L})();
{const f=solidFix;solidFix=function(){f();if(!CT.j)return;const j=CT.j;CT.gy=new Uint8Array(b64buf(j.gy));for(const[x,z,w,d,h]of j.col)collide(x,z,w,d,-.2,h,0,h<3?{see:1}:{});
  CTL.forEach(([x,z,ry],i)=>{collide(x,z,.3,.3,0,6,0,{see:1});const lx=x+Math.cos(ry)*1.75,lz=z-Math.sin(ry)*1.75,l=light(lx,6.1,lz,0xffa858,44,18,{halo:1.4,fl:i%7===3?.5:0});l.ct=1;l.dyn=1;l.lit=i%5!==2;l.off=true;CT.lamps.push(l)});
  for(const[x,z,w,d]of CTP.end)collide(x,z,w||.5,d||.5,-.2,3.6)}}
function ctProps(g){const inst=(geo,mat,L)=>{const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((M,i)=>m.setMatrixAt(i,M));m.receiveShadow=true;g.add(m);(CT.im2??=[]).push(m);return m},st=new THREE.MeshStandardMaterial({color:0x3c4144,roughness:.6,metalness:.5}),cn=new THREE.MeshStandardMaterial({map:MAT.con.map,normalMap:MAT.con.normalMap,color:0x9a968e,roughness:.92}),A=(x,y,z,ry,lx,ly,rz=0)=>TR(x,0,z,ry).multiply(TR(lx,ly,0,0,0,rz));
  inst(new THREE.CylinderGeometry(.06,.1,6.4,8),st,CTL.map(([x,z,r])=>A(x,0,z,r,0,3.2)));inst(new THREE.CylinderGeometry(.035,.05,1.75,6),st,CTL.map(([x,z,r])=>A(x,0,z,r,.85,6.42,-1.4)));CT.hd=inst(new THREE.BoxGeometry(.62,.09,.24),new THREE.MeshBasicMaterial(),CTL.map(([x,z,r])=>A(x,0,z,r,1.75,6.5)));CTL.forEach((_,i)=>CT.hd.setColorAt(i,_c.setRGB(...(i%5!==2?[5,2.9,1.2]:[.03,.03,.035]))));
  // karantin divarı: yolların ucundakı beton lövhələr
  const T=[];for(const[x,z,w,d]of CTP.end){const n=Math.round((w||d)/1.55);for(let i=0;i<n;i++){const u=(i+.5-n/2)*1.55,s=Math.sin(i*12.9+x)*.03;T.push(TR(x+(w?u:s*2),1.7,z+(w?s*2:u),(w?0:Math.PI/2)+s,s,s*.6))}}inst(new THREE.RoundedBoxGeometry(1.5,3.4,.34,1,.04),cn,T);inst(new THREE.RoundedBoxGeometry(1.5,.5,1.1,1,.06),cn,T.map(m=>m.clone().multiply(TR(0,-1.45,0))));
}
{const f=buildHeli;buildHeli=function(){if(CT.j)ctBuild();f()}}

// ---------- keçid: metro ↔ şəhər ----------
const ctFree=()=>!SH.on&&!G.wave&&!G.tour&&!G.boarding&&G.ev.radio===undefined&&!bossOn();
// yükləmədə: mərkəzin və İçərişəhərin teksturası, həndəsəsi və yol xəritəsi videoçipə əvvəlcədən ötürülür ki, ilk girişdə kadr donmasın
function ctWarm(){if(!CT.g||LITE)return;if(CT.j)CT.nav??=ctNav();if(CT.tx)renderer.initTexture(CT.tx);const L=[...CT.m,...(CT.im2||[]),...IC.m,...BT.H.filter(h=>h.L[0].userData.ich||!h.L[0].userData.k).map(h=>h.a)],s=L.map(m=>[m.visible,m.frustumCulled]),g=CT.g.visible;for(const m of L){m.visible=true;m.frustumCulled=false}CT.g.visible=true;
  try{G.frame++;draw(.016)}finally{L.forEach((m,i)=>{m.visible=s[i][0];m.frustumCulled=s[i][1]});CT.g.visible=g}}
// mini-xəritənin böyük şəkilləri (İçərişəhər planı, mərkəz) yükləmədə çəkilir: əvvəl İçərişəhər planı xəstəxana həyətində, oyunun ortasında çəkilirdi
function mapWarm(){const g=$('mmc').getContext('2d'),d=L=>{const m=mapImg(L);if(m)g.drawImage(m.c,0,0)};if(IC.R)d(-1);if(CT.j&&!LITE){ctSet(true);d(0);ctSet(false)}g.clearRect(0,0,1e4,1e4)}
function ctTo(on){while(Z.length)recycle(Z[0],0);director.q=0;ctSet(on);const[x,z]=on?CTP.out:CTP.in,y=groundY(x,z,on?0:-5);P.p.set(x,y,z);P.v.set(0,0,0);P.yaw=on?0:-Math.PI/2;P.pit=0;
  M.forEach((m,i)=>{const q=snapNav(x+(on?i-1:1.4+i*.5)*1.3,z+(on?1.6:(i-1)*.9),y);m.p.set(q[0],groundY(q[0],q[1],y),q[1]);m.v.set(0,0,0);m.act=null;m.at=0;m.tz=null;m.stk=0;m.yaw=m.aimY=P.yaw+Math.PI});
  FLOW.compute(x,z,75,y);G.cmd=null;G.safe=G.time+3;HUD.dirty=1;cullChunks();if(on){HUD.zone('Şəhər mərkəzi');ambient(338,470,-66,112,14,'n,n,n,n,n,crw');for(let i=Z.length-1;i>=0;i--)if(Z[i].p.distanceTo(P.p)<14)recycle(Z[i],i)}else HUD.zone('Metro stansiyası')}
function ctGo(on){if(CT.t||P.down)return;CT.t={on,t:0};$('fade').classList.add('on')}
{const f=interactables;interactables=function(){const L=f();if(L||CT.t||P.drv||P.down)return L;const D=p=>Math.hypot(P.p.x-p[0],P.p.z-p[1]);if(CT.on)return D(CTP.out)<2.6?[1,'Tunellə metroya qayıt',()=>ctGo(false)]:null;if(P.p.y>=-3||!ctFree())return null;return CT.j&&D(CTP.in)<2.6?[1,'Tunellə şəhər mərkəzinə keç',()=>ctGo(true)]:null}}
// şəhərdə əsas missiya gözləyir, tapşırıq sətri və nişan qayıdış yolunu göstərir
{const f=updMission;updMission=function(dt){if(CT.t){CT.t.t+=dt;if(CT.t.t>1.3){const{on}=CT.t;CT.t=null;$('fade').classList.remove('on');if(!P.down)ctTo(on)}}if(!CT.on)return f(dt);G.tm+=dt}}
for(let i=1;i<5;i++){const s=STG[i],o=s.o,w=s.w;s.o=()=>CT.on?'Şəhər mərkəzini gəz və ya metroya qayıt':typeof o==='function'?o():o;s.w=()=>CT.on?[CTP.out[0],1.4,CTP.out[1]]:w()}
{const f=startAt;startAt=function(s){CT.t=null;ctSet(false);f(s)}}
{const f=toMenu;toMenu=function(){CT.t=null;ctSet(false);f()}}
