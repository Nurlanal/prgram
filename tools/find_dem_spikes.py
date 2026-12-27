"""Relyefdə tək-tək səhv sünbləri axtarır → spikes.npy (fix_dem_spikes.py istifadə edir). /root/geo qovluğunda işə salınır."""
import numpy as np,time
from scipy import ndimage as nd
t=time.time(); H=np.load('prep_H.npy',mmap_mode='r'); B=2048; P=40; pts=[]
from multiprocessing import Pool
def f(a):
    r,c=a; r0,c0=max(r-P,0),max(c-P,0); W=np.array(H[r0:r+B+P,c0:c+B+P]).astype('f4')
    if W.max()-W.min()<60: return []
    S=W[::2,::2]; m=nd.median_filter(S,9); D=S-m
    base=nd.gaussian_filter(nd.maximum_filter(m,9)-nd.minimum_filter(m,9),2)     # ətraf relyefin öz qalxıb-enməsi
    gy=np.abs(np.diff(S,axis=0,prepend=S[:1])); gx=np.abs(np.diff(S,axis=1,prepend=S[:,:1])); g=np.maximum(gx,gy)/80
    bad=(np.abs(D)>np.maximum(70,base*1.1))&(nd.maximum_filter(g,5)>1.0); lab,n=nd.label(bad); o=[]
    for k,sl in enumerate(nd.find_objects(lab)):
        q=(sl[0].start+sl[0].stop)+r0,(sl[1].start+sl[1].stop)+c0
        if r<=q[0]<r+B and c<=q[1]<c+B: o.append((q[0],q[1],float(np.abs(D[sl]).max()),float(m[sl].mean()),max(sl[0].stop-sl[0].start,sl[1].stop-sl[1].start)*2))
    return o
if __name__=='__main__':
    with Pool(4) as p: R=p.map(f,[(r,c) for r in range(0,16384,B) for c in range(0,16384,B)],chunksize=1)
    R=[x for y in R for x in y]; R.sort(key=lambda x:-x[2]); print(len(R),round(time.time()-t)); np.save('spikes.npy',np.array(R))
    for x in R[:25]: print('x %.0f y %.0f dev %.0f base %.0f sz %d'%(x[1]*40-327680,327680-x[0]*40,x[2],x[3],x[4]))
    A=np.array(R); print('alçaq (<300m):',(A[:,3]<300).sum(),' dağ:',(A[:,3]>=300).sum())
