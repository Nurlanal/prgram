// ============================================================
//  ATIŞ MEYDANI DEMOSU: yalnız oyunçu atır, yaraları yoxlamaq üçün
//  yalnız `python3 tools/build.py atis` tərtibinə düşür
// ============================================================
ambient=()=>{};towEnc=()=>{};director.horde=()=>{};director.upd=()=>{};
const RG={on:0,walk:0,k:0,sl:[],o:V3(),yaw:0},RGK=[['Adi',['n','n','n','n','n']],['Çığırqan',['scr','scr']],['Sürünən',['crw','crw','crw']],['Nəhəng',['bru']],['Qarışıq',['n','scr','n','crw','n']]];
// komanda hədəf seçmir və atmır; hər ehtimala qarşı oyunçudan başqa heç kimin zərəri zombiyə keçmir
mateFire=m=>{m.ft=1};
{const u=updM;updM=dt=>{if(RG.on)for(const m of M){m.think=9;m.tz=null}u(dt)}}
{const h=hurtZ;hurtZ=(q,d,dir,part,src,...a)=>{if(src&&src!==P)return;h(q,d,dir,part,src,...a)}}
G.hurt=()=>{};mateSay=()=>{};
{const n=HUD.note;HUD.note=(t,...a)=>/^Maşına|Komanda/.test(t)?0:n.call(HUD,t,...a)}
// "Dayanır": zombi yerində durub oyunçuya baxır; "Gəlir": yalnız oyunçunun üstünə gəlir
{const u=updZ,only=[P];updZ=dt=>{if(!RG.on)return u(dt);const s=G.surv;for(const q of Z)if(!q.dead){if(RG.walk){q.alert=true}else{q.think=9;q.tgt=null;q.idle=9;q.im=0;q.atk=-1;q.scr=0;q.yaw=turn(q.yaw,Math.atan2(P.p.x-q.p.x,P.p.z-q.p.z),dt*3)}q.scd=99}
  G.surv=only;try{u(dt)}finally{G.surv=s}rgFill(dt)}}
function rgPut(i,t){const n=RG.sl.length,D=(RG.walk?(typeof TRE!=='undefined'&&TRE.g?6.6:15):t==='bru'?5:3.7)+(i%2)*.9,s=(i-(n-1)/2)*(t==='bru'?2:1.15),S=Math.sin(RG.yaw),C=Math.cos(RG.yaw),x=RG.o.x-S*D+C*s,z=RG.o.z-C*D-S*s;
  if(Math.hypot(x-P.p.x,z-P.p.z)<1.6)return null;const q=spawnZ(t,x,z,{alert:!!RG.walk});if(q){q.yaw=Math.atan2(P.p.x-x,P.p.z-z);q.r.root.rotation.y=q.yaw}return q}
// ölən zombinin yerinə 3 saniyədən sonra yenisi gəlir, cəsəd bir müddət qalır
function rgFill(dt){RG.sl.forEach((s,i)=>{if(s.q&&!s.q.dead&&Z.includes(s.q))return;s.w-=dt;if(s.w<=0){s.q=rgPut(i,s.t);s.w=s.q?3:.5}})}
function rgSet(){while(Z.length)recycle(Z[0],0);clearGore();RG.sl=RGK[RG.k][1].map(t=>({t,q:null,w:0}));$('rgw').textContent=RG.walk?'Gəlir':'Dayanır';$('rgk').textContent=RGK[RG.k][0]}
function rgGo(){initAudio();relInput();const f=$('fade');f.classList.add('on');setTimeout(()=>{RG.on=0;if(VEH.on)carExit(true);SH.on=0;shReset();G.tour=1;G.save=SV.last=null;startAt(4);HELI.on=false;
  const x=-1,z=-12;P.p.set(x,groundY(x,z),z);P.v.set(0,0,0);P.yaw=0;P.pit=-.04;resolve(P.p,.35,P.p.y,1.6);buildNav();FLOW.compute(P.p.x,P.p.z,75,P.p.y);RG.o.copy(P.p);RG.yaw=P.yaw;
  M.forEach((m,i)=>{m.p.set(x+(i-1)*1.3,P.p.y,z+4);resolve(m.p,.35,P.p.y,1.6);m.p.y=groundY(m.p.x,m.p.z,P.p.y);m.hx=[m.p.x,m.p.z];m.v.set(0,0,0);m.stk=0});G.cmd='hold';
  P.own={};for(const k of['pistol','rifle','shotgun','smg','axe'])P.own[k]=1;P.ammo=ammo0();rgAm();P.w='rifle';P.next=null;HUD.dirty=1;voOff();RG.on=1;typeof treePut==='function'&&treePut();rgSet();f.classList.remove('on')},320)}
function rgAm(){for(const k of WORDER)if(P.ammo[k]&&k!=='ray'){const W=WP[k];if(k==='molotov'||W.use)P.ammo[k].m=Math.max(P.ammo[k].m,3);else if(!W.melee&&P.ammo[k].r<200)P.ammo[k].r=200}}
{const st=document.createElement('style');st.textContent=`#task,#wp,#timer,#zone,#prog{display:none!important}
#rgb{position:absolute;left:50%;top:max(6px,env(safe-area-inset-top));transform:translateX(-50%);display:none;gap:6px;z-index:6}#hud.on:not(.hide)~#rgb{display:flex}
#rgb button{min-width:84px;height:44px;padding:2px 10px;background:rgba(18,32,48,.82);border:1px solid rgba(120,160,200,.45);color:#fff;font:700 16px/1.05 SMFont,sans-serif}#rgb small{display:block;font-size:12px;font-weight:500;color:var(--dim)}`;document.head.append(st);
  const b=document.createElement('div');b.id='rgb';b.innerHTML='<button data-r="k"><small>Zombi</small><span id="rgk"></span></button><button data-r="w"><small>Hərəkət</small><span id="rgw"></span></button><button data-r="n"><small>Hamısı</small><span>Yenilə</span></button>';$('mm').after(b);
  const go=k=>{if(!RG.on)return;if(k==='k')RG.k=(RG.k+1)%RGK.length;if(k==='w')RG.walk^=1;rgSet()};
  for(const e of b.children){e.addEventListener('touchstart',v=>{v.preventDefault();v.stopPropagation();go(e.dataset.r)},{passive:false});e.addEventListener('mousedown',v=>{v.stopPropagation();go(e.dataset.r)})}
  document.addEventListener('keydown',e=>{const k={KeyZ:'k',KeyX:'w',KeyN:'n'}[e.code];if(k&&G.mode==='play')go(k)});
  document.querySelector('#menu small i').textContent='Atış meydanı';
  document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a&&/^(start|cont|shel|sheln|wave|tour|ck|restart)$/.test(a.dataset.a)){e.stopPropagation();rgGo()}},true);
  setInterval(()=>{if(!RG.on)return;P.hp=100;for(const m of M)if(!m.down)m.hp=100;rgAm()},150)}
