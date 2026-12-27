"""Təkrarlanan 3D Perlin-Worley səs-küyü (buludlar üçün) → 64³, dilimlər 8×8 atlas"""
import numpy as np,sys
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
n=64; rng=np.random.default_rng(5); g=(np.stack(np.meshgrid(*[np.arange(n)]*3,indexing='ij'),-1)+.5)/n
def worley(k):
    p=(np.stack(np.meshgrid(*[np.arange(k)]*3,indexing='ij'),-1).reshape(-1,3)+rng.random((k**3,3)))/k; return 1-np.clip(cKDTree(p%1,boxsize=1).query(g.reshape(-1,3))[0].reshape(n,n,n)*k*1.05,0,1)
def fb(s): 
    o=0
    for a,w in s: q=gaussian_filter(rng.standard_normal((n,n,n)),a,mode='wrap'); o=o+w*q/q.std()
    return o
N=lambda a:(a-np.percentile(a,.5))/(np.percentile(a,99.5)-np.percentile(a,.5))
W=worley(4)*.625+worley(8)*.25+worley(16)*.125; P=N(fb([(9,1),(4.5,.5),(2.2,.22)])); R=np.clip(N(P*.55+W*.9),0,1); 
r=np.argsort(np.argsort(R.ravel())).reshape(R.shape)/R.size   # bərabər paylanma: örtük faizi dəqiq işləyir
D=np.clip(N(worley(8)*.6+worley(16)*.4),0,1)
A=np.stack([r,D,np.zeros_like(r)],-1)      # [x,y,z]
im=np.zeros((512,512,3),'uint8')
for y in range(n): im[(y//8)*64:(y//8)*64+64,(y%8)*64:(y%8)*64+64]=(A[:,y,:].transpose(1,0,2)*255).astype('uint8')
Image.fromarray(im).save(sys.argv[1])
