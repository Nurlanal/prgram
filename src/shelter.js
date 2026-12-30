// =====================================================================
//  SIĞINACAQ MİSSİYASI: market → aptek → 9-cu mərtəbə → təhlükəsiz otaq → səhər
// =====================================================================
const SH={on:0,camp:0,calm:0,mix:0,day:0,clk:20,items:null,bags:[],col:{},hun:80,thi:80,fat:15,act:null,seen:{},say:{}};
// ad, çəki (kq), qrup, təsir
const SI={
 bread:{n:'Çörək',w:.5,g:'food',hun:30},can:{n:'Konserv',w:.5,g:'food',hun:38},bis:{n:'Peçenye',w:.3,g:'food',hun:20},cho:{n:'Şokolad',w:.2,g:'food',hun:16,fat:-6},
 wat:{n:'Su şüşəsi',w:1,g:'water',thi:48},enr:{n:'Enerji içkisi',w:.4,g:'extra',thi:18,fat:-28,st:100},
 kit:{n:'İlk yardım çantası',w:1,g:'kit',hp:70},ban:{n:'Bint',w:.1,g:'ban',hp:28},med:{n:'Dərman qutusu',w:.2,g:'med',hp:18,fat:-8},pai:{n:'Ağrıkəsici',w:.1,g:'extra2',hp:12,reg:20}};
// kampaniyada (camp) çanta və əşya sistemi işləyir, amma baxış bucağı, işıq və saat əsas oyundakı kimi qalır
const shq=()=>SH.on&&!SH.camp;
const NEED1=[['food','Qida',8],['water','Su',4]],NEED2=[['kit','İlk yardım',2],['ban','Bint',4],['med','Dərman',2]],BAGW=8;
let shN=()=>G.stage===11?NEED1:G.stage===12?NEED2:null;
const cnt=g=>SH.col[g]||0,left=()=>(shN()||[]).filter(([g,,n])=>cnt(g)<n),nd=()=>(shN()||[]).map(([g,t,n])=>t+' '+Math.min(n,cnt(g))+'/'+n).join(' · ');
const bagW=b=>{let w=0;for(const k in b)w+=SI[k].w*b[k];return w},total=k=>SH.bags.reduce((a,b)=>a+(b[k]||0),0),totG=g=>{let n=0;for(const k in SI)if(SI[k].g===g)n+=total(k);return n};
function takeFrom(k,who=0){for(const i of[who,0,1,2,3])if(SH.bags[i][k]>0){SH.bags[i][k]--;return true}return false}
function putBag(k,who){const o=[who,0,1,2,3];for(const i of o)if(bagW(SH.bags[i])+SI[k].w<=BAGW+1e-6){SH.bags[i][k]=(SH.bags[i][k]||0)+1;return i}return -1}
// ---------- əşyaların modelləri ----------
function uvBox(w,h,d,cell,n=8){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(cell%n+clamp(u.getX(i),.02,.98))/n,1-((cell/n|0)+1-clamp(u.getY(i),.02,.98))/n);g.translate(0,h/2,0);return whiteC(g)}
function whiteC(g){if(!g.attributes.color)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));return g}
const SG={};
function simesh(k,v=0){const s=SG[k+v]??=(()=>{const L=(key,c,pts)=>[whiteC(pgeo(key,c,lathe(pts,14,1))),MAT.prod];
  if(k==='bread'){const g=new THREE.RoundedBoxGeometry(.27,.115,.125,3,.052);g.translate(0,.0575,0);const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y=p.getY(i)/.115,s=Math.pow(Math.abs(Math.sin(p.getX(i)*46)),6)*y,a=lerp(.62,.42,y)+s*.35;c.set([a,a*(.62+s*.2),a*(.30+s*.25)],i*3);p.setY(i,p.getY(i)*(1-.35*Math.pow(Math.abs(p.getX(i))/.135,3)))}g.setAttribute('color',new THREE.BufferAttribute(c,3));return[g,MAT.cloth]}
  if(k==='can')return L('canF',[8,9,10,11][v%4],[[0,0],[.037,.002],[.037,.11],[.034,.113],[0,.112]]);if(k==='wat')return L('bigF',3,[[0,0],[.055,.002],[.057,.22],[.022,.30],[.022,.335],[0,.337]]);if(k==='enr')return L('slimF',12,[[0,0],[.027,.004],[.027,.155],[.022,.165],[0,.164]]);
  if(k==='bis')return[uvBox(.18,.085,.07,22),MAT.prod];if(k==='cho')return[uvBox(.17,.075,.022,60),MAT.prod];if(k==='med')return[uvBox(.13,.09,.06,13),MAT.med];if(k==='pai')return[uvBox(.11,.06,.05,0),MAT.med];
  if(k==='ban'){const g=new THREE.CylinderGeometry(.036,.036,.085,16);g.translate(0,.0425,0);return[whiteC(g),MAT.cloth]}
  const g=uvBox(.30,.20,.11,45);return[g,MAT.med]})();const m=new THREE.Mesh(s[0],s[1]);m.castShadow=Q.shadow>1;return m}
// məhsulların yerləri: gedilə bilən nöqtədən rəfə şüa atılır, əşya rəfin ön kənarına qoyulur
function shItems(){if(SH.items)return;SH.items=[];let sd=4711;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,o=V3(),d=V3(),S=[];
  const scan=(x0,x1,z0,z1,fy,lv,ok,ks,sp)=>{const spots=[];for(let n=0;n<9000&&spots.length<ks.length;n++){const x=x0+Math.floor(R()*(x1-x0)*2)/2+.25,z=z0+Math.floor(R()*(z1-z0)*2)/2+.25,j=navI(x,z);if(j<0||!NAV.walk[j])continue;const a=(R()*4|0)*Math.PI/2;d.set(Math.round(Math.sin(a)),0,Math.round(Math.cos(a)));const y=fy+lv[R()*lv.length|0];o.set(x,y+.08,z);const h=raycast(o,d,.95);if(!h||!h.c||!ok(h.c))continue;const X=x+d.x*(h.t+.055),Z=z+d.z*(h.t+.055),c=h.c,dx=X-c.x,dz=Z-c.z,l=Math.abs(dx*c.c-dz*c.s);if(l>c.hx-.15)continue;if([...spots,...SH.items].some(s=>Math.abs(s.y-y)<.2&&Math.hypot(s.x-X,s.z-Z)<sp||spots.includes(s)&&Math.hypot(s.x-X,s.z-Z)<sp))continue;spots.push({x:X,y,z:Z,sx:x,sz:z,ry:Math.atan2(-d.x,-d.z)})}
    spots.forEach((s,i)=>SH.items.push({k:ks[i],v:i,...s,sy:fy}))};
  const mix=o=>{const a=[];for(const k in o)for(let i=0;i<o[k];i++)a.push(k);for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  scan(14,41,-87,-59,0,[.558,.938,1.298],c=>c.y1<2.1&&c.y1>1.95&&[.47,.26].some(v=>Math.abs(c.hz-v)<.012),mix({bread:4,can:6,bis:4,cho:3,wat:8,enr:3}),1.5);
  scan(-22,-13,-22,-13.5,.12,[.853,1.213],c=>Math.abs(c.hz-.17)<.01&&c.y1>2.2,mix({kit:4,ban:7,med:5,pai:3}),.42);
  // mənzillərdəki qalıqlar
  for(const[L,S_,k]of[[1,0,'can'],[2,1,'wat'],[4,0,'bis'],[5,1,'ban'],[7,0,'cho'],[6,1,'can']]){const Z=S_?-47.75+7.35:-54.25-7.35;SH.items.push({k,v:L,x:-13.75,y:TB[L]+.768,z:Z,sx:-13.75,sz:Z,sy:TB[L],ry:L,home:1})}
  scan(-22,-13,-22,-13.5,.12,[.853,1.213],c=>Math.abs(c.hz-.17)<.01&&c.y1>2.2,mix({kit:4}),.36);
  for(const it of SH.items){it.m=simesh(it.k,it.v);it.m.position.set(it.x,it.y,it.z);it.m.rotation.y=it.ry+(it.v%3-1)*.2;const g=new THREE.Sprite(GLOW['s'+SI[it.k].g]??=(()=>{const m=GLOW.ammo.clone();m.color.set({food:0xffc070,water:0x70c8ff}[SI[it.k].g]||0x70ffa8);m.opacity=.36;return m})());g.scale.setScalar(.36);g.position.y=.08;it.m.add(g);it.m.visible=false;scene.add(it.m)}}
// ---------- yaddaş ----------
let shSnap=()=>({bags:SH.bags.map(b=>({...b})),col:{...SH.col},hun:SH.hun,thi:SH.thi,fat:SH.fat,clk:SH.clk,got:SH.items.map(i=>i.got?1:0)});
function shReset(){Object.assign(SH,{calm:0,mix:0,safe:0,act:null,locked:0,sleep:0,morn:0,want:null,done:0,kn:0,kt:0,sitT:0,talk:4,ti:-1});P.low=0;P.sit=null;SH.day=0;document.body.classList.toggle('sh',!!SH.on);for(const m of M){m.rest=m.lk=null;m.pk=0;m.g.group.visible=true;if(m.bp)m.bp.visible=!!SH.on||m.bp===m.bag;if(m.pr)m.pr.visible=false}for(const b of SH.floorBags||[])b.visible=false;if(SH.food)SH.food.visible=false;if(SH.pm)SH.pm.visible=false;for(const l of TLT)if(l.dl)l.kill=1;if(SH.items)for(const i of SH.items)i.m.visible=false;HD.L&&(HD.L.g.visible=HD.R.g.visible=true)}
function shLoad(s){shInit();shReset();const q=s>10&&G.save&&G.save.sh;Object.assign(SH,q?{bags:q.bags.map(b=>({...b})),col:{...q.col},hun:q.hun,thi:q.thi,fat:q.fat,clk:q.clk}:{bags:[{},{},{},{}],col:{},hun:80,thi:80,fat:15,clk:20});SH.items.forEach((i,k)=>{i.got=q?!!q.got[k]:false;i.res=null});for(const it of ITEMS)if(it.t==='key'){it.got=true;it.g.visible=false}
  SH.seen={};SH.say={};SH.rooms={};SH.did={};SH.flo=new Set();SH.reg=0;SH.dn=0;SH.auto=0;for(const m of M)Object.assign(m,{hun:75,thi:75,nx:rnd(2,5),seq:0});
  for(const d of SDOORS){d.lock=0;const on=d===DOORS.balc||d===DOORS.shelter?0:d===DOORS.entry?(s>=14&&s<20?1:0):(d.o.no*5%7<3?1:0);d.open=d.t=on;d.c.on=!on}
  if(s>=14&&s<20)towEnc(8,2);if(s===15){SH.rooms={m:1,y:1,h:1,e:1};SH.locked=1;DOORS.shelter.lock=1}}
const NOPOS=[[-15.25,-49.6],[-16.2,-52.6],[-14.2,-52.8]];
function shInit(){if(SH.init)return;SH.init=1;shItems();
  // kürək çantaları
  const mk=(c,s)=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({map:MAT.cloth.map,color:c,roughness:.95}),a=(w,h,d,x,y,z,r=.05,q=m)=>{const b=new THREE.Mesh(new THREE.RoundedBoxGeometry(w,h,d,2,r),q);b.position.set(x,y,z);b.castShadow=true;g.add(b)};a(.32,.44,.17,0,.22,0,.07);a(.25,.17,.07,0,.15,-.11,.03);a(.27,.10,.19,0,.43,0,.045);for(const e of[-1,1]){a(.05,.20,.10,e*.18,.14,0,.025);a(.035,.02,.16,e*.09,.30,-.10,.008,GM.dark)}g.scale.setScalar(s||1);return g};
  const C=[0x4a5236,0x5a3a2a,0x2c4450,0x3a3a3c];M.forEach((m,i)=>{if(!m.bag){m.bp=mk(C[i]);const sp=m.r.B.spine;sp.add(m.bp);const w=new THREE.Vector3(...m.r.k.J[m.r.k.bones.findIndex(n=>n.replace('01','')==='spine')]);m.bp.position.set(0,-w.y+1.02,-w.z-.17)}m.pr=new THREE.Group();scene.add(m.pr);for(const k of['wat','bread','can','ban']){const q=simesh(k);q.name=k;m.pr.add(q)}m.pr.visible=false;m.fd=new Field()});
  SH.floorBags=C.map((c,i)=>{const b=mk(c);b.position.set([-16.95,-16.55,-13.6,-16.98][i],TB[8],[-44.95,-44.98,-45.25,-44.5][i]);b.rotation.set(-.16,[3.0,3.3,-.2,1.6][i],0,'YXZ');b.visible=false;scene.add(b);return b});
  // paylanmış yemək: stolun üstü
  SH.food=new THREE.Group();[['wat',-.2,.1],['wat',.05,-.3],['wat',.24,.25],['bread',-.05,.12],['can',.18,-.08],['can',-.22,-.22],['bis',.02,.42],['cho',-.25,.36]].forEach(([k,x,z],i)=>{const m=simesh(k,i);m.position.set(-13.75+x,TB[8]+.767,-40+z);m.rotation.y=i;SH.food.add(m)});SH.food.visible=false;scene.add(SH.food);
  for(const[z,x]of[[-39.65,-13.1],[-42.9,-13.0],[-46.1,-13.0]]){const l=tlight(8,x,TB[8]+1.7,z,0xd0deff,9,9);l.dl=1;l.kill=1}
  // birinci şəxsdə görünən ayaqlar
  SH.mk=shLegs;shLegs()}
function shLegs(){if(!SH.mk)return;const h=HERO.r;if(h.legM){SH.legs=h.legM;return}const k=h.k,m=h.mesh.material.clone();m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(vRest.y>${(h.r0.y+.05).toFixed(3)}||abs(vRest.x)>.235)discard;`)};m.customProgramCacheKey=()=>'legs';m.userData={};
  m.customProgramCacheKey=()=>'legs'+k.name;const L=new THREE.SkinnedMesh(k.lods[0],m);L.bind(h.mesh.skeleton,h.mesh.bindMatrix);L.frustumCulled=false;h.mesh.add(L);L.castShadow=false;bakeLit(m);SH.legs=h.legM=L}
// ---------- mərhələlər ----------
STG[10]={n:'Təhlükəsiz otaq',s:[-1,10.6,0],o:'Silahları götür və küçəyə çıx',w:()=>P.own.smg||P.own.shotgun?[-.8,1.2,4.4]:[3,1.1,8.2]};
const nearIt=()=>{let b=null,bd=1e9;const L=left().map(l=>l[0]);for(const i of SH.items){if(i.got||!L.includes(SI[i.k].g)||i.home)continue;const d=Math.hypot(i.x-P.p.x,i.z-P.p.z);if(d<bd){bd=d;b=i}}return b?[b.x,b.y+.1,b.z]:null};
STG[11]={n:'1. Ulduz Market',s:[-.8,2.4,0],o:()=>'Market tapın və ərzaq ehtiyatı toplayın · '+nd(),w:()=>G.zone==='market'?nearIt():P.p.z>-60?[3,1.4,Math.max(-70,P.p.z-26)]:[14,1.6,-73]};
STG[12]={n:'2. Aptek',s:[13.9,-73,1.57],o:()=>'Aptek tapın və tibbi ləvazimatlar toplayın · '+nd(),w:()=>G.zone==='aptek'?nearIt():P.p.z<-46?[P.p.x>8?0:-3,1.4,Math.min(-20,P.p.z+26)]:[-14,1.5,-17.75]};
STG[13]={n:'3. Yaşayış binası',s:[-10.6,-17.75,-.6],o:()=>G.zone==='tower'?'Yaşayış binasına daxil olun və 9-cu mərtəbəyə qalxın · mərtəbə '+(towL(P.p.x,P.p.z,P.p.y)+1)+'/9':'Yaşayış binasına daxil olun və 9-cu mərtəbəyə qalxın',w:()=>{if(G.zone!=='tower')return[-14.5,1.5,-51.25];const L=towL(P.p.x,P.p.z,P.p.y),r=stR(P.p.x,P.p.z);return r<0?[-17.6,TB[L]+1.2,-53.5]:P.p.z<-52.65&&P.p.x>-21.4?[-22.4,P.p.y+1.6,-53]:[-17.2,TB[L+1]+1.2,-51.5]}};
const inHome=p=>p.y>23&&p.z>-47.55&&p.x<-12.2,allIn=()=>M.every(m=>m.down?inHome(m.p):inHome(m.p)),ROOMS=[['m','mətbəx',...(pkHas('kit')?[-18.5,-46.4]:[-20.4,-46])],['y','yataq otağı',-19.4,-42.4],['h','hamam',-21.9,-43.2],['e','qonaq otağı',-14.6,-42.2]],roomN=()=>ROOMS.filter(r=>SH.rooms[r[0]]).length;
STG[14]={n:'4. Sığınacaq mənzili',s:[-15.25,-50.6,Math.PI,24],o:()=>{const t='Otağa sığının və qapını bağlayın · ';if(!inHome(P.p)&&!SH.rooms.e)return t+'17-ci... '.slice(0,0)+'mənzil 18';if(roomN()<4)return t+'mənzili yoxla '+roomN()+'/4';if(!allIn())return t+'yoldaşları gözlə '+M.filter(m=>inHome(m.p)).length+'/3';return t+(DOORS.shelter.open?'giriş qapısını bağla':'qapını kilidlə')},
  w:()=>{if(!inHome(P.p))return[-15.25,25.1,-46.75];if(roomN()<4){const r=ROOMS.find(r=>!SH.rooms[r[0]]);return[r[2],25,r[3]]}return allIn()?[-15.25,25,-47.7]:null}};
const TASK=[['sh','yeməyi payla'],['ea','ye'],['dr','su iç'],['tr','yaranı sarı'],['si','otur']];const tasks=()=>TASK.filter(t=>!(SH.did[t[0]]||t[0]==='ea'&&!totG('food')||t[0]==='dr'&&!total('wat')||t[0]==='tr'&&P.hp>=90));
STG[15]={n:'5. Təhlükəsiz otaq',s:[-15.75,-43.2,-2.4,24],o:()=>{if(SH.morn)return'Səhər açıldı. Növbəti günə hazırlaşın.';const t=tasks();return'Təhlükəsiz yerdəsiniz. Dincəlin və gücünüzü bərpa edin · '+(t.length?t.map(x=>x[1]).join(', '):'çarpayıda yat')},w:()=>{if(SH.morn)return null;const t=tasks()[0];return!t?[-20.75,24.7,-39.6]:t[0]==='si'?[-15.25,24.6,-39.1]:t[0]==='tr'?null:[-13.75,24.8,-40]}};
const say=(k,i,t,d=3.4)=>{if(SH.say[k])return false;SH.say[k]=1;if(i<0)HUD.say(P.name,t,d,'#ffe9c0');else HUD.say(M[i].name,t,d,M[i].d.col);vox(t);sound('radio',null,.10,{rev:0});return true};
// cihazda Azərbaycan səsi varsa, replikalar səslənir; altyazı həmişə görünür
function vox(t){if(VO.cur)return;try{const v=speechSynthesis.getVoices().find(v=>/^az/i.test(v.lang));if(!v||SET.sfx<=0)return;const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.volume=clamp(SET.vol*SET.sfx);speechSynthesis.speak(u)}catch(e){}}
function shEnter(s,ck){G.cmd=null;G.stage=s;G.tm=0;if(!ck)G.ck=Math.max(G.ck,s);HUD.zone(STG[s].n);HUD.dirty=1;SH.calm=s===10||s===15;
  if(s===10){HUD.say('','Ərzaq və dərman tapıb hündür binada sığınacaq qurmalısınız. Əvvəlcə silahlan.',7);return}
  if(s===11){if(!DOORS.safe.open)openDoor(DOORS.safe);ambient(-11,11,-50,-14,8);ambient(-11,11,-88,-52,5);ambient(15,41,-86,-60,4)}
  if(s===12){ambient(-10,10,-58,-20,6);if(!ck)say('t3',2,'Aptekə də baş çəkməliyik.')}
  if(s===13){ambient(-10,10,-62,-36,5);if(!ck)say('t4',0,'Orada hündür bina var, ora gedək!')}
  if(s===15)safeMode(ck);
  if(!ck)setTimeout(()=>G.mode==='play'&&toast('Yadda saxlanıldı',STG[s].n),2500)}
// binada təsadüfi qarşılaşma: L mərtəbəsində n yoluxmuş (hələ xəbərsiz)
function towCell(L,far=5){for(let n=0;n<70;n++){const x=-23.75+(Math.random()*23|0)*.5,z=-63.75+(Math.random()*51|0)*.5,j=towI(L,x,z);if(!NAV.walk[j]||NAV.cost[j]||L===SAFE_L&&z>-47.8)continue;const y=towC(x,z,L);if(Math.hypot(x-P.p.x,z-P.p.z)+Math.abs(y-P.p.y)*2<far)continue;return V3(x,y,z)}return null}
function towEnc(L,n){for(let i=0;i<n;i++){const c=towCell(L,6);if(c)spawnZ(Math.random()<.12&&L>2?'crw':'n',c.x,c.z,{y:c.y+.1})}}
function towSpawn(){if(Math.random()<.62)return null;const L=towL(P.p.x,P.p.z,P.p.y);for(let k=0;k<14;k++){const c=towCell(clamp(L+pick([-1,-1,0,1]),0,8),7);if(!c)continue;const f=FLOW.d[navI(c.x,c.z,c.y+.1)];if(f>640)continue;eyeA.set(c.x,c.y+1.4,c.z);if(los(cam.position,eyeA))continue;return eyeA.clone()}return null}
// ---------- əsas yenilənmə ----------
function updShelter(dt){G.tm+=dt;const s=G.stage,p=P.p,z=G.zone;
  // saat və işıq
  if(!SH.camp){if(!SH.sleep&&!SH.morn)SH.clk=(SH.clk+dt/170)%24;const h=SH.clk;SH.day=h>12?1-sstep(18.4,20.4,h):sstep(5.4,7.2,h)}
  // aclıq, susuzluq, yorğunluq
  if(s>10&&!SH.sleep){const k=SH.safe?.15:1,sp=P.sprint?1.8:1;SH.hun=Math.max(0,SH.hun-dt*.045*k*sp);SH.thi=Math.max(0,SH.thi-dt*.060*k*sp);SH.fat=clamp(SH.fat+(SH.safe?-dt*(P.sit?1.1:.35):dt*(P.sprint?.10:.028)),0,100);
    if(SH.hun<=0||SH.thi<=0){SH.dn+=dt;if(SH.dn>4){SH.dn=0;if(P.hp>12&&!P.down){P.hp-=2;HUD.note(SH.thi<=0?'Susuzluqdan zəifləyirsən — su iç':'Aclıqdan zəifləyirsən — nəsə ye')}}}
    const cap=100-Math.max(0,30-SH.hun)*.9-Math.max(0,30-SH.thi)*.9-SH.fat*.28;P.st=SH.safe?Math.min(100,P.st+dt*30):Math.min(P.st,cap);
    if(SH.reg>0){SH.reg-=dt;P.hp=Math.min(100,P.hp+dt)}if(SH.safe&&!P.down)P.hp=Math.min(100,P.hp+dt*(SH.hun>40&&SH.thi>40?.5:.12))}
  for(const i of SH.items){if(SH.act&&SH.act.it===i)continue;if(G.frame%20===0||i.got)i.m.visible=!i.got&&Math.hypot(i.x-p.x,i.z-p.z)<24&&Math.abs(i.y-p.y)<4}
  // axtarışda yoldaşlar kömək edir
  const zn=(s===11||s===22)&&z==='market'||(s===12||s===21)&&z==='aptek',L=left();
  if(zn&&L.length)for(const m of M)mateSeek(m,dt,L);else if(s<14||s>19&&s<25)for(const m of M)if(m.lk){m.lk.it&&(m.lk.it.res=null);m.lk=null}
  if(s===11){if(p.z<-36)say('t1',0,'Uşaqlar, qabaqda market var!');if(!SH.seen.al&&p.z<-50){SH.seen.al=1;director.horde(6)}if(z==='market'){if(G.tm>1)say('t2',1,'Yemək və su götürün, bizə lazım olacaq.');if(!SH.seen.mk){SH.seen.mk=1;checkpoint()}}if(!L.length&&!SH.act){if(!SH.seen.h1){SH.seen.h1=1;director.horde(8)}enter(12)}}
  else if(s===12){if(!L.length&&!SH.act)enter(13)}
  else if(s===13){if(z==='tower'){const f=towL(p.x,p.z,p.y);if(G.tm>1)say('t5',1,'Lift işləmir, pilləkənlə qalxmalıyıq.');if(!SH.flo.has(f)){SH.flo.add(f);if(f)HUD.note(f+1+'-ci mərtəbə'.replace('ci',['ci','ci','cü','cü','ci','cı','ci','ci','cu'][f]));if(f<8&&Math.random()<.8)towEnc(f+1,1+(Math.random()<.45?1:0));if(f===4){director.q+=3;mateSay(M[2],'Aşağıdan səs gəlir... Tez olun!')}else if(f===0)towEnc(1,1);if(f===6)sound('scream',V3(p.x-6,p.y+4,p.z-6),.7)}if(f===8&&stR(p.x,p.z)<0){say('t6',2,'Axırıncı mərtəbəyə çatdıq!');enter(14)}}}
  else if(s===14)homeStage(dt);else if(s===15)restStage(dt);
  if(AU.ctx&&G.frame%12===0){const T=AU.ctx.currentTime,S=(g,v)=>g.setTargetAtTime(v,T,.8);S(AU.L.calm,SH.mix*.55);S(AU.L.breath,P.down?0:SH.safe?clamp(SH.fat/60)*.35*(1-SH.mix*.4):clamp((45-P.st)/45)*.4);S(AU.wet.gain,z==='tower'?(inHome(p)?.16:.5):.22)}}
function mateSeek(m,dt,L){if(m.down||m.tz||m.act||m.pk>0){return}m.nx-=dt;if(m.lk){const it=m.lk.it;if(it.got||m.p.distanceTo(P.p)>24){it.res=null;m.lk=null;return}const D=Math.hypot(m.lk[0]-m.p.x,m.lk[1]-m.p.z);m.lk.t+=dt;if(D<.42){m.lk=null;m.pk=1.5;m.pkI=it;m.aimY=Math.atan2(it.x-m.p.x,it.z-m.p.z)}else if(m.lk.t>14){it.res=null;it.bad=(it.bad||0)+1;m.lk=null;m.nx=3}return}
  if(m.nx>0)return;let b=null,bd=16;for(const i of SH.items){if(i.got||i.res||i.home||i.bad>1||!L.some(l=>l[0]===SI[i.k].g))continue;const d=Math.hypot(i.x-m.p.x,i.z-m.p.z);if(d<bd){bd=d;b=i}}if(!b){m.nx=2;return}b.res=m;m.fd.compute(b.sx,b.sz,40,b.sy+.1);m.lk=[b.sx,b.sz];m.lk.it=b;m.lk.t=0;m.lk.F=m.fd}
// yoldaş rəfdən götürür (real hərəkət yazısı)
function pickM(m,dt){m.pk-=dt;const it=m.pkI,t=1-m.pk/1.5,c=MO.c.p0;if(it){m.aimY=turn(m.aimY,Math.atan2(it.x-m.p.x,it.z-m.p.z),1);m.v.set(0,0,0);if(t>.45&&!it.got){it.got=true;it.res=null;it.m.visible=false;const w=putBag(it.k,1+M.indexOf(m));if(w>=0){SH.col[SI[it.k].g]=cnt(SI[it.k].g)+1;HUD.note(m.name+': + '+SI[it.k].n);HUD.dirty=1;sound('pick',m.p,.8);if(Math.random()<.4)mateSay(m,pick(['Tapdım!','Bunu götürürəm.',SI[it.k].n+' burada var.']),1.8);checkpoint()}else it.got=false}}
  const low=it&&it.y-m.p.y<.75;const w=Math.sin(clamp(t)*Math.PI);if(low){mSample(c,t*(c.f-1),false,WA,PA);poseBlend(m.r,sstep(0,.45,w))}else{const r=m.r;gp.set(.12,it?it.y-m.p.y+.05:1.1,.52);gp.lerp(gt.set(.2,1,.2),1-w);ik(r,'L',gp,gt.set(.6,-.9,0));r.armDir('L',ua,fa)}
  if(m.pk<=0){m.pkI=null;m.nx=rnd(5,9)}}
// WA pozası ilə hazırkı poza arasında keçid
const PBq=MB.map(()=>new THREE.Quaternion()),PBv=V3();
function poseBlend(r,w){const B=r.B;MB.forEach((n,i)=>PBq[i].copy(B[n].quaternion));PBv.copy(B.root.position);mApply(r);if(w<1){MB.forEach((n,i)=>B[n].quaternion.slerp(PBq[i],1-w));B.root.position.lerp(PBv,1-w)}}
// ---------- 4: mənzil ----------
const SPOT=[[-14.25,-43.75],[-15.25,-42.75],[-16.25,-43.75]];
function homeStage(dt){const p=P.p;if(inHome(p)){for(const r of ROOMS)if(!SH.rooms[r[0]]&&Math.hypot(p.x-r[2],p.z-r[3])<1.9){SH.rooms[r[0]]=1;HUD.note('Yoxlanıldı: '+r[1]);sound('beep',null,.15,{rev:0});HUD.dirty=1}
    M.forEach((m,i)=>{if(m.down||m.act)return;if(!m.lk||m.lk.it){m.fd.compute(...SPOT[i],60,24);m.lk=[...SPOT[i]];m.lk.F=m.fd}});if(roomN()>1)say('t7',0,'Hamı içəridədir? Qapını bağla!')}
  else for(const m of M)if(m.lk&&!inHome(m.p))m.lk=null;
  if(!SH.seen.rush&&inHome(p)&&roomN()>=3){SH.seen.rush=1;for(let i=0;i<4;i++){const c=towCell(7,4);if(c)spawnZ('n',c.x,c.z,{y:c.y+.1,alert:true})}sound('roar',V3(-17,21,-53),.8)}}
function lockHome(){const d=DOORS.shelter;SH.locked=1;SH.lk=0;sound('bolt2',null,1);enter(15)}
// ---------- 5: təhlükəsiz rejim ----------
const REST=[ // yoldaşların yerləri: ayaqüstü nöqtə, oturacaq (x,y,z), baxış, klip
 [{s:[-15.75,-40.75],p:[-16.62,0,-40.85],y:HP,c:'s0'},{s:[-12.95,-42.45],p:[-12.95,0,-42.45],y:HP,c:'i1'}],
 [{s:[-15.25,-40.25],p:[-14.36,0,-40.0],y:HP,c:'s1'},{s:[-21.75,-40.75],p:[-22.75,.50,-39.75],y:0,c:'l0'}],
 [{s:[-15.25,-41.75],p:[-15.5,0,-41.6],y:.3,c:'f0'},{s:[-15.75,-40.25],p:[-16.62,0,-39.85],y:HP,c:'s0'}]];
function safeMode(ck){SH.safe=1;SH.calm=1;director.q=0;DOORS.shelter.lock=1;P.flash=false;
  if(!ck){say('t8',1,'Şükür, nəhayət təhlükəsiz yerdəyik.');setTimeout(()=>G.stage===15&&G.mode==='play'&&say('t9',2,'Bir az dincələk, çox yorulmuşam.'),5200)}else SH.say.t8=SH.say.t9=1;
  M.forEach((m,i)=>{if(m.down)G.revive(m,m);m.act=null;m.tz=null;m.hp=Math.max(30,m.hp);m.seq=0;m.nx=1.2+i*1.4;m.go=0;m.w8=0})}
function goRest(m,k){const r=REST[M.indexOf(m)][k];m.rest=null;m.lk=[...r.s];m.fd.compute(...r.s,60,24);m.lk.F=m.fd;m.go=k+1;m.lkT=0}
function restStage(dt){SH.mix=Math.min(1,SH.mix+dt/7);const p=P.p;
  // qapının arxasındakılar bir müddət döyəcləyir, sonra çəkilir
  if(!SH.seen.kn){SH.seen.kn=1;SH.kn=5}if(SH.kn>0&&G.tm>2.5&&(SH.kt=(SH.kt||0)-dt)<0){SH.kt=rnd(.5,1.3);SH.kn-=.5;sound('punch',V3(-15.25,25,-47.9),1.2,{ref:4});sound(pick(['groan','snarl']),V3(-15.25,25,-48.6),.6)}
  if(G.tm>4)for(let i=Z.length-1;i>=0;i--)if(!inHome(Z[i].p)&&!los(cam.position,eyeA.copy(Z[i].p).setY(Z[i].p.y+1)))recycle(Z[i],i);
  M.forEach((m,i)=>{m.thi=Math.max(0,m.thi-dt*.01);if(m.rest||SH.morn)return;if(!m.go){m.nx-=dt;if(m.nx<0){goRest(m,0);if(!SH.floorBags[i].visible){m.bp.visible=false;SH.floorBags[i].visible=true;sound('pick',m.p,.8)}}return}
    m.lkT+=dt;const r=REST[i][m.go-1];if(Math.hypot(m.p.x-r.s[0],m.p.z-r.s[1])<.42||m.lkT>14){m.lk=null;m.rest={r,k:m.go-1,w:0,t:rnd(20),a:null,at:0,nx:rnd(2,4),fx:m.p.x,fz:m.p.z,fy:m.p.y};m.v.set(0,0,0)}});
  if(!SH.floorBags[3].visible&&G.tm>3){SH.floorBags[3].visible=true;sound('pick',null,.7);HUD.note('Çantanı yerə qoydun')}
  if(!SH.did.sh&&G.tm>13)say('t10',-1,'Yeməkləri paylaşdıraq, sonra növbə ilə yatacağıq.');
  if(P.sit&&!P.sit.bed&&(SH.sitT=(SH.sitT||0)+dt)>2&&!SH.did.si){SH.did.si=1;HUD.dirty=1}
  // söhbət
  if(G.tm>24&&(SH.talk=(SH.talk??4)-dt)<0){SH.talk=rnd(11,18);const L=TALK[SH.ti=((SH.ti??-1)+1)%TALK.length];if(!SH.sleep&&!SH.morn)HUD.say(M[L[0]].name,L[1],4,M[L[0]].d.col),vox(L[1])}
  if(SH.sleep)sleepUpd(dt);if(SH.morn){SH.morn+=dt;SH.clk=6.95;if(SH.morn>7&&!SH.done){SH.done=1;shWin()}}}
const TALK=[[1,'Bu qapı möhkəmdir. İçəri girə bilməzlər.'],[2,'Buradan bütün küçə görünür... Heç bir işıq yoxdur.'],[0,'Sabah tezdən yola çıxsaq, xəstəxanaya çatarıq.'],[1,'Çoxdan isti yer görməmişdim.'],[2,'Növbə ilə yataq. Birinci mən oyaq qalaram.'],[0,'Bu gün yaxşı işlədiniz. Hamınız sağ-salamatsınız.']],CHAT={Murad:['Qapıya mən nəzarət edirəm, sən dincəl.','Dərmanlara qənaət edək.'],Elvin:['Belə yumşaq yerdə çoxdan oturmamışam.','Su əla fikir idi, sağ ol.'],Aysel:['Yaralarını sarıdın? Məktəbdə tibb bacısı kursu keçmişəm.','Səhər hər şey daha aydın görünəcək.']};
// oturan, yeyən, içən, sarıyan, yatan yoldaş
const _pm=new THREE.Matrix4();
function restM(m,dt){const q=m.rest,r=q.r,R=m.r;m.t+=0;m.tz=null;m.fl.visible=false;q.w=Math.min(1,q.w+dt/1.1);q.t+=dt;const w=sstep(0,1,q.w),y=TB[8];m.p.set(lerp(q.fx,r.p[0],w),lerp(q.fy,y+r.p[1],w),lerp(q.fz,r.p[2],w));m.v.set(0,0,0);m.aimY=r.y;m.aimP=-.25;animM(m,dt);
  const c=MO.c[r.c];mSample(c,q.t*30*(r.c==='l0'?.35:.6),false,WA,PA);const lie=r.c==='l0';
  // fəaliyyət: sarıma → su → yemək
  if(!lie&&q.w>=1&&!SH.sleep){q.nx-=dt;if(!q.a&&q.nx<0){if(m.hp<92&&!q.dm){q.a='ban';q.dm=1;if(!takeFrom('ban',1+M.indexOf(m)))q.a=null}else if(SH.did.sh&&!q.dw){q.a='wat';q.dw=1}else if(SH.did.sh&&!q.de){q.a=['bread','can','bread'][M.indexOf(m)];q.de=1}else if(q.de&&q.k===0&&(q.nx=-.01,q.fin=(q.fin||0)+dt)>14){goRest(m,1);m.g.group.visible=false;return}else q.nx=q.de?0:1;if(q.a){q.at=0}}
    if(q.a){q.at+=dt;const D=q.a==='wat'?4.2:q.a==='ban'?5:8,wa=Math.min(sstep(0,.6,q.at),sstep(0,.6,D-q.at));if(q.a==='wat')mSample(MO.c.d0,clamp(q.at/D)*83,false,WB);else if(q.a==='ban')mSample(MO.c.b0,q.at*24,false,WB);else mSample(MO.c.e0,q.at*26,false,WB);mMix(WA,WB,wa,5,10);if(q.a!=='ban')mMix(WA,WB,wa*.4,3,4);if(!q.sn&&q.at>1.2){q.sn=1;sound(q.a==='wat'?'gulp':q.a==='ban'?'med':'eat',m.p,.7)}
      if(q.at>D){if(q.a==='wat')m.thi=100;else if(q.a==='ban')m.hp=Math.min(100,m.hp+35);else{m.hun=100;m.hp=Math.min(100,m.hp+10)}q.a=null;q.sn=0;q.nx=rnd(1.5,3);HUD.dirty=1}}}
  if(!lie&&!q.a)mTurn(4,.05,Math.sin(q.t*.35+R.r0.y*9)*.35,0);poseBlend(R,w);
  // silah yanında, əldə əşya
  const g=m.g.group;if(w>.5){g.visible=!lie&&r.c!=='i1';if(g.visible){const B=R.root;B.updateMatrixWorld();g.position.set(-.42,.06,.18);g.rotation.set(0,.4,1.5)}}
  const pr=m.pr;pr.visible=!!q.a;if(q.a){for(const k of pr.children)k.visible=k.name===q.a;R.root.updateMatrixWorld(true);const h=R.B['wrist.R'];pr.position.setFromMatrixPosition(h.matrixWorld);const f=_a.fromArray(R.k.tail[R.k.bones.findIndex(n=>n.startsWith('wrist')&&n.endsWith('R'))]).sub(_b.fromArray(R.k.J[R.k.bones.findIndex(n=>n.startsWith('wrist')&&n.endsWith('R'))])).normalize().transformDirection(h.matrixWorld);pr.position.addScaledVector(f,.09);pr.quaternion.setFromUnitVectors(Y1,_b.set(f.x*.35,q.a==='wat'?.4+.6*Math.cos(clamp(q.at/4.2)*6.28):1,f.z*.35).normalize());pr.position.y-=.05}}
// ---------- qarşılıqlı əlaqə ----------
const isBusy=()=>!!SH.act;
function shInter(chk){if(isBusy()||SH.sleep)return;const s=G.stage;
  for(const i of SH.items)if(!i.got&&Math.abs(i.y-P.p.y)<2)chk(i.x,i.y+.06,i.z,2.0,SI[i.k].n+' — götür',()=>grab(i));
  if(P.sit){chk(...cam.position.toArray().map((v,k)=>v+fwd.getComponent(k)*.6),2,SH.did.sh&&!SH.did.ea&&totG('food')?'Yemək ye':SH.did.sh&&!SH.did.dr&&total('wat')?'Su iç':'Qalx',()=>{if(SH.did.sh&&!SH.did.ea&&totG('food'))useItem(bestFood());else if(SH.did.sh&&!SH.did.dr&&total('wat'))useItem('wat');else standUp()});return}
  for(const d of SDOORS){if(Math.abs(d.y-P.p.y)>1.2)continue;if(d===DOORS.shelter&&SH.locked)continue;const my=d===DOORS.shelter;if(my&&!d.open&&s===14&&allIn()&&inHome(P.p)&&roomN()===4){chk(d.x,d.y+1.3,d.z,2.2,'Qapını kilidlə (basıb saxla)',()=>doAct('lock',d),.5);continue}
    chk(d.x,d.y+1.1,d.z,2.1,my&&(s<14||s>19)?'Sığınacaq mənzili — əvvəl tapşırığı bitir':d.open?'Qapını bağla':'Qapını aç',()=>{if(my&&(s<14||s>19))return;if(d.open){if([P,...M].some(q=>Math.abs(q.p.y-d.y)<1.5&&Math.hypot(q.p.x-d.x,q.p.z-d.z)<.62)||Z.some(q=>!q.dead&&Math.abs(q.p.y-d.y)<1.5&&Math.hypot(q.p.x-d.x,q.p.z-d.z)<.8))return HUD.note('Qapının ağzı boş deyil');if(my&&s===14&&inHome(P.p)){if(!allIn())return HUD.note('Hamı içəri girməyib');if(Z.some(q=>!q.dead&&inHome(q.p)))return HUD.note('Mənzildə yoluxmuş var!')}}doAct('door',d)})}
  if(s===15){chk(-15.25,24.5,-39.1,2.2,'Kresloda otur',()=>sitDown({x:-15.25,z:-39.2,yaw:0,eye:1.18,ex:[-15.25,-40.25]}));chk(-13.05,24.5,-40,1.9,'Stul arxasında otur',()=>sitDown({x:-13.1,z:-40,yaw:HP,eye:1.2,ex:[-12.85,-39.1]}));
    if(!SH.did.sh)chk(-13.75,24.75,-40,2.3,'Yeməkləri paylaş (basıb saxla)',shareFood,1.2);else if(!SH.did.ea&&totG('food'))chk(-13.75,24.75,-40,2.3,'Yemək ye',()=>useItem(bestFood()));else if(!SH.did.dr&&total('wat'))chk(-13.75,24.75,-40,2.3,'Su iç',()=>useItem('wat'));
    if(!SH.morn)chk(-20.75,24.6,-39.7,2.4,'Çarpayıda yat',()=>{const t=tasks();if(t.length)return HUD.note('Əvvəlcə: '+t.map(x=>x[1]).join(', '));startSleep()});
    const tb=Math.hypot(P.p.x+13.75,P.p.z+40)<2.6&&(!SH.did.sh||!SH.did.ea&&totG('food')>0||!SH.did.dr&&total('wat')>0);for(const m of M)if(m.rest&&!(tb&&Math.hypot(m.p.x+13.75,m.p.z+40)<2))chk(m.p.x,m.p.y+(m.rest.r.p[1]?.3:.95),m.p.z,2.0,m.name+' ilə danış',()=>{const L=CHAT[m.name],i=m.ci=((m.ci??-1)+1)%L.length;HUD.say(m.name,L[i],3.5,m.d.col);vox(L[i])})}}
const bestFood=()=>['can','bread','bis','cho'].find(k=>total(k)>0);
function grab(i){if(!putCheck(i.k))return HUD.note('Çantalar doludur');i.got=true;i.res=null;doAct('pick',null,{it:i,m:i.m})}
const putCheck=k=>SH.bags.some(b=>bagW(b)+SI[k].w<=BAGW+1e-6);
function standUp(){if(!P.sit||P.sit.bed)return;const e=P.sit.ex;P.sit=null;P.p.x=e[0];P.p.z=e[1];SH.sitT=0}
function sitDown(o){P.sit={...o,t:0,fx:P.p.x,fz:P.p.z};P.v.set(0,0,0);P.ground=true;P.crouch=I.crouch=false;sound('step',null,.3)}
function shareFood(){SH.did.sh=1;let f=0,w=0;for(let i=0;i<3;i++){const k=bestFood();if(k&&totG('food')>1&&takeFrom(k,i+1))f++;if(total('wat')>1&&takeFrom('wat',i+1))w++}SH.food.visible=true;sound('pick',null,.8);say('t10',-1,'Yeməkləri paylaşdıraq, sonra növbə ilə yatacağıq.');HUD.note('Paylandı: '+f+' qida, '+w+' su');HUD.dirty=1;checkpoint()}
// ---------- əl hərəkətləri ----------
const ACT={pick:.85,door:.75,lock:1.5,drink:2.6,eat:3.0,band:3.2};
function doAct(k,d,o={}){if(SH.act)return;P.rl=-1;P.use=0;SH.act={k,d,t:0,D:ACT[k],...o};if(k==='pick'){SH.act.from=o.m.position.clone();sound('whoosh',null,.10,{rate:2})}}
function useItem(k,who){if(SH.act||!k||!total(k))return HUD.note('Bu əşya qalmayıb');const S=SI[k];if(S.hp&&P.hp>=100)return HUD.note('Sağlamlıq tamdır');takeFrom(k);doAct(S.hp?(k==='med'||k==='pai'?'drink':'band'):S.thi?'drink':'eat',null,{use:k})}
function applyUse(k){const S=SI[k];if(S.hun){SH.hun=Math.min(100,SH.hun+S.hun);SH.did.ea=1}if(S.thi){SH.thi=Math.min(100,SH.thi+S.thi);if(k==='wat')SH.did.dr=1}if(S.fat)SH.fat=Math.max(0,SH.fat+S.fat);if(S.st)P.st=100;if(S.hp){P.hp=Math.min(100,P.hp+S.hp);SH.did.tr=1}if(S.reg)SH.reg=S.reg;HUD.note(S.n+' istifadə olundu');HUD.dirty=1;checkpoint()}
function giveItem(k){const S=SI[k];const c=M.filter(m=>!m.down&&m.p.distanceTo(P.p)<6);if(!c.length)return HUD.note('Yaxında yoldaş yoxdur');const key=S.hp?'hp':S.thi?'thi':'hun';c.sort((a,b)=>a[key]-b[key]);const m=c[0];if(m[key]>=98)return HUD.note('Yoldaşlara hələ lazım deyil');if(!takeFrom(k))return;m[key]=Math.min(100,m[key]+(S.hp||S.thi||S.hun));sound('pick',null,.7);HUD.note(m.name+' — '+S.n);mateSay(m,'Sağ ol!',1.6);HUD.dirty=1;checkpoint()}
const HG={matrix:new THREE.Matrix4()},HMX=new Float32Array(16),hp1=V3(),hp2=V3(),HREST=V3(-.24,-.50,-.20);
const mixC=(a,b,t)=>{for(let i=0;i<16;i++)HMX[i]=lerp(a[i],b[i],t);return HMX};
function handPose(H,p,dir,palm,c){const A=hAnch([p.x,p.y,p.z],dir,palm);A.matrix=new THREE.Matrix4().compose(A.p,A.q,_ee.set(1,1,1));placeHand(H,A,HG,c,true)}
function heldMesh(k){if(SH.pmK!==k){if(SH.pm)cam.remove(SH.pm);SH.pm=null;SH.pmK=k;if(k){SH.pm=simesh(k);SH.pm.castShadow=false;vmLayer(SH.pm);cam.add(SH.pm)}}if(SH.pm)SH.pm.visible=!!k;return SH.pm}
function handAct(dt){const a=SH.act,want=SH.on&&(SH.safe||P.sit||a&&a.k!=='pick'&&a.k!=='door')?1:0;P.low=(P.low||0)+(want-(P.low||0))*Math.min(1,dt*6);if(want&&P.low>.985)P.low=1;if(!want&&P.low<.015)P.low=0;
  const v=VM.guns[P.w];if(v){v.g.visible=P.low<.97}
  if(!a){if(SH.pmK)heldMesh(null);return}a.t+=dt;const t=a.t/a.D,up=(q,x,y,z)=>hp1.set(x,y,z).lerp(HREST,1-q);
  if(a.k==='pick'){hp2.copy(a.from);hp2.y+=.05;cam.updateMatrixWorld();cam.worldToLocal(hp2);const l=hp2.length();hp2.multiplyScalar(Math.min(1,.60/l));hp2.z=Math.min(hp2.z,-.30);const q=t<.42?sstep(0,.42,t):1-sstep(.5,1,t);hp1.copy(HREST).lerp(hp2,q);const gr=sstep(.30,.46,t);handPose(HD.L,hp1,[.18,.12,-1],[.75,-.55,-.2],mixC(HP_.open,HP_.fist,gr*.62));
    const m=a.m;if(t>.40){if(m.parent!==cam){m.children.forEach(c=>c.visible=false);cam.add(m);vmLayer(m);m.rotation.set(0,m.rotation.y-P.yaw,0)}m.visible=true;m.position.set(hp1.x+.03,hp1.y-.05,hp1.z-.085);if(!a.dn){a.dn=1;const w=putBag(a.it.k,0);SH.col[SI[a.it.k].g]=cnt(SI[a.it.k].g)+1;sound('pick',null,.7);HUD.note('+ '+SI[a.it.k].n+(w>0?' ('+M[w-1].name+' daşıyır)':''));HUD.dirty=1}}}
  else if(a.k==='door'){const q=Math.sin(clamp(t)*Math.PI),e=sstep(0,1,q);up(e,-.10,-.17,-.52-.10*e*(t>.4?1:0));handPose(HD.L,hp1,[.15,.25,-1],a.d.open||a.dn?[.2,-.3,-1]:[.8,-.4,-.4],mixC(HP_.open,HP_.fist,a.dn?.1:.6));if(t>.42&&!a.dn){a.dn=1;setDoor(a.d,a.d.open?0:1);HUD.dirty=1;if(a.d===DOORS.shelter&&a.d.open)SH.homeOpen=1}}
  else if(a.k==='lock'){const e=Math.min(sstep(0,.2,t),sstep(0,.2,1-t)),r=sstep(.3,.7,t);up(e,-.07,-.10-.02*Math.sin(r*3),-.50);handPose(HD.L,hp1,[Math.sin(r*1.4)*.7+.1,Math.cos(r*1.4)*.5,-1],[.8,-.3,-.45],mixC(HP_.open,HP_.fist,.75));a.d.lock=r;if(t>.35&&!a.s1){a.s1=1;sound('bolt2',null,1)}if(t>.62&&!a.s2){a.s2=1;sound('bolt2',null,.9,{rate:.8})}}
  else if(a.k==='drink'||a.k==='eat'){const e=Math.min(sstep(0,.22,t),sstep(0,.2,1-t)),b=a.k==='eat'?.5+.5*Math.sin(clamp((t-.18)/.66)*Math.PI*6-1.57):sstep(.25,.4,t);const o=heldMesh(a.use);up(e,-.075,-.30+.13*b,-.33+.06*b);const ti=a.k==='drink'?b*1.05*e:b*.2;handPose(HD.L,hp1,[.25,.55+ti*.4,-.75+ti*.35],[.9,-.05,.1],mixC(HP_.open,HP_.fist,a.use==='wat'?.42:.55));if(o){o.rotation.set(ti,.6,-.1);hp2.set(0,a.use==='wat'?.12:.045,0).applyEuler(o.rotation);o.position.set(hp1.x+.055,hp1.y,hp1.z-.07).sub(hp2)}cam.rotation.x+=ti*.10;if(t>.3&&!a.s1){a.s1=1;sound(a.k==='drink'?'gulp':'eat',null,.8,{rev:0})}if(a.k==='eat'&&t>.6&&!a.s2){a.s2=1;sound('eat',null,.8,{rev:0})}}
  else if(a.k==='band'){const e=Math.min(sstep(0,.18,t),sstep(0,.18,1-t)),w=t*a.D*4.2;hp2.set(.30,-.48,-.22).lerp(hp1.set(.09,-.20,-.42),e);handPose(HD.R,hp2,[-.85,.18,-.5],[.1,-1,0],HP_.fist);hp1.set(.02+t*.10,-.19+Math.sin(w)*.055,-.37+Math.cos(w)*.055).lerp(HREST,1-e);handPose(HD.L,hp1,[.6,.1,-.8],[.4,-.9,0],mixC(HP_.open,HP_.fist,.5));const o=heldMesh('ban');if(o){o.position.set(hp1.x+.06,hp1.y-.05,hp1.z-.06);o.rotation.set(0,0,1.4)}if(t>.2&&!a.s1){a.s1=1;sound('med',null,.8)}if(t>.6&&!a.s2){a.s2=1;sound('med',null,.7)}}
  if(a.t>=a.D){SH.act=null;heldMesh(null);if(a.k==='pick'){cam.remove(a.m);scene.add(a.m);vmLayer(a.m,false);a.m.visible=false;a.m.children.forEach(c=>c.visible=true);a.m.position.copy(a.from);a.m.rotation.y=a.it.ry;checkpoint()}if(a.use)applyUse(a.use);if(a.k==='lock')lockHome();if(a.k==='band'&&P.low<.97)HD.R.g.visible=true}}
// hər kadrda oyunçudan əvvəl: oturma vəziyyəti
function shPre(dt){const s=P.sit;if(s){if(!s.bed&&s.t>.7&&(Math.hypot(I.mx,I.mz)>.5||I.jump))standUp();else{s.t+=dt;const k=Math.min(1,dt*5);P.p.x+=(s.x-P.p.x)*k;P.p.z+=(s.z-P.p.z)*k;if(s.t<.6)P.yaw=turn(P.yaw,s.yaw,dt*6);P.v.set(0,0,0)}I.mx=P.sit?0:I.mx;I.mz=P.sit?0:I.mz;I.jump=false}
  if(P.low>.3){I.fire=I.fireP=I.aim=false}if(SH.safe)I.sprint=false}
// ---------- yuxu və səhər ----------
function startSleep(){P.sit={x:-20.75,z:-39.9,yaw:0,eye:.78,bed:1,t:0};P.p.y=TB[8];SH.sleep=.001;SH.c0=SH.clk;$('fade').classList.add('on');const m=M[1];if(m.rest&&m.rest.k===0){goRest(m,1)}HUD.say(P.name,'Birinci növbə Murad və Ayselindir. Yuxu...',3,'#ffe9c0')}
function sleepUpd(dt){const o=SH.sleep;SH.sleep+=dt;const t=SH.sleep,k=sstep(1.6,7.2,t);SH.clk=(SH.c0+k*((30.95-SH.c0)%24))%24;$('clk').classList.toggle('on',t>1.5&&t<7.8);$('clk').textContent=clkT();P.pit+=(.25-P.pit)*dt;
  if(o<7.4&&t>=7.4){SH.morn=.001;P.hp=100;P.st=100;SH.fat=0;SH.hun=Math.max(45,SH.hun-8);SH.thi=Math.max(45,SH.thi-8);SH.day=1;for(const l of TLT){if(l.dl)l.kill=0;if(l.cd)l.kill=1}M.forEach((m,i)=>{m.hp=100;const r=[REST[0][1],{p:[-15.0,0,-42.6],y:-2.2,c:'i1'},REST[2][1]][i];m.p.set(r.p[0],TB[8],r.p[2]);m.lk=null;m.go=9;m.rest={r:{s:0,...r},k:1,w:1,t:3,nx:99,fx:r.p[0],fy:TB[8],fz:r.p[2],de:1,dw:1};m.g.group.visible=i===2});P.sit=null;P.p.set(-19.3,TB[8],-42.75);P.yaw=-HP;P.pit=0;$('fade').classList.remove('on')}
  if(t>8.6){SH.sleep=0;HUD.say(M[0].name,'Səhəriniz xeyir. Gecə sakit keçdi.',4,M[0].d.col);vox('Səhəriniz xeyir. Gecə sakit keçdi.')}}
const clkT=()=>{const h=SH.clk;return String(h|0).padStart(2,'0')+':'+String((h%1)*60|0).padStart(2,'0')};
function shWin(){PROF.wins++;addXP(500);ach('shel');if(!P.downs)ach('clean');LS.set('sm-prof',PROF);clearRun();G.mode='swin';unlock();relInput();show('swin');fillStats('sstat')}
// 105° üfüqi baxış bucağı (balıqgözü linzanın payı nəzərə alınır)
function fov105(){const K=lensK(),a=cam.aspect,q=a*a/(a*a+1),e=K?(1+K*q)/(1+K):1;return 2*Math.atan(Math.tan(52.5*Math.PI/180)/(e*a*(K?1.27:1)))*180/Math.PI}
// ---------- səma və gün işığı ----------
function dayFx(){const d=SH.day*SH.day*(shq()?1:G.zone==='market'?0:G.zk??1);if(sky)sky.mat.uniforms.uD.value=SH.day;if(d<=.0005){if(SH.dl){SH.dl=0;moon.color.copy(SH.mc)}return}SH.mc??=moon.color.clone();SH.dl=1;if(!shq())return dayOut(d);BK_U.sky.value.lerp(_dc.setRGB(1.9,1.85,2.1),d);moon.color.copy(SH.mc).lerp(_dc.setRGB(1,.80,.62),d);moon.intensity*=1+d*1.6;hemi.intensity*=1+d*3.5;scene.fog.color.lerp(_dc.setRGB(.115,.105,.115),d);scene.fog.density*=1-.6*d;scene.environmentIntensity*=1+d}
// şəhərdə buludlu gündüz: göy işığı güclənir, lampa və alov zəif görünür, duman açıq boz olur
function dayOut(d){BK_U.sky.value.lerp(_dc.setRGB(5.2,5.3,5.6),d);BK_U.fire.value.multiplyScalar(1-.6*d);moon.color.copy(SH.mc).lerp(_dc.setRGB(1,.93,.84),d);moon.intensity*=1+d*3.2;hemi.intensity*=1+d*7;scene.fog.color.lerp(_dc.setRGB(.27,.29,.32),d);scene.fog.density*=1-.58*d;scene.environmentIntensity*=1+d*1.6}
const _dc=new THREE.Color();
// ---------- çanta ekranı ----------
function invOpen(){if(!SH.on||G.mode!=='play'||SH.sleep)return;G.mode='pause';relInput();unlock();invDraw();show('inv')}
function invDraw(){const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  $('ivb').replaceChildren(...SH.bags.map((b,i)=>{const d=mk('div'),w=bagW(b),u=mk('u'),r=mk('div','bar');u.style.transform=`scaleX(${w/BAGW})`;r.append(u);d.append(mk('b','',i?M[i-1].name:'Sən'),mk('span','',w.toFixed(1)+' / '+BAGW+' kq'),r);if(i)d.append(mk('small','','aclıq '+Math.round(100-M[i-1].hun)+' · susuzluq '+Math.round(100-M[i-1].thi)));return d}));
  $('ivm').textContent='Toxluq '+Math.round(SH.hun)+' · Su balansı '+Math.round(SH.thi)+' · Yorğunluq '+Math.round(SH.fat)+' · Sağlamlıq '+Math.ceil(P.hp);
  const L=Object.keys(SI).filter(k=>total(k));$('ivl').replaceChildren(...(L.length?L.map(k=>{const S=SI[k],d=mk('div'),e=[S.hun&&'+'+S.hun+' toxluq',S.thi&&'+'+S.thi+' su',S.hp&&'+'+S.hp+' sağlamlıq',S.fat&&S.fat+' yorğunluq',S.reg&&'20 san bərpa'].filter(Boolean).join(', ');const a=mk('button','btn p','İstifadə et'),b=mk('button','btn','Yoldaşa ver');a.onclick=()=>{resume();useItem(k)};b.onclick=()=>{giveItem(k);invDraw()};const t=mk('div','it');t.append(mk('b','',S.n+' ×'+total(k)),mk('span','',e));d.append(t,a,b);return d}):[mk('p','lead','Çanta boşdur. Market və aptekdən əşya topla.')]))}
// ---------- HUD ----------
function shHud(){if(G.frame%10)return;document.body.classList.toggle('safe',!!(SH.on&&SH.safe));const e=$('srv');e.hidden=!SH.on||G.stage<11||G.stage===20;if(e.hidden)return;for(const[i,v,bad]of[['sHu',SH.hun,SH.hun<25],['sTh',SH.thi,SH.thi<25],['sFa',100-SH.fat,SH.fat>75]]){const b=$(i);b.style.transform=`scaleX(${v/100})`;b.parentNode.parentNode.classList.toggle('low',bad)}$('sCl').textContent=clkT();$('bBg').hidden=false}
