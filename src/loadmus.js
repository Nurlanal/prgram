// Yükləmə musiqisi: oyun açılana qədər dövr edir, "Hazırdır" olanda yumşaq sönür. Yalnız assets/private/loadmus.mp3 olanda yığılır (tools/build.py)
(()=>{const L=document.getElementById('load'),A=window.AndroidApp,fin=f=>new MutationObserver((_,o)=>{if(L.classList.contains('gone')){o.disconnect();f()}}).observe(L,{attributes:true,attributeFilter:['class']});
const C=window.AudioContext||window.webkitAudioContext,el=document.getElementById('d-lmus');if(!C||!el)return;let set={};try{set=JSON.parse(localStorage.getItem('sm-set'))||{}}catch(e){}
const v=(set.vol??.8)*(set.mus??.6)*1.25;
// tətbiqdə musiqini səhifə yox, tətbiqin özü çalır (MainActivity): səhifə hələ oxunarkən başlayır
if(A&&A.musicVolume){A.musicVolume(Math.min(1,v));fin(()=>A.musicEnd());const t=setInterval(()=>{let m=v<=0?'Musiqi parametrlərdə bağlıdır':A.musicStatus?.()||'',e=document.getElementById('ldm');if(L.classList.contains('gone'))return clearInterval(t);if(m&&!e){e=document.createElement('p');e.id='ldm';L.append(e)}if(m)e.textContent=m;else e?.remove()},600);return}
if(v<=0)return;
const a=atob(el.textContent),u=new Uint8Array(a.length);for(let i=0;i<u.length;i++)u[i]=a.charCodeAt(i);el.remove();
const c=new C(),g=c.createGain(),ev=['pointerdown','touchend','keydown'];let done=false,tip=null;const hint=()=>{if(done||c.state==='running'){tip?.remove();tip=null}else if(!tip){tip=document.createElement('p');tip.id='ldm';tip.textContent='Musiqi üçün ekrana toxun';L.append(tip)}};c.onstatechange=hint;setTimeout(hint,350);g.connect(c.destination);g.gain.value=v;
// brauzer səsi ilk toxunuşa qədər saxlayır; tətbiqdə dərhal başlayır
const go=()=>{if(!done&&!document.hidden)c.resume().catch(()=>{})},vis=()=>document.hidden?c.suspend().catch(()=>{}):go();
c.decodeAudioData(u.buffer,b=>{if(done)return;const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.13;s.loopEnd=24.13;s.connect(g);s.start(0,.1);go()},()=>{});
const end=()=>{if(done)return;done=true;hint();const t=c.currentTime;g.gain.setValueAtTime(v,t);g.gain.linearRampToValueAtTime(0,t+1.6);ev.forEach(k=>removeEventListener(k,go,true));document.removeEventListener('visibilitychange',vis);setTimeout(()=>c.close().catch(()=>{}),1900)};
ev.forEach(k=>addEventListener(k,go,true));document.addEventListener('visibilitychange',vis);fin(end);window.__lmus={c,g}})();
