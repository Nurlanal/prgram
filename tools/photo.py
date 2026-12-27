"""Foto-skan (CC0: Poly Haven, ambientCG; MIT: ez-tree) mənbələrdən oyun teksturaları. python photo.py ../game ad [ad...]"""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = sys.argv[1] + '/textures'; B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../build/src/'); A = B + 'aframe-enviropacks/package/asset/'; Z = B + 'ez-tree/package/src/'
Image.MAX_IMAGE_PIXELS = None
def rd(p, n=1024, box=None):
    im = Image.open(p).convert('RGB'); im = im.crop(box) if box else im; return np.asarray(im.resize((n, n), 3), float) / 255
def ph(k, n=1024, m='diff'):
    d = {'floor': 'WoodFloor041_2K-JPG/WoodFloor041_2K_Color.jpg', 'metal': 'Metal009_2K-JPG/Metal009_2K_Color.jpg'}.get(k) or f'{k}_2k_jpg/{k}_{m}_2k.jpg'; return rd(A + d, n)
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
lum = lambda c: c @ [.3, .59, .11]
def mix(a, b, t): t = np.clip(t, 0, 1); t = t[..., None] if np.ndim(t) == 2 else t; return a * (1 - t) + b * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def nz(n, s, seed=0): a = gaussian_filter(np.random.default_rng(seed).random((n, n)), s, mode='wrap'); a -= a.min(); return a / a.max()
def fb(n, s, o=4, seed=0):
    t = sum(.55 ** i * nz(n, max(.4, s / 2 ** i), seed * 17 + i) for i in range(o)); t -= t.min(); return t / t.max()
def tint(c, tgt, sat=.35, con=1.0):
    """rəngi hədəf ortaya gətirir, foto detalını saxlayır"""
    l = lum(c); m = c.reshape(-1, 3).mean(0); g = mix(np.repeat(l[..., None], 3, 2) / l.mean(), c / m, np.full(l.shape, sat)); return np.clip(hx(tgt) * (1 + (g - 1) * con), 0, 1)
def flat(c, s=60, k=.8): l = lum(c); lo = gaussian_filter(l, s, mode='wrap'); return c * ((l.mean() / lo) ** k)[..., None]
def save(name, c, h=None, k=6., a=None):
    c = np.clip(c, 0, 1); c = c if a is None else np.dstack([c, a]); Image.fromarray((c * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.png')
    if h is not None:
        k = k * h.shape[0] / 512; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; q = np.stack([-gx, gy, np.ones_like(h)], -1); q /= np.linalg.norm(q, axis=-1, keepdims=True); Image.fromarray((q * 127.5 + 127.5).astype(np.uint8)).save(f'{OUT}/{name}_n.png')
def vor(n, cx, cy, jit, brick, seed, warp=0.):
    r = np.random.default_rng(seed); j = r.random((cy, cx, 2)); Y, X = np.mgrid[0:n, 0:n] / n; X = X + warp * (fb(n, n / 14, 4, seed + 1) - .5); Y = Y + warp * (fb(n, n / 14, 4, seed + 2) - .5); X = X * cx; Y = Y * cy
    f1 = np.full((n, n), 9.); f2 = f1.copy(); idm = np.zeros((n, n), int); iy = np.floor(Y).astype(int); ix = np.floor(X).astype(int)
    for dy in (-1, 0, 1):
        for dx in (-2, -1, 0, 1, 2):
            gy, gx = iy + dy, ix + dx; q = j[gy % cy, gx % cx]; ox = .5 * (gy % 2) if brick else 0; ax = .82 if brick else 1
            d = np.hypot((gx + .5 + ox + (q[..., 0] - .5) * jit - X) * ax, gy + .5 + (q[..., 1] - .5) * jit * (.45 if brick else 1) - Y); idn = (gy % cy) * cx + gx % cx; m = d < f1; f2 = np.where(m, f1, np.minimum(f2, d)); idm = np.where(m, idn, idm); f1 = np.where(m, d, f1)
    return f1, f2, idm
def stones(n, cx, cy, brick, tones, mortar, jit, seed, gap=.13, warp=.03, dome=.8):
    f1, f2, i = vor(n, cx, cy, jit, brick, seed, warp); e = f2 - f1 + .07 * (fb(n, 7, 3, seed + 3) - .5); m = ss(.02, gap, e); r = np.random.default_rng(seed + 9); N = cx * cy
    src = [flat(ph('rock_05')), flat(ph('sandstone_cracks')), flat(ph('mossy_rock'))]; Y, X = np.mgrid[0:n, 0:n]; ox, oy = (r.random((2, N)) * 1024).astype(int); pick = r.choice(3, N, p=[.55, .2, .25]); tn = r.integers(0, len(tones), N); br = r.uniform(.78, 1.14, N)
    yy, xx = (Y + oy[i]) % 1024, (X + ox[i]) % 1024; c = np.zeros((n, n, 3)); h = np.zeros((n, n))
    for k, s in enumerate(src):
        q = s[yy, xx]; l = lum(q) / lum(s).mean(); cc = np.stack([hx(t) for t in tones])[tn[i]] * (1 + (q / s.reshape(-1, 3).mean(0) - 1) * .75); w = pick[i] == k; c = np.where(w[..., None], cc, c); h = np.where(w, l, h)
    ed = ss(0, .6, e); c = c * br[i][..., None] * (.62 + .38 * ss(0, .35, e))[..., None]; mo = flat(ph('forrest_ground_03')); mo = tint(mo, mortar, .3, 1.3); c = mix(mo * .62, c, m); H = m * (.45 + .55 * ed ** .6 * dome) + .10 * (h - 1) * m + .06 * lum(mo) * (1 - m); return c, H, m, e
def do(name):
    n = 1024; Y, X = np.mgrid[0:n, 0:n] / n
    if name == 'stone': c, h, m, e = stones(n, 7, 11, True, ('a89a82', '8f8371', 'b9a88a', '7d776c', '9c8468'), '7a6d58', .75, 3, .15, .03); g = ss(.62, .85, fb(n, 40, 5, 9)); c = mix(c, c * [.62, .78, .42], g * .55); save(name, c, h, 5)
    if name == 'road_stone':
        c, h, m, e = stones(n, 26, 28, False, ('8f897d', '7c766b', 'a09783', '6f6a62', '948670'), '6b5b44', .72, 4, .22, .012, .9); d = G2(tint(flat(ph('forrest_ground_03')), '9a7f5c', .5, 1.0)); k = ss(.52, .80, fb(n, 60, 5, 4)) * .85; c = mix(c, d, k); h = h * (1 - .8 * k)
        ed = ss(.40, .485, np.abs(X - .5) + .10 * (fb(n, 26, 4, 6) - .5)); g = GR(n); c = mix(c, g, ed); h = h * (1 - ed) + .5 * lum(g) * ed; save(name, c, h, 5)
    if name == 'road_dirt':
        b = G2(tint(flat(ph('forrest_ground_03'), 60, 1.0), '92764f', .8, 1.05)); b2 = tint(flat(rd(Z + 'app/public/dirt_color.jpg')), '8b6d4b', .5, .8); c = mix(b, b2, ss(.45, .75, fb(n, 50, 5, 3)) * .8); pb = ph('aerial_grass_rock'); 
        tr = np.exp(-((np.abs(X - .5 + .012 * (fb(n, 90, 2, 5) - .5)) - .16) / .045) ** 2); c = c * (1 - .20 * tr * (.4 + fb(n, 30, 4, 8)))[..., None]; h = .55 * lum(c) - .10 * tr + .15 * fb(n, 20, 5, 2)
        f1, f2, i = vor(n, 30, 30, 1., False, 9); rr = np.random.default_rng(2).random(900)[i]; pe = ss(.30, .20, f1 / (.10 + 1.0 * (rr - .5) ** 1.0 * 1.6).clip(.01)) * (rr > .87); s = tint(flat(ph('rock_05')), '968a76', .5, 1.2); pe = pe * 0; c = mix(c * (1 - 0 * ss(.42, .28, f1 / (.10 + 1.6 * (rr - .5)).clip(.01)) * (rr > .87))[..., None], s * (.75 + .5 * (1 - f1))[..., None], pe); h = h + pe * .25
        mid = np.exp(-((X - .5) / .045) ** 2) * ss(.60, .85, fb(n, 34, 5, 12)) * .55; ed = np.maximum(ss(.385, .47, np.abs(X - .5) + .12 * (fb(n, 26, 5, 6) - .5)), mid); g = GR(n); c = mix(c, g, ed); h = h * (1 - ed) + .6 * lum(g) * ed; save(name, c, h, 6)
    if name == 'grass': c = GR(n); d = tint(flat(ph('forrest_ground_03')), '94794f', .6, 1.1); c = mix(c, d, ss(.66, .86, fb(n, 60, 5, 21)) * .55); save(name, c, lum(c), 5)
    if name == 'roof':
        cx, cy = 10, 7; v = (Y * cy) % 1; row = np.floor(Y * cy).astype(int); u = (X * cx + .0 * row) % 1; ii = (np.floor(X * cx).astype(int) % cx) + cx * row; r = np.random.default_rng(3); tn = r.random(200)[ii]; hh = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); s = flat(ph('rock_05'))
        q = s[(np.mgrid[0:n, 0:n][0] + (r.random(200) * 900).astype(int)[ii]) % n, (np.mgrid[0:n, 0:n][1] + (r.random(200) * 900).astype(int)[ii]) % n]; l = lum(q) / lum(s).mean(); c = mix(hx('8a3d26'), hx('c4683f'), tn) * (1 + (l - 1) * .75)[..., None]; c = mix(c, hx('6b4a3c') * l[..., None], ss(.55, .9, fb(n, 26, 5, 5)) * .6); mg = tint(flat(ph('mossy_rock')), '7d7a48', .7); c = mix(c, mg, ss(.66, .85, fb(n, 34, 5, 7)) * .7)
        c = c * (.34 + .72 * hh ** .8)[..., None] * (.55 + .5 * ss(0, .13, v))[..., None]; save(name, c, hh * .75 + v * .30 + .08 * l, 4.5)
    if name in ('planks', 'planks_grey'):
        c = ph('floor') if name == 'planks' else np.rot90(ph('brown_planks_04')); c = tint(c, '8a6440' if name == 'planks' else '94897b', .8 if name == 'planks' else .35, 1.05); l = lum(c); save(name, c, l, 4)
    if name == 'bark': c = tint(rd(Z + 'lib/assets/bark/willow_color_1k.jpg', 512), '6f5c48', .6, 1.15); save(name, c, lum(c), 5)
    if name == 'plaster':
        c = tint(flat(ph('sandstone_cracks'), 40), 'dccfb4', .35, .8); f = fb(n, 60, 6, 3); w = ss(.70, .78, f); s, hs, m, e = stones(n, 9, 16, True, ('a5735a', '96634b', 'b08468'), '9c8f7c', .3, 8, .10, .0, .4); edge = ss(.64, .70, f) * (1 - w); c = c * (1 - .22 * edge)[..., None] * (.86 + .22 * fb(n, 130, 3, 5))[..., None]; c = mix(c, s, w); save(name, c, .55 * lum(c) * (1 - w) + (.35 * hs) * w + .35 * (1 - w), 4)
    if name == 'tin':
        w = .5 + .5 * np.sin(X * 2 * np.pi * 14); c = tint(ph('metal'), '9aa3a6', .1, 1.) * (.62 + .5 * w)[..., None]; ru = tint(flat(ph('rock_05')), '8a4f2c', .7, 1.2); c = mix(c, ru * (.6 + .5 * w)[..., None], ss(.48, .75, fb(n, 40, 6, 5)) * .9); save(name, c, w * .8, 5)
    if name == 'hay': c = np.asarray(Image.open(f'{OUT}/hay.png').convert('RGB').resize((n, n), 3), float) / 255
def G2(c): h = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((512, 512), 3), float) / 255; return np.tile(h, (2, 2, 1))
def GR(n):
    a = rd(Z + 'app/public/grass.jpg', n); a = np.roll(a, 300, 0) * .5 + a * .5 if 0 else a; g = tint(a, '66803a', .55, 1.25); p = tint(ph('aerial_grass_rock', n), '7d8a3f', .7, 1.0); g2 = fb(n, 45, 5, 31); c = mix(g, p, ss(.35, .75, g2) * .55); return np.clip(c * (.78 + .5 * fb(n, 16, 4, 33))[..., None], 0, 1)
# ---------- yarpaq topaları: real budaq fotoları ----------
def cluster(name, srcs, num, size, tone, seed, n=1024, bloom=None):
    r = np.random.default_rng(seed); S = 2 * n; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); L = []
    for s in srcs:
        a = np.asarray(Image.open(Z + f'lib/assets/leaves/{s}_color.png').convert('RGBA'), float) / 255; c = a[..., :3] / np.maximum(1e-3, lum(a[..., :3])[a[..., 3] > .5].mean()) * .33; c = mix(c, hx(tone) / lum(hx(tone)) * lum(c)[..., None], np.full(c.shape[:2], .45)); L.append((np.clip(c, 0, 1), a[..., 3]))
    for q in range(num):
        c, al = L[r.integers(len(L))]; z = .45 + .85 * (q / num) ** 1.1; t = (np.dstack([np.clip(c * z * r.uniform(.88, 1.12), 0, 1), al]) * 255).astype(np.uint8); w = int(S * size * r.uniform(.85, 1.15)); ang = r.uniform(0, 360); t = Image.fromarray(t).resize((w, w), 3); pad = Image.new('RGBA', (2 * w, 2 * w)); pad.paste(t, (w // 2, 0)); pad = pad.rotate(ang, 2)
        d = S * r.uniform(-.16, .5 - size * .80) * (1 - .30 * q / num); a2 = np.radians(ang); cx = S / 2 - np.sin(a2) * d; cy = S / 2 - np.cos(a2) * d; im.alpha_composite(pad, (int(max(0, cx - w)), int(max(0, cy - w)))) if cx - w >= 0 and cy - w >= 0 else im.alpha_composite(pad.crop((int(max(0, w - cx)), int(max(0, w - cy)), 2 * w, 2 * w)), (int(max(0, cx - w)), int(max(0, cy - w))))
    if bloom:
        d = ImageDraw.Draw(im)
        for q in range(bloom[2]):
            rr = S * .43 * r.random() ** .55; a = r.random() * 6.283; x, y = S / 2 + rr * np.cos(a), S / 2 + rr * np.sin(a); k = r.random(); o = r.random() * 72; R = S * r.uniform(.017, .026)
            for lay, (rad, br) in enumerate(((1.0, .70), (.72, .92), (.42, 1.12))):
                for p in range(6): t = np.radians(o + 60 * p + 30 * lay); c = np.clip((hx(bloom[0]) * (1 - k) + hx(bloom[1]) * k) * br * r.uniform(.9, 1.08), 0, 1); px, py = x + R * rad * np.cos(t), y + R * rad * np.sin(t); d.ellipse((px - R * .72, py - R * .72, px + R * .72, py + R * .72), fill=tuple(int(v * 255) for v in c) + (255,))
            d.ellipse((x - R * .3, y - R * .3, x + R * .3, y + R * .3), fill=(240, 205, 90, 255))
    a = np.asarray(im.resize((n, n), 3), float) / 255; al = a[..., 3]; w = gaussian_filter(al, 14)[..., None] + 1e-4; bg = np.stack([gaussian_filter(a[..., k] * al, 14) for k in range(3)], -1) / w; rgb = np.where(al[..., None] > .5, a[..., :3], bg); save(name, rgb, a=np.clip((al - .5) * 2 + .5, 0, 1))
def tuft():
    S = 1024; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(8)
    for q in range(230):
        k = q / 230; x = 512 + r.normal(0, 150); l = r.uniform(380, 960) * (1 - .25 * k); b = r.normal(0, 200) + (x - 512) * .5; t0 = r.random(); w = r.uniform(5, 11); base = (hx('3d5520') * (1 - t0) + hx('8a9a48') * t0) * (.55 + .7 * k); base = mix(base[None, None], (hx('b7a566') * (.7 + .4 * k))[None, None], np.full((1, 1), float(r.random() < .14)))[0, 0]; pts = np.linspace(0, 1, 12)
        for a, c in zip(pts[:-1], pts[1:]):
            f = lambda t: (x + b * t * t, S - l * (t - .12 * abs(b) / 300 * t ** 3)); p, q_ = f(a), f(c); wa, wc = w * (1 - a ** 1.6), w * (1 - c ** 1.6); col = tuple(int(255 * v) for v in np.clip(base * (.45 + .75 * a), 0, 1)) + (255,); d.polygon([(p[0] - wa, p[1]), (p[0] + wa, p[1]), (q_[0] + wc, q_[1]), (q_[0] - wc, q_[1])], fill=col)
    a = np.asarray(im.resize((512, 512), 3), float) / 255; save('tuft', np.where(a[..., 3:] > .1, a[..., :3], hx('5d7030')), a=a[..., 3])
def sky(name, f, az, el0, el1, span=130, W=1536, H=768):
    s = np.asarray(Image.open(A + 'backstops/' + f).convert('RGB').resize((4096, 2048), 3), float) / 255; u, v = np.meshgrid(np.linspace(0, 1, W), np.linspace(1, 0, H)); x = (az + (u - .5) * span / 360) * 4096; el = el0 + (el1 - el0) * v; y = (.5 - el / 180) * 2048; c = np.stack([map_coordinates(s[..., k], [y, x % 4096], order=1, mode='nearest') for k in range(3)], -1); save(name, c)
def carpet():
    n = 512; S = 128; c = np.zeros((S, S, 3)); P = [hx(q) for q in ('8e1f22', '1f2f52', 'e3d2a4', 'c98a2c', '2f5f58', '5a1418')]; Y, X = np.mgrid[0:S, 0:S]; x, y = np.minimum(X, S - 1 - X), np.minimum(Y, S - 1 - Y); b = np.minimum(x, y); c[:] = P[0]
    c[b < 26] = P[1]; z = (np.where(x < y, Y, X) % 12); k = np.abs(z - 6) + np.abs(b - 16); c[(b >= 8) & (b < 26) & (k < 6)] = P[2]; c[(b >= 8) & (b < 26) & (k < 4)] = P[0]; c[(b >= 8) & (b < 26) & (k < 2)] = P[3]
    for a, w, q in ((0, 2, 2), (2, 6, 5), (6, 8, 3), (24, 26, 2), (26, 28, 5)): c[(b >= a) & (b < w)] = P[q]
    for cy in (40, 64, 88):
        d = np.abs(X - 63.5) + np.abs(Y - cy) * 1.0; d = np.floor(d / 2) * 2
        for r_, q in ((26 if cy == 64 else 18, 2), (24 if cy == 64 else 16, 1), (18 if cy == 64 else 11, 3), (14 if cy == 64 else 8, 0), (8 if cy == 64 else 5, 2), (4, 4)): c[(d < r_) & (b > 28)] = P[q]
    for cy in range(34, 98, 10):
        for cx in (36, 91): d = np.maximum(np.abs(X - cx), np.abs(Y - cy)); e = np.abs(X - cx) + np.abs(Y - cy); c[(e < 5) & (b > 28)] = P[4 if (cy // 10) % 2 else 3]; c[(e < 2.5) & (b > 28)] = P[2]
    c = np.kron(c, np.ones((4, 4, 1))); Y, X = np.mgrid[0:n, 0:n]; kn = .5 + .5 * np.sin(X * np.pi / 2) * np.sin(Y * np.pi / 2); c = c * (.80 + .22 * kn + .22 * fb(n, 8, 4, 3))[..., None]; save('carpet', c, .6 * kn + .4 * fb(n, 3, 2, 5), 1.5)
def forest():
    n = 512; r = np.random.default_rng(3); im = Image.new('RGB', (n, n), (18, 28, 14)); T = [np.asarray(Image.open(f'{OUT}/{k}.png').convert('RGBA')) for k in ('leaf', 'leaf_dark', 'leaf_dark', 'needle')]
    for q in range(620):
        w = int(r.uniform(34, 62)); t = Image.fromarray(T[r.integers(4)]).resize((w, w), 3).rotate(r.uniform(0, 360)); z = r.uniform(.55, 1.15); a = np.asarray(t).astype(float); g = np.linspace(1.25, .5, w)[:, None, None]; a[..., :3] = np.clip(a[..., :3] * z * g, 0, 255); t = Image.fromarray(a.astype(np.uint8)); x, y = r.integers(0, n, 2)
        for ox in (0, -n):
            for oy in (0, -n): im.paste(t, (int(x + ox), int(y + oy)), t)
    save('forest', np.asarray(im) / 255.)
def rock(): c = np.asarray(Image.fromarray((mix(tint(flat(ph('rock_05')), '8a8076', .4, 1.5), tint(flat(ph('mossy_rock')), '7c7a70', .4, 1.4), ss(.4, .6, fb(1024, 60, 5, 2))) * 255).astype(np.uint8)).resize((512, 512), 3)) / 255.; save('rock', c)
J = {'forest': forest, 'rock': rock, 'carpet': carpet, 'leaf': lambda: cluster('leaf', ('ash', 'oak'), 52, .32, '86a640', 5), 'leaf_dark': lambda: cluster('leaf_dark', ('oak',), 50, .32, '55783a', 6), 'needle': lambda: cluster('needle', ('pine',), 46, .34, '4c6b3c', 7), 'flower': lambda: cluster('flower', ('ash', 'oak'), 46, .31, '6f8f3c', 8, bloom=('d42a72', 'ff9ac6', 95)), 'tuft': tuft,
     'sky_day': lambda: sky('sky_day', 'abandoned_tank_farm_02.jpg', .56, 17, 86, 90), 'sky_dusk': lambda: sky('sky_dusk', 'the_sky_is_on_fire.jpg', .665, 1.5, 80)}
for n_ in sys.argv[2:]: J[n_]() if n_ in J else do(n_)
