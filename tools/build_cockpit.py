"""3D pilot kabinəsi (airbus / boeing / embraer variantı) və sərnişin salonu. Başlanğıc: pilotların göz səviyyəsi, x=0 mərkəz."""
import sys,json,numpy as np
from meshlib import *
OUT=sys.argv[1]
def rotx(a): c,s=np.cos(a),np.sin(a); return A([[1,0,0],[0,c,-s],[0,s,c]])
def cockpit(kind):
    g=Glb(); I={}; P={k:Mesh() for k in('shell','shell_dark','glare','panel_main','panel_over','panel_ped','panel_fcu','frame','metal','seat','seat_dark','floor','black','side')}
    mir=lambda m,k:[P[k].add(*q.arr()) for q in(m,m.mirror())]
    C0,C1=A([0,-.235,-1.28]),A([0,.40,-.80]); P0,P1=A([.90,-.245,-1.02]),A([.74,.415,-.66]); Q0,Q1=A([1.25,-.23,-.34]),A([1.04,.40,-.22]); R0,R1=A([1.33,-.17,.36]),A([1.10,.36,.30])
    # şüşələr + çərçivə
    glass=[]
    for sd in(1,-1):
        s=A([sd,1,1])
        for nm,q in(('wind',(C0,P0,P1,C1)),('side1',(P0,Q0,Q1,P1)),('side2',(Q0,R0,R1,Q1))):
            q=[v*s for v in q]; m=Mesh(); n=np.cross(q[1]-q[0],q[3]-q[0]); n*=np.sign(np.dot(n,-A([sd*.5,0,-.2])*1.0)) if np.dot(n,A([sd*.5,0,-.2]))!=0 else 1
            N=8; a,b,c,d=q; G=np.array([[(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v for u in np.linspace(0,1,N)] for v in np.linspace(0,1,N)]); uv=np.array([[(u,1-v) for u in np.linspace(0,1,N)] for v in np.linspace(0,1,N)]); m.grid(G,uv,N=np.tile(n/np.linalg.norm(n),(N,N,1)))
            glass.append((f"glass_{nm}_{'R' if sd>0 else 'L'}",m))
    fr=Mesh()
    out=lambda a,k:a*(1+k)
    for a,b,w,h in((P0,P1,.055,.075),(Q0,Q1,.075,.07),(R0,R1,.10,.07)): fr.beam(out(a,.012)-[0,.03,0],out(b,.012)+[0,.03,0],w,h,up=(1,0,.3),r=.02)
    for pth,w,h in(((C0,P0,Q0,R0),.06,.07),((C1,P1,Q1,R1),.07,.08)):
        for a,b in zip(pth[:-1],pth[1:]): fr.beam(a+(a-b)*.02,b+(b-a)*.02,w,h,r=.022)
    mir(fr,'frame'); P['frame'].beam(C0-[0,.03,0],C1+[0,.03,0],.06,.075,up=(1,0,0),r=.02)
    # yan panellər, tavan, döşəmə, arxa divar
    s=Mesh(); lo=[A([.95,-1.18,-1.05]),A([1.28,-1.18,-.34]),A([1.36,-1.18,.36]),A([1.38,-1.18,1.45])]; mid=[P0+[.02,-.02,0],Q0+[.02,-.02,0],R0+[.02,-.02,0],A([1.36,-.17,1.45])]; hi=[P1,Q1,R1,A([1.12,.36,1.45])]
    def strip(m,a,b,inside,k=6):
        G=np.array([[p*(1-t)+q*t for p,q in zip(a,b)] for t in np.linspace(0,1,k)]); m.grid(G); v,n=m.v[-1],m.n[-1]; f=((inside-v)*n).sum(1)<0; n[f]*=-1
    eye=A([0,-.3,.2])
    side=Mesh(); strip(side,lo,mid,eye); mir(side,'side')
    s=Mesh(); strip(s,[mid[2],mid[3]],[hi[2],hi[3]],eye); mir(s,'shell')
    s=Mesh(); top=[A([.0,.44,-.78]),A([.0,.60,-.30]),A([0,.66,.30]),A([0,.66,1.45])]; strip(s,[C1*[1,1,1]+[.0,.0,0],A([0.0,.60,-.30]),A([0,.66,.30]),A([0,.66,1.45])],[P1,Q1,R1,hi[3]],eye,8); mir(s,'shell')
    P['shell'].poly([(-1.38,-1.18,1.45),(1.38,-1.18,1.45),(1.2,.66,1.45),(-1.2,.66,1.45)],n=(0,0,-1)); P['side'].rbox((0,-.33,1.43),(.72,1.65,.05),.02); P['metal'].rbox((.28,-.4,1.39),(.03,.12,.04),.01)
    P['floor'].poly([(-1.4,-1.18,-1.4),(1.4,-1.18,-1.4),(1.4,-1.18,1.45),(-1.4,-1.18,1.45)],n=(0,1,0))
    # yan konsollar
    c=Mesh().rbox((1.17,-.78,-.12),(.34,.10,1.15),.03); mir(c,'shell_dark'); c=Mesh().rbox((1.21,-1.0,-.12),(.28,.36,1.1),.03); mir(c,'side')
    # glareshield
    gs=[]; 
    for z,y in((-1.30,-.285),(-1.0,-.262),(-.76,-.268),(-.70,-.285),(-.685,-.315),(-.70,-.345)): gs.append([(x,y-.03*(abs(x)/1.0)**3,z+.20*(abs(x)/1.)**2.6) for x in np.linspace(-1.05,1.05,31)])
    m=Mesh().grid(gs); v,n=m.v[0],m.n[0]; n[(n*[0,1,.6]).sum(1)<0]*=-1; P['glare'].add(*m.arr())
    # FCU / MCP
    W=.60 if kind!='boeing' else .74; yf=-.300; zf=-.668
    P['shell_dark'].rbox((0,yf,zf-.05),(W+.02,.098,.11),.012); P['panel_fcu'].poly([(-W/2,yf-.043,zf+.0065),(W/2,yf-.043,zf+.0065),(W/2,yf+.043,zf+.0065),(-W/2,yf+.043,zf+.0065)],n=(0,0,1))
    for x in(.16,.38,.62,.84): P['black'].cyl(((x-.5)*W,yf-.021,zf),((x-.5)*W,yf-.021,zf+.032),.0125,18); P['metal'].cyl(((x-.5)*W,yf-.021,zf+.032),((x-.5)*W,yf-.021,zf+.034),.010,18)
    g.node('scr_fcu',{'scr_fcu':Mesh().poly([(-W*.42,yf+.0045,zf+.008),(W*.42,yf+.0045,zf+.008),(W*.42,yf+.031,zf+.008),(-W*.42,yf+.031,zf+.008)],n=(0,0,1))})
    for sd in(1,-1): P['black'].rbox((sd*(W/2+.15),yf-.01,zf-.035),(.22,.06,.08),.01); P['metal'].rbox((sd*(W/2+.11),yf-.01,zf+.006),(.045,.03,.008),.003)
    # əsas panel (maili)
    pc=A([0,-.575,-.745]); R=rotx(-.26); pw,ph=1.78,.445
    T=lambda x,y,z=0:pc+R@A([x,y,z])
    P['panel_main'].poly([T(-pw/2,-ph/2),T(pw/2,-ph/2),T(pw/2,ph/2),T(-pw/2,ph/2)],n=R@A([0,0,1.])); P['shell_dark'].rbox(T(0,0,-.03),(pw+.03,ph+.03,.05),.01,R)
    big=kind!='airbus'; sz=.205 if kind=='airbus' else .225 if kind=='embraer' else .235
    if kind=='boeing' : lay=dict(scr_pfd=(-.67,.055),scr_nd=(-.415,.055),scr_ewd=(-.0,.092),scr_nd2=(.415,.055),scr_pfd2=(.67,.055))
    else: lay=dict(scr_pfd=(-.655,.06),scr_nd=(-.425,.06),scr_ewd=(-.0,.095),scr_nd2=(.425,.06),scr_pfd2=(.655,.06))
    for nm,(x,y) in lay.items():
        s_=sz; P['black'].rbox(T(x,y,.004),(s_+.026,s_+.026,.016),.006,R); h=s_/2; g.node(nm,{nm.rstrip('2'):Mesh().poly([T(x-h,y-h,.0135),T(x+h,y-h,.0135),T(x+h,y+h,.0135),T(x-h,y+h,.0135)],n=R@A([0,0,1.]))})
        for k in range(8): P['black'].rbox(T(x-h+(k+.5)*s_/8,y-h-.021,.010),(.013,.009,.01),.003,R)
    P['black'].rbox(T(0,-.135,.004),(sz+.026,.15,.016),.006,R); g.node('scr_sd',{'scr_sd':Mesh().poly([T(-sz/2,-.205,.0135),T(sz/2,-.205,.0135),T(sz/2,-.065,.0135),T(-sz/2,-.065,.0135)],n=R@A([0,0,1.]))})
    x=-.205; P['black'].rbox(T(x,.09,.004),(.105,.105,.016),.006,R); g.node('scr_stby',{'scr_stby':Mesh().poly([T(x-.044,.046,.0135),T(x+.044,.046,.0135),T(x+.044,.134,.0135),T(x-.044,.134,.0135)],n=R@A([0,0,1.]))})
    # şassi qolu
    gl=Mesh().beam((0,0,0),(0,.0,.075),.014,.014); w=Mesh().lathe([(-.013,.004),(-.012,.022),(.012,.022),(.013,.004)],20,axis='x',c=(0,0,.085)); w.v+=gl.v;w.n+=gl.n;w.t+=gl.t;w.i+=[i+w.c for i in gl.i]
    g.node('lever_gear',{'white':w},T(.212,-.025,.012),R)
    # aşağı panel + pedallar
    P['side'].poly([(-1.0,-1.18,-.98),(1.0,-1.18,-.98),(.95,-.77,-.80),(-.95,-.77,-.80)],n=(0,.2,1))
    for sx in(-.53,.53):
        for dx,nm in((-.13,'L'),(.13,'R')): g.node(f"pedal_{nm}_{'1' if sx<0 else '2'}",{'metal':Mesh().rbox((0,.05,0),(.10,.16,.018),.008,rotx(-.5))},(sx+dx,-1.09,-.84))
    # mərkəzi pult
    w=.215 if kind=='airbus' else .235; za,zb=-.68,.42; ya,yb=-.80,-.735
    P['side'].rbox((0,(-1.18+ya)/2,(za+zb)/2),(2*w+.03,1.18+ya-.01,zb-za),.02); a=np.arctan2(yb-ya,zb-za); Rp=rotx(-a)
    P['panel_ped'].poly([(-w,ya+.002,zb),(w,ya+.002,zb),(w,ya+.062,za),(-w,ya+.062,za)],n=(0,1,.05)); P['shell_dark'].rbox((0,ya+.0275,(za+zb)/2),(2*w+.02,.03,zb-za+.02),.008,rotx(np.arctan2(.06,zb-za)))
    py=lambda z:ya+.062-(z-za)/(zb-za)*.06
    # canlı pedestal ekranları (teksturadakı çərçivələrin üstündə; piksel → pult müstəvisi)
    def pq(x0,y0,x1,y1,uv=None): X=lambda x:-w+2*w*x/512; Z=lambda y:za+(zb-za)*y/1024; Q=lambda x,y:(X(x),ya+.0645-.06*y/1024,Z(y)); return dict(P=[Q(x0,y1),Q(x1,y1),Q(x1,y0),Q(x0,y0)],n=(0,1,.05),uv=uv)
    g.node('scr_fms',{'scr_fms':Mesh().poly(**pq(42,36,214,170))}); g.node('scr_radio',{'scr_radio':Mesh().poly(**pq(298,36,470,170))}); rm=Mesh()
    for s_ in(0,1):
        for j in range(3): rm.poly(**pq(36+256*s_,702+j*105,158+256*s_,734+j*105,[[0,(j+1)/3],[1,(j+1)/3],[1,j/3],[0,j/3]]))
    g.node('scr_rmp',{'scr_rmp':rm})
    tz=-.205
    for sd,nm in((-1,'thr_L'),(1,'thr_R')):
        m=Mesh().beam((0,0,0),(0,.135,0),.014,.03,up=(1,0,0)); k=Mesh().rbox((0,.145,0),(.052,.030,.042),.012); g.node(nm,{'metal':m,'black' if kind=='airbus' else 'white':k},(sd*.031,py(tz)-.03,tz))
    g.node('lever_flaps',{'metal':Mesh().beam((0,0,0),(0,.10,0),.009,.018,up=(1,0,0)),'white':Mesh().rbox((0,.105,0),(.040,.022,.028),.008)},(w*.70,py(tz)-.03,tz)); g.node('lever_spoiler',{'metal':Mesh().beam((0,0,0),(0,.10,0),.009,.018,up=(1,0,0)),'black':Mesh().rbox((0,.105,0),(.040,.022,.028),.008)},(-w*.70,py(tz)-.03,tz))
    for sd in(1,-1): g.node('trim_'+('R' if sd>0 else 'L'),{'black':Mesh().lathe([(-.012,.070),(-.012,.088),(.012,.088),(.012,.070)],32,axis='x'),'white':Mesh().rbox((0,.080,0),(.026,.02,.010),.003)},(sd*(w*.44),py(tz)-.022,tz))
    # oturacaqlar
    for sx in(-.53,.53):
        S=P['seat'];D=P['seat_dark']; z0=.34
        S.rbox((sx,-.70,z0-.06),(.46,.11,.46),.045); S.rbox((sx,-.35,z0+.22),(.45,.66,.12),.05,rotx(.16)); S.rbox((sx,.06,z0+.30),(.27,.17,.09),.04,rotx(.12)); D.rbox((sx,-.35,z0+.285),(.47,.72,.05),.03,rotx(.16)); D.rbox((sx,-.95,z0),(.22,.42,.30),.04)
        for q in(-1,1): D.rbox((sx+q*.265,-.50,z0-.02),(.055,.045,.34),.02); S.rbox((sx+q*.20,-.655,z0-.06),(.07,.09,.44),.03)
        P['metal'].beam((sx-.1,-.12,z0+.16),(sx-.14,-.62,z0+.13),.045,.004); P['metal'].beam((sx+.1,-.12,z0+.16),(sx+.14,-.62,z0+.13),.045,.004)
    # idarə çubuğu / ştrval
    if kind=='airbus':
        for sd,nm in((-1,'stick_1'),(1,'stick_2')):
            P['black'].lathe([(0,.055),(.02,.05),(.035,.022)],24,axis='y',c=(sd*1.13,-.735,-.20)); m=Mesh().cyl((0,0,0),(0,.05,0),.013,12); m.rbox((0,.105,-.004),(.040,.115,.048),.018,rotx(-.18)); m.rbox((0,.162,-.018),(.046,.030,.056),.012); g.node(nm,{'black':m},(sd*1.13,-.71,-.20))
    else:
        for sx,nm in((-.53,'yoke_1'),(.53,'yoke_2')):
            c=Mesh().cyl((0,0,0),(0,.36,.10),.028,16); c.rbox((0,.37,.12),(.07,.08,.10),.02); r=g.node(nm,{'shell_dark':c},(sx,-1.16,-.47)); h=Mesh().rbox((0,0,0),(.13,.075,.05),.02)
            if kind=='boeing':
                for q in(-1,1): h.cyl((q*.05,-.01,0),(q*.145,-.022,0),.017); h.cyl((q*.145,-.03,0),(q*.165,.105,.01),.018,14,.016); h.rbox((q*.165,.112,.006),(.042,.03,.042),.012)
            else:
                for q in(-1,1): h.cyl((q*.05,0,0),(q*.13,.05,0),.017); h.cyl((q*.13,.05,0),(q*.15,-.075,.01),.018,14,.016)
            g.node('wheel_'+nm[-1],{'black':h},(0,.385,.175),parent=r)
    # tavan paneli
    a0,a1=A([0,.44,-.50]),A([0,.635,.26]); wo=.30; e=.012; P['panel_over'].poly([a0-[wo,e,0],a0+[wo,-e,0],a1+[wo,-e,0],a1-[wo,e,0]],n=np.cross(a1-a0,[1,0,0])*(1 if np.cross(a1-a0,[1,0,0])[1]<0 else -1)); d=(a1-a0);L=np.linalg.norm(d);z=d/L;y=np.cross(z,[1,0,0]); P['shell_dark'].rbox((a0+a1)/2+[0,.012,0],(2*wo+.03,.04,L+.03),.012,np.stack([A([1,0,0]),y,z],1))
    # günlük, kompas, qulaqlıq, stəkanlıq
    for sx in(-.40,.40): P['shell_dark'].rbox((sx,.335,-.665),(.34,.012,.16),.005,rotx(.5))
    P['black'].rbox((0,.335,-.80),(.075,.06,.07),.012); g.node('scr_comp',{'scr_comp':Mesh().poly([(-.03,.315,-.7635),(.03,.315,-.7635),(.03,.352,-.7635),(-.03,.352,-.7635)],n=(0,0,1))})
    for sd in(1,-1): P['metal'].lathe([(0,.036),(.004,.036),(.004,.028)],20,axis='y',c=(sd*1.17,-.728,.28)); P['black'].lathe([(-.012,.034),(-.012,.045),(.012,.045),(.012,.034)],24,axis='x',c=(sd*1.27,-.42,.15))
    # şüşə təmizləyənlər (xaricdə)
    nC=np.cross(P0-C0,C1-C0); nC/=np.linalg.norm(nC); nC*=np.sign(nC[2])*-1
    for sd,nm in((1,'wiper_R'),(-1,'wiper_L')):
        X=(P0-C0)/np.linalg.norm(P0-C0); Zz=nC; Y=np.cross(Zz,X); Y*=np.sign(Y[1]); 
        o=C0+X*.12+Y*.02+Zz*.02; ln=.60; m=Mesh(); d=lambda t,o_=0:X*t+Zz*o_
        m.beam(d(0),d(ln*.55),.012,.010,up=Zz,r=.003); m.beam(d(ln*.22,-.006),d(ln,-.006),.016,.014,up=Zz,r=.004); m.cyl(Zz*-.01,Zz*.02,.018)
        g.node(nm,{'black':m if sd>0 else m.mirror()},o*[sd,1,1]); I[nm]=dict(axis=[float(v) for v in (Zz*[sd,1,1])],org=[float(v) for v in o*[sd,1,1]])
    # wiper üçün şüşə UV çevrilməsi: pivot və uzunluq şüşə müstəvisində
    I['wipe']=dict(w=float(np.linalg.norm(P0-C0)),pivot=[.12,.02],len=.60,h=float(np.linalg.norm(C1-C0)))
    r=g.node('cockpit',{k:v for k,v in P.items() if v.v})
    for nm,m in glass: g.node(nm,{nm.split('_')[0]+'_'+nm.split('_')[1]:m})
    I.update(eye=[-.53,0.02,.10],thr=[0,py(tz),tz]); g.save(f'{OUT}/cockpit_{kind}.glb'); json.dump(I,open(f'{OUT}/cockpit_{kind}.json','w'))
def cabin(k,fw,fh,seats):
    """Salon parçası: divar (pəncərə açıqlığı ilə), oturacaq sıraları, tavan işığı"""
    g=Glb(); W,B,Fl,Se,Sd,Lt=(Mesh() for _ in range(6)); rx,ry=fw/2-.12,fh/2-.12; n=9; pit=.80; z0=-n*pit/2; fy=-fh*.13; wy=fh*.13; ph=lambda y:np.arcsin(np.clip(y/ry,-1,1))
    hw,hh=.13,.18
    for sd in(1,-1):
        def q(y,z): a=ph(y); return (sd*rx*np.cos(a),y,z)
        ys=[fy,wy-hh-.12,wy-hh]; 
        def patch(y0,y1,za,zb,m=W,k=4):
            G=[[q(y,z) for z in(za,zb)] for y in np.linspace(y0,y1,k)]; m.grid(G); v,nn=m.v[-1],m.n[-1]; nn[(nn*(A([0,0,0])-v)*[1,1,0]).sum(1)<0]*=-1
        patch(fy,wy-hh,z0,-z0); patch(wy+hh,ry*.86,z0,-z0,k=6)
        zz=np.arange(z0+pit*.33,-z0,.533); e=z0
        for c in zz:
            patch(wy-hh,wy+hh,e,c-hw,k=2); e=c+hw
            # yuvarlaq çərçivə
            t=np.linspace(0,2*np.pi,29); rr=lambda s:[(np.sign(np.cos(u))*abs(np.cos(u))**.55*hw*s,np.sign(np.sin(u))*abs(np.sin(u))**.55*hh*s) for u in t]
            sq=[(np.clip(np.cos(u)*1.5,-1,1)*hw,np.clip(np.sin(u)*1.5,-1,1)*hh) for u in t]
            o=[q(wy+b,c+a_) for a_,b in sq]; i1=[q(wy+b,c+a_) for a_,b in rr(.86)]; i2=[(p[0]+sd*.10,p[1],p[2]) for p in [q(wy+b,c+a_) for a_,b in rr(.74)]]
            ob=[(p_[0]-sd*.004,p_[1],p_[2]) for p_ in [q(wy+b*1.10,c+a_*1.14) for a_,b in sq]]; W.grid([ob,o,i1],N=np.tile([-sd,0,0.],(3,29,1))); B.grid([i1,i2],N=np.array([[(-sd*.5,-b,-a_) for a_,b in rr(1)]]*2))
            if int(c*10)%3==0: B.poly([q(wy+.02,c-hw*.9),q(wy+.02,c+hw*.9),q(wy+hh*.95,c+hw*.9),q(wy+hh*.95,c-hw*.9)],n=(-sd,0,0),two=True)
        patch(wy-hh,wy+hh,e,-z0,k=2)
        # baqaj rəfləri
        bw=fw*.20; y1=ry*.62; B.rbox((sd*(rx*.80-bw*.35),y1+.10,0),(bw*1.25,.36,-2*z0),.09)
        for i in range(n+1): W.rbox((sd*(rx*.80-bw*.95-.0),y1+.10,z0+i*pit),(.02,.30,.012),.004)
        Lt.rbox((sd*(rx*.80-bw*1.05),y1+.30,0),(.06,.03,-2*z0*.99),.012)
    W.grid([[(x,ry*.80+.10*(1-(x/rx)**2),z) for z in(z0,-z0)] for x in np.linspace(-rx*.74,rx*.74,9)],N=np.tile([0,-1,0.],(9,2,1))); Fl.poly([(-rx,fy,z0),(rx,fy,z0),(rx,fy,-z0),(-rx,fy,-z0)],n=(0,1,0))
    for z in(z0,-z0): W.poly([(-rx*1.05,-ry,z),(rx*1.05,-ry,z),(rx*1.05,ry,z),(-rx*1.05,ry,z)],n=(0,0,-np.sign(z)))
    blocks={4:[2,2],6:[3,3],7:[2,3,2],9:[3,3,3]}[seats]; sw=.455; ai=.50; tot=sum(blocks)*sw+ai*(len(blocks)-1); x=-tot/2; X=[]
    for b in blocks: X+= [x+sw*(j+.5) for j in range(b)]; x+=b*sw+ai
    for r in range(n):
        z=z0+pit*(r+.55)
        for x in X:
            Se.rbox((x,fy+.42,z),(sw*.94,.13,.46),.05); Se.rbox((x,fy+.80,z+.27),(sw*.92,.70,.11),.045,rotx(.13)); B.rbox((x,fy+1.13,z+.315),(sw*.72,.17,.10),.035,rotx(.13)); Sd.rbox((x,fy+.22,z),(.05,.42,.32),.01)
            for q in(-1,1): Sd.rbox((x+q*sw*.5,fy+.60,z+.02),(.045,.04,.36),.015)
            Sd.rbox((x,fy+.88,z+.36),(.30,.18,.012),.005)
    g.node('cabin',{'cab_wall':W,'cab_bin':B,'cab_floor':Fl,'seat':Se,'seat_dark':Sd,'cab_light':Lt}); 
    zz=np.arange(z0+pit*.33,-z0,.533); c=zz[len(zz)//2]
    json.dump(dict(eye=[float(X[0]+.05),float(wy+.05),float(c+.12)]),open(f'{OUT}/cabin_{k}.json','w')); g.save(f'{OUT}/cabin_{k}.glb')
from aircraft_specs import S
for k in('airbus','boeing','embraer'): cockpit(k)
for k,p in S.items():
    if k!='a321': cabin(k,p['fw'],p['fh'],p['seats'])
