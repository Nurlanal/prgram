// ============================================================
//  YOXLAMA DEMOSU: zombisiz, yenilənmiş yerlər arasında düymə ilə keçid
//  yalnız `python3 tools/build.py yoxla` tərtibinə düşür
// ============================================================
spawnZ=()=>null;ambient=()=>{};towEnc=()=>{};director.horde=()=>{};director.upd=()=>{};LS.get('sm-shelter')&&LS.set('sm-shelter',null);
const DM={i:-1,mute:0};
// keçiddən sonra 5 saniyə tapşırıq replikaları və bildirişləri susur
{const q=()=>performance.now()<DM.mute,ms=mateSay,hs=HUD.say,hn=HUD.note;mateSay=(...a)=>q()?0:ms(...a);HUD.say=(...a)=>q()?0:hs.apply(HUD,a);HUD.note=(...a)=>q()?0:hn.apply(HUD,a)}
// oyunçunu nöqtəyə qoy, verilən hədəfə baxdır; komanda arxada dayanır
function dmAt(x,z,tx,tz,o={}){const y=o.y===undefined?groundY(x,z):groundY(x,z,o.y);P.p.set(x,y,z);P.v.set(0,0,0);P.yaw=Math.atan2(x-tx,z-tz);P.pit=o.pit||0;resolve(P.p,.35,y,1.6);buildNav();FLOW.compute(P.p.x,P.p.z,75,P.p.y);
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw);M.forEach((m,i)=>{const b=o.front?-(2.7+(i===1?0:.3)):1.5,a=(i-1)*(o.front?1.15:.9);m.p.set(P.p.x+s*b+c*a,P.p.y,P.p.z+c*b-s*a);resolve(m.p,.35,P.p.y,1.6);m.p.y=groundY(m.p.x,m.p.z,P.p.y);m.hx=[m.p.x,m.p.z];m.v.set(0,0,0);m.stk=0;m.yaw=m.aimY=o.front?P.yaw:P.yaw+Math.PI});
  if(o.front)G.cmd='hold'}
function dmCity(){SH.on=0;shReset();G.tour=1;G.save=SV.last=null;startAt(4);HELI.on=false}
function dmHome(s){G.tour=0;SH.on=1;G.save=SV.last=null;startAt(s)}
// "Komanda" dayanacağında dostlar üzünü oyunçuya tutur
{const u=updM;updM=dt=>{if(DM.i===4&&G.cmd==='hold')for(const m of M)if(m.v.length()<.2){m.yaw=m.aimY=Math.atan2(P.p.x-m.p.x,P.p.z-m.p.z);m.aimP=0}u(dt)}}
const DEMO=[
 ['Yükləmə ekranı','6 şəkil növbə ilə, musiqi, irəliləyiş zolağı',()=>location.reload()],
 ['Əsas menyu','Video fon, siyahı və alt düymələr S25 ekranına sığır',()=>{toMenu();dmMenu()}],
 ['Tərk edilmiş küçə','Asfalt, fasad və səki toxumaları, işıqlar',()=>{dmCity();dmAt(-1,-10,1,-50)}],
 ['Ulduz Market','Qaranlıq market: fənərlə gəz',()=>{dmCity();dmAt(14.5,-73,40,-73)}],
 ['Komanda','Murad, Elvin və Ayselin yeni görünüşü',()=>{dmCity();dmAt(0,-146,0,-150,{front:1})}],
 ['Yeni şəhər','Mağazalar, tabelalar, küçə detalları',()=>{dmCity();dmAt(20,-150,-6,-156)}],
 ['Sürülən maşın','Ön faralar ağ. Yaxınlaş, min və sür',()=>{dmCity();dmAt(31.6,-151.6,36.6,-148.2)}],
 ['Şəhər Mall meydanı','Meydan və böyük binalar',()=>{dmCity();dmAt(-31,-140,-50,-165)}],
 ['Metro stansiyası','Perron, qatar və düz çevrilmiş toxumalar',()=>{dmCity();dmAt(10,-103.4,-10,-105.5,{y:-5.5})}],
 ['Zirehli maşın','Üstündə pulemyot olan ağır texnika',()=>{dmCity();const a=VEH.av[1]||VEH.av[0];dmAt(a.p.x+7,a.p.z-6,a.p.x,a.p.z)}],
 ['Silah anbarı','Yaxınlaşıb götür, aşağıdan dəyiş',()=>{dmCity();dmAt(51,-157.6,51,-164,{pit:-.02})}],
 ['Xəstəxana və helikopter','Yeni bina və həyətdəki helikopter',()=>{dmCity();HELI.g.visible=true;HELI.g.position.set(88,groundY(88,-160)+.3,-160);HELI.g.rotation.set(0,HELI.g.rotation.y,0);heliCol(true);dmAt(79,-147,90,-168,{pit:.06})}],
 ['Yaşayış binası','Mənzil pəncərəsindən küçə düzgün görünür',()=>{dmHome(13);dmAt(-13.6,-50.0,-6,-46.6,{y:TB[4]+.1,pit:-.12})}],
 ['Sığınacaq mənzili','İstirahət üçün mətbəx otağı',()=>{dmHome(15);dmAt(-18,-46.3,-20,-47.9,{y:TB[8]+.1,pit:-.2})}]];
function dmGo(i){i=(i+DEMO.length)%DEMO.length;if(i===0)try{sessionStorage.setItem('dm','1')}catch(e){}initAudio();relInput();if(VEH.on)carExit(true);const f=$('fade');f.classList.add('on');
  setTimeout(()=>{DM.i=i;DM.mute=performance.now()+5000;const d=DEMO[i];try{d[2]()}catch(e){console.error(e)}voOff();
    if(i>1){Object.assign(P.own,{pistol:1,rifle:1,smg:1,shotgun:1});P.w='rifle';HUD.dirty=1;$('dmn').textContent=(i+1)+' / '+DEMO.length+' · '+d[0];$('dmt').textContent=d[1]}f.classList.remove('on')},DM.q?0:320)}
// menyuda yadda saxlanmış oyundakı kimi 5 kart görünsün
function dmMenu(){G.save=SV.last=null;$('bCont').hidden=false;$('bCont').parentNode.classList.remove('nop');$('mCt').textContent=STG[1].n;DM.i=1}
{const st=document.createElement('style');st.textContent=`#task,#wp,#timer,#zone,#prog{display:none!important}
#dmb{position:absolute;left:50%;top:max(6px,env(safe-area-inset-top));transform:translateX(-50%);display:none;align-items:center;gap:6px;width:min(43%,430px);z-index:6}#hud.on:not(.hide)~#dmb{display:flex}
#dmb button{flex:none;min-width:44px;height:44px;background:rgba(18,32,48,.82);border:1px solid rgba(120,160,200,.45);color:#fff;font:700 22px SMFont,sans-serif}#dml{flex:1!important;min-width:0!important;font-size:17px!important;line-height:1.05;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 6px}#dmt{position:absolute;top:47px;left:0;right:0;text-align:center;font-size:15px;line-height:1.15;color:var(--bone);text-shadow:0 1px 3px #000;pointer-events:none}
#demo{background:rgba(6,10,14,.93);z-index:9;padding:10px max(20px,env(safe-area-inset-left)) 10px;justify-content:flex-start;gap:6px}#demo h2{margin:0;font-size:26px}#demo p{margin:0;color:var(--dim);font-size:16px}#dmg{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px}#dmg button{min-height:56px;text-align:left;padding:5px 9px;background:rgba(24,40,58,.9);border-left:4px solid var(--sig);color:#fff}#dmg b{display:block;font-size:16px;line-height:1.1}#dmg span{display:block;font-size:13px;line-height:1.15;color:var(--dim);margin-top:2px}`;document.head.append(st);
  const b=document.createElement('div');b.id='dmb';b.innerHTML='<button id="dmp" aria-label="Əvvəlki yer">‹</button><button id="dml"><span id="dmn"></span></button><button id="dmx" aria-label="Növbəti yer">›</button><div id="dmt"></div>';$('mm').after(b);
  const s=document.createElement('section');s.className='scr';s.id='demo';s.innerHTML='<h2>Nəyi yoxlayaq?</h2><p>Zombi yoxdur, canın azalmır. Oyunda yuxarıdakı ‹ › düymələri ilə yerdən yerə keç.</p><div id="dmg">'+DEMO.map((d,i)=>`<button data-dm="${i}"><b>${i+1}. ${d[0]}</b><span>${d[1]}</span></button>`).join('')+'</div>';$('pause').after(s);
  document.querySelector('#menu small i').textContent='Yoxlama · zombisiz';
  const tap=(e,f)=>{e.addEventListener('touchstart',v=>{v.preventDefault();v.stopPropagation();f()},{passive:false});e.addEventListener('mousedown',v=>{v.stopPropagation();f()})};
  tap($('dmp'),()=>dmGo(DM.i-1<1?DEMO.length-1:DM.i-1));tap($('dmx'),()=>dmGo(DM.i+1>=DEMO.length?1:DM.i+1));
  DM.list=()=>{relInput();unlock();if(G.mode==='play')G.mode='pause';show('demo')};tap($('dml'),()=>DM.list());
  document.addEventListener('click',e=>{const g=e.target.closest('#dmg button');if(g){e.stopPropagation();return dmGo(+g.dataset.dm)}const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a;if(/^(start|cont|shel|sheln)$/.test(k)){e.stopPropagation();initAudio();DM.list()}else if(k==='tour'){e.stopPropagation();dmGo(6)}else if(k==='ck'||k==='restart'){e.stopPropagation();dmGo(Math.max(2,DM.i))}else if(k==='menu')setTimeout(dmMenu,0)},true);
  setInterval(()=>{P.hp=100;for(const m of M)if(!m.down)m.hp=100},150);
  const w=setInterval(()=>{if($('load').classList.contains('gone')){clearInterval(w);dmMenu()}},60)}
