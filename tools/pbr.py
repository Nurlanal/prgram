"""PBR xəritələri: hər səth üçün <ad>_p.png (R kələ-kötürlük, G çuxur kölgəsi/AO, B hündürlük).
   Hündürlük normal xəritədən inteqrallanır (Fourier), qalanı ondan və öz rəngindən çıxarılır.   python pbr.py ../game"""
import sys, os, re, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
T = sys.argv[1] + '/textures/'
#            əsas kələ-kötürlük, rəngin təsiri, çuxurun təsiri, AO gücü
MAT = dict(road_asfalt=(.80, .15, .10, .6), seki=(.72, .15, .10, .8), aglay=(.80, .15, .10, .9), quru=(.92, .10, .05, .8), beton=(.80, .15, .05, .7), stone=(.80, .16, .14, 1.), rubble=(.84, .14, .12, 1.), plaster=(.88, .08, .08, .7), planks=(.68, .24, .16, .9), planks_grey=(.78, .18, .14, .9), bark=(.90, .10, .08, 1.), hay=(.86, .14, .08, 1.), roof=(.66, .20, .16, 1.), tin=(.42, .34, .10, .7), grass=(.88, .12, .06, 1.), carpet=(.94, .04, .04, .8), road_dirt=(.88, .14, .10, .9), road_stone=(.70, .20, .20, 1.))
def norm(x): a, b = np.percentile(x, (1, 99)); return np.clip((x - a) / (b - a + 1e-9), 0, 1)
for n, (r0, kc, kh, ka) in MAT.items():
    N = np.asarray(Image.open(T + n + '_n.png').convert('RGB').resize((512, 512), 1), float) / 127.5 - 1; C = np.asarray(Image.open(T + n + '.png').convert('RGB').resize((512, 512), 1), float) / 255
    gx, gy = -N[..., 0] / np.maximum(N[..., 2], .2), N[..., 1] / np.maximum(N[..., 2], .2); f = np.fft.fftfreq(512) * 2 * np.pi; fx, fy = np.meshgrid(f, f); d = fx ** 2 + fy ** 2; d[0, 0] = 1
    H = np.real(np.fft.ifft2((-1j * fx * np.fft.fft2(gx) - 1j * fy * np.fft.fft2(gy)) / d)); g = lambda x, s: gaussian_filter(x, s, mode='wrap'); H = H - g(H, 60); h = norm(H)
    cav = sum(np.clip(g(h, s) - h, 0, 1) * w for s, w in ((2, 1.6), (6, 1.4), (16, 1.2))); ao = np.clip(1 - cav * 1.5 * ka, .25, 1)
    L = C @ [.3, .59, .11]; l = norm(L - g(L, 40)); R = np.clip(r0 - kc * (l - .5) + kh * (1 - 2 * h) * .8 + .05 * (norm(g(L, 3) - L) - .5), .12, 1)
    Image.fromarray((np.stack([R, ao, h], -1) * 255 + .5).astype(np.uint8)).save(T + n + '_p.png', optimize=True)
    s = open(T + 'planks_n.png.import').read(); s = re.sub(r'(?s)metadata=\{.*?\n\}\n', '', s); s = re.sub(r'(?m)^(uid|path[.\w]*|dest_files)=.*\n', '', s).replace('planks_n.png', n + '_p.png')
    if not os.path.exists(T + n + '_p.png.import'): open(T + n + '_p.png.import', 'w').write(s)
    print(n, 'R %.2f±%.2f AO %.2f' % (R.mean(), R.std(), ao.mean()))
