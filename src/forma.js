// ---------- hərbi forma və Çanta (yalnız tam versiyada: assets/private/forma.js) ----------
// Forma başlanğıc otağında mankendədir; Murad gedib götürür və oyunçunun çantasına qoyur. Oyunçu onu menyudakı “Çanta”da geyinir.
const UNI={x:2.25,z:4.95,s:Object.assign({got:0,on:0},LS.get('sm-bag',{})),g:null,t:0,sel:'debilqe',spin:.35};
const UNP={debilqe:['Dəbilqə','Üz maskası və narıncı eynəyi olan döyüş dəbilqəsi.'],jilet:['Jilet','Sinədə daraq cibləri və rasiya, beldə alət kəməri.'],salvar:['Şalvar','Yan cibli çöl şalvarı, sağ budda tapança qabı.'],cekme:['Çəkmə','Hündür boğazlı, bağlı döyüş çəkməsi.'],elcek:['Əlcək','Barmaqları tam örtən taktiki əlcək.'],diz:['Dizlik','Bərk örtüklü diz qoruyucusu.'],canta:['Kürək çantası','Hərbi kürək çantası, üzərində Azərbaycan bayrağı.'],silah:['Silah','Avtomat. Oyunda tapdığın silahlarla dəyişə bilərsən.']};
function uniBuild(){bagsBuild();if(!KIT.forma)return;const h=HERO;h.suit=h.r;const r=h.forma=new Rig(KIT.forma);r.root.visible=false;scene.add(r.root);if(h.bag)h.bagF=bagOn(r,'ital',-.15);
  const g=UNI.g=new THREE.Group(),d=new Rig(KIT.forma),b=new THREE.Mesh(new THREE.CylinderGeometry(.36,.40,.07,28),new THREE.MeshStandardMaterial({color:0x24272a,roughness:.55,metalness:.4}));b.position.y=.035;b.receiveShadow=true;d.root.position.y=.07;g.add(b,d.root);g.position.set(UNI.x,0,UNI.z);g.rotation.y=-.22;g.visible=false;scene.add(g);g.updateMatrixWorld(true)}
// ---------- kürək çantaları (window.BAGD — assets/private/forma.js) ----------
const BGM={};
function bagMesh(n){const j=window.BAGD&&BAGD[n];if(!j)return null;if(!BGM[n]){const b=b64buf(j.bin);let o=0;const t=(T,l)=>{const a=new T(b.slice(o,o+l*T.BYTES_PER_ELEMENT));o+=l*T.BYTES_PER_ELEMENT;return a},q=t(Uint16Array,j.nv*3),uv=t(Uint16Array,j.nv*2),ix=t(Uint16Array,j.ni),nr=t(Int8Array,j.nv*3),p=new Float32Array(j.nv*3);for(let i=0;i<p.length;i++)p[i]=j.lo[i%3]+q[i]/65535*(j.hi[i%3]-j.lo[i%3]);
    const g=new THREE.BufferGeometry(),m=new THREE.MeshStandardMaterial({roughness:.88,side:THREE.DoubleSide});g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));g.setAttribute('normal',new THREE.BufferAttribute(nr,3,true));g.setIndex(new THREE.BufferAttribute(ix,1));loadTex(j.tex,true).then(x=>{m.map=x;m.needsUpdate=true});BGM[n]=[g,m]}
  const m=new THREE.Mesh(...BGM[n]);m.castShadow=true;return m}
// çantanı kürəyə bağlayır; z verilməyibsə, bədənin arxa səthi modelin özündən ölçülür
function bagOn(r,n,z){const g=bagMesh(n);if(!g)return null;const w=r.k.J[r.k.bones.findIndex(n=>n.replace('01','')==='spine')],nk=r.k.J[r.k.bones.indexOf('neck01')][1];
  if(z==null){const p=r.k.lods[0].attributes.position,L=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<.12&&p.getY(i)>nk-.42&&p.getY(i)<nk-.10&&p.getZ(i)<w[2])L.push(p.getZ(i));L.sort((a,b)=>a-b);z=L[L.length*.3|0]+.012}
  g.position.set(-w[0],nk-.035-BAGD[n].hi[1]-w[1],z-w[2]);r.B.spine.add(g);return g}
function bagsBuild(){HERO.bag=bagOn(HERO.r,'ital');for(const[i,n]of[[0,'ruck'],[1,'diaper']]){const b=bagOn(M[i].r,n);if(b)M[i].bag=M[i].bp=b}}
function bagHide(m,h){if(m.bag)m.bag.visible=!h;if(m.bagF)m.bagF.visible=!h}
const gunIcon=k=>{if(!ICO[k])gunIcons([k]);return ICO[k]};
const UIC=Object.fromEntries(Object.keys(UNP).map(k=>[k,$('d-u-'+k)?.textContent||'']));
const uniSave=()=>LS.set('sm-bag',UNI.s);
// ana xarakterin bədənini dəyişir: silahlar, təbəqə və görünürlük yeni bədənə keçir
function uniWear(on){const h=HERO;if(!h||!h.forma)return;const n=on?h.forma:h.suit,o=h.r;if(n===o)return;n.root.visible=o.root.visible;o.root.visible=false;n.root.position.copy(o.root.position);n.root.rotation.copy(o.root.rotation);for(const g of new Set([h.g,...Object.values(h.gs||{})]))n.root.add(g.group);h.r=n;heroLayer(h.lay||0);shLegs()}
function uniReset(){if(!UNI.g)return;UNI.t=0;M[0].uni=0;UNI.g.visible=!UNI.s.got;uniWear(UNI.s.got&&UNI.s.on);gearCalc()}
function updUni(dt){if(!UNI.g||UNI.s.got)return;const m=M[0];UNI.g.visible=Math.hypot(P.p.x-UNI.x,P.p.z-UNI.z)<40;if(m.uni||G.stage%10||m.down||m.ride||m.rest||!m.r.root.visible)return;UNI.t+=dt;if(UNI.t>2.2&&!VO.cur){m.uni=1;m.ut=0;m.uk=0;m.act=null;m.tz=null;HUD.say(m.name,'Burada hərbi forma var. Sənin üçün götürürəm.',2.8,m.d.col)}}
function uniGo(m,dt){m.ut+=dt;m.fl.visible=false;m.rl=0;const dx=UNI.x-.12-m.p.x,dz=UNI.z+.78-m.p.z,D=Math.hypot(dx,dz);
  if(m.down||P.p.distanceTo(m.p)>22){m.uni=0;UNI.t=0;return}
  if(!m.uk&&(D<.16||m.ut>9)){m.uk=1;m.ut=0}
  if(!m.uk){const v=Math.min(1.7,D*2.4+.3);m.v.set(dx/D*v,0,dz/D*v);m.p.addScaledVector(m.v,dt);resolve(m.p,.3,0,1.6);m.aimY=Math.atan2(dx,dz);m.aimP=-.35}
  else{m.v.set(0,0,0);m.aimY=Math.atan2(UNI.x-m.p.x,UNI.z-m.p.z);m.aimP=-.5;m.cr=clamp(Math.sin(clamp(m.ut/1.7)*Math.PI))*.45;
    if(m.uk===1&&m.ut>.85){m.uk=2;UNI.s.got=1;uniSave();UNI.g.visible=false;sound('pick',m.p,.8);HUD.note('Hərbi forma çantanda — menyuda “Çanta”da geyinə bilərsən')}
    if(m.ut>1.8){m.cr=0;m.uni=0;HUD.say(m.name,'Formanı çantana qoydum.',2.6,m.d.col)}}
  animM(m,dt)}
// ---------- Çanta ekranı: ortada canlı 3D ana xarakter, yanlarda formanın hissələri ----------
const bagOwn=k=>k==='silah'||k==='canta'&&!!window.BAGD;
function bagShow(on){const h=HERO;if(on){for(const m of M)m.r.root.visible=false;h.r.root.visible=true;h.cr=0;UNI.spin=.35;bagDraw()}else{h.yaw=h.aimY=.12;h.aimP=-.3;menuCrew()}}
function bagDraw(){const got=UNI.s.got&&KIT.forma,on=got&&UNI.s.on,mk=k=>{const b=document.createElement('button'),i=document.createElement('img'),t=document.createElement('span'),has=got||bagOwn(k);b.dataset.u=k;i.alt='';i.src=k==='silah'?gunIcon('rifle'):UIC[k];t.textContent=UNP[k][0];b.className=(has?'':'no ')+(k===UNI.sel?'on':'');b.append(i,t);return b};
  $('bgL').replaceChildren(...['debilqe','jilet','salvar','cekme'].map(mk));$('bgR').replaceChildren(...['elcek','diz','canta','silah'].map(mk));
  const sil=UNI.sel==='silah';$('bgB').hidden=!got&&!sil;$('bgB').textContent=sil?'Təkmilləşdir':!on?'Formanı geyindir':UNI.s.q&&!UNI.s.sk?'Qara formanı geyindir':'Formanı çıxar';
  const s=UNI.sel,has=got||bagOwn(s);$('bgN').textContent=has?UNP[s][0]:'Forma hələ götürülməyib';$('bgD').textContent=has?UNP[s][1]:'Oyuna başla: Murad ilk otaqda mankendəki hərbi formanı götürəcək və o, burada görünəcək.'}
function bagCam(dt){const m=HERO,H=m.p,F=30;cam.position.set(H.x,1.0,H.z+4.75);cam.up.set(0,1,0);cam.lookAt(H.x,W0/H0>1.5?.87:.8,H.z);flash.position.set(-1.2,1.0,.2);flash.target.position.set(0,-.05,-3.4);flash.intensity=15;FX.ml.position.set(H.x+1.1,2.3,H.z-1.3);FX.ml.intensity=8;
  if(Math.abs(cam.fov-F)>.01){cam.fov=F;cam.updateProjectionMatrix();FX.uH.value=RH()/(2*Math.tan(F*Math.PI/360))}
  if(!UNI.drag)UNI.spin+=dt*.35;m.t+=dt;m.v.set(0,0,0);m.yaw=m.aimY=UNI.spin;m.aimP=-.3;animM(m,dt)}
function bagInit(){const e=$('bag');document.querySelector('#menu [data-a=bag]').parentNode.hidden=!KIT.forma;e.addEventListener('click',v=>{const b=v.target.closest('[data-u]');if(b){UNI.sel=b.dataset.u;if(UNI.sel==='canta')UNI.spin=2.75;sound('beep',null,.18,{rev:0});bagDraw()}});$('bgB').onclick=()=>{if(UNI.sel==='silah')return upOpen();if(!UNI.s.on){UNI.s.on=1;UNI.s.sk=0}else if(UNI.s.q&&!UNI.s.sk)UNI.s.sk=1;else UNI.s.on=0;uniSave();skinSet();uniWear(UNI.s.on);gearCalc();sound('pick',null,.5);bagDraw()};
  const z=$('bgM');let x=0;z.addEventListener('pointerdown',v=>{UNI.drag=1;x=rot?v.clientY:v.clientX;z.setPointerCapture(v.pointerId)});z.addEventListener('pointermove',v=>{if(!UNI.drag)return;const q=rot?v.clientY:v.clientX;UNI.spin+=(q-x)*.012;x=q});for(const k of['pointerup','pointercancel'])z.addEventListener(k,()=>UNI.drag=0)}
