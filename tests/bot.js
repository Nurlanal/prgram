const T0=Date.now();
// tam missiya: bot düymələrlə oynayır (nav sahəsi ilə yeriyir)
await p.evaluate(()=>{window.BF=new Field();window.log=[];
 window.botRun=(sec,skill=1)=>{const dt=1/30;for(let k=0;k<sec*30;k++){if(G.mode!=='play'&&G.mode!=='cine')return G.mode;
  if(G.mode==='play'){let g=STG[G.stage].w();let it=null;
   const need=ITEMS.filter(i=>!i.got&&Math.hypot(i.x-P.p.x,i.z-P.p.z)<9&&Math.abs(i.y-P.p.y)<2.5&&((i.t==='ammo'&&['rifle','smg','shotgun'].some(w=>P.own[w]&&P.ammo[w].r<60))||(i.t==='med'&&P.ammo.med.m<2)||(G.stage===23&&!i.dyn&&armKind(i)&&left().some(l=>l[0]===armKind(i)))||(['smg','rifle','shotgun'].includes(i.t)&&!P.own[i.t]))&&BF.at!==0);
   if(need[0]&&!(window.skip||(window.skip=new Set())).has(need[0])){it=need[0];g=[it.x,it.y,it.z];it.tt=(it.tt||0)+dt;if(it.tt>12)skip.add(it)}
   const dn=M.find(m=>m.down&&m.p.distanceTo(P.p)<18);if(dn&&(dn.bt=(dn.bt||0)+dt)<25)g=[dn.p.x,dn.p.y+.3,dn.p.z];else if(!dn)M.forEach(m=>m.bt=0);
   if(!g)g=P.p.x>200?[P.p.x,1,P.p.z]:[88,1,-168];
   if(k%15===0)BF.compute(g[0],g[2],P.p.x>200?420:260);
   const d={x:0,z:0},ok=BF.dir(P.p.x,P.p.z,d);const D=Math.hypot(g[0]-P.p.x,g[2]-P.p.z);
   // nişan
   let t=null,b=16;for(const q of Z){if(q.dead)continue;const l=q.p.distanceTo(P.p);if(l<b){eyeA.set(q.p.x,q.p.y+q.T.h*.7,q.p.z);if(los(cam.position,eyeA)){b=l;t=q}}}
   let ty,tp;if(t){const h=q=>q.p.y+(q.t==='crw'?.35:q.T.h*(.78));const ex=t.p.x-P.p.x,ez=t.p.z-P.p.z;ty=Math.atan2(-ex,-ez);tp=Math.atan2(h(t)-cam.position.y,Math.hypot(ex,ez))}else if(D<2.6||!ok){ty=Math.atan2(-(g[0]-P.p.x),-(g[2]-P.p.z));tp=Math.atan2(g[1]-cam.position.y,Math.max(.3,D))}else{ty=Math.atan2(-d.x,-d.z);tp=0}
   let e=((ty-P.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;P.yaw+=clamp(e,-.2,.2)*skill;P.pit+=clamp(tp-P.pit,-.15,.15);
   const mvx=ok&&D>1.2?d.x:(D>1.2?(g[0]-P.p.x)/D:0),mvz=ok&&D>1.2?d.z:(D>1.2?(g[2]-P.p.z)/D:0),c=Math.cos(P.yaw),s=Math.sin(P.yaw);const pp=window.pp||(window.pp={x:0,z:0,t:0});if(Math.hypot(pp.x-P.p.x,pp.z-P.p.z)>4){pp.x=P.p.x;pp.z=P.p.z;pp.t=0}else pp.t+=dt;const slow=t&&b<7&&pp.t<9?0:1;
   I.mx=(mvx*c-mvz*s)*slow;I.mz=(mvx*s+mvz*c)*slow;I.sprint=!t;
   const best=['rifle','smg','shotgun','pistol'].find(w=>P.own[w]&&P.ammo[w].m+P.ammo[w].r>0);
   if(P.hp<45&&P.ammo.med.m>0&&(!t||b>7)&&P.own.med){if(P.w!=='med'&&P.sw<0)equip('med');I.fire=P.w==='med'}else{if(P.w==='med'&&P.sw<0&&P.use<=0)equip(best);else if(P.w!==best&&P.sw<0&&!P.down&&P.w!=='med')equip(best);
    I.fire=!!t&&Math.abs(e)<.12&&P.w!=='med'&&(WP[P.w].auto||k%5<2);I.fireP=I.fire;if(!t&&P.ammo[P.w].m<WP[P.w].mag*.5)reload()}
   I.int=!!interactables()&&!t;}
  const st=G.stage;tick(dt);scene.updateMatrixWorld();if(G.stage!==st)log.push('stage '+G.stage+' t='+G.time.toFixed(0)+' hp='+P.hp.toFixed(0));if(k%600===0)log.push([G.time.toFixed(0),'s'+G.stage,P.p.x.toFixed(1),P.p.z.toFixed(1),'hp',P.hp.toFixed(0),'z',liveZ(),'k',G.kills,'dda',DDA.k.toFixed(2),P.w,P.ammo[P.w].m,P.ammo[P.w].r,'m',M.map(m=>m.down?'X':m.hp|0).join('/')].join(' '))}return G.mode};
 startAt(window.__s||0)});
for(let i=0;i<30;i++){const r=await p.evaluate(()=>botRun(20));if(r!=='play'&&r!=='cine'){break}if(Date.now()-T0>70000)break;if(await p.evaluate(()=>{if(window.lS!==G.stage){window.lS=G.stage;window.lT=G.time}return G.time-window.lT>230})){console.log('İLİŞDİ');break}}
console.log(await p.evaluate(()=>log.join('\n')+'\nEND '+G.mode+' '+G.stage+' t='+G.time.toFixed(0)+' ev='+JSON.stringify(G.ev)+' kills '+G.kills+' acc '+(G.hits/G.shots).toFixed(2)+' downs '+P.downs));
