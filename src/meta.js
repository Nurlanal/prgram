// =====================================================================
//  YADDAŞ, TƏCRÜBƏ, NAİLİYYƏTLƏR, QEYDLƏR, ƏLAVƏ PARAMETRLƏR, DÜYMƏ YERLƏŞDİRMƏ
// =====================================================================
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
// ---------- avtomatik yaddaş ----------
const SV={last:null};
const SK=()=>EN.on?'sm-endl':SH.on?'sm-shelter':'sm-save';
function saveRun(){if(!G.save||G.ck%10<1||SH.on&&SH.done)return;SV.last=G.save;LS.set(SK(),{v:1,t:Date.now(),ck:G.ck,save:G.save,diff:SET.diff,s:{kills:G.kills,heads:G.heads,shots:G.shots,hits:G.hits,time:G.time},n:[...NT.got]});contBtn()}
function clearRun(){LS.del(SK());contBtn()}
// ən son yazılan hissə davam etdirilir: şəhər və ya sığınacaq
const contSrc=()=>{const a=LS.get('sm-save'),b=LS.get('sm-shelter');return b&&(!a||(b.t||0)>(a.t||0))?[b,1]:[a,0]};
function contBtn(){const s=contSrc()[0],b=$('bCont');if(!b)return;b.hidden=!s;if(s)$('mCt').textContent=STG[s.ck].n;}
function menuInfo(){const k=Object.keys(ACH);$('mAc').textContent=k.filter(q=>PROF.ach[q]).length+' / '+k.length+' açılıb'}
function contRun(sh){G.tour=0;SH.on=sh===1||sh===undefined&&contSrc()[1]?1:0;const s=LS.get(SK());if(!s||s.v!==1||!STG[s.ck])return clearRun();initAudio();for(const k in s.save.ammo){const a=s.save.ammo[k];if(k==='pistol')a.r=Infinity;else a.r=a.r??0;a.m=a.m??0}G.save=SV.last=s.save;G.ck=s.ck;SET.diff=s.diff;Object.assign(G,s.s);NT.got=new Set(s.n);startAt(s.ck);noteVis()}
// ---------- təcrübə ----------
const PROF=Object.assign({xp:0,kills:0,wins:0,ach:{}},LS.get('sm-prof',{}));
const LVN=['Sağ qalan','Gözətçi','Döyüşçü','Kəşfiyyatçı','Veteran','Komandir','Əfsanə'],lvl=()=>1+Math.floor(Math.sqrt(PROF.xp/180)),lvXp=l=>180*(l-1)*(l-1),lvName=l=>LVN[Math.min(LVN.length-1,(l-1)/2|0)];
const PERK=[[2,'Oyuna 1 Molotovla başla'],[3,'Oyuna 2 ilk yardım dəsti ilə başla'],[5,'Oyuna 2 Molotovla başla'],[7,'Bütün silahlara ehtiyat sursat +50%']];
const ACH={kill1:['İlk zərbə','İlk yoluxmuşu məhv et'],head10:['Dəqiq əl','Bir oyunda 10 başa atəş'],ray:['Yanar-10','Seriya mükafatını qazan'],bru:['Nəhəng ovçusu','Nəhəngi məhv et'],boom:['Təhlükəsiz məsafə','İş geyimli yoluxmuşu 6 metrdən uzaqda öldür'],rev:['Yoldaşlıq','Komanda yoldaşını qaldır'],notes:['Arxivçi','Bütün qeydləri tap'],win:['Təxliyə','Missiyanı tamamla'],shel:['Sığınacaq','Komandanı 9-cu mərtəbədəki mənzilə çatdır'],clean:['Yaralanmadan','Bir dəfə də yıxılmadan qalib gəl'],hard:['Dəmir iradə','Çətin səviyyədə qalib gəl'],k500:['Təmizləyici','Cəmi 500 yoluxmuş məhv et']};
let profT=0;const saveProf=()=>{profT=1};
function addXP(n){const a=lvl();PROF.xp+=n;saveProf();const b=lvl();if(b>a){const p=PERK.find(q=>q[0]===b);toast('Səviyyə '+b+' — '+lvName(b),p?p[1]:'Təcrübə artır')}}
function ach(k){if(PROF.ach[k])return;PROF.ach[k]=1;addXP(50);toast('Nailiyyət: '+ACH[k][0],ACH[k][1])}
const TQ=[];let tT=0;function toast(a,b){TQ.push([a,b])}
function updMeta(dt){tT-=dt;const e=$('toast');if(tT<=0){if(e.classList.contains('on')){e.classList.remove('on');tT=.4}else if(TQ.length){const[a,b]=TQ.shift();e.replaceChildren(Object.assign(document.createElement('b'),{textContent:a}),Object.assign(document.createElement('span'),{textContent:b}));e.classList.add('on');tT=3.2;sound('beep',null,.25,{rev:0})}}
  if(G.mode==='play'&&G.frame%30===0){if(G.save&&G.save!==SV.last)saveRun();if(profT){profT=0;LS.set('sm-prof',PROF)}noteNear()}}
function perks(){const l=lvl();if(l>=2){P.own.molotov=1;P.ammo.molotov.m=l>=5?2:1}if(l>=3)P.ammo.med.m=2;if(l>=7)for(const k of WORDER.filter(k=>WP[k].max&&WP[k].max<1e4&&P.ammo[k]))P.ammo[k].r=Math.min(WP[k].max,P.ammo[k].r*1.5|0)}
function metaKill(q,src,part){if(src&&src!==P)return;PROF.kills++;addXP(({bru:120,scr:30,crw:14}[q.t]||10)+(part===1?5:0));ach('kill1');if(G.heads>=10)ach('head10');if(q.t==='bru')ach('bru');if(q.r.k.name===BOOM&&q.p.distanceTo(P.p)>6)ach('boom');if(PROF.kills>=500)ach('k500')}
function metaWin(){PROF.wins++;addXP(400);ach('win');if(!P.downs)ach('clean');if(SET.diff===2)ach('hard');LS.set('sm-prof',PROF);clearRun()}
function achScreen(){const l=lvl(),a=lvXp(l),b=lvXp(l+1),h=[];const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  $('lvh').textContent='Səviyyə '+l+' — '+lvName(l);$('lvb').style.transform=`scaleX(${clamp((PROF.xp-a)/(b-a))})`;$('lvx').textContent=PROF.xp+' / '+b+' təcrübə · '+PROF.kills+' yoluxmuş · '+PROF.wins+' qələbə';
  $('lvp').replaceChildren(...PERK.map(([n,t])=>{const d=mk('div',l>=n?'ok':'');d.append(mk('b','','Səviyyə '+n),mk('span','',t));return d}));
  $('acl').replaceChildren(...Object.keys(ACH).map(k=>{const d=mk('div',PROF.ach[k]?'ok':'');d.append(mk('b','',ACH[k][0]),mk('span','',ACH[k][1]));return d}))}
// ---------- əlavə tapşırıq: qeydlər ----------
const NT={got:new Set(),L:[
 [2.6,1.0,9.6,'Qeyd 1: Sığınacaq','“Üçüncü gündür işıq yoxdur. Onlar səsə gəlir. Balta güllədən etibarlıdır.”'],
 [-9.4,0,-46,'Qeyd 2: Küçə','“Sarı jiletli fəhlələrə yaxın getməyin. Rəşid onu kürəklə vurdu, ikisi də qana boyandı.”'],
 [26,0,-78,'Qeyd 3: Market','“Açarı işçi otağında gizlətdim. Siqnalizasiya hələ işləyir — şüşəyə toxunma.”'],
 [90,-4,-100,'Qeyd 4: Dayanacaq','“Generator işə düşəndə nəhəng oyanır. Darvaza tam açılana qədər divara söykən.”'],
 [101,0,-150,'Qeyd 5: Həyət','“Həkim Leyla: peyvənd nümunəsi helikopterdədir. Kim sağ qalsa, onu Gəncəyə çatdırsın.”']],m:[]};
function initNotes(){const t=canvasTex(128,160,g=>{g.fillStyle='#d9ceb0';g.fillRect(0,0,128,160);g.fillStyle='#4a4334';for(let i=0;i<11;i++)g.fillRect(12,16+i*12,70+(i*37%34),3);g.fillStyle='rgba(120,20,10,.7)';g.beginPath();g.arc(98,132,16,0,7);g.fill()}),mt=new THREE.MeshStandardMaterial({map:t,roughness:.9,side:THREE.DoubleSide,emissive:0x6a5c3a,emissiveMap:t,emissiveIntensity:.55});
  for(const n of NT.L){// ən yaxın gedilə bilən nöqtə
    if(n[1]===0||n[1]===-4){let b=null,bd=1e9;for(let dx=-6;dx<=6;dx+=.5)for(let dz=-6;dz<=6;dz+=.5){const x=n[0]+dx,z=n[2]+dz,j=navI(x,z);if(j<0||!NAV.walk[j]||NAV.cost[j]||!FLOW)continue;const d=dx*dx+dz*dz;if(d<bd){bd=d;b=[x,z]}}if(b){n[0]=b[0];n[2]=b[1]}n[1]=groundY(n[0],n[2])+.03}
    const m=new THREE.Mesh(new THREE.PlaneGeometry(.24,.3),mt);m.rotation.set(-Math.PI/2,0,n[0]*3%6);m.position.set(n[0],n[1]+.01,n[2]);scene.add(m);NT.m.push(m)}}
const noteVis=()=>NT.m.forEach((m,i)=>m.visible=!NT.got.has(i));
function noteNear(){NT.L.forEach((n,i)=>{NT.m[i].visible=!NT.got.has(i)&&Math.hypot(n[0]-cam.position.x,n[2]-cam.position.z)<32})}
function readNote(i){NT.got.add(i);NT.m[i].visible=false;const n=NT.L[i];HUD.say(n[3],n[4],7.5,'#ffd98a');HUD.note('Əlavə tapşırıq: qeydlər '+NT.got.size+' / '+NT.L.length);sound('pick',null,.6);addXP(40);if(NT.got.size===NT.L.length)ach('notes')}
// ---------- qrafika üstələmələri ----------
PRE.ultra={ip:2.6,shadow:2,cull:175,lights:8,partK:1.5,rain:4200,maxZ:28,post:2,lodD:32,refl:3,vol:2,pr:3,hrtf:true,msaa:TOUCH?0:8};
// Telefonda bütün pillələr eyni işıq sayı ilə işləyir: say dəyişsə bütün şeyderlər yenidən yığılır və oyun saniyələrlə donur.
// "Ultra" telefonda fiziki ekranın tam ayırdetməsini yox, çipin daşıya bildiyi həddi götürür
if(TOUCH){PRE.high.lights=PRE.ultra.lights=PRE.med.lights;Object.assign(PRE.ultra,{cull:150,partK:1.25,rain:3200,maxZ:26,lodD:24,refl:2,pr:3,ip:2.35});Object.assign(PRE.high,{cull:125,maxZ:24})}
function fxOver(){const n=SET.sh;if(n===0)Q.shadow=0;else if(n)Q.shadow=n;if(SET.rf===false)Q.refl=0;if(SET.vl===false)Q.vol=0;if(SET.pk&&SET.pk!==1){Q.partK*=SET.pk;Q.rain=Math.round(Q.rain*Math.min(1,SET.pk))}if(SET.aa===false)Q.msaa=0;if(SET.vd)Q.cull=Math.round(Q.cull*SET.vd);Q.bloom=SET.bl!==false;
  const sz=SET.q==='ultra'?(TOUCH?2048:4096):TOUCH||n===1?1024:2048;if(moon.shadow.mapSize.x!==sz){moon.shadow.mapSize.set(sz,sz);moon.shadow.map?.dispose();moon.shadow.map=null;const f=Math.max(512,sz>>1);flash.shadow.mapSize.set(f,f);flash.shadow.map?.dispose();flash.shadow.map=null}}
// ---------- düymə yerləşdirmə ----------
const LAY={on:false,back:null};
// düymə düzülüşü dəyişib: köhnə sürüşdürmələr yeni yerlərə uyğun deyil
delete SET.cam3; // 3-cü şəxs görünüşü ləğv olunub: köhnə seçim 1-ci/2-ci kameraya qayıdır
if(SET.lv===2){for(const k of['bGa','bBr','bHb','bHr'])if(SET.lay)delete SET.lay[k];SET.lv=3}if(SET.lv!==3&&SET.lv!==4)SET.lay={};
// v54: döyüş düymələrinin yeri v49-da dəyişib — köhnə sürüşdürmə yeni düymələrin üstünü örtürdü; qalan elementlərin yeri saxlanır
if(SET.lv!==4){for(const k of['bFi','bAi','bRe','bJu','bCr','bMe','bGr','bIn'])if(SET.lay)delete SET.lay[k];SET.lv=4}DEF.lv=4;
// hər element üçün SET.lay[id]=[x sürüşməsi, y sürüşməsi, ölçü]; mövqe ekranın payı kimi saxlanır
function layEls(){return[...$('touch').querySelectorAll('button')].filter(b=>!b.closest('#cmd')).concat($('joy'),$('slots'),$('mm'))}
function layApply(){const u=Math.min(1.3,Math.max(.8,H0/360)),z={s:.74,m:.8,l:.86}[SET.bs]||.74;$('touch').style.setProperty('--p',(u*z).toFixed(3));const L=TOUCH&&SET.lay||{};for(const b of layEls()){const o=L[b.id];b.style.translate=o&&(o[0]||o[1])?`${o[0]*W0}px ${o[1]*H0}px`:'';b.style.scale=o&&o[2]&&o[2]!==1?o[2]:'';if(!('translate'in b.style)){b.style.transform='';if(o){const c=getComputedStyle(b).transform;b.style.transform=`translate(${o[0]*W0}px,${o[1]*H0}px) scale(${o[2]||1}) ${c==='none'?'':c}`}}}$('touch').style.setProperty('--op',SET.op??1)}
// ekran (o cümlədən çevrilmiş ekran) düzbucaqlısı oyun koordinatlarında: [sol, üst, sağ, alt]
const layRect=b=>{const r=b.getBoundingClientRect();return rot?[r.top,innerWidth-r.right,r.bottom,innerWidth-r.left]:[r.left,r.top,r.right,r.bottom]};
// element həmişə bütöv ekranda qalır; çubuq sol tərəfdən çıxmır, çünki hərəkət sahəsi oradadır
function layFit(b){const o=(SET.lay||={})[b.id]||=[0,0,1];layApply();const r=layRect(b),X=b.id==='joy'?W0*.42:W0-4,f=(a,z,lo,hi)=>a<lo?lo-a:z>hi?hi-z:0;o[0]+=f(r[0],r[2],4,X)/W0;o[1]+=f(r[1],r[3],4,H0-4)/H0;layApply()}
function layHit(){const E=layEls().filter(b=>b.offsetWidth).map(b=>[b,layRect(b)]);for(const[b]of E)b.classList.remove('cl');for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const p=E[i][1],q=E[j][1],w=Math.min(p[2],q[2])-Math.max(p[0],q[0]),h=Math.min(p[3],q[3])-Math.max(p[1],q[1]);if(w>9&&h>9){E[i][0].classList.add('cl');E[j][0].classList.add('cl')}}}
function laySel(b){LAY.b?.classList.remove('sel');LAY.b=b;b?.classList.add('sel');$('layn').textContent=b?(b.getAttribute('aria-label')||{joy:'Hərəkət çubuğu',slots:'Silah sırası',mm:'Xəritə'}[b.id])+' · '+Math.round((SET.lay?.[b.id]?.[2]||1)*100)+'%':'Düyməyə toxun və sürüşdür';$('laym').disabled=$('layp').disabled=!b}
function layCar(on){LAY.car=on;$('touch').classList.toggle('drv',on);$('drv').hidden=!on;$('layc').textContent=on?'Döyüş düymələri':'Maşın düymələri';laySel(null);layHit()}
function layOpen(){LAY.on=true;LAY.from=cur;LAY.drv=!!P.drv;$(cur)?.classList.remove('on');$('cmd').classList.remove('open');$('touch').classList.add('on','edit');document.body.classList.add('laye');$('layb').classList.add('on');drawSlots();layCar(LAY.drv)}
function layClose(){laySel(null);LAY.on=false;$('touch').classList.remove('edit');$('touch').classList.toggle('drv',LAY.drv);$('drv').hidden=!LAY.drv;document.body.classList.remove('laye');$('layb').classList.remove('on');show(LAY.from||'sett');saveSet()}
function layInit(){let d=null;const S=$('stage'),pt=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY],own=e=>LAY.on&&!e.target.closest('#layb'),stop=e=>{if(own(e)){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}};
  for(const ev of['touchstart','touchmove','touchend','touchcancel','mousedown','click'])S.addEventListener(ev,stop,{capture:true,passive:false});
  S.addEventListener('pointerdown',e=>{if(!own(e))return;const[x,y]=pt(e);let b=e.target.closest('#touch button,#joy,#slots,#mm');
    if(!b){let m=30;for(const q of layEls()){if(!q.offsetWidth)continue;const r=layRect(q),k=Math.hypot(Math.max(r[0]-x,0,x-r[2]),Math.max(r[1]-y,0,y-r[3]));if(k<m){m=k;b=q}}}// kiçik düymənin yanına toxunmaq da kifayətdir
    laySel(b);if(!b)return;const o=(SET.lay||={})[b.id]||=[0,0,1];d={b,x,y,o:[...o],id:e.pointerId};try{S.setPointerCapture(e.pointerId)}catch(q){}},true);
  S.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const[x,y]=pt(e),o=SET.lay[d.b.id];o[0]=d.o[0]+(x-d.x)/W0;o[1]=d.o[1]+(y-d.y)/H0;layFit(d.b);layHit()},true);
  for(const ev of['pointerup','pointercancel'])S.addEventListener(ev,()=>{if(d){d=null;saveSet()}},true);
  {const h=$('layn'),B=$('layb');let g=null;h.addEventListener('pointerdown',e=>{const q=pt(e);g=[q[0]-(LAY.px||0),q[1]-(LAY.py||0)];h.setPointerCapture(e.pointerId)});h.addEventListener('pointermove',e=>{if(!g)return;const q=pt(e);LAY.px=q[0]-g[0];LAY.py=q[1]-g[1];B.style.translate=`${LAY.px}px ${LAY.py}px`;const r=layRect(B),f=(a,z,m)=>a<0?-a:z>m?m-z:0;LAY.px+=f(r[0],r[2],W0);LAY.py+=f(r[1],r[3],H0);B.style.translate=`${LAY.px}px ${LAY.py}px`});for(const v of['pointerup','pointercancel'])h.addEventListener(v,()=>g=null)}
  const size=k=>{const b=LAY.b;if(!b)return;const o=(SET.lay||={})[b.id]||=[0,0,1];o[2]=Math.round(Math.min(1.8,Math.max(.7,(o[2]||1)+k))*10)/10;layFit(b);layHit();laySel(b);saveSet()};
  $('laym').onclick=()=>size(-.1);$('layp').onclick=()=>size(.1);$('layc').onclick=()=>layCar(!LAY.car);$('layd').onclick=layClose;$('layr').onclick=()=>{SET.lay={};layApply();laySel(null);layHit();saveSet()}}
const buzz=ms=>{if(TOUCH&&SET.vib!==false)try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
window.__pause=()=>{if(G.mode==="play")pause()};
// Android tətbiqində "geri" düyməsi
window.__back=()=>{if(LAY.on)return layClose();if(G.mode==='play')pause();else if(G.mode==='pause'&&['pause','inv','map'].includes(cur))resume();else if(['weap','sett','ctrl','exit','achv','about','upg','bag',...LSUB].includes(cur))back();else if(cur==='menu')go('exit')};

// ---------- parametrlər: tablar, sıfırlama, canlı statistika ----------
const TAB={t:'gen',s:'scr'};
function settTab(t,s){if(t)TAB.t=t;if(s)TAB.s=s;const S=$('sett'),k=TAB.t==='vid'?'vid-'+TAB.s:TAB.t;S.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===TAB.t));S.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===TAB.s));S.querySelector('.subs').hidden=TAB.t!=='vid';S.querySelectorAll('[data-p]').forEach(p=>p.hidden=p.dataset.p!==k);S.querySelector('.pane').scrollTop=0;TAB.n=0}
function settUI(seg){const S=$('sett');S.addEventListener('click',e=>{const b=e.target.closest('[data-t],[data-s]');if(b){sound('beep',null,.14,{rev:0});settTab(b.dataset.t,b.dataset.s)}});
  S.addEventListener('keydown',e=>{const d=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,b=e.target.closest('[role=tab]');if(!d||!b)return;const l=[...b.parentNode.children],n=l[(l.indexOf(b)+d+l.length)%l.length];n.focus();n.click()});
  seg('sFs',[[true,'Tam ekran'],[false,'Pəncərə']],()=>!!document.fullscreenElement,v=>{if(v)goFull();else if(document.fullscreenElement)document.exitFullscreen()});document.addEventListener('fullscreenchange',()=>SEG.sFs());$('rowF').hidden=!!window.AndroidApp;
  const r=$('rst');let t=0;r.onclick=()=>{if(!t){r.textContent='Əminsən? Yenə toxun';t=setTimeout(()=>{t=0;r.textContent='Sıfırla'},3000);return}clearTimeout(t);t=0;const lay=SET.lay;for(const k in SET)delete SET[k];Object.assign(SET,DEF);if(lay)SET.lay=lay;saveSet();P.fov=0;applyQ();setVol();if(AU.ctx&&G.mode!=='pause')AU.sfx.gain.value=SET.sfx;else if(AU.ctx)AU.vox.gain.value=0;btnSize();layApply();$('fps').hidden=!SET.fps;for(const k in SEG)SEG[k]();r.textContent='Sıfırlandı';setTimeout(()=>{r.textContent='Sıfırla'},1500)};settTab('gen','scr')}
function settInfo(){if(TAB.t!=='vid'||TAB.s!=='stat'||(TAB.n=(TAB.n||0)+1)%20!==1)return;const c=renderer.domElement,g=renderer.getContext();$('iFps').textContent=Math.round(1000/fa_)+' FPS';$('iRes').textContent=c.width+' × '+c.height;$('iQ').textContent={low:'Aşağı',med:'Orta',high:'Yüksək',ultra:'Ultra'}[curQ()]+(QX.n?QX.n>1?' (ən aşağı pillə)':' (çox aşağı pillə)':'')+(SET.q==='auto'?' (avtomatik)':'');$('iDc').textContent=renderer.info.render.calls;if(!TAB.g){const x=g.getExtension('WEBGL_debug_renderer_info');TAB.g=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER))}$('iGpu').textContent=TAB.g;statDev()}
