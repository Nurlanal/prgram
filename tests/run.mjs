// node run.mjs script.js  — script body gets (p, snap)
import {createRequire} from 'module';import http from 'http';import fs from 'fs';
const {chromium,devices}=createRequire('/')('playwright');const D=new URL('.',import.meta.url).pathname;
const s=http.createServer((q,r)=>{fs.readFile(D+'../'+(process.env.HTML||'index.html'),(e,d)=>{r.writeHead(200,{'content-type':'text/html'});r.end(d)})}).listen(0);
const o=JSON.parse(process.argv[3]||'{}');const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext(o.dev?{...devices[o.dev],...(o.vp?{viewport:o.vp}:{})}:{viewport:{width:o.w||960,height:o.h||540}});const p=await ctx.newPage();
let n=0;p.on('console',m=>{if(n++<25&&m.type()!=='log'||m.type()==='log')console.log('['+m.type()+']',m.text().slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));
await p.addInitScript(q=>{window.__test=true;window.__noloop=true;try{localStorage.setItem('sm-set',JSON.stringify({q}))}catch(e){}},o.q||'med');
const t0=Date.now();await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction(()=>document.getElementById('load').classList.contains('gone')||/açılmadı/.test(document.getElementById('ldt').textContent),null,{timeout:100000});console.log('boot',Date.now()-t0,'ms',await p.evaluate(()=>document.getElementById('ldt').textContent));
const snap=async(name)=>{const png=await p.screenshot({path:D+name+'.png'});};
await p.evaluate(()=>{const T_=tick;window.step=(s,dt=1/30)=>{const n=Math.round(s/dt);for(let i=0;i<n;i++){T_(dt);scene.updateMatrixWorld()}};window.look=(x,z,yaw,pit=0,y)=>{P.p.set(x,y??groundY(x,z),z);P.yaw=yaw;P.pit=pit}});
const f=new (Object.getPrototypeOf(async()=>{}).constructor)('p','snap',fs.readFileSync(process.argv[2],'utf8'));try{await f(p,snap)}catch(e){console.log('FAIL',e.message.slice(0,900))}
await b.close();s.close();process.exit(0);
