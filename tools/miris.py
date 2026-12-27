"""Miris: referans sekilden uz proyeksiyasi ile tam 3D, riqli personaj."""
import sys, json
from lib import *
OUT = sys.argv[1]
REF = np.asarray(Image.open('ref/miris_sheet.png').convert('RGB'), float) / 255
HS, HO = 1.13, np.array([0, 1.497, .022])          # bas olcusu / cenenin yeri
SKIN, HAIR = np.array([.74, .50, .37]), np.array([.13, .12, .115])

# ---------- uz teksturasi: (x,y) metr -> sekil pikseli ----------
LM = {  # goz(-x), goz(+x), agiz merkezi
 'neutral': [(231, 194), (295, 195), (266, 263)],
 'angry':   [(719 + 147 / 2.036, 540 + 210 / 2.036), (719 + 240 / 2.036, 540 + 214 / 2.036), (719 + 188 / 2.036, 540 + 321 / 2.036)],
 'laugh':   [(899 + 188 / 2.036, 540 + 191 / 2.036), (899 + 277 / 2.036, 540 + 188 / 2.036), (899 + 229 / 2.036, 540 + 290 / 2.036)],
 'shock':   [(1078 + 178 / 2.036, 540 + 188 / 2.036), (1078 + 263 / 2.036, 540 + 188 / 2.036), (1078 + 231 / 2.036, 540 + 303 / 2.036)]}
SRC = np.array([[-.035, .124, 1], [.035, .124, 1], [0, .050, 1]])
AFF = {k: np.linalg.solve(SRC, np.array(v, float)) for k, v in LM.items()}
def photo(k, x, y):
    q = np.stack([x, y, np.ones_like(x)], -1) @ AFF[k]
    return np.stack([map_coordinates(REF[..., c], [q[..., 1], q[..., 0]], order=1, mode='nearest') for c in range(3)], -1)
gx, gy = np.meshgrid(np.linspace(-.04, .04, 60), np.linspace(.02, .14, 80))
STAT = {k: (photo(k, gx, gy).reshape(-1, 3).mean(0), photo(k, gx, gy).reshape(-1, 3).std(0)) for k in LM}
def face_col(k, x, y):
    c = photo(k, x, y); m, s = STAT[k]; m0, s0 = STAT['neutral']
    return np.clip((c - m) / s * (s * .35 + s0 * .65) + m0, 0, 1)

# ---------- bas formasi ----------
KP = [(-.022, .045, .045, .042), (-.014, .078, .050, .050), (-.006, .098, .054, .056), (.004, .108, .058, .0605), (.018, .112, .064, .0655), (.035, .112, .070, .0695), (.05, .112, .076, .072),
      (.076, .111, .083, .0755), (.10, .109, .089, .078), (.124, .107, .093, .0785), (.15, .111, .095, .078), (.170, .104, .093, .073), (.188, .080, .072, .058), (.200, .046, .044, .036), (.205, .001, .001, .001)]
def gs(x, m, s): return np.exp(-((x - m) / s) ** 2 / 2)
ys = np.concatenate([np.linspace(-.022, .0, 6), np.linspace(.006, .15, 44), np.linspace(.156, .205, 12)])
ph = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, 57)
ph = ph + .28 * np.sin(2 * (ph + np.pi / 2)) * -1 * 0 - .0
Fz, Bz, Wx = lerp_keys(ys, KP)
Fz, Bz, Wx = [gaussian_filter(q, 1.0, mode='nearest') for q in (Fz, Bz, Wx)]; Fz[-1] = Bz[-1] = Wx[-1] = .0005
X = np.outer(Wx, np.cos(ph)); s = np.sin(ph); Z = np.where(s > 0, np.outer(Fz, s), np.outer(Bz, s)); Y = np.repeat(ys[:, None], 57, 1)
def feat(x, y):
    ax = np.abs(x)
    nh = np.interp(y, [.060, .067, .074, .082, .10, .118, .130, .142], [0, .010, .026, .031, .022, .013, .007, 0])
    nw = np.interp(y, [.066, .082, .10, .13], [.0115, .0125, .0095, .0085])
    d = nh * np.exp(-(ax / nw) ** 2 / 1.6) + .009 * gs(ax, .0145, .0055) * gs(y, .077, .0075)
    d -= .0105 * gs(ax, .033, .0125) * gs(y, .126, .009); d += .005 * gs(ax, .034, .009) * gs(y, .124, .006)
    d += .0055 * gs(ax, .030, .018) * gs(y, .143, .0065) + .0045 * gs(ax, .042, .014) * gs(y, .094, .012)
    d += .0055 * gs(ax, 0, .020) * gs(y, .050, .0085) - .0035 * gs(ax, 0, .016) * gs(y, .034, .005) + .006 * gs(ax, 0, .017) * gs(y, .014, .010)
    return d - .003 * gs(ax, .036, .005) * gs(y, .060, .014)
Z = Z + feat(X, Y) * np.clip(s, 0, 1) ** .5
hairm = lambda x, y, z: ss(.050, .035, z + .35 * (y - .10) * 0 - np.clip(.115 - y, 0, 1) * -1.1) * ss(.055, .085, y + np.clip(-z, 0, .1) * .75)
Pm = np.stack([X, Y, Z], -1); hm = hairm(X, Y, Z); rad = Pm * [1, 0, 1]; rad /= np.linalg.norm(rad, axis=-1, keepdims=True) + 1e-6
Pm = Pm + rad * (hm * .0045)[..., None]
def head_color(k):
    def f(p, n, u, v):
        q = (p - HO) / HS; x, y, z = q[..., 0], q[..., 1], q[..., 2]
        base = SKIN * (.92 + .16 * fbm(q, 90, 3))[..., None]
        base = mix(base, SKIN * [.80, .74, .72], .5 * gs(y, .02, .025) * ss(.03, .0, z - .06))
        stub = (.10 * ss(.075, .03, y) * ss(-.02, .06, z))[..., None]; base = base * (1 - stub)
        top = .150 + np.clip((x + .035) * .42, -.004, .024)
        m = ss(.0690, .0540, np.abs(x) + .52 * np.clip(.056 - y, 0, 1)) * ss(top + .004, top - .006, y) * ss(-.012, .004, y) * ss(.02, .05, z)
        c = mix(base, face_col(k, x, y), m)
        st = noise(np.stack([x * 1.0, y * .25, z], -1), 900); hr = HAIR + (.015 + .07 * st ** 2)[..., None] + (.13 * gs(y, .098, .014) * st)[..., None]
        return mix(c, hr, ss(.35, .62, hairm(x, y, z) + .25 * (st - .5)))
    return f
B = [('hips', None, (0, .95, 0)), ('spine', 'hips', (0, 1.03, 0)), ('chest', 'spine', (0, 1.19, 0)), ('neck', 'chest', (0, 1.44, 0)), ('head', 'neck', (0, 1.51, .01))]
for S, sg in (('L', 1), ('R', -1)):
    B += [('arm' + S, 'chest', (.19 * sg, 1.365, 0)), ('fore' + S, 'arm' + S, (.268 * sg, 1.12, 0)), ('hand' + S, 'fore' + S, (.292 * sg, .875, 0)),
          ('leg' + S, 'hips', (.092 * sg, .92, 0)), ('shin' + S, 'leg' + S, (.098 * sg, .50, .005)), ('foot' + S, 'shin' + S, (.10 * sg, .09, 0))]
M = Model('miris', B, 1024); H = bone('head')
M.add(Pm * HS + HO, head_color('neutral'), H, (600, 400), height=lambda p, u, v: 2.2 * fbm(p, 160, 3))
hh = lambda P: np.asarray(P) * HS + HO
for sg in (1, -1):  # qulaqlar
    e = ell((0, 0, 0), (.011, .033, .021), 14, 10)
    e[..., 0] -= .009 * np.exp(-((e[..., 1] - .003) / .017) ** 2 - ((e[..., 2] - .002) / .010) ** 2) * (e[..., 0] * sg > 0) * sg
    M.add(hh(e @ rotm(-8, sg * -22, 0).T + [sg * .081, .103, -.004]), solid(SKIN * [.97, .88, .84], .08, 60), H, (40, 40), ao=1.3)
M.add(tube([(0, 1.38, -.012), (0, 1.44, -.008), (0, 1.49, .004), (0, 1.535, .016)], [.066, .064, .064, .066], [.066, .064, .066, .066], 18), solid(SKIN * [.93, .88, .86], .08, 60), chain(1, [(1.42, 'chest'), (1.46, 'neck'), (1.52, 'head')]), (96, 48))

# ---------- kepka ----------
CR = rotm(-14, 0, 5) @ np.eye(3); CO = np.array([0, .143, .0]); cc = lambda P: hh(np.asarray(P) @ rotm(14.5 * -1, 0, 6).T + CO)
def tweed(c1, c2, f=1.0, seams=None):
    c1, c2 = hexc(c1), hexc(c2)
    def fn(p, n, u, v):
        wv = .5 + .5 * np.sin((p[..., 1] + np.abs(((p[..., 0] + p[..., 2] * .6) * 45 * f) % 1 - .5) * .022) * 900 * f)
        t = np.clip(.10 * wv + .30 * fbm(p, 420 * f, 2) + .72 * np.random.default_rng(5).random(p.shape[:-1]) - .10, 0, 1); c = mix(c1, c2, t) * (.86 + .28 * fbm(p, 14, 2))[..., None]
        return c * (1 - seams(p, u, v))[..., None] if seams else c
    return fn
wh = lambda p, u, v: 1.1 * np.random.default_rng(6).random(p.shape[:-1]) + 1.6 * fbm(p, 330, 2)
CK = [(0, .083, .114, .098), (.006, .092, .122, .106), (.018, .107, .133, .117), (.034, .1135, .138, .124), (.050, .108, .131, .119), (.064, .090, .108, .101), (.074, .062, .074, .070), (.080, .030, .034, .032), (.081, .001, .001, .001)]
cy = np.linspace(0, .081, 18) ; cy = .081 * np.sin(np.linspace(0, np.pi / 2, 18)); rx, rf, rb = lerp_keys(cy, CK)
a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, 49); seam8 = lambda a: np.exp(-((((a + np.pi / 8) * 8 / (2 * np.pi)) % 1 - .5) / .045) ** 2)
ca = np.cos(a); sa = np.sin(a); cr = (1 - .022 * seam8(a)[None] * np.sin(np.linspace(0, np.pi, 18))[:, None])
Cx = rx[:, None] * ca * cr; Cz = np.where(sa > 0, rf[:, None] * sa, rb[:, None] * sa) * cr
Cy = np.repeat(cy[:, None], 49, 1) + .006 * np.clip(-Cz / .12, 0, 1) * 0 - .012 * np.clip(Cz / .13, 0, 1) ** 2 * np.linspace(.2, 1, 18)[:, None]
M.add(cc(np.stack([Cx, Cy, Cz], -1)), tweed('2b2b2f', '8a898c', 1.0, lambda p, u, v: .55 * np.exp(-((((-2 * np.pi * u - np.pi / 2 + np.pi / 8) * 8 / (2 * np.pi)) % 1 - .5) / .022) ** 2) * ss(1, .9, v) + .35 * ss(.09, .0, v)), H, (420, 170), height=wh)
M.add(cc(ell((0, .081, 0), (.014, .006, .014), 12, 5)), tweed('2b2b2f', '77767a'), H, (32, 16))
va = np.radians(np.linspace(168, 12, 27)); vv = np.linspace(0, 1, 6)[:, None]
L = .034 * np.sin(np.linspace(0, np.pi, 27)) ** .55
Vz = (.108 + 0 * va) * np.sin(va) + vv * L * 1.15; Vx = .087 * np.cos(va) * (1 + .13 * vv * np.sin(np.linspace(0, np.pi, 27))); Vy = .004 - .016 * vv ** 1.5 * np.sin(np.linspace(0, np.pi, 27)) + 0 * Vx
top = np.stack([Vx, Vy + .004, Vz], -1); bot = np.stack([Vx, Vy - .0035, Vz], -1)[::-1]
M.add(cc(np.vstack([top, bot])), tweed('27272b', '7c7b7f', 1.0, lambda p, u, v: .5 * np.exp(-((v - .5) / .05) ** 2) + .55 * (v > .56)), H, (200, 64), height=wh, flip=True)

# ---------- govde ----------
def torso_w(p):
    y = p[:, 1]; w = chain(1, [(.98, 'hips'), (1.08, 'spine'), (1.24, 'chest'), (1.43, 'chest'), (1.49, 'neck')])(p)
    k = .86 * ss(1.0, .84, y); w['hips'] = w['hips'] * (1 - k); sx = ss(-.07, .07, p[:, 0]); w['legL'] = k * sx; w['legR'] = k * (1 - sx)
    for S, sg in (('L', 1), ('R', -1)):
        a = .45 * ss(.15, .215, p[:, 0] * sg) * ss(1.18, 1.30, y); w['arm' + S] = a; w['chest'] = w['chest'] * (1 - a)
    return w
def rings(keys, ys, a0, a1, nu):
    rx, rf, rb = lerp_keys(ys, keys); t = np.linspace(0, 1, nu)[None]; a = a0[:, None] * (1 - t) + a1[:, None] * t
    e = 2 / 2.35; c = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; s = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    return np.stack([rx[:, None] * c, np.repeat(ys[:, None], nu, 1), np.where(s > 0, rf[:, None] * s, rb[:, None] * s)], -1)
full = lambda n: (np.full(n, -np.pi / 2), np.full(n, -np.pi / 2 - 2 * np.pi))
SH = [(.97, .163, .122, .112), (1.06, .172, .140, .115), (1.14, .176, .142, .118), (1.25, .182, .128, .118), (1.36, .165, .102, .10), (1.42, .11, .078, .085), (1.47, .070, .062, .068)]
def shirt_c(p, n, u, v):
    st = .5 + .5 * np.sin(p[..., 0] * 640); c = mix(hexc('bfb29b'), hexc('e2d9c6'), np.clip(.35 + .4 * st + .5 * fbm(p, 130, 2) - .1, 0, 1))
    fr = p[..., 2] > 0; pl = np.exp(-((np.abs(p[..., 0]) - .017) / .0016) ** 2) * fr; c = c * (1 - .22 * pl)[..., None]
    d = np.hypot(p[..., 0], ((p[..., 1] - 1.03) % .078) - .039); c = mix(c, hexc('b7ab93'), ss(.0062, .0045, d) * fr)
    pk = (np.abs(p[..., 0] - .085) < .036) & (np.abs(p[..., 1] - 1.255) < .042) & fr; ed = pk & ((np.abs(p[..., 0] - .085) > .0335) | (np.abs(p[..., 1] - 1.255) > .0385)); return c * (1 - .16 * ed)[..., None]
y = np.linspace(.97, 1.47, 16); M.add(rings(SH, y, *full(16), 33), shirt_c, torso_w, (260, 200), height=lambda p, u, v: .9 * np.sin(p[..., 0] * 640) * .5 + 5 * fbm(p, 16, 3))
JK = [(.815, .220, .178, .166), (.87, .216, .176, .162), (.95, .205, .168, .148), (1.05, .197, .168, .137), (1.15, .203, .164, .138), (1.27, .215, .147, .138), (1.345, .212, .126, .124), (1.385, .196, .108, .112), (1.412, .165, .096, .103), (1.437, .112, .084, .094), (1.462, .086, .074, .084), (1.482, .079, .070, .079)]
y = np.linspace(.815, 1.482, 26); op = np.radians(np.interp(y, [.795, .95, 1.05, 1.15, 1.27, 1.36, 1.43, 1.482], [36, 27, 22, 20, 25, 33, 46, 62])); 
a0 = np.pi / 2 - op; a1 = a0 - 2 * np.pi + 2 * op
def jseam(p, u, v):
    e = np.minimum(u, 1 - u); s = .22 * np.exp(-((e - .012) / .003) ** 2) + .28 * np.exp(-((np.abs(p[..., 0]) - .0) / .0022) ** 2) * (p[..., 2] < -.02) * (p[..., 1] < 1.44)
    ax = np.abs(p[..., 0]); f = (p[..., 2] > .02); pk = f * (ax > .115) * (ax < .19) * (np.abs(p[..., 1] - .955) < .021)
    s = s + .30 * f * np.exp(-((p[..., 1] - .977) / .0022) ** 2) * (ax > .112) * (ax < .192) + .5 * f * np.exp(-((p[..., 1] - .932) / .003) ** 2) * (ax > .112) * (ax < .192)
    s = s + .4 * f * np.exp(-((p[..., 1] - 1.285) / .003) ** 2) * (p[..., 0] > .09) * (p[..., 0] < .155)
    return np.clip(s + .3 * np.exp(-((v - .012) / .006) ** 2), 0, .7)
JC = tweed('43301f', '8d6e4b', .8, jseam); JCn = tweed('4a3520', 'a07c52', .8)
Jp = rings(JK, y, a0, a1, 41); Jp[:, :, 2] += .006 * np.sin(Jp[:, :, 0] * 40) * np.clip((1.0 - y) / .2, 0, 1)[:, None]
jh = lambda p, u, v: 1.3 * fbm(p, 260, 2) + 7 * fbm(p * [1, .5, 1], 13, 2) * 2
M.add(Jp, JC, torso_w, (420, 250), height=jh, double=True)
# yaxaliqlar (lapel)
for sg in (1, -1):
    yy = np.linspace(1.10, 1.468, 15); w = np.interp(yy, [1.10, 1.20, 1.325, 1.332, 1.345, 1.40, 1.468], [.002, .033, .060, .058, .040, .046, .040])
    o = np.radians(np.interp(yy, [.95, 1.05, 1.15, 1.27, 1.36, 1.43, 1.482], [27, 22, 20, 25, 33, 46, 62])); rx, rf, rb = lerp_keys(yy, JK)
    G = []
    for k in np.linspace(-.04, 1, 6):
        ang = np.pi / 2 - o - k * w / ((rx + rf) / 2); e = 2 / 2.35; c, s_ = np.cos(ang), np.sin(ang)
        off = .005 + .006 * np.sin(np.pi * np.clip(k, 0, 1) ** .7)
        G.append(np.stack([sg * (np.sign(c) * np.abs(c) ** e * (rx + off)), yy + .010 * k * (yy < 1.335), np.where(s_ > 0, np.abs(s_) ** e * (rf + off), -np.abs(s_) ** e * (rb + off))], -1))
    G = np.array(G).transpose(1, 0, 2)
    M.add(G, tweed('4a3522', '957550', .8, lambda p, u, v: .5 * ss(.90, 1, u) + .35 * np.exp(-((p[..., 1] - 1.338) / .004) ** 2)), torso_w, (56, 170), height=jh, flip=sg < 0, double=True)
# koynek yaxasi
for sg in (1, -1):
    t = np.linspace(0, 1, 9); ang = np.pi / 2 - sg * np.radians(16 + 150 * t); r0 = np.stack([.071 * np.cos(ang), 1.484 + .012 * t, .068 * np.sin(ang) + .004], -1)
    drop = np.interp(t, [0, .25, .6, 1], [.066, .050, .036, .030]); out = np.interp(t, [0, .3, 1], [.030, .020, .012])
    r1 = np.stack([(.071 + out) * np.cos(ang + sg * .0), 1.484 - drop, (.068 + out * 1.0) * np.sin(ang) + .006], -1)
    rm = (r0 + r1) / 2 + np.stack([.006 * np.cos(ang), 0 * ang, .006 * np.sin(ang)], -1)
    M.add(np.array([r0, rm, r1]), solid('ddd3bf', .05, 120), chain(1, [(1.41, 'chest'), (1.49, 'neck')]), (90, 32), flip=sg > 0, double=True)
# canaq, kemer
PV = [(.835, .085, .055, .060), (.87, .150, .105, .112), (.905, .173, .127, .132), (.97, .172, .128, .122), (1.0, .167, .128, .118)]
PC = tweed('3b3c40', '85858a', 1.1)
y = np.linspace(.835, 1.0, 9); M.add(rings(PV, y, *full(9), 29), PC, torso_w, (200, 60), height=wh, ao=.35)
y = np.linspace(.978, 1.012, 4); BK = [(.978, .172, .133, .124), (.985, .1755, .1365, .1275), (1.005, .1755, .1375, .1275), (1.012, .171, .133, .123)]
M.add(rings(BK, y, *full(4), 29), solid('20150f', .25, 80), torso_w, (160, 16), ao=.4)
yb = .995; bx = lambda w_, h_, d_: ell((0, yb, .138), (w_, h_, d_), 4, 2)
bk = tube([(0, yb, .134), (0, yb, .1425)], [.027, .024], [.021, .018], 16, ref=(0, 1, 0), p=9) @ np.eye(3)
M.add(bk, solid('b8955a', .2, 200), torso_w, (24, 16))

# ---------- qollar, eller, ayaqlar ----------
def limb_w(a, b, c, stops):
    """y uzre (yuxaridan asagi) kecid"""
    return chain(lambda p: -p[:, 1], [(-k, n) for k, n in stops])
for S, sg in (('L', 1), ('R', -1)):
    pts = [(.140, 1.345, -.004), (.192, 1.330, -.003), (.228, 1.265, 0), (.252, 1.19, 0), (.267, 1.12, .0), (.278, 1.04, .004), (.287, .95, .008), (.292, .878, .010)]
    P, r = smooth_path([(x * sg, y_, z) for x, y_, z in pts], [(.045, .060), (.064, .080), (.066, .080), (.061, .071), (.058, .066), (.055, .061), (.051, .056), (.050, .054)], 18)
    def aw(p, S=S, sg=sg):
        w = limb_w(0, 0, 0, [(1.16, 'arm' + S), (1.08, 'fore' + S)])(p); k = ss(.235, .165, p[:, 0] * sg) * ss(1.25, 1.34, p[:, 1]) * .8
        w = {a_: q * (1 - k) for a_, q in w.items()}; w['chest'] = k; return w
    bt = lambda p, u, v: .30 * np.exp(-((v - .93) / .006) ** 2) + .6 * (np.abs(v - .90) < .03) * 0
    M.add(tube(P, r[:, 0], r[:, 1], 18, cap1=True), tweed('43301f', '8d6e4b', .8, bt), aw, (150, 230), height=jh)
    for i in range(3): M.add(ell((.334 * sg - sg * .012 * 0, .905 + i * .021, -.018), (.006, .0065, .0065), 8, 4), solid('2a1c11', .1), bone('fore' + S), (10, 10))
    M.add(tube([(.292 * sg, .885, .010), (.2935 * sg, .862, .011)], .043, .046, 14), solid('ddd3bf', .05), bone('fore' + S), (48, 10))
    h = bone('hand' + S); hs = 1.12; hc = np.array([.294 * sg, .868, .010]); hp = lambda P: (np.asarray(P, float) * [sg, 1, 1]) * hs + hc
    SK = solid(SKIN * [.98, .90, .86], .10, 70)
    P, r = smooth_path(hp([(0, .012, 0), (0, -.012, 0), (.002, -.040, .002), (.002, -.066, .004), (.000, -.080, .004)]), [(.021, .026), (.021, .029), (.020, .038), (.019, .040), (.012, .034)], 9)
    M.add(tube(P, r[:, 0] * hs, r[:, 1] * hs, 12), SK, h, (48, 40))
    for i in range(4):
        z = -.028 + i * .0185; l = [.88, .98, 1.0, .93][i]
        P, r = smooth_path(hp([(.004, -.064, z), (.009, -.086 * l - .004, z), (-.004, -.104 * l, z), (-.021, -.098 * l, z), (-.026, -.080 * l, z)]), [(.0105, .0105), (.0105, .010), (.0098, .0095), (.0088, .0088), (.0065, .0065)], 9)
        M.add(tube(P, r[:, 0] * hs, r[:, 1] * hs, 8, ref=(0, 0, 1)), SK, h, (24, 24))
    P, r = smooth_path(hp([(-.004, -.018, .026), (-.012, -.044, .044), (-.020, -.068, .046), (-.026, -.086, .038)]), [(.012, .012), (.0125, .012), (.0108, .0105), (.007, .007)], 8)
    M.add(tube(P, r[:, 0] * hs, r[:, 1] * hs, 8, ref=(1, 0, 0)), SK, h, (24, 24))
    # salvar
    P, r = smooth_path([(x * sg, y_, z) for x, y_, z in [(.088, .955, -.002), (.092, .86, -.004), (.096, .74, 0), (.098, .60, .003), (.099, .49, .006), (.100, .36, .000), (.101, .22, -.004), (.102, .11, -.002), (.102, .062, .0)]],
                       [(.080, .112), (.094, .126), (.088, .108), (.079, .093), (.074, .085), (.070, .080), (.070, .080), (.073, .085), (.075, .088)], 22)
    lw = limb_w(0, 0, 0, [(.98, 'hips'), (.86, 'leg' + S), (.555, 'leg' + S), (.455, 'shin' + S), (.0, 'shin' + S)])
    crease = lambda p, u, v: .20 * np.exp(-((u - .75) / .008) ** 2) + .12 * np.exp(-((u - .5) / .006) ** 2) + .25 * np.exp(-((v - .955) / .006) ** 2)
    M.add(tube(P, r[:, 0], r[:, 1], 20, p=2.15), tweed('3b3c40', '85858a', 1.1, crease), lw, (200, 330), height=lambda p, u, v: wh(p, u, v) + 11 * fbm(p * [1, 1.6, 1], 15, 2), ao=.7)
    # ayaqqabi
    zz = [-.088, -.080, -.050, .00, .05, .10, .150, .185, .200]; rx = [.022, .037, .043, .042, .046, .053, .050, .034, .014]; ry = [.026, .042, .056, .060, .050, .038, .030, .022, .010]
    P, r = smooth_path([(.103 * sg + sg * max(0, z) * .10, b + .003, z) for z, b in zip(zz, ry)], list(zip(rx, ry)), 18)
    def shoe(p, n, u, v):
        c = np.full(p.shape, .062) + .05 * fbm(p, 60, 2)[..., None] + [.012, .004, 0]; c = mix(c, [.19, .16, .14], ss(.2, .9, n[..., 1]) * ss(.06, .16, p[..., 2]) * .8)
        lace = (np.abs(p[..., 0] * sg - .108) < .022) & (p[..., 2] > .035) & (p[..., 2] < .105) & (np.sin(p[..., 2] * 420) > .3) & (n[..., 1] > .3); c = np.where(lace[..., None], .02, c)
        return np.where((p[..., 1] < .019)[..., None], [.045, .036, .03], c)
    M.add(np.maximum(tube(P, r[:, 0], r[:, 1], 16, ref=(0, 1, 0), p=2.5), [-9, .001, -9]), shoe, chain(2, [(.11, 'foot' + S)]), (120, 90))

# ---------- animasiyalar ----------
pos = {b[0]: np.array(b[2], float) for b in B}; par = {b[0]: b[1] for b in B}
PTS = []
for S, sg in (('L', 1), ('R', -1)): PTS += [('foot' + S, (.1 * sg, 0, -.08)), ('foot' + S, (.12 * sg, 0, .18)), ('hand' + S, (.3 * sg, .76, 0)), ('fore' + S, (.27 * sg, 1.12, -.06)), ('shin' + S, (.1 * sg, .5, .08))]
PTS += [('hips', (0, .84, -.12)), ('chest', (0, 1.3, -.14)), ('chest', (0, 1.25, .15)), ('head', (0, 1.6, -.1)), ('head', (0, 1.6, .15)), ('head', (0, 1.76, 0))]
def low(pose):
    G = {}
    for b, pa, _ in B:
        R = rotm(*pose.get(b, (0, 0, 0)))
        if pa is None: G[b] = (R, pos[b])
        else: Rp, tp = G[pa]; G[b] = (Rp @ R, tp + Rp @ (pos[b] - pos[pa]))
    return min((G[b][1] + G[b][0] @ (np.array(p) - pos[b]))[1] for b, p in PTS)
def ground(pose, air=0., x=0., z=0.):
    q = dict(pose); q['@hips'] = (x, -low(pose) + air, z); return q
sin, cos, pi = math.sin, math.cos, math.pi
def runpose(t, k=1.0):
    q = {}; w = 2 * pi * t
    for S, o in (('L', 0), ('R', pi)):
        s = sin(w + o); c = cos(w + o)
        q['leg' + S] = ((-20 - 46 * s) * k, 0, 0); q['shin' + S] = (12 + 98 * k * ((1 + cos(w + o - .15)) / 2) ** 1.6, 0, 0)
        q['foot' + S] = (24 * max(0, -s) - 10 * max(0, s), 0, 0); sg = 1 if S == 'L' else -1
        q['arm' + S] = (6 + 52 * s * k, 0, sg * (11 + 5 * s)); q['fore' + S] = (-88 + 16 * s, sg * -18, 0)
        q['hand' + S] = (0, 0, 0)
    s = sin(w); q['hips'] = (6, 9 * s, 3.5 * cos(w)); q['spine'] = (7, -8 * s, 0); q['chest'] = (5, -13 * s, -2 * cos(w)); q['neck'] = (-7, 6 * s, 0); q['head'] = (-9, 5 * s, 2 * cos(w)); return q
M.anim('Run', .60, lambda t: ground(runpose(t), .055 * (.5 - .5 * cos(4 * pi * t + .5))), 30)
def walk(t):
    q = {}; w = 2 * pi * t
    for S, o in (('L', 0), ('R', pi)):
        s = sin(w + o); sg = 1 if S == 'L' else -1
        q['leg' + S] = (-4 - 24 * s, 0, 0); q['shin' + S] = (6 + 46 * max(0, cos(w + o)) ** 1.5, 0, 0); q['foot' + S] = (-12 * max(0, s) + 14 * max(0, -s), 0, 0)
        q['arm' + S] = (24 * s, 0, sg * 5); q['fore' + S] = (-18 + 10 * s, 0, 0)
    s = sin(w); q['hips'] = (0, 5 * s, 2.5 * cos(w)); q['spine'] = (2, -3 * s, 0); q['chest'] = (2, -7 * s, 0); q['head'] = (-2, 3 * s, 2.5 * cos(w)); return ground(q)
M.anim('Walk', 1.0, walk)
def idle(t):
    b = sin(2 * pi * t); l = sin(2 * pi * t * 1.0 + 1)
    return ground({'chest': (1.6 * b, 2 * l, 0), 'spine': (1, 0, 1.0 * l), 'hips': (0, 0, 1.2 * l), 'head': (2 - 1.4 * b, 12 * sin(2 * pi * t + .5), 2 * l), 'armL': (-3 - 1.5 * b, 0, 5 + b), 'armR': (-3 + 1.5 * b, 0, -5 - b), 'foreL': (-16, 0, 0), 'foreR': (-16, 0, 0),
                   'legL': (0, 0, 3 - 1.2 * l), 'legR': (0, 0, -3 - 1.2 * l), 'footL': (0, 8, -3), 'footR': (0, -8, 3)})
M.anim('Idle', 3.2, idle, 12)
def blend(a, b, t):
    ks = set(a) | set(b); return {k: tuple(np.array(a.get(k, (0, 0, 0)), float) * (1 - t) + np.array(b.get(k, (0, 0, 0)), float) * t) for k in ks}
def keyed(keys, extra=None):
    ts = [k[0] for k in keys]
    def f(t):
        i = max(0, min(len(ts) - 2, int(np.searchsorted(ts, t, 'right')) - 1)); u = min(1, max(0, (t - ts[i]) / (ts[i + 1] - ts[i]))); u = u * u * (3 - 2 * u)
        p = blend(keys[i][1], keys[i + 1][1], u); air = keys[i][2] * (1 - u) + keys[i + 1][2] * u; z = 0
        if extra: extra(t, p)
        return ground(p, air, z=z)
    return f
R0 = runpose(.25); R1 = runpose(.62)
JUMP = {'hips': (10, 0, 0), 'spine': (12, 0, 0), 'chest': (6, 0, 0), 'head': (-14, 0, 0), 'legL': (-98, 0, 6), 'shinL': (100, 0, 0), 'legR': (-70, 0, -8), 'shinR': (112, 0, 0), 'footL': (18, 0, 0), 'footR': (22, 0, 0), 'armL': (-20, 0, 72), 'armR': (-20, 0, -72), 'foreL': (-32, 0, 0), 'foreR': (-32, 0, 0)}
STR = {'hips': (4, 0, 0), 'spine': (4, 0, 0), 'head': (-4, 0, 0), 'legL': (-48, 0, 0), 'shinL': (28, 0, 0), 'legR': (22, 0, 0), 'shinR': (40, 0, 0), 'footR': (25, 0, 0), 'armL': (-35, 0, 60), 'armR': (-60, 0, -50), 'foreL': (-30, 0, 0), 'foreR': (-40, 0, 0)}
def noground(f):  # tullanisda hundurluyu oyun kodu verir
    def g(t): q = f(t); q['@hips'] = (0, min(.0, 0), 0); return q
    return g
M.anim('Jump', .72, noground(keyed([(0, R0, 0), (.22, STR, 0), (.5, JUMP, 0), (.8, STR, 0), (1, R0, 0)])), 24, False)
SL = {'hips': (-62, 0, 8), 'spine': (14, 0, 0), 'chest': (18, 0, 0), 'neck': (12, 0, 0), 'head': (14, 0, 0), 'legL': (-24, 0, 8), 'shinL': (8, 0, 0), 'footL': (-8, 0, 0), 'legR': (-62, 0, -14), 'shinR': (82, 0, 0), 'footR': (10, 0, 0), 'armL': (48, 0, 38), 'foreL': (-22, 0, 0), 'armR': (-52, 0, -44), 'foreR': (-36, 0, 0)}
def wob(t, p): p['head'] = tuple(np.array(p['head']) + [0, 5 * sin(t * 25), 0]); p['armR'] = tuple(np.array(p['armR']) + [0, 0, 6 * sin(t * 30)])
M.anim('Slide', .75, keyed([(0, R1, 0), (.2, SL, 0), (.82, SL, 0), (1, R1, 0)], wob), 24, False)
F1 = {'hips': (38, 0, 6), 'spine': (20, 0, 0), 'chest': (14, 0, 0), 'head': (-34, 0, 0), 'legL': (-62, 0, 0), 'shinL': (70, 0, 0), 'legR': (38, 0, 0), 'shinR': (50, 0, 0), 'armL': (-140, 0, 40), 'armR': (-120, 0, -55), 'foreL': (-20, 0, 0), 'foreR': (-30, 0, 0)}
F2 = {'hips': (-18, 0, -12), 'spine': (-6, 0, 0), 'chest': (0, 0, 0), 'head': (-22, 0, 14), 'legL': (-72, 0, 26), 'shinL': (30, 0, 0), 'legR': (-96, 0, -22), 'shinR': (62, 0, 0), 'armL': (-60, 0, 95), 'armR': (-50, 0, -100), 'foreL': (-30, 0, 0), 'foreR': (-40, 0, 0)}
SIT = {'hips': (-24, 0, 0), 'spine': (-6, -5, 0), 'chest': (2, -10, 0), 'neck': (6, -8, 0), 'head': (4, -12, 8), 'legL': (-69, 0, 20), 'shinL': (4, 0, 0), 'footL': (-6, 0, 0), 'legR': (-121, 0, -12), 'shinR': (108, 0, 0), 'armL': (-168, 0, 26), 'foreL': (-112, 26, 0), 'armR': (52, 0, -26), 'foreR': (-6, 0, 0)}
def dizzy(t, p):
    k = ss(.5, .62, t) * 1.0; p['head'] = tuple(np.array(p['head']) + [9 * k * cos(t * 26), 0, 13 * k * sin(t * 26)]); p['chest'] = tuple(np.array(p['chest']) + [3 * k * cos(t * 26 - 1), 0, 4 * k * sin(t * 26 - 1)])
M.anim('Fall', 2.2, keyed([(0, R0, 0), (.13, F1, .14), (.27, F2, .30), (.36, blend(F2, SIT, .4), 0), (.42, blend(F2, SIT, .8), .07), (.5, SIT, 0), (1, SIT, 0)], dizzy), 24, False)
CR_ = {'hips': (28, 0, 0), 'spine': (18, 0, 0), 'head': (-24, 0, 0), 'legL': (-100, 0, 8), 'shinL': (110, 0, 0), 'legR': (-60, 0, -8), 'shinR': (118, 0, 0), 'footR': (30, 0, 0), 'armL': (-40, 0, 20), 'armR': (-20, 0, -30), 'foreL': (-40, 0, 0), 'foreR': (-40, 0, 0)}
M.anim('GetUp', .8, keyed([(0, SIT, 0), (.5, CR_, 0), (1, R0, 0)]), 24, False)
def hit(t):
    a = sin(pi * t); q = runpose(.25 + t); q = blend(q, dict(q, spine=(34, 0, 14 * sin(t * 20)), chest=(16, 0, 10 * sin(t * 20)), head=(-34, 0, 12 * sin(t * 26)), armL=(-95 + 60 * sin(t * 22), 0, 70), armR=(-95 - 60 * sin(t * 22), 0, -70), foreL=(-25, 0, 0), foreR=(-25, 0, 0)), a)
    return ground(q, .06 * a)
M.anim('Hit', .6, hit, 30, False)
def laugh(t):
    s = sin(2 * pi * t * 4); b = .5 + .5 * sin(2 * pi * t)
    return ground({'hips': (4, 0, 0), 'spine': (10 + 10 * b + 2.5 * s, 0, 0), 'chest': (4 + 3.5 * s, 0, 0), 'neck': (-6, 0, 0), 'head': (-20 - 4 * b + 4 * s, 0, 7 * sin(2 * pi * t)), 'armL': (-24, 0, 14 + 2 * s), 'foreL': (-74, -58, 0), 'armR': (-30 - 3 * s, 0, -12), 'foreR': (-80, 62, 0),
                   'legL': (-14, 0, 6), 'shinL': (20, 0, 0), 'footL': (-8, 8, 0), 'legR': (-14, 0, -6), 'shinR': (20, 0, 0), 'footR': (-8, -8, 0)})
M.anim('Laugh', 1.8, laugh, 24)
def angry(t):
    s = sin(2 * pi * t * 5); st = max(0, sin(2 * pi * t * 2)) ** 2
    return ground({'hips': (3, -6, 0), 'spine': (9, 0, 0), 'chest': (7, -8, 2 * s), 'head': (-4, 6 + 7 * sin(2 * pi * t * 2), 0), 'armR': (-122 + 13 * s, 0, -24), 'foreR': (-78 - 16 * s, 0, 0), 'armL': (14, 0, 34), 'foreL': (-88, -52, 0),
                   'legL': (-46 * st, 0, 7), 'shinL': (54 * st, 0, 0), 'legR': (0, 0, -7), 'footL': (0, 10, -7), 'footR': (0, -10, 7)})
M.anim('Angry', 1.6, angry, 24)
if __name__ == '__main__':
    M.build(OUT + '/models/miris.glb', ao_dist=.16, ns=.55)
    # 4 uz ifadesi zolagi
    p = M.parts[0]; x, y, w, h = p.rect; nv, nu = p.P.shape[:2]; vv, uu = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); co = [vv * (nv - 1), uu * (nu - 1)]
    pos_ = np.stack([map_coordinates(p.P[..., k], co, order=1) for k in range(3)], -1); ao = map_coordinates(M.AO[p.off:p.off + nv * nu].reshape(nv, nu), co, order=1)
    st = [np.clip(head_color(k)(pos_, None, uu, vv) * (1 - .75 * (1 - ao))[..., None], 0, 1) for k in ('neutral', 'angry', 'laugh', 'shock')]
    Image.fromarray((np.hstack(st) * 255).astype(np.uint8)).save(OUT + '/textures/miris_faces.png')
    json.dump(dict(rect=[x / 1024, y / 1024, w / 1024, h / 1024]), open(OUT + '/models/miris_face.json', 'w'))
