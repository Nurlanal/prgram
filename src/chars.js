// ---------- Personaj verilənlərinin açılması (skinned mesh) ----------
function b64buf(s){if(typeof s!=="string")return s.byteOffset||s.byteLength!==s.buffer.byteLength?s.slice().buffer:s.buffer;const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
async function loadTex(url,srgb){let im=await imgOpen(url);if(DEV.small)im=shrink(im,512);const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Q.aniso;t.generateMipmaps=true;t.needsUpdate=true;return t}
// silah tutan əl: skeletdə barmaq sümüyü yoxdur, ona görə barmaqlar dəstək silindrinin ətrafına yüklənmədə bükülür; C — silindrin mərkəzi, h/n/w — əlin oxları (barmaq, ovuc, en)
const HANDS={hero:2,murad:2,elvin:2,aysel:2,forma:2};
function fitHands(j,p,nr,si,sw,curl){const O={},V=a=>new THREE.Vector3(...a);if(/MakeHuman/.test(j.src||'')||j.nh)curl=false;
  for(const s of'LR'){const bi=j.bones.indexOf('wrist.'+s),J=V(j.J[bi]),f=J.clone().sub(V(j.J[j.bones.indexOf('lowerarm01.'+s)])).normalize(),I=[];for(let i=0;i<j.nv;i++){let w=0;for(let k=0;k<4;k++)if(si[i*4+k]===bi)w+=sw[i*4+k];if(w>200)I.push(i)}
    const P=I.map(i=>V([p[i*3],p[i*3+1],p[i*3+2]]).sub(J)),h=V([0,0,0]);[...P].sort((a,b)=>b.dot(f)-a.dot(f)).slice(0,Math.min(60,P.length>>2)).forEach(v=>h.add(v));h.normalize();
    // ovuc normalı: h-yə dik müstəvidə ən nazik istiqamət, aşağı baxan
    const a=V([0,1,0]).addScaledVector(h,-h.y).normalize(),b=h.clone().cross(a);let xx=0,yy=0,xy=0,mx=0,my=0;for(const v of P){mx+=v.dot(a);my+=v.dot(b)}mx/=P.length;my/=P.length;for(const v of P){const x=v.dot(a)-mx,y=v.dot(b)-my;xx+=x*x;yy+=y*y;xy+=x*y}
    const t=.5*Math.atan2(2*xy,xx-yy)+Math.PI/2,n=a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));if(n.y>0)n.negate();const w=h.clone().cross(n),sg=s==='L'?-1:1;
    let L=0;for(const v of P)L=Math.max(L,v.dot(h));const K=L*.5,r=s==='L'?.027:.021;let zt=-9,yp=-9,ym=9,zc=0,zn=0;for(const v of P){const x=v.dot(h),z=v.dot(w)*sg,y=v.dot(n);if(x>L*.78)zt=Math.max(zt,z);if(Math.abs(x-L*.62)<.02){zc+=z;zn++}}zt+=.004;zc/=zn||1;
    for(const v of P){const x=v.dot(h),z=v.dot(w)*sg,y=v.dot(n);if(z<zt&&Math.abs(x-K)<.018){yp=Math.max(yp,y);ym=Math.min(ym,y)}}
    if(curl){const Cy=yp+r,R=r+(yp-ym)*.42;P.forEach((v,q)=>{const i=I[q];let x=v.dot(h),z=v.dot(w)*sg,y=v.dot(n);const N=V([nr[i*3],nr[i*3+1],nr[i*3+2]]);let nx=N.dot(h),nz=N.dot(w)*sg,ny=N.dot(n);
      if(z>zt){const e=z-zt,A=1.15*Math.min(1,e/.012),c=Math.cos(A),d=Math.sin(A);z=zt+e*c;y+=e*d;[nz,ny]=[nz*c-ny*d,nz*d+ny*c]}
      else if(x>K){const e=x-K,A=Math.min(e/R,2.75),g=e-A*R,d=Cy-y,c=Math.cos(A),u=Math.sin(A);x=K+d*u+g*c;y=Cy-d*c+g*u;[nx,ny]=[nx*c-ny*u,nx*u+ny*c]}
      z*=sg;nz*=sg;v.copy(h).multiplyScalar(x).addScaledVector(n,y).addScaledVector(w,z).add(J);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z;N.copy(h).multiplyScalar(nx).addScaledVector(n,ny).addScaledVector(w,nz);nr[i*3]=N.x;nr[i*3+1]=N.y;nr[i*3+2]=N.z})}
    O[s]={C:h.clone().multiplyScalar(K).addScaledVector(n,yp+r).addScaledVector(w,zc*sg),q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(h,n,w)).invert()}}
  return O}
async function loadChar(j){
  const b=b64buf(j.bin),n=j.nv;let o=0;const take=(T,len)=>{const a=new T(b.slice(o,o+len*T.BYTES_PER_ELEMENT));o+=len*T.BYTES_PER_ELEMENT;return a};
  const q=take(Uint16Array,n*3),uv=take(Uint16Array,n*2),nr=take(Int8Array,n*3),si=take(Uint8Array,n*4),sw=take(Uint8Array,n*4);if(o%2)o++;
  const i0=take(Uint16Array,j.n0*3),i1=take(Uint16Array,j.n1*3);
  const p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=j.lo[k]+q[i*3+k]/65535*(j.hi[k]-j.lo[k]);
  const hand=HANDS[j.name]?fitHands(j,p,nr,si,sw,HANDS[j.name]>1):null;
  const mk=ix=>{const g=new THREE.BufferGeometry();g.setAttribute('position',A.p);g.setAttribute('uv',A.uv);g.setAttribute('normal',A.n);g.setAttribute('skinIndex',A.i);g.setAttribute('skinWeight',A.w);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);return g};
  const A={p:new THREE.BufferAttribute(p,3),uv:new THREE.BufferAttribute(uv,2,true),n:new THREE.BufferAttribute(nr,3,true),i:new THREE.BufferAttribute(si,4),w:new THREE.BufferAttribute(sw,4,true)};
  const [map,nm]=await Promise.all([loadTex(j.tex,true),j.nrm?loadTex(j.nrm,false):null]);
  const mat=new THREE.MeshStandardMaterial({map,normalMap:nm,roughness:.72,metalness:0,alphaTest:.45,side:THREE.DoubleSide});
  if(j.orm){mat.roughnessMap=mat.metalnessMap=mat.aoMap=await loadTex(j.orm,false);mat.roughness=mat.metalness=1}
  return {name:j.name,lods:[mk(i0),mk(i1)],mat,J:j.J,tail:j.tail,par:j.par,bones:j.bones,h:j.hi[1],hand};
}
function makeChar(k,lod=0){
  const root=new THREE.Group(),B={},arr=[];
  k.bones.forEach((n,i)=>{const b=new THREE.Bone(),p=k.par[i],J=k.J[i],q=p<0?[0,0,0]:k.J[p];b.position.set(J[0]-q[0],J[1]-q[1],J[2]-q[2]);arr.push(b);B[n.replace('01','').replace('1-1','')]=b;if(p>=0)arr[p].add(b)});
  const mesh=new THREE.SkinnedMesh(k.lods[lod],k.mat);mesh.add(arr[0]);root.add(mesh);root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(arr),new THREE.Matrix4());mesh.frustumCulled=true;mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.8);
  return {root,mesh,B,k};
}
