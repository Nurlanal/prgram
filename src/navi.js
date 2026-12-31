// =====================================================================
//  NAVİQASİYA: tapşırıq yerinə qədər real yol (keçid toru üzrə), mini və böyük xəritədə
//  Sahə hədəfdən oyunçuya doğru kadrlara bölünərək hesablanır ki, oyun donmasın
// =====================================================================
const NVG={F:null,it:null,g:null,walk:null,ok:0,pts:[],d:0,turn:0,n:0,re:0,ms:1.6};
function*navFlood(F,x,z,y){const{walk,cost,w}=NAV,D=F.d;D.fill(65535);let s=navI(x,z,y);if(s<0)return 0;if(!walk[s]){let b=-1,bd=999;for(let a=-8;a<=8;a++)for(let c=-8;c<=8;c++){const j=s+a*w+c;if(walk[j]&&a*a+c*c<bd){bd=a*a+c*c;b=j}}if(b<0)return 0;s=b}
  const Bq=F.q,N=F.n;N.fill(0);D[s]=0;Bq[0][N[0]++]=s;let left=1,stop=65000;const nb=[1,-1,w,-w,w+1,w-1,-w+1,-w-1],ndx=[1,-1,0,0,1,-1,1,-1],ndz=[0,0,1,-1,1,1,-1,-1];
  for(let dist=0;left>0&&dist<stop;dist++){const b=dist&31,L=Bq[b];for(let m=0;m<N[b];m++){const i=L[m];left--;if(D[i]!==dist)continue;const lk=walk[i]===2;for(let k=0;k<8;k++){const j=lk?nvN(i,ndx[k],ndz[k]):i+nb[k];if(!walk[j])continue;if(k>3){const dz=nb[k]>0?w:-w,dx=nb[k]-dz;if(!walk[i+dx]||!walk[i+dz])continue}const nd=dist+(k>3?7:5)+cost[j]*2;if(nd<D[j]){D[j]=nd;const t=nd&31;if(N[t]<16384){Bq[t][N[t]++]=j;left++}}}}N[b]=0;
    if(!(dist&7)){if(stop===65000){const c=navNear(F);if(c>=0&&D[c]<=dist)stop=Math.min(64000,dist+350)}yield 1}}
  return 1}
// oyunçunun xanası; maşında və ya əşyaya söykənəndə ən yaxın açıq xana
function navNear(F){const s=navI(P.p.x,P.p.z,P.p.y),w=NAV.w;if(s<0)return-1;if(NAV.walk[s]&&F.d[s]<65535)return s;let b=-1,bd=99;for(let a=-6;a<=6;a++)for(let c=-6;c<=6;c++){const j=s+a*w+c;if(NAV.walk[j]&&F.d[j]<65535&&a*a+c*c<bd){bd=a*a+c*c;b=j}}return b}
function navOff(){NVG.g=NVG.it=null;NVG.ok=0;NVG.pts=[];NVG.d=0}
function navTrace(){const F=NVG.F,D=F.d,w=NAV.w;let i=navNear(F);if(i<0||D[i]>=65535)return false;const X=[P.p.x],Z_=[P.p.z];
  for(let n=0;n<9000&&D[i]>0;n++){let b=D[i],bi=-1;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){if(!a&&!c)continue;const j=nvN(i,c,a);if(!j||!NAV.walk[j]||a&&c&&(!NAV.walk[i+a*w]||!NAV.walk[i+c]))continue;if(D[j]<b){b=D[j];bi=j}}if(bi<0)break;i=bi;X.push(nvX(i));Z_.push(nvZ(i))}
  // pilləli xana yolunu hamarla, hər üçüncü nöqtəni saxla
  const n=X.length,q=[],R=5;for(let k=0;k<n;k+=k<60?2:3){let a=0,b=0,c=0;const r=Math.min(R,k,n-1-k);for(let m=-r;m<=r;m++){a+=X[k+m];b+=Z_[k+m];c++}q.push(a/c,b/c)}q.push(X[n-1],Z_[n-1]);NVG.pts=q;NVG.d=0;for(let k=2;k<q.length;k+=2)NVG.d+=Math.hypot(q[k]-q[k-2],q[k+1]-q[k-1]);
  // növbəti dönüş: oyunçunun baxışı ilə yolun istiqaməti
  let t=0,l=0;const h0=-P.yaw,an=(a,b)=>Math.atan2(a,-b),df=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));const at=m=>{let s=0;for(let k=2;k<q.length;k+=2){s+=Math.hypot(q[k]-q[k-2],q[k+1]-q[k-1]);if(s>=m)return[q[k],q[k+1]]}return[q[q.length-2],q[q.length-1]]};
  const a=at(5),h1=an(a[0]-P.p.x,a[1]-P.p.z),s0=df(h1,h0);if(Math.abs(s0)>.7)t=s0;else for(l=8;l<=32&&!t;l+=6){const e=at(l),f=at(l+6),s=df(an(f[0]-e[0],f[1]-e[1]),h1);if(Math.abs(s)>.7)t=clamp(s,-1.5,1.5)}
  NVG.turn=Math.abs(t)>2.3?3:t>.7?1:t<-.7?-1:0;return true}
function navUpd(){if(G.mode!=='play')return;const w=G.stage>=0?STG[G.stage].w():null;if(!w||P.down){if(NVG.g)navOff();return}
  if(NVG.walk!==NAV.walk){navOff();NVG.walk=NAV.walk;if(!NVG.F||NVG.F.d.length<NAV.w*NAV.h)NVG.F=new Field()}
  const y=w[1]-1.2,g=NVG.g,now=G.time,mv=g?Math.hypot(g[0]-w[0],g[1]-w[2])+(Math.abs(g[2]-y)>2.4?9:0):99;
  // yeni hədəf dərhal, tərpənən hədəf (boss, qutu) ən çox 2 saniyədən bir yenidən hesablanır
  if(!g||mv>25||mv>3&&now>NVG.re||!NVG.it&&now>NVG.re&&!NVG.ok){NVG.it=null;NVG.it=navFlood(NVG.F,w[0],w[2],y);if(!g||mv>25){NVG.ok=0;NVG.pts=[]}NVG.g=[w[0],w[2],y];NVG.re=now+2}
  if(NVG.it){const t=performance.now();do{const r=NVG.it.next();if(r.done){NVG.it=null;NVG.ok=r.value&&navNear(NVG.F)>=0?1:0;if(!NVG.ok){NVG.pts=[];NVG.re=now+8}NVG.n=99;break}}while(performance.now()-t<NVG.ms)}
  if(NVG.ok&&!NVG.it&&++NVG.n>9){NVG.n=0;if(!navTrace()){NVG.ok=0;NVG.pts=[];NVG.re=now}}}
const navTxt=d=>d<1000?Math.round(d/5)*5+' m':(d/1000).toFixed(2).replace('.',',')+' km';
function navDraw(g,to,u,big){const q=NVG.pts;if(q.length<4||NVG.d<4)return;g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(...to(q[0],q[1]));if(!big)g.moveTo(...to(P.p.x,P.p.z));for(let k=2;k<q.length;k+=2)g.lineTo(...to(q[k],q[k+1]));
  g.strokeStyle='rgba(20,4,40,.85)';g.lineWidth=(big?5.6:6.6)*u;g.stroke();g.strokeStyle='#a94dff';g.lineWidth=(big?3.4:4.2)*u;g.stroke()}
// mini-xəritənin altı: dönüş oxu və qalan yol
function navBar(g,W,H,u){if(NVG.pts.length<4||NVG.d<4)return;const h=15*u,y=H-h/2,x=W*.07+11*u;g.fillStyle='rgba(6,8,11,.78)';g.fillRect(0,H-h,W,h);g.save();g.translate(x,y);g.scale(u,u);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=2;g.lineJoin=g.lineCap='round';const t=NVG.turn;g.beginPath();
  if(t===0){g.moveTo(0,5);g.lineTo(0,-1);g.stroke();g.beginPath();g.moveTo(-4,-.5);g.lineTo(0,-5.500);g.lineTo(4,-.5)}else if(t===3){g.moveTo(4,5);g.lineTo(4,-1);g.arc(1,-1.500,3,0,Math.PI,true);g.lineTo(-2,1);g.stroke();g.beginPath();g.moveTo(-5.500,.5);g.lineTo(-2,5);g.lineTo(1.500,.5)}
  else{g.scale(t,1);g.moveTo(-4,5);g.lineTo(-4,-1);g.lineTo(2,-1);g.stroke();g.beginPath();g.moveTo(1.500,-5);g.lineTo(6.500,-1);g.lineTo(1.500,3)}g.closePath();g.fill();g.restore();
  g.font=`700 ${12*u}px ${MNM.f}`;g.textAlign='right';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(navTxt(NVG.d),W-6*u,y+.6*u)}
