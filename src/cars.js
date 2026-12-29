// =====================================================================
//  AVTOMOBİLLƏR: kuzov + salon qəfəsi + şüşə + içlik + optika + təkər
//  x — uzunluq (öndən arxaya), y — hündürlük, z — en
// =====================================================================
const CARS={
  lada:{L:4.1,W:1.62,belt:.87,sill:.25,hood:[[-2.05,.80],[-1.2,.855],[-.95,.868]],deck:[[1.2,.885],[1.9,.865],[2.05,.85]],A:[-.98,-.40],C:[1.30,.82],yr:1.37,wr:.575,crown:.045,wh:[-1.27,1.17],r:.295,round:.015,bow:.07,cells:[[0,.475,1],[.475,.86,1],[.86,1,0]],trim:'chrome',lamp:'lada',doors:[-.93,.13,1.0]},
  opel:{L:4.05,W:1.70,belt:.90,sill:.23,hood:[[-2.02,.66],[-1.6,.79],[-1.2,.87],[-.95,.905]],deck:[[1.8,.93],[1.95,.90],[2.02,.86]],A:[-1.04,-.17],C:[1.86,1.40],yr:1.38,wr:.585,crown:.05,wh:[-1.25,1.25],r:.31,round:.075,bow:.12,cells:[[0,.42,1],[.42,.745,1],[.745,1,0]],trim:'black',lamp:'opel',doors:[-.92,.17,1.02]},
  opelS:{L:4.45,W:1.72,belt:.90,sill:.23,hood:[[-2.22,.66],[-1.8,.79],[-1.3,.87],[-1.0,.905]],deck:[[1.5,.965],[2.1,.955],[2.22,.90]],A:[-1.10,-.25],C:[1.66,1.02],yr:1.375,wr:.58,crown:.05,wh:[-1.35,1.32],r:.31,round:.08,bow:.12,cells:[[0,.43,1],[.43,.78,1],[.78,1,0]],trim:'black',lamp:'opel',doors:[-.95,.14,1.02]},
  van:{L:5.2,W:1.95,belt:1.22,sill:.32,hood:[[-2.6,.92],[-2.3,1.08],[-1.9,1.20]],deck:[[2.5,1.22],[2.6,1.22]],A:[-1.98,-1.28],C:[2.59,2.50],yr:2.14,wr:.86,crown:.07,wh:[-1.7,1.6],r:.35,round:.035,bow:.12,cells:[[0,.215,1],[.215,.42,0],[.42,1,0]],trim:'black',lamp:'opel',doors:[-1.75,-.88],van:1},
  bus:{L:10.4,W:2.45,belt:1.25,sill:.38,hood:[[-5.2,1.22],[-5.12,1.24]],deck:[[5.1,1.24],[5.2,1.22]],A:[-5.17,-4.98],C:[5.17,5.06],yr:2.82,wr:1.13,crown:.10,wh:[-3.3,2.9],r:.48,round:.03,bow:.10,cells:[0,1,2,3,4,5,6].map(i=>[i/7,(i+1)/7,1]),trim:'black',lamp:'opel',doors:[-4.75,-3.95],bus:1}};
const kfC=(a,x)=>{if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<=a[i][0])return lerp(a[i-1][1],a[i][1],(x-a[i-1][0])/(a[i][0]-a[i-1][0]));return a[a.length-1][1]};
const CARG={};
function carGeo(type){if(CARG[type])return CARG[type];const c=CARS[type],F=c.L/2,hw=c.W/2,G={};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  // üçbucaq: üz istiqaməti ref nöqtəsindən kənara (inv olduqda içəri) çevrilir
  const tri=(m,a,b,d,ref,inv,U)=>{let n=crs(sub(b,a),sub(d,a));if(dt(n,n)<1e-13)return;const ce=[(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3,(a[2]+b[2]+d[2])/3],q=ref||[clamp(ce[0],-F+.45,F-.45),.72,0];const fl=(dt(n,sub(ce,q))<0)!==!!inv,o=(G[m]||=[]),L=Math.sqrt(dt(n,n)),top=Math.abs(n[1])/L>.72;const v=fl?[a,d,b]:[a,b,d],uu=U&&(fl?[U[0],U[2],U[1]]:U);v.forEach((p,i)=>o.push(p[0],p[1],p[2],...(uu?uu[i]:top?[p[0],p[2]+10]:[p[0]+p[2]*.7,p[1]])))};
  const qd=(m,a,b,d,e,ref,inv,U)=>{tri(m,a,b,d,ref,inv,U&&[U[0],U[1],U[2]]);tri(m,a,d,e,ref,inv,U&&[U[0],U[2],U[3]])};
  // ---- aşağı kuzov
  const side=(x,y)=>{const e=Math.min(1,Math.abs(x)/F),pl=1-.05*Math.pow(e,6)-c.round*Math.pow(e,3),t=(y-c.sill)/(c.belt-c.sill);const lo=clamp(1-t/.42),hi=clamp((t-.55)/.45);let z=hw*pl*(1-.055*lo*lo-.018*hi*hi);z-=.012*sstep(.80,.845,t);if(!c.van&&!c.bus)z-=.010*sstep(.30,.26,t);return z};
  const R=c.r+.06,xb0=c.A[0]+.10,xb1=c.C[0]-.10,rr=.05+c.round*.7;const xs=[];
  const put=x=>xs.push(+x.toFixed(4));const nx=c.bus?22:15;for(let i=0;i<=nx;i++)put(-F+c.L*i/nx);for(const d of[0,.008,.03,.075])put(-F+d),put(F-d);for(const w of c.wh)for(let k=-6;k<=6;k++)put(w+R*Math.sin(k/6*Math.PI/2));for(const w of c.wh)put(w-R-.002),put(w+R+.002);
  const X=[...new Set(xs)].filter(x=>Math.abs(x)<=F+1e-6).sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.0015);
  const RW=[0,.06,.24,.48,.70,.79,.85,1];
  const sec=(x,solid)=>{const di=F-Math.abs(x),ins=di<rr?rr-Math.sqrt(Math.max(0,rr*rr-(rr-di)**2)):0;let yT=(solid?(x<0?kfC(c.hood,x):kfC(c.deck,x)):c.belt)-(solid?.022:0)-ins*.55,yb=c.sill+ins*.35;for(const w of c.wh){const dx=x-w;if(Math.abs(dx)<R)yb=Math.max(yb,c.r+Math.sqrt(R*R-dx*dx))}yb=Math.min(yb,yT-.05);
    const S=RW.map(f=>{const y=lerp(yb,yT,f);return[x,y,Math.max(.05,side(x,y)-ins)]}),zE=S[7][2];
    if(solid)for(const[q,h]of[[.012,.012],[.035,.020]])S.push([x,yT+h,zE-q]);else for(const q of[.012,.05])S.push([x,yT+.006,zE-q]);
    for(const f of[.72,.38,0])S.push(solid?[x,yT+.020+.024*(1-f*f*1.1),(zE-.035)*f]:S[9]);return S};
  const strip=(xa,xz,solid)=>{const l=[xa,...X.filter(x=>x>xa+.004&&x<xz-.004),xz].map(x=>sec(x,solid));for(let i=0;i<l.length-1;i++)for(let k=0;k<l[0].length-1;k++)for(const s of[1,-1]){const m=p=>[p[0],p[1],p[2]*s];qd('car',m(l[i][k]),m(l[i+1][k]),m(l[i+1][k+1]),m(l[i][k+1]))}return l};
  const fr=strip(-F,xb0,1);strip(xb0,xb1,0);const bk=strip(xb1,F,1);
  for(const S of[fr[0],bk[bk.length-1]])for(let k=0;k<S.length-1;k++){const a=S[k],b=S[k+1];qd('car',a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}
  // dib və təkər yuvaları
  qd('carK',[-F+.1,c.sill+.03,-hw*.9],[F-.1,c.sill+.03,-hw*.9],[F-.1,c.sill+.03,hw*.9],[-F+.1,c.sill+.03,hw*.9],[0,.9,0]);
  for(const w of c.wh)for(const s of[1,-1]){const N=12,P=(k,r,z)=>[w+Math.cos(k/N*Math.PI)*r,c.r+Math.sin(k/N*Math.PI)*r,z*s];
    for(let k=0;k<N;k++){const z=k=>{const p=P(k,R,1);return side(p[0],Math.min(p[1],c.belt))},za=z(k),zb=z(k+1),cr=[w,c.r,s*(hw-.15)];
      qd('carK',P(k,R,za-.01),P(k+1,R,zb-.01),P(k+1,R,hw-.34),P(k,R,hw-.34),cr,1);tri('carK',P(k,R,hw-.34),P(k+1,R,hw-.34),[w,c.r,s*(hw-.34)],[w,c.r,0]);
      // arxın qabarıq kənarı
      const o=c.bus?.006:.014,l=c.trim==='chrome'?.030:.045;qd('car',P(k,R-.006,za+o),P(k+1,R-.006,zb+o),P(k+1,R+l*.6,zb+o*.8),P(k,R+l*.6,za+o*.8),[w,c.r,0]);qd('car',P(k,R+l*.6,za+o*.8),P(k+1,R+l*.6,zb+o*.8),P(k+1,R+l,zb-.004),P(k,R+l,za-.004),[w,c.r,0]);qd('carK',P(k,R-.006,za+o),P(k+1,R-.006,zb+o),P(k+1,R-.006,zb-.04),P(k,R-.006,za-.04),cr,1)}}
  // ---- salon qəfəsi: yan, ön, arxa səthlər eyni künclərdə birləşir
  const yb=c.belt+.004,bul=t=>.030*Math.sin(Math.PI*t)*(c.van||c.bus?1.3:1),zb=x=>side(x,c.belt)-.035,zr=s=>c.wr*(1-.035*(2*s-1)**2);
  const SD=(s,t)=>{const x0=lerp(c.A[0],c.C[0],s);return[lerp(x0,lerp(c.A[1],c.C[1],s),t),lerp(yb,c.yr,t),lerp(zb(x0),zr(s),t)+bul(t)]};
  const EN=(f)=>(s,t)=>{const K=f?SD(0,t):SD(1,t),b=(f?-1:1)*c.bow*(f?1:.6)*lerp(1,.55,t),q=s*2-1;return[K[0]+b*(1-q*q),K[1],K[2]*q]};
  const mid=[(c.A[0]+c.C[0])/2,c.belt+.15,0];const uvp=(s,t)=>[s,t];
  // hücrə: xarici sərhəd ilə yumru künclü pəncərə arasında çərçivə, rezin, içəri salınmış şüşə
  const cell=(sf,s0,s1,t0,t1,win,mg,flip)=>{const at=(s,t,o=0)=>{let p=sf(s,t);if(o){const h=.004,a=sub(sf(Math.min(1,s+h),t),sf(Math.max(0,s-h),t)),b=sub(sf(s,Math.min(1,t+h)),sf(s,Math.max(0,t-h)));let n=crs(a,b);const l=Math.sqrt(dt(n,n))||1;n=n.map(v=>v/l);if(dt(n,sub(p,mid))<0)n=n.map(v=>-v);p=p.map((v,i)=>v+n[i]*o)}return flip?[p[0],p[1],-p[2]]:p};
    if(!win){const N=Math.max(3,Math.ceil((s1-s0)*c.L/.3)),M=6;for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=lerp(s0,s1,i/N),b=lerp(s0,s1,(i+1)/N),d=lerp(t0,t1,j/M),e=lerp(t0,t1,(j+1)/M);qd('car',at(a,d),at(b,d),at(b,e),at(a,e),mid)}return}
    const sm=(s0+s1)/2,tm=(t0+t1)/2,W=Math.hypot(...sub(sf(s1,tm),sf(s0,tm))),H=Math.hypot(...sub(sf(sm,t1),sf(sm,t0)));const O=[],I=[],J=[],N=5,r=.055;
    const w0=mg[0]/W,w1=1-mg[1]/W,h0=mg[2]/H,h1=1-mg[3]/H,rs=Math.min(r/W,(w1-w0)*.45),rt=Math.min(r/H,(h1-h0)*.45);const add=(u,v,uu,vv,nu,nv)=>{O.push([uu,vv]);I.push([u,v]);J.push([u-nu*.014/W,v-nv*.014/H])};
    // 4 tərəf + yumru künclər, saat əqrəbinin əksinə
    const sd=[[w0,h0,w1,h0,0,-1],[w1,h0,w1,h1,1,0],[w1,h1,w0,h1,0,1],[w0,h1,w0,h0,-1,0]];sd.forEach(([a,b,d,e,nx,ny],k)=>{const dx=Math.sign(d-a),dy=Math.sign(e-b),A=[a+dx*rs,b+dy*rt],B=[d-dx*rs,e-dy*rt];for(let i=0;i<=N;i++){const f=i/N,u=lerp(A[0],B[0],f),v=lerp(A[1],B[1],f);const ou=nx?(nx>0?1:0):f,ov=ny?(ny>0?1:0):f;add(u,v,nx?ou:dx>0?f:1-f,ny?ov:dy>0?f:1-f,nx,ny)}
      const nx2=dx,ny2=dy;for(let i=1;i<3;i++){const g=i/3*Math.PI/2,ca=Math.cos(g),sa=Math.sin(g);add(B[0]+(nx*ca+nx2*sa)*rs-nx*rs,B[1]+(ny*ca+ny2*sa)*rt-ny*rt,(k===0||k===1)?1:0,(k===1||k===2)?1:0,nx*ca+nx2*sa,ny*ca+ny2*sa)}});
    const P=(q,o)=>at(lerp(s0,s1,clamp(q[0])),lerp(t0,t1,clamp(q[1])),o),n=O.length;for(let i=0;i<n;i++){const j=(i+1)%n;qd('car',P(O[i]),P(O[j]),P(I[j]),P(I[i]),mid);qd('carK',P(I[i],.003),P(I[j],.003),P(J[j],-.006),P(J[i],-.006),mid)}
    // şüşə: əyri səthə uyğun kiçik tor
    const wm=win===2?'carG':'carG',NU=win===2?8:2,NV=3,g=(a,b)=>[lerp(w0,w1,a),lerp(h0,h1,b)];for(let i=0;i<NU;i++)for(let k=0;k<NV;k++){const u=[[i/NU,k/NV],[(i+1)/NU,k/NV],[(i+1)/NU,(k+1)/NV],[i/NU,(k+1)/NV]];qd(wm,...u.map(q=>P(g(...q),-.007)),mid,0,u);if(win===2)qd('carX',...u.map(q=>P(g(...q),-.003)),mid,0,u)}};
  const big=c.van||c.bus,pm=c.bus?.07:.035;for(const f of[0,1])for(const[a,b,w]of c.cells){const first=a===0,last=b>.999||c.cells.some(q=>q[0]===b&&!q[2]);cell(SD,a,b,0,1,w,[first?.075:pm,last?.055:pm,big?.05:.014,big?.16:.055],f)}
  cell(EN(1),0,1,0,1,2,[.05,.05,.02,big?.12:.05],0);cell(EN(0),0,1,0,1,c.van?0:1,[.07,.07,.05,big?.2:.06],0);
  // dam
  {const NU=10,NV=10,f=EN(1),b=EN(0),P=(a,v)=>{const p=f(v,1),q=b(v,1),k=2*v-1,e=2*a-1,x=lerp(p[0],q[0],a);return[x,c.yr+c.crown*(1-Math.pow(Math.abs(k),3.2))*(1-.8*Math.pow(Math.abs(e),5))*(1-Math.pow(Math.abs(e),14)),k*(zr(a)+0)]};const ez=[0,.03,.09,.2,.35,.5,.65,.8,.91,.97,1],ex=[0,.015,.05,.13,.28,.5,.72,.87,.95,.985,1];for(let i=0;i<NU;i++)for(let k=0;k<NV;k++)qd('car',P(ex[i],ez[k]),P(ex[i+1],ez[k]),P(ex[i+1],ez[k+1]),P(ex[i],ez[k+1]),mid)}
  // ---- aralıqlar və haşiyələr: səth boyu lent
  const band=(m,pts,w,n,o)=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=sub(b,a);let q=crs(d,n);const l=Math.sqrt(dt(q,q))||1;q=q.map(v=>v/l*w/2);const L=n.map(v=>v*o),p=(v,s)=>[v[0]+q[0]*s+L[0],v[1]+q[1]*s+L[1],v[2]+q[2]*s+L[2]];qd(m,p(a,-1),p(b,-1),p(b,1),p(a,1),[a[0]-n[0],a[1]-n[1],a[2]-n[2]])}};
  const sp=(x,y,s)=>[x,y,side(x,y)*s];
  for(const s of[1,-1]){const n=[0,.05,s];const ln=(m,x0,y0,x1,y1,w,o=.002,N=8)=>band(m,Array.from({length:N+1},(_,i)=>sp(lerp(x0,x1,i/N),lerp(y0,y1,i/N),s)),w,n,o);
    const ys=c.sill+.065;c.doors.forEach((x,i)=>{const last=i===c.doors.length-1&&!big;const wb=c.wh[1]-R-.05;if(last&&x>wb){ln('carD',x,c.belt,x,c.r+R+.09,.008);ln('carD',x,c.r+R+.09,wb,c.r+.12,.008);ln('carD',wb,c.r+.12,wb,ys,.008);ln('carD',c.doors[0],ys,wb,ys,.008,.002,12)}else ln('carD',x,c.belt,x,ys,.008)});if(big)ln('carD',c.doors[0],ys,c.doors[1],ys,.008);
    // qapı qolları
    const hs=big?[c.doors[1]-.14]:[c.doors[1]-.13,c.doors[2]-.12];for(const x of hs){const y=c.belt-.085;ln('carD',x-.055,y,x+.055,y,.034,.002,2);ln(c.trim==='chrome'?'chrome':'carK',x-.05,y+.004,x+.05,y+.004,.018,.022,2);ln('carK',x-.052,y-.008,x+.052,y-.008,.006,.012,2)}
    // qoruyucu zolaq, eşik, kəmər xətti
    const my=lerp(c.sill,c.belt,big?.45:.50);const segs=[[-F+.12,c.wh[0]-R-.05],[c.wh[0]+R+.05,c.wh[1]-R-.05],[c.wh[1]+R+.05,F-.12]];for(const[a,b]of segs)if(b-a>.1){ln('carK',a,my,b,my,big?.09:.045,.011,10);ln('carK',a,my+.022,b,my+.022,.012,.006,10)}
    ln('carK',segs[1][0],c.sill+.03,segs[1][1],c.sill+.03,.06,.004,10);ln(c.trim==='chrome'?'chrome':'carK',c.A[0]+.05,c.belt-.004,c.C[0]-.06,c.belt-.004,.014,.004,18);
    if(!big){const fx=1.62;ln('carD',fx-.07,c.belt-.20,fx+.07,c.belt-.20,.006,.002,2);ln('carD',fx-.07,c.belt-.06,fx+.07,c.belt-.06,.006,.002,2);ln('carD',fx-.07,c.belt-.20,fx-.07,c.belt-.06,.006,.002,2);ln('carD',fx+.07,c.belt-.20,fx+.07,c.belt-.06,.006,.002,2)}
    // kapot və baqaj aralıqları
    if(!c.bus){const ed=(x,d)=>{const S=sec(x,1);return[x,S[8][1]+.004,(S[8][2]-d)*s]};const L=(a,b)=>band('carD',Array.from({length:11},(_,i)=>ed(lerp(a,b,i/10),.03)),.009,[0,1,0],.004);L(-F+.10,c.A[0]-.03);if(!c.van&&c.deck[0][0]<1.55)L(c.C[0]+.05,F-.06)}}
  if(!c.bus){const cr=(x)=>{const S=sec(x,1),h=[...S.slice(8)].map(p=>[p[0],p[1],p[2]]);return[...h,...h.slice(0,-1).reverse().map(p=>[p[0],p[1],-p[2]])]};band('carD',cr(-F+.10),.010,[0,1,0],.003);if(!c.van&&c.deck[0][0]<1.55)band('carD',cr(F-.075),.010,[0,1,0],.003)}
  if(c.van){band('carD',[[F+.0,.5,0],[F,c.belt,0]],.012,[1,0,0],.004)}
  // ---- bamperlər: künclərə dolanan profil
  const bump=(f,m,y,h,th)=>{const s=f?-1:1,w=side(s*(F-.25),y)+.018,pt=[];for(let i=0;i<=5;i++)pt.push([s*(F-.34+i*.052),w]);for(let i=1;i<=5;i++){const a=i/5*Math.PI/2;pt.push([s*(F-.08+Math.sin(a)*(.08+th)),w-.09+Math.cos(a)*.09])}pt.push([s*(F+th+.012),w*.5],[s*(F+th+.018),0]);const all=[...pt,...pt.slice(0,-1).reverse().map(p=>[p[0],-p[1]])];const pr=[[-.5,-.9],[-.42,-.1],[-.2,0],[.2,0],[.42,-.1],[.5,-.9]];
    for(let i=0;i<all.length-1;i++)for(let k=0;k<5;k++){const P=(q,p)=>{const l=Math.hypot(q[0]-s*(F-.4),q[1])||1,dx=(q[0]-s*(F-.4))/l*.05*p[1],dz=q[1]/l*.05*p[1];return[q[0]+dx,y+p[0]*h,q[1]+dz]};qd(m,P(all[i],pr[k]),P(all[i+1],pr[k]),P(all[i+1],pr[k+1]),P(all[i],pr[k+1]),[s*(F-.5),y,0])}
    return s*(F+th+.018)};
  const lad=c.trim==='chrome';c.bf=bump(1,lad?'chrome':'carB',lad?.44:big?.52:.40,lad?.12:.26,lad?.05:.03);c.br=bump(0,lad?'chrome':'carB',lad?.46:big?.54:.42,lad?.12:.26,lad?.05:.03);if(lad){bump(1,'carK',.44,.035,.063);bump(0,'carK',.46,.035,.063)}
  c.side=side;c.SD=SD;c.WS=EN(1);
  const out=[];for(const m in G){const a=G[m],n=a.length/5,p=new Float32Array(n*3),u=new Float32Array(n*2);for(let i=0;i<n;i++){p[i*3]=a[i*5];p[i*3+1]=a[i*5+1];p[i*3+2]=a[i*5+2];u[i*2]=a[i*5+3];u[i*2+1]=a[i*5+4]}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g=THREE.toCreasedNormals(g,m==='carK'||m==='carD'?.3:.62);out.push([m,THREE.mergeVertices(g,1e-4)])}
  return CARG[type]=out}

// optika, barmaqlıq, disk, nömrə — bir atlas (4×2 xana)
function carAtlas(){return canvasTex(1024,512,g=>{const C=(i,f)=>{g.save();g.beginPath();g.rect(i%4*256,(i>>2)*256,256,256);g.clip();g.translate(i%4*256,(i>>2)*256);f();g.restore()},rg=(x,y,r,s)=>{const q=g.createRadialGradient(x,y,0,x,y,r);s.forEach(([a,c])=>q.addColorStop(a,c));return q},lens=(x,y,w,h,st)=>{g.strokeStyle='rgba(255,255,255,.20)';g.lineWidth=1.5;for(let i=x;i<x+w;i+=st){g.beginPath();g.moveTo(i,y);g.lineTo(i,y+h);g.stroke()}g.strokeStyle='rgba(0,0,0,.22)';for(let i=y;i<y+h;i+=st*1.6){g.beginPath();g.moveTo(x,i);g.lineTo(x+w,i);g.stroke()}};
  C(0,()=>{g.fillStyle='#8f9497';g.fillRect(0,0,256,256);g.fillStyle=rg(128,128,122,[[0,'#f4f4ec'],[.10,'#d6d9d6'],[.22,'#7f8588'],[.55,'#a4abae'],[.85,'#dfe4e6'],[1,'#3a3e41']]);g.beginPath();g.arc(128,128,122,0,7);g.fill();g.save();g.beginPath();g.arc(128,128,116,0,7);g.clip();lens(8,8,240,240,17);g.restore();g.strokeStyle='#e8ebec';g.lineWidth=9;g.beginPath();g.arc(128,128,122,0,7);g.stroke()});
  C(1,()=>{g.fillStyle='#2a2d30';g.fillRect(0,0,256,256);g.fillStyle='#b4682a';g.fillRect(6,8,50,240);g.fillStyle=rg(158,128,120,[[0,'#f6f6ee'],[.13,'#b9bdbc'],[.25,'#4a4f53'],[.6,'#a9b0b4'],[1,'#d8dde0']]);g.fillRect(62,8,188,240);lens(6,8,244,240,15);const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'rgba(255,255,255,.35)');l.addColorStop(.3,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,256,256)});
  const tail=(seg)=>{g.fillStyle='#141012';g.fillRect(0,0,256,256);let x=6;for(const[w,c]of seg){g.fillStyle=c;g.fillRect(x,8,w-4,240);x+=w}lens(6,8,244,240,11);const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'rgba(255,255,255,.28)');l.addColorStop(.35,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=l;g.fillRect(0,0,256,256)};
  C(2,()=>tail([[62,'#a8530f'],[70,'#7a0c0c'],[52,'#b8b4aa'],[60,'#6a0909']]));C(3,()=>tail([[90,'#8a1010'],[60,'#a4550f'],[94,'#7a0c0e']]));
  C(4,()=>{g.fillStyle='#0b0c0d';g.fillRect(0,0,256,256);for(let i=0;i<26;i++){const x=5+i*9.7,l=g.createLinearGradient(x,0,x+5,0);l.addColorStop(0,'#6d7276');l.addColorStop(.5,'#d9dddf');l.addColorStop(1,'#4a4e51');g.fillStyle=l;g.fillRect(x,14,4.6,228)}g.fillStyle='#c9cdd0';g.fillRect(0,0,256,12);g.fillRect(0,244,256,12);g.fillStyle='#1a1c1e';g.fillRect(112,96,32,64);g.strokeStyle='#d5d9dc';g.lineWidth=5;g.strokeRect(112,96,32,64)});
  C(5,()=>{g.fillStyle='#070808';g.fillRect(0,0,256,256);for(let i=0;i<6;i++){const y=20+i*39,l=g.createLinearGradient(0,y,0,y+20);l.addColorStop(0,'#44484b');l.addColorStop(1,'#141617');g.fillStyle=l;g.fillRect(6,y,244,20)}});
  C(6,()=>{g.fillStyle='#17181a';g.fillRect(0,0,256,256);g.fillStyle=rg(128,128,126,[[0,'#8d9194'],[.3,'#a9adaf'],[.5,'#6a6e71'],[.78,'#a2a6a8'],[.9,'#5a5e60'],[1,'#c0c4c6']]);g.beginPath();g.arc(128,128,126,0,7);g.fill();for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.save();g.translate(128+Math.cos(a)*86,128+Math.sin(a)*86);g.rotate(a);g.fillStyle='#08090a';g.beginPath();g.ellipse(0,0,9,14,0,0,7);g.fill();g.strokeStyle='rgba(230,235,238,.5)';g.lineWidth=2;g.stroke();g.restore()}g.fillStyle=rg(120,120,40,[[0,'#e2e6e8'],[.6,'#a0a4a7'],[1,'#4c5053']]);g.beginPath();g.arc(128,128,36,0,7);g.fill();g.fillStyle='#2a2c2e';for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.4;g.beginPath();g.arc(128+Math.cos(a)*50,128+Math.sin(a)*50,6,0,7);g.fill()}
    let s=9;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<90;i++){g.fillStyle=`rgba(${R()<.5?'70,34,14':'30,24,18'},${R()*.35})`;g.beginPath();g.arc(R()*256,R()*256,3+R()*17,0,7);g.fill()}});
  C(7,()=>['10-ZX-047','77-OQ-312','99-XZ-580','50-QO-126'].forEach((t,i)=>{const y=i*64;g.fillStyle='#e6e6de';g.fillRect(0,y,256,64);g.strokeStyle='#141414';g.lineWidth=5;g.strokeRect(4,y+4,248,56);g.fillStyle='#1c4f8c';g.fillRect(8,y+8,26,48);g.fillStyle='#fff';g.font='700 15px SMFont,sans-serif';g.textAlign='center';g.fillText('AZ',21,y+50);g.fillStyle='#121212';g.font='700 47px SMFont,sans-serif';g.textBaseline='middle';g.fillText(t,144,y+35);let s=31+i*7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let k=0;k<26;k++){g.fillStyle=`rgba(60,44,28,${R()*.3})`;g.beginPath();g.arc(R()*256,y+R()*64,2+R()*9,0,7);g.fill()}}))})}
function crackTex(){return canvasTex(512,256,(g,w,h)=>{g.clearRect(0,0,w,h);let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;for(const[cx,cy,n,L]of[[330,120,24,170],[120,170,15,85]]){const A=[];for(let i=0;i<n;i++)A.push(i/n*6.283+R()*.22);g.lineCap='round';for(const a of A){g.strokeStyle=`rgba(225,238,240,${.45+R()*.4})`;g.lineWidth=.7+R()*1.3;g.beginPath();let x=cx,y=cy,d=a;g.moveTo(x,y);const l=L*(.4+R()*.9);for(let k=0;k<8;k++){d+=(R()-.5)*.24;x+=Math.cos(d)*l/8;y+=Math.sin(d)*l/8;g.lineTo(x,y)}g.stroke()}
  for(const r of[9,17,28,42,60]){g.lineWidth=.9;for(let i=0;i<n;i++){if(R()<.28)continue;g.strokeStyle=`rgba(225,238,240,${.5*R()+.15})`;g.beginPath();g.moveTo(cx+Math.cos(A[i])*r,cy+Math.sin(A[i])*r);const b=A[(i+1)%n];g.lineTo(cx+Math.cos(b)*r*.97,cy+Math.sin(b)*r*.97);g.stroke()}}
  const q=g.createRadialGradient(cx,cy,0,cx,cy,26);q.addColorStop(0,'rgba(240,248,248,.75)');q.addColorStop(1,'rgba(230,240,240,0)');g.fillStyle=q;g.fillRect(cx-30,cy-30,60,60)}})}
function carMats(){
  const P={vertexColors:true,roughness:.34,metalness:.12,side:THREE.DoubleSide,envMapIntensity:1.35};
  const m=MAT.car=Q.clear?new THREE.MeshPhysicalMaterial({...P,clearcoat:1,clearcoatRoughness:.06}):new THREE.MeshStandardMaterial({...P,roughness:.24});
  // boya: palçıq, axın izləri, pas, yağış damcıları (uv metrlə: yan=(x,hündürlük), üst=(x,z+10))
  m.onBeforeCompile=s=>{s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCU;').replace('#include <project_vertex>','#include <project_vertex>\nvCU=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vCU;uniform sampler2D uNoise;float cDirt=0.,cRust=0.;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cTop=step(5.,vCU.y),cH=mix(vCU.y,1.,cTop);vec2 cp=vCU-vec2(0.,10.*cTop);float sd=fract(dot(vColor.rgb,vec3(17.3,31.7,53.1)));
        float n1=texture2D(uNoise,cp*.31+sd).r,n2=texture2D(uNoise,cp*vec2(1.5,.16)+sd).g,n3=texture2D(uNoise,cp*1.7+sd).b,n4=texture2D(uNoise,cp*.9+sd*.5).g;
        cDirt=clamp(smoothstep(.72,.16,cH)*(.25+1.05*n4)+mix(.42*smoothstep(.46,.74,n2),.55*smoothstep(.42,.8,n1),cTop),0.,.88);
        cRust=smoothstep(.72,.80,n1*.72+n3*.16+.17*smoothstep(.62,.28,cH));
        diffuseColor.rgb=mix(diffuseColor.rgb*(.68+.2*n1),vec3(.075,.062,.048)*(.7+.6*n3),cDirt);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.036,.016),vec3(.035,.016,.010),n3),cRust);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.86,cDirt),.94,cRust);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(cDirt,cRust);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float nd=length(vViewPosition);if(nd<8.){vec2 dc=cp*vec2(34.,30.);dc.x+=floor(dc.y)*.37;vec2 id=floor(dc),fr=fract(dc)-.5;vec4 r=texture2D(uNoise,(id+.5)/61.);fr+=(r.rg-.5)*.6;float ra=.10+.24*r.b,l=length(fr);normal=normalize(normal+vec3(fr/ra,0.)*smoothstep(ra,ra*.55,l)*.55*smoothstep(8.,3.,nd)*(1.-cRust));}normal=normalize(normal+vec3((n3-.5)*.5*cRust));}`)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-max(cDirt*.75,cRust);\n#endif')};
  m.customProgramCacheKey=()=>'carpaint';
  MAT.carG=new THREE.MeshStandardMaterial({color:0x0a1012,roughness:.05,metalness:0,transparent:true,opacity:.50,envMapIntensity:2.6,depthWrite:false});
  MAT.carX=new THREE.MeshStandardMaterial({map:crackTex(),roughness:.3,transparent:true,depthWrite:false,envMapIntensity:1.5});
  MAT.carK=new THREE.MeshStandardMaterial({color:0x0e0f10,roughness:.62,side:THREE.DoubleSide});
  MAT.carB=new THREE.MeshStandardMaterial({color:0x1d1f21,roughness:.55});
  MAT.carD=new THREE.MeshBasicMaterial({color:0x020202});
  MAT.carI=new THREE.MeshStandardMaterial({roughness:.9,vertexColors:true});
  MAT.carT=new THREE.MeshStandardMaterial({map:carAtlas(),roughness:.16,metalness:.25,envMapIntensity:1.8,vertexColors:true})}
const cellUV=(g,i,n=4,m=2)=>{const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,(i%n+.01+u.getX(k)*.98)/n,1-(Math.floor(i/n)+1-(.01+u.getY(k)*.98))/m);return g};
const CGE={},cge=(k,f)=>CGE[k]??=f();
const carTyre=()=>cge('ty',()=>{const g=new THREE.LatheGeometry([[.62,-.09],[.93,-.100],[1,-.06],[1,-.030],[.965,-.024],[.965,.024],[1,.030],[1,.06],[.975,.088],[.80,.108],[.66,.098],[.60,.085]].map(p=>new THREE.Vector2(...p)),24);return g});
const carRim=()=>cge('ri',()=>{const g=new THREE.LatheGeometry([[0,.030],[.16,.034],[.24,.030],[.28,.012],[.46,-.004],[.52,.028],[.565,.062],[.625,.080],[.625,-.02]].reverse().map(p=>new THREE.Vector2(...p)),22),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)*.78,.5+p.getZ(i)*.78);return cellUV(g,6)});
function car(type,x,z,ry,col,o={}){const G=carGeo(type),c=CARS[type],y=(o.y??groundY(x,z)),B=TR(x,y,z,ry,0,o.roll||0),bt=o.burnt,big=c.van||c.bus,lad=c.lamp==='lada';if(o.pitch)B.multiply(new THREE.Matrix4().makeRotationZ(o.pitch));const sd=Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1;
  const at=(m,g,M,cl)=>addGeo(m,g,new THREE.Matrix4().multiplyMatrices(B,M),cl),F=c.L/2,hw=c.W/2,rb=(m,X,Y,Z,w,h,d,r,cl,R=[0,0,0])=>at(m,CGE['b'+[w,h,d,r,m==='carI']]??=Math.max(w,h,d)<.13||r<.0101||m==='carI'&&r<.025?new THREE.BoxGeometry(w,h,d):new THREE.RoundedBoxGeometry(w,h,d,1,r),TR(X,Y,Z,...R),cl);
  const crack=!bt&&(o.crack??sd<.55);for(const[m,g]of G){if(m==='carG'&&bt)continue;if(m==='carX'&&!crack)continue;const M=bt?(m==='car'||m==='chrome'||m==='carB'?'burnt':m):m;at(M,g,TR(0,0,0),m==='car'?(bt?0x6a5c52:col):0xffffff)}
  // təkərlər
  c.wh.forEach((w,i)=>{for(const s of[1,-1]){const fl=o.flat===i+(s>0?0:2);const M=TR(w,c.r*(fl?.80:1),s*(hw-.125),!i&&o.steer||0,s*HPI,0,V3(c.r,1,c.r));if(!(bt&&(i+s)%2))at('carK',carTyre(),M);at(bt?'burnt':'carT',carRim(),M,bt?0x6a5c52:0x85878a)}});
  const face=(m,i,X,Y,Z,w,h,R,cl=0xffffff,U)=>at(m,cge('f'+i+(U||''),()=>cellUV(new THREE.PlaneGeometry(1,1),i)),TR(X,Y,Z,R,0,0,V3(w,h,1)),cl),FR=-HPI,BR=HPI;
  // ön: barmaqlıq və faralar
  if(!bt){const lit=o.lights,xf=-F-.004;
    if(lad){rb('carK',xf+.01,.645,0,.03,.215,c.W*.90,.008);face('carT',4,xf-.012,.645,0,.62,.17,FR);for(const s of[1,-1]){for(const q of[.60,.425]){at('chrome',cge('hb',()=>new THREE.TorusGeometry(.084,.010,6,22)),TR(xf-.012,.645,s*q,FR));const g=cge('hl',()=>{const g=new THREE.SphereGeometry(.21,18,6,0,Math.PI*2,0,.41);g.translate(0,-.193,0);g.rotateX(HPI);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)*5.7,.5+p.getY(i)*5.7);return cellUV(g,0)});at(lit?'emWarm':'carT',g,TR(xf-.014,.645,s*q,FR),lit?0xffffff:0x7f8689)}rb('carT',xf-.0,.335,s*.56,.03,.055,.13,.01,0xffffff);rb('plain',xf-.004,.335,s*.56,.03,.05,.12,.01,0xc0660f)}}
    else{const ly=c.bus?.82:c.van?.80:.605,lz=side_(c,-F+.05,ly)-.21,w=c.bus?.34:.36,h=c.bus?.22:.155;face('carT',5,xf-.012,ly-.005,0,(lz-w/2)*2-.03,h*.86,FR);for(const s of[1,-1]){const g=cge('rl'+s,()=>{const g=new THREE.RoundedBoxGeometry(1,1,.10,3,.045),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,clamp(.5-s*p.getX(i)*1),clamp(.5+p.getY(i)));return cellUV(g,1)});at(lit?'emWarm':'carT',g,TR(xf+.018,ly,s*lz,FR+s*.10,0,0,V3(w,h,1)),lit?0xffffff:0x969da1)}}
    const ty=lad?.665:c.bus?.95:c.van?1.0:.72,tw=lad?.40:c.van||c.bus?.15:.34,th=lad?.15:c.van||c.bus?.42:.17,tz=side_(c,F-.04,ty)-tw/2-.045;for(const s of[1,-1]){const g=cge('tl'+lad+s,()=>{const g=new THREE.RoundedBoxGeometry(1,1,.05,2,.02),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,clamp(.5+s*p.getX(i)),clamp(.5+p.getY(i)));return cellUV(g,lad?2:3)});at('carT',g,TR(F-.002,ty,s*tz,BR,0,0,V3(tw,th,1)));if(lit)rb('emTail',F+.022,ty,s*tz,.01,th*.5,tw*.35,.004)}
    // nömrələr
    const pn=(sd*97|0)%4,pg=cge('pl'+pn,()=>{const g=new THREE.PlaneGeometry(.50,.112),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,.75+u.getX(k)*.25,(3-pn+u.getY(k))*.125);return g});at('carT',pg,TR(c.bf-.012,lad?.44:big?.52:.40,0,FR));at('carT',pg,TR(c.br+.012,lad?.46:big?.54:.42,0,BR));
    // güzgülər, şüşəsilənlər, antena, egzoz
    for(const s of[1,-1]){const p=c.SD(.085,.10),mz=s*(p[2]+(big?.13:.10)),my=p[1]+(big?.12:.045),mh=big?.30:.105;rb(lad?'chrome':'carK',p[0]-.01,my,mz,.06,mh,big?.17:.165,.025);rb('carK',p[0],my-mh*.3,s*(p[2]+.02),.035,.03,.10,.008);rb('chrome',p[0]+.024,my,mz,.012,mh*.82,big?.14:.14,.005)}
    for(const q of c.bus?[-.5,.35]:[-.42,.08]){const kw=c.bus?.45:c.van?.8:1,a=c.WS(.5+q*.5,.015),b=c.WS(.5+q*.5+.24*kw,.26*kw);wireAt(at,a,b,.006,-.022);wireAt(at,lerpP(a,b,.55),lerpP(a,b,1.75),.0075,-.026)}
    if(!big){at('carK',cylG(.0035,.005,.75,5),TR(c.A[0]-.16,1.2,-hw*.80,0,0,.22));at('chrome',cylG(.022,.022,.16,10,true),TR(F+.02,.235,.42,0,0,HPI))}}
  else rb('burnt',-F+.02,.60,0,.05,.16,c.W*.8,.01,0x4a4039);
  // salon içi
  const I=bt?0x15110f:[0x2b2724,0x23272c,0x33291f][sd*3|0],I2=bt?0x0f0d0c:0x151617,fl=c.sill+.09,seat=(X,Z,w,h=1)=>{const Y=c.bus?.95:big?.78:fl+.16;rb('carI',X,Y,Z,.48,.15,w,.05,I);rb('carI',X+.25,Y+.31,Z,.13,.56*h,w,.05,I,[0,0,-.20]);if(h>=1)rb('carI',X+.325,Y+.66,Z,.08,.14,w*.5,.035,I)};
  rb('carI',(c.A[0]+c.C[0])/2,c.bus?.80:fl,0,c.C[0]-c.A[0]-.25,.05,c.W*.86,.01,I2);for(const s of[1,-1])rb('carI',(c.A[0]+c.C[0])/2,(fl+c.belt)/2-.02,s*(side_(c,0,c.belt)-.085),c.C[0]-c.A[0]-.35,c.belt-fl-.04,.03,.01,I2);
  const dx=c.A[0]+(big?.32:.30);rb('carI',dx,c.belt-.075,0,.42,.17,c.W*.80,.05,I2);rb('carI',dx+.10,c.belt+.03,-hw*.42,.18,.09,.36,.03,I2);const sx=c.A[1]+(c.bus?.55:.42);at('carI',cge('sw',()=>new THREE.TorusGeometry(.185,.014,6,22)),TR(dx+.31,c.belt-.02,-hw*.42,HPI,0,0).multiply(TR(0,0,0,0,-.42)),I2);rb('carI',dx+.29,c.belt-.03,-hw*.42,.03,.05,.32,.01,I2);
  if(c.bus){seat(sx,-hw*.42,.5);for(let X=sx+1.3;X<c.C[1]-.6;X+=.95)for(const s of[1,-1])seat(X,s*hw*.60,.82,.99)}else{for(const s of[1,-1])seat(sx-.05,s*hw*.43,.50);if(c.van)rb('carI',c.doors[1]+.12,1.5,0,.04,1.2,c.W*.84,.01,I2);else seat(c.C[1]-.28,0,c.W*.70,.985)}
  if(c.van){const L=o.off;rb('carK',-.98,2.235,0,.30,.05,1.35,.02);for(const s of[1,-1])rb(s<0&&o.police?'emCool':'emRed',-.98,2.30,s*.44,.22,.11,.40,.045);rb('plain',-.98,2.29,0,.20,.09,.34,.03,0xb8bcc0);if(!bt)for(const s of[1,-1]){const X=1.0,Y=1.62,Z=s*(c.SD(.62,.42)[2]+.012);rb('plain',X,Y,Z,.66,.20,.02,.006,0xa01010);rb('plain',X,Y,Z,.20,.66,.02,.006,0xa01010);const n=[0,0,s];for(const[a,b]of[[-F+.35,c.wh[0]-c.r-.12],[c.wh[0]+c.r+.12,c.wh[1]-c.r-.12],[c.wh[1]+c.r+.12,F-.15]])if(b>a)rb('plain',(a+b)/2,.95,s*(side_(c,(a+b)/2,.95)-.002),b-a,.10,.014,.004,0xa01010)}}
  if(c.bus&&!bt){rb('carK',-F+.10,2.70,0,.08,.24,1.5,.02);rb('emWarm',-F+.055,2.70,0,.02,.17,1.2,.006)}
  // toqquşma
  if(!o.nc){const H=c.yr+c.crown;if(big)collide(x,z,c.L,c.W,y,y+H,ry);else{collide(x,z,c.L,c.W,y,y+c.belt+.02,ry);const cx=(c.A[0]+c.C[0])/2*.8+.1;collide(x+Math.cos(ry)*cx,z-Math.sin(ry)*cx,1.7,c.W*.8,y,y+H,ry)}}}
const HPI=Math.PI/2,side_=(c,x,y)=>c.side(x,y),lerpP=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function wireAt(at,a,b,r,ox){const p=V3(a[0]+ox,a[1]+.012,a[2]),q=V3(b[0]+ox,b[1]+.012,b[2]),d=q.clone().sub(p),l=d.length();at('carK',cge('wi',()=>new THREE.BoxGeometry(1,1,1)),new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.divideScalar(l)),V3(r,l,r*2)))}

// ---------- UAZ: "Red Expedition (UAZ Hunter)" — tafooR, CC BY 4.0 (sadələşdirilib, rəngi dəyişdirilib) ----------
const UAZ={L:4.05,W:1.80,H:1.92,g:{},list:[],mats:new Map(),q:[]};
function uazGeo(k){if(UAZ.g[k])return UAZ.g[k];const s=k==='amb'?JSON.parse($('d-amb').textContent):k[3]===':'?mdlD(k.slice(0,3))[k.slice(4)]:(UAZ.d??=JSON.parse($('d-uaz').textContent))[k],B=(x,T)=>{const a=b64(x);return new T(a.buffer)},g=new THREE.BufferGeometry(),p=B(s.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/8000;const n4=B(s.n,Int8Array),N=new Int8Array(P.length);for(let i=0;i<P.length/3;i++)for(let j=0;j<3;j++)N[i*3+j]=n4[i*4+j];
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('uv',new THREE.BufferAttribute(B(s.u,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(B(s.i,Uint16Array),1));g.computeBoundingSphere();return UAZ.g[k]=g}
function uazMat(col){if(UAZ.mats.has(col))return UAZ.mats.get(col);const T=UAZ.t??=[photoTex('uaz-c'),photoTex('uaz-n',1),photoTex('uaz-o',1)],m=new THREE.MeshStandardMaterial({map:T[0],normalMap:T[1],roughnessMap:T[2],metalnessMap:T[2],aoMap:T[2],metalness:1,roughness:.82,envMapIntensity:1.4}),tint={value:new THREE.Color(col)};
  // narıncı boya maskalanıb istənilən rəngə çevrilir, altına palçıq vurulur
  m.onBeforeCompile=s=>{s.uniforms.uTint=tint;s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vU;').replace('#include <project_vertex>','#include <project_vertex>\nvU=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vU;uniform vec3 uTint;uniform sampler2D uNoise;float uMud=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {float mx=max(diffuseColor.r,.02),k=smoothstep(.55,.85,(diffuseColor.r-diffuseColor.b)/mx)*smoothstep(.10,.26,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*clamp(mx/.68,.25,1.25),k);
      vec4 n=texture2D(uNoise,vU.xy*.55+vU.z*.31);uMud=clamp(smoothstep(1.05,.30,vU.y)*(.15+.95*n.r)+.25*smoothstep(.5,.75,n.g),0.,.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.056,.042)*(.7+.6*n.b),uMud);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,uMud);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-uMud;')};
  m.customProgramCacheKey=()=>'uaz';UAZ.mats.set(col,m);return m}
function uaz(x,z,ry,col){const y=groundY(x,z),M=TR(x,y,z,ry),o={x,z,m:[]};for(const l of[0,1])for(const k of['body','glass']){const e=new THREE.Mesh(uazGeo(k+l),k==='glass'?MAT.carG:uazMat(col));e.matrixAutoUpdate=false;e.matrix.copy(M);e.castShadow=k==='body';e.receiveShadow=true;if(k==='glass')e.renderOrder=3;scene.add(e);o.m.push(e);STAT.tris+=l?0:e.geometry.index.count/3}UAZ.list.push(o);
  if(window.__preflush)addGeo('plain',uazGeo('body1'),M,col); // yalnız işıq hesablananda: kölgə üçün
  collide(x,z,UAZ.L,UAZ.W,y,y+1.15,ry);const cx=.45;collide(x+Math.cos(ry)*cx,z-Math.sin(ry)*cx,2.7,1.5,y,y+UAZ.H,ry)}
// ---------- göndərilmiş maşınlar: zaz (toivo, CC BY), rst (Renafox, CC BY-NC), pol (Mickael Boitte, CC BY-NC) ----------
const MDL={zaz:{f:'zaz',L:3.25,W:1.40,H:1.35,belt:.88,cab:[.35,1.9]},rst:{f:'rust',L:5.1,W:1.80,H:1.32,belt:.92,cab:[.25,2.5]},pol:{f:'vw',L:4.7,W:1.88,H:2.1,big:1}},MDS=[],MDD={},MDM=new Map();
const mdlD=k=>MDD[k]??=JSON.parse($('d-'+MDL[k].f).textContent),hasM=k=>!!$('d-'+MDL[k].f);
function mdlMat(k,col,bt){const id=k+col+bt;if(MDM.has(id))return MDM.get(id);const f=MDL[k].f,T=MDL[k].t??=[photoTex(f+'-c'),photoTex(f+'-n',1),photoTex(f+'-o',1)],m=new THREE.MeshStandardMaterial({map:T[0],normalMap:T[1],roughnessMap:T[2],metalnessMap:T[2],aoMap:T[2],metalness:1,roughness:1,envMapIntensity:1.3,side:THREE.DoubleSide}),tint={value:new THREE.Color(col??0xffffff)},c=k+(col!=null?1:0)+(bt?1:0);
  m.onBeforeCompile=s=>{s.uniforms.uTint=tint;s.uniforms.uNoise=U.noise;s.uniforms.uT=U.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vU;').replace('#include <project_vertex>','#include <project_vertex>\nvU=position;');
    const paint=k==='zaz'&&col!=null?'float mx=max(diffuseColor.r,.01),k=smoothstep(.62,.80,(diffuseColor.r-diffuseColor.b)/mx)*smoothstep(.10,.20,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*clamp(mx/.30,.2,1.3),k);':k==='rst'&&col!=null?'float k=smoothstep(-.02,.06,diffuseColor.b-diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*dot(diffuseColor.rgb,vec3(.33))/.26,k);':'';
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vU;uniform vec3 uTint;uniform float uT;uniform sampler2D uNoise;float uMud=0.,uBl=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {${paint}${k==='pol'?'uBl=smoothstep(.05,.16,diffuseColor.b-diffuseColor.r*2.)*step(1.9,vU.y);diffuseColor.rgb*=.62;':''}
      vec4 n=texture2D(uNoise,vU.xy*.55+vU.z*.31);uMud=clamp(smoothstep(.95,.22,vU.y)*(.12+.9*n.r)+.22*smoothstep(.5,.75,n.g),0.,.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.056,.042)*(.7+.6*n.b),uMud);
      ${bt?'float g=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(g)*.16+.008,vec3(.085,.042,.024)*(.4+n.r),smoothstep(.35,.95,texture2D(uNoise,vU.xz*.9+vU.y*1.7).r*.6+n.b*.5)*.7);uMud=1.;':''}}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(max(roughnessFactor,.12),.92,uMud);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-uMud;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${k==='pol'?'totalEmissiveRadiance+=vec3(.12,.5,6.5)*uBl*step(0.,sin(uT*6.5+sign(vU.z)*1.57))*step(0.,sin(uT*24.));':''}`)};
  m.customProgramCacheKey=()=>'mdl'+c;MDM.set(id,m);return m}
function mdl(k,x,z,ry,col,o={}){const c=MDL[k],y=o.y??groundY(x,z),bt=!!o.burnt,M=TR(x,y,z,ry,0,o.roll||0),D=mdlD(k),mt=mdlMat(k,col,bt),e={x,z,l:[[],[]]};
  for(const l of[0,1])for(const g of['body','glass','load']){if(!D[g+l]||g==='glass'&&bt||g==='load'&&!o.load)continue;const m=new THREE.Mesh(uazGeo(k+':'+g+l),g==='glass'?MAT.carG:mt);m.matrixAutoUpdate=false;m.matrix.copy(M);m.castShadow=g!=='glass';m.receiveShadow=true;if(g==='glass')m.renderOrder=3;m.visible=false;scene.add(m);e.l[l].push(m);if(!l)STAT.tris+=m.geometry.index.count/3}
  MDS.push(e);if(window.__preflush)addGeo('plain',uazGeo(k+':body1'),M,bt?0x1a1715:col??0x9a9a98);
  if(c.big)collide(x,z,c.L,c.W,y,y+c.H,ry);else{collide(x,z,c.L,c.W,y,y+c.belt,ry);collide(x+Math.cos(ry)*c.cab[0],z-Math.sin(ry)*c.cab[0],c.cab[1],c.W*.82,y,y+c.H+(o.load?.3:0),ry)}}
const zaz=(x,z,ry,col,o)=>mdl('zaz',x,z,ry,col,o),rusty=(x,z,ry,col,o={})=>hasM('rst')?mdl('rst',x,z,ry,o.burnt?null:col,o):car(o.alt||'lada',x,z,ry,col??0x5f8a8c,o),police=(x,z,ry,o={})=>hasM('pol')?mdl('pol',x,z,ry,null,o):car('van',x,z,ry,0xd8d8d2,o);
// ---------- TƏCİLİ YARDIM: "Ambulance" — mk2design, CC BY 4.0 (yazıları azərbaycancalaşdırılıb) ----------
const AMB={L:6.1,W:2.3,H:2.45,list:[],on:{value:0},m:null};
function ambMat(){if(AMB.m)return AMB.m;const m=AMB.m=new THREE.MeshStandardMaterial({map:photoTex('amb-c'),color:0x8f908e,normalMap:photoTex('amb-n',1),metalness:.12,roughness:.42,envMapIntensity:1.5,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uNoise=U.noise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vA;attribute float blk;varying float vK;').replace('#include <project_vertex>','#include <project_vertex>\nvA=position;vK=blk;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vA;varying float vK;uniform float uT;uniform sampler2D uNoise;float gA=0.,mA=0.;').replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b));gA=(1.-smoothstep(.10,.30,mx))*smoothstep(1.0,1.12,vA.y)*step(c.r,c.b*1.02);
      vec4 n=texture2D(uNoise,vA.xy*.5+vA.z*.33);mA=clamp(smoothstep(1.25,.25,vA.y)*(.12+.9*n.r)+.22*smoothstep(.5,.8,n.g),0.,.75);diffuseColor.rgb=mix(c,vec3(.070,.058,.045)*(.7+.6*n.b),mA*(1.-gA*.6));}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.9,mA),.07,gA);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float r=smoothstep(.12,.3,diffuseColor.r-diffuseColor.g),b=step(0.,sin(uT*7.+sign(vA.z)*1.57))*step(.0,sin(uT*21.));totalEmissiveRadiance+=vec3(5.5,.16,.08)*r*vK*b;}`)};m.customProgramCacheKey=()=>'amb';return m}
function amb(x,z,ry,o={}){const y=o.y??groundY(x,z),M=TR(x,y,z,ry),g=uazGeo('amb');
  // tavandakı işıq zolağı atlasdakı yerinə görə tanınır; yalnız "on" maşında yanıb-sönür
  const G=o.on?g.clone():g,u=g.attributes.uv,k=new Uint8Array(u.count);if(o.on)for(let i=0;i<u.count;i++){const X=u.getX(i),Y=u.getY(i);if(X>.09&&X<.365&&Y>.375&&Y<.45||X>.095&&X<.155&&Y>.68)k[i]=255}if(o.on||!g.attributes.blk)G.setAttribute('blk',new THREE.BufferAttribute(k,1,true));
  const e=new THREE.Mesh(G,ambMat());e.matrixAutoUpdate=false;e.matrix.copy(M);e.castShadow=e.receiveShadow=true;scene.add(e);AMB.list.push({x,z,e});STAT.tris+=g.index.count/3;if(window.__preflush)addGeo('plain',g,M,0xb8b0ae);
  collide(x,z,AMB.L,AMB.W,y,y+AMB.H,ry)}
function uazLod(c,far){const nr=Q.cull<80?10:19;for(const u of MDS){const d=Math.hypot(u.x-c.x,u.z-c.z),on=d<far;for(const m of u.l[0])m.visible=on&&d<nr;for(const m of u.l[1])m.visible=on&&d>=nr}for(const a of AMB.list)a.e.visible=Math.hypot(a.x-c.x,a.z-c.z)<far+3;for(const u of UAZ.list){const d=Math.hypot(u.x-c.x,u.z-c.z),on=d<far,n=d<(Q.cull<80?13:22);u.m[0].visible=u.m[1].visible=on&&n;u.m[2].visible=u.m[3].visible=on&&!n}}
