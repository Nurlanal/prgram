// =====================================================================
//  İÇƏRİŞƏHƏR: əhəngdaşı evlər, tağlar, şüşəbəndlər, qala divarı, Qoşa Qala qapısı, Qız Qalası
//  (real abidələrdən ilhamlanıb, küçə planı oyuna uyğunlaşdırılıb — dəqiq xəritə deyil)
// =====================================================================
// sıralı daş hörgü: R sıra, sırada C daş; tam prosedur, fayl tələb etmir
function blockTex(S,R,C,seed,o){const n=noiseField(S,8,6,seed),f=noiseField(S,S>>2,2,seed+3,.8),h=new Float32Array(S*S),T=new Float32Array(S*S),W=[];let s=seed*7919;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let j=0;j<R;j++){const a=[];const off=r();for(let i=0;i<C;i++)a.push((i+off+(r()-.5)*o.jit)/C);W.push(a.map((x,i)=>[x,i+1<C?a[i+1]:a[0]+1,r()]))}
  for(let y=0;y<S;y++){const fy=y/S*R,j=fy|0,ey=Math.min(fy-j,1-fy+j)/R;for(let x=0;x<S;x++){const i=y*S+x;let u=x/S;if(u<W[j][0][0])u+=1;let b=W[j][0];for(const q of W[j])if(u>=q[0]&&u<q[1])b=q;const ex=Math.min(u-b[0],b[1]-u),d=Math.min(ex,ey)*2+(n[i]-.5)*o.wob,k=sstep(o.gap*.4,o.gap*o.rnd,d);
    h[i]=k*(.75+b[2]*.25)+(n[i]-.5)*.35-Math.pow(clamp((f[i]-.72)*4),2)*o.pit*k;T[i]=k?b[2]*k:-1*(1-k)}}
  return{h,T,n,f}}
function stoneMats(){const S=Math.min(512,Math.max(256,Q.tex)),K=S/512;
  let b=blockTex(S,8,5,17,{jit:.5,wob:.010,gap:.007,rnd:1.6,pit:.6}),c=(i)=>{const t=Math.max(0,b.T[i]),m=clamp(b.h[i]*1.6),v=(.80+t*.16+(b.n[i]-.5)*.30)*(.70+.30*m);return[224*v,(203+t*5)*v,(170-t*9)*v]};
  MAT.stone=enhance(pbr(ormFrom(S,b.h,i=>.9-(b.f[i]-.5)*.1),{map:mkTex(S,c),normalMap:normalFrom(S,b.h,2.4*K)}),{grime:1,wet:1});
  b=blockTex(S,12,8,29,{jit:.5,wob:.022,gap:.007,rnd:3,pit:.25});
  MAT.cob=enhance(pbr(ormFrom(S,b.h,i=>.74+(b.n[i]-.5)*.3),{map:mkTex(S,i=>{const t=Math.max(0,b.T[i]),m=clamp(b.h[i]*1.5),v=(.46+t*.26+(b.n[i]-.5)*.34)*(.55+.45*m);return[176*v,166*v,150*v]}),normalMap:normalFrom(S,b.h,2.6*K)}),{puddle:1,pl:.47,macro:.6});
  MAT.stoneD=new THREE.MeshStandardMaterial({map:MAT.stone.map,normalMap:MAT.stone.normalMap,roughness:.9,vertexColors:true,side:THREE.DoubleSide,emissive:0xffb060,emissiveMap:MAT.stone.map,emissiveIntensity:.15})} // abidə: zəif bədii işıqlandırma
const uvK=(g,k)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*k,u.getY(i)*k);return g};
// tağ konturu: oturacaq yarımeni a, dabanı y0, zirvəsi y1; p>0 — sivri şərq tağı
function archPath(P,cx,a,yb,y0,y1,p=0){P.moveTo(cx-a,yb);P.lineTo(cx-a,y0);const H=y1-y0;if(p){P.bezierCurveTo(cx-a,y0+H*.62,cx-a*.55,y0+H*.80,cx,y1);P.bezierCurveTo(cx+a*.55,y0+H*.80,cx+a,y0+H*.62,cx+a,y0)}else{P.bezierCurveTo(cx-a,y0+H*.55,cx-a*.55,y1,cx,y1);P.bezierCurveTo(cx+a*.55,y1,cx+a,y0+H*.55,cx+a,y0)}P.lineTo(cx+a,yb);P.closePath();return P}
const rectS=(x0,y0,x1,y1)=>{const s=new THREE.Shape();s.moveTo(x0,y0);s.lineTo(x1,y0);s.lineTo(x1,y1);s.lineTo(x0,y1);s.closePath();return s};
const EXG={};const exg=(k,f,d)=>EXG[k]??=(()=>{const g=new THREE.ExtrudeGeometry(f(),{depth:d,bevelEnabled:false,curveSegments:7});g.translate(0,0,-d/2);return uvK(g,.5)})();
// düzbucaqlı oyuğu tağa çevirən künc daşları və qabarıq çərçivə
const archFill=(w,h,d,p=0)=>exg(`f${w}|${h}|${d}|${p}`,()=>{const s=rectS(-w/2,h-w*.62,w/2,h);s.holes.push(archPath(new THREE.Path(),0,w/2-.02,h-w*.62+.001,h-w*.6,h-.05,p));return s},d);
const archTrim=(w,h,t,d,p=0)=>exg(`t${w}|${h}|${t}|${d}|${p}`,()=>{const s=archPath(new THREE.Shape(),0,w/2+t,0,h-w*.6,h+t,p);s.holes.push(archPath(new THREE.Path(),0,w/2,0.001,h-w*.6,h-.05,p));return s},d);
const STONE=[0xf2e2c4,0xe6d2ae,0xd9c8aa,0xefd9b0,0xcfc0a6,0xe2d3bb];
const WOODC=[0x6b4a32,0x5a3f2c,0x4d5f54,0x7a5a3a,0x51606a];
function facade(x0,z0,ux,uz,nx,nz,len,fl_,o={}){const mw=3.3,n=Math.round(len/mw),w=len/n,fh=3.05,ry=Math.atan2(nx,nz),col=STONE[sr(0,6)|0],g0=3.6,floors=o.fl??(fl_>6?3:2),wc=WOODC[sr(0,5)|0];
  const P=(u,out)=>[x0+ux*u+nx*out,z0+uz*u+nz*out],bx=(m,u,y,out,W,H,D,c,ex={})=>{const[a,b]=P(u,out);box(m,a,y,b,W,H,D,{ry,col:c,ox:u,uv:.5,...ex})},gx=(m,g,u,y,out,c)=>{const[a,b]=P(u,out);addGeo(m,g,TR(a,y,b,ry),c)},hole=o.hole||[],trim=0xfff0d6;
  for(let i=0;i<n;i++){const u=(i+.5)*w;
    if(!(o.open||[]).some(r=>u>r[0]&&u<r[1])){const k=srnd(),dw=w-.75,H=2.95; // birinci mərtəbə: tağlı dükan
      bx('stone',u,.22,-.17,w,.44,.46,0xb9ab92);bx('stone',u,(H+g0)/2,-.2,w,g0-H,.4,col);for(const s of[-1,1])bx('stone',u+s*(w/2-.1875),H/2+.2,-.2,.375,H-.4,.4,col);
      gx('stone',archFill(+dw.toFixed(2),H,.4),u,0,-.2,col);gx('stone',archTrim(+dw.toFixed(2),H,.16,.12),u,0,.03,trim);
      if(k<.55){const[a,b]=P(u,-.225);SHUT.push([a,b,ry]);bx('wood',u,1.55,-.32,dw,2.8,.08,wc,{uv:.4});for(let q=0;q<4;q++)bx('metal',u,.55+q*.72,-.262,dw-.1,.05,.03,0x3a3836);bx('metal',u,1.55,-.262,.05,2.7,.04,0x2e2c2a)}
      else{bx('glass',u,1.75,-.36,dw,2.4,.04,0xffffff);bx('wood',u,.62,-.30,dw,.5,.1,wc);for(let q=-1;q<=1;q++)bx('wood',u+q*dw/3,1.75,-.3,.06,2.4,.09,wc);bx('wood',u,2.05,-.3,dw,.07,.09,wc);if(srnd()<.5){bx('wood',u,1.6+srnd()*.6,-.24,dw-.1,.22,.05,0x9a8a78,{rz:sr(-.2,.2)});bx('wood',u,1.2+srnd()*.4,-.22,dw-.1,.22,.05,0x9a8a78,{rz:sr(-.2,.2)})}}}
    bx('stone',u,g0+.02,.04,w,.16,.16,trim);
    for(let f=0;f<floors;f++){const y=g0+f*fh,dead=hole.some(h=>i>=h[0]&&i<=h[1]&&f>=h[2]&&f<=h[3]);
      if(dead){bx('con',u,y+.1,-1.6,w,.22,3,0x77726a,{rx:sr(-.05,.12),rz:sr(-.1,.1)});bx('stone',u,y+1.5,-3,w,fh,.2,0x6d6048);for(let q=0;q<3;q++)bx('wood',u+sr(-1.2,1.2),y+sr(.4,2.4),-.9,.16,.16,2.6,0x3a2c22,{rx:sr(-.5,.5),rz:sr(-.3,.3)});if(srnd()<.8)bx('stone',u+sr(-1,1),y+sr(.4,1.2),-.2,sr(.8,1.6),sr(.6,1.4),.36,col,{rz:sr(-.25,.25)});continue}
      const ww=1.15,wh=1.8,yb=y+.72,sw=(w-ww)/2,bal=(i+(o.bo||0))%3===1&&f===floors-1||(i+(o.bo||0))%6===4&&f===0;
      bx('stone',u,y+.36,-.17,w,.72,.34,col);bx('stone',u,(yb+wh+y+fh)/2,-.17,w,fh-.72-wh,.34,col);for(const s of[-1,1])bx('stone',u+s*(w/2-sw/2),yb+wh/2,-.17,sw,wh,.34,col);
      const L=srnd(),R1=L*997%1,R2=L*631%1;if(L<.2&&!o.dark){const[a,b]=P(u,-.215);windowRoom(a,yb+wh/2,b,ry,ww,wh,R1,R2,L<.07?1:L<.1?.5:L*433%1*.07)}else bx('glass',u,yb+wh/2,-.24,ww,wh,.04,0xffffff);
      if(!bal){gx('stone',archFill(ww,wh,.3),u,yb,-.16,col);gx('stone',archTrim(ww,wh,.13,.1),u,yb,.03,trim);bx('stone',u,yb-.07,.07,ww+.4,.12,.24,trim);bx('wood',u,yb+wh/2,-.19,.06,wh,.06,wc);bx('wood',u,yb+wh*.6,-.19,ww,.05,.06,wc);
        if(srnd()<.3)for(const s of[-1,1])bx('wood',u+s*(ww/2+.3),yb+wh*.42,.10,.52,wh*.84,.05,wc,{uv:.8})
        else if(srnd()<.14){bx('plain',u+w/2-.48,y+.45,.17,.72,.5,.3,0xa9a79e);const[a,b]=P(u+w/2-.48,.33);cyl('black',a,y+.45,b,.19,.02,{rx:Math.PI/2,ry})}}
      else{const D=1.05,bw=w-.35,hh=2.62; // şüşəbənd: taxta, şəbəkəli, küçəyə çıxan eyvan
        bx('wood',u,y+.10,D/2,bw+.1,.16,D+.06,wc);for(const s of[-1,0,1]){const[a,b]=P(u+s*(bw/2-.12),.42);box('wood',a,y-.28,b,.12,.12,1.0,{ry,rx:-.72,col:wc});}
        bx('wood',u,y+.55,D,bw,.78,.06,wc,{uv:.9});for(const s of[-1,1])bx('wood',u+s*bw/2,y+.55,D/2,.06,.78,D,wc,{uv:.9});for(let q=0;q<5;q++)bx('wood',u-bw/2+(q+.5)*bw/5,y+.55,D+.035,bw/5-.14,.5,.03,0x9b7a58);
        const lit=srnd()<.3&&!o.dark;bx('glass',u,y+1.72,D-.02,bw,1.55,.02,0xffffff);for(const s of[-1,1])bx('glass',u+s*(bw/2-.01),y+1.72,D/2,.02,1.55,D,0xffffff);if(lit){const[a,b]=P(u,D-.004);windowRoom(a,y+1.72,b,ry,bw,1.5,R1*.7,R2,.55)}
        const m=8;for(let q=0;q<=m;q++)bx('wood',u-bw/2+q*bw/m,y+1.72,D+.012,q%4?.035:.09,1.56,.06,wc);for(const v of[1.32,1.72,2.12])bx('wood',u,y+v,D+.012,bw,.035,.05,wc);for(const s of[-1,1]){for(const q of[.33,.66])bx('wood',u+s*bw/2,y+1.72,D*q,.05,1.55,.04,wc);bx('wood',u+s*bw/2,y+1.72,D/2,.05,.04,D,wc)}
        for(let q=0;q<m;q++)if((q*5+i*3+f)%3)bx('plain',u-bw/2+(q+.5)*bw/m,y+2.31,D+.004,bw/m-.04,.33,.02,[0x7a1c18,0x1d4f6e,0xa8761c,0x24603c][(q+i)%4]);
        bx('wood',u,y+hh-.07,D/2,bw+.16,.14,D+.12,wc);bx('metal',u,y+hh+.10,D/2+.04,bw+.34,.05,D+.34,0x5c4c42,{rx:.14})}}}
  const H=g0+floors*fh;bx('stone',len/2,H+.12,.06,len+.2,.24,.6,trim);bx('stone',len/2,H+.5,-.2,len+.2,.55,.4,col);bx('stone',len/2,H+.83,-.16,len+.24,.12,.56,trim);for(let u=.2;u<len;u+=.55)bx('stone',u,H-.1,.13,.2,.2,.26,trim);
  for(let i=0;i<n;i+=4){const[a,b]=P(i*w+.12,.09);cyl('metal',a,H/2,b,.05,H,{s:7,col:0x6e6a62})}
  for(let i=1;i<n;i+=3){const u=i*w,[a,b]=P(u,.42);if((o.open||[]).some(r=>u>r[0]&&u<r[1]))continue;bx('metal',u,3.12,.24,.04,.04,.46,0x222222);lantern(a,2.86,b,ry,srnd()<.6&&!o.dark)} // divar fənərləri
  return H}
function lantern(x,y,z,ry,on){cyl(on?'emWarm':'black',x,y,z,.035,.10,{s:6});for(let q=0;q<4;q++){const a=ry+q*Math.PI/2+.785;cyl('metal',x+Math.sin(a)*.10,y,z+Math.cos(a)*.10,.009,.30,{s:4,col:0x222222})}cyl('metal',x,y+.2,z,.03,.13,{r1:.14,s:4,ry:ry+.785,col:0x222222});cyl('metal',x,y-.17,z,.12,.03,{s:4,ry:ry+.785,col:0x222222})}
// dəndənəli qala divarı; n = üz tərəfin normalı (+1/−1), ox boyunca x və ya z
function fortWall(x0,z0,x1,z1,h,t=1.4,o={}){const ax=Math.abs(x1-x0)>Math.abs(z1-z0),L=ax?Math.abs(x1-x0):Math.abs(z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2,S=6,n=Math.ceil(L/S),c=o.col??0xdcc9a4,at=(u,y,off,W,H,D,C=c)=>ax?box('stone',cx-L/2+u,y,cz+off,W,H,D,{col:C,uv:.42}):box('stone',cx+off,y,cz-L/2+u,D,H,W,{col:C,uv:.42});
  for(let i=0;i<n;i++)at((i+.5)*L/n,h/2,0,L/n,h,t);const F=o.f||[1];for(const f of F){at(L/2,.7,f*(t/2+.12),L,1.4,.24,0xb9a888);at(L/2,h-1.35,f*(t/2+.05),L,.18,.14,0xf0dfbc);for(let u=3;u<L;u+=4.2){box('black',ax?cx-L/2+u:cx+f*(t/2+.005),h*.55,ax?cz+f*(t/2+.005):cz-L/2+u,ax?.14:.02,.95,ax?.02:.14)}
    for(let u=.7;u<L-.3;u+=1.75){at(u,h+.5,f*(t/2-.22),1.05,1.0,.44);at(u,h+1.12,f*(t/2-.22),.62,.26,.44);at(u,h+1.32,f*(t/2-.22),.28,.18,.44)}}}
const towG=(r0,r1,h,s,k=.42)=>{const g=new THREE.CylinderGeometry(r1,r0,h,s,1,true),u=g.attributes.uv,q=Math.max(1,Math.round(2*Math.PI*r0*k));for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*q,u.getY(i)*h*k);return g};
function fortTower(x,z,r,h,col=0xdcc9a4){const y=groundY(x,z);addGeo('stone',towG(r*1.08,r,h,28),TR(x,y+h/2,z),col);cyl('stone',x,y+h-.05,z,r,.1,{s:28,col:0x8d7f68});cyl('stone',x,h-1.3,z,r*1.06,.2,{s:28,col:0xf0dfbc});const n=Math.round(2*Math.PI*r/1.7);for(let i=0;i<n;i++){const a=i/n*6.283,X=x+Math.sin(a)*(r-.2),Z=z+Math.cos(a)*(r-.2);box('stone',X,h+.5,Z,1,1,.44,{ry:a,col,uv:.42});box('stone',X,h+1.14,Z,.56,.3,.44,{ry:a,col,uv:.42})}for(let i=0;i<8;i++){const a=i*.785;box('black',x+Math.sin(a)*(r*1.035),h*.52,z+Math.cos(a)*(r*1.035),.14,1,.05,{ry:a})}collide(x,z,r*1.8,r*1.8,y,y+h);}
// Qoşa Qala qapısı: iki sivri tağ, yan bürclər; darvazalar bağlıdır
function doubleGate(z){const g=new THREE.ExtrudeGeometry((()=>{const s=rectS(-12.4,0,12.4,9.6);for(const x of[-4.7,4.7])s.holes.push(archPath(new THREE.Path(),x,2.7,.001,3.7,6.4,1));return s})(),{depth:1.6,bevelEnabled:false,curveSegments:10});uvK(g,.42);addGeo('stone',g,TR(0,0,z-1.6),0xe2cfaa);
  for(const x of[-4.7,4.7]){const t=new THREE.ExtrudeGeometry((()=>{const s=archPath(new THREE.Shape(),x,3.15,0,3.7,7.0,1);s.holes.push(archPath(new THREE.Path(),x,2.7,.001,3.7,6.4,1));return s})(),{depth:.22,bevelEnabled:false,curveSegments:10});addGeo('stone',uvK(t,.42),TR(0,0,z),0xf6e6c4);
    for(const s of[-1,1]){box('wood',x+s*1.36,3.1,z-.95,2.68,6.2,.16,{col:0x5a4230,uv:.35});for(let q=0;q<6;q++)box('metal',x+s*1.36,.5+q*.95,z-.85,2.6,.10,.05,{col:0x3a3632})}box('metal',x,2.2,z-.83,.9,.12,.1,{col:0x2c2a28});
    cyl('stone',x,7.7,z+.05,.5,.16,{rx:Math.PI/2,s:20,col:0xf6e6c4});cyl('stone',x,7.7,z+.1,.34,.16,{rx:Math.PI/2,s:20,col:0xb9a888})}
  box('stone',0,8.5,z+.08,24.8,.22,.2,{col:0xf6e6c4});for(let x=-11.4;x<12;x+=1.75){box('stone',x,10.1,z-.3,1.05,1,.5,{col:0xe2cfaa});box('stone',x,10.75,z-.3,.6,.32,.5,{col:0xe2cfaa})}
  for(const s of[-1,1])fortTower(s*11.6,z+.4,2.3,11.2);collide(0,z-.5,25,1,0,12)}
// küçənin üstündən keçən daş tağ
function streetArch(z,h=8.2,col=0xe6d2ae){const g=EXG.sa??=uvK(new THREE.ExtrudeGeometry((()=>{const s=rectS(-12,0,12,8.2);s.holes.push(archPath(new THREE.Path(),0,6.3,.001,4.1,6.9,1));for(const x of[-9.75,9.75])s.holes.push(archPath(new THREE.Path(),x,1.75,.001,2.1,3.5,1));return s})(),{depth:1.1,bevelEnabled:false,curveSegments:10}),.5);
  addGeo('stone',g,TR(0,0,z-.55),col);for(const f of[-1,1]){box('stone',0,7.55,z+f*.6,24,.16,.14,{col:0xf6e6c4});for(const s of[-1,1])box('stone',s*7.15,.6,z+f*.58,1.8,1.2,.12,{col:0xb9a888})}box('stone',0,8.3,z,24,.22,1.4,{col:0xf6e6c4});
  for(const s of[-1,1]){collide(s*7.15,z,1.7,1.1,0,8);collide(s*11.75,z,.5,1.1,0,8);collide(s*9.6,z,4.8,1.1,3.6,8.2)}collide(0,z,14,1.1,7,8.2);lantern(-5.9,4.4,z,0,true);lantern(5.9,4.4,z,0,true)}
// Qız Qalası: silindr gövdə, yuxarıda yivli daş sıralar, bir tərəfdə dolu çıxıntı
function maidenTower(x,z,r=8.2,h=29){const s=40,c=0xe8d4ac;addGeo('stoneD',towG(r+.55,r+.15,h*.46,s),TR(x,h*.23,z),c);
  const N=26,y0=h*.46,dh=(h-y0)/N;for(let i=0;i<N;i++){addGeo('stoneD',towG(r-.05,r-.05,dh*.5,s,.5),TR(x,y0+(i+.25)*dh,z),0xb29a74);addGeo('stoneD',towG(r+.14,r+.14,dh*.5,s,.5),TR(x,y0+(i+.75)*dh,z),c)}
  cyl('stoneD',x,h,z,r+.2,.3,{s,col:0xa08a68});addGeo('stoneD',towG(r-.2,r-.3,1.1,s),TR(x,h+.6,z),c);
  const b=new THREE.Shape();b.moveTo(-1.9,0);b.lineTo(-1.9,6);b.absarc(0,6.5,1.9,Math.PI,0,true);b.lineTo(1.9,0);b.closePath();const g=uvK(new THREE.ExtrudeGeometry(b,{depth:h-.4,bevelEnabled:false,curveSegments:8}),.42);g.rotateX(-Math.PI/2);addGeo('stoneD',g,TR(x,0,z,.35).multiply(TR(0,0,-r+1.2)),c);
  for(let i=0;i<9;i++){const a=-1.57+(i%3-1)*.55,y=6+i*2.4;box('black',x+Math.sin(a)*(r+.16),y,z+Math.cos(a)*(r+.16),.5,1.0,.5,{ry:a})}}
function minaret(x,z,h=21){addGeo('stoneD',towG(1.75,1.5,h*.72,18),TR(x,h*.36,z),0xdcc9a4);cyl('stoneD',x,h*.72+.1,z,1.55,.7,{r1:2.15,s:18,col:0xc9b48c});cyl('stoneD',x,h*.72+.55,z,2.2,.22,{s:18,col:0xf0dfbc});for(let i=0;i<14;i++){const a=i/14*6.283;box('stoneD',x+Math.sin(a)*2.08,h*.72+1.1,z+Math.cos(a)*2.08,.5,.95,.12,{ry:a,col:0xe2cfaa})}addGeo('stoneD',towG(1.1,1.05,h*.17,16),TR(x,h*.81,z),0xdcc9a4);const g=EXG.dm??=new THREE.SphereGeometry(1.2,16,8,0,7,0,1.65);addGeo('stoneD',g,TR(x,h*.89,z,0,0,0,V3(1,1.35,1)),0xb9a888);cyl('metal',x,h*.89+2.1,z,.03,1.1,{s:5,col:0x8a7a4a})}
// arxa plandakı alçaq damlar
function roofHouse(x,z,w,d,h,f=1){const c=STONE[Math.abs(Math.round(x*7+z))%6];box('stone',x,h/2,z,w,h,d,{col:c,skip:['1-']});box('stone',x,h+.2,z,w+.3,.4,d+.3,{col:0xf0dfbc,skip:['1-']});for(let u=-w/2+1.6;u<w/2-1;u+=2.8)for(let y=h-2;y>2;y-=3.2)box((Math.round(u*13+y*7+x)%5+5)%5===1?'emWin':'black',x+u,y,z+f*(d/2+.01),.95,1.5,.04)}
// yol nişanları (küçə adları)
const plate=(i,x,y,z,w,ry)=>signAt(i,x,y,z,w,ry,false,w/5);
