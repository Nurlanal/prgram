// ---------- hərbi forma və Çanta (yalnız tam versiyada: assets/private/forma.js) ----------
// Forma başlanğıc otağında mankendədir; Murad özü gedib götürür və geyinir. Götürülmüş forma menyudakı “Çanta”da görünür.
const UNI={x:2.25,z:4.95,s:Object.assign({got:0,on:0},LS.get('sm-bag',{})),g:null,t:0,sel:'debilqe',spin:.35};
const UNP={debilqe:['Dəbilqə','Üz maskası və narıncı eynəyi olan döyüş dəbilqəsi.'],jilet:['Jilet','Sinədə daraq cibləri və rasiya, beldə alət kəməri.'],salvar:['Şalvar','Yan cibli çöl şalvarı, sağ budda tapança qabı.'],cekme:['Çəkmə','Hündür boğazlı, bağlı döyüş çəkməsi.'],elcek:['Əlcək','Barmaqları tam örtən taktiki əlcək.'],diz:['Dizlik','Bərk örtüklü diz qoruyucusu.'],canta:['Bel çantası','Jiletin arxasına bərkidilmiş kiçik çanta.'],silah:['Silah','Muradın avtomatı. Formadan asılı olmayaraq onda qalır.']};
function uniBuild(){if(!KIT.forma)return;const m=M[0];m.suit=m.r;const r=m.forma=new Rig(KIT.forma);r.root.visible=false;scene.add(r.root);
  const g=UNI.g=new THREE.Group(),d=new Rig(KIT.forma),b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.40,.07,28),new THREE.MeshStandardMaterial({color:0x24272a,roughness:.55,metalness:.4}));b.position.y=.035;b.receiveShadow=true;d.root.position.y=.07;g.add(b,d.root);g.position.set(UNI.x,0,UNI.z);g.rotation.y=-.22;g.visible=false;scene.add(g);g.updateMatrixWorld(true)}
const gunIcon=k=>{if(!ICO[k])gunIcons([k]);return ICO[k]};
const UIC=Object.fromEntries(Object.keys(UNP).map(k=>[k,$('d-u-'+k)?.textContent||'']));
const uniSave=()=>LS.set('sm-bag',UNI.s);
// Muradın bədənini dəyişir: silah, təbəqə və görünürlük yeni bədənə keçir
function uniWear(on){const m=M[0];if(!m||!m.forma)return;const n=on?m.forma:m.suit,o=m.r;if(n===o)return;n.root.visible=o.root.visible;o.root.visible=false;n.root.position.copy(o.root.position);n.root.rotation.copy(o.root.rotation);n.root.add(m.g.group);m.r=n;const l=m.lay||0;m.lay=-1;layTo(m,l)}
function uniReset(){if(!UNI.g)return;UNI.t=0;M[0].uni=0;UNI.g.visible=!UNI.s.got;uniWear(UNI.s.got&&UNI.s.on)}
function updUni(dt){if(!UNI.g||UNI.s.got)return;const m=M[0];UNI.g.visible=Math.hypot(P.p.x-UNI.x,P.p.z-UNI.z)<40;if(m.uni||G.stage%10||m.down||m.ride||m.rest||!m.r.root.visible)return;UNI.t+=dt;if(UNI.t>2.2){m.uni=1;m.ut=0;m.uk=0;m.act=null;m.tz=null;HUD.say(m.name,'Burada hərbi forma var. Götürürəm.',2.8,m.d.col)}}
function uniGo(m,dt){m.ut+=dt;m.fl.visible=false;m.rl=0;const dx=UNI.x-.12-m.p.x,dz=UNI.z+.78-m.p.z,D=Math.hypot(dx,dz);
  if(m.down||P.p.distanceTo(m.p)>22){m.uni=0;UNI.t=0;return}
  if(!m.uk&&(D<.16||m.ut>9)){m.uk=1;m.ut=0}
  if(!m.uk){const v=Math.min(1.7,D*2.4+.3);m.v.set(dx/D*v,0,dz/D*v);m.p.addScaledVector(m.v,dt);resolve(m.p,.3,0,1.6);m.aimY=Math.atan2(dx,dz);m.aimP=-.35}
  else{m.v.set(0,0,0);m.aimY=Math.atan2(UNI.x-m.p.x,UNI.z-m.p.z);m.aimP=-.5;m.cr=clamp(Math.sin(clamp(m.ut/1.7)*Math.PI))*.45;
    if(m.uk===1&&m.ut>.85){m.uk=2;UNI.s.got=1;UNI.s.on=1;uniSave();UNI.g.visible=false;uniWear(1);sound('pick',m.p,.8);HUD.note('Hərbi forma götürüldü — menyuda “Çanta”ya bax')}
    if(m.ut>1.8){m.cr=0;m.uni=0;HUD.say(m.name,'Tam mənim ölçümdür. Hazıram.',2.6,m.d.col)}}
  animM(m,dt)}
// ---------- Çanta ekranı: ortada canlı 3D Murad, yanlarda formanın hissələri ----------
function bagShow(on){if(on){for(const m of M)m.r.root.visible=m===M[0];HERO.r.root.visible=false;const m=M[0];m.p.copy(HERO.p);m.cr=0;UNI.spin=.35;bagDraw()}else menuCrew()}
function bagDraw(){const got=UNI.s.got&&KIT.forma,on=got&&UNI.s.on,mk=k=>{const b=document.createElement('button'),i=document.createElement('img'),t=document.createElement('span'),has=got||k==='silah';b.dataset.u=k;i.alt='';i.src=k==='silah'?gunIcon('rifle'):UIC[k];t.textContent=UNP[k][0];b.className=(has?'':'no ')+(k===UNI.sel?'on':'');b.append(i,t);return b};
  $('bgL').replaceChildren(...['debilqe','jilet','salvar','cekme'].map(mk));$('bgR').replaceChildren(...['elcek','diz','canta','silah'].map(mk));
  $('bgB').hidden=!got;$('bgB').textContent=on?'Formanı çıxar':'Formanı geyindir';
  const s=UNI.sel,has=got||s==='silah';$('bgN').textContent=has?UNP[s][0]:'Forma hələ götürülməyib';$('bgD').textContent=has?UNP[s][1]:'Oyuna başla: Murad ilk otaqda mankendəki hərbi formanı götürəcək və o, burada görünəcək.'}
function bagCam(dt){const m=M[0],H=m.p,F=30;cam.position.set(H.x,1.0,H.z+4.75);cam.up.set(0,1,0);cam.lookAt(H.x,W0/H0>1.5?.87:.8,H.z);flash.position.set(-1.2,1.0,.2);flash.target.position.set(0,-.05,-3.4);flash.intensity=15;FX.ml.position.set(H.x+1.1,2.3,H.z-1.3);FX.ml.intensity=8;
  if(Math.abs(cam.fov-F)>.01){cam.fov=F;cam.updateProjectionMatrix();FX.uH.value=RH()/(2*Math.tan(F*Math.PI/360))}
  if(!UNI.drag)UNI.spin+=dt*.35;m.t+=dt;m.v.set(0,0,0);m.yaw=m.aimY=UNI.spin;m.aimP=-.3;animM(m,dt)}
function bagInit(){const e=$('bag');document.querySelector('#menu [data-a=bag]').parentNode.hidden=!KIT.forma;e.addEventListener('click',v=>{const b=v.target.closest('[data-u]');if(b){UNI.sel=b.dataset.u;sound('beep',null,.18,{rev:0});bagDraw()}});$('bgB').onclick=()=>{UNI.s.on=UNI.s.on?0:1;uniSave();uniWear(UNI.s.on);sound('pick',null,.5);bagDraw()};
  const z=$('bgM');let x=0;z.addEventListener('pointerdown',v=>{UNI.drag=1;x=rot?v.clientY:v.clientX;z.setPointerCapture(v.pointerId)});z.addEventListener('pointermove',v=>{if(!UNI.drag)return;const q=rot?v.clientY:v.clientX;UNI.spin+=(q-x)*.012;x=q});for(const k of['pointerup','pointercancel'])z.addEventListener(k,()=>UNI.drag=0)}
