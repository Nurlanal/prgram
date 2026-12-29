// =====================================================================
//  HƏRƏKƏT: real aktyor yazıları (CMU mocap) + fiziki yıxılma (ragdoll)
// =====================================================================
const MO={c:{},rd:null},MB=['root','spine03','spine','neck','head','upperarm.L','lowerarm.L','wrist.L','upperarm.R','lowerarm.R','wrist.R','upperleg.L','lowerleg.L','foot.L','upperleg.R','lowerleg.R','foot.R'],MP=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15],MM=[0,1,2,3,4,8,9,10,5,6,7,14,15,16,11,12,13],MC={5:6,6:7,8:9,9:10,11:12,12:13,14:15,15:16};
function initMotion(j){const b=new Int16Array(b64buf(j.bin));let o=0;for(const c of j.clips){c.q=b.subarray(o,o+=c.f*68);c.p=b.subarray(o,o+=c.f*4);MO.c[c.n]=c}MO.rd=j.rd}
// skelet uyğunlaşması: hədəf sümüyün sakit istiqaməti → aktyorun sakit istiqaməti
function kitRig(k){if(k.mr)return k.mr;const nm=k.bones.map(n=>n.replace('01','').replace('1-1','')),J=n=>V3(...k.J[nm.indexOf(n)]),A=[],d=[];for(let i=5;i<17;i++){const p=J(MB[i]),c=MC[i]?J(MB[MC[i]]):i===7||i===10?V3(...k.tail[nm.indexOf(MB[i])]):J('toe.'+MB[i].slice(-1));d[i]=c.sub(p);A[i]=new THREE.Quaternion().setFromUnitVectors(d[i].clone().normalize(),V3(...MO.rd[i]))}
  const D=(a,b)=>J(b).sub(J(a));return k.mr={A,d,hl:D('root','upperleg.L'),hr:D('root','upperleg.R'),leg:D('upperleg.L','lowerleg.L').length()+D('lowerleg.L','foot.L').length(),ank:J('foot.L').y,sl:D('spine','upperarm.L'),sr:D('spine','upperarm.R'),sn:D('spine','neck'),sp:D('root','spine'),nh:D('neck','head'),J}}
// klipdən kadr: oq = 17 kvaternion (model məkanı), op = [x,y,z,topuq]
function mSample(c,t,mir,oq,op){const f=c.f;t=c.loop?((t%f)+f)%f:clamp(t,0,f-1.001);const i=t|0,j=c.loop?(i+1)%f:Math.min(i+1,f-1),u=t-i,q=c.q;
  for(let k=0;k<17;k++){const s=mir?MM[k]:k,a=i*68+s*4,b=j*68+s*4,d=q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2]+q[a+3]*q[b+3]<0?-u:u,v=1-u,x=q[a]*v+q[b]*d,y=q[a+1]*v+q[b+1]*d,z=q[a+2]*v+q[b+2]*d,w=q[a+3]*v+q[b+3]*d,l=1/Math.sqrt(x*x+y*y+z*z+w*w),m=mir?-l:l,o=k*4;oq[o]=x*l;oq[o+1]=y*m;oq[o+2]=z*m;oq[o+3]=w*l}
  if(op){const a=i*4,b=j*4;for(let k=0;k<4;k++)op[k]=lerp(c.p[a+k],c.p[b+k],u)/4096;if(mir)op[0]=-op[0]}}
function mMix(A,B,w,j0=0,j1=16){if(w<=0)return;for(let k=j0;k<=j1;k++){const o=k*4,d=A[o]*B[o]+A[o+1]*B[o+1]+A[o+2]*B[o+2]+A[o+3]*B[o+3]<0?-w:w,v=1-w,x=A[o]*v+B[o]*d,y=A[o+1]*v+B[o+1]*d,z=A[o+2]*v+B[o+2]*d,q=A[o+3]*v+B[o+3]*d,l=1/Math.sqrt(x*x+y*y+z*z+q*q);A[o]=x*l;A[o+1]=y*l;A[o+2]=z*l;A[o+3]=q*l}}
const mq=new THREE.Quaternion(),mq2=new THREE.Quaternion(),mqW=MB.map(()=>new THREE.Quaternion()),mv1=V3(),mv2=V3(),WA=new Float32Array(68),WB=new Float32Array(68),PA=new Float32Array(4),PB=new Float32Array(4);
const mTurn=(k,x,y,z)=>{mq.setFromEuler(_e.set(x,y,z,'YXZ'));mq2.fromArray(WA,k*4).premultiply(mq).toArray(WA,k*4)};
// WA → sümüklər; ayaq yerə düz otursun deyə kök hündürlüyü topuqlardan hesablanır
function mApply(r,s){const K=kitRig(r.k),B=r.B;for(let i=0;i<17;i++){const w=mqW[i].fromArray(WA,i*4);if(i>4)w.multiply(K.A[i]);const b=B[MB[i]];if(i===0)b.quaternion.copy(w);else b.quaternion.copy(mqW[MP[i]]).invert().multiply(w)}
  let lo=1e9;for(const[h,a,b]of[[K.hl,11,12],[K.hr,14,15]]){let y=mv1.copy(h).applyQuaternion(mqW[0]).y;y+=mv1.copy(K.d[a]).applyQuaternion(mqW[a]).y+mv1.copy(K.d[b]).applyQuaternion(mqW[b]).y;lo=Math.min(lo,y)}
  B.root.position.set(r.r0.x+PA[0]*K.leg,K.ank+Math.max(-.01,PA[3])*K.leg-lo,r.r0.z+PA[2]*K.leg);r.cq.copy(mqW[2])}
const RUN=['r0','r1','r2','r3'],WLK=['w0','w1','w2','w3'];
const mSpd=(q,c)=>c.d*kitRig(q.r.k).leg*q.r.root.scale.x*30/c.f;
function mInit(q){const big=q.t==='bru';q.m={w:MO.c[big?'w0':pick(WLK)],r:MO.c[big?'r0':pick(RUN)],i:MO.c[pick(['i0','i0','i1'])],mir:Math.random()<.5,md:'i',t:rnd(200),pt:0,bl:0,v:0,rt:1,hn:rnd(.1,.34),ll:rnd(-.32,.32),ly:rnd(-.25,.25),rc:Math.random()<.45?rnd(.5,.9):0,dr:0,ta:rnd(99)};q.m.c=q.m.i}
function mocapZ(q,dt){const m=q.m,r=q.r,B=r.B,big=q.t==='bru';m.v+=(q.mv-m.v)*Math.min(1,dt*7);
  const md=m.v<.18?'i':m.v<(m.md==='r'?1.55:2)?'w':'r';if(md!==m.md&&m.bl<=.25){m.pc=m.c;m.pt=m.t;m.prt=m.rt;m.bl=1;m.c=m[md];if(m.md==='i'||md==='i')m.t=rnd(m.c.f);else m.t=m.t/m.pc.f*m.c.f;m.md=md}
  m.rt=md==='i'||!m.c.d?.9:clamp(m.v/mSpd(q,m.c),.5,m.md==='w'?2.5:1.75);m.t+=dt*30*m.rt;mSample(m.c,m.t,m.mir,WA,PA);
  if(m.bl>0){m.pt+=dt*30*m.prt;mSample(m.pc,m.pt,m.mir,WB,PB);const w=sstep(0,1,m.bl);mMix(WA,WB,w);for(let k=0;k<4;k++)PA[k]=lerp(PA[k],PB[k],w);m.bl-=dt/.28}
  // qolların qabağa uzanması (yazıdan), hədəfə yaxınlaşanda güclənir
  const D=q.tgt?Math.hypot(q.tgt.p.x-q.p.x,q.tgt.p.z-q.p.z):99,rc=q.alert&&!big?Math.max(md==='r'?m.rc:0,q.see?clamp((5.5-D)/3)*.85:0):0;m.dr+=(rc-m.dr)*Math.min(1,dt*4);if(m.dr>.01){m.ta+=dt*26;mSample(MO.c.w3,m.ta,!m.mir,WB);mMix(WA,WB,m.dr,5,10)}
  // zərbə: hazırlıq → təmas anı oyunun zərbə anına düşür
  let lg=0;if(q.atk>=0){if(!m.at||q.atk<m.la){m.at=MO.c[pick(['a0','a1'])];m.am=Math.random()<.5}m.la=q.atk;const hT=big?.55:.34,du=big?1.15:.75,cf=m.at.n==='a0'?18:11,t=q.atk<hT?q.atk/hT*cf:cf+(q.atk-hT)/(du-hT)*(m.at.f-1-cf),w=Math.min(sstep(0,.13,q.atk),sstep(0,.22,du-q.atk));mSample(m.at,t,m.am,WB);mMix(WA,WB,w*.85,1,2);mMix(WA,WB,w,5,10);if(big){mSample(m.at,t,!m.am,WB);mMix(WA,WB,w,...(m.am?[8,10]:[5,7]))}lg=w*(.18+.22*Math.sin(clamp(q.atk/hT/1.6)*Math.PI))}else m.la=9;
  // duruş: hər yoluxmuşun öz donqarlığı, baş əyrisi; güllə dəyəndə bədən silkələnir
  const hn=(md==='r'?m.hn+.1:m.hn*.45)*(1-(m.bl>0?m.bl*.5:0))+lg-q.hx*.95-(q.scr>0?.4:0),hy=q.hy*1.1,br=Math.sin(q.dt*1.6+q.id)*.02;
  mTurn(1,hn*.45,hy*.4,0);for(const k of[2,5,6,7,8,9,10])mTurn(k,hn+br,hy,0);mTurn(3,hn*.6-q.hx*.4,hy+m.ly*.5,m.ll*.5);mTurn(4,hn*.25-q.hx*.6+(q.scr>0?-.15:0),hy*1.3+m.ly,m.ll);
  if(big)for(const[k,a]of[[5,.34],[6,.2],[8,-.34],[9,-.2]])mTurn(k,0,0,a);
  mApply(r);if(q.scr>0)for(const k of'LR'){const sd=k==='L'?1:-1,v=Math.sin(q.dt*30)*.05;ua.set(sd*.95,-.25+v,-.1);fa.set(sd*.6,.55,.5);r.armDir(k,ua,fa)}}
// ---------------- RAGDOLL: 16 nöqtə, Verlet, oynaq hədləri ----------------
const RB=['root','upperleg.L','upperleg.R','lowerleg.L','lowerleg.R','foot.L','foot.R','spine','neck','head','upperarm.L','upperarm.R','lowerarm.L','lowerarm.R','wrist.L','wrist.R'],
 RR=[.12,.1,.1,.065,.065,.06,.06,.13,.08,.1,.085,.085,.05,.05,.045,.045],
 RC=[[0,1],[0,2],[1,2],[1,3],[2,4],[3,5],[4,6],[0,7],[7,8],[8,9],[7,10],[7,11],[8,10],[8,11],[10,11],[10,12],[11,13],[12,14],[13,15],[1,7],[2,7],[1,10,.35],[2,11,.35],[1,11,.35],[2,10,.35]],
 RS=[[1,5],[2,6],[0,9],[10,14],[11,15],[3,4],[5,6]],RM=[[7,9,.86],[0,8,.88],[1,5,.45],[2,6,.45],[10,14,.4],[11,15,.4],[3,4,.55],[0,14,.7],[0,15,.7]];
function ragInit(q,dir,part,pw){const r=q.r,s=r.root.scale.x,K=kitRig(r.k),p=new Float64Array(48),o=new Float64Array(48);r.root.updateMatrixWorld(true);for(let i=0;i<16;i++){r.B[RB[i]].getWorldPosition(mv1);p[i*3]=mv1.x;p[i*3+1]=mv1.y;p[i*3+2]=mv1.z}
  const J=RB.map(n=>K.J(n).multiplyScalar(s)),L=(a,b)=>J[a].distanceTo(J[b]);
  for(const[a,b]of[[1,3],[3,5],[2,4],[4,6],[10,12],[12,14],[11,13],[13,15],[8,9]]){const d=Math.hypot(p[b*3]-p[a*3],p[b*3+1]-p[a*3+1],p[b*3+2]-p[a*3+2]),l=L(a,b);if(d<l*.3){p[b*3]=p[a*3];p[b*3+1]=p[a*3+1]-l;p[b*3+2]=p[a*3+2]}}
  const h=1/60,vx=q.v.x,vz=q.v.z,hd=part===1,dx=dir?dir.x:0,dz=dir?dir.z:0,tw=rnd(-1,1)*pw*.35;
  for(let i=0;i<16;i++){let k=dir?(hd?(i===9?1.5:i===8?.9:i===7||i===10||i===11?.45:.05):part===2?(i===3||i===5?.9:i===1?.5:.15):(i===7||i===8?1:i===10?1+tw*.5:i===11?1-tw*.5:i===9?.6:i===0?.45:i>11?.5:.12)):0;k*=pw;
    o[i*3]=p[i*3]-(vx*.85+dx*k+rnd(-.25,.25))*h;o[i*3+1]=p[i*3+1]-(rnd(-.2,.2)+(k>2?.5:0))*h;o[i*3+2]=p[i*3+2]-(vz*.85+dz*k+rnd(-.25,.25))*h}
  const C=RC.map(c=>[c[0]*3,c[1]*3,L(c[0],c[1]),c[2]||1]),S=RS.map(c=>[c[0]*3,c[1]*3,Math.hypot(p[c[0]*3]-p[c[1]*3],p[c[0]*3+1]-p[c[1]*3+1],p[c[0]*3+2]-p[c[1]*3+2])]),M=RM.map(c=>[c[0]*3,c[1]*3,L(c[0],c[1])*c[2]]);
  const k0=[];for(const n of MB)k0.push(r.B[n].quaternion.clone());
  q.rg={p,o,C,S,M,t:0,ac:0,sl:0,done:false,tau:hd?.07:rnd(.12,.34),sz:s*r.hipH/.95,k0,g:new Float64Array(16).fill(q.p.y),n:0,rp:r.B.root.position.clone(),hit:0,fw:Math.sin(q.yaw),fz:Math.cos(q.yaw)}}
const rv=(p,a,b,o)=>o.set(p[b*3]-p[a*3],p[b*3+1]-p[a*3+1],p[b*3+2]-p[a*3+2]),fL=V3(),xL=V3(),yL=V3();
function ragStep(g,q){const{p,o,C,S,M}=g,h=1/60,G_=9.8*h*h;g.t+=h;g.n++;const dr=g.hit?.985:.996;let e=0;
  for(let i=0;i<48;i+=3){const vx=(p[i]-o[i])*dr,vy=(p[i+1]-o[i+1])*dr,vz=(p[i+2]-o[i+2])*dr;e+=vx*vx+vy*vy+vz*vz;o[i]=p[i];o[i+1]=p[i+1];o[i+2]=p[i+2];p[i]+=vx;p[i+1]+=vy-G_;p[i+2]+=vz}
  const mk=Math.exp(-g.t/g.tau)*.45,fix=(a,b,l,k)=>{const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,f=(d-l)/d*.5*k;p[a]+=x*f;p[a+1]+=y*f;p[a+2]+=z*f;p[b]-=x*f;p[b+1]-=y*f;p[b+2]-=z*f};
  if(g.n%3===1)for(let i=0;i<16;i++)g.g[i]=supportY(p[i*3],p[i*3+2],Math.min(p[i*3+1],q.p.y+.5),.02);
  if(mk>.01)for(const c of S)fix(c[0],c[1],c[2],mk);
  for(let it=0;it<9;it++){for(const c of C)fix(c[0],c[1],c[2],c[3]);for(const c of M){const x=p[c[1]]-p[c[0]],y=p[c[1]+1]-p[c[0]+1],z=p[c[1]+2]-p[c[0]+2];if(x*x+y*y+z*z<c[2]*c[2])fix(c[0],c[1],c[2],.7)}
    // diz yalnız arxaya, dirsək yalnız qabağa bükülür
    for(const[l,rr,up,a,sg]of[[1,2,7,[1,3,5,2,4,6],1],[10,11,8,[10,12,14,11,13,15],-1]]){rv(p,rr,l,xL);rv(p,l===1?0:7,up,yL);fL.crossVectors(xL,yL).normalize().multiplyScalar(sg);for(let k=0;k<6;k+=3){const A=a[k]*3,B=a[k+1]*3,D=a[k+2]*3,d=(p[B]-(p[A]+p[D])/2)*fL.x+(p[B+1]-(p[A+1]+p[D+1])/2)*fL.y+(p[B+2]-(p[A+2]+p[D+2])/2)*fL.z;if(d<.012){const f=(.012-d)*.4;for(const[I,w]of[[B,1],[A,-.5],[D,-.5]]){p[I]+=fL.x*f*w;p[I+1]+=fL.y*f*w;p[I+2]+=fL.z*f*w}}}}
    for(let i=0;i<16;i++){const y=g.g[i]+RR[i]*g.sz;if(p[i*3+1]<y){p[i*3+1]=y;if(it===8){const fr=i===5||i===6?.35:.5;o[i*3]+=(p[i*3]-o[i*3])*fr;o[i*3+2]+=(p[i*3+2]-o[i*3+2])*fr;const v=y-o[i*3+1];if(v<-.02&&(i===7||i===0||i===9)&&!g.hit){g.hit=1;sound('step',q.p,.9,{rate:.7});sound('punch',q.p,.45)}o[i*3+1]=y}}}}
  if(g.n%2)for(const i of[0,7,9,3,4,12,13]){mv1.set(p[i*3],p[i*3+1],p[i*3+2]);const x=mv1.x,z=mv1.z;if(resolve(mv1,RR[i]*g.sz+.02,p[i*3+1]-.35,.5)){p[i*3]=mv1.x;p[i*3+2]=mv1.z;o[i*3]+=mv1.x-x;o[i*3+2]+=mv1.z-z;o[i*3]+=(p[i*3]-o[i*3])*.6;o[i*3+2]+=(p[i*3+2]-o[i*3+2])*.6}}
  g.sl=e<2.2e-5?g.sl+1:0;if(g.sl>14||g.t>4.5)g.done=true}
const bA=new THREE.Matrix4(),bB=new THREE.Matrix4(),qi=new THREE.Quaternion(),rfr=(x,y,o)=>{const z=mv1.crossVectors(x,y).normalize();y=mv2.crossVectors(z,x).normalize();return o.makeBasis(x.normalize(),y,z)};
const rW=MB.map(()=>new THREE.Quaternion()),RD=[,,,,,[10,12],[12,14],,[11,13],[13,15],,[1,3],[3,5],,[2,4],[4,6]];
function ragPose(q){const g=q.rg,p=g.p,r=q.r,R=r.root,B=r.B,K=kitRig(r.k),s=R.scale.x;R.position.set(p[0],Math.min(q.p.y,g.g[0]),p[2]);R.rotation.y=q.yaw;qi.setFromAxisAngle(Y1,-q.yaw);
  const fr=(a,b,c,d,X,Y,w)=>{const x=rv(p,a,b,xL).applyQuaternion(qi),y=rv(p,c,d,yL).applyQuaternion(qi);rfr(x,y,bA);rfr(X.clone(),Y.clone(),bB);w.setFromRotationMatrix(bA.multiply(bB.transpose()))};
  fr(2,1,0,7,K.hl.clone().sub(K.hr),K.sp,rW[0]);fr(11,10,7,8,K.sl.clone().sub(K.sr),K.sn,rW[2]);rW[1].copy(rW[0]).slerp(rW[2],.5);
  const dirQ=(par,rest,a,b,w)=>{mv1.copy(rest).applyQuaternion(rW[par]).normalize();rv(p,a,b,mv2).applyQuaternion(qi).normalize();w.setFromUnitVectors(mv1,mv2).multiply(rW[par])};
  dirQ(2,K.nh,8,9,rW[3]);rW[4].copy(rW[3]);for(let i=5;i<17;i++)if(RD[i])dirQ(MP[i],K.d[i],...RD[i],rW[i]);
  const w=sstep(0,.16,g.t);for(let i=0;i<17;i++){const b=B[MB[i]];if(!RD[i]&&i>4){b.quaternion.copy(g.k0[i]);continue}if(i===4){b.quaternion.copy(g.k0[4]).slerp(mq.setFromEuler(_e.set(.12,q.fs*.7,q.fs*.3)),sstep(0,.7,g.t));continue}if(i)mq.copy(rW[MP[i]]).invert().multiply(rW[i]);else mq.copy(rW[0]);if(w<1)b.quaternion.copy(g.k0[i]).slerp(mq,w);else b.quaternion.copy(mq)}
  B.root.position.set(0,(p[1]-R.position.y)/s,0);setE(B.jaw,.35)}
function deathZ(q,dt){const g=q.rg;if(!g)return;if(g.done)return;g.ac=Math.min(g.ac+dt,.1);let n=0;while(g.ac>=1/60&&!g.done&&n++<5){g.ac-=1/60;ragStep(g,q)}ragPose(q)}
