// ============================================================
//  LOBBİ: əsas menyu canlı 3D səhnədə — qəhrəman, komanda, yanan küçə
//  rejim, missiya, xəritə, təchizat, personaj və bacarıq seçimi yaddaşda qalır
// ============================================================
const LO=Object.assign({mode:'h',ms:0,mp:'ich',m:'rifle',s:'pistol',b:'axe',h:'rifle',k:'ray',bg:'s'},LS.get('sm-lobby',{}));
const loSave=()=>LS.set('sm-lobby',LO);
const LB={sp:0,vs:0,drag:0,k:0,t:0,g:[0,0,0,0],ix:0,eye:null,ex:9,ey:9,fires:[],ash:0,ask:null};
const LSUB=['lmis','lmap','ltec','lper','lskl','lask'];
const mkE=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const LSVG=(d,f)=>'<svg viewBox="0 0 24 24" aria-hidden="true"'+(f?' class="f"':'')+'><path d="'+d+'"/></svg>',LCK='M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',CHV='M9 5l7 7-7 7';

// ---------- irəliləyiş: hər missiyanın başlanğıcı ayrıca yadda qalır ----------
const MIS=[[0,'Silahları götür və küçəyə çıx'],[1,'Küçə boyu “Ulduz Market”ə çat'],[2,'Arxa qapının açarını tap'],[3,'Generatoru işə sal, darvazanı aç'],[4,'Həyəti qoru, helikopteri gözlə'],[10],[11],[12],[13],[14],[15]].filter(m=>STG[m[0]]);
const misMax=()=>{const a=LS.get('sm-save'),b=LS.get('sm-shelter');return Math.max(PROF.mx||0,a?a.ck:0,b?b.ck:0,PROF.ach.shel?15:0,PROF.wins?10:0)};
const misNm=s=>s===10?'Sığınacaq: təhlükəsiz otaq':STG[s].n.replace(/^\d+\.\s*/,''),misDone=s=>s<misMax()||s===15&&!!PROF.ach.shel,misIdx=s=>MIS.findIndex(m=>m[0]===s)+1;
{const sr=saveRun;saveRun=function(){sr();const c=G.ck;if(!G.save||G.tour||EN.on||G.wave||c%10<1||c===5||SV.last!==G.save)return;if((PROF.mx||0)<c){PROF.mx=c;saveProf()}const s=LS.get(SK());if(s&&s.ck===c&&LB.sn!==c){LB.sn=c;LS.set('sm-ck'+c,s)}};
 // menyudan davam edəndə menyuda seçilmiş çətinlik işləyir
 const cr=contRun;contRun=function(sh){if(G.mode==='menu'){const k=sh===1||sh===undefined&&contSrc()[1]?'sm-shelter':'sm-save',s=LS.get(k);if(s&&s.diff!==SET.diff){s.diff=SET.diff;LS.set(k,s)}}cr(sh)}}
function misStart(s){initAudio();LB.sn=-1;G.tour=0;if(s%10===0){SH.on=s===10?1:0;return startAt(s)}
  const c=LS.get('sm-ck'+s);if(c&&c.save){c.t=Date.now();LS.set(s>=10?'sm-shelter':'sm-save',c);return contRun(s>=10?1:0)}
  SH.on=s>=10?1:0;G.save=SV.last=null;startAt(s)}

// ---------- xəritələr ----------
const LMAPS={h:[['kuce','Bakı küçələri','Hekayə, 1-ci hissə: otaq, küçə, market, dayanacaq, xəstəxana',0],['bina','Sığınacaq binası','Hekayə, 2-ci hissə: doqquzmərtəbəli yaşayış binası',10]],
 s:[['ich','İçərişəhər','Sonsuz rejim: qala divarları arasında, qaranlıqda başlayır'],['heyet','Bakı küçələri','Sonsuz rejim: xəstəxana həyətindən başlayır'],['merkez','Şəhər mərkəzi','Sonsuz rejim: metro tunelinin o biri ucundan başlayır'],['dalga','Radio həyəti','Dalğa rejimi: radionu dalğa-dalğa gələn zombilərdən qoru']]};
const mapList=()=>LMAPS[LO.mode].filter(m=>m[0]==='ich'?!!IC.R:m[0]==='merkez'?!!CT.j:true),mapOpenable=m=>m[3]!==10||misMax()>=10;
const mapCur=()=>{const L=mapList();return LO.mode==='h'?L[LO.ms>=10?1:0]:L.find(m=>m[0]===LO.mp)||L[0]};
{const ig=icGo;icGo=function(){if(LB.run==='heyet'||LB.run==='merkez')return;ig()}}

// ---------- təchizat ----------
const LSL={m:'Əsas silah',s:'Tapança',b:'Yaxın döyüş'},loSlot=k=>{const W=WP[k];return!W||W.throw||W.use||k==='ray'?'':W.melee?'b':W.slot===1?'s':'m'};
const loHas=k=>k==='pistol'||k==='axe'||k==='rifle'||k==='smg'||k==='shotgun'||!!(PROF.fw&&PROF.fw[k]);
function loFix(){for(const[k,d]of[['m','rifle'],['s','pistol'],['b','axe']])if(!WP[LO[k]]||loSlot(LO[k])!==k||!loHas(LO[k]))LO[k]=d;if(!WP[LO.h]||!loHas(LO.h))LO.h=LO.m;if(!MIS.some(m=>m[0]===LO.ms)||LO.ms>misMax())LO.ms=0;if(!LSK[LO.k])LO.k='ray';if(LO.mode!=='s')LO.mode='h'}
function loSee(){for(const k in P.own)if(P.own[k]&&loSlot(k)&&!loHas(k)){(PROF.fw??={})[k]=1;saveProf()}}
{const um=updMeta;updMeta=function(dt){if(G.mode==='play'&&G.frame%50===0)loSee();um(dt)}}
// yeni başlayanda seçilmiş silahlar verilir: hekayədə tapança və soyuq silah, sağqalmada əsas silah da
function loGive(){const put=k=>{const g=WP[k].slot;for(const o in P.own)if(o!==k&&o!=='pistol'&&P.own[o]&&WP[o]&&WP[o].slot===g&&loSlot(o))P.own[o]=0;P.own[k]=1;P.ammo[k]??=ammo0()[k]};
  if(LO.b!=='axe')put(LO.b);if(LO.s!=='pistol'){put(LO.s);if(P.w==='pistol')P.w=LO.s}if((EN.on||G.wave)&&LO.m!=='rifle'){put(LO.m);P.w=LO.m}HUD.dirty=1}
{const sa=startAt;startAt=function(s){const fresh=s%10===0||!G.save;heroGun('rifle');HERO.ix=0;HERO.gx=HERO.gy=0;eyeSet(0,0);LB.fire(0);sa(s);if(fresh&&!G.tour||G.wave)loGive();if(fresh&&EN.on)checkpoint()}}

// ---------- seriya mükafatı seçimi ----------
const LSK={ray:['Yanar-10','Hər şeyi külə döndərən enerji silahı, '+RAYT+' saniyə','M13 2L5 13h6l-1 9 9-13h-6z'],med:['Tibbi yardım','Sənin və komandanın canı tam dolur, +1 ilk yardım','M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],ammo:['Sursat dəstəyi','Silahlarının ehtiyat patronu artır, +1 Molotov','M6 21V10c0-4 2-6 2-7 0 1 2 3 2 7v11zM14 21V10c0-4 2-6 2-7 0 1 2 3 2 7v11z']};
{const ro=rayOn;rayOn=function(){if(LO.k==='ray'||!LSK[LO.k])return ro();RAY.n=0;ach('ray');sound('rayUp',null,.6);
  if(LO.k==='med'){P.hp=Math.max(P.hp,100);P.ammo.med.m=Math.min(Math.max(GK.med,P.ammo.med.m),P.ammo.med.m+1);P.own.med=1;for(const m of M)if(!m.down)m.hp=100;HUD.note('Seriya '+RAYN+'! Tibbi yardım: can tam doldu')}
  else{for(const k in P.own){const W=WP[k],a=P.ammo[k];if(P.own[k]&&a&&W&&W.max&&W.max<1e4){const X=W.max*GK.am|0;a.r=Math.max(a.r,Math.min(X,a.r+Math.ceil(X*.5)))}}tkGive(1);P.own.molotov=1;P.ammo.molotov.m=Math.max(P.ammo.molotov.m,Math.min(GK.mol,P.ammo.molotov.m+1));HUD.note('Seriya '+RAYN+'! Sursat dəstəyi gəldi')}HUD.dirty=1}}

// ---------- gözlər: göz almaları modeldə ayrıca səthdir, mərkəzi ətrafında çevrilir ----------
function eyeInit(){const g=KIT.hero.lods[0],p=g.attributes.position,ix=g.index.array,N=p.count,id=new Int32Array(N),key=new Map();for(let i=0;i<N;i++){if(p.getY(i)<1.55){id[i]=-1;continue}const k=p.getX(i).toFixed(4)+p.getY(i).toFixed(4)+p.getZ(i).toFixed(4);if(!key.has(k))key.set(k,i);id[i]=key.get(k)}
  const f=i=>{while(id[i]!==i)i=id[i]=id[id[i]];return i};for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];if(id[a]<0||id[b]<0||id[c]<0)continue;id[f(b)]=f(a);id[f(c)]=f(a)}
  const C=new Map();for(let i=0;i<N;i++)if(id[i]>=0){const r=f(i);C.has(r)?C.get(r).push(i):C.set(r,[i])}
  const E=[];for(const L of C.values()){if(L.length<12||L.length>60)continue;const b=[9,-9,9,-9,9,-9];for(const i of L){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y);b[4]=Math.min(b[4],z);b[5]=Math.max(b[5],z)}
    const w=b[1]-b[0],cx=(b[0]+b[1])/2;if(w>.022&&w<.04&&Math.abs(cx)>.02&&Math.abs(cx)<.045&&b[3]-b[2]<.04&&b[5]-b[4]<.02&&b[4]>.02)E.push({i:L,c:V3(cx,(b[2]+b[3])/2,b[5]-w*.52),o:L.map(i=>V3(p.getX(i),p.getY(i),p.getZ(i)))})}
  if(E.length===2)LB.eye={p,E}}
function eyeSet(x,y){const e=LB.eye;if(!e||Math.abs(x-LB.ex)+Math.abs(y-LB.ey)<.004)return;LB.ex=x;LB.ey=y;_e.set(x,y,0,'YXZ');for(const q of e.E){let a=1e9,b=0;q.i.forEach((i,j)=>{_a.copy(q.o[j]).sub(q.c).applyEuler(_e).add(q.c);e.p.setXYZ(i,_a.x,_a.y,_a.z);a=Math.min(a,i);b=Math.max(b,i)});if(b-a<900)e.p.addUpdateRange?.(a*3,(b-a+1)*3)}e.p.needsUpdate=true}

// ---------- fon: köhnə menyunun hərəkətli şəkli (yalnız tam versiyada); qəhrəman lazım olan bölmələrdə canlı 3D ----------
const MV={v:$('mvid'),w:false,on:false,tap:!!window.AndroidApp},MVS=['menu','lask','exit','achv','about','ctrl','sett'];
if(MV.v){MV.v.querySelector('source:last-of-type').addEventListener('error',()=>{$('mv')?.remove();MV.v=null;MV.on=false;LB.ui&&lobDraw()});for(const e of['pointerdown','keydown'])addEventListener(e,()=>{MV.tap=true;setTimeout(mvUpd,0)},true);document.addEventListener('visibilitychange',()=>mvUpd())}
function mvUpd(){const v=MV.v,on=!!$('mv')&&LO.bg!=='3d'&&G.mode==='menu'&&MVS.includes(cur);if(on!==MV.on){MV.on=on;$('mv').classList.toggle('on',on)}if(!v)return;const w=on&&!document.hidden&&$('load').classList.contains('gone');
  if(w){v.volume=clamp(AU.vol*AU.mus*1.6);const m=!MV.tap||v.volume<=0;if(v.muted!==m)v.muted=m}
  if(w&&!MV.ok&&!v._f){v._f=1;/* video yalnız ilk kadrı gələndən sonra görünür: telefon onu aça bilmirsə, altındakı şəkil qalır */const ok=()=>{if(MV.ok)return;MV.ok=1;v.style.opacity=1};v.requestVideoFrameCallback?v.requestVideoFrameCallback(ok):v.addEventListener('timeupdate',()=>{if(v.currentTime>.1)ok()})}
  if(w!==MV.w){MV.w=w;if(w)v.play().catch(()=>{if(MV.w&&MV.v){v.muted=true;MV.tap=false;v.play().catch(()=>{})}});else v.pause()}}
// ---------- səhnə ----------
const LBS={x:-.6,z:-13.5};
CREW.splice(0,3,[-1.75,-2.5,.28],[1.92,-2.8,-.26],[1.12,-4.1,-.14]);
LB.fire=on=>{for(const f of LB.fires)f.on=!!on};
{const tm=toMenu;toMenu=function(){if(profT){profT=0;LS.set('sm-prof',PROF)}tm();while(Z.length)recycle(Z[0],0);HERO.p.set(LBS.x,0,LBS.z);menuCrew();LB.sp=LB.vs=0;LB.t=0;LB.k=0;loFix();heroGun(LO.h);heroLayer(0);LB.fire(1);lobDraw()}}
{const bs=bagShow;bagShow=function(on){bs(on);if(!on)HERO.yaw=HERO.aimY=LB.sp}}
const lerpK=(a,b,k)=>a+(b-a)*Math.min(1,k);
menuCam=function(dt){const t=U.time.value,H=HERO.p,wide=W0/H0,sub=LSUB.includes(cur)&&cur!=='lask'?1:0;LB.k=lerpK(LB.k,sub,dt*5);const k=sstep(0,1,LB.k),F=lerp(33,30,k),D=4.3-.3*k,ox=(wide>1.5?-1.02:-.6)*k;
  cam.position.set(H.x+ox+Math.sin(t*.13)*.12,1.22+Math.sin(t*.21)*.03,H.z+D);cam.up.set(0,1,0);cam.lookAt(H.x+ox+Math.sin(t*.13)*.03,.90,H.z);flash.position.set(-1.5,1.3,.2);flash.target.position.set(.35,-.05,-3.6);flash.intensity=30;
  FX.ml.position.set(H.x+.25,2.5,H.z-.95);FX.ml.intensity=12+Math.sin(t*11)*1.1+Math.sin(t*17.3)*.8;
  if(Math.random()<dt*16*Q.partK)FX.ember(H.x+rnd(-4,4),rnd(0,1.8),H.z+rnd(-5,1.4));if(Math.random()<dt*2.4*Q.partK)FX.smoke(H.x+rnd(-3,3),.05,H.z+rnd(-5,-2.4));
  // havada uçan kül
  if(Math.random()<dt*22*Q.partK)FX.N.add(H.x+rnd(-4.5,4.5),rnd(1.6,3.6),H.z+rnd(-4,2.4),rnd(-.35,.15),rnd(-.25,-.05),rnd(-.1,.2),rnd(4,7),LB.as);
  if(Math.abs(cam.fov-F)>.01){cam.fov=F;cam.updateProjectionMatrix();FX.uH.value=RH()/(2*Math.tan(F*Math.PI/360))}P.dyaw=P.dpit=0;
  if(!LB.drag){LB.sp+=LB.vs*dt;LB.vs*=Math.exp(-dt*3.2)}lobGaze(dt);HERO.yaw=HERO.aimY=LB.sp;HERO.t+=dt;animM(HERO,dt);if(HERO.r.root.visible)for(const m of M){m.t+=dt;animM(m,dt)}
  if(SHOW.g&&SHOW.g.visible){SHOW.g.position.set(wide>2?.40:wide>1.5?.33:.24,.06,-1);SHOW.sp.rotation.set(.10+Math.sin(t*.4)*.12,1.57+Math.sin(t*.55)*.5,0);VMB.value=1.5}};
// baxış: kameraya, silaha, yana; gözlər başdan tez dönür
function lobGaze(dt){const h=HERO,g=LB.g;LB.t+=dt;const c=LB.t%14,f=Math.abs(Math.atan2(Math.sin(LB.sp),Math.cos(LB.sp)))<1.1?1:0,w=c>5&&c<7.6,sd=c>10.4&&c<11.6?((LB.t/14|0)%2?1:-1):0,y0=f?-LB.sp:0;
  const tx=w?.34:-.10+Math.sin(LB.t*.7)*.025,ty=w?.10:clamp(y0,-.75,.75)-.12+sd*.38+Math.sin(LB.t*.43)*.05,ex=w?.20:.02+Math.sin(LB.t*1.9)*.02,ey=w?.10:sd*.24+Math.sin(LB.t*1.3)*.05;
  g[0]=lerpK(g[0],tx,dt*3.4);g[1]=lerpK(g[1],ty,dt*3.4);g[2]=lerpK(g[2],ex,dt*11);g[3]=lerpK(g[3],ey,dt*11);LB.ix=lerpK(LB.ix,w?1:0,dt*3);h.gx=g[0];h.gy=g[1];h.ix=LB.ix;h.aimP=-.3;h.tz=null;h.cr=0;if(h.r===h.suit||!h.suit)eyeSet(g[2],g[3])}
function lobDragOn(e){let x=0,t0=0;const X=v=>rot?v.clientY:v.clientX;e.addEventListener('pointerdown',v=>{LB.drag=1;LB.vs=0;x=X(v);t0=performance.now();e.setPointerCapture(v.pointerId)});e.addEventListener('pointermove',v=>{if(!LB.drag)return;const q=X(v),n=performance.now(),d=(q-x)*.0105;LB.sp+=d;LB.vs=clamp(lerp(LB.vs,d/Math.max(.008,(n-t0)/1000),.4),-9,9);x=q;t0=n});for(const k of['pointerup','pointercancel'])e.addEventListener(k,()=>{LB.drag=0;if(performance.now()-t0>90)LB.vs=0})}

// ---------- ekran yazıları ----------
{const cb=contBtn;contBtn=function(){cb();LB.ui&&lobDraw()};const mi=menuInfo;menuInfo=function(){mi();LB.ui&&lobDraw()}}
function lobDraw(){if(!LB.ui)return;const st=LO.mode==='h',mp=mapCur(),b=$('bCont');for(const q of document.querySelectorAll('#menu [data-a=lmode]'))q.setAttribute('aria-pressed',q.dataset.v===LO.mode);
  $('mMp').textContent=mp[1];$('lbD').replaceChildren(...DIFF.map((d,i)=>{const q=mkE('button','',d.n);q.dataset.a='ldiff';q.dataset.v=i;q.setAttribute('aria-pressed',SET.diff===i);return q}));
  let s,cs;if(st){s=contSrc()[0];cs=s&&misNm(s.ck);const m=s?s.ck:LO.ms;$('mMs').textContent=misNm(m);$('mMl').textContent='Missiya '+misIdx(m)+' / '+MIS.length;$('mSt').textContent=misIdx(LO.ms)+'. '+misNm(LO.ms)}
  else{const w=mp[0]==='dalga';s=!w&&enSave();cs=s&&'Gün '+s.save.en.day;$('mMs').textContent=w?'Radionu qoru':'Radio tapşırıqları';$('mMl').textContent=w?(PROF.wave?'Rekord: dalğa '+PROF.wave:'Dalğa rejimi'):PROF.day?'Rekord: gün '+PROF.day:'Sonsuz rejim';$('mSt').textContent=w?'1-ci dalğa':'Gün 1'}
  b.hidden=false;b.disabled=!s;const f=$('mBg');f.hidden=!$('mv');f.querySelector('span').textContent=LO.bg==='3d'?'Şəkil fonu':'3D qəhrəman';$('mCt').textContent=s?cs:'Hələ yazı yoxdur'}
const LTT={lmis:'Missiyalar',lmap:'Xəritə seçimi',ltec:'Təchizat',lper:'Personaj seçimi',lskl:'Xüsusi bacarıqlar'};
const card=(o)=>{const b=mkE('button','lc'+(o.on?' on':'')+(o.lk?' lk':'')+(o.c?' '+o.c:''));b.disabled=!!o.lk;for(const k in o.d||{})b.dataset[k]=o.d[k];if(o.img){const i=mkE('img');i.src=o.img;i.alt='';b.append(i)}else if(o.svg){const i=mkE('i');i.innerHTML=o.svg;b.append(i)}const t=mkE('span','lt');t.append(mkE('b','',o.t));if(o.s)t.append(mkE('span','',o.s));b.append(t);if(o.r){const r=mkE('em','',o.r);b.append(r)}if(o.lk){const i=mkE('i','lkk');i.innerHTML=LSVG(LCK);b.append(i)}return b};
const LDR={
 lmis(p){const mx=misMax();p.append(...MIS.map(([s,d],i)=>{const lk=s>mx,dn=misDone(s);return card({t:(i+1)+'. '+misNm(s),s:lk?'Əvvəl '+(s===10?'birinci hissəni bitir':'“'+misNm(MIS[i-1][0])+'” bitməlidir'):d||(typeof STG[s].o==='string'?STG[s].o:'Sığınacaq binası'),r:lk?'Bağlı':LO.ms===s?'Seçilib':dn?'Tamamlanıb':'Cari',lk,on:LO.ms===s,d:{a:'lms',v:s},svg:LSVG(dn?'M5 12.500l5 5L19.500 7':s===mx?'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0':lk?LCK:'M8 5l10 7-10 7z')})}))},
 lmap(p){const m=mapCur();p.className='lbb gr';p.append(...mapList().map(x=>{const lk=!mapOpenable(x);return card({c:'mp',t:x[1],s:lk?'Birinci hissəni bitirəndə açılır':x[2],lk,on:x===m,d:{a:'lmp',v:x[0]},img:$('d-mp-'+x[0])?.textContent||null,svg:LSVG('M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500')})}))},
 ltec(p){for(const q of['m','s','b']){const L=WORDER.filter(k=>loSlot(k)===q),H=L.filter(loHas),r=mkE('div','lrw');p.append(mkE('h3','',LSL[q]),r);r.append(...H.map(k=>card({c:'gn',t:WP[k].n,on:LO[q]===k,d:{a:'lgun',v:k},img:gunIcon(k)})));if(L.length>H.length)r.append(mkE('p','lno','Daha '+(L.length-H.length)+' silah oyunda tapılanda burada açılacaq'))}
  const l=lvl();p.append(mkE('h3','','Ləvazimat'),mkE('p','lin','İlk yardım: '+(l>=3?2:1)+' · Molotov: '+(l>=5?2:l>=2?1:0)+(l>=7?' · Ehtiyat sursat +50%':'')),mkE('p','lin dm','Hekayədə tapança və soyuq silahla başlayırsan, əsas silahı oyunda tapırsan. Sağqalma rejimində əsas silah da əvvəldən səndə olur.'))},
 lper(p){const s=UNI.s,f=!!KIT.forma,on=f&&s.got&&s.on,q=on&&s.q&&s.sk;p.append(card({t:'Köhnə geyim',s:'Papaq, maska və köhnə gödəkcə',on:!on,r:!on?'Geyinilib':'',d:{a:'lsui',v:0},svg:LSVG('M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z')}));
  if(f)p.append(card({t:'Hərbi forma',s:s.got?'Zədəni 36% azaldır, addım səsi azdır':'Hekayənin ilk otağında Murad götürür',lk:!s.got,on:on&&!q,r:on&&!q?'Geyinilib':'',d:{a:'lsui',v:1},img:UIC.jilet||null}),card({t:'Qara forma',s:s.q?'Hərbi formanın üstünlükləri, zombilər səni gec görür':'Şəhərdə tapılır',lk:!s.got||!s.q,on:!!q,r:q?'Geyinilib':'',d:{a:'lsui',v:2},img:UIC.debilqe||null}));
  if(f)p.append(card({c:'ln',t:'Çanta',s:'Formanın hissələrinə bax',d:{a:'bag'},img:UIC.canta||null,svg:LSVG('M7 8h10l2 12H5zM9 8a3 3 0 0 1 6 0')}));p.append(mkE('p','lin dm','Qəhrəmanı barmaqla sürüşdürüb hər tərəfdən baxa bilərsən.'))},
 lskl(p){p.append(mkE('h3','','Seriya mükafatı'),mkE('p','lin','Aralarında '+RAYGAP+' saniyədən çox fasilə olmadan '+RAYN+' zombi öldür, seçdiyin mükafat gəlsin.'));p.append(...Object.keys(LSK).map(k=>card({t:LSK[k][0],s:LSK[k][1],on:LO.k===k,r:LO.k===k?'Seçilib':'',d:{a:'lstk',v:k},svg:LSVG(LSK[k][2])})));const l=lvl();p.append(mkE('h3','','Səviyyə bacarıqları'),card({t:'Səviyyə '+l+' · '+lvName(l),s:PROF.xp+' / '+lvXp(l+1)+' təcrübə',r:'Nailiyyətlər',d:{a:'achv'},svg:LSVG('M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.500a3.500 3.500 0 0 0 4 4M17 6h3.500a3.500 3.500 0 0 1-4 4M12 14v4M8 20.500h8')}));
  p.append(...PERK.map(([n,t])=>{const d=mkE('div','lc ro'+(l>=n?'':' lk')),i=mkE('i'),x=mkE('span','lt');i.innerHTML=LSVG(l>=n?'M5 12.500l5 5L19.500 7':LCK);x.append(mkE('b','',t));d.append(i,x,mkE('em','',l>=n?'Açıqdır':'Səviyyə '+n));return d}))}};
function lobPanel(id){const p=$(id).querySelector('.lbb'),y=p.scrollTop,xs=[...p.querySelectorAll('.lrw')].map(r=>r.scrollLeft);p.className='lbb';p.replaceChildren();LDR[id](p);p.scrollTop=y;[...p.querySelectorAll('.lrw')].forEach((r,i)=>r.scrollLeft=xs[i]||0)}
{const sh=show;show=function(id){if(LDR[id])lobPanel(id);if(id==='menu')lobDraw();sh(id);document.body.classList.toggle('lob',G.mode==='menu');if(id==='weap')lobWeap();mvUpd()}}
// silah anbarı: seçilmiş silahı təchizata qoymaq və təkmilləşdirmək
function lobWeap(){const k=selW,q=loSlot(k),b=$('wEq'),m=G.mode==='menu';b.hidden=!m||!q;$('wUp').hidden=!upAble(k);if(!q)return;const h=loHas(k),on=LO[q]===k;b.disabled=!h||on;b.textContent=!h?'Oyunda tapılmalıdır':on?'Təchizatdadır':'Təchizata qoy';if(m)for(const x of $('wl').children)x.classList.toggle('no',!!loSlot(x.dataset.w)&&!loHas(x.dataset.w))}
{const pw=pickW;pickW=function(k){pw(k);lobWeap()}}
function loPick(k){const q=loSlot(k);if(!q||!loHas(k))return;LO[q]=LO.h=k;loSave();heroGun(k);heroLayer(0);sound('pick',null,.5)}
function lobGo(f){if(LB.bz)return;if(window.__test)return f();LB.bz=1;if(TOUCH)goFull();const e=$('fade');e.classList.add('on');setTimeout(()=>{LB.bz=0;try{f()}finally{setTimeout(()=>e.classList.remove('on'),60)}},300)}
function lobAsk(t,x,y,f,c){$('askh').textContent=t;$('askp').textContent=x;$('askY').textContent=y;$('askC').hidden=!c;LB.ask=f;go('lask')}
function lobStart(){const st=LO.mode==='h',mp=mapCur()[0];if(st){const s=LO.ms,o=LS.get(s>=10?'sm-shelter':'sm-save'),f=()=>{LB.run='';misStart(s)};return o&&STG[o.ck]?lobAsk('Yenidən başlansın?','Yadda saxlanmış oyunun var: “'+misNm(o.ck)+'”. “'+misNm(s)+'” missiyasına başlasan, o yazı silinəcək.','Başla',f,1):lobGo(f)}
  if(mp==='dalga')return lobGo(()=>{LB.run='';waveStart()});const e=enSave(),f=()=>{LS.del('sm-endl');lobEnd(mp)};return e?lobAsk('Yenidən başlansın?','Sonsuz rejimdə “Gün '+e.save.en.day+'” yazısı var. Yeni başlasan, o silinəcək.','Başla',f,1):lobGo(f)}
function lobEnd(mp){LB.run=mp;try{enStart();if(mp==='merkez'&&!CT.on)ctTo(true)}finally{LB.run=''}}
function lobCont(){if(LO.mode==='h')return contSrc()[0]&&lobGo(()=>{LB.run='';LB.sn=-1;contRun()});const mp=mapCur()[0];if(mp!=='dalga'&&enSave())lobGo(()=>lobEnd(mp))}
const setTo=(t,s)=>()=>{go('sett');settTab(t,s)};
const LACT={start:lobStart,lbg(){LO.bg=LO.bg==='3d'?'s':'3d';loSave();mvUpd();lobDraw()},cont:lobCont,lmode(b){LO.mode=b.dataset.v;loSave();lobDraw()},ldiff(b){SET.diff=+b.dataset.v;saveSet();SEG.sD&&SEG.sD();lobDraw()},
 lmis(){if(LO.mode!=='h'){LO.mode='h';loSave()}go('lmis')},lmap(){go('lmap')},ltec(){go('ltec')},lper(){go('lper')},lskl(){go('lskl')},
 lms(b){LO.ms=+b.dataset.v;loSave();lobPanel('lmis')},lmp(b){const v=b.dataset.v;if(LO.mode==='h')LO.ms=v==='bina'?10:LO.ms<10?LO.ms:0;else LO.mp=v;loSave();lobPanel('lmap')},
 lgun(b){loPick(b.dataset.v);lobPanel('ltec')},lstk(b){LO.k=b.dataset.v;loSave();lobPanel('lskl')},
 lsui(b){const v=+b.dataset.v;UNI.s.on=v?1:0;if(v)UNI.s.sk=v===2?1:0;uniSave();skinSet();uniWear(UNI.s.on);gearCalc();heroLayer(0);sound('pick',null,.5);lobPanel('lper')},
 wEq(){loPick(selW);lobWeap()},wUp(){UPG.k=selW;go('upg');upDraw()},
 askY(){const f=LB.ask;LB.ask=null;stack.pop();f&&lobGo(f)},askC(){stack.pop();lobCont()},sgen:setTo('gen'),svid:setTo('vid','qual'),saud:setTo('aud'),sctl:setTo('ctl')};
function lobInit(){LB.as={c:[.34,.32,.30],s0:.030,s1:.022,a:.85,g:.02,dr:.15,fi:.5};const m=$('menu');for(const id of Object.keys(LTT)){const s=mkE('section','scr lbs');s.id=id;const w=mkE('div','lbw'),h=mkE('header'),b=mkE('button','lbk');b.dataset.a='back';b.setAttribute('aria-label','Geri');b.innerHTML=LSVG('M15 5l-7 7 7 7');h.append(b,mkE('h2','',LTT[id]));w.append(h,mkE('div','lbb'));const d=mkE('div','lbd');s.append(d,w);m.after(s);lobDragOn(d)}
  lobDragOn(m.querySelector('.lbd'));
  // səhnəyə yaxın əlavə alov: yalnız menyuda yanır
  for(const[x,y,z,s]of LBF){const f={p:V3(x,y,z),s,on:false};FIRES.push(f);LB.fires.push(f)}
  eyeInit();LB.ui=1;loFix();lobDraw()}
const LBF=[[-4.5,1.05,-27.4,1.05],[-1.9,.98,-19.9,.42]];
{const bu=buildUI;buildUI=function(){bu();lobInit()}}
