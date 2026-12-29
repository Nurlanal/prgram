const cdp=await p.context().newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});
const c=async id=>{const b=await p.locator('#'+id).boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
await p.locator('#menu [data-a=start]').tap();await p.evaluate(()=>{step(1);draw(.03)});
const S=()=>p.evaluate(()=>JSON.stringify({mode:G.mode,mx:+I.mx.toFixed(2),mz:+I.mz.toFixed(2),fire:I.fire,aim:I.aim,cr:I.crouch,sp:I.sprint,yaw:+P.yaw.toFixed(3),x:+P.p.x.toFixed(2),z:+P.p.z.toFixed(2),ammo:P.ammo.pistol.m,flash:P.flash}));
console.log('start',await S());const F=await c('bFi');
await T('touchStart',[[120,300,1]]);await T('touchMove',[[120,240,1]]);await T('touchStart',[[120,240,1],[600,150,2]]);await T('touchMove',[[120,240,1],[560,150,2]]);
await T('touchStart',[[120,240,1],[560,150,2],[F[0],F[1],3]]);await p.evaluate(()=>step(.1));console.log('3 fingers',await S());await p.evaluate(()=>{step(.4);draw(.03)});await snap('to1');
await T('touchEnd',[]);console.log('up',await S());
for(const id of['bAi','bCr','bFl','bSp','bRe','bJu','bWe']){const q=await c(id);await T('touchStart',[[q[0],q[1],1]]);await T('touchEnd',[]);const s=await S();const ex=await p.evaluate(()=>[P.rl>=0,I.jump,P.next]);await p.evaluate(()=>step(.7));console.log(id,s,ex.join())}
await p.evaluate(()=>{look(2.2,8.2,-1.57,-.4);step(.1);draw(.03)});await snap('to2');console.log('own',await p.evaluate(()=>Object.keys(P.own).join()));const q=await c('bIn');await T('touchStart',[[q[0],q[1],1]]);await p.evaluate(()=>step(.2));await T('touchEnd',[]);console.log('own',await p.evaluate(()=>Object.keys(P.own).join()));
await p.evaluate(()=>{startAt(4);G.ev.radio=50;P.hp=30;M[1].down=true;for(let i=0;i<9;i++)director.spawn('n');step(1.2);draw(.03)});await snap('to3');
const u=await c('bPa');await T('touchStart',[[u[0],u[1],1]]);await T('touchEnd',[]);console.log(await S());
