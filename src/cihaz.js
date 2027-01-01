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

// ---------- qara ekrandan qoruma: açılışda tanış küçə səhnəsi çəkilib oxunur. Şəkil boş (tam qara və ya ağ) çıxırsa, telefonun videoçipinin
// daşıya bilmədiyi üsullar pillə-pillə söndürülür və işləyən pillə yadda qalır: 1 toplu çəkmə, 2 parıltı/əks/həcmli işıq, 3 post-emal, 4 kölgə ----------
const BKG={l:0,e:0,k:()=>VERS+'|'+GPU,n:['','toplu çəkmə','effektlər','post-emal','kölgə']};
function bkOver(){const l=BKG.l;if(BT.g)BT.ex=l>0?null:BT.g.getExtension('WEBGL_multi_draw');if(l>1){Q.bloom=false;Q.refl=Q.vol=0;if(Q.post>1)Q.post=1}if(l>2)Q.post=0;if(l>3)Q.shadow=0}
// 1 — normal, 0 — boş şəkil. Oxuma ekranın özündən aparılır
function bkLook(){const g=renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*4);let n=0,d=0,l=0;for(let i=0;i<2;i++){G.frame++;draw(.016)}renderer.setRenderTarget(null);for(let y=1;y<8;y++){g.readPixels(0,h*y/8|0,w,1,g.RGBA,g.UNSIGNED_BYTE,b);for(let x=0;x<w;x+=7){const a=b[x*4]+b[x*4+1]+b[x*4+2];n++;if(a>12)d++;if(a>690)l++}}BKG.r=[+(d/n).toFixed(3),+(l/n).toFixed(3)];return g.isContextLost()||d/n>.04&&l/n<.9?1:0}
function bkScene(f){const pp=cam.position.clone(),pr=cam.rotation.clone(),v=VM.root.visible;VM.root.visible=false;cam.position.set(0,1.62,-25);cam.rotation.set(0,.6,0);cullChunks();try{return f()}catch(e){jlog('çəkmə',e&&e.message||e);return 0}finally{cam.position.copy(pp);cam.rotation.copy(pr);VM.root.visible=v;cullChunks()}}
function bkStep(){for(;;){if(bkScene(bkLook))return true;if(BKG.l>3)return false;BKG.l++;jlog('boş ekran','görüntü '+BKG.r+' · söndürüldü: '+BKG.n[BKG.l]);applyQ()}}
async function bkTest(bar){const s=LS.get('sm-bk');if(s&&s.k===BKG.k()&&s.l){BKG.l=s.l;applyQ()}await bar(.99,'Görüntü yoxlanılır');const l0=BKG.l,ok=bkStep();if(ok){if(BKG.l!==l0)LS.set('sm-bk',{k:BKG.k(),l:BKG.l})}else{/* heç biri kömək etmədi: səbəb görüntünün oxunması ola bilər, keyfiyyət qaytarılır */BKG.l=l0;jlog('boş ekran','heç bir pillə kömək etmədi');applyQ()}}
function bkLive(){const l=BKG.l;if(bkStep()){if(BKG.l!==l){LS.set('sm-bk',{k:BKG.k(),l:BKG.l});HUD.note('Ekran xətası düzəldildi')}}else{BKG.l=l;applyQ()}last=performance.now()}
// çəkmə xətası hər kadrda təkrarlanırsa, qara ekranda qalmaq əvəzinə bir pillə enir
function bkDraw(dt){try{draw(dt);BKG.e=0}catch(e){if(++BKG.e===1)jlog('çəkmə',e&&e.message||e);if(BKG.e>8){BKG.e=0;if(BKG.l<4){BKG.l++;LS.set('sm-bk',{k:BKG.k(),l:BKG.l});applyQ()}}}}
