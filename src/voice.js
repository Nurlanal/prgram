// =====================================================================
//  DUBLYAJ: assets/private/voice/<kim>_<ad>.mp3 → replikanın mətni ilə birlikdə səslənir
// =====================================================================
const VO={cur:null,pr:0,q:[]},VOW={'Murad':'murad','Elvin':'elvin','Aysel':'aysel','Sən':'sen','Radio':'radio','':'diktor',Leyla:'xilas',Nigar:'xilas','Səbinə':'xilas',Kamran:'xilas','Rəşid':'xilas',Tural:'xilas',Orxan:'xilas'};
const VOK={silah:'Masadan silah götür. Səhərə qədər burada qala bilmərik.',market:'Uşaqlar, qabaqda market var!',siqnal:'Siqnalizasiya! Hazır olun, gəlirlər!',bina:'Orada hündür bina var, ora gedək!',qapi:'Hamı içəridədir? Qapını bağla!',meydanca:'Meydança budur! Radionu tapın.',
 masin:'Maşının siqnalı! Bütün küçə eşitdi!',generator:'Generator uzaq küncdə olmalıdır.',isledi:'İşlədi! Darvaza yavaş açılır, dözün!',lift:'Lift işləmir, pilləkənlə qalxmalıyıq.',tehlukesiz:'Şükür, nəhayət təhlükəsiz yerdəyik.',
 qaranliq:'İçəri qaranlıqdır. Fənərləri yandırın.',aptek:'Aptekə də baş çəkməliyik.',ses:'Aşağıdan səs gəlir... Tez olun!',mertebe:'Axırıncı mərtəbəyə çatdıq!',darvaza:'Darvaza açıldı! Yuxarı, tez!',helikopter:'Helikopter endi! Qaçın!',yorgun:'Bir az dincələk, çox yorulmuşam.',
 yemek:['Yemək və su götürün, bizə lazım olacaq.','Yeməkləri paylaşdıraq, sonra növbə ilə yatacağıq.'],yuxu:'Birinci növbə Murad və Ayselindir. Yuxu...',seher:'Səhəriniz xeyir. Gecə sakit keçdi.',
 sohbet1:['Sabah tezdən yola çıxsaq, xəstəxanaya çatarıq.','Bu qapı möhkəmdir. İçəri girə bilməzlər.','Buradan bütün küçə görünür... Heç bir işıq yoxdur.'],sohbet2:['Bu gün yaxşı işlədiniz. Hamınız sağ-salamatsınız.','Çoxdan isti yer görməmişdim.','Növbə ilə yataq. Birinci mən oyaq qalaram.'],
 danis1:['Qapıya mən nəzarət edirəm, sən dincəl.','Belə yumşaq yerdə çoxdan oturmamışam.','Yaralarını sarıdın? Məktəbdə tibb bacısı kursu keçmişəm.'],danis2:['Dərmanlara qənaət edək.','Su əla fikir idi, sağ ol.','Səhər hər şey daha aydın görünəcək.'],
 1:'“Qartal-1” eşidir. Doxsan saniyəyə oradayıq. Meydançanı təmiz saxlayın.',2:'Sizi görürük! Enirik, on beş saniyə!',
 vurdum:'Birini vurdum!',atis:'Yaxşı atış!',dusdu:'Düşdü!',yere:'Yerə sərdim!',cox1:'Çoxdurlar!',cox2:'Hər tərəfdən gəlirlər!',arxa1:'Arxanı qoru!',arxa2:'Diqqət, arxandadır!',arxa3:'Arxaya bax!',daraq:'Daraq dəyişirəm!',yukle:'Yüklənirəm!',neheng1:'Nəhəng gəlir! Məsafə saxla!',neheng2:'Başına atəş açın!',yarali:'Yaralanmışam...',derman:'Dərman lazımdır!',qaldir:'Dözün, sizi qaldırıram!',oz:'Özümü sarıyıram, qoruyun!',sari:'Tərpənmə, yaranı sarıyım!',hazir:'Hazırdır. İrəli!',sagol1:'Sağ ol! Davam edək.',sagol2:'Sağ ol!',tapdim:'Tapdım!',goturdum:'Bunu götürürəm.',isci:'İş geyimli yoluxmuşa yaxınlaşma! Öləndə qanı sıçrayır.',
 kampaniya:'Şəhəri yoluxmuşlar ələ keçirib. Komandanla birlikdə xəstəxananın həyətinə çat və təxliyə helikopterini gözlə.',siginacaq:'Ərzaq və dərman tapıb hündür binada sığınacaq qurmalısınız. Əvvəlcə silahlan.',cigirqan:'Çığırqan! Onu susdurun!',yixildin:'Yaralandın! Komandan səni qaldırmalıdır.',murad:'Murad yaralandı! Yanına get və kömək et.',elvin:'Elvin yaralandı! Yanına get və kömək et.',aysel:'Aysel yaralandı! Yanına get və kömək et.',
 iceride:'Hamı içəridədir, sür!',mindik:'Mindik, sür!',qulle:'Zirehli maşın! Qülləyə qalxıram!',texnika:'Burada ağır texnika var, atəşə mən keçirəm!',uzaq:'Qrupdan uzaqda yıxıldın. Kömək edən yoxdur...',
 forma1:'Burada hərbi forma var. Sənin üçün götürürəm.',forma2:'Formanı çantana qoydum.',boss:'Meydançada nəhəng var, enə bilmirik! Əvvəlcə onu dayandırın!',temiz:'Meydança təmizdir! Enirik!',
 qaldiq:'Helikopter getdi, Dirəniş isə qaldı. Gecə üçün baza lazımdır: ərzaq, dərman və hündür bina tapın.',ses1:'Bu radio Dirənişin səsidir. Onu dağıtsalar, insanlar bizi tapa bilməz.',dagildi:'Radio dağıdıldı.',
 leyla:'Marketdə iki gün gizləndim. Məni də aparın!',nigar:'Mən burada tibb bacısıyam. Sizinlə gəlirəm.',sebine:'Qapını döyənin insan olduğuna inanmırdım.',kamran:'Elə bilirdim, heç kim gəlməyəcək.',resid:'Metronun qapısını özüm bağlamışdım. Sağ olun!',tural:'Aptekdə təkcə mən qalmışam.',orxan:'Yuxarı mərtəbələr sakitdir. Gedək!'};
const VOT={};for(const k in VOK)for(const t of[].concat(VOK[k]))VOT[t]=k;
const BARK=new Set('vurdum atis dusdu yere cox1 cox2 arxa1 arxa2 arxa3 daraq yukle neheng1 neheng2 yarali derman qaldir gelirem oz sari hazir sagol1 sagol2 tapdim goturdum isci'.split(' '));
function voKey(n,t){const q=/^Qeyd (\d)/.exec(n);if(q)return'qeyd_'+q[1];const k=VOT[t]||(/^Dayan, .*gəlirəm!$/.test(t)?'gelirem':null);return k&&VOW[n]!==undefined?VOW[n]+'_'+k:null}
function loadVoices(){const e=$('d-vo');if(!e)return;const d=JSON.parse(e.textContent);e.remove();for(const k in d)AU.ctx.decodeAudioData(b64buf(d[k])).then(x=>{AU.b['vo_'+k]=x}).catch(()=>{})}
// ---------- RATSİYA: komandanın və "Qartal-1"in danışığı dar zolaqdan keçir, yüngül təhrif olunur; danışıq vaxtı xışıltı, əvvəldə və sonda düymə çıqqıltısı ----------
const WT=new Set(['Murad','Elvin','Aysel','Sən','Radio']);
function radioChain(c,out){const f=(t,q,Q_,g)=>{const n=c.createBiquadFilter();n.type=t;n.frequency.value=q;n.Q.value=Q_;if(g)n.gain.value=g;return n},i=c.createGain(),w=c.createWaveShaper(),z=c.createDynamicsCompressor(),o=c.createGain(),k=new Float32Array(1024);
  for(let j=0;j<1024;j++){const x=j/511.5-1;k[j]=Math.tanh(x*5.5+.16)*.86-.13}w.curve=k;w.oversample='2x';z.threshold.value=-24;z.ratio.value=6;z.attack.value=.003;z.release.value=.09;i.gain.value=1.5;o.gain.value=.4;
  [i,f('highpass',520,.9),f('highpass',520,.9),f('peaking',1800,1,9),w,f('lowpass',2600,.9),f('lowpass',2700,.8),z,o].reduce((a,b)=>a.connect(b));o.connect(out);return i}
// xışıltı və çıqqıltı: b — əvvəl (düymə basıldı), e — son (düymə buraxıldı: "kşşt")
function radioBufs(c){const sr=22050,mk=(d,fn)=>{const b=c.createBuffer(1,sr*d|0,sr),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=fn(i/sr);return b},n=()=>Math.random()*2-1;
  return{h:mk(1.7,t=>n()*(.8+.2*Math.sin(t*23.2))*(Math.random()<.0006?3:1)*.5),b:mk(.13,t=>t<.012?Math.sin(t*9000)*.9:n()*.55*Math.exp(-(t-.012)*26)),e:mk(.24,t=>t<.17?n()*.62*Math.min(1,t*60):Math.sin(t*7600)*.7*Math.exp(-(t-.17)*70))}}
function radioTail(c,B,to,t0,dur){const g=(v)=>{const q=c.createGain();q.gain.value=v;q.connect(to);return q},S=(b,q,t,l)=>{const s=c.createBufferSource();s.buffer=b;s.loop=!!l;s.connect(q);s.start(t);return s},k=g(.24),h=g(.055);
  S(B.b,k,t0);const n=S(B.h,h,t0,1);n.stop(t0+dur);n.onended=()=>h.disconnect();const e=S(B.e,k,t0+dur);e.onended=()=>k.disconnect();return()=>{try{n.stop();e.stop()}catch(x){}}}
function radioIn(){const a=AU;if(!a.wt){a.wt=radioChain(a.ctx,a.vox);a.wtb=radioBufs(a.ctx)}return a.wt}
function voOff(){VO.q.length=0;voCut()}
function voCut(){const h=VO.cur;VO.cur=null;if(h&&h.wt)h.wt();if(h)duck(0);if(h)try{h.q.gain.setTargetAtTime(0,AU.ctx.currentTime,.05);h.s.stop(AU.ctx.currentTime+.3)}catch(e){}}
// süjet replikaları bir-birini kəsmir: növbə gözləyir (təcili xəbərlər istisna); 7 s-dən köhnə replika səssiz altyazı kimi göstərilir
const URG=new Set(['cigirqan','yixildin','uzaq','murad','elvin','aysel','ses','siqnal','boss','temiz','dagildi']);
function voWait(n,t,d,c){const k=VOT[t]||(/^Qeyd \d/.test(n)?'qeyd':'');if(!VO.cur||VO.pr<1||!k||BARK.has(k)||URG.has(k)||VO.q.length>3||!AU.b['vo_'+voKey(n,t)])return false;VO.q.push([n,t,d,c,AU.ctx.currentTime]);return true}
function voNext(){const e=VO.q.shift();if(e)HUD.say(e[0],e[1],e[2],e[3],AU.ctx.currentTime-e[4]>7)}
// səslənsə uzunluğunu (san) qaytarır; süjet replikası döyüş replikasını kəsir, əksi olmaz
function speak(n,t){const k=voKey(n,t),b=k&&AU.b&&AU.b['vo_'+k];if(!b||!AU.ctx)return 0;const pr=BARK.has(VOT[t]||'gelirem')?0:1;if(VO.cur){if(pr<=VO.pr&&!(pr&&VO.pr))return 0;voCut()}
  const m=M.find(m=>m.name===n),wt=WT.has(n),h=sound('vo_'+k,!wt&&m&&m.p.distanceTo(cam.position)<14?m.p:null,1.15,{rate:1,ref:7,rev:.12,vo:1,to:wt?radioIn():null});if(!h)return 0;h.s.playbackRate.value=1;if(wt)h.wt=radioTail(AU.ctx,AU.wtb,AU.vox,AU.ctx.currentTime,b.duration);VO.cur=h;VO.pr=pr;duck(1,pr?.1:.16);h.s.addEventListener('ended',()=>{if(VO.cur===h){VO.cur=null;duck(0);voNext()}});return b.duration}
