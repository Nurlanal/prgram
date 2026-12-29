// ---------- Personaj verilənlərinin açılması (skinned mesh) ----------
function b64buf(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
async function loadTex(url,srgb){const im=new Image();im.src=url;await im.decode();const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true;return t}
async function loadChar(j){
  const b=b64buf(j.bin),n=j.nv;let o=0;const take=(T,len)=>{const a=new T(b.slice(o,o+len*T.BYTES_PER_ELEMENT));o+=len*T.BYTES_PER_ELEMENT;return a};
  const q=take(Uint16Array,n*3),uv=take(Uint16Array,n*2),nr=take(Int8Array,n*3),si=take(Uint8Array,n*4),sw=take(Uint8Array,n*4);if(o%2)o++;
  const i0=take(Uint16Array,j.n0*3),i1=take(Uint16Array,j.n1*3);
  const p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=j.lo[k]+q[i*3+k]/65535*(j.hi[k]-j.lo[k]);
  const mk=ix=>{const g=new THREE.BufferGeometry();g.setAttribute('position',A.p);g.setAttribute('uv',A.uv);g.setAttribute('normal',A.n);g.setAttribute('skinIndex',A.i);g.setAttribute('skinWeight',A.w);g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);return g};
  const A={p:new THREE.BufferAttribute(p,3),uv:new THREE.BufferAttribute(uv,2,true),n:new THREE.BufferAttribute(nr,3,true),i:new THREE.BufferAttribute(si,4),w:new THREE.BufferAttribute(sw,4,true)};
  const [map,nm]=await Promise.all([loadTex(j.tex,true),j.nrm?loadTex(j.nrm,false):null]);
  const mat=new THREE.MeshStandardMaterial({map,normalMap:nm,roughness:.72,metalness:0,alphaTest:.45,side:THREE.DoubleSide});
  if(j.orm){mat.roughnessMap=mat.metalnessMap=mat.aoMap=await loadTex(j.orm,false);mat.roughness=mat.metalness=1}
  return {name:j.name,lods:[mk(i0),mk(i1)],mat,J:j.J,tail:j.tail,par:j.par,bones:j.bones,h:j.hi[1]};
}
function makeChar(k,lod=0){
  const root=new THREE.Group(),B={},arr=[];
  k.bones.forEach((n,i)=>{const b=new THREE.Bone(),p=k.par[i],J=k.J[i],q=p<0?[0,0,0]:k.J[p];b.position.set(J[0]-q[0],J[1]-q[1],J[2]-q[2]);arr.push(b);B[n.replace('01','').replace('1-1','')]=b;if(p>=0)arr[p].add(b)});
  const mesh=new THREE.SkinnedMesh(k.lods[lod],k.mat);mesh.add(arr[0]);root.add(mesh);root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(arr),new THREE.Matrix4());mesh.frustumCulled=true;mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.8);
  return {root,mesh,B,k};
}
