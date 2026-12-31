/* Köhnə Android WebView / Chrome (63+) üçün uyğunluq qatı. Köhnə sintaksislə yazılıb; yeni brauzerdə demək olar heç nə etmir. */
(function(){
var W=window,D=document,def=function(o,k,f){if(o&&!o[k])Object.defineProperty(o,k,{value:f,writable:true,configurable:true})};
if(typeof globalThis==='undefined')W.globalThis=W;
var at=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return i<0||i>=this.length?undefined:this[i]};
def(Array.prototype,'at',at);def(String.prototype,'at',at);def(Object.getPrototypeOf(Int8Array.prototype),'at',at);
def(Array.prototype,'flat',function(d){d=d===undefined?1:d;var r=[];this.forEach(function(x){if(Array.isArray(x)&&d>0)r.push.apply(r,x.flat(d-1));else r.push(x)});return r});
def(Array.prototype,'flatMap',function(f,t){return this.map(f,t).flat()});
def(Object,'fromEntries',function(e){var o={};Array.from(e).forEach(function(p){o[p[0]]=p[1]});return o});
def(Object,'hasOwn',function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
def(String.prototype,'replaceAll',function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(typeof b==='function'?b(a):b)});
def(W,'queueMicrotask',function(f){Promise.resolve().then(f)});
def(Promise,'allSettled',function(a){return Promise.all(Array.from(a).map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(e){return{status:'rejected',reason:e}})}))});
def(Promise.prototype,'finally',function(f){return this.then(function(v){return Promise.resolve(f()).then(function(){return v})},function(e){return Promise.resolve(f()).then(function(){throw e})})});
def(Element.prototype,'replaceChildren',function(){while(this.firstChild)this.removeChild(this.firstChild);this.append.apply(this,arguments)});
def(Element.prototype,'toggleAttribute',function(n,f){var h=this.hasAttribute(n);if(f===undefined)f=!h;if(f){if(!h)this.setAttribute(n,'')}else this.removeAttribute(n);return f});
def(HTMLImageElement.prototype,'decode',function(){var i=this;return new Promise(function(a,b){if(i.complete)return i.naturalWidth?a():b(new Error('şəkil'));i.addEventListener('load',function(){a()});i.addEventListener('error',b)})});
if(typeof FinalizationRegistry==='undefined'){W.FinalizationRegistry=function(){};FinalizationRegistry.prototype={register:function(){},unregister:function(){return false}}}
if(typeof WeakRef==='undefined'){W.WeakRef=function(o){this.o=o};WeakRef.prototype.deref=function(){return this.o}}
if(typeof AbortController==='undefined'){W.AbortController=function(){this.signal={aborted:false,addEventListener:function(){},removeEventListener:function(){}}};AbortController.prototype.abort=function(){this.signal.aborted=true}}
// ---------- WebGL: bəzi köhnə sürücülərdə texStorage + sRGB cütü 1282 verir və səthlər qara qalır ----------
W.CMP={};
var gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){var g=gc.apply(this,arguments);if(g&&t==='webgl2'&&!g.__sr){g.__sr=1;try{fixSRGB(g)}catch(e){}}return g};
function fixSRGB(g){var S=g.SRGB8_ALPHA8,T2=g.TEXTURE_2D,T3=g.TEXTURE_2D_ARRAY,px=new Uint8Array(64),t=g.createTexture(),bad;
 while(g.getError());g.bindTexture(T2,t);g.texStorage2D(T2,1,S,4,4);g.texSubImage2D(T2,0,0,0,4,4,g.RGBA,g.UNSIGNED_BYTE,px);bad=g.getError();g.bindTexture(T2,null);g.deleteTexture(t);W.CMP.srgb=!!bad;if(!bad)return;
 var s2=g.texStorage2D,s3=g.texStorage3D,u2=g.texSubImage2D,u3=g.texSubImage3D,R=g.RGBA,U=g.UNSIGNED_BYTE;
 // yer adi (dəyişən) teksturada ayrılır; tam ölçülü yükləmə texImage2D ilə gedir
 g.texStorage2D=function(a,n,f,w,h){if(f!==S)return s2.apply(g,arguments);var b=g.getParameter(a===T2?g.TEXTURE_BINDING_2D:g.TEXTURE_BINDING_CUBE_MAP),c=a===T2?[a]:[0,1,2,3,4,5].map(function(i){return g.TEXTURE_CUBE_MAP_POSITIVE_X+i});if(b){b.__s=1}g.texParameteri(a,g.TEXTURE_MAX_LEVEL,n-1);for(var l=0;l<n;l++)c.forEach(function(q){g.texImage2D(q,l,S,Math.max(1,w>>l),Math.max(1,h>>l),0,R,U,null)})};
 g.texSubImage2D=function(a,l,x,y){var b=g.getParameter(a===T2?g.TEXTURE_BINDING_2D:g.TEXTURE_BINDING_CUBE_MAP);if(!b||!b.__s||x||y)return u2.apply(g,arguments);
  if(arguments.length===7)return g.texImage2D(a,l,S,R,U,arguments[6]);return g.texImage2D(a,l,S,arguments[4],arguments[5],0,R,U,arguments[8])};
 g.texStorage3D=function(a,n,f,w,h,d){if(f!==S)return s3.apply(g,arguments);g.texParameteri(a,g.TEXTURE_MAX_LEVEL,n-1);for(var l=0;l<n;l++)g.texImage3D(a,l,S,Math.max(1,w>>l),Math.max(1,h>>l),a===T3?d:Math.max(1,d>>l),0,R,U,null)}}
// ---------- üslub ----------
var sup=function(p,v){return W.CSS&&CSS.supports&&CSS.supports(p,v)},sel=function(s){try{D.querySelector(s);return true}catch(e){return false}};
var noMath=!sup('width','clamp(1px,2px,3px)'),noIn=!sup('inset','0'),noIs=!sel(':is(a)'),noFv=!sel(':focus-visible'),noAr=!sup('aspect-ratio','1'),noGg=!sup('gap','1px'),noAc=!sup('accent-color','red'),noGap;
(function(){var e=D.createElement('div'),c;e.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';for(c=0;c<2;c++)e.appendChild(D.createElement('div'));D.documentElement.appendChild(e);noGap=e.scrollHeight!==1;D.documentElement.removeChild(e)})();
var C_={math:noMath,inset:noIn,is:noIs,gap:noGap};for(var k_ in C_)W.CMP[k_]=C_[k_];
if(!(noMath||noIn||noIs||noFv||noAr||noGap||noAc))return;
var st=D.querySelector('style'),SRC=st.textContent,big=[],w=0,h=0,E_=0;
// şəkil və şrift məlumatları kənara qoyulur ki, emal sürətli olsun
SRC=SRC.replace(/url\((data:[^)]*)\)/g,function(m){big.push(m);return'url(#'+(big.length-1)+')'}).replace(/\/\*[\s\S]*?\*\//g,'');
function end(s,i){for(var n=0;i<s.length;i++){if(s[i]==='(')n++;else if(s[i]===')'&&!--n)return i}return s.length}
function split(s,c){var r=[],n=0,a=0,i;for(i=0;i<s.length;i++){var x=s[i];if(x==='('||x==='[')n++;else if(x===')'||x===']')n--;else if(x===c&&!n){r.push(s.slice(a,i));a=i+1}}r.push(s.slice(a));return r}
// clamp/min/max ekran ölçüsünə görə piksellə hesablanır; faiz ekran eninə görə götürülür
function num(x){var U=Math.min(Math.min(w,h)/100,Math.max(w,h)/200);
  x=x.replace(/env\([^()]*\)/g,'0').replace(/var\(--u\)/g,'('+U+')').replace(/var\(--e\)/g,'('+E_+')').replace(/var\([^()]*\)/g,'NaN')
   .replace(/([\d.]+)(vmin|vmax|vw|vh|px|%|em|rem|ch)?/g,function(m,n,u){return'('+n*({vmin:Math.min(w,h)/100,vmax:Math.max(w,h)/100,vw:w/100,vh:h/100,'%':w/100,em:16,rem:16,ch:8}[u]||1)+')'})
   .replace(/calc/g,'').replace(/clamp\(/g,'K(').replace(/\bmin\(/g,'Math.min(').replace(/\bmax\(/g,'Math.max(');
  if(/[^\d.()+\-*\/, \sKMathminaxNe]/.test(x))return NaN;try{return new Function('K','return '+x)(function(a,b,c){return Math.max(a,Math.min(b,c))})}catch(e){return NaN}}
function math(s){var o='',i=0,m,re=/(^|[^\w-])(clamp|min|max)\(/g;while((re.lastIndex=i,m=re.exec(s))){var a=m.index+m[1].length,b=end(s,a),f=s.slice(a,b+1),v=num(f),p=/^(min|max)\(([^,]*%)[^,]*,/.exec(f)||/,([^,]*%)\)$/.exec(f);
   // faizli ölçü (min(63%,840px)) valideynə bağlıdır: faiz saxlanır, yalnız böyük ekranda piksel götürülür
   if(p&&/^min/.test(f)&&v===v){var q=split(f.slice(4,-1),','),pc=q.filter(function(z){return/%/.test(z)})[0];if(Math.abs(num(pc)-v)<.5)v=pc}
   o+=s.slice(i,a)+(typeof v==='string'?v:v===v?Math.round(v*100)/100+'px':f);i=b+1}return o+s.slice(i)}
function decl(b){return split(b,';').map(function(d){var k=d.indexOf(':'),p,v;if(k<0)return d;p=d.slice(0,k).trim();v=d.slice(k+1).trim();
   if(noMath&&/(clamp|min|max)\(/.test(v))v=math(v);
   if(noGg&&p==='gap')return'gap:'+v+';grid-gap:'+v;
   if(noIn&&p==='inset'){var im=/!important/.test(v)?'!important':'',q=split(v.replace('!important','').trim(),' ').filter(Boolean),t=q[0],r=q[1]||t,m=q[2]||t,l=q[3]||r;return'top:'+t+im+';right:'+r+im+';bottom:'+m+im+';left:'+l+im}
   if(noIn&&/^(margin|padding)-inline$/.test(p)){var y=split(v,' ').filter(Boolean),n=p.split('-')[0];return n+'-left:'+y[0]+';'+n+'-right:'+(y[1]||y[0])}
   return p+':'+v}).join(';')}
function is(s){var i=s.search(/:(is|where)\(/);if(i<0)return[s];var a=s.indexOf('(',i),b=end(s,a),r=[];split(s.slice(a+1,b),',').forEach(function(x){r=r.concat(is(s.slice(0,i)+x.trim()+s.slice(b+1)))});
   // teq adı sinifdən əvvəl gəlməlidir (.a:is(b) → b.a lazım olmur, oyunda belə seçici yoxdur)
   return r}
function selr(s){var L=split(s,',');if(noIs)L=L.reduce(function(a,x){return a.concat(is(x))},[]);if(noFv)L=L.filter(function(x){return x.indexOf(':focus-visible')<0});return L.filter(function(x){return x.indexOf(':has(')<0||sel(':has(a)')}).join(',')}
function gap(s,b){if(!noGap)return'';var m=/(?:^|;)gap:([^;]+)/.exec(b);if(!m||/display:(inline-)?grid/.test(b))return'';var L=split(s,','),o='';L.forEach(function(x){x=x.trim();var e=null;try{e=D.querySelector(x.replace(/\.(on|touch|tight|many|drv)\b/g,'').replace(/^\s+/,'')||'body')}catch(q){}
   var cs=e&&getComputedStyle(e),dir=/flex-direction:(\w+)/.exec(b);if(!/display:flex/.test(b)&&cs&&!/flex/.test(cs.display)&&cs.display!=='none')return;if(cs&&/grid/.test(cs.display))return;var sc=e&&/(^| )scr( |$)/.test(e.className);dir=dir?dir[1]:sc?'column':cs?cs.flexDirection:'row';
   var g=split(m[1].trim(),' ').filter(Boolean),r=g[0],c=g[1]||g[0],wr=/flex-wrap:wrap/.test(b);o+=x+'>*+*{'+(/column/.test(dir)?'margin-top:'+r:(sc?'margin-top:0;':'')+'margin-left:'+c)+'}'+(wr?x+'>*{margin-bottom:'+r+'}':'')});return o}
function proc(s){var o='',i=0;for(;;){var a=s.indexOf('{',i);if(a<0)return o+s.slice(i);var pre=s.slice(i,a),k=pre.lastIndexOf(';'),hd=pre.slice(k+1).trim(),n=1,b=a+1;o+=pre.slice(0,k+1);for(;b<s.length&&n;b++){if(s[b]==='{')n++;else if(s[b]==='}')n--}
   var body=s.slice(a+1,b-1);i=b;
   if(/^@(media|supports)/.test(hd))o+=hd+'{'+proc(body)+'}';else if(/^@(-webkit-)?keyframes/.test(hd))o+=hd+'{'+body.replace(/([^{}]+)\{([^{}]*)\}/g,function(m,q,d){return q+'{'+decl(d)+'}'})+'}';else if(hd[0]==='@')o+=hd+'{'+body+'}';
   else{var q=selr(hd);if(!q)continue;var d=decl(body),ar=noAr&&/aspect-ratio:1(;|$)/.test(d)&&/(?:^|;)width:([^;]+)/.exec(d);if(ar)d+=';height:'+ar[1];o+=q+'{'+d+'}'+gap(q,d)}}}
// tək-tək düzəlişlər: qayda ilə çevrilməyənlər
var EX=(noGap?'.scr>.lb,.scr>.lbw,.scr>.lbd{margin:0!important}#bag.on>*+*{margin-top:0;margin-left:0}.lbw header h2{margin-left:12px}':'')
 +(noAr?'.lc.mp{position:relative}.lc.mp .lkk{height:0!important;width:100%;padding:21.8% 0}':'')
 +(noAc?'input[type=range]{-webkit-appearance:none;background:none}input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:rgba(127,209,196,.45)}input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-6px;border:0;border-radius:50%;background:#7fd1c4}':'');
function run(f){if(f!==1&&innerWidth===w&&innerHeight===h)return;w=innerWidth;h=innerHeight;E_=0;E_=num('clamp(10px,3.2*var(--u),34px)');st.textContent=(proc(SRC)+EX).replace(/url\(#(\d+)\)/g,function(m,i){return big[i]})}
run();W.addEventListener('resize',run);D.addEventListener('DOMContentLoaded',function(){run(1)});
W.CMP.run=run;W.CMP.css=function(){return proc(SRC)};
})();
