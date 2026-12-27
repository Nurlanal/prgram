"""2-ci səviyyə "Bakıya qaçış": bina, tanınan yer, küçə seqmenti, maşın və maneələr -> GLB.
   python baku.py ../game seg 0..12 | yer | masin | mane"""
import sys, json, os
from env import *
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tabela.json')))
TE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ekran.json')))
R0 = 3.95; HP = .15 # səkinin başlanğıcı və hündürlüyü
def pl(side, a, b): return sorted((side * a, side * b))
def flat(s, m, x0, x1, z0, z1, y, scale=3., col=(1, 1, 1), sub=8.): s.quad(m, (x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0), scale=scale, col=col, sub=sub)
def lathe(s, m, c, prof, nu=20, col=(1, 1, 1), uvs=None, a0=0., a1=360.):
    """prof aşağıdan yuxarı (r, y)"""
    q = np.radians(np.linspace(a0, a1, nu + 1)); s.grid(m, np.stack([np.stack([c[0] + r * np.sin(q), np.full(nu + 1, c[1] + y), c[2] + r * np.cos(q)], -1) for r, y in prof]), uvs or (max(1, round(prof[0][0] * 2)), max(1, (prof[-1][1] - prof[0][1]) / 3)), col)
def tab(s, k, c, w, h, yaw=0, back=True):
    c = np.asarray(c, float); R = rotm(0, yaw, 0); p = lambda x, y, z: c + R @ np.array([x, y, z])
    if back: s.box('paint', c - R @ np.array([0, 0, .035]), (w + .06, h + .06, .06), col=W('6c6e72'), rot=(0, yaw, 0), sub=99)
    s.quad('tabela', p(-w / 2, -h / 2, .01), p(w / 2, -h / 2, .01), p(w / 2, h / 2, .01), p(-w / 2, h / 2, .01), uv=T[k], sub=99)
G_ = np.random.default_rng(7)
def cam(s, a, b, c, d, t=1., nu=1, nv=1, lit=None):
    """şüşə: rəng = (gecə işığı təsadüfi, pərdə təsadüfi, növ: 1 köhnə pəncərə, .5 vitrin, 0 göydələn, .25 maşın)"""
    a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]
    for j in range(nv):
        for i in range(nu):
            f = lambda u, v: (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
            s.quad('cam', f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv), uv=(0, 0, 1, 1), sub=999, col=(G_.random() if lit is None else lit, G_.random(), t))
B = lambda s, m, c, z, **k: s.box(m, c, z, k.pop('scale', 3.2), sub=k.pop('sub', 5.), **k)
LS = (1.0, .97, .90) # əhəngdaşı çalarları
def pen(s, x, y, w, h, z=0., style=0, col=(1.06, 1.03, .97)):
    """pəncərə: şüşə + daş haşiyə, sandrik, alt rəf"""
    cam(s, (x - w / 2, y, z + .03), (x + w / 2, y, z + .03), (x + w / 2, y + h, z + .03), (x - w / 2, y + h, z + .03)); f = 'xXyYZ'
    for sg in (-1, 1): B(s, 'plaster', (x + sg * (w / 2 + .09), y + h / 2, z + .06), (.18, h, .16), faces='xXZ', col=col)
    B(s, 'plaster', (x, y - .07, z + .10), (w + .55, .14, .26), faces=f, col=col); B(s, 'plaster', (x, y + h + .10, z + .07), (w + .36, .20, .18), faces=f, col=col)
    if style == 1: B(s, 'plaster', (x, y + h + .34, z + .15), (w + .7, .12, .36), faces=f, col=col)
    if style == 2: # tağlı alın
        q = np.linspace(0, np.pi, 9); s.tube('plaster', [(x + (w / 2 + .1) * np.cos(t), y + h + .2 + .42 * np.sin(t), z + .06) for t in q], .10, 5, col=col, ref=(0, 0, 1)); P = np.array([[(x + w / 2 * np.cos(t), y + h + .18, z + .04) for t in q], [(x + w / 2 * np.cos(t), y + h + .2 + .4 * np.sin(t), z + .04) for t in q]])[:, ::-1]; s.grid('plaster', P, col=col)
def rail(s, a, b, h=.95, n=12, col='26282c', y=0.):
    a, b = np.asarray(a, float), np.asarray(b, float); L = b - a; yaw = np.degrees(np.arctan2(-L[2], L[0])); ln = np.linalg.norm(L); m = (a + b) / 2
    for k, t in ((h, .06), (.10, .04)): s.box('paint', m + [0, k, 0], (ln, t, .05), col=W(col), rot=(0, yaw, 0), sub=99, faces='yYzZ')
    for i in range(n + 1): s.box('paint', a + L * i / n + [0, h / 2, 0], (.025, h, .025), col=W(col), rot=(0, yaw, 0), sub=99, faces='xXzZ')
def eyvan(s, x, y, w, dp=.95, fancy=True):
    B(s, 'plaster', (x, y - .09, dp / 2), (w, .18, dp), faces='xXyYZ')
    for sg in (-1, 1): B(s, 'plaster', (x + sg * (w / 2 - .25), y - .42, dp * .33), (.22, .5, dp * .62), faces='xXyZ'); rail(s, (x + sg * (w / 2 - .05), y, .1), (x + sg * (w / 2 - .05), y, dp - .05), n=3)
    rail(s, (x - w / 2 + .05, y, dp - .05), (x + w / 2 - .05, y, dp - .05), n=round(w * 3.2))
def vitrin(s, x, w, h, k, seed=0):
    """mağaza: vitrin, qapı, lövhə, talvar"""
    fr = W(['2b2320', '1f3a34', '4a2018', '23262c'][seed % 4]); cam(s, (x - w / 2, .55, .05), (x + w / 2 - 1.15, .55, .05), (x + w / 2 - 1.15, h, .05), (x - w / 2, h, .05), .5, lit=.9); cam(s, (x + w / 2 - 1.05, .12, .05), (x + w / 2 - .05, .12, .05), (x + w / 2 - .05, h, .05), (x + w / 2 - 1.05, h, .05), .5, lit=.95)
    for q in (x - w / 2, x + w / 2 - 1.1, x + w / 2): s.box('paint', (q, h / 2, .08), (.10, h, .12), col=fr, sub=99, faces='xXZ')
    s.box('paint', (x - .55, .30, .08), (w - 1.1, .5, .14), col=fr, sub=99, faces='YZ'); s.box('paint', (x, h + .02, .08), (w + .1, .10, .14), col=fr, sub=99, faces='yYZ'); tab(s, k, (x, h + .45, .16), min(w, 4.0), .5)
    if seed % 2 == 0: # zolaqlı parça talvar
        c1, c2 = W(['b3202a', '1f6a4a', '2a4a86', 'c07a1a'][seed // 2 % 4]), W('f2ecdf'); n = 8
        for i in range(n): u0, u1 = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n; c = c1 if i % 2 == 0 else c2; s.quad('paint', (u0, h - .42, 1.05), (u1, h - .42, 1.05), (u1, h + .14, .12), (u0, h + .14, .12), col=c, sub=99); s.quad('paint', (u0, h - .62, 1.06), (u1, h - .62, 1.06), (u1, h - .42, 1.05), (u0, h - .42, 1.05), col=c * .9, sub=99); s.quad('paint', (u1, h - .43, 1.04), (u0, h - .43, 1.04), (u0, h + .13, .11), (u1, h + .13, .11), col=c * .6, sub=99)
def klassik(w, fl, seed, shops, bal=(1,), style=1, d=9., tint=LS):
    """Bakının neft dövrü evi: ağlay divar, karniz, eyvan, birinci mərtəbədə dükanlar"""
    global G_; G_ = np.random.default_rng(seed); s = S(); H0, hf = 4.3, 3.7; H_ = H0 + fl * hf; n = max(3, round(w / 2.75)); bw = (w - 1.2) / n
    B(s, 'aglay', (0, H_ / 2, -d / 2), (w, H_, d), faces='xXZ', col=tint, sub=2.6); flat(s, 'beton', -w / 2, w / 2, -d, 0, H_, col=(.8, .78, .75)); B(s, 'stone', (0, .22, .05), (w + .04, .44, .14), faces='xXYZ', col=(.85, .82, .78))
    for y, h, o in ((H0 - .12, .26, .20), (H_ - .55, .20, .22), (H_ - .30, .34, .50), (H_ + .05, .16, .66)): B(s, 'plaster', (0, y, o / 2), (w + o * .5, h, o), faces='xXyYZ', col=(1.05, 1.02, .95))
    for i in range(1, fl): B(s, 'plaster', (0, H0 + i * hf - .1, .05), (w, .14, .10), faces='yYZ', col=(1.03, 1., .94))
    for i in range(int(w / .7)): s.box('plaster', (-w / 2 + .35 + i * .7, H_ - .50, .30), (.18, .22, .30), 2., sub=99, faces='xXyZ')
    for x in [-w / 2 + .3, w / 2 - .3] + ([0] if n % 2 == 0 else []): B(s, 'plaster', (x, (H0 + H_) / 2 - .2, .08), (.50, H_ - H0 - .6, .16), faces='xXZ', col=(1.03, 1., .94)); B(s, 'plaster', (x, H_ - .85, .11), (.66, .30, .24), faces='xXyYZ')
    for x in (-w / 2 + .5, 0, w / 2 - .5): B(s, 'aglay', (x, H_ + .55, -.25), (.8, .95, .5), faces='xXYZ'); s.grid('plaster', ell((x, H_ + 1.2, -.25), (.24, .28, .24), 10, 6))
    for q in ((-w / 2 + .9, -.45), (.4, w / 2 - .9)): B(s, 'plaster', ((q[0] + q[1]) / 2 if q[0] < 0 else (q[0] + q[1]) / 2, H_ + .90, -.25), (abs(q[1] - q[0]), .14, .30), faces='yYzZ'); [s.box('plaster', (x, H_ + .5, -.25), (.16, .72, .16), 2., sub=99, faces='xXZ') for x in np.arange(min(q) + .3, max(q), .55)]
    for j in range(fl):
        for i in range(n):
            x = -w / 2 + .6 + bw * (i + .5); y = H0 + j * hf + .75; st = [1, 0, 2, 0][(j + style) % 4]; b = i % 3 == 1 and j in bal
            pen(s, x, y - (.55 if b else 0), min(1.25, bw * .5), 2.0 + (.55 if b else 0), style=st)
            if b: eyvan(s, x, y - .62, min(bw * .95, 2.6))
            elif G_.random() < .16: B(s, 'paint', (x + bw * .42, y - .45, .20), (.62, .44, .34), faces='xXyYZ', col=W('dcdcd6'), sub=99); s.tube('paint', [(x + bw * .38, y - .45, .375), (x + bw * .38, y - .45, .38)], [.17, .001], 9, col=W('55585c'), ref=(0, 1, 0))
    m = len(shops); sw = (w - 1.0) / m
    for i, k in enumerate(shops):
        x = -w / 2 + .5 + sw * (i + .5)
        if k == 'q': # giriş qapısı
            q = np.linspace(0, np.pi, 11); s.quad('front', (x - .85, .1, .06), (x + .85, .1, .06), (x + .85, 2.7, .06), (x - .85, 2.7, .06), uv=(.128, .004, .248, .47), sub=99); P = np.array([[(x + .85 * np.cos(t), 2.7, .06) for t in q], [(x + .85 * np.cos(t), 2.7 + .75 * np.sin(t), .06) for t in q]])[:, ::-1]; s.grid('paint', P, col=W('2a2422')); s.tube('plaster', [(x + .98, .1, .06), (x + .98, 1.6, .06)] + [(x + .98 * np.cos(t), 2.7 + .9 * np.sin(t), .06) for t in q] + [(x - .98, 1.6, .06), (x - .98, .1, .06)], .14, 6, ref=(0, 0, 1))
        else: vitrin(s, x, sw - .7, 2.95, k, seed + i)
    return s
def sovet(w, fl, seed, tint=(.92, .88, .78), shops=()):
    """sovet dövrü yaşayış binası: panel, şüşələnmiş lociyalar"""
    global G_; G_ = np.random.default_rng(seed); s = S(); hf = 2.9; H_ = .6 + fl * hf; d = 10.; B(s, 'plaster', (0, H_ / 2, -d / 2), (w, H_, d), faces='xXZ', col=tint, sub=2.8); flat(s, 'beton', -w / 2, w / 2, -d, 0, H_); B(s, 'beton', (0, H_ + .25, .02), (w + .2, .5, .3), faces='xXyYZ'); B(s, 'beton', (0, .3, .03), (w, .6, .12), faces='YZ')
    n = round(w / 2.9); bw = w / n
    for j in range(fl):
        y = .6 + j * hf; B(s, 'beton', (0, y, .02), (w, .08, .07), faces='yYZ', col=(.8, .78, .74))
        for i in range(n):
            x = -w / 2 + bw * (i + .5)
            if i % 3 == 1 and (j or not shops): # lociya
                B(s, 'beton', (x, y + .55, .55), (bw * .92, 1.0, 1.1), faces='xXyYZ', col=[W('c9b18e'), W('9fb0a4'), W('b9a6a0')][int(G_.random() * 3)]); cam(s, (x - bw * .44, y + 1.08, 1.08), (x + bw * .44, y + 1.08, 1.08), (x + bw * .44, y + 2.5, 1.08), (x - bw * .44, y + 2.5, 1.08), 1., 2); [cam(s, (x + sg * bw * .44, y + 1.08, .54 + sg * .54), (x + sg * bw * .44, y + 1.08, .54 - sg * .54), (x + sg * bw * .44, y + 2.5, .54 - sg * .54), (x + sg * bw * .44, y + 2.5, .54 + sg * .54)) for sg in (-1, 1)]; B(s, 'beton', (x, y + 2.55, .55), (bw * .94, .10, 1.14), faces='xXyYZ')
            elif j or not shops:
                cam(s, (x - .7, y + .95, .03), (x + .7, y + .95, .03), (x + .7, y + 2.35, .03), (x - .7, y + 2.35, .03)); s.box('beton', (x, y + .90, .08), (1.6, .08, .18), 2., sub=99, faces='yYZ')
                if G_.random() < .35: s.box('paint', (x + .2, y + .62, .22), (.66, .42, .32), col=W('d9d9d2'), sub=99, faces='xXyYZ')
    for i, k in enumerate(shops): sw = w / len(shops); vitrin(s, -w / 2 + sw * (i + .5), sw - .8, 2.5, k, seed + i)
    return s
def qulle(w, d, H_, seed, r=0.): # şüşə göydələn
    global G_; G_ = np.random.default_rng(seed); s = S(); nv = round(H_ / 3.4); h = w / 2; q = d / 2; nu, nd = round(w / 2.4), round(d / 2.4)
    for a, b, n in (((-h, q), (h, q), nu), ((h, q), (h, -q), nd), ((-h, -q), (-h, q), nd)): cam(s, (a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], H_, b[1]), (a[0], H_, a[1]), 0., n, nv)
    B(s, 'paint', (0, H_ + .6, 0), (w + .3, 1.4, d + .3), col=W('c9cdd2')); [B(s, 'paint', (sx * h, H_ / 2, sz * q), (.5, H_, .5), faces='xXzZ', col=W('d5d8dc')) for sx in (-1, 1) for sz in (-1, 1)]; return s
def palma(seed=0, h=5.2):
    s = S(); g = np.random.default_rng(seed); s.tube('bark', [(0, -.1, 0), (.05, h * .3, 0), (.0, h * .7, .05), (.03, h, 0)], [.30, .22, .19, .21], 9, uvs=(2, 6), col=(.95, .82, .66))
    for i in range(15):
        a = i * 2.4 + g.random() * .4; up = [.9, .45, .05][i % 3] * g.uniform(.8, 1.2); L = g.uniform(2.3, 2.9); D = np.array([math.cos(a), 0, math.sin(a)]); Sx = np.array([-math.sin(a), 0, math.cos(a)]); t = np.linspace(0, 1, 5)[:, None]; C = np.array([.03, h, 0]) + D * L * t + np.array([0, 1., 0]) * (up * L * t - (1.0 + .4 * up) * L * .55 * t ** 2); wd = .42
        s.grid('palma', np.stack([C - Sx * wd, C + [0, .10, 0], C + Sx * wd], 1), col=(1, 1, 1) if i % 3 < 2 else (.8, .74, .58), uvfn=lambda p, C=C: np.stack([np.repeat(np.linspace(.02, .98, 5), 3), np.tile([.05, .5, .95], 5)], -1))
    return s
def fener(h=6.4, arm=1.5, two=False): # küçə fənəri
    s = S(); c = W('30343a'); s.tube('paint', [(0, 0, 0), (0, .5, 0), (0, .55, 0), (0, h, 0)], [.13, .13, .07, .05], 8, col=c)
    for sg in ((1, -1) if two else (1,)): s.tube('paint', [(0, h - .1, 0), (sg * arm * .4, h + .28, 0), (sg * arm, h + .34, 0)], .035, 6, col=c); s.box('paint', (sg * arm, h + .33, 0), (.62, .10, .24), col=c, sub=99); s.box('isiq', (sg * arm, h + .265, 0), (.52, .04, .18), sub=99, faces='xXyzZ')
    s.quad('pool', (-1.6, .02, 3.8), (4.4, .02, 3.8), (4.4, .02, -3.8), (-1.6, .02, -3.8), uv=(0, 0, 1, 1), sub=99); return s
def skamya():
    s = S(); [s.box('planks', (0, .46, -.16 + i * .15), (1.9, .05, .12), 1., sub=99) for i in range(3)]; [s.box('planks', (0, .66 + i * .17, -.29 - i * .03), (1.9, .12, .04), 1., sub=99) for i in range(2)]
    for x in (-.8, .8): s.box('paint', (x, .23, -.02), (.06, .46, .40), col=W('26292e'), sub=99); s.box('paint', (x, .68, -.29), (.06, .5, .05), col=W('26292e'), sub=99)
    return s
def dibcek(seed=0): s = S(); B(s, 'beton', (0, .28, 0), (1.7, .56, .8), sub=99); s.add(bush('flower', seed, 9, .42), (0, .20, 0), 0, .95); return s
def nisan(k, w=2.6, h=1.0, y=2.6, two=False):
    s = S(); [s.tube('metal', [(x, 0, -.08), (x, y + h * .9, -.08)], .045, 7) for x in ((-w * .36, w * .36) if w > 2 else (0,))]; tab(s, k, (0, y + h / 2, 0), w, h); return s
def cinar(): s = S(); s.add(P_('tree_a'), (0, 0, 0), 0, 1.0); B(s, 'beton', (0, .02, 0), (1.5, .06, 1.5), sub=99, col=(.7, .68, .64)); return s
def kol(seed=1): # quru yovşan kolu
    s = S(); g = np.random.default_rng(seed); foliage(s, 'leaf_dark', (0, .28, 0), .42, 6, .85, g, flat=.6)
    for m in s.g: s.g[m][3] = [np.clip(c * [1.3, 1.05, .8], 0, 1) for c in s.g[m][3]]
    return s
def buruq(h=20.): # neft buruğu: şəbəkə qüllə
    s = S(); c = W('6e5a48'); lv = 7; f = lambda y: 2.9 - 2.2 * y / h; cs = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for sx, sz in cs: s.tube('paint', [(sx * f(0), 0, sz * f(0)), (sx * f(h), h, sz * f(h))], .11, 4, col=c)
    for i in range(lv):
        y0, y1 = h * i / lv, h * (i + 1) / lv
        for k in range(4):
            a, b = cs[k], cs[(k + 1) % 4]; p = lambda q, y: (q[0] * f(y), y, q[1] * f(y)); s.tube('paint', [p(a, y1), p(b, y1)], .055, 3, col=c); s.tube('paint', [p(a, y0), p(b, y1)], .042, 3, col=c); s.tube('paint', [p(b, y0), p(a, y1)], .042, 3, col=c)
    B(s, 'planks_grey', (0, .3, 0), (6.4, .6, 6.4)); B(s, 'tin', (0, 1.7, 0), (3.2, 2.4, 3.0)); B(s, 'paint', (0, h + .3, 0), (1.7, .6, 1.7), col=c); return s
def mancanaq(): # "neft atı"
    s = S(); r, k = W('a8442c'), W('2f3236'); B(s, 'beton', (0, .15, 0), (1.6, .3, 5.2))
    for sg in (-1, 1): s.tube('paint', [(sg * .7, .3, .9), (sg * .12, 3.3, .3)], .09, 5, col=r); s.tube('paint', [(sg * .7, .3, -.5), (sg * .12, 3.3, .3)], .09, 5, col=r); s.tube('paint', [(sg * .5, 1.0, -1.9), (sg * .3, 3.15, -1.75)], .06, 5, col=r); s.grid('paint', ell((sg * .52, .95, -2.2), (.12, .62, .8), 12, 7), col=k)
    s.box('paint', (0, 3.45, .1), (.24, .36, 4.4), col=r, rot=(-7, 0, 0), sub=99); q = np.radians(np.linspace(-38, 40, 7)); s.grid('paint', np.stack([np.stack([np.full(7, x), 3.25 + 1.05 * np.sin(q), 1.55 + 1.05 * np.cos(q)], -1) for x in (.18, -.18)]), col=r); [s.grid('paint', np.stack([np.stack([np.full(7, sg * .18), 3.25 + rr * np.sin(q), 1.55 + rr * np.cos(q)], -1) for rr in ((1.05, .5) if sg > 0 else (.5, 1.05))]), col=r) for sg in (-1, 1)]
    s.tube('metal', [(0, .3, 2.62), (0, 3.2, 2.62)], .035, 5); s.tube('metal', [(0, 0, 2.62), (0, .9, 2.62)], .14, 8); B(s, 'paint', (0, .75, -1.6), (.8, .9, 1.3), col=W('4c5560')); return s
def cen(r=5., h=7.): # neft çəni
    s = S(); lathe(s, 'paint', (0, 0, 0), [(r, 0), (r, h * .5), (r, h), (r * .98, h + .1), (.05, h + 1.0)], 28, W('d6d2c6')); [lathe(s, 'paint', (0, 0, 0), [(r + .05, y), (r + .05, y + .12)], 28, W('a89c88')) for y in (h * .33, h * .66)]
    for i in range(14): a = np.radians(20 + i * 6.); s.box('metal', ((r + .4) * np.sin(a), .4 + i * h / 14, (r + .4) * np.cos(a)), (.8, .06, .4), rot=(0, np.degrees(a), 0), sub=99)
    return s
def borular(L=40.): s = S(); [s.tube('paint', [(-L / 2, .55 + .02 * i, i * .55), (0, .55, i * .55), (L / 2, .55 + .02 * i, i * .55)], .19, 8, col=W(['8a5a3c', '9a9488', '7a4a34'][i]), ref=(0, 1, 0), cap0=False, cap1=False) for i in range(3)]; [B(s, 'beton', (x, .17, .55), (.35, .34, 1.9), sub=99) for x in np.arange(-L / 2 + 2.5, L / 2, 5)]; return s
def mehecer(L=40.): # yol kənarı dəmir sipər
    s = S(); q = np.array([(.50, .0), (.56, .06), (.62, .0), (.68, .06), (.74, .0)]); s.grid('metal', np.stack([np.stack([np.linspace(-L / 2, L / 2, 9), np.full(9, y), np.full(9, z)], -1) for y, z in q])); s.grid('metal', np.stack([np.stack([np.linspace(L / 2, -L / 2, 9), np.full(9, y), np.full(9, z - .01)], -1) for y, z in q]))
    [s.box('metal', (x, .36, -.07), (.10, .74, .10), sub=99, faces='xXYzZ') for x in np.arange(-L / 2 + 1, L / 2, 2.5)]; return s
def yanacaq(): # yanacaqdoldurma (uydurma ad)
    s = S(); bl = W('0f6a8a'); flat(s, 'beton', -8, 8, -13, 0, .02, 4.); B(s, 'paint', (0, 5.0, -4.5), (13, .8, 7), col=W('eceff1'), sub=3.); B(s, 'paint', (0, 5.0, -.98), (13.1, .55, .06), col=bl); tab(s, 'yanacaq', (0, 5.0, -.92), 5.0, .62); [B(s, 'paint', (x, 2.3, z), (.35, 4.6, .35), col=W('d4d8da'), faces='xXzZ') for x in (-4.5, 4.5) for z in (-2.6, -6.4)]
    for x in (-3, 3): B(s, 'beton', (x, .1, -4.5), (1.2, .2, 3.4)); [(B(s, 'paint', (x, .95, z), (.6, 1.5, .95), col=W('f2f3f3')), B(s, 'paint', (x, 1.55, z), (.64, .35, .8), col=bl), s.tube('paint', [(x + .33, 1.3, z), (x + .6, .7, z), (x + .34, .5, z)], .03, 5, col=W('1a1a1a'))) for z in (-3.6, -5.4)]
    [s.box('isiq', (x, 4.58, z), (1.4, .05, .5), sub=99) for x in (-3, 3) for z in (-3, -6)]; B(s, 'plaster', (0, 1.7, -11), (9, 3.4, 4), col=(.95, .96, .97)); cam(s, (-4, .4, -8.96), (4, .4, -8.96), (4, 2.6, -8.96), (-4, 2.6, -8.96), .5, 5, 1, .9); B(s, 'paint', (0, 3.4, -11), (9.4, .5, 4.4), col=bl); return s
def kend_evi(seed): # şəhərkənarı birmərtəbəli ev və hasar
    global G_; G_ = np.random.default_rng(seed); s = S(); c = [(.94, .88, .74), (.86, .90, .88), (.95, .84, .74)][seed % 3]; B(s, 'aglay', (0, 1.7, -7), (9, 3.4, 6), col=c); hip(s, 9, 6, 3.4, 1.6, (0, 0, -7)) if False else (B(s, 'tin', (0, 3.75, -5.45), (9.6, .06, 3.6), rot=(22, 0, 0), col=(.8, .62, .55)), B(s, 'tin', (0, 3.75, -8.6), (9.6, .06, 3.6), rot=(-22, 0, 0), col=(.8, .62, .55)))
    [pen(s, x, 1.1, 1.2, 1.4, -4.0) for x in (-3, 0)]; B(s, 'aglay', (0, .95, 0), (12, 1.9, .3), col=(.92, .88, .80)); B(s, 'tin', (3.0, 1.05, .17), (2.8, 2.1, .06), col=(.35, .55, .62), scale=2.); return s
# ================= tanınan yerlər =================
def dere_dairesi(): # Lökbatan dairəsi: halqa yol, yaşıl ada, abidə
    s = S(); q = np.linspace(0, 2 * np.pi, 41); ring = lambda r, y: np.stack([r * np.sin(q), np.full(41, y), r * np.cos(q)], -1); s.grid('paint', np.array([ring(17, .03), ring(10.2, .05)])[::1], col=W('5b5c60')); s.grid('paint', np.array([ring(17.6, .02), ring(17.6, .16), ring(17, .16), ring(17, .02)]), col=W('b8b4aa')); s.grid('paint', np.array([ring(10.3, .04), ring(10.3, .22), ring(9.8, .22)]), col=W('c8c4ba')); s.grid('grass', np.array([ring(9.8, .22), ring(6, .55), ring(.01, .9)]), uvfn=lambda p: p[:, [0, 2]] / 3.)
    for i in range(40): a = i * np.pi / 20; s.box('paint', (13.6 * np.sin(a), .06, 13.6 * np.cos(a)), (.14, .012, 1.0), col=W('e8e6de'), rot=(0, np.degrees(a) + 90, 0), sub=99, faces='Y')
    B(s, 'stone', (0, 1.2, 0), (3.4, 1.0, 3.4)); B(s, 'aglay', (0, 1.9, 0), (2.4, .8, 2.4)); s.add(buruq(8.), (0, 2.2, 0), 45, .55); lathe(s, 'gold', (0, 7.2, 0), [(.05, 0), (.42, .3), (.5, .75), (.28, 1.25), (.02, 1.8)], 14)
    for i in range(10): a = i * .628; s.add(bush('flower', i, 8, .5), (6.6 * np.sin(a), .3, 6.6 * np.cos(a)), i * 40, 1.1)
    s.add(palma(1), (-6.5, .4, 2.2)); s.add(palma(2), (5.6, .4, -4)); s.add(palma(3), (-1, .4, -7)); s.add(fener(7.5, 1.6, True), (0, .4, 7.6)); return s
def vulkan(): # uzaqda palçıq vulkanı
    s = S(); q = np.linspace(0, 2 * np.pi, 45); R_ = []
    for r, y in ((78, -1), (60, 5), (44, 13), (30, 23), (18, 31), (9, 35), (6.5, 34.5), (2, 33)): P = np.stack([r * np.sin(q), np.full(45, y), r * np.cos(q)], -1); P += (np.stack([P[:, 0], 0 * P[:, 1], P[:, 2]], -1) * ((fbm(P, .06, 4) - .5) * .5)[:, None]); P[:, 1] += (fbm(P, .09, 3) - .5) * min(6, r * .2); P[-1] = P[0]; R_.append(P)
    s.grid('quru', np.array(R_), uvfn=lambda p: np.stack([p[:, 0] + p[:, 1] * .5, p[:, 2] - p[:, 1] * .5], -1) / 9., col=lambda p: np.repeat((.72 + .3 * ss(4, 30, p[:, 1]))[:, None], 3, 1) * [.92, .95, 1.0]); return s
def alov(H_=62., w=17., lean=1.): # Alov qüllələri: alov dili formalı şüşə bina
    s = S(); n = 33; q = np.linspace(0, 2 * np.pi, n); R_ = []; ys = np.linspace(0, 1, 27)
    for t in ys:
        k = np.interp(t, [0, .18, .40, .62, .80, .92, 1], [.80, .94, 1., .84, .54, .25, .02]); dx = lean * w * (.02 + .30 * max(0, t - .35) ** 1.6 / .5); sh = 1 + .16 * np.cos(3 * q); R_.append(np.stack([dx + w / 2 * k * sh * np.sin(q), np.full(n, t * H_), w / 2 * .72 * k * sh * np.cos(q)], -1))
    s.grid('alov', np.array(R_), (30, H_ / 2.6), uvfn=None); return s
def alovlar(): s = S(); B(s, 'beton', (0, -13, 0), (62, 34, 40)); s.add(alov(62, 18, 1.), (-17, 4, 6), 20); s.add(alov(54, 17, -1.), (16, 4, 8), -15); s.add(alov(48, 16, .8), (2, 4, -13), 160); return s
def gunbez(s, c, r, col, rib=16, h=1.05):
    q = np.linspace(0, 2 * np.pi, rib * 4 + 1); R_ = [np.stack([c[0] + r * k * (1 + .025 * np.cos(rib * q)) * np.sin(q), np.full(len(q), c[1] + y * r * h), c[2] + r * k * (1 + .025 * np.cos(rib * q)) * np.cos(q)], -1) for k, y in ((1., -.18), (1., 0), (.985, .22), (.92, .46), (.78, .68), (.55, .87), (.28, .98), (.01, 1.04))]; s.grid('paint', np.array(R_), col=col); s.tube('gold', [(c[0], c[1] + r * h, c[2]), (c[0], c[1] + r * h + r * .5, c[2])], [.09, .02], 6)
def minare(s, x, z, H_=30.):
    lathe(s, 'aglay', (x, 0, z), [(1.7, 0), (1.6, 5), (1.35, 5.4), (1.25, H_ * .68)], 14); lathe(s, 'plaster', (x, 0, z), [(1.25, H_ * .66), (1.7, H_ * .69), (2.0, H_ * .70), (2.0, H_ * .735), (1.0, H_ * .735)], 14); lathe(s, 'aglay', (x, 0, z), [(.95, H_ * .735), (.92, H_ * .86), (1.2, H_ * .88), (1.2, H_ * .89)], 12); lathe(s, 'paint', (x, H_ * .89, z), [(1.15, 0), (1.05, .8), (.6, 2.0), (.04, 3.6)], 12, W('3f8a80'))
def mescid(): # Bibiheybət: üç günbəz, iki minarə, tağlı portal
    global G_; G_ = np.random.default_rng(3); s = S(); B(s, 'stone', (0, -6, -8), (44, 16, 32), sub=4.); B(s, 'aglay', (0, 7, -10), (30, 10, 20), sub=3.); B(s, 'aglay', (0, 9, 1), (9.5, 14, 3)); B(s, 'plaster', (0, 12.3, -10), (30.6, .6, 20.6), faces='xXyYzZ')
    q = np.linspace(0, np.pi, 13); arch = lambda x, y, w, h, z, col='2c3a3a': (s.grid('paint', np.array([[(x + w / 2 * np.cos(t), y, z) for t in q], [(x + w / 2 * np.cos(t), y + h + w * .62 * np.sin(t) ** .8, z) for t in q]])[:, ::-1], col=W(col)), s.tube('plaster', [(x + w / 2, y, z)] + [(x + w / 2 * np.cos(t), y + h + w * .62 * np.sin(t) ** .8, z) for t in q] + [(x - w / 2, y, z)], .16, 5, ref=(0, 0, 1)))
    arch(0, 2, 5.4, 6.5, 2.55, '1f5a5c'); [arch(x, 3.4, 2.4, 4.2, .05) for x in (-12.5, -9, 9, 12.5)]; [s.add(_yan(arch), (0, 0, 0)) for _ in ()]
    for x, r in ((-9.5, 4.2), (0, 5.4), (9.5, 4.2)): lathe(s, 'aglay', (x, 12.4, -10), [(r * 1.02, 0), (r * 1.02, 2.4), (r * 1.1, 2.6)], 16); gunbez(s, (x, 15.6, -10), r, W('5fa08c') if x else W('4a9486'))
    minare(s, -17, -2); minare(s, 17, -2); return s
def boyuk_bayraq(): # Bayraq meydanı
    s = S(); lathe(s, 'beton', (0, -3, 0), [(20, 0), (20, 3), (.1, 3.02)], 24); [lathe(s, 'aglay', (0, i * .8, 0), [(13 - i * 2.5, 0), (13 - i * 2.5, .8), (10.6 - i * 2.5, .8)], 8) for i in range(4)]; s.tube('paint', [(0, 3, 0), (0, 40, 0), (0, 78, 0)], [1.1, .8, .45], 14, col=W('e4e6e8')); s.grid('gold', ell((0, 78.6, 0), (.9, .9, .9), 12, 8))
    u, v = np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 11)); P = np.stack([.6 + u * 34, 77 - (1 - v) * 17, 0 * u], -1); s.grid('bayraq', P, uvfn=lambda p: np.stack([(p[:, 0] - .6) / 34, 1 - (p[:, 1] - 60) / 17], -1)); return s
def qiz_qalasi():
    s = S(); q = np.linspace(0, 2 * np.pi, 49); R_ = []; U = []
    ys = np.r_[np.linspace(0, 13, 12), np.arange(13.2, 27.6, .30)]
    for i, y in enumerate(ys): r = 8.25 - .02 * y + (.14 if y > 13.1 and i % 2 else 0); R_.append(np.stack([r * np.sin(q), np.full(49, y), r * np.cos(q)], -1))
    s.grid('aglay', np.array(R_), (13, 9), col=(.80, .74, .66)); flat(s, 'stone', -6, 6, -6, 6, 27.3)
    P = np.array([[(x, y, z) for x, z in ((-1.9, 6.5), (-1.9, 13.5), (-1.2, 14.4), (1.2, 14.4), (1.9, 13.5), (1.9, 6.5))] for y in np.linspace(0, 27.6, 10)]); s.add(_don(P), (0, 0, 0), 55) # dayaq çıxıntısı
    for i in range(26): a = i * 2 * np.pi / 26; s.box('aglay', (7.7 * np.sin(a), 27.9, 7.7 * np.cos(a)), (1.15, 1.1, .8), 3.2, rot=(0, np.degrees(a), 0), sub=99, col=(.82, .76, .68))
    for a, y in ((-30, 9), (-20, 15), (10, 20), (-45, 21), (25, 11)): r = np.radians(a); s.box('paint', (8.2 * np.sin(r), y, 8.2 * np.cos(r)), (.55, 1.5, .4), col=W('1c1814'), rot=(0, a, 0), sub=99)
    lathe(s, 'stone', (0, 0, 0), [(10.5, 0), (10.3, .9), (8.4, 1.0)], 30); return s
def _don(P): t = S(); t.grid('aglay', P, (5, 9), col=(.80, .74, .66)); t.grid('aglay', np.array([P[-1], P[-1] * [0, 1, 1] ]), col=(.8, .74, .66)); return t
def hokumet_evi(): # Hökumət evi: simmetrik, qüllələri və tağ cərgələri
    global G_; G_ = np.random.default_rng(9); s = S(); L = 76
    def blok(x, w, z, d, H_, fl): B(s, 'aglay', (x, H_ / 2, z - d / 2), (w, H_, d), faces='xXYZ', sub=4., col=(1.04, .98, .88)); B(s, 'plaster', (x, H_ + .2, z - d / 2 + .3), (w + 1.0, .7, d + 1), sub=6.); B(s, 'plaster', (x, 6.2, z + .15), (w, .5, .4), faces='yYZ')
    def tag(x, z, w=2.2, h=3.4, y=.6): q = np.linspace(0, np.pi, 9); s.grid('paint', np.array([[(x + w / 2 * np.cos(t), y, z) for t in q], [(x + w / 2 * np.cos(t), y + h + w / 2 * np.sin(t), z) for t in q]])[:, ::-1], col=W('2e2a26')); s.tube('plaster', [(x + w / 2, y, z), (x + w / 2, y + h * .6, z)] + [(x + w / 2 * np.cos(t), y + h + w / 2 * np.sin(t), z) for t in q] + [(x - w / 2, y + h * .6, z), (x - w / 2, y, z)], .15, 5, ref=(0, 0, 1))
    blok(0, L, 0, 16, 21, 5); blok(0, 22, 3, 20, 30, 7)
    for sg in (-1, 1): blok(sg * (L / 2 - 4.5), 10, 3, 19, 28, 6); blok(sg * 17, 9, 1.8, 17, 25, 6)
    for x0, x1, z, f0, f1 in ((-33, -22, .06, 0, 4), (22, 33, .06, 0, 4), (-10, 10, 3.06, 0, 6), (-37.5, -29.5, 3.06, 0, 5), (29.5, 37.5, 3.06, 0, 5), (-20.5, -13.5, 1.86, 0, 5), (13.5, 20.5, 1.86, 0, 5)):
        n = max(2, round((x1 - x0) / 2.9))
        for i in range(n):
            x = x0 + (x1 - x0) * (i + .5) / n; tag(x, z + .03)
            for j in range(f1): y = 7.2 + j * 3.3; cam(s, (x - .65, y, z), (x + .65, y, z), (x + .65, y + 2.1, z), (x - .65, y + 2.1, z)); s.box('plaster', (x, y - .1, z + .1), (1.8, .16, .3), 3., sub=99, faces='yYZ'); s.box('plaster', (x, y + 2.25, z + .08), (1.6, .2, .24), 3., sub=99, faces='yYZ')
    for x, z, y in ((-8, 1, 30.6), (8, 1, 30.6), (-L / 2 + 4.5, 1, 28.6), (L / 2 - 4.5, 1, 28.6)): B(s, 'aglay', (x, y + 2.2, z - 3), (5, 4.4, 5)); [B(s, 'plaster', (x + a * 2.1, y + 6.2, z - 3 + b * 2.1), (.5, 3.6, .5), sub=99) for a in (-1, 1) for b in (-1, 1)]; B(s, 'plaster', (x, y + 8.2, z - 3), (5.4, .6, 5.4)); lathe(s, 'paint', (x, y + 8.5, z - 3), [(2.0, 0), (1.6, .9), (.2, 2.6), (.05, 4)], 10, W('9a8a6a'))
    return s
def qala_divari(L=40.): # İçərişəhər divarı və yarımdairəvi bürcləri
    s = S(); H_ = 7.2; c = (.90, .84, .74); B(s, 'aglay', (0, H_ / 2, -1.2), (L, H_, 2.4), faces='ZY', col=c, sub=3.); mer = lambda x, z, yaw=0, y=H_: (s.box('aglay', (x, y + .55, z), (.95, 1.1, .5), 3.2, rot=(0, yaw, 0), sub=99, col=c), s.tube('aglay', [(x - .25 * math.sin(math.radians(yaw)) , y + 1.1, z - .25 * math.cos(math.radians(yaw))), (x + .25 * math.sin(math.radians(yaw)), y + 1.1, z + .25 * math.cos(math.radians(yaw)))], .47, 8, ref=(0, 1, 0), col=c))
    for x in np.arange(-L / 2 + .8, L / 2, 1.6): mer(x, -.3)
    for x in (-12, 8):
        lathe(s, 'aglay', (x, 0, 0), [(3.3, 0), (3.0, 3), (2.9, H_ + 1.2)], 14, c, a0=-95, a1=95); lathe(s, 'aglay', (x, 0, 0), [(2.9, H_ + 1.2), (.05, H_ + 1.2)], 14, c, a0=-95, a1=95); [mer(x + 2.6 * math.sin(math.radians(a)), 2.6 * math.cos(math.radians(a)), a, H_ + 1.2) for a in (-80, -48, -16, 16, 48, 80)]
    s.box('aglay', (-2, H_ / 2, .15), (5.2, H_ - .6, .5), 3.2, col=c); q = np.linspace(0, np.pi, 13); s.grid('paint', np.array([[(-2 + 1.5 * np.cos(t), 0, .42) for t in q], [(-2 + 1.5 * np.cos(t), 2.6 + 1.9 * np.sin(t), .42) for t in q]])[:, ::-1], col=W('1e1a17')); s.tube('plaster', [(-.5, 0, .42)] + [(-2 + 1.5 * np.cos(t), 2.6 + 1.9 * np.sin(t), .42) for t in q] + [(-3.5, 0, .42)], .15, 6, ref=(0, 0, 1)); return s
def ekr(s, k, x, y, z, w, h, d=.22): # fasad ekranı: tünd çərçivə və şəkil
    s.box('paint', (x, y, z + d / 2), (w + .5, h + .5, d), col=W('3a3d42'), sub=99); s.quad('ekran', (x - w / 2, y - h / 2, z + d + .02), (x + w / 2, y - h / 2, z + d + .02), (x + w / 2, y + h / 2, z + d + .02), (x - w / 2, y + h / 2, z + d + .02), uv=TE[k], sub=99)
def mall(): # 28 Mall: sahibin fotosu əsasında sadələşdirilib. Giriş qülləsi x = 0-da, uzun qanad solda, ikinci qüllə uzaqda; üzü +Z
    global G_; G_ = np.random.default_rng(28); s = S(); D = 18; c = W('8f9498'); dk = W('33373c'); st = (1.32, 1.08, .80)
    def cap(x, y, w, d, z): B(s, 'beton', (x, y + .3, z), (w + 1.2, .6, d + 1.2), sub=6., col=(1.02, 1., .95)); B(s, 'beton', (x, y + 2.4, z - .6), (w * .70, 3.8, d * .70), sub=5.); B(s, 'beton', (x, y + 4.5, z - .6), (w * .70 + 1.4, .45, d * .70 + 1.4), sub=6.); s.tube('metal', [(x - w * .2, y + 4.6, z), (x - w * .2, y + 9, z)], .05, 5)
    # giriş qülləsi: 20 m enində, ortada 9 x 5.6 m keçid
    for sg in (-1, 1): B(s, 'seki', (sg * 7.25, 2.8, -D / 2), (5.5, 5.6, D), faces='xXzZ', sub=3., col=st)
    B(s, 'seki', (0, 14.4, -D / 2), (20, 17.6, D), faces='xXyZ', sub=3., col=st); cap(0, 23.2, 20, D, -D / 2)
    [B(s, 'plaster', (0, y, .06), (20.2, .10, .14), sub=99, col=(.82, .78, .70)) for y in (7.2, 21.6)]
    B(s, 'plaster', (0, 14.4, .1), (13.4, 14.2, .3), sub=99, col=(.80, .80, .78)); s.quad('ekran', (-6.3, 7.7, .27), (6.3, 7.7, .27), (6.3, 21.1, .27), (-6.3, 21.1, .27), uv=TE['panel'], sub=99)
    B(s, 'paint', (0, 6.15, 1.9), (14.5, .16, 4.0), col=W('6f8580'), sub=4.); B(s, 'paint', (0, 6.15, 3.9), (14.6, .34, .12), col=dk, sub=99); [s.box('paint', (x, 6.0, 1.9), (.10, .22, 3.9), col=dk, sub=99) for x in np.linspace(-7, 7, 8)]; [s.tube('metal', [(x, 6.2, 3.7), (x, 9.0, .2)], .04, 5) for x in (-6.6, -2.2, 2.2, 6.6)]
    s.box('paint', (0, 5.62, 4.02), (5.4, 1.0, .10), col=dk, sub=99); s.quad('ekran', (-2.5, 5.17, 4.09), (2.5, 5.17, 4.09), (2.5, 6.07, 4.09), (-2.5, 6.07, 4.09), uv=TE['ad'], sub=99)
    # içəri: işıqlı zal, mağazalar, eskalator
    s.box('seki', (0, .0, -8.5), (9, .08, 18), 3., faces='Y', sub=3., col=(1.25, 1.22, 1.15)); s.box('plaster', (0, 5.55, -9), (9, .1, 18), 4., faces='y', sub=4.); [s.box('isiq2', (x, 5.46, z), (.35, .06, 3.2), sub=99) for x in (-2.6, 2.6) for z in (-1.2, -6, -10.5, -15)]
    cam(s, (-4.5, .1, -D + .3), (4.5, .1, -D + .3), (4.5, 5.5, -D + .3), (-4.5, 5.5, -D + .3), .5, 3, 2, .95); tab(s, 'm6', (-1.6, 3.0, -D + .36), 3.6, .6, 0, False)
    for sg in (-1, 1):
        p, r = (4.42 * sg, -4.0), (4.42 * sg, -16.5); a, b = (r, p) if sg < 0 else (p, r); a, b = (a, b) if sg < 0 else (b, a)
        for i, k in enumerate(('m6', 'm4', 'm8') if sg < 0 else ('m5', 'm3', 'm9')):
            z0 = -4.2 - i * 4.2; z1 = z0 - 3.7; u, v = ((z1, z0) if sg > 0 else (z0, z1)); xw = sg * 4.40; q = [(xw, .2, v), (xw, .2, u), (xw, 3.6, u), (xw, 3.6, v)] if sg > 0 else [(xw, .2, v), (xw, .2, u), (xw, 3.6, u), (xw, 3.6, v)]; cam(s, *q, .5, 2, 1, .95); tab(s, k, (sg * 4.34, 4.2, (z0 + z1) / 2), 3.4, .62, -90 * sg, False)
    for i in range(14): s.box('gloss', (1.7, .15 + i * .30, -10.5 - i * .45), (1.5, .30, .47), sub=99, faces='YZ', col=(.62, .64, .67)); s.box('isiq2', (1.7, .28 + i * .30, -10.26 - i * .45), (1.4, .025, .02), sub=99, faces='Z')
    [s.box('gloss', (x, 2.45, -13.4), (.08, .8, 7.6), col=(.80, .86, .90), rot=(33.7, 0, 0), sub=99) for x in (.9, 2.5)]
    # qapı çərçivəsi: sürüşən iki tay ayrıca modeldir (y_qapi)
    [s.box('paint', (x, 2.0, -2.4), (.16, 4.0, .22), col=dk, sub=99) for x in (-4.42, -2.05, 2.05, 4.42)]; s.box('paint', (0, 4.05, -2.4), (9, .22, .3), col=dk, sub=99); [cam(s, (x - 1.1, .08, -2.4), (x + 1.1, .08, -2.4), (x + 1.1, 3.95, -2.4), (x - 1.1, 3.95, -2.4), .5, 1, 1, .95) for x in (-3.24, 3.24)]; cam(s, (-4.45, 4.16, -2.4), (4.45, 4.16, -2.4), (4.45, 5.5, -2.4), (-4.45, 5.5, -2.4), .5, 4, 1, .9)
    # uzun qanad: səkkiz ekran, pilyastrlar, pəncərələr, dirəkli eyvan
    x0, x1 = -58., -10.; H_ = 14.; B(s, 'seki', ((x0 + x1) / 2, H_ / 2, -D / 2 - .8), (x1 - x0, H_, D - 1.6), faces='YZ', sub=4., col=st)
    n = 8; w = (x1 - x0) / n
    for i in range(n):
        x = x1 - w * (i + .5); ekr(s, 'e%d' % (i % 4), x, 5.6, -.8, 3.3, 8.8)
        if i < 2 or i == n - 1: pen(s, x, 11.0, 2.8, 2.0, -.79, 2)
    for i in range(n + 1): B(s, 'seki', (x1 - w * i, 5.6, -.45), (1.15, 11.2, 1.0), sub=4., faces='xXYZ', col=(1.42, 1.18, .90))
    B(s, 'plaster', ((x0 + x1) / 2, .35, -.55), (x1 - x0, .7, .6), sub=8., col=(.6, .58, .55)); B(s, 'plaster', ((x0 + x1) / 2, H_ + .2, -8.6), (x1 - x0, .5, D - .4), sub=8.)
    a, b = x1 - w * 7, x1 - w * 2; cx = (a + b) / 2; cam(s, (a, 10.4, -.75), (b, 10.4, -.75), (b, 17.6, -.75), (a, 17.6, -.75), 0., 14, 3, None); B(s, 'seki', (cx, 15.9, -4), (b - a, 3.6, 6), faces='xXYZ', sub=4., col=(.55, .55, .56))
    B(s, 'paint', (cx, 18.3, -2.2), (b - a + 2.4, .8, 8.4), col=W('4a5056'), sub=8.); B(s, 'paint', (cx, 17.85, -2.2), (b - a + 1.6, .12, 7.8), col=W('767d82'), sub=8.)
    for i in range(6): x = a + (b - a) * (i + .5) / 6; [s.tube('paint', [(x, 11.2, -.1), (x + k * 1.2, 17.9, 1.0)], .13, 7, col=W('d5d8da')) for k in (-1, 1)]
    rail(s, (a, 11.2, .0), (b, 11.2, .0), 1.0, 16, '9aa0a6')
    # ikinci qüllə
    B(s, 'seki', (-67, 11.6, -D / 2), (18, 23.2, D), faces='xXYZ', sub=4., col=st); cap(-67, 23.2, 18, D, -D / 2); B(s, 'plaster', (-67, 13.4, .1), (10.5, 14, .3), sub=99, col=(.80, .80, .78)); s.quad('ekran', (-71.8, 7, .27), (-62.2, 7, .27), (-62.2, 19.8, .27), (-71.8, 19.8, .27), uv=TE['panel'], sub=99)
    [s.tube('metal', [(x, 0, 7.5), (x, .9, 7.5)], .07, 8) for x in np.arange(-56, -12, 3.)]; return s
def qapi(): s = S(); cam(s, (-1.0, .08, 0), (1.0, .08, 0), (1.0, 3.92, 0), (-1.0, 3.92, 0), .5, 1, 1, .95); [s.box('paint', (x, 2.0, 0), (.09, 3.95, .10), col=W('33373c'), sub=99) for x in (-1.0, 1.0)]; [s.box('paint', (0, y, 0), (2.0, .09, .10), col=W('33373c'), sub=99) for y in (.09, 1.05, 3.93)]; return s
def lent(): # finiş lenti və qapısı
    s = S(); [(s.tube('paint', [(x, 0, 0), (x, 4.4, 0)], .12, 10, col=W('c8202c')), s.grid('gold', ell((x, 4.55, 0), (.2,) * 3, 10, 7))) for x in (-3.75, 3.75)]; tab(s, 'finis', (0, 3.95, .05), 7.3, .85); tab(s, 'finis', (0, 3.95, -.12), 7.3, .85, 180, False)
    for i in range(26): x = -3.5 + i * .28; s.box('paint', (x, 3.38, 0), (.28, .14, .05), col=W('1a1a1a' if i % 2 else 'f6f6f6'), sub=99)
    return s
def lent2(): s = S(); q = np.linspace(-3.7, 3.7, 15); s.grid('cloth', np.stack([np.stack([q, np.full(15, y) - .05 * np.cos(q * .42), 0 * q], -1) for y in (.98, 1.18)]), col=W('d8202c')); return s
def baki_nisani(): # kənd yolunun sonunda böyük "BAKI" nişanı
    s = S(); [(s.tube('metal', [(x, 0, 0), (x, 5.6, 0)], .11, 9), B(s, 'beton', (x, .15, 0), (.7, .3, .7))) for x in (-4.4, 4.4)]; B(s, 'metal', (0, 5.5, 0), (9.2, .14, .14)); B(s, 'metal', (0, 3.6, 0), (9.2, .14, .14)); tab(s, 'baki', (-1.9, 4.55, .10), 4.6, 1.8); tab(s, 'salyan', (2.4, 4.55, .10), 3.4, 1.33); return s
# ================= maşınlar (üzü +Z) =================
def loft(s, m, secs, col=(1, 1, 1), r=.12, k=3):
    """yumru künclü en kəsiklər (z, yarımen, y0, y1): qapalı gövdə"""
    if len(secs) >= 5: # uzun gövdə: kəsiklər arası hamar əyri
        from scipy.interpolate import PchipInterpolator as Pc
        A = np.array(secs, float); t = np.linspace(0, len(A) - 1, (len(A) - 1) * 3 + 1); secs = Pc(np.arange(len(A)), A)(t); k += 2
    R_ = []
    for z, hw, y0, y1 in secs:
        rr = min(r, hw * .9, (y1 - y0) * .45); P = []
        for cx, cy, a0 in ((hw - rr, y0 + rr, -90), (hw - rr, y1 - rr, 0), (-hw + rr, y1 - rr, 90), (-hw + rr, y0 + rr, 180)): P += [(cx + rr * math.cos(math.radians(a0 + 90 * i / k)), cy + rr * math.sin(math.radians(a0 + 90 * i / k)), z) for i in range(k + 1)]
        R_.append(P + [P[0]])
    c0, c1 = np.array(R_[0]).mean(0), np.array(R_[-1]).mean(0); n = len(R_[0]); e = lambda P, c, f: list(np.array(P) * f + c * (1 - f)); R_ = [e(R_[0], c0, .002), e(R_[0], c0, .93)] + R_ + [e(R_[-1], c1, .93), e(R_[-1], c1, .002)]; h = S.HD; S.HD = (1, 1); s.grid(m, np.array(R_), col=col); S.HD = h
def yancam(s, P, t=.25):
    """yan şüşə: künclər (z, y), hər iki tərəfdə; x = f(y)"""
def teker_s(R=.32, w=.20, rim='b9bdc2'):
    s = S(); h = w / 2; disk(s, 'paint', (0, 0, 0), [(-h * .9, R * .62), (-h, R * .8), (-h * .8, R), (h * .8, R), (h, R * .8), (h * .9, R * .62)], 18, '2a2a2c')
    for sg in (-1, 1): disk(s, 'paint', (0, 0, 0), [(-h * .75, .001), (-h * .85, R * .25), (-h * .55, R * .3), (-h * .6, R * .55), (-h * .92, R * .63)] if sg < 0 else [(h * .92, R * .63), (h * .6, R * .55), (h * .55, R * .3), (h * .85, R * .25), (h * .75, .001)], 14, rim)
    for i in range(5): a = i * 72; r = np.radians(a); [s.box('paint', (sg * h * .72, R * .42 * np.cos(r), R * .42 * np.sin(r)), (.02, R * .34, .05), col=W('6d7176'), rot=(a, 0, 0), sub=99) for sg in (-1, 1)]
    return s
def minik(col, kind='sedan', taxi=None):
    """minik maşını: yumru gövdə, şüşəli salon, dirəklər, faralar"""
    s = S(); c = W(col); dk = W('1d1e21'); tall = kind == 'kab'; h0 = .97 if not tall else 1.04; ht = 1.44 if not tall else 1.78
    loft(s, 'paint', [(-2.10, .70, .44, .80), (-2.02, .80, .34, h0 - .03), (-1.35, .855, .28, h0 + .02), (0, .87, .26, h0), (1.05, .855, .28, h0 - .05), (1.75, .82, .32, .84), (2.08, .72, .40, .72)], c, .13)
    zf0, zf1, zb1, zb0 = (1.02, .30, -.95, -1.62) if not tall else (1.05, .52, -1.35, -1.75); zs = [zb0, zb1, zf1, zf0]; hx = lambda y: .77 - (y - h0) * .24
    P = np.array([[(sg * hx(y), y, z) for sg, y, z in ((1, h0 - .06, zf0), (1, ht, zf1), (1, ht, zb1), (1, h0 - .06, zb0))], [(sg * hx(y), y, z) for sg, y, z in ((-1, h0 - .06, zf0), (-1, ht, zf1), (-1, ht, zb1), (-1, h0 - .06, zb0))]])
    g = (.0, .5, .25); s.quad('cam', P[1][0], P[0][0], P[0][1], P[1][1], uv=(0, 0, 1, 1), sub=99, col=g); s.quad('cam', P[0][3], P[1][3], P[1][2], P[0][2], uv=(0, 0, 1, 1), sub=99, col=g); s.quad('cam', P[0][0], P[0][3], P[0][2], P[0][1], uv=(0, 0, 1, 1), sub=99, col=g); s.quad('cam', P[1][3], P[1][0], P[1][1], P[1][2], uv=(0, 0, 1, 1), sub=99, col=g)
    loft(s, 'paint', [(zb1 - .10, hx(ht) - .05, ht - .05, ht + .01), (zb1 + .15, hx(ht) + .01, ht - .04, ht + .045), (zf1 - .15, hx(ht) + .01, ht - .04, ht + .045), (zf1 + .10, hx(ht) - .05, ht - .05, ht + .01)], c, .04)
    for sg in (-1, 1):
        for a, b in (((zf0, h0 - .06), (zf1, ht)), ((zb0, h0 - .06), (zb1, ht)), ((-.35, h0 - .04), (-.38, ht))): s.tube('paint', [(sg * (hx(a[1]) + .004), a[1], a[0]), (sg * (hx(b[1]) + .004), b[1], b[0])], .034, 5, col=c)
        s.grid('fara', ell((sg * .58, .70, 2.0), (.15, .085, .07), 10, 6)); s.grid('paint', ell((sg * .62, .82, -2.04), (.13, .08, .06), 9, 6), col=W('c4161c')); s.box('paint', (sg * .90, h0 + .06, .72), (.16, .12, .09), col=c, sub=99)
        for z in (-.38, .52): s.box('paint', (sg * .872, .66, z), (.012, .50, .014), col=c * .35, sub=99)
        for z in (-.62, .28): s.box('paint', (sg * .882, .84, z), (.02, .03, .15), col=W('c9ccd0'), sub=99)
        for z in WZ: q = np.linspace(-.2, np.pi + .2, 13); s.grid('paint', np.stack([np.stack([np.full(13, sg * x), .33 + r * np.sin(q), z + r * np.cos(q)], -1) for x, r in ((.862, .41), (.866, .30))][::-sg]), col=dk)
    s.box('paint', (0, .44, 2.06), (1.42, .16, .12), col=c * .55 if not tall else dk, sub=99); s.box('paint', (0, .66, 2.075), (.80, .14, .04), col=dk, sub=99); [s.box('paint', (0, .62 + i * .04, 2.10), (.78, .012, .02), col=W('b8bcc0'), sub=99) for i in range(3)]; s.box('paint', (0, .44, -2.08), (1.42, .18, .10), col=c * .55, sub=99); s.box('paint', (0, .45, 2.13), (.52, .11, .01), col=W('f4f4f0'), sub=99); s.box('paint', (0, .60, -2.115), (.52, .11, .01), col=W('f4f4f0'), sub=99); s.box('paint', (0, .28, 0), (1.5, .10, 3.6), col=dk, sub=99)
    if taxi: s.box('paint', (0, ht + .12, -.2), (.72, .17, .24), col=W('f5d020'), sub=99); tab(s, 'taksi', (0, ht + .12, -.07), .66, .15, 0, False); tab(s, 'taksi', (0, ht + .12, -.33), .66, .15, 180, False)
    return s
WZ = (1.32, -1.28)
def avtobus():
    s = S(); c = W('b81f2a'); g = (.95, .5, .5); L = 3.7; loft(s, 'paint', [(-L, .95, .42, 2.80), (-L + .1, 1.0, .34, 2.90), (0, 1.0, .32, 2.92), (L - .12, 1.0, .34, 2.90), (L, .94, .42, 2.78)], c, .16); s.box('paint', (0, 1.02, 0), (2.02, .10, 7.1), col=W('f1ede2'), sub=99); s.box('paint', (0, 3.0, -1.2), (1.3, .22, 2.6), col=W('d9d5ca'), sub=99)
    cam(s, (-.88, 1.05, L + .015), (.88, 1.05, L + .015), (.84, 2.30, L + .005), (-.84, 2.30, L + .005), .25); tab(s, 'marş', (0, 2.56, L + .01), 1.3, .32, 0, False)
    for sg in (-1, 1):
        for i in range(6): z0 = -3.3 + i * 1.1; a, b = (z0 + 1.0, z0) if sg > 0 else (z0, z0 + 1.0); cam(s, (sg * 1.006, 1.25, a), (sg * 1.006, 1.25, b), (sg * 1.006, 2.45, b), (sg * 1.006, 2.45, a), .5, lit=.95)
        s.grid('fara', ell((sg * .70, .78, L - .02), (.15, .10, .06), 10, 6)); s.box('paint', (sg * 1.12, 2.0, L - .1), (.12, .34, .06), col=W('1c1c1e'), sub=99); s.grid('paint', ell((sg * .8, .9, -L), (.10, .16, .04), 8, 6), col=W('d01a20'))
        for z in (2.35, -2.2): q = np.linspace(-.1, np.pi + .1, 13); s.grid('paint', np.stack([np.stack([np.full(13, sg * x), .46 + r * np.sin(q), z + r * np.cos(q)], -1) for x, r in ((1.003, .58), (1.006, .4))][::-sg]), col=W('1b1b1d'))
    s.box('paint', (0, .48, L), (1.8, .22, .10), col=W('26262a'), sub=99); s.box('paint', (0, .52, L + .06), (.55, .12, .01), col=W('f4f4f0'), sub=99); cam(s, (.8, 1.5, -L - .01), (-.8, 1.5, -L - .01), (-.8, 2.3, -L - .01), (.8, 2.3, -L - .01), .5, lit=.9); s.box('paint', (0, .36, 0), (1.7, .12, 6.8), col=W('1b1b1d'), sub=99); return s
def marsrut():
    s = S(); c = W('ece9df'); loft(s, 'paint', [(-2.4, .86, .40, 2.10), (-2.3, .92, .32, 2.22), (.9, .92, .30, 2.24), (1.35, .90, .30, 1.95), (1.80, .88, .32, 1.28), (2.35, .82, .36, 1.05), (2.46, .72, .42, .90)], c, .14); s.box('paint', (0, .82, -.3), (1.86, .12, 3.9), col=W('c8861e'), sub=99)
    cam(s, (-.76, 1.30, 1.83), (.76, 1.30, 1.83), (.72, 1.98, 1.36), (-.72, 1.98, 1.36), .25); tab(s, 'mars2', (0, 1.44, 1.80), .8, .20, 0, False)
    for sg in (-1, 1):
        for z0, z1 in ((.55, 1.25), (-.45, .45), (-1.35, -.55), (-2.15, -1.45)): a, b = (z1, z0) if sg > 0 else (z0, z1); cam(s, (sg * .928, 1.22, a), (sg * .928, 1.22, b), (sg * .925, 1.86, b), (sg * .925, 1.86, a), .5, lit=.9)
        s.grid('fara', ell((sg * .62, .80, 2.40), (.14, .10, .07), 10, 6)); s.box('paint', (sg * 1.03, 1.35, 1.45), (.14, .24, .07), col=W('1c1c1e'), sub=99); s.grid('paint', ell((sg * .78, 1.0, -2.40), (.07, .16, .04), 8, 6), col=W('d01a20'))
        for z in (1.62, -1.5): q = np.linspace(-.1, np.pi + .1, 13); s.grid('paint', np.stack([np.stack([np.full(13, sg * x), .36 + r * np.sin(q), z + r * np.cos(q)], -1) for x, r in ((.923, .46), (.926, .32))][::-sg]), col=W('1b1b1d'))
    s.box('paint', (0, .46, 2.44), (1.5, .20, .10), col=W('3a3b3f'), sub=99); s.box('paint', (0, .72, 2.47), (.7, .12, .02), col=W('26262a'), sub=99); s.box('paint', (0, .47, 2.50), (.52, .11, .01), col=W('ffffff'), sub=99); cam(s, (.7, 1.3, -2.415), (-.7, 1.3, -2.415), (-.7, 1.85, -2.40), (.7, 1.85, -2.40), .5, lit=.9); return s
def yuk(): # yük maşını, arxasında meyvə yeşikləri
    s = S(); c = W('2f6f9a'); loft(s, 'paint', [(1.25, .92, .60, 2.22), (1.35, .97, .52, 2.32), (2.55, .97, .52, 2.30), (2.95, .93, .56, 1.42), (3.05, .88, .62, 1.30)], c, .12); cam(s, (-.82, 1.42, 2.99), (.82, 1.42, 2.99), (.80, 2.12, 2.66), (-.80, 2.12, 2.66), .25)
    for sg in (-1, 1): a, b = (2.55, 1.6) if sg > 0 else (1.6, 2.55); cam(s, (sg * .976, 1.42, a), (sg * .976, 1.42, b), (sg * .976, 2.08, b), (sg * .976, 2.08, a), .25); s.grid('fara', ell((sg * .66, .92, 3.04), (.13, .13, .06), 10, 6)); s.box('paint', (sg * 1.05, 1.75, 2.75), (.12, .34, .06), col=W('1c1c1e'), sub=99); s.box('planks', (sg * .98, 1.32, -.95), (.06, .52, 4.1), 1.4, sub=2.); s.box('paint', (sg * .8, .85, -2.98), (.24, .12, .04), col=W('d01a20'), sub=99)
    s.box('planks', (0, 1.04, -.95), (2.0, .10, 4.1), 1.4, sub=2.); [s.box('planks', (0, 1.32, z), (1.96, .52, .06), 1.4) for z in (1.1, -2.98)]; s.box('paint', (0, .72, -.3), (.8, .24, 5.6), col=W('24262a'), sub=99); s.box('paint', (0, .62, 3.06), (1.9, .22, .12), col=W('d9dbdd'), sub=99); [s.box('paint', (0, 1.0 + i * .07, 3.06), (.8, .03, .03), col=W('d9dbdd'), sub=99) for i in range(4)]; g = np.random.default_rng(4)
    for i in range(8): x, z = -.48 + .96 * (i % 2), .7 - (i // 2) * .95; s.box('planks', (x, 1.42, z), (.88, .62, .85), .8, sub=99, faces='xXzZ'); C = W(['c8372d', 'e08a28', '6b9a30', 'd8b83a'][(i * 3) % 4]); [s.grid('paint', ell((x - .28 + .19 * (k % 4), 1.74 + g.random() * .05, z - .28 + .19 * (k // 4)), (.105,) * 3, 6, 4), col=C * g.uniform(.8, 1.15)) for k in range(16)]
    return s
def moped():
    s = S(); c = W('1e7a48'); dk = W('232428'); loft(s, 'paint', [(-.72, .10, .48, .66), (-.60, .15, .40, .74), (-.1, .16, .34, .72), (.10, .14, .26, .42), (.32, .15, .26, .40)], c, .06); loft(s, 'paint', [(.30, .16, .28, .50), (.36, .20, .30, 1.0), (.46, .17, .34, 1.02)], c, .06); s.box('paint', (0, .775, -.38), (.28, .08, .66), col=dk, sub=99); s.tube('paint', [(0, .30, .62), (0, .95, .42)], .032, 7, col=W('b8bcc0')); s.tube('paint', [(-.32, 1.06, .32), (0, 1.02, .40), (.32, 1.06, .32)], .02, 6, col=dk, ref=(0, 1, 0)); s.grid('fara', ell((0, .93, .50), (.10, .10, .06), 10, 7)); s.grid('paint', ell((0, .30, .64), (.075, .16, .26), 10, 6), col=c)
    B(s, 'paint', (0, 1.06, -.92), (.52, .50, .46), col=c, sub=99); tab(s, 'yem', (0, 1.06, -1.16), .48, .16, 180, False); [tab(s, 'yem', (sg * .265, 1.10, -.92), .42, .14, 90 * sg, False) for sg in (-1, 1)]; return s
# ================= maneələr =================
def zol(s, c, z, n, c1='d8202c', c2='f4f2ec', ax=0, faces='xXyYzZ'):
    """qırmızı-ağ zolaqlı tir"""
    c = np.array(c, float); L = z[ax]
    for i in range(n): p = c.copy(); p[ax] += -L / 2 + L * (i + .5) / n; q = list(z); q[ax] = L / n; s.box('paint', p, q, col=W(c1 if i % 2 == 0 else c2), sub=99, faces=faces)
def konus():
    s = S(); 
    for x in (-.62, 0, .62): s.box('paint', (x, .025, 0), (.42, .05, .42), col=W('d8521c'), sub=99); [s.tube('paint', [(x, a, 0), (x, b, 0)], [ra, rb], 14, col=W(c), cap0=False) for a, b, ra, rb, c in ((.05, .25, .165, .125, 'f0641e'), (.25, .40, .125, .095, 'f6f4ee'), (.40, .55, .095, .065, 'f0641e'), (.55, .62, .065, .05, 'f6f4ee'), (.62, .74, .05, .028, 'f0641e'))]
    return s
def blok():
    s = S(); pr = [(-.30, 0), (-.30, .10), (-.17, .34), (-.11, .80), (.11, .80), (.17, .34), (.30, .10), (.30, 0)]; s.grid('beton', np.array([[(x, y, z) for z, y in pr] for x in (-.95, 0, .95)]), (1, 1.2)); [s.grid('beton', np.array([[(sg * .95, y, z) for z, y in pr], [(sg * .95, .3, 0)] * 8])[::-sg]) for sg in (-1, 1)]
    for i in range(6): x = -.79 + i * .316; s.box('paint', (x, .60, .145), (.316, .17, .012), col=W('d8202c' if i % 2 == 0 else 'f4f2ec'), rot=(-7, 0, 0), sub=99, faces='Z')
    return s
def cuxur(): # təmir çuxuru: torpaq topası, taxta sipər
    s = S(); s.quad('paint', (-.98, .012, .55), (.98, .012, .55), (.98, .012, -.55), (-.98, .012, -.55), col=W('17130f'), sub=99); g = np.random.default_rng(3); q = np.linspace(0, 2 * np.pi, 27); R_ = []
    for r, y in ((1.12, 0), (1.05, .13), (.95, .17), (.84, .03)): P = np.stack([r * np.cos(-q), np.full(27, y), r * .62 * np.sin(-q)], -1); P[:, 1] += (fbm(P, 5, 3) - .4) * .14 * (y > .05); P[-1] = P[0]; R_.append(P)
    s.grid('quru', np.array(R_), uvfn=lambda p: p[:, [0, 2]] / 1.2, col=(.8, .7, .6)); zol(s, (0, .56, -.05), (1.9, .16, .04), 8, 'f0a818', '1c1a18'); [s.box('planks', (x, .30, -.05), (.08, .62, .06), 1., sub=99) for x in (-.85, .85)]; return s
def yesik():
    s = S(); g = np.random.default_rng(6)
    for cx, cy, cz, c in ((-.47, .19, 0, 'c8372d'), (.47, .19, .02, 'e08a28'), (0, .55, 0, '6b9a30')):
        for y in (-.10, .03): s.box('planks', (cx, cy + y, cz + .27), (.88, .10, .03), .8, sub=99); s.box('planks', (cx, cy + y, cz - .27), (.88, .10, .03), .8, sub=99); [s.box('planks', (cx + sg * .43, cy + y, cz), (.03, .10, .54), .8, sub=99) for sg in (-1, 1)]
        s.box('planks', (cx, cy - .16, cz), (.86, .03, .54), .8, sub=99); [s.grid('paint', ell((cx + (q % 5 - 2) * .165, cy + .06 + g.random() * .05, cz + (q // 5 - 1) * .165), (.09,) * 3, 9, 6), col=W(c) * g.uniform(.75, 1.2)) for q in range(15)]
    return s
def slaqbaum():
    s = S(); zol(s, (0, 1.20, 0), (7.3, .14, .09), 16); [s.quad('paint', (x, .99, .02), (x + .5, .99, .02), (x + .5, 1.13, .02), (x, 1.13, .02), col=W('d8202c'), sub=99) for x in ()]; B(s, 'paint', (-3.9, .65, 0), (.42, 1.3, .42), col=W('e8a11c'), sub=99); B(s, 'paint', (-4.3, 1.20, 0), (.5, .30, .30), col=W('3a3c40'), sub=99); s.tube('paint', [(3.75, 0, 0), (3.75, 1.14, 0)], .06, 8, col=W('3a3c40')); [s.grid('fara', ell((x, 1.33, 0), (.07,) * 3, 8, 6)) for x in (-1.6, 1.6)]; return s
def temir_nisan():
    s = S(); tab(s, 'temir', (0, 1.62, .06), 4.6, .98); tab(s, 'temir', (0, 1.62, -.12), 4.6, .98, 180, False); zol(s, (0, 1.13, 0), (7.2, .12, .10), 18, 'f0a818', '1c1a18'); zol(s, (0, 2.18, 0), (7.2, .12, .10), 18, 'f0a818', '1c1a18')
    for x in (-3.65, 3.65): s.tube('metal', [(x, 0, 0), (x, 2.3, 0)], .06, 8); s.box('metal', (x, .04, 0), (.12, .08, 1.2), sub=99); s.grid('fara', ell((x, 2.4, 0), (.09,) * 3, 9, 6))
    return s
def banner():
    s = S(); [s.tube('metal', [(x, 0, 0), (x, 2.7, 0)], .05, 8) for x in (-3.75, 3.75)]; s.tube('paint', [(-3.75, 2.45, 0), (3.75, 2.45, 0)], .012, 4, col=W('222222'), ref=(0, 1, 0)); u = np.linspace(-1, 1, 21)
    for sg in (1,): x = u * 3.5 * sg; s.grid('tabela', np.stack([np.stack([x, y - .10 * (1 - u ** 2), .07 * np.sin(u * 9) * (2.4 - y)], -1) for y in (1.28, 1.8, 2.4)]), uvfn=lambda p, sg=sg: np.stack([T['banner'][0] + (T['banner'][2] - T['banner'][0]) * (p[:, 0] * sg / 7 + .5), T['banner'][3] - (T['banner'][3] - T['banner'][1]) * np.repeat([0, .46, 1], 21)], -1))
    return s
def makara(): # böyük kabel çarxı
    s = S(); 
    for x in (-.62, .62): disk(s, 'planks', (x, .85, 0), [(-.05, .001), (-.05, .85), (.05, .85), (.05, .001)], 24, 'ffffff'); disk(s, 'metal', (x, .85, 0), [(-.07, .001), (-.07, .16), (.07, .16), (.07, .001)], 10, '808080')
    disk(s, 'paint', (0, .85, 0), [(-.57, .50)] + [(-.57 + .038 * i, .53 + .02 * (i % 2)) for i in range(31)] + [(.57, .50)], 22, '26282c'); [s.box('planks', (0, .08, z), (1.5, .14, .12), 1., sub=99) for z in (-.42, .42)]; return s
# ================= küçə seqmentləri =================
def seki(s, side, x1, m='seki'): x = pl(side, R0, x1); flat(s, m, x[0], x[1], -20, 20, HP, 3.); B(s, 'beton', (side * (R0 - .10), .06, 0), (.22, .24, 40), sub=10., col=(1.05, 1.03, .98)); xx = pl(side, 3.3, R0); flat(s, 'beton', xx[0], xx[1], -20, 20, -.02, col=(.6, .6, .6))
def quru_yer(s, side, amp=1., x1=58., x0=3.3, seed=0, m='quru'):
    xs = np.array([x0, 5, 8, 12, 17, 23, 30, 38, 48, 58]); xs = xs[xs <= x1] * side; zs = np.linspace(-20, 20, 15); X, Z = np.meshgrid(xs if side > 0 else xs[::-1], zs); a = np.abs(X); p = np.stack([np.cos(Z / 40 * 2 * np.pi) * 6 + seed, np.sin(Z / 40 * 2 * np.pi) * 6, X * .10], -1); Y = ss(9, 46, a) * (2.5 + 9 * fbm(p, .45, 2)) * amp + ss(5, 12, a) * .25 - .03; s.grid(m, np.stack([X, Y, Z], -1)[::-1], col=lambda p: np.repeat((.82 + .3 * noise(p, .3))[:, None], 3, 1), uvfn=lambda p: p[:, [0, 2]] / 5.)
    return lambda x, z: float(np.interp(abs(x), np.abs(xs), Y[np.argmin(np.abs(zs - z))] if side > 0 else Y[np.argmin(np.abs(zs - z))][::-1]))
def deniz(s, side, x0, y=-1.1, x1=150.):
    xs = np.array([x0, x0 + 6, x0 + 14, x0 + 26, x0 + 45, x0 + 80, x1]); X, Z = np.meshgrid(xs * side if side > 0 else xs[::-1] * side, np.linspace(20, -20, 9)); s.grid('deniz', np.stack([X, np.full(X.shape, y), Z], -1), uvfn=lambda p: np.stack([(np.abs(p[:, 0]) - x0) / 40, p[:, 2] / 40], -1))
def rih(s, side, x, y0=-2., y1=.3): B(s, 'beton', (side * x, (y0 + y1) / 2, 0), (.6, y1 - y0, 40), sub=8.)
def seg(i):
    global G_; G_ = np.random.default_rng(500 + i); g = np.random.default_rng(700 + i); out = []
    for side in (-1, 1) if i < 13 else (-1,):
        s = S(); yw = 90 if side < 0 else -90; at = lambda o, x, z, y=0., dy=0, sc=1.: s.add(o, (side * x, y, z), yw + dy, sc); lamp = lambda zs, x=4.35, **k: [at(fener(**k), x, z, HP) for z in zs]; car = lambda z, c, x=5.15, y=HP, dy=0: s.add(_park(c), (side * x, y, z), dy + (180 if side > 0 else 0))
        def kollar(h, n=12, x0=5): [s.add(kol(k % 3), (side * (x := g.uniform(x0, 24)), h(x, z := g.uniform(-19, 19)) - .05, z), g.uniform(0, 360), g.uniform(.7, 1.5)) for k in range(n)]
        if i == 0: # Lökbatan: yanacaqdoldurma, quru təpələr
            h = quru_yer(s, side, .9 if side < 0 else 1.2, seed=i)
            if side < 0: at(yanacaq(), 6.2, -4); at(nisan('dairə', 3.6, 1.4, 2.7), 4.7, 13, 0, 78); kollar(h, 9, 15)
            else: kollar(h, 16); at(P_('pole'), 5.2, -10); at(P_('pole'), 5.2, 10); at(kend_evi(1), 16, 2, h(16, 2)); at(nisan('baki', 3.4, 1.35, 2.6), 4.8, 15, 0, 100)
        elif i == 1:
            h = quru_yer(s, side, 1.3, seed=i); kollar(h, 14, 7 if side < 0 else 5)
            if side < 0: at(kend_evi(0), 7.4, -11); at(kend_evi(2), 7.6, 4); at(P_('tree_c'), 9.5, 15, 0, 0, 1.2); lamp((-2,), 4.4)
            else: at(mehecer(), 4.2, 0); at(sovet(17, 4, 11), 24, -4, h(24, -4) - .6); at(P_('tree_c'), 9, 12, .1); lamp((10,), 4.7)
        elif i in (2, 3): # Salyan şosesi: buruqlar, sağda dəniz
            if side < 0:
                h = quru_yer(s, side, .7, seed=i); at(mehecer(), 4.2, 0); at(borular(), 6.4, 0, .05); kollar(h, 8, 9)
                if i == 2: at(buruq(21), 15, -11, h(15, -11)); at(mancanaq(), 11.5, 1, h(11.5, 1), 60); at(buruq(17), 24, 8, h(24, 8)); at(mancanaq(), 13.5, 13, h(13.5, 13), 75)
                else: at(cen(), 16, -9, h(16, -9)); at(cen(4.2, 6), 17, 3.5, h(17, 3.5)); at(mancanaq(), 11, 13, h(11, 13), 80); B(s, 'beton', (-9.2, 1.2, -3), (.25, 2.4, 24))
            else:
                h = quru_yer(s, side, -.05, 23 if i == 2 else 12); at(mehecer(), 4.2, 0); kollar(lambda x, z: 0, 8, 5) if i == 2 else None; x0 = 21 if i == 2 else 11.5; rih(s, side, x0); deniz(s, side, x0); [s.add(P_('rocks_'), (side * (x0 + .8), -.9, z), z * 40, 1.6) for z in np.arange(-18, 20, 5.5)]
                if i == 2: at(buruq(18), 14.5, 6, 0); at(mancanaq(), 11, -11, 0, 70); at(nisan('salyan', 2.6, 1.0, 2.6), 4.9, 16, 0, 75)
                else: B(s, 'planks_grey', (24, .1, -4), (25, .22, 2.4)); [s.tube('bark', [(x, -3, -4 + sz), (x, .9, -4 + sz)], .14, 6) for x in range(13, 37, 4) for sz in (-1.1, 1.1)]; at(buruq(15), 39, -4, 0)
            lamp((0,), 4.7)
        elif i in (4, 5): # Şıx, Bibiheybət: sahil
            if side < 0:
                h = quru_yer(s, side, 1.7, seed=i); at(mehecer(), 4.2, 0); kollar(h, 10, 7)
                if i == 4: at(kend_evi(3), 13, -11, h(13, -11)); at(kend_evi(4), 14, 4, h(14, 4)); at(kend_evi(5), 24, -3, h(24, -3)); at(P_('tree_c'), 9, 14, h(9, 14))
                else: at(mancanaq(), 11.5, -8, h(11.5, -8), 65); at(buruq(17), 19, -12, h(19, -12)); at(borular(), 6.6, 0, .05); at(mancanaq(), 13, 10, h(13, 10), 80); B(s, 'stone', (-9, .8, 14), (.5, 1.7, 11))
            else:
                seki(s, side, 9.5); rih(s, side, 9.6, -2.4, HP); x0 = 9.8
                if i == 4: P = np.array([[(x, y, z) for x, y in ((9.7, -.5), (14, -.75), (20, -1.0), (26, -1.35))] for z in (20, 7, -7, -20)]); s.grid('quru', P, uvfn=lambda p: p[:, [0, 2]] / 4., col=(1.12, 1.06, .92)); deniz(s, side, 19); [(s.tube('paint', [(x, -.8, z), (x, 1.5, z)], .035, 6, col=W('e8e4da')), lathe(s, 'paint', (x, 1.35, z), [(1.3, 0), (.7, .42), (.03, .62)], 8, W(c)), lathe(s, 'paint', (x, 1.34, z), [(.03, .60), (1.28, 0)], 8, W(c) * .6), B(s, 'planks', (x + 1.1, -.35, z), (1.7, .10, .6), sub=99)) for x, z, c in ((14, -14, 'd8452c'), (15.5, -6, '2f7fae'), (14, 3, 'e8b13a'), (15.6, 11, 'd8452c'))]; at(nisan('six', 2.4, .94, 2.5), 4.7, 15, HP, 75)
                else: deniz(s, side, x0); [s.add(P_('rocks_'), (side * 10.8, -.9, z), z * 40, 1.5) for z in np.arange(-18, 20, 4.5)]
                [at(palma(k + i * 3), 7.8, z, HP, k * 50) for k, z in enumerate((-15, -5, 5, 15) if i == 5 else (-12, 8))]; rail(s, (side * 9.4, HP, 20), (side * 9.4, HP, -20), 1.0, 34, '4a5a66'); at(skamya(), 8.7, 0, HP)
            lamp((-10, 10) if side > 0 else (0,), 4.5)
        elif i in (6, 7): # Bayıl
            if side < 0:
                seki(s, side, 9); x = pl(side, 9, 60); flat(s, 'beton', x[0], x[1], -20, 20, .05, col=(.8, .78, .74))
                if i == 6: at(sovet(18, 5, 21, shops=('m8', 'm2', 'm10')), 9, -10.6, HP); at(klassik(15, 2, 22, ('m4', 'q', 'm0'), (1,)), 9, 7.4, HP); at(sovet(20, 8, 23, (.86, .84, .80)), 27, 4, 3.)
                else: at(klassik(19, 3, 24, ('m6', 'm1', 'q', 'm9'), (0, 2)), 9, -10, HP); at(sovet(17, 6, 25, (.90, .86, .80), ('m5', 'm11')), 9, 9.6, HP)
                [at(cinar(), 5.1, z, HP, z * 30, .8) for z in (-15, 1.4, 16)]; car(-8, 'b9bdc4'); car(8.5, '3a4a6a')
            else:
                seki(s, side, 12); rih(s, side, 12.1, -2.4, HP); deniz(s, side, 12.4); rail(s, (side * 11.8, HP, 20), (side * 11.8, HP, -20), 1.0, 34, '39444e')
                [at(P_('tree_c') if (k + i) % 2 else palma(k), 9.6, z, HP, k * 70, 1.) for k, z in enumerate((-16, -8, 0, 8, 16))]; [at(dibcek(k), 7.2, z, HP) for k, z in enumerate((-12, -4, 12))]; at(skamya(), 10.8, -4, HP); at(skamya(), 10.8, 12, HP)
                if i == 6: at(nisan('bayil', 2.4, .94, 2.5), 4.7, 13, HP, 75)
            lamp((-10, 10), 4.5)
        elif i in (8, 9): # Neftçilər prospekti
            if side < 0:
                seki(s, side, 9.5); x = pl(side, 9.5, 60); flat(s, 'seki', x[0], x[1], -20, 20, .10)
                if i == 8: at(klassik(21, 3, 31, ('m3', 'q', 'm7', 'm5'), (1, 2)), 9, -9.4, HP); at(klassik(18, 3, 32, ('m6', 'm8', 'q'), (0, 1), 0, tint=(1.06, .96, .84)), 9, 10.8, HP); at(qulle(16, 14, 44, 33), 36, 6, 0)
                else: at(qala_divari(), 13, 0, .1); x = pl(side, 9.4, 11); [s.add(bush('flower', k, 9, .5), (-10.8, .1, z), k * 60, 1.) for k, z in enumerate(np.arange(-18, 20, 5))]; at(klassik(14, 2, 34, ('m4', 'q', 'm3'), (0,)), 20, -10, .1); at(klassik(16, 2, 35, ('m4', 'q', 'm3'), (1,)), 21, 9, .1)
                [at(cinar(), 5.2, z, HP, z * 40, .85) for z in (-13, 0, 13)]; car(-6.5, 'e6e4de'); car(6, '7a1f24')
            else: # Dənizkənarı Bulvar
                seki(s, side, 16); rih(s, side, 16.1, -2.4, HP); deniz(s, side, 16.4)
                [B(s, 'plaster', (side * 15.7, HP + .45, z), (.18, .9, .18), sub=99) for z in np.arange(-19.5, 20, 1.0)]; B(s, 'plaster', (side * 15.7, HP + .98, 0), (.36, .16, 40), sub=10.); x = pl(side, 6.0, 8.8); flat(s, 'grass', x[0], x[1], -19, 19, HP + .04)
                [at(palma(k + i, 5.6 + .4 * (k % 2)), 7.4, z, HP, k * 50) for k, z in enumerate((-17, -10.5, -4, 4, 10.5, 17))]; [s.add(bush('flower', k, 8, .4), (side * 7.4, HP, z), 0, .9) for k, z in enumerate((-14, -7, 0, 7, 14))]; [at(skamya(), 11.4, z, HP, 180) for z in (-12, 12)]; [at(P_('tree_c'), 13.4, z, HP) for z in (-16, 16)]
                if i == 8: at(nisan('neft', 2.6, 1.0, 2.5), 4.7, 15, HP, 75); lathe(s, 'paint', (side * 12.4, HP, 0), [(1.5, 0), (1.5, 1.1), (1.7, 1.15)], 8, W('2f6a5a')); [s.tube('paint', [(side * 12.4 + 1.4 * math.cos(a), 1.2, 1.4 * math.sin(a)), (side * 12.4 + 1.4 * math.cos(a), 2.7, 1.4 * math.sin(a))], .05, 5, col=W('f0ece0')) for a in np.arange(0, 6.2, .785)]; lathe(s, 'paint', (side * 12.4, 2.8, 0), [(2.3, 0), (1.2, .8), (.05, 1.5)], 8, W('b8322a'))
                else: lathe(s, 'aglay', (side * 12.4, HP, 0), [(2.6, 0), (2.6, .5), (2.3, .5), (2.3, .3), (.05, .3)], 20); lathe(s, 'water', (side * 12.4, HP + .38, 0), [(2.3, 0), (.05, .02)], 20); lathe(s, 'aglay', (side * 12.4, HP, 0), [(.4, .3), (.2, 1.2), (1.0, 1.5), (.9, 1.5), (.05, 1.4)], 14)
            lamp((-10, 10), 4.5)
        elif i in (10, 11): # 28 May küçəsi
            seki(s, side, 9); x = pl(side, 9, 40); flat(s, 'beton', x[0], x[1], -20, 20, .05); k = (i - 10) * 2 + (side > 0); sh = [('m1', 'q', 'm7', 'm3'), ('m0', 'm8', 'q', 'm5'), ('m9', 'm2', 'q', 'm11'), ('m6', 'q', 'm10', 'm4')][k]; ti = [LS, (1.06, .95, .82), (.95, .93, .90), (1.05, 1., .92)]
            at(klassik(20.4, 3 + k % 2, 41 + k, sh, (0, 1, 2), k, tint=ti[k]), 8.4, -9.7, HP); at(klassik(19.4, 4 - k % 2, 51 + k, sh[::-1], (1, 2), k + 1, tint=ti[(k + 2) % 4]), 8.4, 10.2, HP)
            if k in (0, 3): at(qulle(15, 13, 58, 61 + k), 30, 0, 0)
            [at(cinar(), 5.0, z, HP, z * 50, .72) for z in (-15.5, 4.6)]; car(-6, ['2b2d31', 'c9ccd0', '6a2a6e', '2f5a44'][k]); at(dibcek(k), 5.1, 12, HP); at(skamya(), 7.6, 0, HP); lamp((-10, 10), 4.5)
            if i == 10 and side > 0: at(nisan('kuce', 2.8, .73, 2.6), 4.7, 15.5, HP, 75)
        elif i == 12: # meydan: finişdən sonra
            seki(s, side, 60); [at(cinar(), 9.5, z, HP, z * 50, .8) for z in (15,)]; at(dibcek(1), 7, 9, HP); lamp((10,), 5.0, two=True); at(skamya(), 9, 6, HP)
            if side > 0: at(klassik(20, 3, 72, ('m0', 'q', 'm3', 'm7'), (0, 2)), 26, 9, HP)
        elif i == 13: # Lökbatan dairəsinin yeri: düz sahə
            flat(s, 'quru', -58, -3.3, -20, 20, -.03, 5., (.95, .95, .95)); [at(kol(k), 42 + 4 * k, z, 0) for k, z in enumerate((-12, 3, 14))]
        elif i == 14: # meydan: Qız qalası və Hökumət evinin yeri
            seki(s, side, 60); [at(palma(k), 6.6, z, HP, k * 50) for k, z in enumerate((-15, -5, 5, 15))]; [at(dibcek(k), 6.6, z, HP) for k, z in enumerate((-10, 0, 10))]; lamp((-10, 10), 4.5); [s.add(bush('flower', k, 8, .45), (-10.5, HP, z), 0, 1.) for k, z in enumerate(np.arange(-17, 18, 6.5))]
        s.write(f'b{i}_{"l" if side < 0 else "r"}', 1.3, 10)
_pk = {}
def _park(c):
    if c not in _pk:
        s = S(); s.add(minik(c)); [s.add(teker_s(), (sg * .76, .33, z)) for sg in (-1, 1) for z in WZ]
        s.g['lak'] = s.g.pop('paint'); s.g['cam'] = s.g['cam']; 
        if 'fara' in s.g: s.g['paint2'] = s.g.pop('fara'); s.g['paint2'][3] = [np.ones_like(c_) * .8 for c_ in s.g['paint2'][3]]; s.g['gloss'] = s.g.pop('paint2')
        _pk[c] = s
    return _pk[c]
def _rocks(): # sahil daşları, az üçbucaqla
    s = S(); g = np.random.default_rng(5)
    for x, y, z, r in ((-.6, .24, 0, .38), (.05, .30, .05, .46), (.66, .22, -.05, .36), (.2, .16, .5, .26)): q = ell((x, y, z), (r, r * .8, r * .85), 9, 6); q = q + (q - [x, y, z]) * ((fbm(q, 4, 2) - .5) * .9)[..., None]; q[:, -1] = q[:, 0]; s.grid('stone', q, (1.4, .8))
    return s
PROPS['rocks_'] = _rocks
def yer_l(): # köhnəlmə izi olmadan
    s = S(); return s
if __name__ == '__main__':
    what, rest = sys.argv[2], sys.argv[3:]
    if what == 'seg': [seg(int(k)) for k in rest]
    elif what == 'yer':
        for n, f, a in (('y_daire', dere_dairesi, 1.2), ('y_vulkan', vulkan, 0), ('y_alov', alovlar, 0), ('y_mescid', mescid, 2.), ('y_bayraq', boyuk_bayraq, 1.5), ('y_qala', qiz_qalasi, 1.5), ('y_hokumet', hokumet_evi, 2.), ('y_mall', mall, .9), ('y_qapi', qapi, 0), ('y_lent', lent, .5), ('y_lent2', lent2, 0), ('y_nisan', baki_nisani, .5)):
            if not rest or n in rest: f().write(n, a, 10)
    elif what == 'masin':
        for n, f in (('c_sari', lambda: minik('f0b81c')), ('c_taksi', lambda: minik('5b2d6e', 'kab', True)), ('c_avtobus', avtobus), ('c_marsrut', marsrut), ('c_yuk', yuk), ('c_moped', moped)): f().write(n, .7)
        teker_s(.33, .22).write('c_teker', 0); teker_s(.46, .28, 'a4a8ac').write('c_teker_b', 0); teker_s(.29, .11).write('c_teker_m', 0)
    elif what == 'mane':
        for n, f, a in (('b_konus', konus, .4), ('b_blok', blok, .5), ('b_cuxur', cuxur, .4), ('b_yesik', yesik, .4), ('b_slaqbaum', slaqbaum, .4), ('b_temir', temir_nisan, 0), ('b_banner', banner, 0), ('b_makara', makara, .5)): f().write(n, a)
