import sys;sys.path.insert(0,'/tmp/claude-0/s/715191535772/scratchpad/hx')
from lib import *
from PIL import Image
import io
jo,o=load('old');jn,n=load('new');co=comps(o);cn=comps(n);assert jo['bones']==jn['bones']
DROP={2413,2096,3055,2128,1820,3259,1750,3381,1856,3321,2379};MS=[2729,2070];BE=1629;HD={2474,2713,3076}
sh=np.array([0,-.004,-.034])
hp=n['p']+sh;hm=np.isin(cn,list(HD))
s_=np.clip((1.565-hp[:,1])/.06,0,1)*.2;hp[:,0]*=1-s_;hp[:,2]=-.05+(hp[:,2]+.05)*(1-s_*np.where(hp[:,2]<-.05,1.5,.5));H=hp[hm]
# papaq: başın üstünə oturana qədər genişləndirilir (istiqamət üzrə başın radiusundan 5 mm uzaq)
bm=co==BE;B=o['p'][bm].copy();C=np.array([0,1.69,-.036]);
hv=H[(H[:,1]>1.6)&(np.abs(H[:,0])<.088)];hd=hv-C;hr=np.linalg.norm(hd,axis=1);hu=hd/hr[:,None]
B=C+(B-C)*np.array([1.0,1.0,1.0]);B[:,1]+=.004;d=B-C;r=np.linalg.norm(d,axis=1);u=d/r[:,None]
need=np.array([hr[(hu@q)>.985].max() if ((hu@q)>.985).any() else 0 for q in u])+.002
push=np.maximum(need/r,1)
# eyni nöqtələr üçün hamar itələmə
ps=np.array([push[(u@q)>.94].mean() for q in u]);ps=np.maximum(ps,push);B=C+d*ps[:,None];o['p'][bm]=B
rim=B[:,1].min()
e_=B-C;er_=np.linalg.norm(e_,axis=1);eu_=e_/er_[:,None]
for i in np.where(hm)[0]:
    v=hp[i]-C;rr=np.linalg.norm(v);dt=eu_@(v/rr);w=dt>.975
    if w.sum()>=3 and dt.max()>.985:
        lim=np.average(er_[w],weights=(dt[w]-.97)**2)-.005
        if rr>lim:hp[i]=C+v/rr*lim
# maska: üzə uyğun irəli çəkilir, altında qalan üz nöqtələri içəri sıxılır
mm=np.isin(co,MS);Q=o['p'][mm].copy();Q[:,0]*=1.05;Q[:,2]+=.007*np.clip((Q[:,2]+.02)/.06,0,1);o['p'][mm]=Q
st=o['p'][co==2070];C2=np.array([0,1.625,-.04]);q=o['p'][mm]-C2;qr=np.linalg.norm(q,axis=1);qu=q/qr[:,None]
# qayışlar başdan bir az çöldə
for i in np.where(co==2070)[0]:
    v=o['p'][i]-C2;rr=np.linalg.norm(v);hh=H-C2;hh_=np.linalg.norm(hh,axis=1);w=(hh@(v/rr))/hh_>.985
    if w.any():o['p'][i]=C2+v/rr*max(rr,min(hh_[w].mean()+.004,rr*1.15))
q=o['p'][co==2729]-C2;qr=np.linalg.norm(q,axis=1);qu=q/qr[:,None]
for i in np.where(hm)[0]:
    v=hp[i]-C2;rr=np.linalg.norm(v);dt=qu@(v/rr);w=dt>.985
    if w.sum()>=3 and dt.max()>.993:
        lim=np.percentile(qr[w],15)-.006
        if rr>lim:hp[i]=C2+v/rr*lim
def hidden(T):  # papağın altında qalan və yaxalığın içindəki baş üçbucaqları
    c=hp[T].mean(1);cu=(c-C);cr=np.linalg.norm(cu,axis=1);cu/=cr[:,None]
    e=(B-C);er=np.linalg.norm(e,axis=1);eu=e/er[:,None];k=np.argmax(cu@eu.T,1);cov=(cu@eu.T).max(1)>.985
    # yalnız papağın kənarından içəridə olanlar: ətrafda aşağıda da papaq nöqtəsi olmalıdır
    low=np.array([((B[:,1]<q[1]-.055)&(np.hypot(B[:,0]-q[0],B[:,2]-q[2])<.05)).any() for q in c])
    return (cov&low&(cr<er[k]))|(c[:,1]<1.507)
def tr(m,c,keep,T):return T[np.isin(c[T[:,0]],list(keep))]
KO=set(np.unique(co))-DROP;out={k:[] for k in('p','uv','n','si','sw')};I=[]
no=len(o['p'])
for L in('i0','i1'):
    a=tr(o,co,KO,o[L]);sc=o['p'][a].mean(1);a=a[~((co[a[:,0]]==2070)&(sc[:,1]>1.64)&(sc[:,2]<-.035))];T=n[L];b=T[np.isin(cn[T[:,0]],list(HD))]
    if L=='i1':b=b
    b=b[~hidden(b)];I.append(np.vstack([a,b.astype(int)+no]))
X0,X1,Y1=.34,1.0,.39;W,Hh=2048,1536;tw,th=868,512
u2=np.stack([((n['uv'][:,0]-X0)/(X1-X0)*tw)/W,(1024+n['uv'][:,1]/Y1*th)/Hh],1)
uo=o['uv']*np.array([1,1024/Hh])
A=dict(p=np.vstack([o['p'],hp]),uv=np.vstack([uo,np.clip(u2,0,1)]),n=np.vstack([o['n'],n['n']]),si=np.vstack([o['si'],n['si']]),sw=np.vstack([o['sw'],n['sw']]))
us=np.unique(np.vstack(I));mp=np.full(len(A['p']),-1);mp[us]=np.arange(len(us));I=[mp[i] for i in I];A={k:v[us] for k,v in A.items()}
# baş üçün "head/neck/jaw" çəkiləri olduğu kimi qalır
lo=A['p'].min(0);hi=A['p'].max(0);nv=len(us)
bb=[np.round((A['p']-lo)/(hi-lo)*65535).astype('<u2').tobytes(),np.round(A['uv']*65535).astype('<u2').tobytes(),A['n'].tobytes(),A['si'].tobytes(),A['sw'].tobytes()]
if nv*3%2:bb.append(b'\0')
bb+=[i.astype('<u2').tobytes() for i in I]
im=lambda n,k:Image.open(S+n+'_'+k+'.webp').convert('RGB')
def at(k,q,fill=None):
    a=im('old',k);a=a.resize((2048,1024),Image.LANCZOS);c=Image.new('RGB',(W,Hh),fill or (128,128,255));c.paste(a,(0,0))
    if fill is None or k!='orm':
        t=im('new',k);w,h=t.size;c.paste(t.crop((int(X0*w),0,int(X1*w),int(Y1*h))).resize((tw,th),Image.LANCZOS),(0,1024))
    f=io.BytesIO();c.save(f,'WEBP',quality=q,method=6);print(k,len(f.getvalue())//1024,'KB');
    if k=='tex':c.save(S+'atlas.png')
    return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
print(jo['tex'][:40],im('old','orm').size,im('old','nrm').size)
j={**{k:v for k,v in jo.items() if k not in('bin',)},'tex':at('tex',86),'nrm':at('nrm',84),'orm':at('orm',82,(255,150,0)),'nv':nv,'n0':len(I[0]),'n1':len(I[1]),'lo':lo.tolist(),'hi':hi.tolist(),'bin':base64.b64encode(b''.join(bb)).decode()}
if not jo['tex'].startswith('data:'):
    for k in('tex','nrm','orm'):j[k]=j[k].split(',')[1]
json.dump(j,open(S+'mix.json','w'));print(nv,j['n0'],j['n1'],'rim',rim.round(3),'max push',ps.max().round(2));import os;print(os.path.getsize(S+'mix.json')//1024,os.path.getsize(S+'new.json')//1024,os.path.getsize(S+'old.json')//1024)
