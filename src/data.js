// =====================================================================
//  Sıxılmış məlumat bloklarının oxunuşu (tools/build.py: raw-deflate + base85)
// =====================================================================
const b64u=s=>{s=s.trim();if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);const a=atob(s),n=a.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=a.charCodeAt(i);return u};
function inflate(S,size){const O=new Uint8Array(size);let ip=0,op=0,bb=0,bn=0;const LB=[],LE=[],DB=[],DE=[],ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  for(let i=0,b=3;i<28;i++){LE[i]=i<8?0:(i-4)>>2;LB[i]=b;b+=1<<LE[i]}LB[28]=258;LE[28]=0;for(let i=0,b=1;i<30;i++){DE[i]=i<4?0:(i-2)>>1;DB[i]=b;b+=1<<DE[i]}
  const bits=n=>{while(bn<n){bb|=S[ip++]<<bn;bn+=8}const v=bb&(1<<n)-1;bb>>>=n;bn-=n;return v};
  // 15 bitlik birbaşa cədvəl: (uzunluq<<16 | simvol)
  const mk=L=>{let mx=1;for(const l of L)if(l>mx)mx=l;const T=new Uint32Array(1<<mx),c=new Uint16Array(17),nx=new Uint16Array(17);for(const l of L)if(l)c[l]++;for(let i=1,k=0;i<17;i++){k=k+c[i-1]<<1;nx[i]=k}for(let s=0;s<L.length;s++){const l=L[s];if(!l)continue;let k=nx[l]++,r=0;for(let i=0;i<l;i++){r=r<<1|k&1;k>>=1}for(;r<1<<mx;r+=1<<l)T[r]=l<<16|s}T.m=mx;return T};
  const sym=T=>{while(bn<T.m){bb|=(ip<S.length?S[ip]:0)<<bn;ip++;bn+=8}const e=T[bb&(1<<T.m)-1],l=e>>>16;bb>>>=l;bn-=l;return e&65535};
  for(let fin=0;!fin;){fin=bits(1);const ty=bits(2);if(!ty){ip-=bn>>3;bb=bn=0;const n=S[ip]|S[ip+1]<<8;ip+=4;O.set(S.subarray(ip,ip+n),op);op+=n;ip+=n;continue}
    let H,D;if(ty===1){const l=new Uint8Array(288);l.fill(8,0,144);l.fill(9,144,256);l.fill(7,256,280);l.fill(8,280);H=mk(l);D=mk(new Uint8Array(30).fill(5))}else{const a=bits(5)+257,b=bits(5)+1,c=bits(4)+4,k=new Uint8Array(19);for(let i=0;i<c;i++)k[ORD[i]]=bits(3);const K=mk(k),l=new Uint8Array(a+b);for(let i=0;i<a+b;){const s=sym(K);if(s<16)l[i++]=s;else{const v=s===16?l[i-1]:0;let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(r--)l[i++]=v}}H=mk(l.subarray(0,a));D=mk(l.subarray(a))}
    for(;;){const s=sym(H);if(s<256)O[op++]=s;else if(s===256)break;else{const n=LB[s-257]+bits(LE[s-257]),q=sym(D),d=DB[q]+bits(DE[q]);let f=op-d;if(d>=n){O.copyWithin(op,f,f+n);op+=n}else for(const e=op+n;op<e;)O[op++]=O[f++]}}}
  return O}
// şəkil hazırdır? Yaddaşı az telefon və köhnə WebView eyni anda çox decode() sorğusunu rədd edir, şəkil isə sağlamdır
// köhnə WebView (88-dən əvvəl) decode()-u kadr növbəsində, çox yavaş edir və nəticəni saxlamır: orada yalnız yüklənmə gözlənilir
const OLDW=!!(window.CMP&&CMP.is);let imN=0;const imQ=[];
async function imReady(im){while(imN>=6)await new Promise(r=>imQ.push(r));imN++;try{if(!OLDW)await im.decode()}catch(e){}try{if(!im.complete)await new Promise((r,j)=>{im.onload=r;im.onerror=()=>j(new Error('şəkil oxunmadı'))});if(!im.naturalWidth)throw new Error('şəkil oxunmadı')}finally{imN--;imQ.shift()?.()}return im}
// blokun baytları / mətni / json-u; element oxunandan sonra silinir (keep=1 saxlayır)
const dEl=id=>document.getElementById('d-'+id);
// base85: 5 simvol = 4 bayt (base64-dən 6% yığcam); '<' '>' '&' əvəzinə ',' ':' '.'
const B85=(()=>{const t=new Uint8Array(128),a='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%.()*+-;,=:?@^_`{|}~';for(let i=0;i<85;i++)t[a.charCodeAt(i)]=i;return t})();
function b85u(s){let n=s.length,p=0;while(n&&s.charCodeAt(n-1)<33)n--;while(s.charCodeAt(p)<33)p++;const u=new Uint8Array((n-p)/5*4);for(let o=0;p<n;){const v=(((B85[s.charCodeAt(p)]*85+B85[s.charCodeAt(p+1)])*85+B85[s.charCodeAt(p+2)])*85+B85[s.charCodeAt(p+3)])*85+B85[s.charCodeAt(p+4)];p+=5;u[o++]=v>>>24;u[o++]=v>>>16;u[o++]=v>>>8;u[o++]=v}return u}
function dbuf(id,keep){const e=dEl(id);if(!e)return null;const u=e.dataset.z?inflate(b85u(e.textContent),+e.dataset.z):b64u(e.textContent);if(!keep)e.remove();return u}
function djson(id){const e=dEl(id);if(!e)return null;const z=e.dataset.z,j=e.dataset.j;if(!z){const t=e.textContent;e.remove();return JSON.parse(t)}const u=dbuf(id),td=new TextDecoder();if(!j)return JSON.parse(td.decode(u));
  const k=u.indexOf(10),H=JSON.parse(td.decode(u.subarray(0,k)));let o=k+1+H[0];const B=[];for(let i=1;i<H.length;i++){B.push(u.slice(o,o+H[i]));o+=H[i]}return JSON.parse(td.decode(u.subarray(k+1,k+1+H[0])),(q,v)=>typeof v==='string'&&v.charCodeAt(0)===1?B[+v.slice(1)]:v)}
