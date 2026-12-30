// =====================================================================
//  SONSUZ DİRƏNİŞ: hekayədən sonra oyun bitmir. Radio növbəti tapşırığı verir, 4 tapşırıq = 1 gün,
//  hər gün çətinlik və mükafat artır, irəliləyiş hər tapşırıqdan sonra yazılır.
// =====================================================================
const EN={on:0,n:0,day:1,t:null,w:0,last:'',md:null,bx:[],hx:0};
const ENP=[ // əsas xəritə: ad (hara), x, z, y
 ['Tərk edilmiş küçə',0,-34],['Ulduz Market',26,-73],['Yeraltı dayanacaq',80,-88,-3],['Xəstəxana həyəti',84,-166],['Yeni şəhər',4,-151],['Şəhər Mall meydanı',-45,-140],['Metro stansiyası',6,-105,-6],['Aptek',-19,-19,.2]];
const ENC=[['Mərkəz: baş prospekt',455,-20],['Mərkəz: qərb küçəsi',352,40],['Mərkəz: şərq küçəsi',530,-58],['Mərkəz: cənub məhəlləsi',525,51],['Mərkəz: şimal yolu',455,-118]];
const ENM=[{n:'Adi gün'},{n:'Qanlı gün: zombi çoxdur, təcrübə 2 qat',z:1.5,xp:2},{n:'Çığırqanlar günü: səsə diqqət et',sp:'scr'},{n:'Sürünənlər günü: ayağının altına bax',sp:'crw'},{n:'Nəhənglər günü: patronu qoru',sp:'bru'},{n:'Bolluq günü: mükafat 2 qat',rw:2}];
const ENN=[['Aytən','aysel'],['Günay','aysel'],['Lalə','aysel'],['Fidan','aysel'],['Cavid','elvin'],['Rauf','elvin'],['Emin','elvin'],['Vüqar','murad'],['Samir','murad'],['İlqar','murad']],ENS=['Şükür, sizi gördüm! Gəlirəm.','Üç gündür burada gizlənirəm. Gedək!','Radionuzu eşitdim, bilirdim ki, gələcəksiniz.','Sağ olun. Sizdən geri qalmaram.'];
const ENB=[80,.9,-146];                                             // Dirənişin radiosu: baza
const enK=()=>(1+Math.min(1.3,(EN.day-1)*.07))*(EN.md?.z||1),enF=()=>EN.f??=new Field();
// səsli replikalar: radio əvvəl yeri, sonra tapşırığı deyir (ENL: yer adı → "Hədəf: …")
const ENL={};[['y',ENP,['tərk edilmiş küçə','Ulduz Market','yeraltı dayanacaq','xəstəxana həyəti','yeni şəhər','Şəhər Mall meydanı','metro stansiyası','aptek']],['c',ENC,['baş prospekt','qərb küçəsi','şərq küçəsi','cənub məhəlləsi','şimal yolu'].map(n=>'şəhər mərkəzi, '+n)]].forEach(([k,L,T])=>L.forEach((p,i)=>{VOT[ENL[p[0]]='Hədəf: '+T[i]+'.']='en_'+k+i}));
const ENR={ilk:'Bura Dirənişin radiosudur. Şəhəri addım-addım geri alacağıq. İlk tapşırıq gəlir.',xos:'Xoş gəldiniz. Davam edirik.',clear:'Ora zombilərlə doludur. Oranı təmizləyin.',sup:'Yaxınlığa yardım qutuları atılıb. Zombilərdən əvvəl yığın.',def:'Ötürücünü işə salın, siqnal gedənə qədər qoruyun.',res:'Bir nəfər köməyə çağırır. Tapıb bazaya gətirin.',del:'Orada dərman var. Götürüb tez çatdırın.',boss:'Diqqət! Qəssab bu tərəfə gəlir. Hazırlaşın və onu dayandırın.',
 bitdi:'Tapşırıq tamamlandı. Bir az dincəlin.',gec:'Gec qaldınız. Növbəti tapşırığı gözləyin.',gun:'Bir gün də sağ qaldınız.',m1:'Bu gün qanlı gündür. Zombi çoxdur.',m2:'Bu gün çığırqanlar çoxdur. Səsə diqqət edin.',m3:'Bu gün sürünənlər çoxdur. Ayağınızın altına baxın.',m4:'Bu gün nəhənglər çoxdur. Patronu qoruyun.',m5:'Bu gün bolluq günüdür. Mükafat iki qatdır.'};
for(const k in ENR)VOT[ENR[k]]='en_'+k;ENS.forEach((t,i)=>{VOT[t]='en_'+(i+1)});for(const[n,k]of ENN)VOW[n]=k==='aysel'?'xilasq':'xilask';
const enSay=t=>{if(t)HUD.say('Radio',t,4,'#ffcb7a')},enSayMod=()=>{const i=ENM.indexOf(EN.md);if(i>0)enSay(ENR['m'+i])};
const enPt=(p)=>{const s=snapNav(p[1],p[2],p[3]);return{n:p[0],x:s[0],z:s[1],y:groundY(s[0],s[1],p[3])}};
const enD=(a,b=P.p)=>Math.hypot(a.x-b.x,a.z-b.z)+(Math.abs(a.y-b.y)>2.6?30:0);
function enHorde(n){director.q=Math.min(40,director.q+Math.max(1,Math.round(n*DIFF[SET.diff].z*enK())));sound('far',null,.5)}
// ---------- qutular ----------
function enBox(i){let b=EN.bx[i];if(!b){const g=new THREE.Group(),m=new THREE.Mesh(new THREE.RoundedBoxGeometry(.62,.36,.42,2,.03),new THREE.MeshStandardMaterial({color:0x55604a,roughness:.7,metalness:.2})),k=new THREE.Mesh(new THREE.BoxGeometry(.64,.05,.44),MAT.emGreen);m.position.y=.18;k.position.y=.25;m.castShadow=Q.shadow>1;g.add(m,k);scene.add(g);EN.bx[i]=b={g}}return b}
const enHide=()=>{for(const b of EN.bx)b.g.visible=false};
function enShow(i,p){const b=enBox(i);b.p=p;b.on=1;b.g.position.set(p.x,p.y,p.z);b.g.rotation.y=i*1.9;b.g.visible=true;b.g.updateMatrixWorld(true);return b}
// ---------- tapşırıqlar: k növ, p yer, c mərkəzdədir ----------
const ENT={
 clear:{r:1,t:t=>`${t.p.n}: ${t.arr?`zombiləri məhv et ${t.c}/${t.need}`:'oraya çat və təmizlə'}`,
  go(t){t.need=Math.round((8+Math.min(26,EN.day*1.6))*(SET.diff?1:.75));t.c=0},arr(t){enHorde(t.need*.7)},upd(t){const r=t.need-t.c;if(r<=0)return 1;if(t.arr&&liveZ()+director.q<Math.min(r,5))director.q+=Math.min(r,4)}},
 sup:{r:1,t:t=>`${t.p.n}: yardım qutularını yığ ${t.c}/${t.need}`,
  go(t){t.need=Math.min(6,3+(EN.day>>2));t.c=0;t.b=[]},pos(t){for(let k=0;k<400&&t.b.length<t.need;k++){const a=rnd(6.283),d=rnd(3,22),s=snapNav(t.p.x+Math.cos(a)*d,t.p.z+Math.sin(a)*d,t.p.y),p={x:s[0],z:s[1],y:groundY(s[0],s[1],t.p.y)};if(Math.abs(p.y-t.p.y)<1.2&&t.f.at(p.x,p.z,p.y)<65000&&!t.b.some(b=>Math.hypot(b.p.x-p.x,b.p.z-p.z)<5))t.b.push(enShow(t.b.length,p))}t.need=t.b.length||1},
  arr(){enHorde(6)},w:t=>{let b=null,d=1e9;for(const q of t.b||[])if(q.on){const e=enD(q.p);if(e<d){d=e;b=q}}return b&&b.p},
  int:t=>{for(const b of t.b||[])if(b.on&&enSee(b.p,.25,2.3))return['Yardım qutusunu götür (basıb saxla)',()=>{b.on=0;b.g.visible=false;t.c++;sound('pick',null,.8);enHorde(3);HUD.dirty=1},.7]},upd:t=>t.b&&t.c>=t.need},
 def:{r:1.3,t:t=>t.d===undefined?`${t.p.n}: siqnal ötürücüsünü işə sal`:'Ötürücünü qoru, uzaqlaşma',
  go(t){t.T=Math.min(100,40+EN.day*4)},pos(t){t.b=[enShow(0,t.p)]},int:t=>t.d===undefined&&t.b&&enSee(t.p,.25,2.4)?['Ötürücünü işə sal (basıb saxla)',()=>{t.d=0;t.h=0;sound('radio',null,.6);enHorde(9);HUD.dirty=1},1.2]:null,
  upd(t,dt){if(t.d===undefined)return;const near=enD(t.p)<24;if(near)t.d+=dt;else if((t.nt=(t.nt||0)-dt)<=0){t.nt=5;HUD.note('Ötürücüdən uzaqlaşdın, geri qayıt')}t.h+=dt;if(t.h>13){t.h=0;enHorde(6);if(EN.day>2&&Math.random()<.5)director.spawn(Math.random()<.6?'crw':'scr')}HUD.timer('Siqnal ötürülür',1-t.d/t.T,Math.max(0,t.T-t.d));return t.d>=t.T}},
 res:{r:1.4,t:t=>t.on?`${t.nm}: bazaya, radioya gətir`:`${t.p.n}: ${t.nm} səni gözləyir`,
  go(t){const L=ENN.filter(([,k])=>RES.L.some((l,i)=>l[6]===0&&l[1]===k&&RES.m[i])),q=pick(L);t.nm=q[0];t.i=RES.L.findIndex((l,i)=>l[6]===0&&l[1]===q[1]&&RES.m[i])},
  pos(t){const m=RES.m[t.i];Object.assign(m,{on:0,away:0,rest:0,stk:0,cr:1,name:t.nm});m.v.set(0,0,0);m.p.set(t.p.x,t.p.y,t.p.z)},arr(){enHorde(6)},w:t=>t.on?{x:ENB[0],y:ENB[1],z:ENB[2]}:t.p,
  upd(t){const m=RES.m[t.i];if(m.on&&!t.on){t.on=1;enHorde(8);HUD.dirty=1}if(t.on&&Math.hypot(P.p.x-ENB[0],P.p.z-ENB[2])<9&&!CT.on&&m.p.distanceTo(P.p)<16){return 1}},end(t){const m=RES.m[t.i];m.on=0;m.away=1;m.r.root.visible=false}},
 del:{r:1.5,t:t=>t.st?`Dərmanı çatdır: ${t.q.n}`:`${t.p.n}: dərman qutusunu götür`,
  go(){},pos(t){const L=ENP.map(enPt).filter(p=>{const d=t.f2.at(p.x,p.z,p.y)/10;return d>45&&d<260&&p.n!==t.p.n});t.q=L.length?pick(L):{n:'baza',x:ENB[0],y:0,z:ENB[2]+1.6};t.T=t.L=Math.max(45,t.f2.at(t.q.x,t.q.z,t.q.y)/10/(2.5+Math.min(.7,EN.day*.04))+25);t.b=[enShow(0,t.p)]},
  w:t=>t.st?t.q:t.p,int:t=>!t.st&&t.b&&enSee(t.p,.25,2.3)?['Dərmanı götür',()=>{t.st=1;enSay(ENL[t.q.n]);t.b[0].g.visible=false;sound('pick',null,.8);enHorde(5);HUD.dirty=1},.5]:null,
  upd(t,dt){if(!t.st)return;t.T-=dt;HUD.timer('Dərman gözlənilir',t.T/t.L,Math.max(0,t.T));if(enD(t.q)<4)return 1;if(t.T<=0)return-1}},
 boss:{r:3,t:()=>'Qəssabı məhv et: başına atəş aç',go(t){t.z=6},w:()=>BOSS.q?{x:BOSS.q.p.x,y:BOSS.q.p.y+3,z:BOSS.q.p.z}:null,upd(t,dt){if(t.z>0){t.z-=dt;if(t.z<=0){t.s=1;BOSS.want=1}return}return t.kill}}};
const _es=V3();function enSee(p,h,r){_es.set(p.x,p.y+h,p.z).sub(cam.position);const D=_es.length();if(D>r)return false;aimDir(fwd);return D<.9||_es.dot(fwd)/D>.6}
// ---------- axın ----------
function enNew(){const n=EN.n,city=CT.j&&n%4===2,boss=n%8===7;let K=boss?['boss']:city?['clear','sup','def']:['clear','sup','def','res','del'];if(!RES.m.some((m,i)=>m&&RES.L[i][6]===0))K=K.filter(k=>k!=='res');if(!boss)K=K.filter(k=>k!==EN.last);const k=EN.last=pick(K),t={k,city:!boss&&!!city};
  const L=(t.city?ENC:ENP).filter(p=>p[0]!==EN.lp),p=pick(L);EN.lp=p[0];t.raw=p;t.p={n:p[0],x:p[1],z:p[2],y:p[3]||0};EN.t=t;ENT[k].go(t);if(t.city===CT.on)enPlace(t);enSay(ENL[t.p.n]&&!boss&&ENL[t.p.n]);enSay(ENR[k]);sound('radio',null,.5);HUD.zone('Tapşırıq '+(n+1));HUD.dirty=1}
// yer yalnız oyunçu həmin xəritədə olanda dəqiqləşir (yol xəritəsi başqadır); çatılmayan nöqtə dəyişdirilir
function enPlace(t){t.ok=1;if(t.k==='boss')return;const F=t.f=enF();F.compute(P.p.x,P.p.z,6500,P.p.y);let p=enPt(t.raw);if(F.at(p.x,p.z,p.y)>65000||enD(p)<14){const L=(t.city?ENC:ENP).map(enPt).filter(q=>F.at(q.x,q.z,q.y)<65000&&enD(q)>=14);if(L.length)p=pick(L);else p={n:'baza',x:P.p.x,y:P.p.y,z:P.p.z}}t.p=p;if(t.k==='del'){t.f2=F;F.compute(p.x,p.z,6500,p.y)}ENT[t.k].pos?.(t);t.f=t.f2=null}
function enDone(t,ok){ENT[t.k].end?.(t);enHide();HUD.timer();EN.t=null;EN.w=ok?10:7;HUD.dirty=1;if(!ok){HUD.zone('Gec qaldın');enSay(ENR.gec);HUD.note('Mükafat yoxdur');sound('dry',null,.6);return}
  const m=EN.md||ENM[0],R=ENT[t.k].r;EN.n++;EN.tot=(EN.tot||0)+1;addXP(Math.round((50+EN.day*10)*R*(m.xp||1)));enSup(.2*(m.rw||1));UP.p+=(m.rw||1)*(R>=3?4:1);upSave();HUD.zone('Tapşırıq tamamlandı');HUD.note('+'+(m.rw||1)*(R>=3?4:1)+' silah hissəsi · sursat əlavə olundu');sound('pick',null,.8);enSay(ENR.bitdi);
  const d=1+(EN.n>>2);if(d>EN.day)enDay(d);if(EN.day>(PROF.day||0)){PROF.day=EN.day;saveProf()}if(EN.day>=5)ach('day5');if(EN.day>=15)ach('day15');checkpoint()}
function enSup(k){for(const w of WORDER)if(P.own[w]&&WP[w].max&&WP[w].max<1e4&&P.ammo[w]){const X=WP[w].max*GK.am|0;P.ammo[w].r=Math.min(Math.max(X,P.ammo[w].r),P.ammo[w].r+Math.ceil(WP[w].max*k))}if(P.ammo.med.m<GK.med){P.ammo.med.m++;P.own.med=1}}
function enMod(){return EN.day<2?ENM[0]:ENM[(EN.day*7+3)%5+1]}
function enDay(d){EN.day=d;EN.md=enMod();EN.w=16;P.hp=100;P.arm=Math.min(100,(P.arm||0)+50);for(const m of M){if(m.down)G.revive(m,m);m.hp=100;m.med=1}enSup(.4);UP.p+=2;upSave();
  for(const i of ITEMS)if(i.got&&!i.dyn&&['ammo','med','molotov'].includes(i.t)){i.got=false;i.g.visible=true}
  setTimeout(()=>{if(EN.on&&G.mode==='play'){HUD.zone('Gün '+EN.day);enSay(ENR.gun);enSayMod()}},2600);toast('Gün '+d,'Can və zireh bərpa olundu · sursat yeniləndi')}
function enUpd(dt){if(G.mode!=='play'||CT.t)return;const t=EN.t;if(!t){EN.w-=dt;director.tr=Math.max(director.tr,2.5);if(EN.w<=0&&!P.down)enNew();return}
  if(!t.ok&&t.city===CT.on)enPlace(t);if(!t.ok)return;if(t.city!==CT.on)return;const E=ENT[t.k];
  if(!t.arr&&t.k!=='boss'&&enD(t.p)<20){t.arr=1;E.arr?.(t);HUD.dirty=1}
  const r=E.upd(t,dt);if(r)return enDone(t,r>0||r===true);
  EN.hx-=dt;if(EN.hx<0){EN.hx=rnd(26,38)/enK();if(EN.md?.sp&&(EN.md.sp!=='bru'||!Z.some(q=>q.t==='bru'&&!q.dead)))director.spawn(EN.md.sp);else if(EN.day>3&&Math.random()<.35&&!Z.some(q=>q.t==='bru'&&!q.dead))director.spawn('bru')}}
STG[5]={n:'Dirəniş davam edir',s:[88,-129,0],o:()=>{const t=EN.t;return'Gün '+EN.day+' · '+(!t?'Dincəl, radio növbəti tapşırığı verəcək':t.city!==CT.on?CT.on?'Tunellə metroya qayıt':'Metro tuneli ilə şəhər mərkəzinə keç':ENT[t.k].t(t))},
 w:()=>{const t=EN.t;if(!t)return null;if(t.city!==CT.on)return CT.on?[CTP.out[0],1.4,CTP.out[1]]:[CTP.in[0],-4,CTP.in[1]];const p=(ENT[t.k].w||(q=>q.p))(t);return p?[p.x,p.y+1.2,p.z]:null}};
// ---------- başla, yaddaş, bağlantılar ----------
const enSave=()=>{const s=LS.get('sm-endl');return s&&s.v===1&&s.save&&s.save.en?s:null};
function enStart(){initAudio();G.tour=SH.on=0;const s=enSave(),c=G.mode==='swin'||G.mode==='win'?G.save:null;EN.go=1;if(s){for(const k in s.save.ammo){const a=s.save.ammo[k];a.r=a.r??0;a.m=a.m??0}G.save=SV.last=s.save;Object.assign(G,s.s);NT.got=new Set(s.n)}else if(c)G.save={...c,sh:null,res:[],clk:9,it:ITEMS.map(()=>false),en:null};else G.save=null;G.ck=5;startAt(5);noteVis()}
function enBtn(){const e=$('mEn'),s=enSave();if(e)e.textContent=s?'Gün '+s.save.en.day:PROF.day?'Rekord: gün '+PROF.day:''}
{const cp=checkpoint;checkpoint=function(){cp();if(EN.on)G.save.en={n:EN.n,day:EN.day,tot:EN.tot||0}};
 const sa=startAt;startAt=function(s){const on=s===5;EN.on=on?1:0;EN.go=0;EN.t=null;enHide();const e=on&&G.save&&G.save.en,fresh=on&&!G.save;if(on)Object.assign(EN,{n:e?e.n:0,day:e?e.day:1,tot:e?e.tot:0,w:9,last:'',hx:30});EN.md=on?enMod():null;sa(s);if(!on)return;
   if(fresh){Object.assign(P.own,{rifle:1,smg:1,med:1,molotov:1});P.ammo.med.m=Math.max(2,P.ammo.med.m);P.ammo.molotov.m=Math.max(1,P.ammo.molotov.m);P.w='rifle';SH.clk=9;DN.n=-1}
   dayUpd(0);checkpoint();if(EN.n){enSay(ENR.xos);enSayMod()}else enSay(ENR.ilk)};
 const tm=toMenu;toMenu=function(){tm();EN.on=0;EN.t=null;enHide();for(const m of RES.m)if(m)m.on=0;enBtn()};
 const um=updMission;updMission=function(dt){um(dt);if(EN.on)enUpd(dt)};
 const it=interactables;interactables=function(){const t=EN.on&&EN.t&&EN.t.ok&&EN.t.city===CT.on&&!P.drv&&!P.down?ENT[EN.t.k].int?.(EN.t):null;return t?[1,t[0],t[1],t[2]]:it()};
 const mk=metaKill;metaKill=function(q,src,part){mk(q,src,part);const t=EN.on&&EN.t;if(!t)return;if(t.k==='clear'&&t.arr){t.c++;HUD.dirty=1}if(t.k==='boss'&&q.boss)t.kill=1};
 const du=director.upd;director.upd=function(dt){if(EN.on&&EN.t){const x=dt*(enK()-1);this.tr-=x;this.sp-=x}du.call(this,dt)};
 const hu=G.hurt;G.hurt=(s,d,q,quiet)=>hu(s,EN.on&&q?d*(1+Math.min(.7,(EN.day-1)*.025)):d,q,quiet);
 const fs=fillStats;fillStats=function(id){fs(id);if(id!=='ostat')return;const b=document.querySelector('#over [data-a=restart]');b.hidden=!!EN.on;document.querySelector('#over [data-a=ck]').classList.toggle('p',!!EN.on);document.querySelector('#over [data-a=ck]').textContent=EN.on?'Davam et: gün '+EN.day:'Son nəzarət nöqtəsi';if(!EN.on)return;$('overh').textContent='Gün '+EN.day+': həlak oldun';
   for(const[x,y]of[['Rekord, gün',PROF.day||1],['Tapşırıq',EN.tot||0]]){const d=document.createElement('div'),s=document.createElement('span'),q=document.createElement('b');s.textContent=x;q.textContent=y;d.append(s,q);$(id).prepend(d)}};
 const mi=menuInfo;menuInfo=function(){mi();enBtn()}}
Object.assign(ACH,{day5:['Beşinci gün','Sonsuz rejimdə 5-ci günə çat'],day15:['Şəhərin sahibi','Sonsuz rejimdə 15-ci günə çat']});
