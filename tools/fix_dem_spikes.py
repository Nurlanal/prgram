"""Relyef mənbəyindəki tək-tək səhv sünbləri tapır, ətraf relyeflə doldurur və yalnız toxunulan blokları paketlərdə yeniləyir."""
import sys,struct,glob,numpy as np,zstandard,io
from scipy import ndimage as nd
from PIL import Image
OUT='/home/user/prgram/game/data/world/'; DRY='dry' in sys.argv
H=np.load('/root/geo/prep_H.npy',mmap_mode='r' if DRY else 'r+'); S=np.load('/root/geo/spikes.npy'); touched=[]
for r,c,dev,base,sz in S:
    r,c,sz=int(r),int(c),int(sz); P=sz+24; r0,c0=max(r-P,0),max(c-P,0); W=np.array(H[r0:r+P+1,c0:c+P+1]).astype('f4'); yy,xx=np.ogrid[:W.shape[0],:W.shape[1]]; d=np.hypot(yy-(r-r0),xx-(c-c0))
    R=sz*.5+5; ring=W[(d>R)&(d<R+3)]; core=W[d<=R]; up=core.max()-np.percentile(ring,95); dn=ring.min()-core.min(); ok=max(up,dn)>70 and (base<300 or max(up,dn)>110)
    lat,lon=40.2+(327680-r*40)/111035,47.8+(c*40-327680)/85000
    print('%s %.2f %.2f dev %d base %d sz %d up %d dn %d'%('DÜZƏLT' if ok else 'saxla ',lat,lon,dev,base,sz,up,dn))
    if ok and not DRY:
        m=nd.median_filter(W,2*sz+9); M=nd.binary_dilation((np.abs(W-m)>25)&(d<R+2),iterations=3)&(d<R+6); F=W.copy(); F[M]=np.median(W[(nd.binary_dilation(M,iterations=2))&~M]); k=np.array([[0,1,0],[1,0,1],[0,1,0]])/4
        for _ in range(1500): F[M]=nd.convolve(F,k)[M]
        H[r0:r+P+1,c0:c+P+1]=F; touched.append((r0,r+P,c0,c+P))
if DRY: sys.exit()
def height(l,c,r):
    s=1<<(8-l); n=64*s; rr=np.clip(np.arange(-1,66)*s+r*n,0,16384); cc=np.clip(np.arange(-1,66)*s+c*n,0,16384); v=np.clip(np.round((np.asarray(H[rr][:,cc])+100)*10),0,65535).astype('uint16')
    b=io.BytesIO(); Image.fromarray(np.stack([v>>8,v&255,np.zeros_like(v)],2).astype('uint8')).save(b,'WEBP',lossless=True,quality=100,method=6,exact=True); return b.getvalue()
def hit(l,c,r): n=16384>>l; return any(a<=(r+1)*n+n//64 and b>=r*n-n//64 and p<=(c+1)*n+n//64 and q>=c*n-n//64 for a,b,p,q in touched)
nt=nc=0
for fn in sorted(glob.glob(OUT+'*.jet')):
    D=open(fn,'rb').read(); n,=struct.unpack_from('<I',D,4); o=[]; ch=False
    for i in range(n):
        k,l,c,r,a,z=struct.unpack_from('<BBHHII',D,8+14*i); b=D[a:a+z]
        if k in(0,3) and hit(l,c,r):
            if k==0: q=height(l,c,r); nt+=q!=b
            else:
                U=struct.unpack_from('<I',b)[0]; raw=bytearray(zstandard.ZstdDecompressor().decompress(b[4:],max_output_size=U)); m,=struct.unpack_from('<I',raw); x,zz=[np.frombuffer(raw,'<u2',m,4+2*m*j)/65535*64 for j in(0,1)]
                X=c*64+x; Z=r*64+zz; g=nd.map_coordinates(np.asarray(H[r*64:r*64+66,c*64:c*64+66]),[Z-r*64,X-c*64],order=1); old=np.frombuffer(raw,'<u2',m,4+4*m).astype(int); new=np.clip((g+100)*10,0,65535).astype(int); y=np.where(np.abs(old-new)>60,new,old).astype('<u2')
                raw[4+4*m:4+6*m]=y.tobytes(); q=struct.pack('<I',U)+zstandard.ZstdCompressor(level=19).compress(bytes(raw)) if (y!=old).any() else b; nc+=q!=b
            ch|=q!=b; b=q
        o.append((k,l,c,r,b))
    if ch:
        off=8+14*n; h=b'AZW1'+struct.pack('<I',n)
        for k,l,c,r,b in o: h+=struct.pack('<BBHHII',k,l,c,r,off,len(b)); off+=len(b)
        open(fn,'wb').write(h+b''.join(x[4] for x in o)); print('yeniləndi',fn[-9:])
H.flush(); print('hündürlük blokları',nt,'bina xanaları',nc)
