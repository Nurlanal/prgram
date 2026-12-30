// node tools/bake.mjs [spp] — səhnəni oyunun özündən çıxarır, işığı hesablayır, assets/light/ içinə yazır
import {createRequire} from 'module';import fs from 'fs';import http from 'http';import path from 'path';import {execFileSync,spawn} from 'child_process';
const {chromium}=createRequire('/')('playwright');const R=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'),D=process.env.BAKE_DIR||path.join(R,'.bake'),SPP=process.argv[2]||'96';fs.mkdirSync(D,{recursive:true});
execFileSync('g++',['-O3','-march=native','-ffast-math','-pthread','-o',D+'/bake',R+'/tools/bake.cpp'],{stdio:'inherit'});
const s=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(fs.readFileSync(process.env.HTML||R+'/index.html'))}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__test=window.__noloop=window.__nolm=true;window.__preflush=()=>{
  const avg=m=>{const t=m&&m.map;if(!t||!t.image)return[1,1,1];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.drawImage(t.image,0,0,64,64);const d=g.getImageData(0,0,64,64).data,o=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)o[k]+=Math.pow(d[i+k]/255,2.2);return o.map(v=>v/4096)};
  const skip=k=>['paper','mark','graf','shard','leaf','glassT','carG','carX','carD','arMesh'].includes(k)||k.startsWith('em'),T=[];
  for(const q of BK.values()){if(skip(q.mat))continue;const m=MAT[q.mat],a=avg(m),c=m.color,ds=m.side===THREE.DoubleSide?1:0,vc=m.vertexColors&&q.mat!=='room',wet=['road','cob'].includes(q.mat)?.6:.85;
    for(let i=0;i<q.i.length;i+=3){const n=[0,0,0],C=[0,0,0];for(let k=0;k<3;k++){const v=q.i[i+k]*3;T.push(q.p[v],q.p[v+1],q.p[v+2]);for(let j=0;j<3;j++){n[j]+=q.n[v+j];C[j]+=q.c[v+j]/3}}T.push(...n,...[c.r,c.g,c.b].map((v,j)=>Math.min(.8,v*a[j]*(vc?C[j]:1)*wet)),ds)}}
  window.__T=new Float32Array(T);const Q_=window.__Q=lmQuads();window.__QF=new Float32Array(Q_.flatMap(q=>[...q.o,...q.eu,...q.ev,...q.n]));
  window.__L=new Float32Array(LIGHTS.flatMap(l=>{const k=l.i*(l.fl?(LM.baked(l)?1:.75):l.fire?1:1);return[l.p.x,l.p.y,l.p.z,...(l.fire?[l.i,0,0]:[l.col.r*k,l.col.g*k,l.col.b*k]),l.d,l.fire?.4:.14,l.fire?1:0,LM.baked(l)?1:0]}));
  const E=[];for(let x=-23;x<117;x+=1.7)for(let z=-196;z<14;z+=1.7)if(inBounds(x,z)&&supportY(x,z,groundY(x,z)+.1)<groundY(x,z)+.5)E.push(x,groundY(x,z)+1.6,z);window.__E=new Float32Array(E)}});
await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction(()=>window.__E&&document.getElementById('load').classList.contains('gone'),null,{timeout:90000});
const get=async(n,f)=>{const len=await p.evaluate(n=>window[n].byteLength,n);const out=[];for(let i=0;i<len;i+=3e6)out.push(Buffer.from(await p.evaluate(([n,i])=>{const a=new Uint8Array(window[n].buffer,i,Math.min(3e6,window[n].byteLength-i));let s='';for(let k=0;k<a.length;k+=8192)s+=String.fromCharCode(...a.subarray(k,k+8192));return btoa(s)},[n,i]),'base64'));fs.writeFileSync(D+'/'+f,Buffer.concat(out))};
await get('__T','tris.bin');await get('__QF','quads.bin');await get('__L','lights.bin');await get('__E','eyes.bin');
execFileSync(D+'/bake',['classify',D],{stdio:'inherit'});const cls=[...fs.readFileSync(D+'/cls.bin')];
const r=await p.evaluate(cls=>{const L=lmPack(window.__Q,cls);return{h:LM.h,S:LM.S,L:L.flatMap(q=>[q.id,q.x,q.y,q.w,q.h])}},cls);const th=Math.ceil(r.h/4)*4;console.log('atlas',r.S,'x',r.h,'quads',r.L.length/5);await b.close();s.close();
fs.writeFileSync(D+'/rects.bin',Buffer.from(new Int32Array([r.S,th,...r.L]).buffer));const c2=new Uint8Array(Math.ceil(cls.length/4));cls.forEach((c,i)=>c2[i>>2]|=c<<(i%4*2));
fs.writeFileSync(D+'/lmeta.json',JSON.stringify({n:cls.length,used:r.L.length/5,h:r.h,th,cls:Buffer.from(c2).toString('base64')}));
if(process.argv[3]==='plan')process.exit(0);
for(const[m,k]of[['light',SPP],['volume','256']])execFileSync(D+'/bake',[m,D,k],{stdio:'inherit'});execFileSync('python3',[R+'/tools/bake_pack.py',D,...(process.env.OUT?[process.env.OUT]:[])],{stdio:'inherit'});
