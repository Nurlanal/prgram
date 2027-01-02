// Dirəniş oyununu brauzerdə açır, silah/qol/əsgər animasiyalarını kadr-kadr yazır.
// İşlətmək: node dump.mjs <direnis_qovluğu> <çıxış_qovluğu>
import {createRequire} from 'module';import http from 'http';import fs from 'fs';
const {chromium}=createRequire('/')('playwright');const [,,SRC,OUT]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const s=http.createServer((q,r)=>fs.readFile(SRC+'/index.html',(e,d)=>{r.writeHead(200,{'content-type':'text/html'});r.end(d)})).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://127.0.0.1:'+s.address().port+'/');
await p.waitForFunction(()=>{try{return G&&G.mode==='menu'&&!!VMD.m4&&!!HD.arm}catch(e){return false}},null,{timeout:150000});
console.log('yükləndi');
const save=(n,o)=>{fs.writeFileSync(OUT+'/'+n+'.json',JSON.stringify(o));console.log(n,(fs.statSync(OUT+'/'+n+'.json').size/1e6).toFixed(1)+'MB')};
await p.evaluate(()=>{
 window.enc64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
 window.at=(A,T)=>{const o=new T(A.count*A.itemSize);for(let i=0;i<A.count;i++)for(let k=0;k<A.itemSize;k++)o[i*A.itemSize+k]=A.getComponent(i,k);return enc64(o)};
 window.geoD=g=>({n:g.attributes.position.count,p:at(g.attributes.position,Float32Array),nr:at(g.attributes.normal,Float32Array),uv:at(g.attributes.uv,Float32Array),i:enc64(new Uint32Array(g.index?g.index.array:[...Array(g.attributes.position.count).keys()]))});
 window.R4=v=>Math.round(v*1e5)/1e5;window.pq=(q,r)=>[...q.toArray(),...r.toArray().slice(0,4)].map(R4);
});
for(const w of ['rifle','pistol','shotgun'])save('vm_'+w,await p.evaluate(w=>{
 const v=VM.guns[w]||vmGun(w),d=v.d,W=WP[w];const out={bones:Object.keys(HD.arm.B),clips:{},parts:{},k:HD.k};
 for(const[n,set]of Object.entries({body:d.gb,slide:d.gs,mag:d.gm,charge:d.gc,trigger:d.gt,low:d.gl||[]}))out.parts[n]=set.map(([m,g])=>({m,...geoD(g)}));
 if(d.anim){const t=d.anim;out.anim=1}
 for(const k of['muzzle','eject','grip','fore','magP','trigP','hip'])if(d[k])out[k]=d[k].toArray();out.sight=d.sight;out.adsZ=d.adsZ;out.slideD=d.slideD;
 const base=()=>{P.w=w;P.rl=-1;P.sw=-1;P.dr=1;P.cyc=1;P.aim=false;P.sprint=false;P.flT=0;P.ft=0;P.dyaw=P.dpit=0;P.v.set(0,0,0);P.low=0;P.vc=0;P.sld=0;P.t=0;P.ground=true;P.rlE=true;P.rlIn=0;P.rlS=0;P.rlU=0;
  Object.assign(VM,{cur:w,ads:0,sp:0,kick:0,kickR:0,land:0,wall:0,fT:9,sd:0,bobT:0,ikS:true});VM.sway.set(0,0);VM.eb={w:0,rl:0,rd:0,c:0};HD.tr=0;P.ammo[w].m=5;v.g.visible=true};
 const grab=()=>{updVM(1e-7);const o=[...pq(v.g.position,v.g.quaternion),...pq(v.sl.position,v.sl.quaternion),...pq(v.mg.position,v.mg.quaternion),v.mg.visible?1:0,...pq(v.ch.position,v.ch.quaternion),...pq(v.tg.position,v.tg.quaternion)];for(const n of out.bones){const b=HD.arm.B[n];o.push(...pq(b.position,b.quaternion))}return o};
 const clip=(n,N,sec,f)=>{const fr=[];for(let i=0;i<N;i++){base();f(N>1?i/(N-1):0);fr.push(grab())}out.clips[n]={sec,fr}};
 const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
 clip('idle',1,1,()=>{});clip('relaxed',1,1,()=>{VM.eb.rd=1;VM.eb.c=9});
 clip('ads',1,1,()=>{VM.ads=1;VM.eb.c=0});clip('sprint',1,1,()=>{VM.sp=1});
 clip('trigger',1,1,()=>{HD.tr=1});
 if(W.shell){clip('shell_in',8,.25,t=>{P.rl=0;P.rlIn=ss(0,1,t);VM.eb.rl=P.rlIn});clip('shell',16,W.rl,t=>{P.rl=.5;P.rlIn=1;P.rlS=1;P.rlU=t;VM.eb.rl=1});clip('pump',14,.55,t=>{P.cyc=.2+t*.62});clip('pump_ads',14,.55,t=>{P.cyc=.2+t*.62;VM.ads=1})}
 else clip('reload',56,W.rl,t=>{P.rl=Math.min(t,.9999);VM.eb.rl=ss(0,.15,t)*(1-ss(.88,1,t))});
 clip('draw',10,.4,t=>{P.dr=t});
 base();return out},w));
// əsgərlər
for(const c of ['elvin','murad'])save('ch_'+c,await p.evaluate(c=>{
 const k=KIT[c],r=new Rig(k,0),g=worldGun('rifle',false);scene.add(r.root);r.root.add(g.group);
 const out={bones:k.bones,par:k.par,J:k.J,tail:k.tail,clips:{},lods:k.lods.map(q=>({...geoD(q),si:at(q.attributes.skinIndex,Uint8Array),sw:at(q.attributes.skinWeight,Float32Array)})),muzzle:g.muzzle.toArray()};
 out.skinAbs=1;const nm=k.bones.map(n=>n.replace('01','').replace('1-1',''));
 const x0=P.p.x+300;const M0=()=>({r,g,d:{off:[0,0],mag:30},p:V3(x0,0,300),v:V3(),yaw:0,aimY:0,aimP:0,ph:0,cr:0,pr:0,sl:0,rl:0,rec:0,t:0,up:0,tz:null,ix:0,at:0,act:null,hp:100});
 const inv=new THREE.Matrix4(),mm=new THREE.Matrix4(),pp=V3(),qq=new THREE.Quaternion(),s1=V3();
 const grab=()=>{const o=[];r.root.updateMatrixWorld(true);o.push(...pq(r.B.root.position,r.B.root.quaternion));for(const n of nm)o.push(...r.B[n].quaternion.toArray().map(R4));mm.copy(r.B.spine.matrixWorld).invert().multiply(g.group.matrixWorld).decompose(pp,qq,s1);o.push(...pq(pp,qq));return o};
 const clip=(n,N,sec,loop,f)=>{const fr=[];for(let i=0;i<N;i++){const m=M0();f(m,loop?i/N:N>1?i/(N-1):0);animM(m,1e-7);if(m.pr>0){/* uzanma: kök fırlanması da yazılır */const q=r.root.quaternion;r.B.root.position.applyQuaternion(q).add(r.root.position).sub(m.p);r.B.root.quaternion.premultiply(q);g.group.position.applyQuaternion(q).add(r.root.position).sub(m.p);g.group.quaternion.premultiply(q);r.root.position.copy(m.p);r.root.quaternion.identity()}fr.push(grab())}out.clips[n]={sec,loop,fr}};
 const T={};const cyc=(sp)=>2/(1.15+sp*.42);const mv=(m,t,x,z)=>{m.v.set(x,0,z);m.ph=t*2*Math.PI};
 clip('idle_low',24,3.9,1,(m,t)=>{m.t=t*2*Math.PI/1.6});
 clip('walk_low',24,cyc(1.5),1,(m,t)=>mv(m,t,0,1.5));
 clip('run_low',20,cyc(4.4),1,(m,t)=>mv(m,t,0,4.4));
 const aim=m=>{m.tz=T;m.up=1};
 clip('idle_aim',24,3.9,1,(m,t)=>{aim(m);m.t=t*2*Math.PI/1.6});
 clip('walk_aim',24,cyc(1.5),1,(m,t)=>{aim(m);mv(m,t,0,1.5)});
 clip('run_aim',20,cyc(3.6),1,(m,t)=>{aim(m);mv(m,t,0,3.6)});
 clip('strafe_l',24,cyc(1.5),1,(m,t)=>{aim(m);mv(m,t,1.5,0)});clip('strafe_r',24,cyc(1.5),1,(m,t)=>{aim(m);mv(m,t,-1.5,0)});
 clip('crouch_aim',24,3.9,1,(m,t)=>{aim(m);m.cr=1;m.t=t*2*Math.PI/1.6});
 clip('crouch_low',2,1,1,(m,t)=>{m.cr=1});
 clip('prone_aim',2,1,1,(m,t)=>{aim(m);m.pr=1});
 clip('reload',28,2,0,(m,t)=>{aim(m);m.rl=2*(1-t)+1e-4});
 clip('crouch_reload',28,2,0,(m,t)=>{aim(m);m.cr=1;m.rl=2*(1-t)+1e-4});
 const die=(n,cr,dir,part,pw,vz)=>{let best=null;const m=M0();m.p.copy(P.p);m.p.y=groundY(m.p.x,m.p.z);aim(m);m.cr=cr;animM(m,1e-7);const q={r,p:m.p,v:V3(0,0,vz),yaw:0,fs:.3,hx:0,hy:0,dt:0};
   ragInit(q,dir,part,pw);const gy=m.p.y,x=m.p.x,z=m.p.z;q.rg.g.fill(gy);const fr=[];const sY=window.__sy;for(let i=0;i<64;i++){const g_=q.rg;if(!g_.done){for(let j=0;j<2;j++){ragStepFlat(g_,q,gy)}}ragPose(q);r.B.root.position.x=r.root.position.x-x;r.B.root.position.z=r.root.position.z-z;r.B.root.position.y+=r.root.position.y-gy;r.root.position.set(x,gy,z);fr.push(grab())}out.clips[n]={sec:64/30,loop:0,fr}};
 window.ragStepFlat=(g,q,gy)=>{const n=g.n;g.n=1;/* düz yer */ragStep(g,q);g.n=n+1;g.g.fill(gy)};
 die('death_back',0,V3(0,0,-1),0,2.0,0);die('death_fwd',0,V3(0,0,1),0,1.5,.6);die('death_head',0,V3(.2,0,-1),1,2.2,0);die('death_side',0,V3(1,0,-.2),0,1.9,0);die('death_crouch',1,V3(.2,0,-1),0,1.3,0);
 return out},c));
await b.close();s.close();
