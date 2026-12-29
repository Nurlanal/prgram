// =====================================================================
//  YADDAŞ, TƏCRÜBƏ, NAİLİYYƏTLƏR, QEYDLƏR, ƏLAVƏ PARAMETRLƏR, DÜYMƏ YERLƏŞDİRMƏ
// =====================================================================
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
// ---------- avtomatik yaddaş ----------
const SV={last:null};
const SK=()=>SH.on?'sm-shelter':'sm-save';
function saveRun(){if(!G.save||G.ck%10<1||SH.on&&SH.done)return;SV.last=G.save;LS.set(SK(),{v:1,ck:G.ck,save:G.save,diff:SET.diff,s:{kills:G.kills,heads:G.heads,shots:G.shots,hits:G.hits,time:G.time},n:[...NT.got]});contBtn()}
function clearRun(){LS.del(SK());contBtn()}
function contBtn(){const s=LS.get('sm-save'),b=$('bCont');if(!b)return;b.hidden=!s;if(s)$('mCt').textContent=STG[s.ck].n;const h=LS.get('sm-shelter');$('mSh').textContent=h&&STG[h.ck]?'Davam et: '+STG[h.ck].n:'Market · Aptek · 9-cu mərtəbə';$('bShN').hidden=!h}
function menuInfo(){const l=lvl(),a=lvXp(l),b=lvXp(l+1),k=Object.keys(ACH);$('mLv').textContent=l;$('mLn').textContent=lvName(l);$('mXp').textContent=PROF.xp+' / '+b;$('mXb').style.transform=`scaleX(${clamp((PROF.xp-a)/(b-a))})`;$('mKl').textContent=PROF.kills;$('mWn').textContent=PROF.wins;$('mAc').textContent=k.filter(q=>PROF.ach[q]).length+' / '+k.length+' açılıb'}
function contRun(sh){G.tour=0;SH.on=sh===1?1:0;const s=LS.get(SK());if(!s||s.v!==1||!STG[s.ck])return clearRun();initAudio();for(const k in s.save.ammo){const a=s.save.ammo[k];if(k==='pistol')a.r=Infinity;else a.r=a.r??0;a.m=a.m??0}G.save=SV.last=s.save;G.ck=s.ck;SET.diff=s.diff;Object.assign(G,s.s);NT.got=new Set(s.n);startAt(s.ck);noteVis()}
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
PRE.ultra={shadow:2,cull:175,lights:8,partK:1.5,rain:4200,maxZ:28,post:2,lodD:32,refl:3,vol:2,pr:3,hrtf:true,msaa:TOUCH?0:8};
function fxOver(){const n=SET.sh;if(n===0)Q.shadow=0;else if(n)Q.shadow=n;if(SET.rf===false)Q.refl=0;if(SET.aa===false)Q.msaa=0;if(SET.vd)Q.cull=Math.round(Q.cull*SET.vd);Q.bloom=SET.bl!==false;Q.blur=SET.mb!==false;
  const sz=SET.q==='ultra'?4096:TOUCH||n===1?1024:2048;if(moon.shadow.mapSize.x!==sz){moon.shadow.mapSize.set(sz,sz);moon.shadow.map?.dispose();moon.shadow.map=null;const f=Math.max(512,sz>>1);flash.shadow.mapSize.set(f,f);flash.shadow.map?.dispose();flash.shadow.map=null}}
// ---------- düymə yerləşdirmə ----------
const LAY={on:false,back:null};
// düymə düzülüşü dəyişib: köhnə sürüşdürmələr yeni yerlərə uyğun deyil
if(SET.lv!==2){SET.lay={};SET.lv=2}DEF.lv=2;
function layApply(){const u=Math.min(1.3,Math.max(.8,H0/360)),z={s:.74,m:.8,l:.86}[SET.bs]||.74;$('touch').style.setProperty('--p',(u*z).toFixed(3));const L=SET.lay||{};for(const b of $('touch').querySelectorAll('button')){const o=L[b.id];b.style.translate=o?`${o[0]*W0}px ${o[1]*H0}px`:''}$('touch').style.setProperty('--op',SET.op??1)}
function layOpen(){LAY.on=true;LAY.md=G.mode;$(cur)?.classList.remove('on');$('touch').classList.add('on','edit');$('layb').classList.add('on')}
function layClose(){LAY.on=false;$('touch').classList.remove('edit');$('layb').classList.remove('on');show('sett');saveSet()}
function layInit(){const T=$('touch');let d=null;const pt=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
  for(const ev of['touchstart','touchmove','touchend','touchcancel'])T.addEventListener(ev,e=>{if(LAY.on){e.stopImmediatePropagation();e.preventDefault()}},{capture:true,passive:false});
  T.addEventListener('pointerdown',e=>{if(!LAY.on)return;const b=e.target.closest('button');if(!b)return;const[x,y]=pt(e),o=(SET.lay||={})[b.id]||[0,0];d={b,x,y,o:[...o]};T.setPointerCapture(e.pointerId)});
  T.addEventListener('pointermove',e=>{if(!d)return;const[x,y]=pt(e),nx=d.o[0]+(x-d.x)/W0,ny=d.o[1]+(y-d.y)/H0;const prev=SET.lay[d.b.id];SET.lay[d.b.id]=[nx,ny];layApply();const r=d.b.getBoundingClientRect(),c=pt({clientX:r.left+r.width/2,clientY:r.top+r.height/2});if(c[0]<18||c[1]<18||c[0]>W0-18||c[1]>H0-18){if(prev)SET.lay[d.b.id]=prev;else delete SET.lay[d.b.id];layApply()}});
  for(const ev of['pointerup','pointercancel'])T.addEventListener(ev,()=>{if(d){d=null;saveSet()}});$('layd').onclick=layClose;$('layr').onclick=()=>{SET.lay={};layApply();saveSet()}}
const buzz=ms=>{if(TOUCH&&SET.vib!==false)try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
window.__pause=()=>{if(G.mode==="play")pause()};
// Android tətbiqində "geri" düyməsi
window.__back=()=>{if(LAY.on)return layClose();if(G.mode==='play')pause();else if(G.mode==='pause'&&['pause','inv','map'].includes(cur))resume();else if(['weap','sett','ctrl','exit','achv'].includes(cur))back();else if(cur==='menu')go('exit')};

// ---------- parametrlər: tablar, sıfırlama, canlı statistika ----------
const TAB={t:'gen',s:'scr'};
function settTab(t,s){if(t)TAB.t=t;if(s)TAB.s=s;const S=$('sett'),k=TAB.t==='vid'?'vid-'+TAB.s:TAB.t;S.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===TAB.t));S.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===TAB.s));S.querySelector('.subs').hidden=TAB.t!=='vid';S.querySelectorAll('[data-p]').forEach(p=>p.hidden=p.dataset.p!==k);S.querySelector('.pane').scrollTop=0;TAB.n=0}
function settUI(seg){const S=$('sett');S.addEventListener('click',e=>{const b=e.target.closest('[data-t],[data-s]');if(b){sound('beep',null,.14,{rev:0});settTab(b.dataset.t,b.dataset.s)}});
  S.addEventListener('keydown',e=>{const d=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,b=e.target.closest('[role=tab]');if(!d||!b)return;const l=[...b.parentNode.children],n=l[(l.indexOf(b)+d+l.length)%l.length];n.focus();n.click()});
  seg('sFs',[[true,'Tam ekran'],[false,'Pəncərə']],()=>!!document.fullscreenElement,v=>{if(v)goFull();else if(document.fullscreenElement)document.exitFullscreen()});document.addEventListener('fullscreenchange',()=>SEG.sFs());$('rowF').hidden=!!window.AndroidApp;$('rowAA').hidden=TOUCH;
  const r=$('rst');let t=0;r.onclick=()=>{if(!t){r.textContent='Əminsən? Yenə toxun';t=setTimeout(()=>{t=0;r.textContent='Sıfırla'},3000);return}clearTimeout(t);t=0;const lay=SET.lay;for(const k in SET)delete SET[k];Object.assign(SET,DEF);if(lay)SET.lay=lay;saveSet();P.fov=0;applyQ();setVol();if(AU.ctx&&G.mode!=='pause')AU.sfx.gain.value=SET.sfx;else if(AU.ctx)AU.vox.gain.value=0;btnSize();layApply();$('fps').hidden=!SET.fps;for(const k in SEG)SEG[k]();r.textContent='Sıfırlandı';setTimeout(()=>{r.textContent='Sıfırla'},1500)};settTab('gen','scr')}
function settInfo(){if(TAB.t!=='vid'||TAB.s!=='stat'||(TAB.n=(TAB.n||0)+1)%20!==1)return;const c=renderer.domElement,g=renderer.getContext();$('iFps').textContent=Math.round(1000/fa_)+' FPS';$('iRes').textContent=c.width+' × '+c.height;$('iQ').textContent={low:'Aşağı',med:'Orta',high:'Yüksək',ultra:'Ultra'}[SET.q==='auto'?autoQ():SET.q]+(SET.q==='auto'?' (avtomatik)':'');$('iDc').textContent=renderer.info.render.calls;if(!TAB.g){const x=g.getExtension('WEBGL_debug_renderer_info');TAB.g=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER))}$('iGpu').textContent=TAB.g}
