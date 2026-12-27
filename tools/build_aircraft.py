"""Təyyarə modelləri → game/assets/aircraft/<id>.glb + <id>.json (oynaqlar, işıqlar, şassi nöqtələri)"""
import sys,json,numpy as np
from meshlib import *; from aircraft_specs import S
OUT=sys.argv[1]; rad=np.radians
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def foil(tc,c0=0.,c1=1.,n=16,te=.0025,camber=.018):
    """qapalı aerofoil konturu, (x/c, y/c)"""
    b=(1-np.cos(np.linspace(0,np.pi,n)))/2; x=c0+(c1-c0)*b
    yt=5*tc*(.2969*np.sqrt(x)-.126*x-.3516*x**2+.2843*x**3-.1036*x**4)+te*x; yc=camber*4*x*(1-x)*(x*.7+.5)
    return np.vstack([np.column_stack([x[::-1],(yc+yt)[::-1]]),np.column_stack([x[1 if c0==0 else 0:],(yc-yt)[1 if c0==0 else 0:]])])
def loft(secs,c0,c1,vert=False,camber=.018,caps=True,org=(0,0,0)):
    """secs: [(span, xLE(z), chord, y0, tc, twist)] -> Mesh sağ tərəf"""
    P=[]
    for s,z,c,y,tc,tw in secs:
        f=foil(tc,c0,c1,camber=camber); f=np.vstack([f,f[:1]]); dx=(f[:,0]-.25)*c; dy=f[:,1]*c; a=rad(tw); zz=z+.25*c+dx*np.cos(a)+dy*np.sin(a); yy=dy*np.cos(a)-dx*np.sin(a)
        P.append(np.column_stack([yy,np.full(len(f),s)+0*yy,zz]) if vert else np.column_stack([np.full(len(f),s),y+yy,zz]))
    P=A(P)-A(org,float); m=Mesh(); k=P.shape[1]
    uv=np.stack([np.tile(np.linspace(0,1,k),(len(P),1)),np.tile(np.linspace(0,1,len(P))[:,None],(1,k))],2)
    du=np.gradient(P,axis=1); dv=np.gradient(P,axis=0); N=np.cross(du,dv); c=P.mean(1,keepdims=True); 
    if (N*(P-c)).sum()<0: N=-N
    # arxa kənarda normalı sındır
    N[:,0]=N[:,1];N[:,-1]=N[:,-2]; m.grid(P,uv,N=N)
    if caps:
        for e,sg in((0,-1),(-1,1)):
            q=P[e]; cc=q.mean(0); n=A([0,sg,0.]) if vert else A([sg,0,0.]); kk=len(q); m.add(np.vstack([cc,q]),np.tile(n,(kk+1,1)),np.full((kk+1,2),.5),sum(([0,j+1,j+2] for j in range(kk-1)),[]))
        if c0>0:                                      # ön kənarı bağla
            pass
    return m
def build(k,p):
    g=Glb(); L,fw,fh=p['L'],p['fw'],p['fh']; R=fh/2; info={}
    zc=L*.5-L*.045                                    # ağırlıq mərkəzi ~ 45% L
    Z=lambda x: x-zc                                  # burundan məsafə → z
    # --- gövdə
    nl=fh*1.55; tl=fh*3.3; xs=np.concatenate([nl*(1-np.cos(np.linspace(0,np.pi/2,26))),np.linspace(nl,L-tl,30)[1:],L-tl+tl*np.linspace(0,1,22)[1:]])
    prof=[]
    for x in xs:
        if x<nl:
            t=x/nl; r=(1-(1-t)**2.05)**.62; dy=-.13*fh*(1-t)**2; ry=r
            top=(1-(1-t)**2.0)**(.60 if p['cockpit']!='boeing' or k=='b787' else .66)
            w,hU,hD=r*fw/2,top*fh/2,(1-(1-t)**2.3)**.55*fh/2
            y=-.12*fh*(1-t)**1.7
        elif x>L-tl:
            t=(x-(L-tl))/tl; r=1-smooth(t*.97)**1.0*.93 if False else (1-t**1.75)*.955+.045; w=r*fw/2*(1-.12*t);hU=hD=r*fh/2; y=(1-r)*fh/2*.80
        else: w,hU,hD,y=fw/2,fh/2,fh/2,0
        prof.append((x,w,hU,hD,y))
    seg=64; a=np.linspace(0,2*np.pi,seg+1)              # 0=üst, sağa doğru
    P=np.zeros((len(prof),seg+1,3))
    for i,(x,w,hU,hD,y) in enumerate(prof):
        c,s=np.cos(a),np.sin(a); P[i]=np.column_stack([w*s,y+np.where(c>0,hU,hD)*c,np.full(seg+1,Z(x))])
    uv=np.stack([np.repeat((xs/L)[:,None],seg+1,1),np.repeat((a/2/np.pi)[None],len(xs),0)],2)
    F=Mesh().grid(P,uv,wrap=True); 
    # normal yönü
    v,n=F.v[0],F.n[0]; cc=np.zeros_like(v); cc[:,1]=np.repeat([q[4] for q in prof],seg+1); cc[:,2]=v[:,2]
    f=((v-cc)*n).sum(1)<0; n[f]*=-1; n[:seg+1]=[0,0,-1]
    parts={'fuselage':F}; metal=Mesh(); white=Mesh(); dark=Mesh()
    # APU
    metal.lathe([(Z(L)-.05,fh*.03),(Z(L)+.35,fh*.028)],16,c=(0,prof[-1][4],0))
    # qanad-gövdə keçidi (belly fairing)
    wx=p['wx']*L; cr=p['cr']; t=np.linspace(0,1,18); an=np.linspace(0,np.pi*2,33); B=np.zeros((18,33,3)); x0,x1=wx-cr*.28,wx+cr*1.38
    for i,tt in enumerate(t):
        e=(max(1e-4,1-(2*tt-1)**4))**.5; B[i]=np.column_stack([np.sin(an)*fw*.56*e,-fh*.30+np.cos(an)*fh*.27*e,np.full(33,Z(x0+(x1-x0)*tt))])
    BF=Mesh().grid(B,wrap=True); v,n=BF.v[0],BF.n[0]; f=((v-[0,-fh*.30,0])*n*[1,1,0]).sum(1)<0; n[f]*=-1; parts['belly']=BF
    # --- qanad kəsikləri
    b2=p['span']/2; r0=fw*.36; yk=b2*p['kink']; sw=np.tan(rad(p['sweep']))
    def sec(y):
        le=wx+(y-r0)*sw; 
        c=np.interp(y,[r0,yk,b2],[cr,p['ck'],p['ct']]); tc=np.interp(y,[r0,yk,b2],[.145,.118,.105]); tw=np.interp(y,[r0,yk,b2],[2.5,1,-1.5]); dy=-fh*.255+(y-r0)*np.tan(rad(p['dih']))
        if p['winglet']=='raked':
            dy+=1.9*max(0,(y-r0)/(b2-r0))**2.5
            if y>b2*.9: q=(y-b2*.9)/(b2*.1); le+=q*q*2.6; c*=1-.62*q*q
        return (y,Z(le),c,dy,tc,tw)
    ail0,ail1=(.73,.95) if k!='b787' else (.70,.87); f0,f1,f2=r0+fw*.17,yk,b2*ail0
    hf=.74; spans=sorted(set([r0,f0]+list(np.linspace(f0,f1,4))+list(np.linspace(f1,f2,5))+list(np.linspace(f2,b2*ail1,4))+list(np.linspace(b2*ail1,b2,7))))
    W=Mesh()
    def rng(a,b): return [s for s in spans if a-1e-6<=s<=b+1e-6]
    def put(m,mm): 
        for q in(mm,mm.mirror()): m.v+=q.v;m.n+=q.n;m.t+=q.t;m.i+=[i+0 for i in q.i]
    def merge(*ms):
        m=Mesh()
        for q in ms:
            if q.v: v,n,t,i=q.arr(); m.add(v,n,t,i)
        return m
    wl=[loft([sec(s) for s in rng(r0,f0)],0,1,caps=False),loft([sec(s) for s in rng(f0,b2*ail1)],0.0,hf,caps=False),loft([sec(s) for s in rng(b2*ail1,b2)],0,1)]
    # uclar
    ty,tz,tc_,tdy,_,_=sec(b2)
    if p['winglet'] in('shark','blend'):
        h=2.4 if p['winglet']=='shark' else 1.35; Q=[]
        for q in np.linspace(0,1,9):
            th=rad(80)*smooth(q*1.6); 
            yy=ty+h*.42*np.sin(min(1,q*1.6)*np.pi/2)*.6+ .12*q; hh=tdy+h*max(0,q)**1.35; Q.append((yy,hh,tz+h*.75*q**1.3,tc_*(1-.66*q),th))
        PP=[]
        for yy,hh,zz,c,th in Q:
            f=foil(.09,camber=0); f=np.vstack([f,f[:1]]); PP.append(np.column_stack([yy-f[:,1]*c*np.sin(th),hh+f[:,1]*c*np.cos(th),zz+f[:,0]*c]))
        PP=A(PP); m=Mesh(); N=np.cross(np.gradient(PP,axis=1),np.gradient(PP,axis=0)); cen=PP.mean(1,keepdims=True)
        if (N*(PP-cen)).sum()<0:N=-N
        m.grid(PP,N=N); parts['tail']=merge(m,m.mirror()); info['wingtip']=[float(Q[-1][0]),float(Q[-1][1]),float(Q[-1][2]+Q[-1][3]*.5)]
    else: info['wingtip']=[float(ty),float(tdy),float(tz+tc_*.5)]
    for m in list(wl): wl.append(m.mirror())
    parts['wing']=merge(*wl)
    # flap mexanizminin gondolaları
    for y in np.linspace(yk*1.05,f2*.97,3 if b2<25 else 4):
        q=sec(y); m=Mesh(); z0=q[1]+q[2]*.5; ln=q[2]*.78; pr=[(z0+ln*t,.16*(b2/17)**.5*np.sqrt(max(0,1-(2*t-1)**2))+.004) for t in np.linspace(0,1,12)]; m.lathe(pr,10,c=(y,q[3]-q[2]*.052,0)); wh=m; parts['wing']=merge(parts['wing'],wh,wh.mirror())
    # --- hərəkətli səthlər
    hinges=[]
    def ctrl(name,a,b,c0,mat='wing',secf=sec,vert=False,sym=True,camber=.018,yoff=0):
        S1,S2=secf(a),secf(b); 
        def H(q): return A([q[0],q[3]+0,q[1]+q[2]*c0]) if not vert else A([0,q[0],q[1]+q[2]*c0])
        h1,h2=H(S1),H(S2); ss=[secf(y) for y in np.linspace(a,b,4)]; m=loft(ss,c0,1,vert=vert,camber=camber)
        ax=h2-h1; ax/=np.linalg.norm(ax); m.xf(t=-h1)
        # bağlı ön kənar
        for sd in((1,-1) if sym else (1,)):
            mm=m if sd>0 else m.mirror(); pos=h1*[sd,1,1]; axs=ax*[sd,1,1]
            nm=name+('' if not sym else '_R' if sd>0 else '_L'); hinges.append((nm,{mat:mm},pos)); info.setdefault('hinge',{})[nm]=dict(axis=[float(v) for v in axs])
    ctrl('flap_in',f0,f1*.995,hf); ctrl('flap_out',f1*1.005,f2*.995,hf); ctrl('aileron',f2*1.005,b2*ail1*.995,hf)
    # spoilerlər
    for i,(a,b) in enumerate(((f0*1.25,f1*.96),(f1*1.05,(f1+f2)/2),((f1+f2)/2*1.01,f2*.97))):
        q1,q2=sec(a),sec(b); 
        def sp(q,x): f=foil(q[4],camber=.018,n=40); up=f[:40][::-1]; y=np.interp(x,up[:,0],up[:,1]); an=rad(q[5]); dx=(x-.25)*q[2]; return A([q[0],q[3]+y*q[2]*np.cos(an)-dx*np.sin(an)+.012,q[1]+.25*q[2]+dx*np.cos(an)])
        a0,a1,b0,b1=sp(q1,.60),sp(q1,.735),sp(q2,.60),sp(q2,.735); m=Mesh(); up=np.cross(b0-a0,a1-a0); up*=np.sign(up[1]); up/=np.linalg.norm(up)
        m.poly([a0,b0,b1,a1],n=up); m.poly([a0-up*.03,b0-up*.03,b1-up*.03,a1-up*.03],n=-up); m.xf(t=-a0); ax=(b0-a0)/np.linalg.norm(b0-a0)
        for sd in(1,-1):
            nm=f"spoiler{i}_"+('R' if sd>0 else 'L'); hinges.append((nm,{'spoiler':m if sd>0 else m.mirror()},a0*[sd,1,1])); info['hinge'][nm]=dict(axis=[float(v) for v in ax*[sd,1,1]])
    # --- quyruq
    ts=p['tailspan']/2; hc=ts*.62; hx=L-hc*1.55-L*.012-ts*.18; hy=fh*.20
    hs=lambda y:(y,Z(hx+y*np.tan(rad(33))),np.interp(y,[0,ts],[hc,hc*.36]),hy+y*np.tan(rad(6)),.10,0)
    m=loft([hs(y) for y in np.linspace(0,ts*.955,6)],0,.72,camber=0,caps=False); m2=loft([hs(y) for y in np.linspace(ts*.955,ts,3)],0,1,camber=0); m3=loft([hs(y) for y in (0,ts*.09)],0,1,camber=0,caps=False)
    parts['wing']=merge(parts['wing'],m,m.mirror(),m2,m2.mirror(),m3,m3.mirror()); ctrl('elevator',ts*.09,ts*.95,.72,secf=hs,camber=0)
    fn=p['fin']; fc=fn*.98; fx=L-fc*1.18-fn*.42; y0=fh*.36
    vs=lambda y:(y,Z(fx+(y-y0)*np.tan(rad(40))),np.interp(y,[y0,y0+fn*1.08],[fc,fc*.36]),0,.11,0); ytop=y0+fn*1.08
    f_=loft([vs(y) for y in np.linspace(y0,ytop*.985,8)],0,.70,vert=True,camber=0,caps=False); 
    def finuv(m):
        for i,v in enumerate(m.v): m.t[i]=np.column_stack([(v[:,2]-Z(fx))/(fc*1.0+fn*.95),1-(v[:,1]-y0)/(ytop-y0)])
        return m
    f2_=loft([vs(y) for y in (ytop*.985,ytop)],0,1,vert=True,camber=0); parts['tail_fin']=finuv(merge(f_,f2_))
    ctrl('rudder',y0+fn*.06,ytop*.98,.70,mat='tail_fin',secf=vs,vert=True,sym=False,camber=0)
    nm,pt,pos=hinges[-1]; mm=pt['tail_fin']; mm.t=[np.column_stack([(v[:,2]+pos[2]-Z(fx))/(fc+fn*.95),1-(v[:,1]+pos[1]-y0)/(ytop-y0)]) for v in mm.v]
    info['fin_top']=[0,float(ytop),float(Z(fx+(ytop-y0)*np.tan(rad(40))+fc*.2))]
    # --- mühərriklər
    nr,nlen=p['nac']; ey=p['eng_y']; q=sec(ey); ez=q[1]-nlen*.62; eyy=q[3]-nr*1.02-q[2]*.05
    t=np.linspace(0,1,22); ro=nr*(.86+.14*np.sin(np.clip(t*2.1,0,1)*np.pi/2))*(1-.30*smooth((t-.45)/.55)); ro[0]=nr*.87
    nac=Mesh().lathe([(ez+x*nlen*.86,r) for x,r in zip(t,ro)],40); lip=Mesh(); th=np.linspace(-np.pi*.5,np.pi*.5,9); 
    lip.lathe([(ez+.02-.10*nr*np.cos(x)*1.0+.0, nr*.825+nr*.052*np.sin(x)) for x in th],40)
    intake=Mesh().lathe([(ez+.02,nr*.775),(ez+nr*.35,nr*.745),(ez+nr*.75,nr*.76)],40,flip=True)
    core=Mesh().lathe([(ez+nlen*.80,nr*.50),(ez+nlen*.93,nr*.44),(ez+nlen*1.04,nr*.33)],32); cone=Mesh().lathe([(ez+nlen*.95,nr*.24),(ez+nlen*1.08,nr*.17),(ez+nlen*1.22,.01)],24)
    byp=Mesh().lathe([(ez+nlen*.86,ro[-1]*.985),(ez+nlen*.70,ro[-1]*.93)],40,flip=True); disk=Mesh().lathe([(ez+nlen*.72,nr*.40),(ez+nlen*.721,ro[-1]*.95)],40)
    cx=ey; off=(cx,eyy,0)
    for m in(nac,lip,intake,core,cone,byp,disk): m.xf(t=off)
    # pilon
    py=Mesh(); pw=nr*.13; zz=np.linspace(ez+nlen*.12,q[1]+q[2]*.55,10); 
    top=np.interp(zz,[zz[0],q[1]+.1,q[1]+q[2]*.6],[eyy+nr*.80,q[3]+q[2]*.03,q[3]]); bot=np.full(10,eyy+nr*.25); ww=pw*np.sin(np.clip(np.linspace(.03,1,10),0,1)*np.pi*.93+.1)
    for sd in(1,-1): py.grid(np.stack([np.column_stack([cx+sd*ww,bot,zz]),np.column_stack([cx+sd*ww,top,zz])]),N=np.tile([sd,0,0.],(2,10,1)))
    py.grid(np.stack([np.column_stack([cx-ww,top,zz]),np.column_stack([cx+ww,top,zz])]),N=np.tile([0,1,0.],(2,10,1)))
    parts['nacelle']=merge(nac,nac.mirror(),py,py.mirror()); parts['chrome']=merge(lip,lip.mirror()); parts['hot']=merge(core,cone,core.mirror(),cone.mirror()); parts['dark']=merge(intake,byp,disk,intake.mirror(),byp.mirror(),disk.mirror(),Mesh().add(*Mesh().lathe([(ez+nr*.80,.01),(ez+nr*.801,nr*.76)],32,c=off).arr()),Mesh().lathe([(ez+nr*.80,.01),(ez+nr*.801,nr*.76)],32,c=(-cx,eyy,0)))
    fan=Mesh(); nb=22
    for i in range(nb):
        a_=2*np.pi*i/nb; Pb=np.zeros((5,2,3))
        for j,rr in enumerate(np.linspace(.24,.745,5)):
            tw=rad(25+40*j/4); ch=nr*(.17+.05*j/4); d=A([-np.sin(a_),np.cos(a_),0]); rdir=A([np.cos(a_),np.sin(a_),0]); o=rdir*rr*nr
            Pb[j,0]=o-d*ch/2*np.sin(tw)+A([0,0,-ch/2*np.cos(tw)]); Pb[j,1]=o+d*ch/2*np.sin(tw)+A([0,0,ch/2*np.cos(tw)])
        fan.grid(Pb)
    sp_=Mesh().lathe([(-nr*.48,.004),(-nr*.36,nr*.11),(-nr*.18,nr*.20),(nr*.02,nr*.26)],24)
    for sd,nm in((1,'fan_R'),(-1,'fan_L')): hinges.append((nm,{'fan':fan,'spinner':sp_},(sd*cx,eyy,ez+nr*.62)))
    info['engine']=[float(cx),float(eyy),float(ez+nlen*.5)]; info['nac_r']=nr
    # --- şassi
    ground=-(p['H']-(ytop))                              # yer səthi y
    wr,nr_=p['wheel'],p['nw']; mz=Z(.0)+0; nz=Z(L*.135 if k!='b767' else L*.115); mz=nz+p['base']; 
    def wheel(m,h,c,r,w):
        m.lathe([(-w/2,r*.62),(-w/2*.98,r*.88),(-w/2*.6,r*.985),(0,r),(w/2*.6,r*.985),(w/2*.98,r*.88),(w/2,r*.62)],28,axis='x',c=c); h.lathe([(-w/2*.75,.01),(-w/2*.8,r*.3),(-w/2*.6,r*.45),(-w/2,r*.63)],20,axis='x',c=c); h.lathe([(w/2,r*.63),(w/2*.6,r*.45),(w/2*.8,r*.3),(w/2*.75,.01)],20,axis='x',c=c)
    tx=p['track']/2; top_=-fh*.30
    for sd,nm in((1,'gear_R'),(-1,'gear_L')):
        T,H_,Mt=Mesh(),Mesh(),Mesh(); base=ground+wr-top_; 
        zs=[0] if p['bogie']==1 else [-wr*1.18,wr*1.18]; w=wr*.68
        for z_ in zs:
            for s_ in(1,-1): wheel(T,H_,(s_*w*.92,base,z_),wr,w)
            Mt.cyl((-w*1.2,base,z_),(w*1.2,base,z_),wr*.12)
        if len(zs)>1: Mt.beam((0,base,zs[0]*1.1),(0,base,zs[1]*1.1),wr*.32,wr*.34)
        Mt.cyl((0,0,0),(0,base*.55,0),wr*.26,16); H_.cyl((0,base*.5,0),(0,base,0),wr*.17,16); Mt.cyl((0,base*.42,0),(-sd*tx*.42,.05,0),wr*.11); Mt.cyl((0,base*.45,.02),(0,.0,wr*1.5),wr*.09); Mt.cyl((0,base*.5,wr*.3),(0,base*.75,wr*.62),wr*.06);Mt.cyl((0,base*.95,wr*.15),(0,base*.75,wr*.62),wr*.06)
        D=Mesh().rbox((sd*wr*.75,base*.32,0),(.05,abs(base)*.62,wr*1.9),.02)
        hinges.append((nm,{'tire':T,'metal':merge(H_),'gearpaint':Mt,'nacelle':D},(sd*tx,top_,mz)))
        y_=-fh*.40; bay=Mesh().poly([(sd*.10,y_-fh*.045,mz-wr*1.7),(sd*tx*.86,y_-fh*.045,mz-wr*1.7),(sd*tx*.86,y_-fh*.045,mz+wr*1.7),(sd*.10,y_-fh*.045,mz+wr*1.7)],n=(0,-1,0))
    T,H_,Mt=Mesh(),Mesh(),Mesh(); base=ground+nr_-(-fh*.36)
    for s_ in(1,-1): wheel(T,H_,(s_*nr_*.55,base,0),nr_,nr_*.55)
    Mt.cyl((0,0,0),(0,base*.6,0),nr_*.28,14); H_.cyl((0,base*.55,0),(0,base,0),nr_*.18,14); Mt.cyl((0,base*.4,0),(0,.05,nr_*2.6),nr_*.13); Mt.cyl((-nr_*.6,base,0),(nr_*.6,base,0),nr_*.14); H_.lathe([(0,.01),(.03,nr_*.33),(.10,nr_*.36)],14,c=(0,base*.42,-nr_*.42))
    D=Mesh().rbox((nr_*1.25,base*.10,nr_*.4),(.03,.42*abs(base),nr_*4),.01); 
    hinges.append(('gear_N',{'tire':T,'metal':H_,'gearpaint':Mt,'fuselage_plain':merge(D,D.mirror())},(0,-fh*.36,nz)))
    info['gear']=dict(nose=[0,ground,float(nz)],main=[float(tx),ground,float(mz)],r=wr,rn=nr_)
    info['land_light']=[float(fw*.62),float(sec(f0)[3]),float(sec(f0)[1])]; info['beacon']=[0,fh/2+.08,float(Z(wx+cr*.4))]; info['tail_light']=[0,float(prof[-1][4]),float(Z(L)+.35)]
    info['cockpit']=[0,float(fh*(.17 if fh<5 else .20)),float(Z(fh*(.66 if fh>3.5 else .78)))]; info['cabin']=[float(fw/2-.46),float(fh*.13),float(Z(wx+cr*.9))]
    info['dims']=dict(L=L,span=p['span'],fw=fw,fh=fh,ground=ground,nose=float(Z(0)),tail=float(Z(L)),wing_z=float(Z(wx+cr*.4)))
    # külək tıxacları, antenlər
    for x_,s_ in((L*.32,1),(L*.55,1),(L*.45,-1)): white.beam((0,s_*fh/2-.05*s_,Z(x_)),(0,s_*(fh/2+.32),Z(x_)+.18),.03,.28)
    parts['fuselage_plain']=white; parts['metal']=metal
    r=g.node(k,parts)
    for nm,pt,pos in hinges: g.node(nm,pt,pos,parent=r)
    g.save(f'{OUT}/{k}.glb'); json.dump(info,open(f'{OUT}/{k}.json','w'),indent=0)
    return info
if __name__=='__main__':
    import os; os.makedirs(OUT,exist_ok=True)
    for k,p in S.items(): i=build(k,p); print(k,'ground %.2f'%i['dims']['ground'],'eng clr %.2f'%(i['engine'][1]-i['nac_r']-i['dims']['ground']))
