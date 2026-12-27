"""10 heyvan: parametrik dordayaqli + qus qurucusu, her birinin oz rengi, olcusu ve animasiyalari."""
import sys
from lib import *
OUT = sys.argv[1]; ONLY = sys.argv[2:]
sin, cos, pi = math.sin, math.cos, math.pi
class Model(Model): # yüksək sıxlıq: hər hissənin en kəsiyi iki dəfə hamar
    def add(s, P, *a, **k): nv, nu = np.shape(P)[:2]; super().add(P if nu < 9 or nu * nv < 90 else dense(P, 2, 2 if nv < 15 else 1), *a, **k)
def fur(f=1.0, streak=6):
    def g(p): return fbm(p * [1, 1 / streak ** .5, 1 / streak ** .5], 90 * f, 3)
    return g
def coat(c1, c2, f=1.0):
    c1, c2 = hexc(c1), hexc(c2); g = fur(f)
    return lambda p: mix(c1, c2, np.clip(g(p) * 1.7 - .35, 0, 1)) * (.88 + .24 * fbm(p, 5 * f, 2))[..., None]
def quadruped(name, S, L, D, W, colf, head, neck, legr, ear, tail, hoof='2a2320', wool=0., horns=None, mane=None, extra=None, fluff=0., speeds=(1.1, .5), belly=0., headr=None, eyes=None, atlas=1024):
    """S boy, L uzunluq, D govde derinliyi, W en"""
    top = S; cyb = top - D / 2; lx = W * .30
    zf, zb = L * .31, -L * .35; kn = .47 * (S - D * .55) + .02
    n0, n1 = np.array(neck[0], float), np.array(neck[1], float)
    B = [('body', None, (0, cyb, 0)), ('neck', 'body', tuple(n0)), ('head', 'neck', tuple(n1)), ('tail', 'body', (0, tail[0][1], tail[0][2]))]
    for S_, sg in (('L', 1), ('R', -1)):
        B += [('ear' + S_, 'head', (ear[0][0] * sg, ear[0][1], ear[0][2])), ('F' + S_, 'body', (lx * sg, S - D * .55, zf)), ('f' + S_, 'F' + S_, (lx * sg, kn, zf)), ('B' + S_, 'body', (lx * sg, S - D * .5, zb)), ('b' + S_, 'B' + S_, (lx * sg, kn * 1.1, zb - .02 * S))]
    M = Model(name, B, atlas)
    fs = 1.0 / max(S, .5)
    def hair(p): # nazik tellər: gövdədə uzununa, ayaqda aşağıya
        lo = ss(S - D * .75, S - D * .95, p[..., 1])[..., None]; a = fbm(p * [150 * fs, 150 * fs, 22 * fs], 1, 2); b = fbm(p * [150 * fs, 22 * fs, 150 * fs], 1, 2); return a * (1 - lo[..., 0]) + b * lo[..., 0]
    def curl(p): q = p * 40 * fs + 4.2 * np.stack([fbm(p + 3, 16 * fs, 2), fbm(p + 7, 16 * fs, 2), fbm(p + 11, 16 * fs, 2)], -1); return np.abs(np.sin(q[..., 0] * 1.7) * np.cos(q[..., 1] * 1.7) + np.sin(q[..., 2] * 1.7) * .6) ** .7
    woolly = lambda part: wool and part in ('body', 'neck', 'tail')
    def C(part):
        def g(p, n, u, v):
            c = colf(part, p, n, u, v); k = (.74 + .36 * np.clip(curl(p), 0, 1)) if woolly(part) else (.80 + .42 * hair(p)); m = .90 + .20 * fbm(p, 7 * fs, 3)
            dirt = ss(.22 * S, 0, p[..., 1])[..., None] * .35; c = c * (k * m)[..., None]; c = c * .90 + .10 * c.mean(-1, keepdims=True); return c * (1 - dirt) + np.array(hexc('7a6448')) * c.mean(-1, keepdims=True) * 1.6 * dirt
        return g
    HT = lambda part: (lambda p, u, v: 2.6 * curl(p) + 2 * fbm(p, 60 * fs, 2)) if woolly(part) else (lambda p, u, v: 2.6 * hair(p))
    ht = HT('body')
    def bump(P, k=1.0):
        if not wool: return P
        c = P.mean(1, keepdims=True); d = P - c; r = np.linalg.norm(d, axis=-1, keepdims=True) + 1e-6
        n = (fbm(P, 11 / S * .8, 2) - .45)[..., None]; q = P + d / r * n * wool * k * np.clip(r / .05, 0, 1); q[:, -1] = q[:, 0]; return q
    # govde
    keys = [(-.505, .16, .20, .10), (-.485, .52, .52, .08), (-.43, .84, .78, .055), (-.33, 1.0, .92, .035), (-.20, .93, .90, .005), (-.05, .98, .95, -.035), (.10, 1.0, 1.0, -.045), (.25, .96, 1.02, -.012), (.36, .86, .92, .015), (.44, .64, .72, .03), (.485, .36, .42, .03), (.50, .14, .18, .03)]
    P, r = smooth_path([(0, cyb + k[3] * D - belly * D * .12 * math.exp(-((k[0]) / .2) ** 2), k[0] * L) for k in keys], [(k[1] * W / 2, k[2] * D / 2 * (1 + belly * .13 * math.exp(-((k[0]) / .2) ** 2))) for k in keys], 26)
    def bw(p):
        w = {'body': np.ones(len(p))}
        for a, z in (('F', zf), ('B', zb)):
            for s, sg in (('L', 1), ('R', -1)):
                k = .45 * np.exp(-((p[:, 2] - z) / (.13 * L)) ** 2) * ss(S - D * .45, S - D * .95, p[:, 1]) * ss(0, W * .3, p[:, 0] * sg); w[a + s] = k; w['body'] = w['body'] - k
        k = .5 * ss(.36 * L, .52 * L, p[:, 2]); w['neck'] = k * w['body']; w['body'] = w['body'] * (1 - k); return w
    M.add(bump(tube(P, r[:, 0], r[:, 1], 24, ref=(0, 1, 0), p=2.2)), C('body'), bw, (230, 200), height=HT('body'))
    # boyun
    d = n1 - n0; ln = np.linalg.norm(d); d = d / ln; bend = np.array([0, .05 * ln, 0])
    a0 = n0 - d * ln * .22; P, r = smooth_path([a0, n0 + d * ln * .15, (n0 + n1) / 2 + bend, n1 + d * ln * .06], neck[2], 14)
    nw = chain(lambda p: (p - n0) @ d / ln, [(-.12, 'body'), (.22, 'neck'), (.80, 'neck'), (1.02, 'head')])
    M.add(bump(tube(P, r[:, 0], r[:, 1], 18, ref=(0, d[2], -d[1]) if abs(d[1]) > .3 else (0, 1, 0))), C('neck'), nw, (120, 110), height=HT('neck'))
    # bas
    hk = np.array(head, float); P, r = smooth_path(hk[:, :3], hk[:, 3:5], 20); H = bone('head')
    dh = P[-1] - P[0]; dh /= np.linalg.norm(dh); refh = np.cross(dh, [1, 0, 0]); refh = refh if refh[1] > 0 else -refh
    M.add(tube(P, r[:, 0], r[:, 1], 18, ref=refh, p=2.25), C('head'), H, (150, 150), height=HT('head'))
    up = refh; ey = np.array(eyes[0], float); er = eyes[1] * 1.28
    for sg in (1, -1):
        def eyec(p, n, u, v, sg=sg):
            c = np.full(p.shape, .03) + [.03, .015, 0]; q = (p - ey * [sg, 1, 1]) / er; return np.where(((q[..., 1] - .55) ** 2 + (q[..., 2] - .35) ** 2 < .07)[..., None], 1.0, c)
        M.add(ell(ey * [sg, 1, 1], (er * .75, er, er), 12, 9), eyec, H, (30, 30), ao=.2); M.add(ell(ey * [sg, 1, 1] + np.array([-.22 * er * sg, .10 * er, 0]), (er * .78, er * 1.22, er * 1.42), 12, 7), solid([.10, .07, .055]), H, (16, 12), ao=.2)
        nm = P[-2] + up * r[-2, 1] * .35 + np.array([sg * r[-2, 0] * .62, 0, 0]) + dh * r[-2, 0] * .1
        M.add(ell(nm, np.array([.30, .30, .2]) * r[-3, 0], 8, 5), solid([.06, .035, .035]), H, (10, 10), ao=.2)
        # qulaq: yarpaq formasi
        e0, e1 = np.array(ear[0], float) * [sg, 1, 1], np.array(ear[1], float) * [sg, 1, 1]; ew, eth = ear[2]
        q = np.linspace(0, 1, 9); mid = e0[None] * (1 - q[:, None]) + e1[None] * q[:, None] + np.outer(np.sin(q * pi), [0, ear[3], 0]); prof = np.sin(np.clip(q * .86 + .14, 0, 1) * pi) ** .75
        ax = e1 - e0; ax /= np.linalg.norm(ax); fr = np.array([0, 0, 1.]) if abs(ax[2]) < .7 else np.array([0, 1., 0])
        M.add(tube(mid, prof * ew + .001, prof * eth + .001, 12, ref=fr), C('ear'), bone('ear' + ('L' if sg > 0 else 'R')), (40, 40))
        if horns:
            hp, hr = smooth_path(np.array(horns[0], float) * [sg, 1, 1], [(h, h) for h in horns[1]], 12); hb, ht_ = horns[2]
            M.add(tube(hp, hr[:, 0], hr[:, 1], 8, ref=(0, .3, 1)), lambda p, n, u, v: mix(hexc(hb), hexc(ht_), v) * (.85 + .15 * np.sin(v * 60))[..., None], H, (24, 48))
    # ayaqlar
    for s, sg in (('L', 1), ('R', -1)):
        x = lx * sg; t0 = S - D * .55
        a, b_, c_ = legr
        P, r = smooth_path([(x * .80, t0 + D * .34, zf - .02 * L), (x * .98, t0 + D * .10, zf + .005 * L), (x, t0 - .07 * S, zf - .010 * S), (x, kn + .10 * S, zf), (x, kn + .02 * S, zf + .012 * S), (x, kn - .05 * S, zf + .004 * S), (x, kn * .50, zf), (x, .105 * S + .01, zf - .004 * S), (x, .075 * S + .01, zf + .004 * S), (x, .045 * S, zf + .018 * S)],
                           [(a * .55, a * 1.5), (a * 1.05, a * 1.95), (a * .98, a * 1.45), (b_ * 1.12, b_ * 1.35), (b_ * 1.18, b_ * 1.30), (b_ * .98, b_ * 1.05), (c_ * .98, c_ * 1.18), (c_ * 1.02, c_ * 1.20), (c_ * 1.22, c_ * 1.42), (c_ * 1.15, c_ * 1.3)], 25)
        w = lambda a, b, k, x=0: chain(1, [(k - .05 * S, b), (k + .05 * S, a)])
        M.add(tube(P, r[:, 0], r[:, 1], 12), C('leg'), w('F' + s, 'f' + s, kn), (64, 110), height=HT('leg'))
        hk = kn * 1.12
        P, r = smooth_path([(x * .72, t0 + D * .40, zb + .015 * L), (x * .98, t0 + D * .14, zb + .030 * L), (x * 1.02, t0 - .06 * S, zb + .035 * S), (x, hk + .13 * S, zb - .002 * S), (x, hk + .03 * S, zb - .052 * S), (x, hk - .03 * S, zb - .056 * S), (x, hk * .55, zb - .036 * S), (x, .105 * S + .01, zb - .022 * S), (x, .075 * S + .01, zb - .014 * S), (x, .045 * S, zb - .002 * S)],
                           [(a * .60, a * 1.9), (a * 1.12, a * 2.55), (a * 1.08, a * 2.05), (b_ * 1.18, b_ * 1.75), (b_ * 1.02, b_ * 1.48), (b_ * .98, b_ * 1.25), (c_ * 1.0, c_ * 1.22), (c_ * 1.02, c_ * 1.2), (c_ * 1.22, c_ * 1.42), (c_ * 1.15, c_ * 1.3)], 25)
        M.add(tube(P, r[:, 0], r[:, 1], 12), C('leg'), w('B' + s, 'b' + s, kn * 1.1), (64, 110), height=HT('leg'))
        for z, b in ((zf + .012 * S, 'f' + s), (zb - .008 * S, 'b' + s)):
            M.add(tube([(x, .058 * S + .004, z), (x, .03 * S, z + .008 * S), (x, .002, z + .014 * S)], [legr[2] * 1.12, legr[2] * 1.25, legr[2] * 1.42], [legr[2] * 1.25, legr[2] * 1.5, legr[2] * 1.75], 12), solid(hoof, .15, 60), bone(b), (32, 16))
    # quyruq
    P, r = smooth_path([t[:3] for t in tail], [(t[3], t[3]) for t in tail], 14); M.add(tube(P, r[:, 0], r[:, 1], 9, ref=(1, 0, 0)), C('tail'), bone('tail'), (40, 64), height=ht)
    if mane:
        pts, w_, h_, c_ = mane; P, r = smooth_path(pts, [(w_, h_ * k) for k in np.interp(np.linspace(0, 1, len(pts)), [0, .15, .8, 1], [.4, 1, 1, .5])], 18)
        q = tube(P, r[:, 0], r[:, 1], 10, ref=(0, d[2], -d[1])); q = q + ((fbm(q, 30 / S, 2) - .5) * h_ * .8)[..., None] * np.array([.5, d[2], -d[1]]); q[:, -1] = q[:, 0]
        M.add(q, (lambda p, n, u, v, g=coat(*c_, 3): g(p)), nw, (64, 90), height=ht)
    if extra: extra(M, S, L, D, W)
    # animasiyalar
    lift = 1.0
    def legs(q, fn):
        for a in 'FB':
            for s in 'LR': u, l = fn(a, s); q[a + s] = (u, 0, 0); q[(a + s).replace('F', 'f').replace('B', 'b')] = (l, 0, 0)
    def ears(q, t, k=8): q['earL'] = (0, k * sin(t * 2 * pi), k * sin(t * 4 * pi)); q['earR'] = (0, -k * sin(t * 2 * pi + 1), -k * sin(t * 4 * pi + 1))
    ph = {'FL': 0, 'BR': .02, 'FR': .5, 'BL': .52}; phw = {'BL': 0, 'FL': .25, 'BR': .5, 'FR': .75}; phr = {'BL': 0, 'BR': .10, 'FL': .48, 'FR': .60}
    def walk(t):
        q = {}
        def f(a, s):
            w = 2 * pi * (t + phw[a + s]); return -21 * sin(w), 38 * max(0, cos(w)) ** 1.4
        legs(q, f); ears(q, t); q['neck'] = (3 * sin(4 * pi * t), 0, 0); q['head'] = (-2 * sin(4 * pi * t), 0, 0); q['body'] = (.8 * sin(4 * pi * t), 0, 1.5 * sin(2 * pi * t)); q['tail'] = (0, 0, 14 * sin(2 * pi * t)); q['@body'] = (0, .010 * S * sin(4 * pi * t), 0); return q
    def run(t):
        q = {}
        def f(a, s):
            w = 2 * pi * (t + phr[a + s]); return -8 - 42 * sin(w), 6 + 78 * max(0, cos(w - .1)) ** 1.4
        legs(q, f); w = 2 * pi * t; ears(q, t, 12); q['body'] = (6 * sin(w + .6), 0, 0); q['@body'] = (0, .07 * S * (.5 + .5 * sin(w + 2.2)), 0); q['neck'] = (-7 * sin(w + .6) + 6, 0, 0); q['head'] = (4 * sin(w), 0, 0); q['tail'] = (-38 + 12 * sin(w), 0, 10 * sin(w)); return q
    def idle(t):
        w = 2 * pi * t; q = {'neck': (3 * sin(w), 16 * sin(w), 0), 'head': (3 * sin(2 * w), 10 * sin(w + .4), 5 * sin(w)), 'tail': (0, 0, 24 * sin(3 * w)), 'body': (.5 * sin(2 * w), 0, 0), '#body': (1 + .008 * sin(2 * w), 1 + .008 * sin(2 * w), 1)}; ears(q, t * 2, 14); return q
    down = math.degrees(math.atan2(n1[1] - .30 * S, abs(n1[2] - n0[2]) + .2)) + 14
    def eat(t):
        k = ss(0, .18, t) * ss(1, .82, t); q = idle(t); c = sin(2 * pi * t * 8) * k; q['neck'] = (min(80, down) * k + 2 * c, 8 * sin(2 * pi * t) * k, 0); q['head'] = (-18 * k + 4 * c, 0, 0); return q
    def call(t):
        k = ss(0, .2, t) * ss(1, .8, t); c = sin(2 * pi * t * 7) * k; return {'neck': (-16 * k + 5 * c, 0, 0), 'head': (-22 * k + 9 * c, 0, 0), 'earL': (0, 0, 22 * k), 'earR': (0, 0, -22 * k), 'tail': (-20 * k, 0, 20 * c), 'body': (-1.5 * c, 0, 0), 'FL': (-14 * max(0, c), 0, 0), 'fL': (24 * max(0, c), 0, 0)}
    a, b = speeds
    M.anim('Idle', 3.0, idle, 12); M.anim('Eat', 3.2, eat, 16); M.anim('Walk', a, walk, 24); M.anim('Run', b, run, 30); M.anim('Call', 1.5, call, 24)
    M.build(f'{OUT}/models/{name}.glb', ao_dist=.35 * S, ns=.8)

def belly_shade(c, p, n): return c * (.80 + .20 * ss(-.9, .1, n[..., 1]))[..., None]
def sheep():
    w = coat('c9bda2', 'f4ecd9', .6); fc = coat('332a25', '5a4b40', 1)
    def c(part, p, n, u, v):
        if part in ('body', 'neck', 'tail'): return belly_shade(w(p) * (.50 + .85 * fbm(p, 26, 3))[..., None], p, n)
        q = fc(p)
        if part == 'head': q = mix(q, w(p), np.maximum(ss(.74, .79, p[..., 1] + (.50 - p[..., 2]) * .7) * .9, 0)); return q
        if part == 'leg': return mix(q, w(p), ss(.33, .40, p[..., 1]))
        return q
    quadruped('qoyun', .80, 1.02, .50, .50, c, [(0, .845, .46, .060, .070), (0, .85, .50, .080, .085), (0, .815, .565, .070, .075), (0, .765, .635, .050, .052), (0, .735, .675, .043, .043), (0, .722, .692, .028, .028)],
              [(0, .62, .36), (0, .82, .50), [(.17, .20), (.15, .17), (.115, .13), (.09, .10)]], (.060, .036, .026), [(.070, .855, .505), (.185, .815, .495), (.034, .012), .012],
              [(0, .66, -.48, .05), (0, .58, -.56, .055), (0, .46, -.58, .045), (0, .40, -.575, .015)], wool=.12, eyes=((.066, .838, .555), .013), speeds=(.95, .42))
def lamb():
    w = coat('ddd3bf', 'fdf8ec', .6); fc = coat('e2c8b2', 'f6e6d6', 1)
    def c(part, p, n, u, v):
        if part in ('body', 'neck', 'tail'): return belly_shade(w(p) * (.80 + .3 * fbm(p, 22, 3))[..., None], p, n)
        q = fc(p); return mix(q, hexc('e0a79a'), ss(.44, .47, p[..., 2])) if part == 'head' else (mix(q, hexc('e6b3a4'), .4 * ss(.2, .8, n[..., 2])) if part == 'ear' else q)
    quadruped('quzu', .50, .56, .25, .24, c, [(0, .585, .265, .045, .052), (0, .59, .30, .060, .064), (0, .565, .355, .053, .055), (0, .53, .41, .037, .038), (0, .51, .44, .031, .030), (0, .503, .45, .018, .018)],
              [(0, .40, .20), (0, .56, .295), [(.085, .10), (.075, .085), (.060, .068), (.055, .060)]], (.036, .024, .018), [(.052, .595, .30), (.135, .565, .29), (.026, .009), .008],
              [(0, .43, -.265, .026), (0, .38, -.32, .028), (0, .29, -.335, .025), (0, .25, -.335, .008)], wool=.045, eyes=((.050, .580, .345), .0115), speeds=(.7, .34))
def cow(name='inek', calf=False):
    k = .64 if calf else 1.0
    br = coat('6b3216', '93502a') if not calf else coat('8d5128', 'bb7b45'); wt = coat('d8cdbb', 'faf4e8')
    def c(part, p, n, u, v):
        q = p / k; pt = ss(.50, .53, fbm(q + 5.3, 3.4, 2) + .02 * noise(q, 40)); pt = pt if not calf else pt * 0
        col = mix(br(p), wt(p), pt)
        if part == 'head':
            bl = ss(.055, .035, np.abs(q[..., 0]) + .02 * noise(q, 30)); col = mix(br(p), wt(p), bl if not calf else .0 * bl); col = mix(col, hexc('d9a08e') if not calf else hexc('3c2a22'), ss(1.10, 1.14, q[..., 2]))
            col = mix(col, wt(p), (0 if not calf else 1) * ss(1.04, 1.07, q[..., 2]) * ss(1.12, 1.09, q[..., 2]))
        elif part == 'leg': col = mix(col, wt(p), ss(.42, .36, q[..., 1]) * (0 if calf else 1))
        elif part == 'ear': col = mix(br(p), hexc('c98f7c'), .35 * ss(.3, .9, n[..., 2]))
        elif part == 'tail': col = mix(br(p), wt(p), ss(.62, .55, q[..., 1]))
        elif part == 'neck': col = mix(col, br(p), .8)
        return belly_shade(col, p, n)
    def udder(M, S, L, D, W):
        if calf: return
        pk = solid('d9a291', .08, 20); M.add(ell((0, .60, -.34), (.13, .11, .15), 14, 8), pk, bone('body'), (40, 30))
        for x in (.05, -.05):
            for z in (-.29, -.39): M.add(tube([(x, .53, z), (x, .485, z), (x, .455, z)], [.02, .016, .011], [.02, .016, .011], 8), pk, bone('body'), (12, 12))
    s = lambda *a: tuple(q * k for q in a); big = 1.12 if calf else 1.0
    hd = [(0, 1.36, .80, .085, .10), (0, 1.375, .85, .125, .125), (0, 1.32, .935, .108, .118), (0, 1.235, 1.045, .082, .092), (0, 1.18, 1.12, .088, .085), (0, 1.155, 1.158, .072, .066), (0, 1.146, 1.172, .03, .03)]
    quadruped(name, 1.32 * k, 1.62 * k, (.74 if not calf else .64) * k, (.66 if not calf else .52) * k, c, [s(a, b, z) + (x * k * big, y * k * big) for a, b, z, x, y in hd],
              [s(0, 1.08, .56), s(0, 1.33, .85), [s(.20, .33), s(.17, .27), s(.125, .19), s(.11, .13)]], s(.088, .056, .041) if not calf else s(.085, .058, .044), [s(.10, 1.38, .84), s(.31, 1.36, .80), s(.058, .018), .01],
              [s(0, 1.26, -.79, .045), s(0, 1.12, -.86, .03), s(0, .80, -.87, .022), s(0, .60, -.865, .035), s(0, .47, -.86, .045), s(0, .37, -.86, .012)], extra=udder, belly=.8 if not calf else .1,
              horns=None if calf else ([(.085, 1.46, .83), (.17, 1.50, .835), (.235, 1.56, .86), (.245, 1.65, .885)], [.030, .026, .018, .004], ('d8c9a8', '3a2f27')), eyes=(s(.105 if not calf else .122, 1.335 if not calf else 1.36, .925), (.020 if not calf else .026) * k), speeds=(1.5 if not calf else 1.0, .62 if not calf else .46))
def horse(name='at', donkey=False):
    k = .80 if donkey else 1.0
    m = coat('7a3b1a', 'a85c2c') if not donkey else coat('5d5a59', '8b8784'); dk = coat('1e1512', '3b2a22') if not donkey else coat('2b2828', '46403d'); wt = coat('d9d2c6', 'f5efe4')
    def c(part, p, n, u, v):
        q = p / k; col = m(p)
        if part == 'head':
            if donkey: col = mix(col, wt(p), ss(1.19, 1.24, q[..., 2])); d = np.linalg.norm((q - np.array([0, 1.67, .99])) * [0, 1, 1], axis=-1); col = mix(col, wt(p), .8 * np.exp(-((d - .055) / .016) ** 2) * (np.abs(q[..., 0]) > .05)); col = mix(col, hexc('4a4240'), ss(1.32, 1.35, q[..., 2]))
            else: col = mix(col, wt(p), ss(.034, .022, np.abs(q[..., 0]) + .008 * noise(q, 40)) * ss(-.2, .3, n[..., 1] + n[..., 2])); col = mix(col, hexc('4a3330'), .8 * ss(1.29, 1.34, q[..., 2]))
        elif part == 'leg': col = mix(col, dk(p) if not donkey else wt(p) * .82, ss(.52, .36, q[..., 1]) * (.9 if not donkey else .5)); col = mix(col, wt(p), ss(.24, .22, q[..., 1]) * (0 if donkey else (p[..., 0] > 0) * 1.0))
        elif part == 'tail': col = dk(p) if not donkey else mix(m(p), dk(p), ss(.80, .66, q[..., 1]))
        elif part == 'ear': col = mix(col, dk(p), ss(.80, .97, v) * .9); col = mix(col, wt(p), .5 * ss(.35, .9, n[..., 2]) * ss(.9, .7, v))
        elif part == 'body' and donkey: col = mix(col, dk(p), .8 * ss(.030, .016, np.abs(q[..., 0])) * (n[..., 1] > .3)); col = mix(col, wt(p), ss(-.45, -.9, n[..., 1]))
        elif part == 'neck' and donkey: col = mix(col, wt(p), .3 * ss(.3, .9, n[..., 2]))
        return belly_shade(col, p, n)
    s = lambda *a: tuple(q * k for q in a); b = 1.13 if donkey else 1.0
    hd = [(0, 1.73, .84, .070, .10), (0, 1.735, .90, .098, .125), (0, 1.665, 1.0, .088, .125), (0, 1.55, 1.13, .064, .088), (0, 1.46, 1.235, .058, .068), (0, 1.405, 1.30, .063, .064), (0, 1.375, 1.335, .045, .045), (0, 1.368, 1.345, .02, .02)]
    er = [s(.052, 1.82, .87), s(.068, 1.975, .885), s(.030, .014), .0] if not donkey else [s(.060, 1.80, .87), s(.135, 2.20, .84), s(.060, .020), .0]
    quadruped(name, 1.50 * k, 1.62 * k, .66 * k, .54 * k, c, [s(x, y, z) + (a * k * b, h * k * b) for x, y, z, a, h in hd],
              [s(0, 1.24, .56), s(0, 1.69, .90), [s(.17, .32), s(.135, .245), s(.10, .175), s(.082, .125)]], s(.092, .058, .038), er,
              [s(0, 1.42, -.79, .045), s(0, 1.30, -.89, .055), s(0, 1.0, -.94, .075), s(0, .70, -.93, .060), s(0, .52, -.92, .012)] if not donkey else [s(0, 1.38, -.79, .040), s(0, 1.22, -.87, .026), s(0, .90, -.88, .024), s(0, .72, -.88, .050), s(0, .55, -.88, .010)],
              mane=([s(0, 1.86, .965), s(0, 1.845, .84), s(0, 1.70, .69), s(0, 1.545, .55), s(0, 1.47, .40)], (.038 if not donkey else .024) * k, (.085 if not donkey else .05) * k, ('1e1512', '3b2a22') if not donkey else ('2b2828', '46403d')), eyes=(s(.090, 1.69, .985), .021 * k), speeds=(1.15, .5))
def goat():
    w = coat('cfc7b8', 'fbf7ee', .8); t = coat('8a6a4b', 'b08a62')
    def c(part, p, n, u, v):
        q = w(p)
        if part == 'head': q = mix(q, hexc('d9a99a'), ss(.70, .725, p[..., 2])); q = mix(q, t(p), .7 * ss(.030, .05, np.abs(p[..., 0])) * ss(.60, .55, p[..., 2]))
        if part == 'leg': q = mix(q, t(p), .6 * ss(.30, .15, p[..., 1]))
        if part == 'ear': q = mix(q, t(p), .6)
        return belly_shade(q, p, n)
    def beard(M, *a): M.add(tube([(0, .82, .655), (0, .765, .665), (0, .70, .655), (0, .665, .645)], [.020, .024, .016, .004], [.018, .020, .013, .004], 9, ref=(0, 0, 1)), solid('e6decd', .25, 60), bone('head'), (20, 30))
    quadruped('keci', .76, .92, .38, .33, c, [(0, 1.0, .46, .045, .06), (0, 1.0, .50, .062, .072), (0, .955, .57, .054, .066), (0, .895, .645, .040, .048), (0, .86, .695, .037, .040), (0, .848, .715, .022, .024)],
              [(0, .66, .33), (0, .965, .50), [(.105, .16), (.085, .13), (.060, .085), (.052, .065)]], (.055, .034, .025), [(.050, 1.01, .50), (.165, .965, .51), (.030, .010), .0],
              [(0, .73, -.44, .028), (0, .80, -.50, .030), (0, .86, -.52, .022), (0, .88, -.52, .006)], horns=([(.028, 1.055, .505), (.040, 1.14, .475), (.062, 1.20, .405), (.095, 1.20, .33)], [.021, .018, .013, .004], ('8d7d68', '4a3f35')), extra=beard, eyes=((.053, .975, .555), .012), speeds=(.9, .40))
def dog():
    b = coat('8a5226', 'b87a41', 1.2); w = coat('d9cfbe', 'fcf6ea', 1.2); dk = coat('4a2b16', '6e4523')
    def c(part, p, n, u, v):
        q = b(p)
        if part == 'body': q = mix(q, w(p), np.maximum(ss(.24, .32, p[..., 2]) * ss(.3, -.3, n[..., 1]), ss(-.35, -.8, n[..., 1]))); q = mix(q, dk(p), .55 * ss(.4, .9, n[..., 1]))
        elif part == 'neck': q = mix(q, w(p), ss(-.1, .45, n[..., 2]))
        elif part == 'head': q = mix(q, w(p), np.maximum(ss(.022, .012, np.abs(p[..., 0])) * 1.0, ss(.535, .57, p[..., 2]) * ss(.12, .0, p[..., 2] - .60)))
        elif part == 'leg': q = mix(q, w(p), ss(.24, .16, p[..., 1]))
        elif part == 'ear': q = dk(p)
        elif part == 'tail': q = mix(q, w(p), ss(.75, .95, v))
        return belly_shade(q, p, n)
    def nose(M, *a): M.add(ell((0, .728, .665), (.021, .016, .014), 10, 6), solid('17120f'), bone('head'), (16, 12)); M.add(ell((0, .672, .640), (.016, .005, .035), 10, 5), solid('c9686a'), bone('head'), (12, 10))
    quadruped('it', .62, .80, .29, .27, c, [(0, .785, .395, .055, .065), (0, .80, .44, .080, .080), (0, .775, .505, .070, .072), (0, .728, .56, .045, .046), (0, .712, .62, .038, .036), (0, .708, .655, .027, .026), (0, .707, .665, .012, .012)],
              [(0, .53, .28), (0, .75, .42), [(.10, .135), (.095, .125), (.082, .10), (.074, .08)]], (.048, .031, .025), [(.060, .845, .425), (.115, .725, .435), (.036, .013), .012],
              [(0, .59, -.38, .026), (0, .68, -.46, .034), (0, .80, -.48, .038), (0, .88, -.42, .030), (0, .90, -.36, .008)], hoof='c9bba6', extra=nose, eyes=((.044, .793, .532), .0125), speeds=(.75, .36))

def cat(): # şəhər pişiyi: kürən, ağ döşlü
    b = coat('a8622c', 'd89a58', 1.6); w = coat('e8e0d2', 'fffaf0', 1.4); dk = coat('6e3a18', '8a5226')
    def c(part, p, n, u, v):
        q = b(p); st = ss(.35, .8, np.sin(p[..., 2] * 62 + 3 * fbm(p, 12, 2)))
        if part in ('body', 'tail', 'neck'): q = mix(q, dk(p), .75 * st * ss(-.3, .4, n[..., 1] if part != 'tail' else 1))
        if part == 'body': q = mix(q, w(p), ss(-.2, -.7, n[..., 1]))
        elif part == 'neck': q = mix(q, w(p), ss(-.1, .5, n[..., 2]))
        elif part == 'head': q = mix(q, w(p), ss(.295, .325, p[..., 2]) * ss(.02, -.01, p[..., 1] - .318))
        elif part == 'leg': q = mix(q, w(p), ss(.09, .05, p[..., 1]))
        elif part == 'ear': q = dk(p)
        return belly_shade(q, p, n)
    def nose(M, *a): M.add(ell((0, .323, .347), (.008, .006, .006), 9, 6), solid('c9706a'), bone('head'), (12, 10))
    quadruped('pisik', .29, .42, .125, .11, c, [(0, .335, .195, .020, .024), (0, .342, .215, .040, .040), (0, .340, .255, .047, .043), (0, .330, .295, .036, .032), (0, .322, .325, .022, .020), (0, .320, .342, .010, .010)],
              [(0, .25, .13), (0, .325, .22), [(.045, .058), (.042, .050), (.038, .042), (.034, .034)]], (.021, .014, .012), [(.030, .375, .235), (.040, .425, .238), (.018, .010), .0],
              [(0, .275, -.18, .013), (0, .32, -.26, .014), (0, .40, -.30, .014), (0, .47, -.28, .013), (0, .50, -.25, .004)], hoof='e8dccb', extra=nose, eyes=((.022, .350, .288), .0085), speeds=(.42, .20))

def bird(name, rooster=False):
    k = 1.18 if rooster else 1.0
    c1 = coat('b5793c', 'e6bd83', 2.2) if not rooster else coat('7a2a10', 'b8501a', 2.2); gold = coat('d08a1e', 'f7c04a', 2.5); grn = coat('0d2b26', '1f5a4a', 2); red = solid('c2201c', .15, 60); yl = solid('d99a2b', .12, 60)
    B = [('body', None, (0, .235 * k, 0)), ('neck', 'body', (0, .27 * k, .085 * k)), ('head', 'neck', (0, .385 * k, .125 * k)), ('tail', 'body', (0, .27 * k, -.12 * k)), ('wingL', 'body', (.075 * k, .275 * k, .05 * k)), ('wingR', 'body', (-.075 * k, .275 * k, .05 * k)), ('legL', 'body', (.042 * k, .19 * k, 0)), ('legR', 'body', (-.042 * k, .19 * k, 0)), ('shinL', 'legL', (.042 * k, .10 * k, -.012 * k)), ('shinR', 'legR', (-.042 * k, .10 * k, -.012 * k))]
    M = Model(name, B, 512); K = lambda *a: tuple(q * k for q in a)
    feather = lambda p, u, v: 2.5 * np.abs(np.sin(u * 40) * np.sin(v * 34)) + 1.5 * fbm(p, 150, 2)
    sc = lambda f: (lambda p, n, u, v: f(p) * (.80 + .26 * np.abs(np.sin(u * 40 + 1.5 * np.floor(v * 11)) * np.sin(v * 34)))[..., None])
    P, r = smooth_path([K(0, .285, -.155), K(0, .272, -.13), K(0, .245, -.06), K(0, .232, .02), K(0, .245, .09), K(0, .262, .125)], [K(.02, .02), K(.05, .055), K(.090, .092), K(.094, .096), K(.072, .078), K(.03, .035)], 18)
    M.add(tube(P, r[:, 0], r[:, 1], 18, ref=(0, 1, 0)), sc(c1 if not rooster else (lambda p: mix(c1(p), grn(p), ss(.24, .18, p[..., 1] / k)))), bone('body'), (170, 130), height=feather)
    P, r = smooth_path([K(0, .245, .06), K(0, .30, .10), K(0, .355, .118), K(0, .40, .125)], [K(.066, .07), K(.048, .050), K(.033, .036), K(.028, .030)], 12)
    M.add(tube(P, r[:, 0], r[:, 1], 14), sc(c1 if not rooster else gold), chain(1, [(.255 * k, 'body'), (.30 * k, 'neck'), (.37 * k, 'neck'), (.395 * k, 'head')]), (90, 80), height=feather)
    H = bone('head'); M.add(ell(K(0, .405, .130), K(.029, .032, .035), 14, 10), sc(c1 if not rooster else gold), H, (40, 40))
    M.add(tube([K(0, .402, .155), K(0, .400, .175), K(0, .392, .195)], K(.012, .009, .001), K(.013, .009, .001), 8, ref=(0, 1, 0)), yl, H, (16, 12))
    ch = 1.6 if rooster else .9
    for i, (z, h) in enumerate(((.150, .016), (.132, .025), (.112, .026), (.094, .017))): M.add(ell(K(0, .432 + h * .3 * ch, z), K(.0055, h * ch, .0125), 8, 7), red, H, (12, 16))
    for sg in (1, -1):
        M.add(ell(K(.009 * sg, .372, .160), K(.005, .017 * ch, .009), 8, 6), red, H, (10, 12)); M.add(ell(K(.020 * sg, .404, .150), K(.009, .010, .012), 8, 6), red, H, (10, 10))
        M.add(ell(K(.0262 * sg, .413, .143), K(.004, .0062, .0062), 8, 6), lambda p, n, u, v: np.where((np.hypot((p[..., 1] - .4145 * k), p[..., 2] - .1445 * k) < .0016 * k)[..., None], 1., .03), H, (18, 18), ao=.1)
        s = 'L' if sg > 0 else 'R'; q = np.linspace(0, 1, 10); wp = np.stack([(.078 + .022 * np.sin(q * pi)) * sg * k, (.285 - .040 * q) * k, (.070 - .195 * q) * k], -1); pr = np.sin(np.clip(q * .82 + .10, 0, 1) * pi) ** .7
        M.add(tube(wp, .013 * k * pr + .001, .052 * k * pr + .001, 12, ref=(0, 1, 0)), sc(coat('9a6230', 'cf9d62', 2.2) if not rooster else (lambda p: mix(coat('8a3512', 'c9701f', 2)(p), grn(p), ss(.02, -.03, p[..., 2] / k)))), bone('wing' + s), (90, 60), height=feather)
        x = .042 * sg
        M.add(tube([K(x, .215, .0), K(x, .16, .004), K(x, .115, -.006), K(x, .10, -.010)], K(.036, .034, .018, .010), K(.045, .038, .020, .010), 10), sc(c1 if not rooster else grn), chain(1, [(.08 * k, 'shin' + s), (.12 * k, 'leg' + s)]), (40, 40))
        M.add(tube([K(x, .115, -.008), K(x, .06, -.004), K(x, .012, .002)], .0062 * k, .0062 * k, 7), yl, bone('shin' + s), (12, 24))
        for a in (-32, 0, 32, 180):
            d = np.array([math.sin(math.radians(a)), 0, math.cos(math.radians(a))]) * (.045 if a != 180 else .025) * k; p0 = np.array(K(x, .010, .002)); M.add(tube([p0, p0 + d * .6 + [0, -.002, 0], p0 + d + [0, -.006 * k, 0]], K(.0055, .005, .002), K(.0055, .005, .002), 6, ref=(0, 1, 0)), yl, bone('shin' + s), (8, 8))
    # quyruq leleyi
    n = 9 if rooster else 7
    for i in range(n):
        a = (i / (n - 1) - .5); L_ = (.27 if rooster else .13) * (1 - .35 * abs(a)); q = np.linspace(0, 1, 9); el = math.radians((72 if rooster else 48) - 26 * abs(a) * 2); crv = q ** 2 * (.75 if rooster else .15)
        z = -.125 - L_ * q * math.cos(el) - crv * L_ * .55; y = .275 + L_ * q * math.sin(el) - crv * L_ * .62; xx = a * (.05 + .16 * q * (.55 if rooster else .8)); pr = np.sin(np.clip(q * .8 + .14, 0, 1) * pi) ** .6
        M.add(tube(np.stack([xx, y, z], -1) * k, .004 * k * pr + .0006, .020 * k * pr + .001, 8, ref=(0, 1, 1)), sc(coat('8a5a2d', 'c4935a', 2)) if not rooster else sc(grn), bone('tail'), (36, 40), height=feather)
    def base(q): q.setdefault('body', (0, 0, 0)); return q
    def idle(t):
        w = 2 * pi * t; j = 14 * np.sign(sin(w * 2)) * abs(sin(w * 2)) ** .3; return {'neck': (6 * sin(w), 0, 0), 'head': (0, j, 6 * sin(w)), 'tail': (4 * sin(2 * w), 0, 0), 'wingL': (0, 0, 2), 'wingR': (0, 0, -2)}
    def eat(t):
        kk = ss(0, .15, t) * ss(1, .85, t); c = max(0, sin(2 * pi * t * 5)) * kk; return {'body': (26 * kk + 14 * c, 0, 0), 'legL': (-26 * kk - 14 * c, 0, 0), 'legR': (-26 * kk - 14 * c, 0, 0), 'neck': (48 * kk + 24 * c, 0, 0), 'head': (4 * kk, 0, 0)}
    def gait(t, a, fl):
        w = 2 * pi * t; q = {'neck': (10 * sin(2 * w), 0, 0), 'head': (-10 * sin(2 * w), 0, 0), 'body': (4 if not fl else 12, 0, 5 * sin(w)), '@body': (0, .012 * k * abs(sin(w)), 0), 'tail': (5 * sin(2 * w), 0, 0)}
        for s, o in (('L', 0), ('R', pi)): q['leg' + s] = (-a * sin(w + o), 0, 0); q['shin' + s] = (a * 1.6 * max(0, cos(w + o)), 0, 0)
        z = 0 if not fl else 42 + 38 * sin(3 * w); q['wingL'] = (0, -12 * fl, z); q['wingR'] = (0, 12 * fl, -z); return q
    def call(t):
        kk = ss(0, .2, t) * ss(1, .85, t); c = sin(2 * pi * t * 12) * kk; z = 26 * ss(.05, .15, t) * ss(.35, .2, t) * abs(sin(t * 60)); return {'body': (-22 * kk, 0, 0), 'legL': (22 * kk, 0, 0), 'legR': (22 * kk, 0, 0), 'neck': (-10 * kk + 2 * c, 0, 0), 'head': (-26 * kk + 3 * c, 0, 0), 'wingL': (0, 0, z), 'wingR': (0, 0, -z), 'tail': (14 * kk, 0, 0)}
    M.anim('Idle', 2.4, idle, 16); M.anim('Eat', 2.4, eat, 20); M.anim('Walk', .6, lambda t: gait(t, 28, 0), 24); M.anim('Run', .30, lambda t: gait(t, 44, 1), 40); M.anim('Call', 1.6, call, 24)
    M.build(f'{OUT}/models/{name}.glb', ao_dist=.10, ns=.6)
ALL = dict(pisik=cat, qoyun=sheep, quzu=lamb, inek=cow, dana=lambda: cow('dana', True), at=horse, essek=lambda: horse('essek', True), keci=goat, it=dog, toyuq=lambda: bird('toyuq'), xoruz=lambda: bird('xoruz', True))
for k in ONLY or ALL: ALL[k]()
