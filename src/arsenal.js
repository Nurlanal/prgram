// =====================================================================
//  ARSENAL: göndərilmiş 30 silah (şəxsi tərtib) — ölçülər santimetrlə, lülənin ucundan və ən aşağı nöqtədən
//  hər yuvada bir silah daşınır: yenisini götürəndə köhnəsi yerə qoyulur
// =====================================================================
const ARS={};{
const R={dmg:36,head:2.6,rof:.1,auto:true,spread:.018,ads:.004,rec:[.017,.007],rl:2.2,range:120,noise:40,snd:'rifle'},PI_={dmg:34,head:2.6,rof:.14,auto:false,spread:.012,ads:.003,rec:[.022,.007],rl:1.5,range:60,noise:26,snd:'pistol'},SN={dmg:240,head:3,rof:1.25,auto:false,spread:.05,ads:.0006,rec:[.055,.014],rl:2.6,range:200,noise:46,snd:'rifle',sr:.72,bolt:1,heavy:1,zoom:15},SH={dmg:17,pel:9,head:1.6,rof:.28,auto:false,spread:.055,ads:.042,rec:[.055,.016],rl:.5,range:32,noise:42,snd:'shotgun',shell:true},ML={melee:true,dmg:85,rof:.72};
// k:[ad, növ, yuva, əsas, {fərqlər}, tutacaq[x0,x1,y0,y1], maqazin[x0,x1,y]|0, ön əl[x0,x1,y], lülə y, nişan y, təsvir, göstəricilər]
const A={
 AK47:['AK-47','Avtomat',2,R,{mag:30,dmg:40,rof:.1,rec:[.022,.010],sr:.9},[57,65,12,25],[35,50,27],[20,37,30],30,35.5,'Güclü və etibarlı. Geri təpməsi hiss olunur.',[80,72,68,48]],
 AN94:['AN-94','Avtomat',2,R,{mag:30,dmg:38,rof:.085,sr:.96},[64,70,12,25],[44,56,24],[27,42,29],30,36,'Sürətli atəşli hücum tüfəngi.',[75,82,76,58]],
 M4A1:['M4A1','Avtomat',2,R,{mag:30,rof:.08,sr:1.05},[61,68,6,20],[43,50,20],[24,41,27],27.5,37,'Dəqiq və idarəsi rahat.',[68,85,82,68]],
 SCARL:['SCAR-L','Avtomat',2,R,{mag:30,dmg:38,rof:.1},[57,63,4,15],[40,47,16],[21,40,24],25,37,'Uzaq məsafədə sabit atəş.',[74,72,84,64]],
 G36:['G36','Avtomat',2,R,{mag:30,rof:.082,sr:1.08},[51,57,4,15],[36,44,15],[13,36,20],20,31.5,'Yüngül gövdə, yumşaq geri təpmə.',[66,82,80,72]],
 GROZA:['OTs-14 Qroza','Avtomat',2,R,{mag:20,dmg:44,rof:.086,sr:.84},[34,42,9,24],[42,56,24],[18,30,27],28,39.5,'Qısa lülə, ağır güllə.',[84,80,62,46]],
 M14:['M14','Yarıavtomat tüfəng',2,R,{mag:20,dmg:62,rof:.17,auto:false,ads:.0015,sr:.8,rec:[.030,.010]},[79,87,1,14],[57,64,15],[25,54,21],23.5,31,'Hər güllə ağır zərbədir.',[88,45,90,40]],
 M249:['M249','Pulemyot',2,R,{mag:100,res:100,max:300,rof:.075,spread:.028,ads:.010,rl:4.2,rec:[.014,.010],sr:.92},[58,63,5,15],[43,50,20],[25,41,19],24,31.5,'100 patronluq qutu. Doldurulması uzundur.',[72,88,50,42]],
 AWP:['AWP','Snayper',9,SN,{mag:5,res:20,max:40},[91,97,2,11],[78,85,8],[55,66,10.5],11,18.7,'Bir güllə, bir hədəf. Nişan alanda optika açılır.',[100,12,100,30]],
 M24:['M24','Snayper',9,SN,{mag:5,res:20,max:40,rl:.75,shell:true},[80,86,4,15],0,[48,62,18],21,27,'Patronlar bir-bir doldurulur.',[96,14,98,34]],
 M82B:['Barrett M82','Ağır snayper',9,SN,{mag:10,res:20,max:40,rof:.55,bolt:0,dmg:400,rec:[.085,.024],sr:.6,rl:3},[74,80,0,13],[62,73,14],[42,56,16],17,24,'Ən güclü tüfəng. Yarıavtomat atəş.',[100,30,95,12]],
 KAR98K:['Kar98k','Snayper',9,SN,{mag:5,res:20,max:40,rl:.7,shell:true,zoom:20,sr:.8},[84,89,8,17],0,[44,62,18],21,25.5,'Köhnə, amma ölümcül.',[92,16,94,36]],
 M1014:['M1014','Yarıavtomat ov tüfəngi',3,SH,{mag:7,res:28,max:56},[70,76,2,15],0,[28,46,18],23,26.7,'Pompasız, ardıcıl atəş.',[92,55,35,26]],
 M1873:['Qısa lüləli qoşalülə','Ov tüfəngi',3,SH,{mag:2,res:20,max:40,rof:.2,spread:.075,ads:.06,dmg:20,rl:.6,range:20,noEj:1},[37,45,1,13],0,[5,22,11.5],15.5,18,'İki lülə. Çox yaxından atəş aç.',[100,30,15,18]],
 MiniUzi:['Mini Uzi','Pistolet-pulemyot',4,R,{mag:32,res:128,max:256,dmg:21,rof:.058,spread:.03,ads:.013,rec:[.010,.008],rl:1.7,range:50,noise:30,snd:'smg'},[19,28,4,22],[18,29,3],[8,17,28],32,40,'Dəqiqədə 1000-dən çox atəş.',[44,100,42,66]],
 G18:['Glock 18','Avtomat tapança',1,PI_,{mag:20,res:100,max:200,auto:true,rof:.062,dmg:24,spread:.022,sr:1.1},[13,20,0,12],0,[8,12,8],16,18,'Fasiləsiz atəş açan tapança.',[36,95,50,50]],
 M9:['Beretta M9','Tapança',1,PI_,{mag:15,res:75,max:150},[15,21,0,11],0,[8,12,8],13,14.4,'Dəqiq xidməti tapança.',[38,58,74,62]],
 DesertEagle:['Desert Eagle','Ağır tapança',1,PI_,{mag:7,res:35,max:70,dmg:95,rof:.26,rec:[.052,.014],sr:.72,heavy:1},[18,26,1,13],0,[10,15,9],17.5,19.8,'Əldə top. Güclü geri təpmə.',[92,30,66,20]],
 M1917:['M1917 revolver','Revolver',1,PI_,{mag:6,res:36,max:72,dmg:80,rof:.3,rl:.42,shell:true,rec:[.044,.012],sr:.8,noEj:1,heavy:1},[22,27,0,12],0,[10,14,9],16,18.2,'Altı patron, bir-bir doldurulur.',[86,26,70,30]],
 FireAxe:['Yanğın baltası II','Yaxın döyüş',5,ML,{dmg:95}],BaseballBat:['Beysbol dəyənəyi','Yaxın döyüş',5,ML,{dmg:70,rof:.6}],Katana_01:['Katana','Yaxın döyüş',5,ML,{dmg:110,rof:.52}],Shovel:['Bel','Yaxın döyüş',5,ML,{dmg:75,tw:1}],PickAxe:['Külüng','Yaxın döyüş',5,ML,{dmg:120,rof:.9}],Hammer_01:['Çəkic','Yaxın döyüş',5,ML,{dmg:72,rof:.55,one:16}],
 Pan:['Tava','Yaxın döyüş',5,ML,{dmg:60,rof:.55,one:15,tw:1}],PoliceBaton_02:['Polis dəyənəyi','Yaxın döyüş',5,ML,{dmg:55,rof:.45,one:14}],Knife_01:['Süngü bıçağı','Yaxın döyüş',5,ML,{dmg:58,rof:.36,one:11}],Knife_02:['Mətbəx bıçağı','Yaxın döyüş',5,ML,{dmg:50,rof:.34,one:11}],Knife_03:['Maçete','Yaxın döyüş',5,ML,{dmg:80,rof:.46,one:12}]};
for(const k in A){const[n,tp,slot,b,o,g,m,f,by,sy,d,st]=A[k];ARS[k]={g,m,f,by,sy};const w=WP[k]={n,tp,slot,ars:1,...b,...o,d:d||'Səssiz silah, sursat tələb etmir.',st:st||[clamp(o.dmg/1.2,0,100),clamp(36/(o.rof||.72),0,100),5,100]};if(!w.melee){w.res??=w.mag*3;w.max??=w.mag*7}INA[k]=n}}
const ARK=Object.keys(ARS);
// yalnız paket olan (şəxsi) tərtibdə işə düşür
function arsInit(){if(!pkHas('guns')){for(const k of ARK)delete WP[k];ARK.length=0;return}for(const k of ARK){WORDER.splice(WORDER.indexOf('molotov'),0,k);GUNS[k]=()=>arsGun(k)}}
const arsMat=k=>new THREE.MeshStandardMaterial({map:arsMat[k]??=Object.assign(photoTex('g-'+k),{flipY:false}),roughness:.52,metalness:.30,envMapIntensity:1.1});
const triSplit=(g,f)=>{const p=g.attributes.position,I=g.index.array,A=[],B=[];for(let i=0;i<I.length;i+=3){let ok=true;for(let k=0;k<3;k++)if(!f(p.getX(I[i+k]),p.getY(I[i+k]),p.getZ(I[i+k])))ok=false;(ok?B:A).push(I[i],I[i+1],I[i+2])}return[A,B].map(x=>{if(!x.length)return null;const q=g.clone();q.setIndex(x);return q.toNonIndexed()})};
function arsGun(k){const m='g_'+k,W=WP[k],A=ARS[k],g=pkGeo('guns',k);GM[m]??=arsMat(k);g.computeBoundingBox();const bb=g.boundingBox;
  if(W.melee){// dəstək +y boyunca durur, zərbə tərəfi -z
    const L=bb.max.z-bb.min.z,cy=(bb.min.y+bb.max.y)/2;g.translate(0,-cy,-bb.min.z);if(k==='PoliceBaton_02')g.translate(0,cy-bb.max.y+.02,0);if(W.tw)g.rotateZ(HPI);g.rotateX(HPI);const h=W.one?W.one/100:0;g.translate(0,W.one?L+.10-h/2-.005:L-.18,0);
    return{body:{[m]:[g.toNonIndexed()]},slide:{},mag:{},muzzle:V3(0,.6,-.1),grip:V3(0,-.08,0),fore:V3(0,.12,0),magP:V3(),sight:0,hip:V3(.20,W.one?-.30:-.24,W.one?-.40:-.46),adsZ:-.4,lh:'none',eject:V3(),one:!!W.one}}
  const c=v=>v/100,[gx0,gx1,gy0,gy1]=A.g,cup=W.slot===1,dz=.022-c((gx0+gx1)/2),dy=(cup?-.032:-.030)-c((gy0+gy1)/2);g.translate(0,dy,dz);const Y=y=>c(y)+dy,X=x=>c(x)+dz;let[b,mg]=A.m?triSplit(g,(x,y,z)=>z>X(A.m[0])-.012&&z<X(A.m[1])+.012&&y<Y(A.m[2])+.004):[g.toNonIndexed(),null];const by=Y(A.by);
  return{body:{[m]:[b]},slide:{},mag:mg?{[m]:[mg]}:W.shell?W.pel?{red:[cz(0,by-.05,-.045,.0095,.045,12)],brass:[cz(0,by-.05,-.020,.01,.012,12)]}:{brass:[cz(0,by-.02,-.04,.0055,.05,10)]}:{},muzzle:V3(0,by,X(0)-.015),eject:V3(.026,by+.004,-.05),grip:V3(0,cup?-.032:-.030,.022),fore:V3(0,Y(A.f[2]),X((A.f[0]+A.f[1])/2)),magP:A.m?V3(0,Y(A.m[2]*.42),X((A.m[0]+A.m[1])/2)):V3(0,by-.05,-.05),sight:Y(A.sy),slideD:0,hip:cup?V3(.100,-.115-(by-.04)*.7,-.36):V3(.100,-.172-(by-.0675)*.7,-.32),adsZ:cup?-.34:-.26,lh:cup?'cup':'fore',bolt:cup||W.shell&&W.pel?null:[-.030,by+.012,.03]}}
// eyni yuvadakı silahla dəyişmə: köhnəsi yerdə qalır, sursatı özündədir
const arsGroup=k=>k==='pistol'||WP[k].mag===undefined&&!WP[k].melee||WP[k].throw||WP[k].use||k==='ray'?0:WP[k].slot;
function arsSwap(it){const t=it.t,s=arsGroup(t);if(!s||!ARK.length)return;const o=WORDER.find(k=>k!==t&&P.own[k]&&arsGroup(k)===s);if(!o)return;P.own[o]=0;const n={t:o,x:it.x,y:it.y,z:it.z,dyn:1};itemPut(n);n.g.rotation.y=it.g.rotation.y;ITEMS.push(n);if(P.last===o)P.last='pistol';return o}
function arsReset(){for(let i=ITEMS.length-1;i>=0;i--)if(ITEMS[i].dyn){scene.remove(ITEMS[i].g);ITEMS.splice(i,1)}}
// anbar: yeni şəhərin şərq səkisində bütün silahlar masalarda düzülüb; bir neçəsi xəritəyə səpələnib
function arsPlace(){if(!ARK.length)return;const L=ARK.filter(k=>!WP[k].melee).sort((a,b)=>WP[b].slot-WP[a].slot),ME=ARK.filter(k=>WP[k].melee),T=[];for(let r=0;r<4;r++)T.push([44.4+r*4.25,-162.7]);
  const lay=(A,row)=>A.forEach((k,i)=>{const q=i/A.length*4,t=Math.floor(q),n=Math.ceil(A.length/4),u=i-Math.ceil(t*A.length/4);ITEMS.push({t:k,x:T[t][0]-1.75+(u+.5)*3.5/n,z:-162.7+row,y:.86,ry:HPI*0+.06*Math.sin(i*5)})});lay(L,-.28);lay(ME,.42);
  for(const[t,k]of[[1,'AK47'],[4,'M9'],[7,'M1014'],[9,'MiniUzi'],[12,'Katana_01'],[15,'M24'],[18,'SCARL']]){const a=ITEMS.filter(i=>i.t==='ammo'&&Math.abs(i.y-groundY(i.x,i.z))<.05)[t];if(a)ITEMS.push({t:k,x:a.x+.55,z:a.z+.1,y:a.y})}}
function arsTables(){if(!pkHas('guns'))return;for(let r=0;r<4;r++){const x=44.4+r*4.25,z=-162.7;box('wood',x,.82,z,3.7,.06,1.5,{uv:.5,col:0x9a8062});for(const a of[-1.7,1.7])for(const b of[-.62,.62])box('metal',x+a,.40,z+b,.06,.8,.06,{col:0x4a4d50});box('metal',x,.22,z,3.4,.03,1.2,{col:0x3c4042});collide(x,z,3.7,1.5,0,.86);crate(x-1,z,.5,.1)}
  const t=canvasTex(1024,160,g=>{g.fillStyle='#1c2a1a';g.fillRect(0,0,1024,160);g.strokeStyle='#d8c98a';g.lineWidth=8;g.strokeRect(10,10,1004,140);g.fillStyle='#f0e2a4';g.font='700 104px SMFont,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SİLAH ANBARI',512,86)});MAT.arSign=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.8,roughness:.6});addGeo('arSign',new THREE.PlaneGeometry(5.6,.87),TR(50.7,3.2,-163.9));for(const x of[48.1,53.3])box('metal',x,1.6,-163.95,.08,3.2,.08,{col:0x4a4d50});light(46.4,2.9,-162.2,0xfff0d8,16,8);light(55,2.9,-162.2,0xfff0d8,16,8);
  ITEMS.push({t:'ammo',x:42.1,z:-161.6,y:0},{t:'ammo',x:59,z:-161.4,y:0},{t:'ammo',x:50.6,z:-161.2,y:0})}
