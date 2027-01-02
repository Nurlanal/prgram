// Dirənişin silah effekti teksturalarını (odluq alovu, tüstü, dekallar) PNG kimi çıxarır: node fxtex.mjs <direnis> <çıxış>
import {createRequire} from 'module';import http from 'http';import fs from 'fs';
const {chromium}=createRequire('/')('playwright');const [,,SRC,OUT]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const s=http.createServer((q,r)=>fs.readFile(SRC+'/index.html',(e,d)=>{r.writeHead(200,{'content-type':'text/html'});r.end(d)})).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:480,height:270}});await p.goto('http://127.0.0.1:'+s.address().port+'/');
await p.waitForFunction(()=>{try{return G&&G.mode==='menu'}catch(e){return false}},null,{timeout:150000});
const r=await p.evaluate(()=>{const o={};const go=(n,t)=>{if(!t||!t.image)return;const i=t.image,w=i.width,h=i.height;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(i.data){const d=x.createImageData(w,h);d.data.set(i.data);x.putImageData(d,0,0)}else x.drawImage(i,0,0);o[n]=c.toDataURL()};
 const seen=new Set();const walk=(n,v,d)=>{if(!v||typeof v!=='object'||seen.has(v)||d>3)return;seen.add(v);if(v.isTexture){go(n,v);return}if(v.uniforms)for(const k in v.uniforms)walk(n+'_'+k,v.uniforms[k].value,d+1);if(v.isMaterial){walk(n+'_map',v.map,d+1);walk(n+'_nrm',v.normalMap,d+1);return}if(v.material)walk(n,v.material,d+1);if(d<2&&!v.isObject3D&&!ArrayBuffer.isView(v))for(const k of Object.keys(v).slice(0,60))walk(n+'_'+k,v[k],d+1)};walk('FX',FX,0);return o});
for(const k in r){fs.writeFileSync(OUT+'/'+k+'.png',Buffer.from(r[k].split(',')[1],'base64'));console.log(k)}
await b.close();s.close();
