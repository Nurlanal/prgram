// yoldaşlar metroya, stansiyaya və həyətə özləri gəlir; bütün nöqtələr bir-birinə bağlıdır
const ok=(n,c,x='')=>console.log((c?'OK  ':'XƏTA')+' '+n+(x!==''?' · '+x:''));
await p.evaluate(()=>{pause=()=>{};window.quiet=()=>{while(Z.length)recycle(Z[0],0);director.q=0;P.hp=100;for(const m of M)m.hp=100};
 window.go=(s,st)=>{startAt(20);G.save={own:{...P.own,rifle:1},ammo:JSON.parse(JSON.stringify(P.ammo)),w:'rifle',it:ITEMS.map(()=>false),st,sh:shSnap(),res:[],clk:19};startAt(s);step(.1);quiet()};
 // oyunçu yolu axın sahəsi ilə gedir, yoldaşlar arxasınca
 window.walk=(x,z,y,max)=>{const F=new Field();F.compute(x,z,2000,y);const d=V3();let t=0,w=0;const o=mateWarp;mateWarp=function(...a){w++;return o(...a)};while(Math.hypot(P.p.x-x,P.p.z-z)>1.2&&t<max){if(F.dir(P.p.x,P.p.z,d,P.p.y)){P.p.x+=d.x*4.2/30;P.p.z+=d.z*4.2/30;P.yaw=Math.atan2(-d.x,-d.z)}step(1/30);quiet();t+=1/30}step(4);quiet();mateWarp=o;return[t.toFixed(0),P.p.x.toFixed(1),P.p.z.toFixed(1),P.p.y.toFixed(1),'yoldaş:'+M.map(m=>m.p.distanceTo(P.p).toFixed(1)).join('/'),'köçürmə:'+w]}});
for(const[n,s,st,x,z,y,m]of[['anbar → metro generatoru',24,{key:1,gate:1},41.6,-113.6,-4.2,60],['generator → stansiya',24,{key:1,gate:1,gate2:1,gen:26,k:0},0,-105,-6,90],['metro → helikopter meydançası',25,{key:1,gate:1},80,-150,0,60]]){
 const r=await p.evaluate(([s,st,x,z,y,m])=>{go(s,st);if(st.gate2){look(41.6,-113.6,0,0,-4.2);M.forEach((q,i)=>q.p.set(41.5,-4.2,-115-i))}return walk(x,z,y,m)},[s,st,x,z,y,m]);
 ok(n,Math.hypot(r[1]-x,r[2]-z)<1.5&&r[4].slice(7).split('/').every(d=>+d<9),r.join(' | '))}
