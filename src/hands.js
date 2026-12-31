// =====================================================================
//  ƏLLƏR: sümüklü əlcək (MakeHuman, CC0), barmaqlar silahın səthinə
//  dəyənə qədər bükülür; qalın gödəkçə qolu dirsəyə bağlıdır
// =====================================================================
const HD={};
const hq=new THREE.Quaternion(),hq2=new THREE.Quaternion(),hv=V3(),hv2=V3(),hm=new THREE.Matrix4();
// ovuc mərkəzi p, barmaq istiqaməti d, ovuc normalı n → yer və dönmə
function hAnch(p,d,n){const z=V3(...d).normalize().negate(),y=V3(...n).negate();y.addScaledVector(z,-y.dot(z)).normalize();const x=V3().crossVectors(y,z);return{p:V3(...p),q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}}
function handGeo(j,left){const b=b64buf(j.bin),n=j.nv,s=left?-1:1;let o=0;const P=new Int16Array(b,o,n*3);o+=n*6;const N=new Int8Array(b.slice(o,o+n*3));o+=n*3;const U_=new Uint16Array(b.slice(o,o+n*4));o+=n*4;const K_=new Uint8Array(b.slice(o,o+n*4));o+=n*4;const X=new Uint8Array(b.slice(o,o+n*4));o+=n*4;const I_=new Uint16Array(b.slice(o,o+j.nt*6));
  const p=new Float32Array(n*3),c=new Float32Array(n*3),uv=new Float32Array(n*2);for(let i=0;i<n;i++){const x=P[i*3]/5e4,y=P[i*3+1]/5e4,z=P[i*3+2]/5e4,ny=N[i*3+1]/127;p[i*3]=x*s;p[i*3+1]=y;p[i*3+2]=z;N[i*3]*=s;uv[i*2]=x*9;uv[i*2+1]=z*9+y*9;
    // ovuc tərəfi açıq zamşa, üst tərəf tünd dəri; oynaq qatları qaralır
    let k=1;for(let q=1;q<16;q++){const J=j.J[q],D=Math.hypot(x-J[0],y-J[1],z-J[2]);k=Math.min(k,.62+.38*clamp((D-.007)/.010))}
    const t=sstep(-.05,-.45,ny),h=.86+.28*Math.abs(Math.sin(x*310+z*170)*Math.sin(z*290-x*90));for(let q=0;q<3;q++)c[i*3+q]=lerp([.046,.029,.020][q],[.088,.060,.042][q],t)*k*h}
  if(left)for(let i=0;i<I_.length;i+=3){const q=I_[i];I_[i]=I_[i+1];I_[i+1]=q}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(K_,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(X,4,true));g.setIndex(new THREE.BufferAttribute(I_,1));return g}
function sleeveGeo(s){ // z: 0 bilək → 1 dirsək (uzunluğa görə dartılır)
  const A=32,L=64,p=[],u=[],c=[],ix=[],R=(a,z)=>{const w=a+Math.sin(z*7+a)*.35,f1=Math.pow(Math.abs(Math.sin(z*13+Math.sin(a*2+1)*1.3+Math.sin(a*5+z*6)*.25+s)),.42),f2=Math.pow(Math.abs(Math.sin(z*9+w*1.5*s+2)),.7),k=sstep(.10,.22,z);return[lerp(.0415,.072,Math.pow(z,.7))*(1+.05*Math.sin(a*2+z*4))+k*(f1*.0085+f2*.0075-.009),k*(1-f1*.6-f2*.4)]};
  for(let i=0;i<=L;i++){const z=i<2?0:(i-2)/(L-2);for(let a=0;a<=A;a++){const t=a/A*6.2832,[r0,d]=R(t,z);let r=r0;if(i===0)r=.030;else if(i===1)r=.0395;else if(z>.075&&z<.10)r-=.0022;const zz=i===0?.03:z*.30;p.push(Math.cos(t)*r*.94,Math.sin(t)*r*1.04,zz);u.push(a/A,i===0?0:z);const k=(i===0?.12:1)*(1-.5*clamp(d))*(z>.078&&z<.097?.55:1);c.push(.074*k,.082*k,.044*k)}}
  for(let i=0;i<L;i++)for(let a=0;a<A;a++){const q=i*(A+1)+a;ix.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<=L;i++){const a=i*(A+1),b=a+A;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z);n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}return g}
function buildHands(j){if(VMD.arms)return buildArms(j);HD.J=j.J.map(q=>V3(...q));HD.T=j.T.map(q=>V3(...q));HD.ad=V3(...j.ad).negate();HD.ax=j.ax.map(q=>V3(...q));
  const S=256,nf=noiseField(S,48,3,71),wr=noiseField(S,9,4,72),h=new Float32Array(S*S);for(let i=0;i<h.length;i++)h[i]=nf[i]*.5-Math.pow(1-Math.abs(wr[i]-.5)*2,9)*.35;const ln=normalFrom(S,h,2.2);
  // parça qatları: köndələn dartılmış, əyilmiş küy → iti qırışlar (həm relyef, həm kölgə)
  const T_=512,r1=noiseField(T_,5,3,73),r2=noiseField(T_,11,3,74),wv=noiseField(T_,128,2,75),fh=new Float32Array(T_*T_),at=(f,x,y)=>f[((y%T_+T_)%T_)*T_+((x%T_+T_)%T_)],rg=v=>Math.pow(1-Math.min(1,Math.abs(v-.5)*5.2),2);
  for(let y=0;y<T_;y++)for(let x=0;x<T_;x++){const v=y/T_,k=sstep(.07,.2,v),w=Math.sin(x/T_*6.2832)*46;fh[y*T_+x]=-(rg(at(r1,x,(y*1.6+w)|0))*1.0+rg(at(r2,x,(y*1.9-w*.7)|0))*.55)*k-(v>.055&&v<.064?.7:0)+(at(wv,x,y)-.5)*.10}
  const cn=normalFrom(T_,fh,3.4),cc=mkTex(T_,i=>{const q=clamp(1+fh[i]*.30)*(.88+wv[i]*.24)*255;return[q,q,q]});
  HD.gm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,normalMap:ln,normalScale:new THREE.Vector2(.75,.75)});HD.sm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,map:cc,normalMap:cn,normalScale:new THREE.Vector2(1,1),side:THREE.DoubleSide});
  HD.gm.userData.cloth=HD.sm.userData.cloth=1;
  for(const s of['R','L']){const left=s==='L',B=[];for(let i=0;i<16;i++){const b=new THREE.Bone(),q=(i-1)%3,p=i===0?null:q===0?B[0]:B[i-1];const J=HD.J[i],K_=p?HD.J[q===0?0:i-1]:null;b.position.set((J.x-(K_?K_.x:0))*(left?-1:1),J.y-(K_?K_.y:0),J.z-(K_?K_.z:0));p&&p.add(b);B.push(b)}
    {const b=new THREE.Bone();b.position.set(0,0,0);B[0].add(b);B.push(b)}
    const m=new THREE.SkinnedMesh(handGeo(j,left),HD.gm);m.add(B[0]);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(B));m.frustumCulled=false;m.receiveShadow=false;const sl=new THREE.Mesh(sleeveGeo(left?1:-1),HD.sm);sl.frustumCulled=false;const g=new THREE.Group();g.add(m,sl);VM.root.add(g);HD[s]={g,m,sl,B,left,c:new Float32Array(16),q:new THREE.Quaternion(),el:V3()}}}
function setCurl(H,c){for(let i=1;i<16;i++){const a=HD.ax[i];hv.set(a.x,H.left?-a.y:a.y,H.left?-a.z:a.z);H.B[i].quaternion.setFromAxisAngle(hv,c[i])}}
// silah səthindən nöqtələr (sıxlıq ≈4 mm)
function gunPts(sets){const o=[],a=V3(),b=V3(),c=V3(),e=V3();for(const s of sets)for(const[,g]of s){const P=g.attributes.position,I=g.index?g.index.array:null,n=I?I.length:P.count;for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,I?I[i]:i);b.fromBufferAttribute(P,I?I[i+1]:i+1);c.fromBufferAttribute(P,I?I[i+2]:i+2);const ar=e.crossVectors(hv.copy(b).sub(a),hv2.copy(c).sub(a)).length()/2,k=Math.min(900,Math.ceil(ar/2.2e-5));for(let q=0;q<k;q++){let u=(q*.7548776662+.37)%1,v=(q*.5698402910+.61)%1;if(u+v>1){u=1-u;v=1-v}o.push([a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v,a.z+(b.z-a.z)*u+(c.z-a.z)*v])}}}return o}
const FR=q=>q===0?.0115:.0092;
const OPX=V3(-1,0,0);function fingerPts(c,q,out){const R=q?hq.identity():hq.setFromAxisAngle(OPX,c[0]);let p=hv.copy(HD.J[1+q*3]);for(let k=0;k<3;k++){const i=1+q*3+k;R.multiply(hq2.setFromAxisAngle(HD.ax[i],c[i]));hv2.copy(HD.T[i]).sub(HD.J[i]).applyQuaternion(R);for(let e=1;e<=4;e++){const t=e/4,x=out[k*4+e-1];x[0]=p.x+hv2.x*t;x[1]=p.y+hv2.y*t;x[2]=p.z+hv2.z*t}p.add(hv2)}return out}
const _fp=Array.from({length:12},()=>[0,0,0]);
// ovuc səthə yaxınlaşır, sonra hər barmaq oynaq-oynaq bükülür
function fitHand(A,pts,left,o={}){hm.compose(A.p,A.q,hv.set(1,1,1)).invert();const m=hm.elements,s=left?-1:1,Q_=[],seen=new Set();for(const p of pts){const x=(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])*s,y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],z=m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14];if(Math.abs(x)>.12||Math.abs(y)>.16||z<-.17||z>.09)continue;const k=(x*220+99|0)*1e6+(y*220+99|0)*1e3+(z*220+99|0);if(seen.has(k))continue;seen.add(k);Q_.push([x,y,z])}
  let sh=0;if(!o.fix){let top=-9;for(const q of Q_)if(Math.abs(q[0])<.030&&q[2]>-.036&&q[2]<.030){const y=q[1]+(Math.abs(q[0])<.012?.002:0);if(y>top)top=y}if(top>-9){sh=top+.0165;for(const q of Q_)q[1]-=sh;A.p.add(hv.set(0,sh,0).applyQuaternion(A.q))}}
  const c=new Float32Array(16),D=Math.PI/180,hit=(q,k0)=>{fingerPts(c,q,_fp);const r=FR(q),r2=r*r;for(let i=k0*4;i<12;i++){const f=_fp[i];for(const p of Q_){const x=f[0]-p[0],y=f[1]-p[1],z=f[2]-p[2];if(x*x+y*y+z*z<r2)return true}}return false};
  c[0]=(o.op||0)*D;for(let q=0;q<5;q++){const mx=q===0?(o.th||[34,40,48]):(o.mx||[84,98,62]),st=q===0?[-6,0,4]:[4,14,8];for(let k=0;k<3;k++)c[1+q*3+k]=st[k]*D;if(o.set&&o.set[q]){for(let k=0;k<3;k++)c[1+q*3+k]=o.set[q][k]*D;continue}
    for(let k=0;k<3;k++){const i=1+q*3+k;while(c[i]<mx[k]*D){c[i]+=4*D;if(hit(q,k)){c[i]-=3*D;break}}}}
  if(o.tt!==undefined)fitThumb(c,Q_,A,o.tt,left);return c}
// baş barmaq: açılma, kök və uc bükülməsi üzrə axtarış. Səthə söykənir, içinə girmir, `top` hündürlüyündən (silah fəzası) yuxarı qalxmır
function fitThumb(c,Q_,A,top,left){const D=Math.PI/180,b=HD.J[1];let N=Q_.filter(q=>Math.hypot(q[0]-b.x,q[1]-b.y,q[2]-b.z)<.098);const st=Math.max(1,N.length/420);N=Array.from({length:Math.min(N.length,420)},(_,i)=>N[i*st|0]);if(!N.length)return;let best=1e9,B=null;const v=V3(),r=FR(0);
  for(let op=-40;op<=90;op+=13)for(let a=-24;a<=48;a+=12)for(let e=0;e<=60;e+=15){c[0]=op*D;c[1]=a*D;c[2]=e*D;c[3]=e*.8*D;fingerPts(c,0,_fp);let s=0;for(let i=1;i<12&&s<best;i++){const f=_fp[i];let m=1;for(const p of N){const x=f[0]-p[0],y=f[1]-p[1],z=f[2]-p[2],d=x*x+y*y+z*z;if(d<m)m=d}m=Math.sqrt(m);s+=m<r*.82?(r*.82-m)*(i<4?4:14):i>5?Math.min(.05,m-r*.82):0;v.set(left?-f[0]:f[0],f[1],f[2]).applyQuaternion(A.q).add(A.p);if(v.y>top)s+=(v.y-top)*5}
    s+=(Math.abs(op-20)*.00006+Math.abs(a)*.00012+e*.00006);if(s<best){best=s;B=[c[0],c[1],c[2],c[3]]}}
  for(let i=0;i<4;i++)c[i]=B[i]}
// yumruq: tutuş nöqtəsində sapın en kəsiyi ölçülür (ellips), dörd barmaq onun səthinə sarınır – nə içinə girir, nə havada qalır
function fitWrap(c,A,pts,y0){let x0=9,x1=-9,z0=9,z1=-9;for(const p of pts)if(Math.abs(p[1]-y0)<.045){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}if(x1<x0)return;const cx=(x0+x1)/2,cz=(z0+z1)/2,rx=Math.max(.006,(x1-x0)/2),rz=Math.max(.006,(z1-z0)/2),rm=Math.min(rx,rz),D=Math.PI/180,v=V3();
  for(let q=1;q<5;q++){let best=1e9,B=null;const i0=1+q*3;for(let a=-4;a<=80;a+=7)for(let b=8;b<=106;b+=7)for(let e=6;e<=72;e+=11){c[i0]=a*D;c[i0+1]=b*D;c[i0+2]=e*D;fingerPts(c,q,_fp);let s=(Math.abs(e-b*.62)+Math.abs(a-34)*.4)*.00003;for(let i=1;i<12&&s<best;i++){const f=_fp[i];v.set(f[0],f[1],f[2]).applyQuaternion(A.q).add(A.p);const k=Math.hypot((v.x-cx)/rx,(v.z-cz)/rz),d=(k-1)*(k<1?rm:Math.hypot(v.x-cx,v.z-cz)/k)-.0098;s+=d<0?-d*9:i>3?d:d*.3}if(s<best){best=s;B=[c[i0],c[i0+1],c[i0+2]]}}
    for(let k=0;k<3;k++)c[i0+k]=B[k]}}
// sağ əlin barmaqları sol əl üçün maneədir (tapança)
function handObst(A,c,left){const o=[];hm.compose(A.p,A.q,hv.set(1,1,1));const M_=hm.clone(),e=V3();for(let q=0;q<5;q++){fingerPts(c,q,_fp);const F=_fp.map(f=>[...f]);for(const f of F)for(let a=0;a<8;a++){e.set((f[0]+Math.cos(a*.785)*.009)*(left?-1:1),f[1]+Math.sin(a*.785)*.009,f[2]).applyMatrix4(M_);o.push([e.x,e.y,e.z])}}return o}
const HP_={open:new Float32Array([0,0,.1,.1,.15,.25,.15,.12,.22,.15,.14,.25,.15,.2,.28,.2]),fist:new Float32Array([0,.45,.6,.7,1.3,1.6,.9,1.35,1.6,.9,1.35,1.6,.9,1.35,1.6,.9])};
function gripsFor(k,d){if(HD.arm)return gripsArm(k,d);const G_=d.grip,F=d.fore,all=gunPts([d.gb,d.gs]),mg=gunPts([d.gm]),o={};
  if(WP[k].melee){o.R=hAnch([0,.10,.016],[0,-.12,-1],[-1,0,0]);o.L=hAnch([0,-.10,.016],[0,-.12,-1],[1,0,0])}
  else if(k==='molotov')o.R=hAnch([0,-.035,.014],[0,-.1,-1],[-1,0,0]);
  else if(k==='frag')o.R=hAnch([0,.004,.014],[0,-.1,-1],[-1,0,0]);
  else if(k==='med'){o.R=hAnch([.12,-.02,.03],[-.05,.1,-1],[-1,0,0]);o.L=hAnch([-.12,-.02,.03],[.05,.1,-1],[1,0,0])}
  else{o.R=hAnch([G_.x,G_.y+(d.lh==='cup'?-.002:-.006),G_.z+.020],[0,-.34,-1],[-1,-.05,.12]);
    if(d.lh!=='cup')o.L=hAnch([F.x,F.y,F.z+.012],d.lh==='pump'?[.45,-.50,-.70]:[.36,-.58,-.72],d.lh==='pump'?[.74,.66,0]:[.88,.46,0])}
  const gun=!WP[k].melee&&!isCon(k);
  o.Rc=fitHand(o.R,all,false,gun?{set:{1:[26,44,22]}}:{});
  if(d.lh==='cup'&&gun)o.L=hAnch([G_.x-.004,G_.y-.012,G_.z+.004],[.10,-.62,-.78],[1,-.02,.10]);
  if(o.L)o.Lc=fitHand(o.L,d.lh==='cup'&&gun?all.concat(handObst(o.R,o.Rc)):all,true,{th:d.lh==='cup'?[6,8,10]:[22,26,30]});
  if(gun&&mg.length&&!WP[k].shell&&k!=='ray'){const M_=d.magP;o.M=d.lh==='cup'?hAnch([M_.x,M_.y-.02,M_.z],[.35,.1,-1],[.25,1,0]):hAnch([M_.x,M_.y-.03,M_.z+.01],[.1,-.2,-1],[1,0,0]);o.Mc=fitHand(o.M,mg,true)}
  if(WP[k].shell){o.M=hAnch([-.012,-.045,-.06],[.55,.25,-.8],[.2,1,0]);o.Mc=new Float32Array([0,.35,.4,.5,.7,.8,.5,.75,.85,.5,.8,.9,.5,.9,1,.6])}
  if(d.bolt){o.B=hAnch(d.bolt,[.35,.15,-1],[.75,-.6,.1]);o.Bc=new Float32Array([0,.3,.4,.5,.9,1.1,.6,1,1.15,.6,1.05,1.2,.6,1.1,1.2,.6])}
  return o}
// əl və qolu silaha bağlayır; dirsək kameraya nisbətən yerində qalır, ona görə silah tərpəndikcə qol bükülür
const HEL={L:V3(-.235,-.40,.02),R:V3(.235,-.43,.12)};
function placeHand(H,A,g,c,on){if(H.arm)return placeArm(H,A,g,c,on);H.g.visible=on;if(!on)return;hm.copy(g.matrix).multiply(A.matrix);H.m.position.setFromMatrixPosition(hm);H.m.quaternion.setFromRotationMatrix(hm);setCurl(H,c);
  const E=HEL[H.left?'L':'R'],w=hv.copy(HD.J[0]);if(H.left)w.x*=-1;w.applyQuaternion(H.m.quaternion).add(H.m.position);H.el.copy(E);H.el.x+=w.x*.35;H.el.y+=(w.y+.12)*.45;H.el.z+=(w.z+.42)*.45;const d=hv2.copy(H.el).sub(w),L=d.length();d.divideScalar(L);
  H.B[16].quaternion.setFromUnitVectors(_a.set(HD.ad.x*(H.left?-1:1),HD.ad.y,HD.ad.z),_b.copy(d).applyQuaternion(hq.copy(H.m.quaternion).invert()));
  H.sl.position.copy(w).addScaledVector(d,.050);const x=_a.set(1,0,0).applyQuaternion(H.m.quaternion),y=_b.crossVectors(d,x).normalize();x.crossVectors(y,d);H.sl.quaternion.setFromRotationMatrix(hm.makeBasis(x,y,d));H.sl.scale.set(1,1,Math.max(.8,L/.30*1.15))}
