// =====================================================================
//  APTEK və 9 MƏRTƏBƏLİ YAŞAYIŞ BİNASI: hər mərtəbəyə pilləkənlə çıxılır, bütün mənzillərə girilir
// =====================================================================
const TB=[.12,3.6,6.5,9.4,12.3,15.2,18.1,21,23.9,26.8],TS={az0:-54.25,az1:-52.75,bz0:-52.55,bz1:-50.7};
const inTow=(x,z,y)=>x>-23.6&&x<-12.05&&z>-63.9&&z<-38.25||y>20&&x>=-12.05&&x<-10.8&&z>-44.45&&z<-41.3;
// pilləkən nisbəti: 0 aşağı mərtəbə, 1 yuxarı mərtəbə; -1 pilləkən deyil
function stR(x,z){if(x>-17.5||z>TS.bz1+.05||z<TS.az0-.05)return -1;if(x<=-21.5)return .5;const u=(-17.5-x)/4;return z<-52.65?u*.5:1-u*.5}
function towL(x,z,y=0){const r=stR(x,z);let b=0;for(let L=0;L<(r<0?9:8);L++)if((r<0?TB[L]:TB[L]+r*(TB[L+1]-TB[L]))<=y+.9)b=L;return b}
function towC(x,z,L){if(x>=-12.05)return TB[8]+.13;const r=stR(x,z);return r<0||L>7?TB[L]:TB[L]+r*(TB[L+1]-TB[L])}
const towY=(x,z,y)=>towC(x,z,towL(x,z,y));
// hansı mərtəbələr çəkilsin: -1 heç biri
function towVis(c){if(inTow(c.x,c.z,c.y))return towL(c.x,c.z,c.y-1.5);return c.y<8&&Math.hypot(c.x+12,c.z+51.2)<24?0:-1}
const SDOORS=[],TLT=[],SAFE_L=8;
// ---------- etiketlər: dərman qutuları, mənzil nömrələri, xalça ----------
const MEDB=[['ANALGİN','#e8eef2','#c22'],['PARASET','#f4f6f8','#1a66b0'],['ASPİRİN','#1f8a4c','#fff'],['VİTAMİN C','#f0a020','#fff'],['İBUFEN','#d43a5a','#fff'],['NURALGİN','#e8f0f4','#7a2a8a'],['SİTRAMON','#f6e9c8','#7a4a10'],['AKTİV KÖMÜR','#2a2c30','#e8e8e8'],['YOD','#5a2c12','#ffd9a0'],['MƏLHƏM','#eaf6ee','#1a7a44'],['BİNT','#f4f4f0','#c22'],['PLASTIR','#f0d9b8','#a03020'],['ŞPRİS','#e4eef6','#2050a0'],['ANTİBİOTİK','#ffffff','#b01818'],['DAMCI','#d8ecf8','#1868a8'],['QIZDIRMA','#fbe3da','#c0391b']];
function medAtlas(){return canvasTex(1024,1024,g=>{const R=(()=>{let s=77;return()=>(s=(s*16807)%2147483647)/2147483647})(),T=(t,x,y,z,w,c)=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';do{g.font=`700 ${z}px SMFont,"Arial Narrow",sans-serif`;z--}while(g.measureText(t).width>w&&z>8);g.fillText(t,x,y)};
  const C=(i,f)=>{g.save();g.translate(i%8*128,(i>>3)*128);g.beginPath();g.rect(0,0,128,128);g.clip();f();g.restore()};
  MEDB.forEach(([t,a,b],i)=>C(i,()=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;g.globalAlpha=.9;if(i%3===0)g.fillRect(0,0,128,26);else if(i%3===1){g.beginPath();g.moveTo(0,128);g.lineTo(0,96);g.lineTo(128,78);g.lineTo(128,128);g.fill()}else g.fillRect(0,0,16,128);g.globalAlpha=1;T(t,i%3===2?70:64,56,30,102,b);g.fillStyle='rgba(60,60,60,.55)';for(let k=0;k<3;k++)g.fillRect(i%3===2?26:20,74+k*7,60-k*13,3);g.fillStyle=i%3===1?a:b;g.fillRect(100,88,6,20);g.fillRect(93,95,20,6)}));
  for(let n=1;n<=18;n++)C(15+n,()=>{g.fillStyle='#1c2a4a';g.fillRect(0,0,128,128);g.strokeStyle='#d8c48a';g.lineWidth=6;g.strokeRect(7,7,114,114);T(''+n,64,68,92,96,'#f0e2b4')});
  for(let n=1;n<=9;n++)C(33+n,()=>{g.fillStyle='#8c8a80';g.fillRect(0,0,128,128);g.fillStyle='#7c1c16';g.beginPath();g.arc(64,52,46,0,7);g.fill();T(''+n,64,55,74,80,'#f2ead4');T('MƏRTƏBƏ',64,114,19,120,'#2a1c14')});
  C(43,()=>{g.fillStyle='#d8b21e';g.fillRect(0,0,128,128);T('LİFT',64,42,46,110,'#1a1408');T('İŞLƏMİR',64,88,36,112,'#1a1408')});C(44,()=>{g.fillStyle='#17407c';g.fillRect(0,0,128,128);T('GİRİŞ 1',64,46,38,112,'#fff');T('Mənzil 1–18',64,90,24,112,'#dfe8f4')});
  C(45,()=>{g.fillStyle='#0c5a34';g.fillRect(0,0,128,128);g.fillStyle='#eafff2';g.fillRect(50,18,28,92);g.fillRect(18,50,92,28)});C(46,()=>{g.fillStyle='#f0ece0';g.fillRect(0,0,128,128);T('QƏBUL',64,30,34,110,'#0c5a34');T('Resept tələb olunur',64,66,18,116,'#333');T('09:00 – 21:00',64,96,22,112,'#333')});
  C(47,()=>{for(let x=0;x<128;){const w=7+R()*11;g.fillStyle=['#6a2a20','#2a3a5a','#3a5a3a','#7a6a3a','#3a2a4a','#8a8478'][R()*6|0];g.fillRect(x,0,w-1,128);g.fillStyle='rgba(230,205,140,.75)';g.fillRect(x+1.5,18,w-4,3);g.fillRect(x+1.5,96,w-4,2);x+=w}});
  // 256 px-lik xanalar (cn 4): 12,13 xalça; 14 şəkil; 15 ağ
  const rug=(ox,a,b,c)=>{g.save();g.translate(ox,768);g.fillStyle=a;g.fillRect(0,0,256,256);g.strokeStyle=c;for(const[m,w]of[[8,6],[24,3],[34,8]]){g.lineWidth=w;g.strokeRect(m,m,256-2*m,256-2*m)}g.fillStyle=b;for(let k=0;k<3;k++){const y=70+k*58;for(let s=0;s<4;s++){g.fillStyle=[b,c,a,c][s];const r=46-s*11;g.beginPath();g.moveTo(128,y-r*.62);g.lineTo(128+r*1.5,y);g.lineTo(128,y+r*.62);g.lineTo(128-r*1.5,y);g.fill()}}for(let i=0;i<22;i++)for(const y of[16,240]){g.fillStyle=i%2?b:c;g.fillRect(12+i*11,y-3,6,6)}for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,230,200'},${R()*.12})`;g.fillRect(R()*256,R()*256,3,1)}g.restore()};rug(0,'#6e1a18','#1c2c4c','#d8b878');rug(256,'#22304a','#7a2a22','#cfc09a');
  g.save();g.translate(512,768);const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#c88a4a');q.addColorStop(.55,'#d8b88a');q.addColorStop(.56,'#2a4a5a');q.addColorStop(1,'#16303c');g.fillStyle=q;g.fillRect(0,0,256,256);g.fillStyle='#3a2a20';g.beginPath();g.moveTo(120,146);g.lineTo(126,70);g.lineTo(158,70);g.lineTo(166,146);g.fill();g.fillStyle='#4a3a2c';for(let i=0;i<9;i++)g.fillRect(6+i*28,122+(i*37%16),24,30);g.restore();g.fillStyle='#fff';g.fillRect(768,768,256,256)})}
function towMats(){MAT.med=new THREE.MeshStandardMaterial({map:medAtlas(),roughness:.55,vertexColors:true});
  const n=noiseField(256,64,3,88),t=canvasTex(256,256,g=>{const I=g.createImageData(256,256);for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i+=4){const w=((x>>1)+(y>>1))%2?1:.86,v=(205+n[y*256+x]*50)*w;I.data.set([v,v,v,255],i)}g.putImageData(I,0,0)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);
  const wn=noiseField(256,6,3,91),w2=noiseField(256,40,2,92),wt=canvasTex(512,512,g=>{g.fillStyle='#d8d0bc';g.fillRect(0,0,512,512);for(let i=0;i<16;i++){g.fillStyle=i%2?'#cfc6b0':'#ddd6c4';g.fillRect(i*32,0,32,512);g.fillStyle='rgba(120,96,64,.35)';g.fillRect(i*32,0,1.5,512)}for(let y=0;y<8;y++)for(let x=0;x<8;x++){const X=x*64+(y%2?48:16),Y=y*64+32;g.fillStyle='rgba(128,92,60,.55)';for(let a=0;a<6;a++){g.beginPath();g.ellipse(X+Math.cos(a*1.047)*7,Y+Math.sin(a*1.047)*7,5.5,3,a*1.047,0,7);g.fill()}g.fillStyle='rgba(150,70,50,.6)';g.beginPath();g.arc(X,Y,3,0,7);g.fill();g.fillStyle='rgba(84,96,62,.5)';g.fillRect(X-.8,Y+12,1.6,16)}const I=g.getImageData(0,0,512,512),d=I.data;for(let i=0;i<512*512;i++){const x=(i&511)>>1,y=(i>>9)>>1,k=wn[y*256+x],q=clamp((k-.56)*4),v=(.80+w2[y*256+x]*.24)*(1-q*.42);d[i*4]*=v;d[i*4+1]*=v*(1-q*.05);d[i*4+2]*=v*(1-q*.14)}g.putImageData(I,0,0)});wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.anisotropy=8;MAT.wallp=new THREE.MeshStandardMaterial({map:wt,normalMap:MAT.plaster.normalMap,normalScale:new THREE.Vector2(.25,.25),roughness:.92,vertexColors:true});
  MAT.cloth=new THREE.MeshStandardMaterial({map:t,roughness:1,vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.4})}
const mbox=(cell,x,y,z,w,h,d,o={})=>box('med',x,y,z,w,h,d,{cell,cn:8,skip:['1-',...(o.bk?[]:['2-'])],...o});
// yerli çərçivə: u — en, d — önə
function LF(x,z,ry,y){const c=Math.cos(ry),s=Math.sin(ry),at=(u,d)=>[x+c*u+s*d,z-s*u+c*d];return{at,b(m,u,h,d,W,H,D,o={}){const[a,b]=at(u,d);box(m,a,y+h,b,W,H,D,{...o,ry:ry+(o.ry||0)})},r(m,u,h,d,W,H,D,r,o={}){const[a,b]=at(u,d);rbox(m,a,y+h,b,W,H,D,r,{...o,ry:ry+(o.ry||0)})},y(m,u,h,d,r,H,o={}){const[a,b]=at(u,d);cyl(m,a,y+h,b,r,H,{ry,...o})},c(u,d,W,D,h0,h1,f){const[a,b]=at(u,d);return collide(a,b,W,D,y+h0,y+h1,ry,f)}}}
// ---------- mebel ----------
const FN={
 sofa(x,z,ry,y,k=0,o={}){const F=LF(x,z,ry,y),c=[0x5a4a3c,0x3f4a42,0x6a3a34,0x4a5060][k%4],L=o.l||2.1;F.r('cloth',0,.20,0,L,.24,.86,.04,{col:c});F.r('cloth',0,.62,-.34,L,.62,.22,.08,{col:c,rx:-.12});for(const e of[-1,1])F.r('cloth',e*(L/2-.10),.42,.02,.20,.46,.84,.07,{col:c});for(const e of L>1.4?[-1,1]:[0])F.r('cloth',e*(L-.44)/4,.39,.06,(L-.44)/(L>1.4?2:1)-.01,.17,.70,.06,{col:c,rz:o.bad?e*.09:0});for(const e of[-1,1])for(const q of[-1,1])F.b('wood',e*(L/2-.1),.04,q*.34,.06,.08,.06);if(!o.bad&&k%2===0)F.r('cloth',L/2-.42,.60,-.10,.40,.36,.13,.06,{col:0x9a7a4a,rx:-.35,rz:.2});F.c(0,0,L,.86,0,.44);F.c(0,-.36,L,.2,.44,.92)},
 chair(x,z,ry,y,o={}){if(o.bad){const F=LF(x,z,ry,y);F.b('wood',0,.24,0,.42,.035,.42,{rz:1.45,col:0x9a7a58});F.b('wood',.18,.22,.34,.40,.035,.5,{rz:1.5,col:0x9a7a58});for(const e of[-1,1])F.b('wood',.2,.2+e*.17,-.32,.04,.04,.44,{col:0x8a6a48});return}const F=LF(x,z,ry,y);F.b('wood',0,.45,0,.42,.035,.42,{col:0xb08a64});for(const e of[-1,1]){F.b('wood',e*.18,.22,.18,.04,.44,.04,{col:0x9a7450});F.b('wood',e*.18,.47,-.19,.04,.94,.04,{col:0x9a7450});}for(const q of[.66,.80,.92])F.b('wood',0,q,-.19,.36,.07,.022,{col:0xa88058});F.c(0,0,.40,.42,0,.46);F.c(0,-.19,.40,.06,.46,.95)},
 table(x,z,ry,y,w=1.3,d=.8,o={}){const F=LF(x,z,ry,y);if(o.bad){F.b('wood',0,.40,-.1,w,.04,d,{rx:1.32,col:0x8a6a4c});for(const e of[-1,1])F.b('wood',e*(w/2-.08),.55,.32,.06,.06,.66,{col:0x7a5a40});F.c(0,0,w,.5,0,.8);return}F.b('wood',0,.745,0,w,.04,d,{col:0xa8805a});F.b('wood',0,.68,0,w-.12,.09,d-.12,{col:0x86664a});for(const e of[-1,1])for(const q of[-1,1])F.b('wood',e*(w/2-.08),.34,q*(d/2-.08),.06,.68,.06,{col:0x7a5a40});F.c(0,0,w,d,0,.77)},
 bed(x,z,ry,y,k=0,o={}){const F=LF(x,z,ry,y);F.b('wood',0,.18,0,1.0,.20,2.0,{col:0x7a5c44});F.b('wood',0,.55,-1.01,1.04,.78,.05,{col:0x86664a});F.b('wood',0,.32,1.01,1.04,.40,.05,{col:0x86664a});F.r('cloth',0,.37,0,.96,.20,1.94,.06,{col:0xb0aa9c,rz:o.bad?.12:0});if(!o.bad){F.r('cloth',0,.52,-.76,.62,.12,.36,.055,{col:0xc8c2b4,rx:.06});F.r('cloth',.0,.475,.28,1.02,.06,1.34,.028,{col:[0x4a5a74,0x74463c,0x55664a][k%3]});F.b('cloth',.515,.36,.28,.012,.26,1.3,{col:[0x4a5a74,0x74463c,0x55664a][k%3]})}F.c(0,0,1.0,2.0,0,.50)},
 ward(x,z,ry,y,o={}){const F=LF(x,z,ry,y);F.b('wood',0,1.02,0,1.2,2.04,.55,{col:0x7c5e44});for(const e of[-1,1]){if(o.bad&&e>0)F.b('wood',.78,.95,.52,.56,1.86,.03,{ry:-1.1,rz:.06,col:0x8a6a4c});else F.b('wood',e*.295,1.04,.285,.575,1.92,.022,{col:0x8a6a4c});F.y('chrome',e*.06,1.05,.31,.01,.16)}if(o.bad)F.b('black',.295,1.04,.28,.55,1.9,.01);F.c(0,0,1.2,.6,0,2.04)},
 books(x,z,ry,y,o={}){const F=LF(x,z,ry,y);F.b('wood',0,.98,-.14,1.1,1.96,.03,{col:0x705238});for(const e of[-1,1])F.b('wood',e*.54,.98,0,.03,1.96,.30,{col:0x7c5e44});for(let i=0;i<6;i++){const h=.04+i*.38;F.b('wood',0,h,0,1.06,.025,.28,{col:0x7c5e44});if(i<5&&srnd()<(o.bad?.4:.85)){const w=sr(.4,.95);F.b('med',-(1.0-w)/2,h+.14,-.02,w,.24,.18,{cell:47,cn:8,skip:['1-','2-']})}}F.c(0,0,1.1,.32,0,1.96)},
 tv(x,z,ry,y,o={}){const F=LF(x,z,ry,y);F.b('wood',0,.24,0,1.2,.44,.42,{col:0x6e5038});F.r('black',o.bad?.12:0,.76,0,.74,.54,.44,.04,{rz:o.bad?.25:0});if(!o.bad){F.b('glass',-.05,.78,.222,.56,.42,.01);F.y('chrome',.30,.9,.225,.02,.02,{rx:1.57})}F.c(0,0,1.2,.44,0,.9)},
 kitchen(x,z,ry,y,L=3.2,o={}){const F=LF(x,z,ry,y),c=[0xb8b09c,0x8f9c8c,0xa88f74][(o.k||0)%3];F.b('plain',0,.42,0,L,.84,.56,{col:c});F.b('con',0,.865,.01,L+.02,.04,.62,{col:0x8a867e});const n=Math.round(L/.55);for(let i=0;i<n;i++){const u=-L/2+(i+.5)*L/n;F.b('plain',u,.42,.29,L/n-.02,.74,.018,{col:c,rz:o.bad&&i===2?.14:0});F.b('chrome',u+.17,.66,.305,.012,.12,.012)}
   F.b('chrome',-L/2+.75,.88,.0,.56,.012,.42);F.b('black',-L/2+.75,.872,.0,.44,.03,.32);F.y('chrome',-L/2+.75,1.02,-.2,.014,.3);F.y('chrome',-L/2+.75,1.16,-.1,.012,.2,{rx:1.57});
   F.b('plain',L/2-.35,.44,.02,.56,.88,.60,{col:0xd6d4cc});F.b('black',L/2-.35,.45,.325,.42,.32,.01);for(const e of[-1,1])for(const q of[-1,1])F.y('black',L/2-.35+e*.13,.90,q*.13,.075,.02,{s:12});for(let i=0;i<4;i++)F.y('black',L/2-.53+i*.12,.76,.33,.018,.03,{rx:1.57});if(o.pot)F.y('chrome',L/2-.48,.97,.13,.10,.13,{s:14});
   if(!o.bad||srnd()<.5)for(let i=0;i<n-1;i++)if(!(o.bad&&i===1))F.b('plain',-L/2+(i+.5)*L/n,1.72,-.12,L/n-.012,.62,.32,{col:c});for(let i=0;i<3;i++)F.y('plain',sr(-.3,.5),.92,sr(-.15,.1),.04,.09,{r1:.034,col:[0xd8d2c4,0x5a7a9a,0xb08a4a][i]});F.c(0,0,L,.62,0,.9);F.c(0,-.14,L,.36,1.4,2.05)},
 frig(x,z,ry,y,o={}){const F=LF(x,z,ry,y);F.r('plain',0,.86,0,.62,1.70,.60,.03,{col:0x98968c});if(o.open){F.b('black',0,.70,.302,.54,1.0,.006);for(const h of[.4,.7,1.0])F.b('chrome',0,h,.305,.52,.01,.01);F.b('plain',.58,.70,.55,.60,1.12,.06,{ry:-1.2,col:0x98968c});}else F.b('plain',0,.70,.315,.60,1.14,.04,{col:0xa09e94});F.b('plain',0,1.50,.315,.60,.38,.04,{col:0xa09e94});F.b('chrome',-.24,.95,.35,.02,.3,.02);F.b('chrome',-.24,1.45,.35,.02,.16,.02);F.c(0,0,.64,.66,0,1.72)},
 wc(x,z,ry,y){const F=LF(x,z,ry,y);F.r('plain',0,.20,.06,.24,.40,.36,.05,{col:0xdedcd4});F.r('plain',0,.41,.10,.38,.05,.50,.024,{col:0xe6e4dc});F.r('plain',0,.60,-.22,.38,.38,.18,.03,{col:0xe0ded6});F.c(0,0,.38,.62,0,.44)},
 tub(x,z,ry,y){const F=LF(x,z,ry,y),c={col:0xd4d0c4};F.b('plain',0,.27,.33,1.6,.54,.05,c);F.b('plain',0,.27,-.33,1.6,.54,.05,c);for(const e of[-1,1])F.b('plain',e*.775,.27,0,.05,.54,.62,c);F.b('plain',0,.14,0,1.5,.04,.6,{col:0x8a7a5c});F.y('chrome',-.7,.75,-.3,.014,.4);F.y('chrome',-.62,.93,-.3,.012,.16,{rz:1.57});F.c(0,0,1.6,.7,0,.55)},
 basin(x,z,ry,y){const F=LF(x,z,ry,y);F.r('plain',0,.80,.0,.52,.16,.40,.05,{col:0xe0ded6});F.y('plain',0,.38,-.06,.07,.74,{col:0xd6d4cc});F.y('chrome',0,.95,-.12,.013,.14);F.b('chrome',0,1.55,-.21,.50,.62,.012);F.c(0,0,.5,.4,0,.88)},
 rug(x,z,ry,y,k=0,w=1.5,d=2.3){const F=LF(x,z,ry,y);F.b('med',0,.012,0,w,.014,d,{cell:12+k%2,cn:4,skip:['1-']})},
 pic(x,z,ry,y,o={}){const F=LF(x,z,ry,y);F.b('wood',0,1.6,.012,.86,.62,.024,{rz:o.bad?.2:0,col:0x6a4a30});F.b('med',0,1.6,.028,.76,.52,.008,{rz:o.bad?.2:0,cell:14,cn:4})},
 rad(x,z,ry,y){const F=LF(x,z,ry,y);for(let i=0;i<9;i++)F.r('plain',-.36+i*.09,.36,.05,.075,.52,.09,.02,{col:0xb8b2a4})},
 curt(x,z,ry,y,w=.5,o={}){const F=LF(x,z,ry,y),[a,b]=F.at(0,0),k=(w*20|0),g=CURT[k]??=(()=>{const g=new THREE.PlaneGeometry(w,2.15,24,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w,f=p.getY(i)<0?1:.55;p.setZ(i,Math.sin(u*w*46)*.035*f);p.setX(i,p.getX(i)*(p.getY(i)<0?1.08:1))}g.computeVertexNormals();return g})();addGeo('cloth',g,TR(a,y+1.28,b,ry,0,o.rz||0),o.col??0x7a5a48)},
 rod(x,z,ry,y,L){const F=LF(x,z,ry,y);F.y('metal',0,2.37,0,.014,L,{rz:HP,col:0x6a5a40})},
 box1(x,z,ry,y,s=.45){box('prod',x,y+s*.4,z,s,s*.8,s*.8,{ry,cell:40+(srnd()*4|0)%3,cn:8,skip:['1-']});collide(x,z,s,s*.8,y,y+s*.8,ry)}
};
const CURT={};
function tw(m,x0,z0,x1,z1,y0,y1,t=.14,o={}){const hz=Math.abs(x1-x0)>Math.abs(z1-z0);if(y1-y0<.02)return;box(m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,hz?Math.abs(x1-x0):t,y1-y0,hz?t:Math.abs(z1-z0),{c:1,...o})}
// divar + qapı boşluğu: a..b oxu boyunca, h — boşluqların [mərkəz, en] siyahısı
function wallH(m,ax,at,a,b,y,H,holes,t,o,oh=2.08){let p=a;const S=(q,r,y0,y1)=>ax==='x'?tw(m,q,at,r,at,y0,y1,t,o):tw(m,at,q,at,r,y0,y1,t,o);for(const[c,w]of holes.slice().sort((p,q)=>p[0]-q[0])){if(c-w/2>p+.001)S(p,c-w/2,y,y+H);S(c-w/2,c+w/2,y+oh,y+H);
    for(const e of[-1,1]){const q=c+e*(w/2+.03);ax==='x'?box('wood',q,y+oh/2,at,.06,oh,t+.05,{col:0x7a5c44}):box('wood',at,y+oh/2,q,t+.05,oh,.06,{col:0x7a5c44})}p=c+w/2}if(b>p+.001)S(p,b,y,y+H)}
// ---------- açılan qapı: oynaq (hx,hz), bağlı vəziyyətdə istiqamət ry, en w ----------
let DLEAF=null;
function sdoor(o){DLEAF??={};const k=o.k||'apt',w=o.w,h=o.h||2.05,g=new THREE.Group(),mk=(m,W,H,D,x,y,z)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q};
  DLEAF.w??=(()=>{const m=new THREE.MeshStandardMaterial({map:MAT.wood.map,normalMap:MAT.wood.normalMap,roughness:.7,color:0xb89070});return m})();DLEAF.m??=new THREE.MeshStandardMaterial({color:0x4c5650,roughness:.6,metalness:.35,normalMap:MAT.plain.normalMap,normalScale:new THREE.Vector2(.3,.3)});DLEAF.f??=new THREE.MeshStandardMaterial({color:0xc8c4b8,roughness:.7});
  const bm=k==='met'?DLEAF.m:k==='bal'?DLEAF.f:DLEAF.w;
  if(k==='bal'){for(const[x,W]of[[.05,.1],[w-.05,.1]])mk(bm,W,h,.05,x,h/2,0);for(const[y,H]of[[.06,.12],[.8,.09],[h-.05,.1]])mk(bm,w-.2,H,.05,w/2,y,0);const q=mk(MAT.glassT,w-.2,h-.2,.012,w/2,h/2,0);q.castShadow=false}
  else{mk(bm,w,h,.05,w/2,h/2,0);if(k==='apt')for(const y of[.55,1.45])for(const s of[-1,1])mk(DLEAF.w,w*.68,.62,.012,w/2,y,s*.03)}
  for(const s of[-1,1]){const p=mk(MAT.chrome,.04,.20,.012,w-.09,1.02,s*.032);const r=mk(MAT.chrome,.12,.018,.02,w-.13,1.05,s*.065)}
  if(o.lock){for(const s of[1.16,1.75]){const b=mk(MAT.chrome,.16,.035,.03,w-.12,s,o.lock*.045);(g.userData.b||=[]).push(b)}mk(MAT.black,.12,.09,.03,w-.10,1.30,o.lock*.04)}
  if(o.no){const q=new THREE.PlaneGeometry(.15,.15),u=q.attributes.uv,c=15+o.no;for(let i=0;i<4;i++)u.setXY(i,(c%8+u.getX(i))/8,1-((c>>3)+1-u.getY(i))/8);const p=new THREE.Mesh(q,MAT.med);p.position.set(w/2,1.62,.032*o.ns);if(o.ns<0)p.rotation.y=Math.PI;g.add(p)}
  g.position.set(o.hx,o.y,o.hz);g.rotation.y=o.ry;scene.add(g);const c=Math.cos(o.ry),s=Math.sin(o.ry),cx=o.hx+c*w/2,cz=o.hz-s*w/2;
  const D={g,o,w,h,k,L:o.L??-1,open:0,t:0,x:cx,z:cz,y:o.y,c:collide(cx,cz,w+.06,.12,o.y,o.y+h,o.ry,{see:k==='bal'?1:0,door:1}),dir:o.dir||1,lock:0};
  // açıq qanad divara söykənir, ona görə toqquşması yoxdur
  SDOORS.push(D);return D}
function setDoor(d,on,quiet){if(d.open===on)return;d.open=on;d.c.on=!on;if(d.L>=0){navPatch(d.L,Math.floor(d.x)-1,Math.ceil(d.x)+1,Math.floor(d.z)-1,Math.ceil(d.z)+1);if(NAV.go)navSoon()}else navSoon();if(quiet)d.t=on;else sound(d.k==='met'?'metalDoor':'doorW',V3(d.x,d.y+1.1,d.z),d.k==='met'?.8:1,{ref:5})}
function updTow(dt){const c=cam.position;for(const d of SDOORS){if(d.t!==d.open){d.t=d.t<d.open?Math.min(1,d.t+dt/.75):Math.max(0,d.t-dt/(d.sl||.6));if(d.t===0&&!d.open)sound('doorShut',V3(d.x,d.y+1.1,d.z),1.1,{ref:5})}const e=d.t*d.t*(3-2*d.t);d.g.rotation.y=d.o.ry+d.dir*e*1.62;d.g.visible=d.L<0?Math.hypot(d.x-c.x,d.z-c.z)<60:Math.abs(d.y+1-c.y)<4.2&&Math.hypot(d.x-c.x,d.z-c.z)<16||d.L===0&&Math.hypot(d.x-c.x,d.z-c.z)<45&&c.y<6;if(d.g.userData.b)for(const b of d.g.userData.b)b.position.x=d.w-.12+d.lock*.10}
  if(G.frame%8===0){kitVis(c);const L=towVis(c);for(const l of TLT)l.off=l.kill||!(L>=0&&(l.L===L||L>=0&&l.st&&Math.abs(l.p.y-c.y)<3.4))}}
const tlight=(L,x,y,z,col,i,d,o={})=>{const l=light(x,y,z,col,i,d,{dyn:1,...o});l.L=L;l.off=true;TLT.push(l);return l};
// ---------- sığınacaq mətbəxi: "Khrushchevka Kitchen" — artem5763, CC BY 4.0 (işığı teksturadadır, gecəyə uyğun zəiflədilib) ----------
const KITR=[],KX=-18.87,KZ=-46.17;
function kitRoom(y){const M=TR(KX,y+.012,KZ,HPI),kc=(x0,x1,z0,z1,h,o)=>collide(KX+(z0+z1)/2,KZ-(x0+x1)/2,z1-z0,x1-x0,y,y+h,0,o);for(const[g,t]of[['arch','kit-arch'],['fix','kit-fix'],['fur','kit-fur'],['prop','kit-prop'],['glass',0],['tulle',1]]){const m=t===0?MAT.glassT:t===1?(MAT.kitTul??=new THREE.MeshStandardMaterial({color:0xcfc8b8,roughness:1,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false})):cMat(t,{nf:1,r:.8,em:.17,ec:0xffc890,ds:g!=='arch'}),e=new THREE.Mesh(pkGeo('kit',g,M),m);e.receiveShadow=true;e.castShadow=!!t&&t!==1&&g!=='arch';e.visible=false;scene.add(e);KITR.push(e)}
  {const m=new THREE.MeshBasicMaterial({map:photoTex('kit-yard'),color:0x2c3346}),e=new THREE.Mesh(new THREE.PlaneGeometry(4.4,3),m);e.position.set(KX-2.35,y+1.7,KZ);e.rotation.y=HPI;e.visible=false;scene.add(e);KITR.push(e)}
  kc(-1.25,-.42,-1.25,1.2,1.0);kc(.1,1.1,-1.1,-.3,.77);kc(-1.3,1.3,-1.7,-1.5,2.6);kc(-1.32,-1.2,-1.6,1.42,2.6);kc(1.2,1.32,-1.6,1.42,2.6)}
const kitVis=c=>{const v=KITR.length&&Math.abs(c.y-TB[8]-1.4)<3.4&&Math.hypot(c.x-KX,c.z-KZ)<13;for(const e of KITR)e.visible=v};
// ---------- MƏNZİL ----------
const VX={liv:-17.4,k:3.6};
function flat(L,S){const y=TB[L],H=(L?2.9:3.48)-.25,safe=L===SAFE_L&&S,Z=v=>S?-47.75+v:-54.25-v,R=a=>S?a:Math.PI-a,n=L*2+(S?2:1),bad=!safe,k=n*7%5,col=safe?0xe0ccaa:[0xb8b8a0,0xa0b4a4,0xc4a08c,0xa0a8b8,0xc0ac80][k],o={col,uv:.62},M='wallp';
  const wx=(v,a,b,h)=>wallH(M,'x',Z(v),a,b,y,H,h,.14,o),wz=(x,v0,v1,h)=>{const a=Math.min(Z(v0),Z(v1)),b=Math.max(Z(v0),Z(v1));wallH(M,'z',x,a,b,y,H,h.map(([v,w])=>[Z(v),w]),.14,o)};
  // döşəmə, son divar, arxa divar
  box('wood',-17.95,y-.012,Z(4.62),11.1,.024,9.25,{uv:.3,col:safe?0xa08064:0x7a6450,skip:['0+','0-','1-','2+','2-']});
  wx(9.32,-23.5,-12.3,[]);wz(-23.5,0,9.3,[]);
  wx(2.2,-17.4,-12.3,[[-14.75,1.3]]);wz(-17.4,0,9.25,[[1,1],[5,1]]);wx(3.6,-23.5,-17.4,[]);wz(-20.9,3.6,6.1,[[4.5,.9]]);wx(6.1,-23.5,-20.9,[]);
  // hamam
  box('tile',-22.2,y+.004,Z(4.85),2.5,.02,2.4,{uv:1,skip:['1-']});FN.tub(-23.05,Z(4.75),HP,y);FN.wc(-21.5,Z(5.72),R(Math.PI),y);FN.basin(-22.2,Z(3.9),R(0),y);
  // mətbəx
  if(safe&&pkHas('kit'))kitRoom(y);else{FN.kitchen(-21.7,Z(3.22),R(Math.PI),y,3.2,{bad,k:n,pot:safe});FN.frig(-19.4,Z(3.18),R(Math.PI),y,{open:bad&&n%3===0});if(n%4!==1||safe){FN.table(-21.4,Z(1.0),0,y,1.0,.7,{bad:bad&&n%3===1});FN.chair(-22.3,Z(1.0),HP,y,{bad:bad&&n%2});FN.chair(-20.5,Z(1.0),-HP,y)}}
  // yataq otağı
  FN.bed(-22.75,Z(8.2),R(Math.PI),y,n,{bad:bad&&n%3===2});if(safe||n%2)FN.bed(-20.75,Z(8.2),R(Math.PI),y,n+1,{bad:bad&&n%5===0});FN.ward(-17.85,Z(7.6),-HP,y,{bad:bad&&n%2===0});FN.rug(-19.6,Z(6.6),HP,y,n,1.1,1.7);
  box('wood',-21.75,y+.25,Z(8.95),.42,.5,.38,{col:0x7a5c44,c:1});if(!bad||n%3)FN.pic(-20.2,Z(9.24),R(Math.PI),y,{bad});
  // qonaq otağı
  if(safe||n%5!==2)FN.sofa(-16.82,Z(7.35),HP,y,safe?0:n,{bad});if(safe){FN.sofa(-15.25,Z(8.72),R(Math.PI),y,0,{l:.98})}else if(n%3===0)FN.sofa(-14.9,Z(8.7),R(Math.PI),y,n,{l:.98,bad});
  FN.tv(-12.78,Z(6.35),-HP,y,{bad:bad&&n%2===1});FN.table(-13.75,Z(7.75),HP,y,1.3,.8,{bad:bad&&n%4===2});FN.chair(-14.42,Z(7.75),HP,y,{bad:bad&&n%3===1});FN.chair(-13.05,Z(7.75),-HP,y);if(safe||n%2)FN.chair(-13.75,Z(8.82),R(Math.PI),y);FN.rug(-15.5,Z(6.0),HP,y,n+1,1.7,2.4);
  if(n%3!==1)FN.books(-13.3,Z(2.45),R(0),y,{bad});FN.pic(-17.31,Z(7.3),HP,y,{bad});FN.pic(-16.55,Z(2.28),R(0),y,{bad});
  // dəhliz
  FN.ward(-13.0,Z(1.95),R(Math.PI),y,{bad:bad&&n%3===0});FN.rug(-15.25,Z(.95),0,y,n,.8,1.2);box('wood',-16.6,y+1.6,Z(.085),1.0,.10,.03,{col:0x7a5c44});for(let i=0;i<4;i++)if(srnd()<.6)rbox('cloth',-16.95+i*.24,y+1.28,Z(.16),.24,.7,.12,.05,{col:[0x3a4048,0x5a4a3a,0x4a5a4a,0x6a3a34][i]});
  // pəncərələr
  for(const v of[1.6,4.875,8.1]){if(safe&&v===4.875)continue;if(L)FN.rad(-12.42,Z(v),-HP,y);if(L&&(safe||srnd()<.6)){const c=[0x74584a,0x55604e,0x4e566a,0x7a6a50][n%4];FN.rod(-12.52,Z(v),HP,y,2);for(const e of[-1,1])FN.curt(-12.52,Z(v)+e*.78,HP,y,safe?.42:.5,{col:c,rz:bad&&srnd()<.3?.12:0})}}
  if(bad){for(let i=0;i<5;i++){const a=sr(-22.5,-13.4),b=Z(sr(.5,8.8));if(supportY(a,b,y,.1)<y+.05)quad('paper',a,y+.022,b,.42,.42,{ry:srnd()*7,cell:[i%2,i>>1&1],n:2})}for(let i=0;i<3;i++){const a=sr(-22,-13.4),b=Z(sr(.6,8.6));if(supportY(a,b,y,.35)<y+.05)srnd()<.5?FN.box1(a,b,srnd()*6,y,sr(.3,.5)):decal('blood',a,b,1.3,1.3,srnd()*6,y+.01)}if(srnd()<.5)decal('blood',-15.2,Z(1.2),1.4,1.8,srnd()*6,y+.01);if(n%4===3)tlight(L,-15,y+1.1,Z(6.2),0xff9a48,3.2,6,{fl:.4})}
  // giriş qapısı: menteşə, içəri açılır
  const D=sdoor({hx:-15.75,hz:S?-47.75:-54.25,ry:0,w:1.0,y,L,dir:S?-1:1,no:n,ns:S?-1:1,lock:safe?1:0,k:safe?'met':'apt'});if(safe)DOORS.shelter=D;return D}
// ---------- BİNA ----------
function buildTower(){towMats();const wc=0x9aa08c,G0=x=>x;
  for(let L=0;L<9;L++){BKF=L;const y=TB[L],H=(L<1?3.48:2.9)-.25,o={col:wc,uv:.4};
    // plitələr (döşəmə/tavan)
    const slab=(x0,x1,z0,z1)=>{box('conIn',(x0+x1)/2,y+H+.125,(z0+z1)/2,x1-x0,.25,z1-z0,{col:0x9c988e});if(L<8)collide((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y+H,y+H+.25)};slab(-23.6,-12.3,-47.75,-38.35);slab(-23.6,-12.3,-63.7,-54.25);slab(-17.5,-12.3,-54.25,-47.75);if(L===8)slab(-23.6,-17.5,-54.25,-47.75);
    box('tile',-14.9,y-.01,-51,5.2,.02,6.5,{uv:.7,col:0x9c9a90,skip:['0+','0-','1-','2+','2-']});
    // dəhliz divarları
    wallH('plasterIn','x',-47.75,-23.5,-12.3,y,H,[[-15.25,1]],.18,o);wallH('plasterIn','x',-54.25,-23.5,-12.3,y,H,[[-15.25,1]],.18,o);for(const z of[-47.86,-54.14])for(const[a,b]of[[-17.5,-15.8],[-14.7,-12.35]])box('plain',(a+b)/2,y+.7,z,b-a,1.4,.03,{col:0x42604e});
    // lift və zibil borusu tərəfi
    tw('plasterIn',-17.5,TS.bz1+.0,-17.5,-47.75,y,y+H,.16,o);tw('plasterIn',-23.5,TS.bz1+.06,-17.5,TS.bz1+.06,y-.25,y+H,.12,o);{const g=L%3===0?.42:0;box('black',-17.41,y+1.05,-49.4,.02,2.1,1.1);box('metal',-17.385,y+1.05,-49.4-.275-g*.4,.03,2.06,.54,{col:0x8a8f90});box('metal',-17.385,y+1.05,-49.4+.275+g*.3,.03,2.06,.54,{col:0x8a8f90,rx:g?.05:0});box('metal',-17.38,y+1.08,-49.4,.07,2.16,.0001+.001);for(const e of[-1,1])box('metal',-17.38,y+1.08,-49.4+e*.6,.08,2.16,.09,{col:0x5c6264});box('metal',-17.38,y+2.19,-49.4,.08,.1,1.29,{col:0x5c6264});box('med',-17.37,y+1.45,-50.33,.02,.34,.34,{cell:43,cn:8,skip:['0-']});rbox('metal',-17.38,y+1.1,-48.55,.05,.2,.12,.01,{col:0xa0a4a4});cyl('emRed',-17.35,y+1.13,-48.55,.014,.01,{rz:HP});}
    box('med',-17.37,y+1.75,-48.15,.02,.5,.5,{cell:34+L,cn:8,skip:['0-']});
    // pilləkən
    tw('plasterIn',-21.5,-52.65,-17.5,-52.65,y,y+H+.25,.2,o);tw('plasterIn',-23.5,-54.25,-23.5,-50.7,y,y+H+.25,.14,o);
    if(L<8){const h=TB[L+1]-y,n=12,rs=h/2/n;for(let i=0;i<n;i++){const xa=-17.5-(i+.5)/n*4,xb=-21.5+(i+.5)/n*4;box('conIn',xa,y+(i+.5)*rs-.06,-53.5,4/n+.02,rs+.12,1.5,{col:0xa8a49a});box('conIn',xb,y+h/2+(i+.5)*rs-.06,-51.62,4/n+.02,rs+.12,1.85,{col:0xa8a49a})}
      const sl=Math.atan2(h/2,4),len=Math.hypot(4,h/2);box('conIn',-19.5,y+h/4-.20,-53.5,len,.14,1.5,{rz:-sl,col:0x98948a});box('conIn',-19.5,y+h*.75-.20,-51.62,len,.14,1.85,{rz:sl,col:0x98948a});box('conIn',-22.5,y+h/2-.1,-52.48,2.0,.2,3.55,{col:0xa8a49a});collide(-22.5,-52.48,2,3.55,y+h/2-.2,y+h/2);
      for(let i=0;i<4;i++){const a=y+i/4*h/2;collide(-18-i,-53.5,1,1.5,a-.22,a+.0);const b=y+h/2+i/4*h/2;collide(-21-i*-1,-51.62,1,1.85,b-.22,b)}
      // məhəccər
      for(const[zz,f]of[[-52.80,1],[-52.50,0]]){const a=V3(-17.55,y+(f?0:h)+.92,zz),b=V3(-21.45,y+h/2+.92,zz),d=b.clone().sub(a),l=d.length();box('wood',(a.x+b.x)/2,(a.y+b.y)/2,zz,l,.05,.06,{rz:f?-sl:sl,col:0x7a4a30})}
      box('med',-23.4,y+h/2+1.5,-52.5,.02,.4,.4,{cell:L%2?45:43,cn:8,skip:['0-']});
      if(L===0)tw('plasterIn',-17.5,TS.bz0,-17.5,TS.bz1,y,3.2,.12,o);else if(srnd()<.6)quad('paper',-22.4,y+h/2+.02,-52,.42,.42,{ry:srnd()*7,cell:[L%2,0],n:2});
      if(L%3===1){box('emRed',-23.38,y+h/2+2.1,-53.4,.05,.1,.2);tlight(L,-22.9,y+h/2+1.9,-53.2,0xff3420,4,7,{fl:.35,st:1})}}
    else{tw('plasterIn',-17.5,TS.az0,-17.5,TS.az1,y,y+H,.12,o)}
    // dəhliz: təcili işıq, əşyalar
    const on=L%2===0||L===8;box('metal',-15,y+H-.05,-51,.9,.07,.16,{col:0xb0b0aa});box(on?'emWarm':'black',-15,y+H-.09,-51,.8,.03,.09);if(on)tlight(L,-15,y+H-.5,-51,L===8?0xffb878:0xffa860,L===8?6:4.4,8,{fl:L===8?.12:.55});
    if(L===0){for(let i=0;i<9;i++)box('metal',-14.6+(i%3)*.31,y+1.5-(i/3|0)*.24,-54.10,.29,.22,.10,{col:[0x4a5a74,0x44546c,0x50607a][i%3]})}
    else{if(L%2)FN.box1(-16.9,-48.25,.2,y,.5);if(L%3===2){FN.chair(-13.0,-53.6,.8,y,{bad:1});}if(L%4===0&&L<8)barrel(-13,-48.3,0x5a6a5c,{y})}
    if(srnd()<.8)decal('blood',sr(-16.4,-13.4),sr(-53,-49),1.4,1.4,srnd()*6,y+.012);for(let i=0;i<4;i++)quad('paper',sr(-17,-12.8),y+.014,sr(-53.8,-48.2),.4,.4,{ry:srnd()*7,cell:[i%2,i>>1],n:2});
    // küçə tərəfin iç üzü
    for(let i=0;i<8;i++){const zc=-38-(i+.5)*3.25,a=zc-1.625,b=zc+1.625,P=(z0,z1,y0,y1)=>box('plasterIn',-12.345,(y0+y1)/2,(z0+z1)/2,.05,y1-y0,z1-z0,{uv:.4,col:i>2&&i<5?wc:0xaaa694});if(!L){if(i<3||i>4)P(a,b,y,y+H);continue}if(L===8&&i===1){P(a,-43.75,y,y+H);P(-42.1,b,y,y+H);P(-43.75,-42.1,y+2.08,y+H);continue}P(a,b,y,y+.82);P(a,b,y+2.27,y+H);P(a,zc-.75,y+.82,y+2.27);P(zc+.75,b,y+.82,y+2.27);box('con',-12.30,y+.84,zc,.2,.04,1.6,{col:0xb0aca2})}
    // mənzillər
    flat(L,0);flat(L,1)}
  // --- ön fasad: girişin divarı və sığınacağın eyvan qapısı
  BKF=0;{const y=.12,c={col:0xa39a8e};for(const[a,b]of[[-54.25,-52.08],[-50.42,-47.75]])tw('plaster',-12.18,a,-12.18,b,0,3.6,.34,c);tw('plaster',-12.18,-52.08,-12.18,-50.42,2.42,3.6,.34,c)}
  BKF=-1;{box('con',-11.3,2.95,-51.25,1.7,.16,2.6,{col:0x8a867c});for(const e of[-1,1])box('metal',-10.6,1.5,-51.25+e*1.2,.06,2.8,.06,{col:0x4a4f50,c:1});box('med',-11.99,2.2,-49.7,.02,.5,.5,{cell:44,cn:8,skip:['0-']});box('emWarm',-11.6,2.85,-51.25,.12,.04,.4);light(-10.9,2.6,-51.25,0xffa860,9,7,{fl:.3,halo:.6});
    collide(-12.4,-43.95,.8,11.9,0,3.4);collide(-12.4,-58.95,.8,10.1,0,3.4);collide(-12.35,-51,.5,26,3.4,23.9);collide(-12.35,-40.37,.5,4.75,23.9,30);collide(-12.35,-53.9,.5,20.3,23.9,30);collide(-12.35,-43.25,.5,1.0,26.0,30);collide(-12.35,-42.42,.3,.66,23.9,26,0,{see:1})}
  DOORS.entry=sdoor({hx:-12.2,hz:-52.05,ry:-HP,w:1.6,h:2.28,y:.12,L:0,dir:-1,k:'met'});
  BKF=8;{const y=TB[8],bx=(m,u,h,W,H,D,o={})=>box(m,-12.15,y+h,u,D,H,W,{col:0xa39a8e,uv:.3,...o});bx('plaster',-44.125,1.45,.75,2.9,.3);bx('plaster',-41.675,1.45,.85,2.9,.3);bx('plaster',-42.925,2.49,1.65,.82,.3);bx('plain',-42.72,1.04,.06,2.08,.1,{col:0xc8c4b8});bx('glassT',-42.4,1.04,.58,2.0,.012,{col:0xffffff});bx('plain',-42.12,1.04,.06,2.08,.1,{col:0xc8c4b8});
    const by=y+.13;for(let i=0;i<=10;i++)box('metal',-10.92,by+.5,-44.35+i*.295,.03,1.0,.03,{col:0x50504e});box('metal',-10.92,by+1.0,-42.875,.06,.05,3.0,{col:0x50504e});collide(-10.9,-42.875,.1,3.1,by-.2,by+1.1,0,{see:1});for(const z of[-44.4,-41.35]){for(let i=0;i<4;i++)box('metal',-11.95+i*.3,by+.5,z,.03,1,.03,{col:0x50504e});box('metal',-11.45,by+1.0,z,1.1,.05,.06,{col:0x50504e});collide(-11.4,z,1.2,.1,by-.2,by+1.1,0,{see:1})}
    // qonşu evlərin damları yuxarıdan görünür
  }
  DOORS.balc=sdoor({hx:-12.15,hz:-43.73,ry:-HP,w:.98,h:2.04,y:TB[8],L:8,dir:-1,k:'bal'});
  BKF=8;buildShelterFlat();BKF=-1;
  for(const[x0,x1,z0,z1,h]of[[12.3,30,-88,-58,15.4],[12.3,24,-58,-26,24],[12.3,24,-21,4,21]]){box('con',(x0+x1)/2,h,(z0+z1)/2,x1-x0,.3,z1-z0,{col:0x5c5852,skip:['1-']});for(let i=0;i<4;i++)rbox('metal',x0+3+i*2.4,h+.6,z0+4+(i*37%17),.9,1,.9,.05,{col:0x6a6e70})}}
// sığınacaq mənzilinin əlavə əşyaları: şamlar, fənər, ehtiyat qutuları
function buildShelterFlat(){const y=TB[8],Z=v=>-47.75+v;const candle=(x,h,z,i)=>{cyl('plain',x,y+h+.05,z,.022,.10,{s:8,col:0xe8dcc0});addGeo('emWarm',new THREE.SphereGeometry(.012,6,5),TR(x,y+h+.125,z,0,0,0,V3(1,2.1,1)));if(i){const l=tlight(8,x,y+h+.45,z,0xff9c4a,i,6.5,{fire:1});l.cd=1}};
  const lan=(x,h,z,i,r)=>{if(!lantern(x,y+h,z,r))return candle(x,h,z,i);const l=tlight(8,x,y+h+.42,z,0xff9c4a,i,7,{fire:1});l.cd=1};
  lan(-13.62,.77,Z(7.35),5.2,.6);candle(-13.9,.77,Z(8.12),0);candle(-21.75,.5,Z(8.95),2.6);pkHas('kit')?lan(-19.62,.79,-46.95,3.4,2.1):lan(-21.0,.77,Z(1.05),3.2,2.1);candle(-12.9,2.04,Z(1.9),0);
  cyl('metal',-13.55,y+.80,Z(7.95),.022,.18,{rz:HP,ry:.5,col:0x33383a});cyl('metal',-13.45,y+.80,Z(7.9),.032,.06,{rz:HP,ry:.5,col:0x33383a});cyl('emCool',-13.42,y+.80,Z(7.885),.026,.01,{rz:HP,ry:.5});
  // ehtiyat: qutular, su, ilk yardım
  FN.box1(-17.0,Z(2.0),.1,y,.5);FN.box1(-16.4,Z(1.95),-.12,y,.42);for(let i=0;i<4;i++)addGeo('prod',pgeo('bigf',3,lathe([[.055,0],[.057,.22],[.022,.30],[.022,.335],[0,.337]],10,1)),TR(-17.12+i*.12,y+.40,Z(2.0)+(i%2)*.1,i));
  box('med',-16.4,y+.36+.09,Z(1.95),.30,.18,.16,{cell:45,cn:8});FN.box1(-14.7,Z(3.1),.3,y,.4);
  // döşəkçə və yorğan (yerdə)
  rbox('cloth',-18.9,y+.07,Z(8.2),.85,.12,1.9,.05,{col:0x8a8474});rbox('cloth',-18.9,y+.15,Z(8.55),.88,.05,1.1,.02,{col:0x4a5a50});rbox('cloth',-18.9,y+.17,Z(7.42),.5,.1,.3,.045,{col:0xb0a890})}
// ---------- APTEK ----------
function medRow(F,u0,u1,h,d){let u=u0;while(u<u1-.08){const c=srnd()*16|0,w=sr(.07,.13),n=1+(srnd()*4|0),hh=sr(.07,.16);if(srnd()<.22){u+=sr(.1,.35);continue}for(let i=0;i<n&&u+w<u1;i++){F.b('med',u+w/2,h+hh/2,d+sr(-.02,.02),w*.94,hh,.10,{cell:c,cn:8,ry:sr(-.12,.12),skip:['1-','2-']});if(hh<.1&&srnd()<.6)F.b('med',u+w/2,h+hh*1.5,d,w*.94,hh,.10,{cell:c,cn:8,ry:sr(-.1,.1),skip:['1-','2-']});u+=w}u+=.015}}
function medRack(x,z,ry,len){const F=LF(x,z,ry,.12);F.b('plain',0,1.05,.02,len,2.1,.03,{col:0x8c908a});for(const e of[-1,1])F.b('plain',e*len/2,1.05,.17,.03,2.1,.32,{col:0x969a94});F.b('plain',0,.05,.17,len,.1,.3,{col:0x2f7a52});for(let i=0;i<6;i++){const h=.12+i*.36;F.b('plain',0,h,.17,len-.03,.025,.31,{col:0x9a9e98});if(i<6&&h<2)medRow(F,-len/2+.04,len/2-.04,h+.013,.20)}F.b('emGreen',0,2.13,.32,len,.03,.02);F.c(0,.17,len,.34,0,2.12)}
function buildAptek(W,floor,ceil){towMats.d||(towMats.d=1);MAT.med||towMats();const y=.12,x0=-22.4,x1=-12.1,z0=-22.5,z1=-13,o={col:0x565c54};
  floor('mtile',x0,z0,x1,z1,y,5,.8,0x5a5e56);ceil('mwall',x0-.2,z0-.2,x1-.15,z1+.2,3.35,{col:0x484c46});
  W('mwall',x0-.1,z0,x0-.1,z1,0,3.35,.2,o);W('mwall',x0-.2,z0-.1,x1-.2,z0-.1,0,3.35,.2,o);W('mwall',x0-.2,z1+.1,x1-.2,z1+.1,0,3.35,.2,o);
  // vitrin: sınıq şüşə, giriş z -17.75
  for(const[a,b]of[[-22.5,-20.7],[-14.45,-13]])W('mwall',x1-.2,a,x1-.2,b,0,3.35,.12,o);for(const[a,b,g]of[[-20.7,-18.45,1],[-17.05,-14.45,0]]){box('plain',-12.16,.42,(a+b)/2,.16,.7,b-a,{col:0x2f7a52});collide(-12.16,(a+b)/2,.3,b-a,0,.8,0,{see:1});if(g){box('glassT',-12.16,1.95,(a+b)/2,.02,2.3,b-a);collide(-12.16,(a+b)/2,.1,b-a,.8,3.1,0,{see:1})}else for(let i=0;i<9;i++){const h=sr(.15,.7),u=a+.15+i*(b-a-.3)/8;box('glassT',-12.16,.77+h/2,u,.012,h,sr(.12,.24),{rx:sr(-.25,.25)});if(i%2)box('glassT',-12.16,3.05-h*.3,u,.012,h*.6,.2,{rx:sr(-.3,.3)})}}
  for(const z of[-20.7,-18.45,-17.05,-14.45])box('metal',-12.16,1.6,z,.1,3.1,.09,{col:0x4a5a50,c:1});box('metal',-12.16,3.08,-17.6,.12,.12,6.3,{col:0x4a5a50});
  // piştaxta və rəflər
  {const F=LF(-18.6,-17.6,HP,y);for(const[u,w]of[[-1.9,2.9],[2.35,2.0]]){F.b('plain',u,.5,0,w,1.0,.55,{col:0x8c908a});F.b('plain',u,.5,.29,w-.1,.7,.02,{col:0x2f7a52});F.b('con',u,1.02,0,w+.06,.04,.64,{col:0x868882});F.b('glassT',u,1.42,.22,w,.72,.014);F.c(u,0,w,.62,0,1.05)}F.r('black',-1.2,1.2,-.02,.42,.30,.05,.015,{ry:2.9});F.r('black',2.2,1.10,.05,.32,.14,.3,.02);medRow(F,-3.2,-1.7,1.045,.02);F.b('med',.02+2.0,1.5,.24,.34,.34,.01,{cell:46,cn:8})}
  medRack(-22.38,-20.3,HP,3.6);medRack(-22.38,-15.9,HP,3.6);medRack(-17.6,-22.48,0,3.8);medRack(-15.0,-13.02,Math.PI,3.4);
  // tibbi şkaf və çarpayı
  {const F=LF(-20.6,-13.3,Math.PI,y);F.b('plain',0,.95,0,.9,1.9,.42,{col:0x9ca09c});for(const e of[-1,1]){F.b('glassT',e*.22,1.25,.22,.40,1.1,.01);F.b('plain',e*.22,.35,.22,.42,.6,.02,{col:0x949894})}F.b('med',0,1.95,.0,.3,.3,.02,{cell:45,cn:8});F.c(0,0,.9,.46,0,1.9)}
  {const F=LF(-15.2,-20.6,.35,y);F.b('plain',0,1.0,0,.03,2,.9,{col:0xb8c4be});medRow(LF(-15.2,-20.6,.35+HP,y),-.4,.4,.5,.12);F.c(0,0,.3,.9,0,1.9)}
  box('med',-22.28,2.55,-18.1,.02,.6,.6,{cell:45,cn:8});for(let i=0;i<34;i++){const x=sr(-21.6,-12.8),z=sr(-22,-13.6);if(supportY(x,z,y,.12)<y+.05)mbox(srnd()*16|0,x,y+.04,z,sr(.08,.13),.05,.10,{ry:srnd()*7,bk:1})}
  shards(-13,-15.8,1.3,34);shards(-11.3,-15.6,.9,18);litter(-21.5,-12.6,-22,-13.6,12);decal('blood',-16.4,-17.4,1.7,1.7,1,y+.01);decal('spat',-20.4,-19,1.3,1.3,2,y+.01);
  // işıq: yaşıl xaç, təcili lampa
  for(const[a,b]of[[.62,.18],[.18,.62]])box('emGreen',-11.55,4.35,-21.2,.10,a,b);box('metal',-11.78,4.35,-21.2,.4,.06,.06);light(-10.9,4.2,-21.2,0x50ff9a,2.6,6,{fl:.2,halo:.8});
  box('emRed',-22.25,2.9,-13.8,.06,.1,.24);light(-21.7,2.7,-14,0xff3826,3,7,{fl:.3});tube(-16.4,3.3,-17.8,HP,.9,.45);light(-20.4,1.9,-20.4,0x70ffb0,1.2,5);
  ITEMS.push({t:'ammo',x:-19.4,z:-14.6,y:.12},{t:'med',x:-21.2,z:-18.1,y:.12})}
