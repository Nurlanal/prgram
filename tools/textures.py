"""Butun mozaik (tile) teksturalar: ses-kuyden prosedural hazirlanir."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter, zoom
OUT = sys.argv[1]; R = np.random.default_rng(11)
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return a * (1 - t) + b * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def nz(n, sx, sy=None, seed=None):
    r = np.random.default_rng(seed) if seed is not None else R
    a = gaussian_filter(r.random((n, n)), (sx if sy is None else sy, sx), mode='wrap'); a -= a.min(); return a / a.max()
def fb(n, s, o=4):
    t = 0; w = 1; q = 0
    for i in range(o): t = t + w * nz(n, max(.4, s / 2 ** i)); q += w; w *= .55
    t = t / q; return (t - t.min()) / (t.max() - t.min())
def vor(n, cx, cy, jit=.8, brick=False, seed=1):
    r = np.random.default_rng(seed); j = r.random((cy, cx, 2)); Y, X = np.mgrid[0:n, 0:n] / n; X = X * cx; Y = Y * cy
    f1 = np.full((n, n), 9.); f2 = f1.copy(); idm = np.zeros((n, n), int); iy = np.floor(Y).astype(int); ix = np.floor(X).astype(int)
    for dy in (-1, 0, 1, 2) if brick else (-1, 0, 1):
        for dx in (-2, -1, 0, 1, 2):
            gy = iy + dy; gx = ix + dx; q = j[gy % cy, gx % cx]; ox = .5 * (gy % 2) if brick else 0
            d = np.hypot(gx + .5 + ox + (q[..., 0] - .5) * jit - X, gy + .5 + (q[..., 1] - .5) * jit - Y); idn = (gy % cy) * cx + gx % cx
            m = d < f1; f2 = np.where(m, f1, np.minimum(f2, d)); idm = np.where(m, idn, idm); f1 = np.where(m, d, f1)
    return f1, f2, idm
def normal(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-gx, gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
def save(name, c, h=None, k=6, a=None):
    im = np.clip(c, 0, 1); im = im if a is None else np.dstack([im, a]); Image.fromarray((im * 255).astype(np.uint8)).save(f'{OUT}/{name}.png', optimize=True)
    if h is not None: Image.fromarray((normal(h, k) * 255).astype(np.uint8)).save(f'{OUT}/{name}_n.png', optimize=True)
def rocks(n, cx, cy, brick, cols, mortar, jit=.75, seed=1, edge=.16):
    f1, f2, i = vor(n, cx, cy, jit, brick, seed); wob = .10 * (fb(n, 6) - .5); e = f2 - f1 + wob; m = ss(.02, edge, e); r = np.random.default_rng(seed + 5)
    t = r.random(cx * cy)[i]; u = r.random(cx * cy)[i]; c = mix(hx(cols[0]), hx(cols[1]), t); c = mix(c, hx(cols[2]), ss(.6, 1, u) * .7); d = fb(n, 9, 5)
    c = c * (.62 + .62 * d)[..., None] * (.80 + .20 * ss(.1, .55, e))[..., None]; c = mix(hx(mortar) * (.75 + .5 * fb(n, 4))[..., None], c, m); h = m * (.6 + .3 * t) + .22 * d; return c, h, m, d
c, h, m, d = rocks(512, 6, 10, True, ('b3a78f', '857a68', 'c9b795'), '6f6655'); save('stone', c, h, 7)
c, h, m, d = rocks(1024, 15, 17, False, ('9a9384', '7a756b', 'b3a58c'), '57503f', .85, 4, .20); Y, X = np.mgrid[0:1024, 0:1024] / 1024
ed = ss(.42, .5, np.abs(X - .5) + .06 * (fb(1024, 20) - .5)); c = mix(c, mix(hx('5c5636'), hx('6f7a3c'), fb(1024, 6)), ed * .75); save('road_stone', c, h, 7)
# torpaq yol
n = 1024; b = fb(n, 60, 6); s = fb(n, 3, 3); c = mix(hx('a58a66'), hx('cdb48d'), b); c = c * (.80 + .36 * s)[..., None]; h = b * .5 + .25 * s
f1, f2, i = vor(n, 46, 46, 1, False, 9); rr = np.random.default_rng(2).random(46 * 46)[i]; peb = ss(.34, .22, f1 / (.35 + .9 * rr)) * (rr > .55); c = mix(c, mix(hx('8f8473'), hx('d2c6af'), rr * 1.0) * (1.05 - .5 * f1)[..., None], peb * .85); h = h + peb * .35
tr = np.exp(-((np.abs(X - .5) - .155) / .055) ** 2); c = c * (1 - .16 * tr * (.5 + b))[..., None]; h = h - .3 * tr
ed = ss(.41, .5, np.abs(X - .5) + .09 * (fb(n, 26) - .5)); g = mix(hx('5f6d2f'), hx('93a04b'), fb(n, 3)); c = mix(c, g, ed * .9); save('road_dirt', c, h, 5)
# ot
n = 512; g1 = nz(n, .7, 4); g2 = fb(n, 40, 5); c = mix(hx('4c6426'), hx('8a9f45'), g1 * 1.3 - .2); c = mix(c, hx('a79a55'), ss(.55, .95, g2) * .55); c = c * (.75 + .45 * g2)[..., None]; save('grass', c, g1, 3)
# kiremit
n = 512; Y, X = np.mgrid[0:n, 0:n] / n; cx, cy = 8, 6; u = (X * cx) % 1; v = (Y * cy) % 1; ii = np.floor(X * cx).astype(int) + 17 * np.floor(Y * cy).astype(int); t = np.random.default_rng(3).random(200)[ii]
hh = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)); c = mix(hx('9a3f26'), hx('cf6d45'), t); c = mix(c, hx('7d4a38'), ss(.55, 1, fb(n, 14)) * .6); c = c * (.45 + .62 * hh)[..., None] * (.62 + .42 * ss(0, .16, v))[..., None] * (.85 + .3 * fb(n, 3))[..., None]; save('roof', c, hh * .8 + (v) * .5, 6)
# taxta
def planks(a, b_, name, k=5):
    n = 512; Y, X = np.mgrid[0:n, 0:n] / n; u = (X * k) % 1; i = np.floor(X * k).astype(int); t = np.random.default_rng(k).random(k)[i]; gr = nz(n, .9, 26); g2 = nz(n, 3, 60)
    c = mix(hx(a), hx(b_), .45 * t + .75 * gr - .1) * (.82 + .3 * g2)[..., None]; e = ss(0, .045, np.minimum(u, 1 - u)); c = c * (.30 + .70 * e)[..., None]
    for q in range(k):
        for yy in (.12, .62): d = np.hypot(X - (q + .5) / k, (Y - yy)); c = c * (1 - .6 * ss(.008, .005, d))[..., None]
    save(name, c, e * .8 + .3 * gr, 5)
planks('4e3521', '94704a', 'planks'); planks('73675a', 'a89c8a', 'planks_grey', 6)
n = 256; c = mix(hx('4a3826'), hx('8d7455'), nz(n, 2.0, 16) * 1.2 - .1) * (.7 + .5 * fb(n, 5))[..., None]; save('bark', c, nz(n, 2, 14), 6)
# saman
n = 512; im = Image.new('RGB', (n, n), (150, 112, 48)); dr = ImageDraw.Draw(im); H = Image.new('L', (n, n), 60); dh = ImageDraw.Draw(H)
for q in range(5200):
    x, y = R.random(2) * n; a = R.normal(0, .5); l = R.uniform(18, 60); dx, dy = np.cos(a) * l, np.sin(a) * l; t = R.random(); z = .55 + .5 * q / 5200; col = tuple(int(255 * k) for k in np.clip((hx('a87a2c') * (1 - t) + hx('f0d07a') * t) * z, 0, 1))
    for ox in (-n, 0, n):
        for oy in (-n, 0, n): 
            if -60 < x + ox < n + 60 and -60 < y + oy < n + 60: dr.line((x + ox, y + oy, x + ox + dx, y + oy + dy), fill=col, width=2); dh.line((x + ox, y + oy, x + ox + dx, y + oy + dy), fill=int(60 + 190 * q / 5200), width=2)
save('hay', np.asarray(im) / 255., np.asarray(H) / 255., 2.5)
n = 512; f = fb(n, 50, 6); c = hx('d9cdb6') * (.80 + .26 * f)[..., None]; c = mix(c, hx('a58e6d'), ss(.70, .85, fb(n, 26, 5)) * .7); save('plaster', c, fb(n, 5, 4), 3)
n = 256; Y, X = np.mgrid[0:n, 0:n] / n; w = .5 + .5 * np.sin(X * 2 * np.pi * 10); c = mix(hx('7f8a8c'), hx('b9c2c2'), w) ; c = mix(c, hx('8a5a3a'), ss(.55, .85, fb(n, 18, 5)) * .8); save('tin', c, w, 5)
# yarpaq / gul / ot kartlari
def card(name, n, items, bg):
    S = 2; im = Image.new('RGBA', (n * S, n * S), bg + (0,)); rr = np.random.default_rng(5)
    for q in items(rr):
        x, y, l, w, a, col = q; t = Image.new('RGBA', (int(l * 2.4), int(l * 2.4)), (0, 0, 0, 0)); d = ImageDraw.Draw(t); c = l * 1.2; d.ellipse((c - l, c - w, c + l, c + w), fill=col + (255,)); d.line((c - l, c, c + l, c), fill=tuple(int(k * .78) for k in col) + (255,), width=2)
        t = t.rotate(a, resample=3); im.alpha_composite(t, (max(0, int(x - c)), max(0, int(y - c)))) if x - c > 0 and y - c > 0 and x + c < n * S and y + c < n * S else None
    im = im.resize((n, n), 3); a = np.asarray(im) / 255.; al = a[..., 3]; base = np.array(bg) / 255.; rgb = np.where(al[..., None] > .02, a[..., :3], base); save(name, rgb, a=np.where(al > .45, 1., al))
def leaves(cols, L=(26, 40), num=420, fl=None):
    def f(rr):
        for q in range(num):
            r = 440 * rr.random() ** .6; a = rr.random() * 6.283; z = .42 + .62 * q / num; k = rr.random(); c = np.clip((hx(cols[0]) * (1 - k) + hx(cols[1]) * k) * z, 0, 1); l = rr.uniform(*L)
            yield 512 + r * np.cos(a), 512 + r * np.sin(a), l, l * .42, rr.random() * 360, tuple(int(v * 255) for v in c)
        if fl:
            for q in range(70):
                r = 420 * rr.random() ** .55; a = rr.random() * 6.283; x, y = 512 + r * np.cos(a), 512 + r * np.sin(a); k = rr.random(); c = hx(fl[0]) * (1 - k) + hx(fl[1]) * k; o = rr.random() * 72
                for p in range(5): t = np.radians(o + 72 * p); yield x + 17 * np.cos(t), y + 17 * np.sin(t), 17, 12, -np.degrees(t), tuple(int(v * 255) for v in c * (.85 + .15 * (p % 2)))
                yield x, y, 7, 7, 0, (250, 214, 90)
    return f
card('leaf', 512, leaves(('4b6b22', '9ab84a')), (84, 112, 42)); card('leaf_dark', 512, leaves(('2f5226', '6d9040'), (20, 32), 560), (58, 88, 40)); card('flower', 512, leaves(('3c5e24', '7c9a3c'), (20, 32), 420, ('e0347c', 'ff9cc4')), (90, 90, 50))
S = 1024; im = Image.new('RGBA', (S, S), (110, 128, 52, 0)); d = ImageDraw.Draw(im); rr = np.random.default_rng(8)
for q in range(150):
    x = 512 + rr.normal(0, 170); l = rr.uniform(420, 940); b_ = rr.normal(0, 170); k = rr.random(); c = tuple(int(v * 255) for v in (hx('55702a') * (1 - k) + hx('b3b860') * k)); w = rr.uniform(9, 17); P = []; Q = []
    for t in np.linspace(0, 1, 9): xx = x + b_ * t * t; yy = S - l * t; P.append((xx - w * (1 - t), yy)); Q.append((xx + w * (1 - t), yy))
    d.polygon(P + Q[::-1], fill=c + (255,))
a = np.asarray(im.resize((256, 256), 3)) / 255.; save('tuft', np.where(a[..., 3:] > .02, a[..., :3], hx('6e8034')), a=a[..., 3])
# rengli palitra (paint), lovheler
f = ImageFont.truetype('../game/fonts/Baloo2-ExtraBold.ttf', 150); im = Image.new('RGB', (1024, 256), (28, 84, 122)); d = ImageDraw.Draw(im); d.rectangle((14, 14, 1009, 241), outline=(240, 226, 190), width=8); d.text((512, 128), 'MAĞAZA', font=f, fill=(250, 238, 205), anchor='mm'); a = np.asarray(im) / 255.; a = a * (.72 + .4 * zoom(fb(256, 12, 5), (1, 4)))[..., None]; save('sign', a)
n = 256; im = Image.new('RGB', (384, 192)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 384, 64), fill=(0, 146, 198)); d.rectangle((0, 64, 384, 128), fill=(222, 0, 48)); d.rectangle((0, 128, 384, 192), fill=(0, 155, 72)); d.ellipse((168, 74, 212, 118), fill='white'); d.ellipse((177, 78, 213, 114), fill=(222, 0, 48))
import math
P = [(217 + (11 if i % 2 == 0 else 6) * math.cos(math.pi * i / 8), 96 + (11 if i % 2 == 0 else 6) * math.sin(math.pi * i / 8)) for i in range(16)]; d.polygon(P, fill='white'); im.resize((768, 384), 3).save(f'{OUT}/flag.png')
im = Image.new('RGB', (256, 256), (222, 160, 40)); d = ImageDraw.Draw(im); d.ellipse((6, 6, 249, 249), fill=(247, 196, 62), outline=(190, 120, 20), width=12); f = ImageFont.truetype('../game/fonts/Nunito-ExtraBold.ttf', 150)
d.arc((68, 74, 188, 224), 180, 360, fill=(176, 104, 14), width=20); d.line((78, 148, 78, 190), fill=(176, 104, 14), width=20); d.line((178, 148, 178, 190), fill=(176, 104, 14), width=20); d.line((128, 54, 128, 190), fill=(176, 104, 14), width=20); im.save(f'{OUT}/coin.png')

# goy uzu ucun kuy + menyu loqosu
Image.fromarray((fb(512, 60, 7) * 255).astype(np.uint8)).save(f'{OUT}/noise.png')
def logo():
    W, H = 1000, 560; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = ImageFont.truetype('../game/fonts/Baloo2-ExtraBold.ttf', 330); f2 = ImageFont.truetype('../game/fonts/Baloo2-ExtraBold.ttf', 84)
    mt = [(250, 230), (400, 70), (450, 118), (560, 18), (660, 110), (710, 78), (850, 230)]; d.polygon(mt, fill=(58, 66, 74), outline=(30, 26, 24)); 
    for a, b, c in (((400, 70), 34, 30), ((560, 18), 52, 40), ((710, 78), 26, 22)): d.polygon([a, (a[0] + b, a[1] + b * .9), (a[0] + b * .3, a[1] + b * .7), (a[0], a[1] + b * 1.05), (a[0] - b * .4, a[1] + b * .7), (a[0] - b * .9, a[1] + b * .95)], fill=(244, 248, 250))
    P = (W // 2, 262); m = lambda sw: (lambda q: (ImageDraw.Draw(q).text(P, 'Miriş', font=f, fill=255, anchor='mm', stroke_width=sw), q)[1])(Image.new('L', (W, H), 0))
    big = m(26); sh = Image.new('L', (W, H), 0); sh.paste(big, (0, 12)); im.paste((24, 16, 12), (0, 0), sh); im.paste((46, 28, 18), (0, 0), big); im.paste((168, 74, 10), (0, 0), m(9))
    Y = np.linspace(0, 1, H)[:, None, None]; g = np.clip((Y - .22) / .45, 0, 1); G = hx('ffe45c') * (1 - g) + hx('f7860f') * g; im.paste(Image.fromarray((np.broadcast_to(G, (H, W, 3)) * 255).astype(np.uint8)), (0, 0), m(0))
    pl = Image.open(f'{OUT}/planks.png').rotate(90).resize((700, 124)); b = Image.new('RGBA', (740, 160), (0, 0, 0, 0)); bd = ImageDraw.Draw(b); bd.rounded_rectangle((6, 8, 734, 154), 26, fill=(38, 24, 15, 255)); mk = Image.new('L', (700, 124), 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, 699, 123), 18, fill=255); b.paste(pl, (20, 18), mk); bd.text((370, 86), 'Kənd Macərası', font=f2, fill=(255, 244, 220), anchor='mm', stroke_width=5, stroke_fill=(48, 28, 14)); b = b.rotate(-1.5, expand=True, resample=3); im.alpha_composite(b, (126, 388)); im.save(f'{OUT}/../ui/logo.png', optimize=True)
logo()
