// ---------- ÇƏKMƏ ƏMRLƏRİNİN BİRLƏŞDİRİLMƏSİ: eyni materiallı hərəkətsiz dünya parçaları ortaq buferdə saxlanır və bir əmrlə çəkilir.
// Hər parça əvvəlki kimi ayrıca yoxlanır (məsafə, Frustum, Occlusion, əks olunma siyahısı), yalnız görünənlərin indeks aralıqları çəkilir.
// Görüntü eynidir; prosessor hər parça üçün material, bufer və matrisi yenidən qurmur ----------
const BT={H:[],G:[],cur:null,ex:null,sub:0,dr:0,g:null,mb:0};
function btHook(){const g=BT.g=renderer.getContext(),f=g.drawElements;BT.ex=g.getExtension('WEBGL_multi_draw');
  g.drawElements=function(m,c,t,o){const H=BT.cur;if(H===null)return f.call(g,m,c,t,o);BT.cur=null;BT.sub+=H.p;BT.dr++;const b=t===5125?4:2,S=H.s,N=H.n,k=H.k;
    if(BT.ex&&k>1){for(let i=0;i<k;i++)S[i]*=b;BT.ex.multiDrawElementsWEBGL(m,N,0,t,S,0,k);for(let i=0;i<k;i++)S[i]/=b}else for(let i=0;i<k;i++)f.call(g,m,N[i],t,S[i]*b)}}
// aralıq siyahısı: bitişik aralıqlar birləşir
const btL=n=>({s:new Int32Array(n),n:new Int32Array(n),k:0,t:0,p:0});
function btAdd(L,s,c){if(!c)return;if(L.k&&L.s[L.k-1]+L.n[L.k-1]===s)L.n[L.k-1]+=c;else{if(L.k>=L.s.length){const a=new Int32Array(L.k*2),b=new Int32Array(L.k*2);a.set(L.s);b.set(L.n);L.s=a;L.n=b}L.s[L.k]=s;L.n[L.k++]=c}L.t+=c}
// parçanın hazırkı detal səviyyəsinə uyğun indeksləri
function btPut(L,m){L.p++;const b=m.bt;if(b.e){for(const q of b.e.B){const r=q.r[q.l];btAdd(L,b.o[q.l]+r[0],r[1]-r[0])}}else if(b.lo&&m.geometry===m.userData.lo)btAdd(L,b.lo[0],b.lo[1]);else btAdd(L,b.s,b.c)}
// Frustum yoxlaması: birləşmiş obyektin yerinə hissələri yoxlanır. Yaxındakılar (əsas kamera) ayrıca çəkilir ki, arxadakı piksellər boş yerə hesablanmasın
const BTN=24;
function btSee(F,o){const H=o.userData.bt,sh=F===moon.shadow._frustum||F===flash.shadow._frustum;if(o===H.b)return !sh&&H.V[1].t>0;const A=sh?H.S:H.V[0],B=H.V[1];A.k=A.t=A.p=0;if(!sh)B.k=B.t=B.p=0;_btS.copy(H.sp).applyMatrix4(o.matrixWorld);if(!F.intersectsSphere(_btS))return false;
  const Q_=H.q,c=FRC.c;let n=0;for(const m of H.L){if(!m.visible||!F.intersectsObject(m))continue;const s=m.userData.fbs;let d=0;if(!sh&&s){const x=s.center.x-c.x,y=s.center.y-c.y,z=s.center.z-c.z;d=Math.sqrt(x*x+y*y+z*z)}m.bt.d=d;let i=n++;while(i>0&&Q_[i-1].bt.d>d){Q_[i]=Q_[i-1];i--}Q_[i]=m}
  if(!n)return false;let f=-1;for(let i=0;i<n;i++){const m=Q_[i];if(sh||m.bt.d<BTN)btPut(A,m);else{if(f<0)f=i;btPut(B,m)}}
  if(!sh){if(A.t)o.boundingSphere.copy(Q_[0].geometry.boundingSphere);if(f>=0)H.b.boundingSphere.copy(Q_[f].geometry.boundingSphere)}return A.t>0}
const _btS=new THREE.Sphere();
// L — meşlər. Yalnız eyni material, atribut, qat və matrisli, şəffaf olmayan parçalar birləşir
function batchInit(L){const G_=new Map();for(const m of L){const g=m.geometry,M_=m.material,l=m.userData.lo;if(m.bt||!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||Array.isArray(M_)||M_.transparent||!g.index||g.groups.length||g.morphAttributes.position||m.renderOrder||m.customDepthMaterial||g.attributes.position.count>65535)continue;
    let k=M_.uuid+m.layers.mask+(m.castShadow?'c':'')+(m.receiveShadow?'r':'')+(m.parent?m.parent.id:'')+m.matrixWorld.elements.map(x=>x.toFixed(3)).join(),ok=true;for(const a in g.attributes){const t=g.attributes[a];if(t.isInterleavedBufferAttribute||t.usage!==THREE.StaticDrawUsage)ok=false;k+=a+t.itemSize+t.normalized+t.array.constructor.name}if(!ok)continue;let a=G_.get(k);if(!a)G_.set(k,a=[]);a.push(m)}
  const LE=new Map(LODL.map(e=>[e.m,e]));
  for(const a of G_.values()){if(a.length<2)continue;const c=m=>m.geometry.boundingSphere.center;a.sort((p,q)=>Math.floor(c(p).z/60)-Math.floor(c(q).z/60)||c(p).x-c(q).x);let o=[],n=0;for(const m of a){const v=m.geometry.attributes.position.count;if(n+v>65535){btMake(o,LE);o=[];n=0}o.push(m);n+=v}btMake(o,LE)}}
function btMake(L,LE){if(L.length<2)return;const g=new THREE.BufferGeometry(),G0=L[0].geometry;for(const a in G0.attributes){const t=G0.attributes[a];let n=0;for(const m of L)n+=m.geometry.attributes[a].array.length;const A=new t.array.constructor(n);let o=0;for(const m of L){const x=m.geometry.attributes[a].array;A.set(x,o);o+=x.length}g.setAttribute(a,new THREE.BufferAttribute(A,t.itemSize,t.normalized))}
  // indekslər: bütün detal səviyyələri bir buferdə, oyun gedərkən heç nə ötürülmür
  const P_=[];let v=0,o=0;const put=x=>{P_.push([x,v,o]);const s=o;o+=x.length;return s};for(const m of L){const e=LE.get(m),b=m.bt={d:0};if(e){b.e=e;b.o=[];const S=new Map();for(const x of e.L){if(!S.has(x))S.set(x,put(x));b.o.push(S.get(x))}e.L=null}else{b.c=m.geometry.index.count;b.s=put(m.geometry.index.array);if(m.userData.lo){const x=m.userData.lo.index.array;b.lo=[put(x),x.length]}}v+=m.geometry.attributes.position.count}
  const I_=new Uint16Array(o);for(const[x,v0,s]of P_)for(let i=0;i<x.length;i++)I_[s+i]=x[i]+v0;g.setIndex(new THREE.BufferAttribute(I_,1));
  const sp=L[0].geometry.boundingSphere.clone();for(const m of L)sp.union(m.geometry.boundingSphere);g.boundingSphere=sp;g.boundingBox=L.reduce((b,m)=>{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();return b.union(m.geometry.boundingBox)},new THREE.Box3());
  const H={L,q:new Array(L.length),V:[btL(8),btL(8)],S:btL(8),F:btL(1),sp,b:null,g},m0=L[0];btAdd(H.F,0,o);
  const mk=i=>{const m=new THREE.Mesh(g,m0.material);m.matrixAutoUpdate=false;m.matrix.copy(m0.matrix);m.matrixWorld.copy(m0.matrixWorld);m.layers.mask=m0.layers.mask;m.castShadow=m0.castShadow&&!i;m.receiveShadow=m0.receiveShadow;m.boundingSphere=sp.clone();m.userData.bt=H;m.userData.see=btSee;m.userData.fbs=sp;
    const on=l=>{BT.cur=m.frustumCulled?l:i?BTZ:H.F;g.setDrawRange(0,BT.cur.t)};m.onBeforeRender=()=>on(H.V[i]);m.onAfterRender=()=>{BT.cur=null};m.onBeforeShadow=()=>on(H.S);m.onAfterShadow=()=>{BT.cur=null};(m0.parent||scene).add(m);return m};H.a=mk(0);H.b=mk(1);btAdd(H.V[0],0,o);
  // parçaların öz buferləri artıq lazım deyil: yalnız ölçüləri qalır
  const stub=x=>{const s=new THREE.BufferGeometry();s.boundingSphere=x.boundingSphere;s.boundingBox=x.boundingBox;return s};for(const m of L){const u=m.userData;if(m.parent)m.parent.remove(m);if(u.lo){const lo=m.geometry===u.lo;u.hi=stub(u.hi);u.lo=stub(u.lo);m.geometry=lo?u.lo:u.hi}else{const s=stub(m.geometry);if(m.bt.e)m.bt.e.g=s;m.geometry=s}if(m.bt.e)m.bt.e.a=null}
  BT.H.push(H)}
const BTZ=btL(1);
// ---------- hərəkətsiz həndəsənin RAM-dakı nüsxəsi videoçipə ötürülən kimi silinir (kontekst itəndə oyun onsuz da yenidən açılır) ----------
function geoFree(o){const f=function(){BT.mb+=this.array?this.array.byteLength/1048576:0;this.array=null};o.traverse?.(m=>{const g=m.geometry;if(!g||m.isInstancedMesh||m.isSkinnedMesh&&m!==CRW.m||g.userData.fr)return;g.userData.fr=1;BT.G.push(g);if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();for(const a of[...Object.values(g.attributes),g.index])if(a&&a.array&&!a.isInterleavedBufferAttribute&&a.usage===THREE.StaticDrawUsage&&a.array.byteLength>2048)a.onUpload(f)})}
// bütün hərəkətsiz həndəsə yükləmə ekranında videoçipə ötürülür: oyun içində ilk baxışda ötürmə gecikməsi olmur, RAM nüsxəsi dərhal boşalır
async function geoWarm(bar){const S=new THREE.Scene(),C=new THREE.OrthographicCamera(),rt=new THREE.WebGLRenderTarget(4,4),mt=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),L=BT.G.filter(g=>[...Object.values(g.attributes),g.index].some(a=>a&&a.array&&a.array.byteLength>2048)),R=renderer,sh=R.shadowMap.autoUpdate;S.matrixWorldAutoUpdate=false;R.shadowMap.autoUpdate=false;
  for(let i=0;i<L.length;i+=60){const D=[];for(const g of L.slice(i,i+60)){const m=new THREE.Mesh(g,mt);m.frustumCulled=false;D.push([g,g.drawRange.start,g.drawRange.count]);g.setDrawRange(0,3);S.add(m)}R.setRenderTarget(rt);R.render(S,C);for(const[g,s,c]of D)g.setDrawRange(s,c);S.clear();if(bar)await bar(.985,'Xəritə videoçipə ötürülür')}
  R.setRenderTarget(null);R.shadowMap.autoUpdate=sh;rt.dispose();mt.dispose();BT.G.length=0}
