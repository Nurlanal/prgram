// =====================================================================
//  DİRƏNİŞ: davamlı hekayə, zireh və çanta, silah təkmilləşdirmə, boss,
//  xilas edilən insanlar, gündüz–gecə, dalğa rejimi
// =====================================================================
const snapNav=(x,z,y)=>{let b=null,bd=1e9;for(let dx=-4;dx<=4;dx+=.5)for(let dz=-4;dz<=4;dz+=.5){const X=x+dx,Q_=z+dz,j=navI(X,Q_,y);if(j<0||!NAV.walk[j]||NAV.cost[j])continue;const d=dx*dx+dz*dz;if(d<bd){bd=d;b=[X,Q_]}}return b||[x,z]};

// ---------- geyim və çantanın real təsiri ----------
// GK: oyun məntiqinin oxuduğu əmsallar (zərər, doldurma, addım səsi, çömbələrək sürət, görünmə, daşıma həddi)
gearCalc=()=>{const on=!!(UNI.s.got&&UNI.s.on&&KIT.forma),bg=!!window.BAGD;Object.assign(GK,{dmg:on?.64:1,rl:on?1.12:1,step:on?.6:1,cr:on?1.3:1,vis:on&&UNI.s.q&&UNI.s.sk?.65:1,med:bg?4:2,mol:bg?5:3,am:bg?1.5:1})};
Object.assign(UNP,{debilqe:['Dəbilqə','Zombi zərbəsindən gələn zərər −12%.'],jilet:['Jilet','Zombi zərbəsindən gələn zərər −20%.'],salvar:['Şalvar','Zombi zərbəsindən gələn zərər −4%.'],cekme:['Çəkmə','Addım səsi 40% az eşidilir.'],elcek:['Əlcək','Silah 12% tez doldurulur.'],diz:['Dizlik','Çömbələrək 30% sürətli hərəkət.'],canta:['Kürək çantası','4 ilk yardım dəsti, 5 Molotov və 50% çox sursat tutur.'],silah:['Silah','Təkmilləşdir: səsboğan, optika, böyük daraq.']});
// ---------- tapılan əşyalar: zireh lövhəsi, silah hissəsi, qara forma ----------
const PIT={zireh:'Zireh lövhəsi',hisse:'Silah hissəsi',qara:'Qara forma'};Object.assign(INAME,PIT);
{const im=itemMesh;itemMesh=function(t,w){if(!PIT[t])return im(t,w);const g=new THREE.Group(),a=(q,m,x,y,z,rx=0)=>{const o=new THREE.Mesh(q,m);o.position.set(x,y,z);o.rotation.x=rx;g.add(o)};
  if(t==='zireh'){a(new THREE.RoundedBoxGeometry(.28,.05,.34,2,.02),GM.dark,0,.03,0);a(new THREE.RoundedBoxGeometry(.19,.03,.22,2,.012),GM.steel,0,.06,0)}
  else if(t==='hisse'){a(new THREE.CylinderGeometry(.024,.024,.18,14),GM.steel,-.05,.03,0,Math.PI/2);a(new THREE.RoundedBoxGeometry(.05,.06,.11,2,.01),GM.dark,.04,.035,.02);a(new THREE.CylinderGeometry(.03,.03,.02,12),GM.brass,.04,.012,-.08)}
  else{const m=new THREE.MeshStandardMaterial({color:0x23262b,roughness:.95});a(new THREE.RoundedBoxGeometry(.34,.07,.26,2,.03),m,0,.04,0);a(new THREE.RoundedBoxGeometry(.30,.05,.24,2,.024),m,.01,.095,0)}return g};
 const tk=take;take=function(it){const t=it.t;if(!PIT[t])return tk(it);if(t==='zireh'){if(P.arm>=100)return HUD.note('Zireh doludur');P.arm=Math.min(100,(P.arm||0)+50)}else if(t==='hisse'){upPart(1);it.got=true;it.g.visible=false;sound('pick',null,.7);return}else{UNI.s.q=1;UNI.s.sk=1;uniSave();skinSet();gearCalc()}
  it.got=true;it.g.visible=false;sound('pick',null,.7);HUD.note(t==='qara'?'Qara forma çantanda: zombilər səni gec görür':'+ '+PIT[t]);HUD.dirty=1}}
const EXT=[['hisse',-16,-15.5],['hisse',37.5,-84.5],['hisse',62.5,-69],['hisse',97.5,-92],['hisse',-10,-104.5,-5.4],['hisse',28,-104.5,-5.4],['hisse',48,-161.5],['hisse',-13.75,-61.6,TB[1]],['hisse',-13.75,-40.4,TB[3]],['hisse',-13.75,-61.6,TB[6]],['zireh',17,-85.5],['zireh',76,-109],['zireh',104,-146.5],['zireh',-20.5,-14.5],['zireh',54,-161.5],['zireh',-13.75,-40.4,TB[4]],['qara',51,-163]];
function skinSet(){const f=HERO&&HERO.forma;if(f)f.mesh.material=UNI.s.q&&UNI.s.sk&&KIT.forma.tints?KIT.forma.tints[0]:KIT.forma.mat}
// zərər: geyim azaldır, zireh lövhəsi üzərinə götürür, gecə vurulan zərbə ağırdır
{const h=G.hurt;G.hurt=(s,d,q,quiet)=>{if(s.base)return baseHit(d);if(q)d*=NK.dmg;if(s.isP&&q&&G.mode==='play'&&!s.down&&!(G.safe>G.time)){d*=GK.dmg;if(P.arm>0){const a=Math.min(P.arm,d*.6);P.arm-=a;d-=a;if(P.arm<=0){P.arm=0;HUD.note('Zireh lövhəsi qırıldı');sound('metalDoor',null,.4)}}}h(s,d,q,quiet)}}

// ---------- silah təkmilləşdirmə ----------
const UP=Object.assign({p:0,w:{},k:0},LS.get('sm-up',{})),UPB={},UPD={s:['Səsboğan','Atəş səsi zombiləri 3 dəfə yaxından cəlb edir',2],o:['Optika','Nişan 2 dəfə dəqiq, görüntü yaxınlaşır',2],m:['Böyük daraq','Daraqda 50% çox patron',3]};
const upSave=()=>LS.set('sm-up',UP),upAble=k=>{const W=WP[k];return W&&W.mag&&!W.melee&&!W.throw&&!W.use&&k!=='ray'},upCan=(k,t)=>!(t==='o'&&(WP[k].zoom||k==='carb'));
function upPart(n){UP.p+=n;upSave();HUD.note('+'+n+' silah hissəsi (cəmi '+UP.p+')')}
function upApply(k){const W=WP[k],B=UPB[k]??={mag:W.mag,noise:W.noise,ads:W.ads,spread:W.spread},u=UP.w[k]||{};W.mag=u.m?Math.round(B.mag*1.5):B.mag;W.noise=u.s?B.noise*.33:B.noise;W.sup=!!u.s;W.ads=u.o?B.ads*.5:B.ads;W.spread=u.o?B.spread*.85:B.spread;W.opt=u.o?36:0;if(VM.guns[k])upVis(k)}
// səsboğan və qırmızı nöqtəli optika birinci şəxs silahında görünür
function upVis(k){const v=VM.guns[k],u=UP.w[k]||{},d=v.d;if(v.at)v.g.remove(v.at);v.at=null;if(!u.s&&!u.o&&!u.m||!d.muzzle)return;const a=v.at=new THREE.Group(),dk=VM.fix(GM.dark),st=VM.fix(GM.steel),add=(q,m,x,y,z,rx=0)=>{const o=new THREE.Mesh(q,m);o.position.set(x,y,z);o.rotation.x=rx;o.frustumCulled=false;o.castShadow=false;a.add(o);return o};
  if(u.s){const L=WP[k].slot===1?.11:.16,r=WP[k].pel?.021:.0165;add(new THREE.CylinderGeometry(r,r,L,18),dk,d.muzzle.x,d.muzzle.y,d.muzzle.z-L/2+.012,Math.PI/2);add(new THREE.CylinderGeometry(r*1.06,r*1.06,.012,18),st,d.muzzle.x,d.muzzle.y,d.muzzle.z+.006,Math.PI/2)}
  if(u.o&&upCan(k,'o')){const p=WP[k].slot===1,z=p?-.02:lerp(d.grip.z,d.muzzle.z,.24),y=d.sight,w=p?.013:.019,h=p?.012:.018,e=.003,l=p?.016:.034;add(new THREE.BoxGeometry(w*2+e*2,e,l),dk,0,y+h,z);add(new THREE.BoxGeometry(w*2+e*2,e*1.6,l),dk,0,y-h,z);for(const s of[-1,1])add(new THREE.BoxGeometry(e,h*2,l),dk,s*(w+e/2),y,z);add(new THREE.BoxGeometry(.014,.016,l*.8),dk,0,y-h-.008,z);
    const g=add(new THREE.PlaneGeometry(w*2,h*2),UPG.g??=new THREE.MeshBasicMaterial({color:0x6fb0c8,transparent:true,opacity:.07,depthWrite:false}),0,y,z);g.renderOrder=3;const o=add(new THREE.CircleGeometry(p?.0019:.0030,14),UPG.d??=new THREE.MeshBasicMaterial({color:0xff2a14,fog:false,toneMapped:false,transparent:true,depthTest:false}),0,y,z-.001);o.renderOrder=5}
  if(u.m&&d.magP&&!WP[k].shell){const b=new THREE.Box3();v.mg.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox)}});if(!b.isEmpty()){const s=b.getSize(V3()),c=b.getCenter(V3());if(s.x>.004&&s.y>.02){const o=add(new THREE.RoundedBoxGeometry(s.x*1.12,s.y*.34,Math.min(s.z,.075)*1.05,2,.003),dk,0,0,0);a.remove(o);o.position.set(c.x,b.min.y-s.y*.10,c.z);v.mg.add(o);v.mgx&&v.mg.remove(v.mgx);v.mgx=o;o.layers.set(VMD.L)}}}else if(v.mgx){v.mg.remove(v.mgx);v.mgx=null}
  vmLayer(a);v.g.add(a)}
const UPG={k:'pistol'};
{const vg=vmGun;vmGun=function(k){const v=vg(k);if(UP.w[k])upVis(k);return v}}
const upList=()=>{const o=G.mode==='pause'?P.own:{pistol:1,rifle:1,smg:1,shotgun:1,carb:1},L=WORDER.filter(upAble);return L.filter(k=>o[k]||UP.w[k])};
function upDraw(){const L=upList();if(!L.includes(UPG.k))UPG.k=L[0];const k=UPG.k,W=WP[k],u=UP.w[k]||{};$('upn').textContent=W.n;$('upi').src=gunIcon(k);$('upp').textContent='Hissə: '+UP.p;
  $('upl').replaceChildren(...['s','o','m'].map(t=>{const[n,x,c]=UPD[t],ok=upCan(k,t),d=document.createElement('div'),q=document.createElement('p'),b=document.createElement('b'),s=document.createElement('span'),e=document.createElement('button');b.textContent=n;s.textContent=t==='m'?x+' ('+UPB[k].mag+' → '+Math.round(UPB[k].mag*1.5)+')':x;q.append(b,s);e.className='btn';e.textContent=u[t]?'Quraşdırılıb':ok?c+' hissə':'Optikası var';e.disabled=!!u[t]||!ok||UP.p<c;e.onclick=()=>{UP.p-=c;(UP.w[k]??={})[t]=1;upSave();upApply(k);sound('bolt',null,.8);HUD.dirty=1;ach('up1');upDraw()};d.append(q,e);return d}));
  $('uph').textContent=UP.p<2?'Hissələr binalarda tapılır. 25 zombi öldürmək də 1 hissə verir.':''}
function upOpen(){if(G.mode==='pause'&&upAble(P.w))UPG.k=P.w;go('upg');upDraw()}
const upStep=d=>{const L=upList();UPG.k=L[(L.indexOf(UPG.k)+d+L.length)%L.length];upDraw()};

// ---------- gündüz və gecə ----------
function dayUpd(dt){if(!SH.on){SH.clk=(SH.clk+dt/(G.wave?20:80))%24;const h=SH.clk;SH.day=(h>12?1-sstep(18.2,20.2,h):sstep(5.4,7.2,h))*.74;const n=SH.day<.25?1:0;if(DN.n!==n){if(DN.n>=0)HUD.note(n?'Gecə düşdü: zombilər sürətləndi':'Səhər açıldı: zombilər zəiflədi');DN.n=n}}
  NK.sp=lerp(1.08,.80,SH.day);NK.dmg=lerp(1.12,.72,SH.day);if(!SH.on&&G.frame%15===0){const t=clkT();if(t!==DN.t)$('mmk').textContent=DN.t=t;$('mmk').hidden=false;$('mmk').className=SH.day<.25?'n':''}else if(SH.on)$('mmk').hidden=true}
const DN={n:-1,t:''};

// ---------- boss: Qəssab ----------
const BOSS={q:null,want:0,mat:null,rk:[],k:0};
function bossSpawn(){let q=director.spawn('bru');if(!q&&BOSS.k++>40)q=spawnZ('bru',88,-179,{alert:true});if(!q)return false;BOSS.k=0;BOSS.want=0;const n=G.wave?G.wave.n:EN.on?EN.day:0;q.T={...ZT.bru,hp:3600,h:3.05,r:.6,reach:2.7,dmg:22,cd:1.9};q.boss=1;q.hp=q.mx=(3900+n*160)*(SET.diff===2?1.35:SET.diff?1:.75);q.T.hp=q.mx;q.sp0=3.1;q.r.root.scale.setScalar(1.26);q.m0b=q.r.mesh.material;q.r.mesh.material=BOSS.mat;BOSS.q=q;q.ab=4;q.ct=0;q.ph3=q.ph6=0;q.lost=0;
  sound('roar',q.p,2,{ref:16,max:200,rate:.72});G.wave||EN.on||HUD.say('Radio','Meydançada nəhəng var, enə bilmirik! Əvvəlcə onu dayandırın!',4.5,'#ffcb7a');HUD.zone('Qəssab');return true}
{const rc=recycle;recycle=function(q,i){if(q.boss){q.r.mesh.material=q.m0b;if(BOSS.q===q&&!q.dead)BOSS.want=1;if(BOSS.q===q)BOSS.q=null}rc(q,i)}}
const bossOn=()=>BOSS.want||BOSS.q&&!BOSS.q.dead;
function bossWave(p,R,D){for(let i=0;i<26*Q.partK;i++){const a=i/26*6.283;FX.N.add(p.x+Math.cos(a)*.8,p.y+.25,p.z+Math.sin(a)*.8,Math.cos(a)*R*1.7,rnd(.4,1.6),Math.sin(a)*R*1.7,rnd(.6,1.1),{c:[.24,.22,.19],s0:.35,s1:1.5,a:.3,g:0,dr:2})}sound('slam',p,1.5,{ref:9});sound('punch',p,1.4,{ref:9,rate:.6});
  for(const s of G.surv){const d=Math.hypot(s.p.x-p.x,s.p.z-p.z);if(d<R&&Math.abs(s.p.y-p.y)<1.8&&!s.down)G.hurt(s,D*(1.1-d/R*.6),BOSS.q)}const d=P.p.distanceTo(p);if(d<18)P.shake=Math.max(P.shake,1.3*(1-d/18))}
function rockThrow(q,t){const m=new THREE.Mesh(BOSS.rg??=new THREE.DodecahedronGeometry(.34,0),BOSS.rm),p=V3(q.p.x+Math.sin(q.yaw)*.8,q.p.y+2.7,q.p.z+Math.cos(q.yaw)*.8),D=Math.hypot(t.p.x-p.x,t.p.z-p.z),T=clamp(D/15,.55,1.7),v=V3((t.p.x+(t.v?t.v.x:0)*T*.6-p.x)/T,(t.p.y+.3-p.y)/T+5.5*T,(t.p.z+(t.v?t.v.z:0)*T*.6-p.z)/T);m.castShadow=Q.shadow>1;scene.add(m);BOSS.rk.push({m,p,v,t:0});sound('swing',q.p,1.4,{ref:8,rate:.6})}
function bossUpd(dt){for(let i=BOSS.rk.length-1;i>=0;i--){const r=BOSS.rk[i];r.t+=dt;r.v.y-=11*dt;const L=r.v.length()*dt;_a.copy(r.v).normalize();const w=raycast(r.p,_a,L+.2);r.p.addScaledVector(r.v,dt);r.m.position.copy(r.p);r.m.rotation.set(r.t*7,r.t*5,0);r.m.updateMatrix();if(w||r.p.y<groundY(r.p.x,r.p.z,r.p.y)+.2||r.t>4){r.p.y=groundY(r.p.x,r.p.z,r.p.y);bossWave(r.p,2.7,20);scene.remove(r.m);BOSS.rk.splice(i,1)}}
  if(BOSS.want&&(BOSS.wt=(BOSS.wt||0)-dt)<0){BOSS.wt=.4;bossSpawn()}const q=BOSS.q;if(!q||q.dead)return;const t=q.tgt||P,D=Math.hypot(t.p.x-q.p.x,t.p.z-q.p.z),f=q.hp/q.mx,rage=f<.35?1.22:1;q.alert=true;q.ab-=dt;q.sp=q.sp0*rage;
  if(f<.66&&!q.ph6||f<.33&&!q.ph3){f<.33?q.ph3=q.ph6=1:q.ph6=1;sound('roar',q.p,2,{ref:16,max:200,rate:.75});director.q+=4;mateSay(M.find(m=>!m.down)||M[0],pick(L_.bru),3)}
  // həmlə: dayanıb nərə çəkir (xəbərdarlıq), sonra düz xətlə qaçır
  if(q.ch>0){q.ch-=dt;if(q.ch>1.5)q.sp=.15;else{q.sp=8.2;if(!q.chH&&D<2.4&&Math.abs(t.p.y-q.p.y)<2){q.chH=1;q.ch=.1;G.hurt(t,28,q)}}}
  else if(q.sl>0){q.sl-=dt;q.sp=.1;if(q.sl<=.62&&!q.slH){q.slH=1;q.rt?q.see&&rockThrow(q,t):bossWave(q.p,5.2,20)}}
  else if(q.ab<=0&&q.atk<0&&q.stag<=0){const go=r=>{q.sl=1.17;q.slH=0;q.rt=r;q.atk=0;q.done=true;sound('roar',q.p,1.3,{ref:10,rate:.8});q.ab=(r?rnd(4,6):rnd(5,7))/rage};if(D<4.6)go(0);else if(q.see&&D<15&&directFree(q.p,t.p,.6)&&Math.random()<.6){q.ch=2.4;q.chH=0;q.ab=rnd(6,9)/rage;sound('roar',q.p,1.9,{ref:14,max:160,rate:.95})}else if(q.see&&D<30)go(1);else q.ab=1}
  // oyunçuya yol tapmırsa, yaxın gözəgörünməz yerə keçir
  if(D>34||!q.see&&q.mv<.3)q.lost+=dt;else q.lost=0;if(q.lost>9){const p=director.pos(16,34);if(p){q.p.set(p.x,p.y-1.4,p.z);q.lost=0}}
  if(!G.wave){HUD.timer('Qəssab',f);director.tr=Math.max(director.tr,2);director.sp=Math.max(director.sp,6)}}

// ---------- xilas edilən insanlar ----------
const RES={L:[ // ad, model, rəng, x, z, y, missiya (0 əsas, 1 sığınacaq), deyir
 ['Leyla','aysel',0xb89a88,37.8,-62.5,undefined,0,'Marketdə iki gün gizləndim. Məni də aparın!'],['Kamran','elvin',0x9fb0c8,97,-69.5,undefined,0,'Elə bilirdim, heç kim gəlməyəcək.'],['Rəşid','murad',0xc4a884,14,-104,-5.4,0,'Metronun qapısını özüm bağlamışdım. Sağ olun!'],['Nigar','aysel',0x9aa8b4,106.5,-172,undefined,0,'Mən burada tibb bacısıyam. Sizinlə gəlirəm.'],
 ['Tural','elvin',0xb8b090,-20,-20,.2,1,'Aptekdə təkcə mən qalmışam.'],['Səbinə','aysel',0xc0a0a8,-13.75,-40.4,TB[2],1,'Qapını döyənin insan olduğuna inanmırdım.'],['Orxan','murad',0x98a4b0,-13.75,-40.4,TB[5],1,'Yuxarı mərtəbələr sakitdir. Gedək!']],got:new Set(),m:[]};
function resBuild(){for(const[n,k,c]of RES.L){const K=KIT[k];if(!K){RES.m.push(null);continue}const r=new Rig(K,1),mt=K.mat.clone();mt.color.multiply(new THREE.Color(c));(K.tints??=[]).push(mt);r.mesh.material=mt;const g=worldGun('pistol');g.group.visible=false;r.root.add(g.group);r.root.visible=false;scene.add(r.root);RES.m.push({name:n,d:{},r,g,p:V3(),v:V3(),yaw:0,aimY:0,aimP:0,down:false,ph:rnd(6),rl:0,act:null,at:0,rec:0,cr:1,t:rnd(9),tz:null,dir:{x:0,z:1},stk:0,on:0,home:null})}}
const resHere=i=>!G.wave&&!G.tour&&RES.m[i]&&(EN.on?EN.t&&EN.t.k==='res'&&EN.t.ok&&EN.t.i===i:RES.L[i][6]===(SH.on?1:0));
function resReset(ids){RES.got=new Set(ids||[]);RES.m.forEach((m,i)=>{if(!m)return;const L=RES.L[i];m.on=resHere(i)&&RES.got.has(i)?1:0;m.away=0;m.r.root.visible=false;m.v.set(0,0,0);m.stk=0;m.rest=0;if(!L.s){const s=snapNav(L[3],L[4],L[5]);L.s=V3(s[0],groundY(s[0],s[1],L[5]),s[1])}if(m.on){m.cr=0;m.p.set(P.p.x+(i%3-1)*.9,P.p.y,P.p.z+1.6);resolve(m.p,.32,m.p.y,1.6);m.p.y=groundY(m.p.x,m.p.z,m.p.y)}else{m.p.copy(L.s);m.cr=1;m.yaw=m.aimY=i*1.7}})}
function resTake(i){const m=RES.m[i];RES.got.add(i);m.on=1;PROF.res=(PROF.res||0)+1;saveProf();addXP(80);HUD.say(m.name,EN.on?pick(ENS):RES.L[i][7],3.6,'#ffd98a');sound('pick',null,.7);toast('Xilas edildi: '+m.name,'Dirənişə qoşuldu · +2 silah hissəsi');UP.p+=2;upSave();if(PROF.res>=3)ach('res3');if(G.save)G.save.res=[...RES.got]}
function prInter(chk){if(SH.safe)return;RES.m.forEach((m,i)=>{if(m&&!m.on&&resHere(i)&&Math.abs(m.p.y-P.p.y)<2)chk(m.p.x,m.p.y+.7,m.p.z,2.4,m.name+' — xilas et (basıb saxla)',()=>resTake(i),1.2)})}
const _ru=V3(),_rf=V3(),HSP=[[-17.6,-42.2],[-14.3,-44.6],[-19.2,-44.6]];
function resAnim(m,dt,sit){animM(m,dt);if(sit){const c=MO.c.f0;mSample(c,m.t*14,false,WA,PA);poseBlend(m.r,1);return}const s=Math.sin(m.ph)*clamp(m.v.length()/2)*.45;for(const[k,e]of[['L',1],['R',-1]]){_ru.set(.17*e,-1,-s*e+.05);_rf.set(.05*e,-1,-s*e+.22+m.cr*.5);m.r.armDir(k,_ru,_rf)}}
function resUpd(dt){RES.m.forEach((m,i)=>{if(!m||!resHere(i))return;m.t+=dt;const far=m.p.distanceTo(P.p);m.r.root.visible=!P.drv&&!m.away&&far<46&&(Math.abs(m.p.y-P.p.y)<7);
  if(!m.on||SH.safe){if(SH.safe&&m.on&&!m.rest){m.rest=1;const h=snapNav(...HSP[i%3],TB[8]+.1);m.p.set(h[0],TB[8],h[1]);m.yaw=m.aimY=Math.atan2(-15.8-h[0],-41-h[1]);m.cr=0}if(m.r.root.visible){m.v.set(0,0,0);resAnim(m,dt,SH.safe&&m.on)}return}
  const k=RES.m.filter((q,j)=>q&&q.on&&j<i&&resHere(j)).length,y=P.yaw,ox=[-1.1,1.2,.1,-.6][k],oz=3+k*.5,fx=P.p.x+Math.cos(y)*ox+Math.sin(y)*oz,fz=P.p.z-Math.sin(y)*ox+Math.cos(y)*oz;let dx=fx-m.p.x,dz=fz-m.p.z,D=Math.hypot(dx,dz),sp=0;const fl=Math.abs(P.p.y-m.p.y)>1.2;
  if(far>7||fl||!directFree(m.p,{x:fx,y:P.p.y,z:fz})){if(far>2.8||fl){if(FLOW.dir(m.p.x,m.p.z,m.dir,m.p.y)){dx=m.dir.x;dz=m.dir.z}else{dx=(P.p.x-m.p.x)/far;dz=(P.p.z-m.p.z)/far}sp=far>5?5.3:3.2}}else if(D>.5){dx/=D;dz/=D;sp=clamp(D*1.6,.8,4)}
  let sx=0,sz=0;for(const w of[...G.surv,...RES.m]){if(!w||w===m||w!==P&&!w.d||w.on===0)continue;const ex=m.p.x-w.p.x,ez=m.p.z-w.p.z,d=Math.hypot(ex,ez);if(d<.9&&d>1e-3){sx+=ex/d*(.9-d)*5;sz+=ez/d*(.9-d)*5}}
  m.v.x+=((sp?dx*sp:0)+sx-m.v.x)*Math.min(1,dt*8);m.v.z+=((sp?dz*sp:0)+sz-m.v.z)*Math.min(1,dt*8);m.p.x+=m.v.x*dt;m.p.z+=m.v.z*dt;resolve(m.p,.3,m.p.y,1.6);const gy=supportY(m.p.x,m.p.z,m.p.y,.05);m.p.y+=clamp(gy-m.p.y,-dt*8,dt*6);
  if(far>9&&m.v.length()<.3||far>30||fl&&Math.abs(P.p.y-m.p.y)>8){m.stk+=dt;if(m.stk>3)mateWarp(m,i)}else m.stk=0;
  m.cr+=((G.nearZ>2&&m.v.length()<.6?.85:0)-m.cr)*Math.min(1,dt*4);m.aimY=m.v.length()>.5?Math.atan2(m.v.x,m.v.z):m.aimY;if(m.r.root.visible)resAnim(m,dt)})}

// ---------- hekayənin davamı: helikopter insanları aparır, komanda qalır ----------
// helikopterin yanında komanda ayaqüstü qalır, xilas edilənlər minir
function stayScene(){const S=[[83.6,-151.4],[85.2,-150.7],[86.8,-151.2]];M.forEach((m,i)=>{m.p.set(S[i][0],0,S[i][1]);resolve(m.p,.35,0,1.6);m.p.y=groundY(m.p.x,m.p.z);m.v.set(0,0,0);m.down=false;m.act=m.tz=null;m.cr=0;m.rl=0;m.yaw=m.aimY=Math.atan2(88-m.p.x,-160-m.p.z);m.aimP=-.3;m.r.root.visible=true;m.fl.visible=false});RES.m.forEach(m=>{if(m&&m.on){m.away=1;m.r.root.visible=false}});
  const h=HERO;heroLayer(0);h.p.set(82,0,-150.9);h.p.y=groundY(82,-150.9);h.v.set(0,0,0);h.yaw=h.aimY=Math.atan2(88-82,-160+150.9);h.aimP=-.3;h.tz=null;h.rl=0;h.down=false;h.r.root.visible=true;h.g.group.visible=true;for(let i=Z.length-1;i>=0;i--)recycle(Z[i],i);director.q=0}
function stayUpd(dt){const y=HELI.g.position;for(const m of[...M,HERO]){m.t+=dt;m.aimY=turn(m.aimY,Math.atan2(y.x-m.p.x,y.z-m.p.z),dt*2);m.aimP=-.3+clamp(y.y/40)*.5;animM(m,dt)}}
const resN=s=>[...RES.got].filter(i=>RES.L[i][6]===s).length;
// qələbədən dərhal sonra sığınacaq hissəsi yaddaşa yazılır: "Davam et" menyudan da işləyir
function winNext(){checkpoint();const s={v:1,t:Date.now(),ck:11,save:{...G.save,sh:null,res:[],clk:20,it:ITEMS.map(()=>false)},diff:SET.diff,s:{kills:G.kills,heads:G.heads,shots:G.shots,hits:G.hits,time:G.time},n:[...NT.got]};LS.set('sm-shelter',s);LS.set('sm-shelter0',s);contBtn();const n=resN(0);$('winx').textContent=n?n+' nəfər helikopterlə xilas edildi. Komanda isə qaldı: şəhərdə hələ insanlar var.':'Helikopter yaralıları apardı. Komanda isə qaldı: şəhərdə hələ insanlar var.'}
function shRestart(){const s=LS.get('sm-shelter0');if(!s)return startAt(10);LS.set('sm-shelter',s);contRun(1)}
{const w=shWin;shWin=function(){const n=resN(1);$('swx').textContent='Dirənişin ilk bazası hazırdır.'+(n?' '+n+' nəfər bizə qoşuldu.':'')+' Sabah radionu qoruyub yeni insanları çağıracağıq.';LS.del('sm-shelter0');w()}}

// ---------- dalğa rejimi: Dirənişin radiosunu qoru ----------
const BASE={base:1,isP:false,name:'Radio',p:V3(80,0,-146),v:V3(),down:false,hp:100,moving:true};
let WVA=0;
function waveStart(){initAudio();SH.on=0;G.tour=1;G.save=SV.last=null;WVA=1;startAt(4)}
function wavePrep(){voOff();HUD.subs.length=0;while(Z.length)recycle(Z[0],0);director.q=0;Object.assign(P.own,{rifle:1,smg:1,shotgun:1,med:1,molotov:1});P.ammo.med.m=2;P.ammo.molotov.m=2;P.w='rifle';P.arm=50;P.p.set(83,0,-149);resolve(P.p,.35,0,1.7);P.yaw=.2;P.pit=0;M.forEach((m,i)=>{m.p.set(79+i*2.2,0,-151.8+(i&1));m.stk=0;resolve(m.p,.35,0,1.6);m.p.y=groundY(m.p.x,m.p.z)});HELI.on=false;Object.assign(BASE,{hp:100});SH.clk=17.6;buildNav();FLOW.compute(P.p.x,P.p.z,75,0);HUD.zone('Dalğa rejimi');HUD.say('','Bu radio Dirənişin səsidir. Onu dağıtsalar, insanlar bizi tapa bilməz.',5.5);HUD.note('Radionu qoru · rekord: '+(PROF.wave||0)+' dalğa')}
function baseHit(d){if(!G.wave||BASE.hp<=0)return;BASE.hp-=d*.22;sound('clang',BASE.p,.7,{ref:6,rate:1.2});if(!(G.wave.wn>G.time)){G.wave.wn=G.time+9;HUD.note('Radioya hücum edirlər!')}if(BASE.hp<=0){BASE.hp=0;HUD.say('','Radio dağıdıldı.',3);G.over()}}
function waveUpd(dt){const w=G.wave,L=liveZ();director.tr=9;director.sp=99;w.t-=dt;const far=P.p.distanceTo(BASE.p);if(far>36&&w.st){BASE.hp-=dt*1.4;if(!(w.wn>G.time)){w.wn=G.time+8;HUD.note('Radiodan çox uzaqlaşdın — geri qayıt')}if(BASE.hp<=0)return baseHit(99)}
  if(!w.st){HUD.timer(w.n+1+'-ci dalğaya'.replace('-ci',({1:'-ci',2:'-ci',3:'-cü',4:'-cü',5:'-ci',6:'-cı',7:'-ci',8:'-ci',9:'-cu',0:(w.n+1)%100===10||(w.n+1)%100===30?'-cu':'-ci'})[(w.n+1)%10]),w.t/12,Math.max(0,w.t));if(w.t<=0){w.n++;w.st=1;w.t=0;const k=SET.diff===2?1.3:SET.diff?1:.8;director.q+=Math.round((5+w.n*2.6)*k);if(w.n>1)for(let i=0;i<Math.min(6,w.n>>1);i++)director.spawn('crw');if(w.n>2)for(let i=0;i<Math.min(3,w.n/3|0);i++)director.spawn('scr');if(w.n%5===0)BOSS.want=1;else if(w.n%3===0)director.spawn('bru');sound('roar',null,.5,{rate:.9});HUD.zone('Dalğa '+w.n);HUD.dirty=1}return}
  w.a=(w.a||0)+dt;HUD.timer('Dalğa '+w.n+' · qalan '+(L+director.q)+' · radio '+Math.ceil(BASE.hp)+'%',BASE.hp/100);
  if(L<4&&director.q<=0&&!bossOn()){w.z=(w.z||0)+dt;if(w.z>12){alertZ(P.p,200)}if(w.z>32)for(let i=Z.length-1;i>=0;i--)if(!Z[i].dead&&Z[i].p.distanceTo(P.p)>20)recycle(Z[i],i)}else w.z=0;
  if(L===0&&director.q<=0&&!bossOn()){w.st=0;w.t=12;w.z=0;BASE.hp=Math.min(100,BASE.hp+15);if(!P.down)P.hp=Math.min(100,P.hp+35);for(const m of M){if(m.down)G.revive(m,m);m.hp=100;m.med=1}for(const k of WORDER)if(P.own[k]&&WP[k].max&&WP[k].max<1e4){const X=WP[k].max*GK.am|0;P.ammo[k].r=Math.min(X,P.ammo[k].r+Math.ceil(WP[k].max*.35))}if(w.n%2===0&&P.ammo.med.m<GK.med){P.ammo.med.m++;P.own.med=1}if(w.n%3===0){P.arm=Math.min(100,(P.arm||0)+50);for(const i of ITEMS)if(i.got&&['ammo','med','molotov'].includes(i.t)&&i.x>62&&i.z<-134){i.got=false;i.g.visible=true}}
    addXP(30*w.n);if(w.n%2===0){UP.p++;upSave()}if(w.n>(PROF.wave||0)){PROF.wave=w.n;w.rec=1;saveProf();LS.set('sm-prof',PROF)}if(w.n>=5)ach('wav5');if(w.n>=10)ach('wav10');HUD.note('Dalğa '+w.n+' dəf edildi · sursat əlavə olundu'+(w.n%2?'':' · +1 hissə'));sound('radio',null,.5);HUD.dirty=1}}
{const o=STG[4].o,w=STG[4].w;STG[4].o=()=>G.wave?'Dirənişin radiosunu qoru':bossOn()?'Qəssabı dayandır: başına atəş aç':HELI.landed?'İnsanları helikopterə mindir':o();STG[4].w=()=>G.wave?[80,1.2,-146]:bossOn()?BOSS.q?[BOSS.q.p.x,BOSS.q.p.y+3.4,BOSS.q.p.z]:null:w()}
const waveBtn=()=>{const e=$('mWv');if(e)e.textContent=PROF.wave?'Rekord: '+PROF.wave:''};

// ---------- ümumi bağlantılar ----------
Object.assign(ACH,{res3:['Xilaskar','Cəmi 3 nəfəri xilas et'],boss:['Qəssabın sonu','Bossu məhv et'],up1:['Silah ustası','Silahı təkmilləşdir'],wav5:['Dirəniş','5 dalğaya tab gətir'],wav10:['Sarsılmaz','10 dalğaya tab gətir']});
function prBuild(){for(const[t,x,z,y]of EXT){if(t==='qara'&&!KIT.forma)continue;const s=snapNav(x,z,y),i={t,x:s[0],z:s[1],y:groundY(s[0],s[1],y)+.01};ITEMS.push(i);itemPut(i)}
  if(KIT.bru){const m=BOSS.mat=KIT.bru.mat.clone();m.color.setRGB(.95,.42,.36);m.roughness=.45;KIT.bru.tints=[...KIT.bru.tints,m]}BOSS.rm=new THREE.MeshStandardMaterial({color:0x5d5850,roughness:.95});
  if(KIT.forma){const m=KIT.forma.mat.clone();m.color.setRGB(.26,.28,.31);KIT.forma.tints=[m]}
  resBuild();for(const k of WORDER)if(upAble(k))upApply(k);skinSet();gearCalc()}
{const cp=checkpoint;checkpoint=function(){cp();Object.assign(G.save,{res:[...RES.got],clk:SH.clk,arm:P.arm||0,boss:0})};
 const sa=startAt;startAt=function(s){const w=WVA;WVA=0;G.wave=null;if(!w&&s===0)G.tour=0;BOSS.q=null;BOSS.want=0;for(const r of BOSS.rk)scene.remove(r.m);BOSS.rk.length=0;const sv=s%10&&G.save||{};sa(s);P.arm=sv.arm||0;DN.n=-1;if(!SH.on)SH.clk=sv.clk??17.4;if(w){G.wave={n:0,t:12,st:0};wavePrep()}resReset(sv.res);dayUpd(0);
   if(SH.on&&s===11&&G.tm<1&&LS.get('sm-shelter0'))HUD.say('','Helikopter getdi, Dirəniş isə qaldı. Gecə üçün baza lazımdır: ərzaq, dərman və hündür bina tapın.',7)};
 const tm=toMenu;toMenu=function(){G.wave=null;BOSS.q=null;BOSS.want=0;tm();SH.day=0;for(const m of RES.m)if(m)m.r.root.visible=false;waveBtn();document.querySelector('#over [data-a=ck]').hidden=false};
 const mk=metaKill;metaKill=function(q,src,part){mk(q,src,part);if(!src||src===P){if(++UP.k%25===0)upPart(1);else if(UP.k%5===0)upSave()}if(q.t==='bru'){upPart(q.boss?4:1);if(q.boss){addXP(300);ach('boss');HUD.timer();HUD.zone('Qəssab məhv edildi');G.wave||EN.on||HUD.say('Radio','Meydança təmizdir! Enirik!',3.5,'#ffcb7a')}}};
 const fs=fillStats;fillStats=function(id){fs(id);const w=G.wave,a=w?[['Dəf edilən dalğa',w.st?w.n-1:w.n],['Rekord',PROF.wave||0]]:RES.got.size?[['Xilas edilən',RES.got.size]]:[];for(const[x,y]of a){const d=document.createElement('div'),s=document.createElement('span'),q=document.createElement('b');s.textContent=x;q.textContent=y;d.append(s,q);w?$(id).prepend(d):$(id).append(d)}if(id==='ostat'){$('overh').textContent=w?(w.rec?'Yeni rekord!':'Radio susdu'):'Sən həlak oldun!';document.querySelector('#over [data-a=ck]').hidden=!!w}}}
// mənzildə yoldaş gözlənilir: 15 s girə bilməyən (ilişən) yoldaş içəri keçirilir ki, qapını bağlamaq mümkün olsun
function mateIn(dt){if(G.mode!=='play'||G.stage!==14||!inHome(P.p)||roomN()<4||allIn()){DN.mw=0;return}if((DN.mw=(DN.mw||0)+dt)>15){DN.mw=0;M.forEach((m,i)=>{if(!inHome(m.p)){const s=snapNav(-15.6+i*.9,-43.6,24);m.p.set(s[0],TB[8],s[1]);m.v.set(0,0,0);m.stk=0}})}}
function prUpd(dt){mateIn(dt);dayUpd(dt);bossUpd(dt);resUpd(dt);if(G.wave&&G.mode==='play')waveUpd(dt);if(G.frame%6===0){const a=P.arm||0;if(a!==DN.a){DN.a=a;$('arb').parentNode.hidden=!a;$('arb').style.transform=`scaleX(${a/100})`}}}
