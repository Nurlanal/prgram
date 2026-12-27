"""Bütün mənbələr → oyun üçün region paketləri (game/data/world/r_*.jet).
Paket: 'AZW1' | u32 n | n×(u8 növ,u8 lvl,u16 col,u16 row,u32 off,u32 size) | bloklar
növ 0: hündürlük 67×67 WebP lossless (R,G = u16, 0.1 m, +100 m)  1: peyk 256² WebP
    2: aux 128² WebP (R su, G gecə işığı, B meşə)  3: binalar  4: yollar  5: dəniz xanası (boş)"""
import sys,io,json,pickle,struct,numpy as np,rasterio,shapely,os,time
from multiprocessing import Pool
from PIL import Image,ImageEnhance
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt,gaussian_filter,uniform_filter,zoom
from geo import *
G='/root/geo/'; OUT=sys.argv[1]; QA=int(sys.argv[2]) if len(sys.argv)>2 else 55
P=G+'prep_'
def prep():
    n=16385
    wc=np.load(G+'wc.npy',mmap_mode='r')
    H=np.zeros((n,n),'float32')
    with rasterio.open(G+'dem/z11.tif') as d: reproject(rasterio.band(d,1),H,dst_transform=from_origin(-HALF-20,HALF+20,40,40),dst_crs=CRS_TM.to_wkt(),resampling=Resampling.bilinear,num_threads=4)
    w40=np.zeros((n,n),bool); w40[:-1,:-1]=(wc[::2,::2]==80)|(wc[::2,::2]==0)
    X=(-HALF+np.arange(n)*40)[None,:]
    sea=w40&(H<-22)&(X>90000)
    from scipy.ndimage import label
    lb,_=label(sea); s0=lb[8192,13000+0]; sea=lb==s0; print('sea',sea.mean(),s0)
    land=~sea; near=X>60000
    H=np.where(sea,SEA,np.where(near&(H<SEA+.6),SEA+.6,H)); H=np.maximum(H,-60)
    A=json.load(open(G+'airports.json'))
    for k,a in A.items():
        z=shapely.from_wkt(open(G+f'zone_{k}.wkt').read()); x0,y0,x1,y1=z.buffer(900).bounds
        c0,c1=int((x0+HALF)/40),int((x1+HALF)/40)+1; r0,r1=int((HALF-y1)/40),int((HALF-y0)/40)+1
        m=rasterize([z.buffer(70)],(r1-r0,c1-c0),transform=from_origin(-HALF+c0*40-20,HALF-r0*40+20,40,40),all_touched=True)
        D=distance_transform_edt(m==0)*40; BL=700 if k=='UBLC' else 450
        t=np.clip(1-D/BL,0,1); t=t*t*(3-2*t); xx=-HALF+np.arange(c0,c1)*40; yy=HALF-np.arange(r0,r1)*40
        pl=a['plane'][0]+a['plane'][1]*(xx[None,:]-a['c'][0])+a['plane'][2]*(yy[:,None]-a['c'][1])
        h=H[r0:r1,c0:c1]; s=sea[r0:r1,c0:c1]&(m==0); H[r0:r1,c0:c1]=np.where(s,h,h*(1-t)+pl*t)
    np.save(P+'H.npy',H)
    # aux 40 m (16384²)
    del H,w40,lb
    wat=np.zeros((16384,16384),'uint8'); frs=np.zeros_like(wat)       # yaddaşa qənaət üçün zolaqlarla
    for i in range(0,16384,1024):
        w=wc[i*2:i*2+2048]; wat[i:i+1024]=((w==80)|(w==0)).reshape(1024,2,16384,2).sum((1,3))*63.75; frs[i:i+1024]=(w==10).reshape(1024,2,16384,2).sum((1,3))*63.75
    wat[sea[:-1,:-1]]=255; del wc
    B=np.load(G+'bld.npy'); L=np.zeros((16384,16384),'float32')
    np.add.at(L,(((HALF-B[:,1])/40).astype(int),((B[:,0]+HALF)/40).astype(int)),np.minimum(B[:,6],3000)/1600)
    L=gaussian_filter(L,1.0)*1.6
    g,cl=pickle.load(open(G+'road.pkl','rb')); W={0:.8,1:.55,2:.45,3:.3}
    from PIL import ImageDraw
    im=Image.new('L',(16384,16384)); dr=ImageDraw.Draw(im)
    for q,c in zip(g,cl):
        if c in W and q.geom_type=='LineString': p=np.asarray(q.coords)[:,:2]; dr.line([((a+HALF)/40,(HALF-b)/40) for a,b in p],fill=int(W[c]*255))
    ub=np.clip(gaussian_filter(L,12)*6,0.1,1).astype('float32')       # yaşayış yerləri yaxınında yol işıqları
    L=np.clip(np.maximum(L,np.asarray(im,dtype='float32')/255.*ub),0,1).astype('float32'); del ub,im
    aux=np.stack([wat,(L*255).astype('uint8'),frs],2); np.save(P+'aux.npy',aux); np.save(P+'sea.npy',sea)
    print('prep done',flush=True)
def tone(a):
    a=a.astype('float32')/255; a=np.clip((a-.012)*1.08,0,1)**.95
    g=a.mean(-1,keepdims=True); return (np.clip(g+(a-g)*.92,0,1)*255+.5).astype('uint8')
def webp(a,q=None):
    b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',**(dict(quality=q,method=6) if q else dict(lossless=True,quality=100,method=6,exact=True))); return b.getvalue()
def init():
    global H,AUX,SEAM,M,HI,WIN,B,Bk,RD,az,azb
    H=np.load(P+'H.npy',mmap_mode='r');AUX=np.load(P+'aux.npy',mmap_mode='r');SEAM=np.load(P+'sea.npy',mmap_mode='r');M=np.load(G+'mosaic20.npy',mmap_mode='r')
    WIN=json.load(open(G+'win.json')); HI={k:np.load(G+f'hi/{k}.npy',mmap_mode='r') for k in WIN}
    az=pickle.load(open(G+'az.pkl','rb')); azb=az.simplify(500).buffer(4000); shapely.prepare(azb)
def box(l,c,r): s=tile_size(l); return shapely.box(-HALF+c*s,HALF-(r+1)*s,-HALF+(c+1)*s,HALF-r*s)
def allsea(l,c,r): n=16384>>l; return bool(SEAM[r*n:(r+1)*n+1,c*n:(c+1)*n+1].all())
BB=box  # məzmun pəncərəsi
VIEW=shapely.box(*FWD(44.62,38.28),*FWD(50.95,41.98))
def height(l,c,r):
    s=1<<(8-l); n=64*s; rr=np.clip(np.arange(-1,66)*s+r*n,0,16384); cc=np.clip(np.arange(-1,66)*s+c*n,0,16384)
    v=np.clip(np.round((np.asarray(H[rr][:,cc])+100)*10),0,65535).astype('uint16'); return webp(np.stack([v>>8,v&255,np.zeros_like(v)],2).astype('uint8'))
def img(l,c,r):
    if l==8:
        x0=-HALF+c*2560; y1=HALF-r*2560
        for k,(a,b,d,e) in WIN.items():
            if a<=x0 and x0+2560<=d and b<=y1-2560 and y1<=e:
                i,j=int((e-y1)/10),int((x0-a)/10); t=np.array(HI[k][i:i+256,j:j+256])
                if (t.max(2)>0).mean()>.98: return t
        t=np.asarray(M[r*128:r*128+128,c*128:c*128+128]); return np.asarray(Image.fromarray(np.array(t)).resize((256,256),3))
    n=32768>>l; k=n//256; a=np.array(M[r*n:(r+1)*n:max(1,k//8),c*n:(c+1)*n:max(1,k//8)]); 
    return np.asarray(Image.fromarray(a).resize((256,256),Image.BOX)) if a.shape[0]!=256 else a
def auxt(l,c,r):
    n=16384>>l; k=max(1,n//512); a=np.array(AUX[r*n:(r+1)*n:k,c*n:(c+1)*n:k]); return np.asarray(Image.fromarray(a).resize((128,128),Image.BOX if a.shape[0]>128 else Image.BICUBIC))
def split(l,c,r):  # (l,c,r) bölünməlidirmi
    b=box(l,c,r)
    if l<4: return b.intersects(VIEW)
    if l<5: return b.intersects(VIEW) and not allsea(l,c,r)
    if allsea(l,c,r): return False
    if l<7: return azb.intersects(b)
    if l==7: return any(shapely.box(*w).intersection(b).area>1e5 for w in WIN.values())
    return False
def emit(l,c,r):
    o=[]
    if allsea(l,c,r) and l>=3: return [(5,l,c,r,b'\0')]
    a=tone(img(l,c,r)); x=auxt(l,c,r)
    o.append((0,l,c,r,height(l,c,r))); o.append((1,l,c,r,webp(a,QA))); o.append((2,l,c,r,webp(x,45)))
    return o
def walk(l,c,r):
    o=emit(l,c,r)
    if split(l,c,r):
        for j in(0,1):
            for i in(0,1): o+=walk(l+1,c*2+i,r*2+j)
    return o
def region(a):
    c,r=a; t=time.time()
    b=box(3,c,r)
    if not b.intersects(VIEW): return a,0,{}
    o=walk(3,c,r)
    for f,kd in((bcell,3),(rcell,4)):
        for (cc,rr),v in f.items():
            if cc>>5==c and rr>>5==r: o.append((kd,8,cc,rr,v))
    write(f"{OUT}/r_{c}_{r}.jet",o); s={}
    for k in o: s[k[0]]=s.get(k[0],0)+len(k[4])
    print(a,len(o),s,round(time.time()-t),flush=True); return a,len(o),s
def write(fn,o):
    off=8+14*len(o); h=b'AZW1'+struct.pack('<I',len(o)); d=[]
    for k,l,c,r,b in o: h+=struct.pack('<BBHHII',k,l,c,r,off,len(b)); off+=len(b); d.append(b)
    open(fn,'wb').write(h+b''.join(d))
def cells():
    """binalar: 10 bayt (u16 x,z @ 2560/65535; u16 en,uzun @0.01m; u8 bucaq pi/256; u8 hünd 0.5... )"""
    import zstandard; Z=zstandard.ZstdCompressor(level=19)
    B=np.load(G+'bld.npy'); rng=np.random.default_rng(7); H0=np.load(P+'H.npy',mmap_mode='r')
    ar=B[:,6]; h=B[:,5].copy(); AX=np.load(P+'aux.npy',mmap_mode='r'); dens=np.asarray(AX[((HALF-B[:,1])/40).astype(int),((B[:,0]+HALF)/40).astype(int),1])/255.
    bx,by=FWD(49.86,40.40); baku=np.hypot(B[:,0]-bx,B[:,1]-by)<13000
    asp=B[:,2]/np.maximum(B[:,3],1); u=rng.random(len(B)); est=3.2+u*2.4+np.where(ar>180,2.5*u,0)
    blk=(ar>420)&(ar<2600)&(dens>.25)&(B[:,3]>9)&(B[:,3]<32); est=np.where(blk,np.where(baku,15+u*u*38,9+u*9),np.where(ar>2600,8+u*5,est))
    h=np.where(h>2,h,est)
    c=((B[:,0]+HALF)//2560).astype(int); r=((HALF-B[:,1])//2560).astype(int); key=r*256+c; o=np.lexsort((-ar*np.sqrt(h),key)); ks,i=np.unique(key[o],return_index=True); i=list(i)+[len(o)]; bc={}
    for q,k in enumerate(ks):
        s=o[i[q]:i[q+1]]; cc,rr=k%256,k//256; b=B[s]; n=len(s)
        x=((b[:,0]+HALF-cc*2560)/2560*65535).astype('<u2'); z=((HALF-b[:,1]-rr*2560)/2560*65535).astype('<u2')
        fx,fy=(b[:,0]+HALF)/40,(HALF-b[:,1])/40; a0,b0=fx.astype(int),fy.astype(int); tx,ty=fx-a0,fy-b0
        g=np.minimum.reduce([H0[b0,a0],H0[b0,a0+1],H0[b0+1,a0],H0[b0+1,a0+1]])*.5+.5*(H0[b0,a0]*(1-tx)*(1-ty)+H0[b0,a0+1]*tx*(1-ty)+H0[b0+1,a0]*(1-tx)*ty+H0[b0+1,a0+1]*tx*ty)
        y=np.clip((g+100)*10,0,65535).astype('<u2'); L=np.clip(b[:,2]*4,8,65535).astype('<u2'); W=np.clip(b[:,3]*4,8,65535).astype('<u2'); an=(b[:,4]/np.pi*256).astype(int)%256; hh=np.clip(h[s]*2,4,65535).astype('<u2')
        raw=struct.pack('<I',n)+b''.join(v.astype('<u2').tobytes() for v in(x,z,y,L,W,an,hh)); bc[(int(cc),int(rr))]=struct.pack('<I',len(raw))+Z.compress(raw)
    g,cl=pickle.load(open(G+'road.pkl','rb')); acc={}
    for q,c in zip(g,cl):
        if c>=6 and q.length<70: continue
        for part in shapely.get_parts(q):
            p=np.asarray(part.coords)[:,:2]
            if len(p)<2: continue
            m=p[len(p)//2]; k=(int((m[0]+HALF)//2560),int((HALF-m[1])//2560)); rel=np.clip(np.round(np.column_stack([p[:,0]+HALF-k[0]*2560,HALF-p[:,1]-k[1]*2560])),-32000,32000).astype('<i2')
            acc.setdefault(k,[]).append((int(c),rel))
    rc={}
    for k,v in acc.items():
        v.sort(key=lambda t:t[0]); raw=struct.pack('<I',len(v))+b''.join(struct.pack('<HH',c,len(p)) for c,p in v)+b''.join(p.tobytes() for c,p in v); rc[k]=struct.pack('<I',len(raw))+Z.compress(raw)
    print('cells',sum(map(len,bc.values()))/1e6,sum(map(len,rc.values()))/1e6,flush=True); return bc,rc
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    if 'prep' in sys.argv: prep()
    bcell,rcell=cells(); init()
    with Pool(4) as p: R=p.map(region,[(c,r) for r in range(8) for c in range(8)],chunksize=1)
    o=[]
    for l in range(3):
        for r in range(1<<l):
            for c in range(1<<l): o+=emit(l,c,r)
    write(f'{OUT}/base.jet',o)
    T={}
    for a,n,s in R:
        for k,v in s.items(): T[k]=T.get(k,0)+v/1e6
    print('TOTAL MB',{k:round(v,1) for k,v in T.items()},round(sum(T.values()),1))
