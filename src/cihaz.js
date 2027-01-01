// ---------- cihaz: ən zəif pillələr, enerji qənaəti, ekran tezliyi, yaddaş siqnalları, yerli xəta jurnalı ----------
// "Çox aşağı" və "Ən aşağı" eyni Aşağı rejimin yüngül pillələridir (şeyderlər dəyişmir, ona görə donma yaratmır). Avtomatikdə:
// ölçü və ya oyunun özü Aşağı rejimin çatmadığını göstərəndə telefon bir pillə aşağı düşür (sm-ax)
const QX={n:0};
function qxOver(){QX.n=!TOUCH||curQ()!=='low'?0:SET.q==='xlow'?2:SET.q==='vlow'?1:SET.q==='auto'?Math.min(2,LSN('sm-ax')):0;
  if(QX.n){const o=QX.n>1?{cull:84,lodD:5,rain:120,partK:.25}:{cull:84,lodD:7,rain:240,partK:.32};for(const k in o)Q[k]=Math.min(Q[k],o[k])}}
// istilik, enerji qənaəti və pillə: üçündən ən ağırı aşağı hədd olur
function adFl(){AD.fr=Math.max(TH.l,PW.l,QX.n);AD.fk=Math.max(TH.l?TH.l+1:0,PW.l?2:0,QX.n*2)}
// ---------- enerji qənaəti: telefonda açıqdırsa (və ya oyunçu seçibsə), 30 kadr və yüngül görüntü ----------
const PW={l:0,s:0};
function pwUpd(){if(!TOUCH)return;let s=PW.tst??PW.s;if(PW.tst===undefined)try{s=window.AndroidApp.power()}catch(e){}PW.s=s;const m=SET.ps??-1,w=m<0?s>0?1:0:m;if(w===PW.l)return;PW.l=w;adFl();adSet(w?AD.r:Math.max(AD.fr,curQ()==='low'?LSN('sm-ar'):0),w?AD.k:AD.fk);if(w&&m<0&&G.mode!=='load')HUD.note('Telefonda enerji qənaəti açıqdır: 30 FPS')}
// ---------- ekran tezliyi: yalnız kadr həddi ekranın ritminə bölünməyəndə dəyişdirilir (90 Hz-də 60 kadr titrəyirdi) ----------
const HZ={v:[],q:-1};
function hzNeed(l){const v=HZ.v;if(!v.length||!l)return 0;const mx=v[v.length-1],ok=h=>Math.abs(h/l-Math.round(h/l))<.03&&h>=l*.97;if(l<=60&&ok(mx))return 0;const c=l>60?v.find(h=>Math.abs(h-l)<2):[...v].reverse().find(ok);return c||0}
function hzUpd(l){const h=hzNeed(l);if(h===HZ.q)return;HZ.q=h;try{window.AndroidApp.refreshRate(h)}catch(e){}}
// yalnız ekranın verə bildiyi hədlər göstərilir; 45 kadr 90 Hz istəyir
const hzOpts=()=>[...(TOUCH?[[-1,'Avtomatik']]:[]),[0,'Limitsiz'],[30,'30'],...(HZ.v.some(h=>Math.abs(h-90)<2)?[[45,'45']]:[]),[60,'60'],...[90,120].filter(l=>!HZ.v.length||HZ.v.some(h=>Math.abs(h-l)<2)).map(l=>[l,''+l])];
// ---------- jurnal: son 30 xəta yalnız telefonda saxlanılır, heç yerə göndərilmir ----------
const JL={l:null};
function jlog(k,m){try{const L=JL.l??=LS.get('sm-log',[])||[];m=String(m).slice(0,220);const a=L[L.length-1];if(a&&a.k===k&&a.m===m){a.n=(a.n||1)+1;a.t=Date.now()}else L.push({t:Date.now(),v:VERS,k,m});if(L.length>30)L.splice(0,L.length-30);if(!BN.on)LS.set('sm-log',L)}catch(e){}}
const jlText=n=>{const L=(JL.l??=LS.get('sm-log',[])||[]).slice(-n).reverse();return L.map(a=>`  ${new Date(a.t).toLocaleString('az')} · ${a.v} · ${a.k}${a.n>1?' ×'+a.n:''}: ${a.m}`).join('\n')};
addEventListener('error',e=>{if(e.message)jlog('xəta',e.message+(e.lineno?' ('+e.lineno+':'+e.colno+')':''))});
addEventListener('unhandledrejection',e=>{const r=e.reason;if(r&&/AbortError|NotAllowedError/.test(r.name))return;jlog('xəta',r&&r.message||r)});
// tətbiqin gördüyü bağlanmalar (Java xətası, səhifə prosesinin yaddaşa görə dayanması)
function jlBoot(){try{const s=window.AndroidApp.lastCrash();if(s)jlog('bağlanma',s)}catch(e){}if(LSN('sm-boot')>1)jlog('açılış','əvvəlki açılış yarımçıq qalıb ('+(LSN('sm-boot')-1)+')')}
function jlShow(){$('bnr').firstElementChild.textContent='Xəta jurnalı';$('bnt').textContent=jlText(30)||'Xəta qeydə alınmayıb.';show('bnr')}
// Android yaddaş azalanda xəbər verir: lazım olanda yenidən yaranan hər şey buraxılır
window.__trim=l=>{voTrim();jlog('yaddaş','sistem yaddaşın azaldığını bildirdi ('+l+')');if(l===15&&G.mode==='play'&&SET.adapt)adSet(AD.r,Math.min(ktop(),AD.k+1))};
// "Keyfiyyət" seçiminin yanında "fərdi": ayrıca dəyişdirilmiş qrafika parametri var
const qCust=()=>(SET.sh??-1)>=0||['rf','aa','bl','vl'].some(k=>SET[k]===false)||(SET.vd||1)!==1||(SET.pk||1)!==1||SET.rs!==1||SET.tx===0;
// az yaddaşlı telefonda və ən aşağı pillədə teksturaların tərəfi yarıya enir (videoyaddaş ~3 dəfə az)
const txHalf=()=>TOUCH&&(SET.tx===0||(SET.tx??-1)<0&&(LITE||SET.q==='xlow'||SET.q==='auto'&&WEAK&&LSN('sm-ax')>1));
// telefonun gücünü yenidən ölç: nəticə silinir, ölçmə növbəti açılışda aparılır
function bmRedo(){LS.del('sm-bm');for(const k of['sm-aq','sm-ar','sm-ax','sm-wf'])LSN(k,0);SET.q='auto';saveSet();location.reload()}
function cihazUI(seg,yn,ds,st){HZ.v=((DEV.hz||[]).map(Math.round).filter((h,i,a)=>h>20&&a.indexOf(h)===i)).sort((a,b)=>a-b);
  seg('sPs',[[-1,'Avtomatik'],[1,'Açıq'],[0,'Bağlı']],ds('ps',-1),st('ps',()=>{pwUpd();adReset()}));seg('sPk',[[.5,'Az'],[1,'Normal'],[1.5,'Çox']],ds('pk',1),st('pk'));seg('sVl',yn,ds('vl',true),st('vl'));
  seg('sTx',[[-1,'Avtomatik'],[1,'Tam'],[0,'Yarım']],ds('tx',-1),st('tx',()=>{SEG.sQ();HUD.note('Tekstura keyfiyyəti oyun yenidən açılanda dəyişəcək')}));$('rowPs').hidden=$('rowTx').hidden=$('rowBm').hidden=!TOUCH;
  for(const[id,t,f]of[['sBm','Yenidən ölç',bmRedo],['sJl','Bax',jlShow]]){const b=document.createElement('button');b.textContent=t;b.onclick=f;$(id).append(b)}}
