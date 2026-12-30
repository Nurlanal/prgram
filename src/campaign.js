// =====================================================================
//  KAMPANİYA — ardıcıl 12 missiya (31–36 mərhələləri town.js-dədir) və Missiya Meneceri
//  20 Sığınacaq → 21 Aptek → 22 Ulduz Market → 23 Silah anbarı → 24 Metro → 25 Helikopter → 2-ci fəsil (13–15: hündür bina)
//  Yaddaş 'sm-camp' açarındadır: mərhələ, saylar, hadisələr (st) və son təhlükəsiz yer (pt).
// =====================================================================
const CAMP0=20,CAMP1=25;
const NEED_K=[['kit','İlk yardım çantası',5]],NEED_F=[['food','Qida',10],['water','Su',4]],NEED_A=[['gun','Silah',2],['amm','Sursat',4]],MKILL=14,EVAC=120;
// st — cari missiyanın yaddaşa düşən hadisələri
const CMP={st:{},next:null,gen:null,box:[],pilot:null,hb:null,
  // növbəti missiya yalnız əvvəlki bitəndə açılır; geri qayıdış yoxdur
  go(s){if(!SH.camp||s!==G.stage+1||s>CAMP1)return false;this.st={key:this.st.key,gate:this.st.gate};enter(s);return true},
  n:()=>clamp(G.stage-CAMP0+1,1,6)};
const mTag=s=>(s-CAMP0+1)+'. ';
const campMeet=()=>M.filter(m=>!m.down).length;
// ---------- missiyalar ----------
const AMO=[51,-161.6],GENP=[42.85,-4.2,-112.4],MGZ=-109.6,EXIT_M=[41.5,.8,-141];
const inMetro=()=>P.p.y<-1&&P.p.x<44&&P.p.z<-98;
STG[20]={n:mTag(20)+'Sığınacaq',s:[-1,10.6,0],o:'Silahları götür və küçəyə çıx',w:()=>P.own.smg||P.own.shotgun||P.own.rifle?[-.8,1.2,4.4]:[3,1.1,8.2]};
STG[21]={n:mTag(21)+'Aptek',s:[-.8,2.4,0],o:()=>'Aptekə çat · '+nd(),w:()=>G.zone==='aptek'?nearIt():[-14,1.5,-17.75]};
STG[22]={n:mTag(22)+'Ulduz Market',s:[-10.6,-17.75,-.6],o:()=>'Marketə çat · '+nd(),w:()=>G.zone==='market'?nearIt():P.p.z>-60?[3,1.4,Math.max(-70,P.p.z-26)]:[14,1.6,-73]};
STG[23]={n:mTag(23)+'Silah anbarı',s:[13.9,-73,-1.57],
  o:()=>!G.key?'İşçi otağında arxa qapının açarını tap':!DOORS.back.open?'Arxa qapını açarla aç':(P.p.z>-112?'Xəstəxana həyətinə çıx':'Silah anbarına çat · '+nd()),
  w:()=>{const p=P.p;if(!G.key)return[41.1,1,-59.8];if(!DOORS.back.open)return[41.6,1.4,-83.2];if(p.x<60&&p.z>-98)return[61,-2.6,-83.5];if(p.z>-114&&!DOORS.gate.open)return[88,-2.6,-111];if(p.x>60&&p.z>-134)return[88,1.5,-136];if(p.x>62)return[59,1.5,-154];
    const l=left().map(q=>q[0]);if(p.x>43&&p.z<-157&&l.length){let b=null,bd=1e9;for(const i of ITEMS){if(i.got||i.dyn||!l.includes(armKind(i)))continue;const d=Math.hypot(i.x-p.x,i.z-p.z);if(d<bd){bd=d;b=i}}if(b)return[b.x,b.y+.15,b.z]}return[AMO[0],1.5,AMO[1]]}};
STG[24]={n:mTag(24)+'Yeraltı metro',s:[51,-157.5,1.2],
  o:()=>{const t=CMP.st;return t.gen===undefined?'Metroya en, generatoru tap və işə sal':!t.gate2?'Qapı açılana qədər müdafiə ol':t.k<MKILL?'Yoluxmuşları təmizlə · '+Math.min(t.k,MKILL)+'/'+MKILL:t.boss?'Metrodan çıx':'Qəssabı dayandır: başına atəş aç'},
  w:()=>{const t=CMP.st;if(!inMetro()){const e=P.p.z>-141.6&&P.p.x<44;return[41.5,e?-3:.6,e?-124:-139.6]}if(t.gen===undefined)return[GENP[0]-.85,GENP[1]+.9,GENP[2]];if(!t.gate2)return null;if(t.k<MKILL){let b=null,bd=1e9;for(const q of Z){if(q.dead||q.p.y>-2)continue;const d=q.p.distanceTo(P.p);if(d<bd){bd=d;b=q}}return b?bd>5?[b.p.x,b.p.y+2,b.p.z]:null:[P.p.x>10?0:22,-4.4,-105]}return BOSS.q&&!BOSS.q.dead?[BOSS.q.p.x,BOSS.q.p.y+3.4,BOSS.q.p.z]:null}};
STG[25]={n:mTag(25)+'Helikopter',s:[41.5,-145,-1.5],
  o:()=>{const t=CMP.st;if(t.radio===undefined)return'Radio ilə təxliyə helikopterini çağır';if(!HELI.landed)return'Helikopter gələnə qədər həyəti qoru · '+Math.floor(Math.min(t.radio,EVAC))+'/'+EVAC+' san';const h=hbCount();return h[0]<h[1]?'Komanda helikopterə minir · '+h[0]+'/'+h[1]+(M.some(m=>m.down)?' · yaralını qaldır':''):'Helikopterə min!'},
  w:()=>{const t=CMP.st;if(inMetro())return EXIT_M;if(t.radio===undefined)return P.p.x<59?[60,1.5,-154]:[80,1.1,-146];if(!HELI.landed)return null;const d=M.find(m=>m.down);return d?[d.p.x,d.p.y+1.2,d.p.z]:[88,1.8,-160]}};
{const f=shN;shN=()=>G.stage===21?NEED_K:G.stage===22?NEED_F:G.stage===23?NEED_A:f()}
const armKind=i=>i.x<43||i.x>58||i.z>-155||i.z<-167?null:i.t==='ammo'?'amm':WP[i.t]&&!WP[i.t].use&&!WP[i.t].throw?'gun':null;
// silah anbarında götürülənlər sayılır (yerə qoyulan köhnə silah sayılmır)
{const tk=take;take=function(it){const was=it.got;tk(it);if(!SH.camp||G.stage!==23||was||!it.got||it.dyn)return;const k=armKind(it);if(k){SH.col[k]=cnt(k)+1;HUD.dirty=1;checkpoint()}}}

// ---------- mərhələyə giriş ----------
function campEnter(s,ck){G.cmd=null;G.stage=s;G.tm=0;if(!ck)G.ck=s;HUD.zone(STG[s].n);HUD.dirty=1;SH.calm=s===20;const t=CMP.st;
  if(s===20){HUD.say('','Şəhəri yoluxmuşlar ələ keçirib. Komandanla birlikdə xəstəxananın həyətinə çat və təxliyə helikopterini gözlə.',8);setTimeout(()=>{if(G.mode==='play'&&G.stage===20)mateSay(M[0],'Masadan silah götür. Səhərə qədər burada qala bilmərik.',4)},8500);return}
  if(s===21){if(!DOORS.safe.open)openDoor(DOORS.safe);ambient(-11,11,-50,-14,8);ambient(-21,-13,-37,-34,2);if(!ck)say('c1',2,'Aptekə də baş çəkməliyik.')}
  if(s===22){ambient(-11,11,-88,-45,8);ambient(15,41,-86,-60,6);ambient(36.5,41,-63,-58.5,1)}
  if(s===23){if(ck&&DOORS.back.open)ambient(62,98,-108,-68,8);if(ck&&t.gate){ambient(64,112,-182,-145,5);ambient(-6,34,-157,-145,5)}}
  if(s===24){ambient(44,58,-157,-145,3);ambient(-20,34,-157,-145,5);if(t.gate2)ambient(-20,30,-111,-100,Math.max(4,MKILL-t.k),'n,n,n,crw')}
  if(s===25){if(ck)ambient(64,112,-182,-145,7);else setTimeout(()=>G.mode==='play'&&G.stage===25&&inMetro()&&HUD.note('Metrodan çıx və xəstəxana həyətinə qayıt'),4200)}
  // davam edəndə yoluxmuş oyunçunun üstündə yaranmasın
  if(ck)for(let i=Z.length-1;i>=0;i--)if(Z[i].p.distanceTo(P.p)<11)recycle(Z[i],i);
  if(!ck){if(s>21)sound('radio',null,.5);setTimeout(()=>G.mode==='play'&&toast('Yadda saxlanıldı',STG[s].n),s>21?1200:2500)}}
{const f=shEnter;shEnter=function(s,ck){return s>=CAMP0?campEnter(s,ck):f(s,ck)}}

// ---------- əsas yenilənmə ----------
{const f=updMission;updMission=function(dt){if(!SH.camp)return f(dt);updShelter(dt);campUpd(dt)}}
function campUpd(dt){const s=G.stage,p=P.p,z=G.zone,t=CMP.st,E=G.ev;
  if(s===21){if(!t.al&&p.z<-13){t.al=1;for(let i=0;i<3;i++)setTimeout(()=>G.mode==='play'&&sound('alarm',V3(-3.8,1,-40),1,{ref:10}),i*1250);mateSay(M[1],'Maşının siqnalı! Bütün küçə eşitdi!',3);director.horde(7)}
    if(z==='aptek'&&!SH.seen.ap){SH.seen.ap=1;checkpoint()}
    if(!left().length&&!SH.act)CMP.go(22)}
  else if(s===22){if(p.z<-28)say('t1',0,'Uşaqlar, qabaqda market var!');if(!t.h&&p.z<-52){t.h=1;director.spawn('scr');director.horde(6)}
    if(z==='market'){if(G.tm>1)say('t2',1,'Yemək və su götürün, bizə lazım olacaq.');if(!SH.seen.mk){SH.seen.mk=1;checkpoint();setTimeout(()=>G.stage===22&&say('c2',2,'İçəri qaranlıqdır. Fənərləri yandırın.'),6500)}}
    if(!left().length&&!SH.act)CMP.go(23)}
  else if(s===23){if(z==='park'&&!t.park){t.park=1;ambient(62,98,-108,-68,8);ambient(66,96,-106,-72,2,'crw');checkpoint()}
    if(!t.gate&&z==='park'&&p.z<-92){t.gate=1;openDoor(DOORS.gate);director.horde(9);mateSay(M[2],'Darvaza açıldı! Yuxarı, tez!',3);HUD.dirty=1;checkpoint()}
    if(!t.yard&&p.z<-134&&p.x>62){t.yard=1;ambient(64,112,-182,-145,6);checkpoint()}
    if(p.z<-134)cityEv(p,E);
    if(p.x>44&&p.x<58&&p.z<-155&&p.z>-167)say('c3',0,'Silah anbarı budur! Silah və sursat götürün.');
    if(!left().length)CMP.go(24)}
  else if(s===24)metroUpd(dt,t);
  else if(s===25)evacUpd(dt,t);
  if(s>21&&s<24&&p.z<-134||s>23)cityEv(p,E);
  // sakit anlarda avtomatik yaddaş
  if(s>20&&(CMP.as=(CMP.as||0)+dt)>25&&!P.down&&!SH.act&&P.ground&&!G.nearZ&&!HELI.on){CMP.as=0;checkpoint()}
  if(G.frame%20===0)campVis()}
function campVis(){const c=cam.position;if(CMP.gen)CMP.gen.visible=Math.hypot(c.x-GENP[0],c.z-GENP[2])<40;for(const b of CMP.box)b.visible=Math.hypot(c.x-AMO[0],c.z-AMO[1])<45}

// ---------- 5: metro ----------
// yeraltındakı diri yoluxmuşlar; küçədə qalanlar say limitini tutmasın
const metZ=()=>Z.reduce((n,q)=>n+(!q.dead&&q.p.y<-2?1:0),0),metClr=()=>{for(let i=Z.length-1;i>=0;i--)if(Z[i].p.y>-2&&Z[i].p.distanceTo(P.p)>18)recycle(Z[i],i)};
function metroUpd(dt,t){const m=inMetro();
  // dar enişdə axın seyrəlir ki, oyunçu generatora qədər irəliləyə bilsin
  if(t.gen===undefined&&P.p.x<46&&P.p.z>-146&&liveZ()>=4){director.tr=Math.max(director.tr,4);director.sp=Math.max(director.sp,6)}
  if(m&&P.p.y<-3.6){if(!t.in){t.in=1;checkpoint()}if(t.gen===undefined)say('c4',1,'Generator uzaq küncdə olmalıdır.')}
  if(t.gen!==undefined&&!t.gate2){t.gen+=dt;HUD.timer('Darvaza açılır',1-t.gen/26,Math.max(0,26-t.gen));if(t.gen>10&&!t.h2){t.h2=1;director.horde(7)}
    if(t.gen>=26){t.gate2=1;t.k=0;metClr();HUD.timer();openDoor(DOORS.metro);say('c5',0,'Qapı açıldı! İrəli!');ambient(-20,30,-111,-100,MKILL-2,'n,n,n,n,crw');director.spawn('scr');HUD.dirty=1;checkpoint()}}
  if(!t.gate2)return;
  if(t.k<MKILL){if(G.frame%60===0&&m&&metZ()+director.q<Math.min(9,MKILL-t.k)){metClr();director.horde(3)}}
  else if(!t.boss){if(!bossOn()&&!t.won){BOSS.want=1}}
  else if((t.out=(t.out||0)+dt)>2.5)CMP.go(25)}
{const f=bossSpawn;bossSpawn=function(){if(!SH.camp||G.stage!==24)return f();
  // Qəssab stansiyanın uzaq başında yaranır
  const o=director.spawn;director.spawn=()=>{const x=P.p.x>8?-14:28;const s=snapNav(x,-104,-6);return spawnZ('bru',s[0],s[1],{alert:true,y:groundY(s[0],s[1],-6)+.1})};try{return f()}finally{director.spawn=o}}}
{const f=metaKill;metaKill=function(q,src,part){f(q,src,part);if(!SH.camp||G.stage!==24)return;const t=CMP.st;if(q.boss){if(!t.boss){t.boss=1;t.won=1;HUD.timer();HUD.dirty=1;checkpoint()}}else if(t.gate2&&t.k<MKILL&&q.p.y<-2){t.k++;HUD.dirty=1;if(t.k===MKILL){HUD.zone('Stansiya təmizləndi');checkpoint()}}}}

// ---------- 6: 120 saniyəlik müdafiə və təxliyə ----------
const WAVES=[[4,()=>director.horde(12)],[EVAC-90,()=>HUD.say('Radio','“Qartal-1” eşidir. Doxsan saniyəyə oradayıq. Meydançanı təmiz saxlayın.',5,'#ffcb7a')],[34,()=>director.horde(10)],[52,()=>{director.spawn('scr');director.spawn('crw');director.spawn('crw')}],[66,()=>director.horde(12)],[84,()=>{director.horde(8);director.spawn('scr')}],[EVAC-20,()=>{HELI.on=true;director.horde(10);HUD.say('Radio','Sizi görürük! Enirik, on beş saniyə!',4,'#ffcb7a')}]];
function evacUpd(dt,t){if(P.p.z<-134&&P.p.x>62)say('c6',0,'Meydança budur! Radionu tapın.');
  if(t.radio!==undefined){if(!HELI.landed){t.radio+=dt;t.w=t.w||0;while(t.w<WAVES.length&&t.radio>WAVES[t.w][0])WAVES[t.w++][1]();HUD.timer('Helikopterin gəlişi',1-t.radio/EVAC,Math.max(0,EVAC-t.radio));if(G.frame%30===0)HUD.dirty=1}
    if(director.tr>2.5)director.tr=2.5}
  if(HELI.on)updHeli(dt);if(HELI.landed)hbUpd(dt)}
// komandanın minməsi: hər kəs öz tərəfinə qaçır, dırmaşır və oturur
const hbAll=()=>[...M,...RES.m.filter((m,i)=>m&&m.on&&resHere(i))],hbCount=()=>{const L=hbAll();return[L.filter(m=>m.hbs===3).length,L.length]},allOn=()=>hbAll().every(m=>m.hbs===3);
// [x (ön −), oma hündürlüyü, z, baxış, bud, diz] — helikopterin öz məkanında; tərəf (z işarəsi) kameraya görə seçilir
const HSEAT=[[-1.02,1.12,.42,-Math.PI/2,1.42,1.2],[-.78,.98,1.28,0,1.40,1.28],[1.02,.98,1.28,0,1.40,1.28],[.16,1.22,.78,0,1.42,1.36],[-1.02,1.12,-.42,-Math.PI/2,1.42,1.2]],HMID=.24;
const hbQ=new THREE.Quaternion(),hbR=new THREE.Quaternion(),hbA=V3(),hbB=V3();
const hSide=()=>{const h=CMP.hb;return h?h.s:1};
const hLoc=(x,y,z,o)=>HELI.g.localToWorld(o.set(x,y,z));
function hbStart(){HELI.g.updateMatrixWorld(true);HELI.g.worldToLocal(hbA.set(77,1,-147));const s=Math.sign(hbA.z-HMID)||1;const d=hLoc(.1,0,HMID+s*2.5,V3()),n=snapNav(d.x,d.z,0);CMP.hb={s,t:0,d:V3(n[0],0,n[1]),F:new Field()};CMP.hb.F.compute(n[0],n[1],90,0);checkpoint();
  if(!CMP.pilot){const r=new Rig(KIT.elvin,1);r.root.visible=false;scene.add(r.root);CMP.pilot={r,g:{group:new THREE.Group()},yaw:0,t:0,hbs:3}}CMP.pilot.r.root.visible=true}
function hbSit(m,i,k,t){const s=HSEAT[i],S=hSide(),r=m.r,B=r.B,R=r.root,e=sstep(0,1,k);if(m.bag||m.bagF)bagHide(m,1);if(m.bp&&m.bp!==m.bag)m.bp.visible=false;if(m!==HERO&&m!==CMP.pilot)layTo(m,0);m.g.group.visible=false;R.visible=true;
  hLoc(s[0],0,HMID+S*s[2],hbA);if(k<1){hbB.copy(m.h0);hbA.lerpVectors(hbB,hbA,e);hbA.y+=Math.sin(e*Math.PI)*.22}R.position.copy(hbA);
  hbR.setFromAxisAngle(Y1,s[3]||(S<0?Math.PI:0));hbR.premultiply(HELI.g.quaternion);if(k<1)hbR.slerpQuaternions(hbQ.setFromAxisAngle(Y1,m.hy),hbR,e);R.quaternion.copy(hbR);r.setLod(0);
  B.root.position.set(r.r0.x,lerp(r.r0.y,s[1],e),r.r0.z);r.torso(lerp(.35,-.08,e),0,0,.06+Math.sin(t*1.3+i*2)*.008,0,0,.04,Math.sin(t*.45+i*1.9)*.4*e,0);
  const q=Math.sin(k*Math.PI),h=lerp(.3,s[4],e),kn=lerp(.5,s[5],e);r.legs(h+q*.5,kn+q*.5,h-.05-q*.2,kn-.06,.10,.30,.30);shPos(r);
  for(const a of['L','R']){const u=a==='L'?1:-1;if(k<1)gp.set(u*.24,lerp(1.25,s[1]+.10,e)+q*.25,.46);else gp.set(u*.15,s[1]+.10,.34);ik(r,a,gp,gt.set(u*.7,-.7,-.15));r.armDir(a,ua,fa,0,.2)}}
// işıq kabinənin içində yox, minilən tərəfdə yuxarıdadır
const hbLit=()=>{HELI.l.i=42;hLoc(-1.4,3.7,HMID+hSide()*3.6,HELI.l.p)};
function hbUpd(dt){if(!CMP.hb)hbStart();hbLit();const h=CMP.hb,D=h.d;h.t+=dt;
  M.forEach((m,i)=>{if(m.hbs===3){hbSit(m,i,1,P.t);m.p.copy(m.r.root.position);return}
    if(m.hbs===2){m.ht+=dt;const k=clamp(m.ht/1.5);hbSit(m,i,k,P.t);m.p.copy(m.r.root.position);if(k>=1){m.hbs=3;HUD.dirty=1;sound('step',m.p,.8);if(!allOn())HUD.note('Helikopterdə: '+hbCount().join('/'))}return}
    if(m.down){m.lk=null;m.hw=0;m.hb=0;return}if(m.act&&m.act.k==='rev')return;
    if(m.av){const a=VEH.av.find(a=>a.m===m);a&&avOff(a)}
    if(h.t<.5+i*.9)return;m.act=null;m.hb=1;m.lk=[D.x,D.z];m.lk.F=h.F;m.hw=(m.hw||0)+dt;
    if(Math.hypot(m.p.x-D.x,m.p.z-D.z)<1.25||m.hw>16){if(m.hw>16)m.p.copy(D);if(M.some(q=>q.hbs===2&&q.ht<.7))return;m.lk=null;m.hb=0;m.hbs=2;m.ht=0;m.ride=1;m.tz=null;m.v.set(0,0,0);m.fl.visible=false;m.h0=m.p.clone();m.hy=m.aimY;sound('metalDoor',m.p,.35)}});
  // xilas edilənlər salona girir
  RES.m.forEach((m,i)=>{if(!m||!m.on||!resHere(i)||m.hbs===3)return;m.t+=dt;if(h.t<1.2+i*.7)return;m.hb=1;m.hw=(m.hw||0)+dt;const d=Math.hypot(m.p.x-D.x,m.p.z-D.z);m.r.root.visible=true;
    if(m.hbs===2){m.ht+=dt;const k=clamp(m.ht/1.1);hLoc(.3,.55,HMID,hbA);m.p.lerpVectors(m.h0,hbA,sstep(0,1,k));m.v.set(0,0,0);m.cr=.5*k;resAnim(m,dt);if(k>=1){m.hbs=3;m.away=1;m.r.root.visible=false;HUD.dirty=1}return}
    if(d<1.3||m.hw>18){if(m.hw>18)m.p.copy(D);m.hbs=2;m.ht=0;m.h0=m.p.clone();return}
    let dx=(D.x-m.p.x)/d,dz=(D.z-m.p.z)/d;if(d>2.4&&h.F.dir(m.p.x,m.p.z,m.dir,m.p.y)){dx=m.dir.x;dz=m.dir.z}m.v.x+=(dx*4.8-m.v.x)*Math.min(1,dt*8);m.v.z+=(dz*4.8-m.v.z)*Math.min(1,dt*8);m.p.x+=m.v.x*dt;m.p.z+=m.v.z*dt;resolve(m.p,.3,m.p.y,1.6);m.p.y=groundY(m.p.x,m.p.z,m.p.y);m.cr*=.9;m.aimY=Math.atan2(m.v.x,m.v.z);resAnim(m,dt)});
  hbSit(CMP.pilot,4,1,P.t+3);if(allOn())say('c7',1,'Mindik, sür!')}
function hbOff(){CMP.hb=null;HELI.l.i=120;for(const m of[...M,HERO,...RES.m]){if(!m)continue;if(m.hbs&&m.r){m.r.root.rotation.set(0,m.yaw||0,0);if(m!==HERO||m.g)m.g.group.visible=m===HERO||M.includes(m);if(m.bag||m.bagF)bagHide(m,0);if(m.bp&&m.bp!==m.bag)m.bp.visible=!!SH.on}m.hbs=m.hw=m.hb=0;m.h0=null}if(CMP.pilot)CMP.pilot.r.root.visible=false}
// oyunçu yalnız hamı minəndən sonra minir; helikopter boş yerlə qalxmır
function hbBoard(){if(!allOn()){const c=hbCount(),d=M.find(m=>m.down);return HUD.note(d?d.name+' yaralıdır — əvvəl onu qaldır':'Hamı minməyib — '+c[0]+'/'+c[1])}
  G.boarding=true;G.mode='cine';G.ct=0;G.up=0;HUD.timer();unlock();$('hud').classList.add('hide');VM.root.visible=false;P.flash=false;sound('pick',null,.6);director.q=0;
  const h=HERO;heroLayer(0);h.p.copy(P.p);h.v.set(0,0,0);h.yaw=h.aimY=h.hy=P.yaw+Math.PI;h.h0=P.p.clone();h.hbs=2;h.down=false;h.r.root.visible=true}
{const f=updCine;updCine=function(dt){if(!SH.camp)return f(dt);G.ct+=dt;const H=HELI,g=H.g,t=G.ct,h=HERO;const k=clamp((t-.15)/1.6);
  if(k>=1&&h.hbs===2){h.hbs=3;sound('metalDoor',null,.6)}
  // havaya qalxma: yalnız hamı oturandan sonra
  if(h.hbs===3&&allOn()&&t>2.6){if(!H.dep){heliCol(false);H.dep=true;G.up=0}G.up+=dt}
  const u=sstep(0,8,G.up||0);if(H.dep){g.position.y=u*24;g.position.x=88-u*u*26;g.position.z=-160+u*u*34;g.rotation.z=u*.12}updHeli(dt);g.updateMatrixWorld(true);hbLit();
  M.forEach((m,i)=>hbSit(m,i,1,U.time.value));hbSit(h,3,k,U.time.value);hbSit(CMP.pilot,4,1,U.time.value+3);
  // minərkən yaxın plan, sonra uzaqlaşan kadr
  const w=sstep(2.2,5,t);hLoc(-1.1,1.7,HMID+hSide()*6.2,hbA);if(H.dep&&!H.c0)H.c0=hbA.clone();const a=H.c0||hbA;cam.position.set(lerp(a.x,77+u*4,w),lerp(a.y,2.2+u*5,w),lerp(a.z,-147,w));cam.up.set(0,1,0);_b.copy(g.position);_b.y+=lerp(1.3,2,w);cam.lookAt(_b);cam.position.y+=Math.sin(t*3)*.02;if(cam.fov!==52){cam.fov=52;cam.updateProjectionMatrix()}flash.intensity=0;
  for(let i=Z.length-1;i>=0;i--)if(Z[i].p.distanceTo(cam.position)<4)recycle(Z[i],i);
  if((G.up||0)>8&&!G.won){G.won=true;campWin();$('fade').classList.add('on');setTimeout(()=>{G.mode='win';show('win');fillStats('wstat')},1500)}}}
// ---------- qələbə: növbəti fəsil açılır ----------
const CH2=[-4,-76,Math.PI-.25];
function campWin(){checkpoint();const n=RES.m.filter((m,i)=>m&&m.on&&resHere(i)).length,sv={...G.save,res:[],clk:20,camp:0,pt:CH2,sh:{...G.save.sh,col:{}}};metaWin();PROF.ch=Math.max(2,PROF.ch||1);LS.set('sm-prof',PROF);
  const s={v:1,t:Date.now(),ck:13,save:sv,diff:SET.diff,s:{kills:G.kills,heads:G.heads,shots:G.shots,hits:G.hits,time:G.time},n:[...NT.got]};LS.set('sm-shelter',s);LS.set('sm-shelter0',s);G.save=SV.last=sv;contBtn();chBtn();
  $('winx').textContent='Bütün komanda helikopterlə təxliyə edildi'+(n?', '+n+' nəfər xilas olundu':'')+'. 2-ci fəsil açıldı: hündür binada sığınacaq qurun.'}
function chBtn(){const b=$('bCh2');if(b)b.parentNode.hidden=!((PROF.ch||1)>1&&LS.get('sm-shelter0'))}

// ---------- qarşılıqlı əlaqə ----------
{const f=shInter;shInter=function(chk){f(chk);if(!SH.camp||SH.act)return;const s=G.stage,t=CMP.st;
  if(s===23&&!DOORS.back.open)chk(42,1.3,-83.2,2.6,G.key?'Arxa qapını aç':'Qapı kilidlidir — açar lazımdır',()=>{if(!G.key){sound('dry',null,.6);return HUD.note('Açar işçi otağındadır')}t.key=1;openDoor(DOORS.back);HUD.dirty=1;checkpoint()});
  if(s===24&&t.gen===undefined)chk(GENP[0],GENP[1]+.75,GENP[2],2.6,'Generatoru işə sal (basıb saxla)',()=>{t.gen=0;CMP.snd=sound('gen',V3(...GENP),1.3,{loop:true,ref:6});genLamp(1);director.horde(9);mateSay(M[1],'İşlədi! Darvaza yavaş açılır, dözün!',3);HUD.dirty=1},1.6);
  if(s===25&&t.radio===undefined)chk(80,1,-146,2.4,'Helikopteri çağır (basıb saxla)',()=>{checkpoint();t.radio=0;t.w=0;HUD.note('Siqnal göndərildi — '+EVAC+' saniyə dözün');sound('radio',null,.7);HUD.dirty=1},1.2);
  if(s===25&&HELI.landed&&Math.hypot(P.p.x-88,P.p.z+160)<5.2)chk(88,1.5,-160,6.5,allOn()?'Helikopterə min':'Helikopter — hamını gözləyir',hbBoard)}}

// ---------- metro qapısı, generator, silah qutuları (statik işığa toxunmur) ----------
const genLamp=on=>{const l=CMP.lamp;if(l)l.material=on?MAT.emGreen:MAT.emRed||GM.red||GM.dark};
function campBuild(){DOORS.metro=door(41.5,MGZ,4.0,.14,3.15,0x6f777a,-4.2,true);
  const g=CMP.gen=new THREE.Group(),a=(w,h,d,x,y,z,m,r=.03)=>{const o=new THREE.Mesh(new THREE.RoundedBoxGeometry(w,h,d,2,Math.min(r,h/2.2,d/2.2)),m);o.position.set(x,y,z);g.add(o);return o},gr=new THREE.MeshStandardMaterial({color:0x5d6a3a,roughness:.6,metalness:.25}),dk=GM.dark,st=GM.steel;
  a(.62,.72,1.3,0,.52,0,gr,.05);a(.70,.09,1.42,0,.10,0,dk);a(.56,.06,1.2,0,.91,0,dk);for(let i=0;i<5;i++)a(.02,.34,.05,-.315,.52,-.40+i*.10,dk,.008);a(.03,.34,.34,-.32,.60,.36,st,.01);for(const y of[.70,.58])a(.03,.04,.20,-.345,y,.36,dk,.01);CMP.lamp=a(.035,.06,.06,-.345,.86,.36,dk,.012);
  const e=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.7,12),st);e.position.set(.12,1.2,-.45);g.add(e);for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(.10,.015,6,16,Math.PI),st);h.position.set(0,.93,s*.3);g.add(h)}
  g.position.set(...GENP);scene.add(g);collide(GENP[0],GENP[2],.72,1.42,-4.2,-3.1);
  // silah anbarı: tam tərtibdə otaq hazırdır, açıq tərtibdə eyni yerdə hərbi qutular durur
  const full=ARK.length>0,wood=new THREE.MeshStandardMaterial({color:0x4a5030,roughness:.85}),kase=(x,z,y,w,h,d,ry=0)=>{const b=new THREE.Group();for(const[W,H,D,Y,m]of[[w,h*.66,d,h*.33,wood],[w*1.03,h*.32,d*1.04,h*.83,wood],[.06,h*.5,d*1.08,h*.6,dk]]){const o=new THREE.Mesh(new THREE.RoundedBoxGeometry(W,H,D,2,.018),m);o.position.y=Y;b.add(o)}b.position.set(x,y,z);b.rotation.y=ry;b.traverse(o=>o.castShadow=o.receiveShadow=true);scene.add(b);CMP.box.push(b)};
  const put=(t,x,z,y,ry)=>{const i={t,x,z,y,ry};ITEMS.push(i);itemPut(i)};
  if(full){for(const x of[48.6,53.4]){const s=snapNav(x,-161.2,0);put('ammo',s[0],s[1],.05)}}
  else{for(const[x,z,w,ry]of[[48.6,-162.2,1.5,.04],[51.2,-162.5,1.6,-.05],[53.8,-162.2,1.5,.06]]){kase(x,z,0,w,.52,.72,ry);collide(x,z,w,.74,0,.55,ry);kase(x-.2,z,.52,w*.62,.34,.56,ry+.1)}
    put('rifle',48.75,-161.9,.90,HPI);put('shotgun',51.3,-162.25,.90,HPI);put('smg',53.7,-161.95,.90,HPI);if(WP.carb)put('carb',50.7,-162.75,.90,HPI);
    for(const[x,z]of[[49.7,-161.0],[50.6,-160.5],[52.4,-160.8],[54.6,-160.6],[47.6,-160.9]]){const s=snapNav(x,z,0);put('ammo',s[0],s[1],.02)}
    const t=canvasTex(1024,176,q=>{q.fillStyle='#17181a';q.fillRect(0,0,1024,176);q.strokeStyle='#4a3a2c';q.lineWidth=8;q.strokeRect(6,6,1012,164);q.fillStyle='#ead9ad';q.font='700 104px SMFont,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('SİLAH ANBARI',512,98)}),b=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.58),new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.5,roughness:.7}));b.position.set(51.2,2.5,-164.28);scene.add(b);CMP.box.push(b)}
  // stansiya divarının arxasındakı yalançı yol zolağı bağlanır: divara söykənən oyunçunu həm yoldaşlar, həm yoluxmuşlar tapsın
  collide(7.4,-98.45,61.6,.6,-6.2,1);collide(7.4,-112.85,61.6,.8,-6.2,1);
  genLamp(0);campVis();campMig();contBtn();chBtn()}
{const f=prBuild;prBuild=function(){f();campBuild()}}

// ---------- yaddaş və bərpa ----------
{const f=shSnap;shSnap=()=>({...f(),camp:SH.camp?1:0})}
{const cp=checkpoint;checkpoint=function(){cp();if(!SH.camp)return;const p=P.p,j=navI(p.x,p.z,p.y),o=G.save;o.st={...CMP.st};if(o.st.gen!==undefined&&!o.st.gate2)delete o.st.gen,delete o.st.h2;for(const k of['radio','w','out'])delete o.st[k];if(o.st.boss)o.st.out=0;if(G.key)o.st.key=1;
  // son təhlükəsiz yer; helikopter meydançası və maşın istisnadır
  if(P.ground&&!P.drv&&!P.down&&j>=0&&NAV.walk[j]&&Math.abs(p.y-groundY(p.x,p.z,p.y))<.4&&!(HELI.on||HELI.landed))CMP.pt=[+p.x.toFixed(2),+p.z.toFixed(2),+P.yaw.toFixed(2),+p.y.toFixed(2),G.stage];if(CMP.pt&&CMP.pt[4]===G.stage)o.pt=CMP.pt}}
{const f=closeDoors;closeDoors=function(){f();const d=DOORS.metro,o=n=>{const q=DOORS[n];q.open=1;q.c.on=false},s=CMP.next,t=CMP.st;if(s>=CAMP0){if(s>23||s===23&&t.key&&t.park)o('back');if(s>23||t.gate)o('gate')}
  if(d&&!(s>=CAMP0&&s<25&&!t.gate2)){d.open=1;d.t=1;d.c.on=false;d.g.visible=false;if(d.mg)d.mg.visible=false}}}
{const f=startAt;startAt=function(s){HUD.subs.length=0;SH.camp=s>=CAMP0?1:0;if(SH.camp){SH.on=1;G.tour=0}hbOff();HELI.c0=null;const sv=s%10&&G.save||{};CMP.st=SH.camp?{...sv.st}:{};CMP.next=s;CMP.as=0;CMP.pt=null;if(CMP.snd){try{CMP.snd.s.stop()}catch(e){}CMP.snd=null}
  const S=STG[s],o=S.s,pt=sv.pt&&(!SH.camp||sv.pt[4]===s)?sv.pt:null;if(pt)S.s=pt;try{f(s)}finally{S.s=o;CMP.next=null}
  if(!SH.camp){genLamp(0);return}
  G.key=!!CMP.st.key;for(const i of ITEMS)if(i.t==='key'){i.got=G.key;i.g.visible=!G.key}
  genLamp(CMP.st.gate2||s>24?1:0);if(s>20)G.safe=G.time+3;campVis()}}
{const f=toMenu;toMenu=function(){f();SH.camp=0;hbOff();chBtn()}}
{const f=fillStats;fillStats=function(id){f(id);if(id!=='ostat')return;const a=document.querySelector('#over [data-a=ck]'),b=document.querySelector('#over [data-a=restart]');a.classList.toggle('p',!G.wave);b.classList.toggle('p',!!G.wave)}}
