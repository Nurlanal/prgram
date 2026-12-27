"""Real fotolardan (Google Open Images, CC BY 2.0) dağ panoraması, qapı-pəncərə atlası, daş hörgü və kirəmit.
   python foto.py ../game            fotolar build/src/openimages/img/<id>.jpg (fetch.sh endirir); müəlliflər: docs/FOTOLAR.md"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, median_filter, binary_opening, label
OUT = sys.argv[1] + '/textures'; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../build/src/openimages/img/')
I = dict(d_dark='ce1a04fbc5096c01', d_brown='21b246ca3da40334', d_red='edd36b00790e779e', w_shut='e82ce6ab1fae5d21', w_bars='de41e128b2efc3f9', w_brown='5476ddec2a1cf48e', w_blue='251e861dbf438e9c', w_white='293d859331b7f36d', d_grey='437f53bc37520795',
         m_a='c3f17429ad8aa24a', m_b='1ccaa7f2a0db26a6', hills='270e8e2f30d198fe', stone='3197515a076619cf', rubble='562bb5aba47f73dd', roof='2b3146e7217400ab')
def ph(k): return np.asarray(Image.open(D + I[k] + '.jpg').convert('RGB'), float) / 255
def rect(k, q, w, h):
    """dördbucağı (TL,TR,BR,BL, nisbi) düz w×h şəklə çevirir (perspektiv düzəliş)"""
    im = Image.open(D + I[k] + '.jpg').convert('RGB'); S = np.array(q, float) * im.size; T = [(0, 0), (w, 0), (w, h), (0, h)]; A = []; b = []
    for (x, y), (u, v) in zip(T, S): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return np.asarray(im.transform((w, h), Image.PERSPECTIVE, np.linalg.solve(A, b), Image.BICUBIC), float) / 255
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
lum = lambda c: c @ [.3, .59, .11]
def sharp(c, s=1.6, k=.7): return np.clip(c + k * (c - gaussian_filter(c, (s, s, 0))), 0, 1)
def flat(c, s, k=.85): l = lum(c); lo = gaussian_filter(l, s, mode='mirror'); return np.clip(c * ((l.mean() / lo) ** k)[..., None], 0, 1)
def level(c, m, k=1.0): return np.clip(c * (1 - k + k * np.array(m) / c.reshape(-1, 3).mean(0)), 0, 1)
def png(n, a): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{n}.png'); print(n, a.shape)
def nrm(h, k, wrap=True):
    m = 'wrap' if wrap else 'nearest'; h = gaussian_filter(h, .8, mode=m); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; q = np.stack([-gx, gy, np.ones_like(h)], -1); return q / np.linalg.norm(q, axis=-1, keepdims=True) * .5 + .5
def wrapx(c, b):
    """son b sütunu başlanğıcla qarışdırır -> üfüqi təkrarlanan (ən az fərqli tikişlə)"""
    n = c.shape[1] - b; L, R = c[:, :b], c[:, n:]; e = ((L - R) ** 2).sum(-1); E = e.copy()
    for y in range(1, len(E)): p = np.pad(E[y - 1], 1, constant_values=1e9); E[y] += np.min([p[:-2], p[1:-1], p[2:]], 0)
    s = np.zeros(len(E), int); s[-1] = E[-1].argmin()
    for y in range(len(E) - 2, -1, -1): a = max(0, s[y + 1] - 1); s[y] = a + E[y, a:s[y + 1] + 2].argmin()
    w = ss(-4, 4, np.arange(b)[None] - s[:, None])[..., None]; o = c[:, :n].copy(); o[:, :b] = R * (1 - w) + L * w; return o
def tile(c, bx, by): return wrapx(wrapx(c, bx).swapaxes(0, 1), by).swapaxes(0, 1)
def rs(c, w, h): return np.dstack([np.asarray(Image.fromarray(c[..., i].astype(np.float32)).resize((w, h), 3)) for i in range(c.shape[-1])])
def walls():
    a = rect('stone', [(.03, .25), (.89, .175), (.89, .80), (.03, .82)], 1180, 520); a = flat(a, 60, .7); a = wrapx(a, 156); b = np.roll(a[:, ::-1], 390, 1); s = np.vstack([a, b[:, :]]); s = np.vstack([s, a[:0]])
    s = wrapx(np.vstack([a, b, a[:90]]).swapaxes(0, 1)[:, :1040 + 90], 90).swapaxes(0, 1); j = 520; f = ss(-10, 10, np.arange(-10, 10))[:, None, None]; s[j - 10:j + 10] = s[j - 10:j + 10] * (1 - f) + gaussian_filter(s, (3, 3, 0))[j - 10:j + 10] * f * .5 + s[j - 10:j + 10] * f * .5
    s = level(sharp(rs(s, 1024, 1024)), (.60, .55, .46), .8); png('stone', s); png('stone_n', nrm(lum(s), 3.0))
    r = rect('rubble', [(.50, .27), (.99, .19), (1., .86), (.50, .72)], 1150, 1150); r = level(sharp(tile(flat(r, 110, .7), 126, 126), 2, .9), (.47, .46, .43), .7); png('rubble', rs(r, 1024, 1024)); png('rubble_n', nrm(lum(r), 4.0)[::2, ::2])
    k = rect('roof', [(.119, .235), (.375, .235), (.255, .785), (.005, .785)], 1100, 1100); k = level(sharp(tile(flat(k, 120, .8), 76, 76), 2.4, 1.1), (.56, .30, .20), .75); png('roof', rs(k, 1024, 1024)); png('roof_n', nrm(lum(k), 4.0)[::2, ::2])
CELL = dict(d_dark=(0, 0, 256, 512), d_brown=(256, 0, 256, 512), d_red=(512, 0, 256, 512), d_grey=(768, 0, 256, 512), w_shut=(1024, 0, 384, 512), w_brown=(1408, 0, 384, 512), d_gate=(1792, 0, 256, 512), w_bars=(0, 512, 768, 512), w_blue=(768, 512, 512, 512), w_white=(1280, 512, 512, 512))
def front():
    A = np.zeros((1024, 2048, 3)); G = np.zeros((1024, 2048))
    def put(k, c, g=None): x, y, w, h = CELL[k]; A[y:y + h, x:x + w] = c; G[y:y + h, x:x + w] = 0 if g is None else g
    put('d_dark', np.clip(rect('d_dark', [(.29, .245), (.775, .24), (.785, .82), (.29, .815)], 256, 512) * 1.5, 0, 1)); put('d_brown', rect('d_brown', [(.205, .205), (.717, .205), (.717, .96), (.205, .955)], 256, 512) * [.92, .88, .88])
    put('d_red', rect('d_red', [(.278, .055), (.655, .04), (.675, .925), (.272, .905)], 256, 512)); put('d_grey', sharp(rect('d_grey', [(.742, .455), (.853, .545), (.860, .99), (.748, .97)], 256, 512), 2, 1.) * 1.15)
    put('w_shut', np.clip(rect('w_shut', [(.279, .312), (.683, .289), (.678, .645), (.256, .672)], 384, 512) * 1.25, 0, 1))
    w = rect('w_brown', [(.118, .197), (.842, .197), (.842, .722), (.118, .722)], 384, 512); Y, X = np.mgrid[0:512, 0:384]; px = X / 384; py = Y / 512; gl = (((px > .085) & (px < .43)) | ((px > .57) & (px < .92))) & (((py > .06) & (py < .475)) | ((py > .52) & (py < .95))); put('w_brown', w, gl)
    q = rect('w_bars', [(.308, .01), (.738, .025), (.783, .945), (.308, .975)], 384, 512); l = lum(q); st = q.max(-1) - q.min(-1); dk = ss(.30, .20, st) * 1.0; dk = gaussian_filter(np.maximum(dk, ss(.22, .14, l)), .7); q = q * (1 - dk[..., None]) + np.array([.055, .05, .045]) * dk[..., None]
    sh = rect('w_bars', [(.755, .045), (.950, .015), (.990, .925), (.795, .92)], 192, 512); put('w_bars', np.hstack([sh[:, ::-1], q, sh]), np.hstack([sh[..., 0] * 0, dk, sh[..., 0] * 0]))
    b = rect('w_blue', [(.638, .535), (.827, .512), (.827, .895), (.638, .885)], 512, 512); l = lum(b); Y, X = np.mgrid[0:512, 0:512]; put('w_blue', sharp(b, 2, .8), ss(.26, .16, l) * (X > 110) * (X < 400) * (Y > 100) * (Y < 330))
    b = rect('w_white', [(.547, .118), (.902, .124), (.892, .583), (.547, .572)], 512, 512); l = lum(b); Y, X = np.mgrid[0:512, 0:512]; put('w_white', sharp(b, 2, .6), ss(.34, .24, l) * (X > 80) * (X < 430) * (Y > 70) * (Y < 430))
    v = Image.open(D + '../img/' + GATE + '.jpg'); I['g'] = GATE; put('d_gate', rect('g', GQ, 256, 512) * [.66, .60, .50])
    png('front', A); N = nrm(lum(A), 2.2, False); N[..., 2] = G; png('front_n', N)
GATE = '84d07529873ad4ee'; GQ = [(.375, .215), (.612, .21), (.624, .925), (.392, .93)]
def sky_cut(c, y0, y1, al=.055, step=3):
    """silueti dinamik proqramlaşdırma ilə tapır: güclü kənar, üstündə isə hamar səma"""
    g = gaussian_filter(c, (.8, .8, 0)); e = np.abs(np.roll(g, -2, 0) - np.roll(g, 2, 0)).sum(-1); t = np.abs(np.diff(g, axis=1, prepend=g[:, :1])).sum(-1) + e * .5
    C = al * 10 * np.cumsum(np.maximum(t - .035, 0) * (np.arange(len(c)) >= y0 - 30)[:, None], 0) - np.minimum(e, .5) * 1.6; C[:y0] = 1e6; C[y1:] = 1e6; E = C.copy(); H, W = C.shape; B = np.zeros((H, W), int); k = np.arange(-step, step + 1); pen = .02 * np.abs(k)
    for x in range(1, W): p = np.pad(E[:, x - 1], step, constant_values=1e6); q = np.stack([p[step + d:step + d + H] + pn for d, pn in zip(k, pen)], 1); b = q.argmin(1); B[:, x] = np.clip(np.arange(H) + k[b], 0, H - 1); E[:, x] += q.min(1)
    y = np.zeros(W, int); y[-1] = E[:, -1].argmin()
    for x in range(W - 1, 0, -1): y[x - 1] = B[y[x], x]
    return np.clip((np.arange(H)[:, None] - y[None] - .5) / 1.8, 0, 1)
def sky_thr(m, sm=3):
    """hazır maskadan siluet: ən böyük bütöv hissənin üst sərhədi"""
    m = binary_opening(m, np.ones((3, 3))); lb, n = label(m); sz = np.bincount(lb.ravel()); sz[0] = 0; m = lb == sz.argmax(); H = len(m); y = median_filter(np.where(m.any(0), m.argmax(0), H - 1), sm); return np.clip((np.arange(H)[:, None] - y[None] - 1) / 1.6, 0, 1)
def bleed(c, a):
    """kənarda səma rəngi qalmasın: şəffaf hissəyə dağın rəngi yayılır"""
    w = (a > .98).astype(float); s = [gaussian_filter(np.dstack([c * w[..., None], w]), (k, k, 0)) for k in (2, 8, 30, 120)]; o = c * (a > .98)[..., None]; done = a > .98
    for g in s: k = (~done) & (g[..., 3] > .02); o[k] = g[k][:, :3] / g[k][:, 3:]; done |= k
    return o
def mountains():
    a = ph('m_a')[:540]; ma = sky_cut(a, 170, 330); b = ph('m_b')[:560]; l = lum(b); q = b[..., 2] - b[..., 0]; Y, X = np.mgrid[0:560, 0:1024]; lim = np.interp(np.arange(1024), [0, 110, 125, 165, 190, 215, 270, 640, 700, 768, 774, 800, 806, 1023], [170, 160, 150, 155, 200, 200, 90, 90, 165, 180, 238, 238, 185, 185]); mb = sky_thr((Y > lim) & ((q < .16) & ~((Y < 200) & (l > .55) & (q > .10)) | (l < .22)))
    a = bleed(a, ma); b = bleed(b, mb); b = level(b, a[250:420].reshape(-1, 3).mean(0) * [1.35, 1.30, 1.10], .45); a = np.clip(a ** .85 * [1.12, 1.08, .96], 0, 1); return a, ma, b, mb
def pano():
    a, ma, b, mb = mountains(); H = 512; W = 2048; P = np.zeros((H, W, 3)); M = np.zeros((H, W)); WT = np.zeros((H, W)) + 1e-6
    # hər foto 1130 px; üst-üstə 212 px yumşaq keçid
    for c, m, x0, dy, ln, rn in ((a, ma, 0, -30, 0, 1), (b, mb, 918, 0, 1, 0)):
        w = 1130; h = int(c.shape[0] * w / 1024); q = rs(np.dstack([c, m]), w, h); y0 = 20 + dy if dy >= 0 else 0; q = q[-dy if dy < 0 else 0:]; k = min(H - y0, len(q)); wx = np.ones(w); r = ss(0, 212, np.arange(212)); wx[:212] = r if ln else 1; wx[-212:] = r[::-1] if rn else wx[-212:]
        x1 = min(W, x0 + w); q = q[:k, :x1 - x0]; wx = wx[:x1 - x0]; P[y0:y0 + k, x0:x1] += q[..., :3] * wx[None, :, None]; M[y0:y0 + k, x0:x1] += q[..., 3] * wx; WT[y0:y0 + k, x0:x1] += wx
    # qovşaqda siluet hündürlüyü bir dağdan o birinə səlis keçir (şəffaf 'kölgə' qalmır)
    M = M / WT; top = lambda m: np.where(m.max(0) > .5, (m > .5).argmax(0), H - 1).astype(float); w = 1130; qa = rs(ma[..., None], w, int(ma.shape[0] * w / 1024))[30:, 918:1130, 0]; qb = rs(mb[..., None], w, int(mb.shape[0] * w / 1024))[:, :212, 0]; t = ss(0, 212, np.arange(212)); y = top(qa) * (1 - t) + (top(qb) + 20) * t
    M[:, 918:1130] = np.clip((np.arange(H)[:, None] - y[None]) / 1.6 + .5, 0, 1)
    png('pano_far', np.dstack([P / WT[..., None], np.clip(M, 0, 1)]))
    c = ph('hills'); l = gaussian_filter(lum(c), 1.0); Y = np.arange(768)[:, None]; m = sky_thr((l < .66) & (Y > 140) | (Y > 235)); c = bleed(c, m); c = c[110:622]; m = m[110:622]; png('pano_near', np.dstack([np.clip(c ** .9, 0, 1), m]))
if __name__ == '__main__':
    for n in sys.argv[2:] or ('walls', 'front', 'pano'): globals()[n]()
