// =====================================================================
//  ANA XARAKTERİN YERİŞİ (h0) və YOLDAŞLARIN ƏLBƏYAXA DÖYÜŞÜ (g0 duruş, k0–k3 zərbələr)
// =====================================================================
const GA={ph:null,q:new THREE.Quaternion()};
// klipin fazası oyunun addım fazasına bağlanır: sol bud ən qabaqda olan kadr = π/2
function gaPh(){const c=MO.c.h0;let b=9,k=0;for(let i=0;i<c.f;i++){mSample(c,i,false,WA);const a=2*Math.atan2(WA[44],WA[47]);if(a<b){b=a;k=i}}return GA.ph=k-c.f/4}
function heroLegs(m,w){const r=m.r,B=r.B,c=MO.c.h0,K=kitRig(r.k),G=GA.ph??gaPh();mSample(c,m.ph/6.28318*c.f+G,false,WA,PA);cAmp(c,false,1.2);
  GA.q.copy(B.root.quaternion).invert();let lo=1e9;for(const[h,a,b]of[[K.hl,11,12],[K.hr,14,15]]){for(let i=a;i<a+3;i++)mqW[i].fromArray(WA,i*4).multiply(K.A[i]);const T=B[MB[a]],S=B[MB[a+1]],F=B[MB[a+2]];
    T.quaternion.slerp(mq.copy(GA.q).multiply(mqW[a]),w);S.quaternion.slerp(mq.copy(mqW[a]).invert().multiply(mqW[a+1]),w);F.quaternion.slerp(mq.copy(mqW[a+1]).invert().multiply(mqW[a+2]),w);
    lo=Math.min(lo,mv1.copy(h).applyQuaternion(B.root.quaternion).y+mv1.copy(K.d[a]).applyQuaternion(mqW[a]).y+mv1.copy(K.d[b]).applyQuaternion(mqW[b]).y)}
  B.root.position.y=lerp(B.root.position.y,K.ank+Math.max(0,PA[3])*K.leg-lo,w)}
const legW=m=>{const sp=m.v.length(),lf=m.v.x*Math.sin(m.yaw)+m.v.z*Math.cos(m.yaw);return m.cr>.6||sp<.05?0:clamp(sp/.8)*(1-clamp((sp-3.4)/1.4))*(1-clamp(m.cr*2))*clamp(Math.abs(lf)/sp*2.2-1)};
// yoldaş yaxına girən yoluxmuşu yumruq və təpiklə vurur; silah həmin an çiynində asılı qalır
const KS=[['k0',11,1.45],['k3',10,1.45],['k1',18,1.6],['k2',15,1.8]];
function melM(m,q,show){const k=show?pick(KS):pick(KS.slice(0,q&&q.boss?2:4));m.mel={c:MO.c[k[0]],h:k[1],r:k[2],t:0,q,mir:Math.random()<.4,hit:!!show,sh:show}}
function melUpd(m,dt){m.mcd=(m.mcd||0)-dt;const e=m.mel;
  if(!e){const q=m.tz;if(q&&!q.dead&&m.mcd<=0&&!m.act&&!(m.rl>0&&m.cr>.3)&&!m.ride&&q.p.distanceTo(m.p)<1.75&&Math.abs(q.p.y-m.p.y)<1)melM(m,q);else{
      // sakitlikdə bir nəfər məşq edir (faylın ardıcıllığı: duruş → zərbələr)
      m.calm=!m.tz&&!m.act&&m.v.length()<.15&&!G.nearZ&&!m.av&&!m.lk?(m.calm||0)+dt:0;if(m.calm>(m.cwt??=rnd(9,22))&&!M.some(w=>w!==m&&w.sb>0)){m.calm=0;m.cwt=rnd(25,50);m.sb=rnd(6,10)}if(m.sb>0){m.sb-=dt;if(m.tz||m.act||m.v.length()>.6||G.nearZ||m.down)m.sb=0;else if((m.sbn=(m.sbn??1)-dt)<0){m.sbn=rnd(.7,1.8);melM(m,null,1)}}}}
  else{e.t+=dt*30*1.35;const q=e.q;if(q&&!q.dead){m.aimY=turn(m.aimY,Math.atan2(q.p.x-m.p.x,q.p.z-m.p.z),dt*14);if(e.t<e.h+4)m.v.multiplyScalar(Math.exp(-dt*8))}
    if(!e.hit&&e.t>=e.h){e.hit=1;if(q&&!q.dead&&q.p.distanceTo(m.p)<e.r+.55){_a.set(q.p.x-m.p.x,0,q.p.z-m.p.z).normalize();hurtZ(q,26*DDA.mate,_a,Math.random()<.4?1:0,m);if(!q.dead&&q.t!=='bru'){q.stag=Math.max(q.stag,.75);q.v.x+=_a.x*3.4;q.v.z+=_a.z*3.4;if(q.atk>=0)q.atk=-1,q.cd=.7}sound('punch',m.p,.8)}}
    if(e.t>=e.c.f-1||m.down||m.act){m.mel=null;m.mcd=e.sh?0:rnd(.5,1)}}
  const on=m.mel||m.sb>0?1:0;m.mw=clamp((m.mw||0)+(on?dt*9:-dt*4))}
function melPose(m,dt){const w=sstep(0,1,m.mw||0);if(w<=0)return;m.gt=(m.gt??rnd(40))+dt*26;mSample(MO.c.g0,m.gt,false,WA,PA);const e=m.mel;if(e){mSample(e.c,e.t,e.mir,WB,PB);const u=Math.min(sstep(0,4,e.t),sstep(0,6,e.c.f-1-e.t));mMix(WA,WB,u);for(let k=0;k<4;k++)PA[k]=lerp(PA[k],PB[k],u)}
  const mv=clamp(m.v.length()/1.2);poseBlend(m.r,w);const g=m.g.group;if(!SH.safe&&w>.35){const B=m.r.B;m.r.root.updateMatrixWorld(true);g.position.set(-.12,.02,-.2).applyMatrix4(B.spine.matrixWorld);m.r.root.worldToLocal(g.position);g.rotation.set(.9,Math.PI/2,1.2);g.updateMatrix()}}
{const a0=animM;animM=(m,dt)=>{if(m!==HERO&&!m.down&&MATES.includes(m.d)){melUpd(m,dt);a0(m,dt);melPose(m,dt)}else{a0(m,dt);
  // silahsız gəzən ana xarakter: bütün bədən yazıdakı kimi yeriyir
  if(m===HERO&&!m.down&&!m.g.group.visible&&!P.sit){const w=legW(m);if(w>0){mSample(MO.c.h0,m.ph/6.28318*MO.c.h0.f+(GA.ph??gaPh()),false,WA,PA);poseBlend(m.r,w)}}}}}
