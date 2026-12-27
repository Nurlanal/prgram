"""Velosiped sürən uşaqlar: CC0 MakeHuman uşaq bədəni + geyim, velosiped və pedal animasiyası bir modeldə.
   python usaq.py ../game   -> velo1 (oğlan), velo2 (qız). Heç bir real uşağın üzü istifadə olunmur."""
import sys, os
from lib import *
import mh, agsaqqal as AG
OUT = sys.argv[1]; ATL = 1024
# 60-80-ci illərin kənd geyimi: kepka, yaylıq, yun şalvar, köhnə "Ural" velosipedi
CFG = {'velo1': dict(g='male', age='child', fit='outfit_male_casualsuit03', hair='hair_short04', hc=(.10, .075, .055), skin=(.92, .74, .62), dye=None, pants=(.36, .31, .27), hat='kepka', hatc='6b5d4c', bike='3f5a3c', bike2='a9a48f'),
       'velo2': dict(g='female', age='child', fit='outfit_male_casualsuit02', hair='hair_braid01', hc=(.10, .07, .05), skin=(.94, .77, .66), dye=(.66, .27, .20), pants=(.27, .28, .34), hat='yaylıq', hatc='e8dcc0', bike='7a2f28', bike2='b5ae98'),
       'velo3': dict(g='male', age='old', fit='outfit_male_casualsuit05', hair='hair_short04', hc=(.74, .73, .70), skin=(.90, .74, .62), dye=None, pants=(.30, .28, .26), hat='kepka', hatc='4a4540', bike='2f3437', bike2='8d8a80')}
MAP = {'pelvis': 'hips', 'root': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'breast': 'chest', 'clavicle': 'chest', 'shoulder01': 'chest', 'neck': 'neck',
       'upperarm': 'arm', 'lowerarm': 'fore', 'wrist': 'hand', 'metacarpal': 'hand', 'finger': 'hand', 'upperleg': 'leg', 'lowerleg': 'shin', 'foot': 'foot', 'toe': 'foot'}
LR = ('arm', 'fore', 'hand', 'leg', 'shin', 'foot'); BN = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + S for S in 'LR' for b in LR]
PAR = {'hips': 'kok', 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for S in 'LR': PAR.update({'arm' + S: 'chest', 'fore' + S: 'arm' + S, 'hand' + S: 'fore' + S, 'leg' + S: 'hips', 'shin' + S: 'leg' + S, 'foot' + S: 'shin' + S})
# velosiped ölçüləri (z irəli)
WR = .27; RH = np.array([0, WR, -.43]); FH = np.array([0, WR, .47]); BB = np.array([0, .29, -.06]); SEAT = np.array([0, .665, -.235]); HB = np.array([0, .86, .27]); GR = .215; CR = .105; PX = .115
def axrot(a, d): a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); d = np.radians(d); return np.eye(3) + np.sin(d) * K + (1 - np.cos(d)) * K @ K
def to(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); return axrot(c, np.degrees(np.arctan2(np.linalg.norm(c), a @ b))) if np.linalg.norm(c) > 1e-6 else np.eye(3)
def euler(M): return tuple(np.degrees([np.arctan2(M[2, 1], M[2, 2]), -np.arcsin(np.clip(M[2, 0], -1, 1)), np.arctan2(M[1, 0], M[0, 0])]))
def tex(f, n, mode='RGBA'):
    p = next(q for q in (f'{mh.D}/textures/{f}', f'{mh.D}/web/textures/{f}') if os.path.exists(q)); return np.asarray(Image.open(p).convert(mode).resize((n, n), 1), float) / 255
def make(name):
    K = CFG[name]; mc = {f'macrodetails/caucasian-{K["g"]}-{K["age"]}': 1.}; mc[f'macrodetails/universal-{K["g"]}-{K["age"]}-averagemuscle-averageweight'] = 1.; H = mh.Human(mc); P0 = H.P.copy(); D = np.zeros_like(P0)
    for S in 'LR': # barmaqlar sükanı tutur
        kn = H.joint('finger5-1.' + S) - H.joint('finger2-1.' + S); wr = H.joint('wrist.' + S)
        for f in range(1, 6):
            js = [H.joint(f'finger{f}-{k}.{S}') for k in (1, 2, 3)]; tip = H.joint(f'finger{f}-3.{S}', 'tail'); ang = (10, 15, 20) if f == 1 else (50, 62, 40)
            def fk(sg):
                G = np.eye(4); o = []
                for j, a in zip(js, ang): R = np.eye(4); R[:3, :3] = axrot(kn, a * sg); R[:3, 3] = j - R[:3, :3] @ j; G = G @ R; o.append(G)
                return o
            g = min((fk(1), fk(-1)), key=lambda G: np.linalg.norm(G[2][:3, :3] @ tip + G[2][:3, 3] - wr))
            for k in range(3): w = H.W[:, H.bn.index(f'finger{f}-{k + 1}.{S}')][:, None]; D += w * (P0 @ g[k][:3, :3].T + g[k][:3, 3] - P0)
    H.P = P0 + D; C = np.zeros((H.nb, len(BN)))
    for i, n in enumerate(H.bn): k = next((v for p, v in sorted(MAP.items(), key=lambda t: -len(t[0])) if n.startswith(p)), 'head'); C[i, BN.index(k + n[-1] if k in LR else k)] = 1
    A = np.zeros((ATL, ATL, 3)); NM = np.zeros((ATL, ATL, 3)); NM[:] = (.5, .5, 1); V, UV, F, W = [], [], [], []; o = 0
    def add(P, q, u, uv, Wt, r):
        nonlocal o
        f = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); g = np.vstack([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]); k = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f, g = f[k], g[k]
        key, inv = np.unique(np.c_[f.ravel(), g.ravel()], axis=0, return_inverse=True); t = np.clip(uv[key[:, 1]], 0, 1); x, y, s = r; F.append(inv.reshape(-1, 3) + o); V.append(P[key[:, 0]]); UV.append(np.c_[x + 1 + t[:, 0] * (s - 2), y + 1 + (1 - t[:, 1]) * (s - 2)] / ATL); W.append(Wt[key[:, 0]] @ C); o += len(key); return f, inv.reshape(-1, 3), key
    bP, bq, bu, buv, bW = H.body(); bq, bu = bq.astype(int), bu.astype(int); oP, oq, ou, ouv, oW, dead = H.proxy(K['fit']); hid = np.zeros(len(bP), bool); hid[dead] = True; ok = (bq < 13380).all(1) & ~hid[bq].all(1); ey = H.joint('eye.L'); _, tf, key = add(bP, bq[ok], bu[ok], buv, bW, (0, 0, 512))
    sk = tex(f'skin_{"old" if K["age"] == "old" else "young"}_caucasian_{K["g"]}.jpg', 512, 'RGB') * K['skin']; I, B, _ = mh.raster((UV[-1] * ATL), np.zeros(len(UV[-1])), tf, 512, 512); q = (V[-1][tf[I]] * B[..., None]).sum(2)
    y, x = q[..., 1] - ey[1], np.abs(q[..., 0]) / ey[0]; br = ss(.055, .02, np.abs(y - .20 - .05 * np.sin((x - .3) * 2.4))) * ss(.30, .45, x) * ss(1.75, 1.45, x) * ss(.4, .7, q[..., 2]) * (I >= 0) * .8 # qaşlar
    lp = np.exp(-((x / .62) ** 2 + ((y + .62) / .07) ** 2)) * (q[..., 2] > .7) * (I >= 0) * .35; ck = np.exp(-(((x - 1.15) / .45) ** 2 + ((y + .38) / .16) ** 2)) * (q[..., 2] > .5) * (I >= 0) * .22; sk = mix(mix(mix(sk, np.array(K['hc']) * .8, br), np.array([.72, .30, .27]), lp), np.array([.86, .42, .34]), ck)
    if K['hat'] == 'yaylıq': sk = mix(sk, np.array(K['hc']) * (.8 + .5 * np.random.default_rng(3).random((1, 512, 1))), ss(.86, .95, y + .16 * x ** 2 - .05 * ss(.2, 0, x)) * (I >= 0) * (q[..., 1] > ey[1] - .3)) # yaylığın altından görünən saç
    if K['age'] == 'old': sk = mix(sk, np.array([.80, .79, .76]), np.clip(1.2 * ss(1.5, .9, x) * ss(.13, .06, np.abs(y + .53 + .10 * x)) * (q[..., 2] > .7) * (I >= 0), 0, 1)) # bığ
    A[:512, :512] = sk
    add(oP, oq, ou, ouv, oW, (512, 0, 512)); t = tex(K['fit'] + '.jpg', 512, 'RGB')
    jn = ss(.03, .09, t[..., 2] - t[..., 0])
    if K['dye']: # idman köynəyinin nişanı və zolaqları əvəzinə sadə toxunma sviter
        yy, xx = np.indices((512, 512)); jn = ((yy > 206) & (xx < 402)) * 1.; kn = 1 + .13 * np.sin(xx * 1.5) * np.cos(yy * .8) + .12 * (fbm(np.stack([xx, yy, xx * 0], -1).reshape(-1, 3) / 60, 1, 3).reshape(512, 512) - .5); t = mix(np.clip(np.array(K['dye']) * kn[..., None], 0, 1), t, jn)
    t = mix(t, np.clip(np.array(K['pants']) * (t.mean(-1, keepdims=True) / .42), 0, 1), jn); t = mix(t, t.mean(-1, keepdims=True), .25) # cins yox, yun şalvar; solğun parça
    A[:512, 512:] = t; NM[:512, 512:] = tex(K['fit'] + '_normal.jpg', 512, 'RGB')
    hP, hq, hu, huv, hW, _ = H.proxy(K['hair']); t = tex(K['hair'] + '.png', 512); a = map_coordinates(t[..., 3], [(1 - huv[:, 1]) * 511, huv[:, 0] * 511], order=1); k = a[hu].mean(1) > .40; k &= (hP[hq][..., 1].mean(1) < ey[1] - .75) if K['hat'] == 'yaylıq' else True; add(hP, hq[k], hu[k], huv, hW, (0, 512, 256)); lu = t[..., :3].mean(-1, keepdims=True); c = np.clip(lu / (lu[t[..., 3] > .6].mean() + 1e-3), .3, 1.7) * np.array(K['hc']); c = c * t[..., 3:] + np.array(K['hc']) * .8 * (1 - t[..., 3:]); A[512:768, :256] = c[::2, ::2].clip(0, 1)
    sP, sq, su, suv, sW, _ = H.proxy('shoes_shoes02'); add(sP, sq, su, suv, sW, (256, 512, 256)); A[512:768, 256:512] = np.clip(tex('outfit_shoes02.jpg', 256, 'RGB').mean(-1, keepdims=True) * np.array([.95, .70, .50]) + .03, 0, 1)
    eP, eq, eu, euv, eW, _ = H.proxy('eyes_low-poly'); add(eP, eq, eu, euv, eW, (512, 512, 128)); A[512:640, 512:640] = tex('eyes_darkbrown.png', 128, 'RGB')
    SC = 1.27 / (bP[:13380, 1].max() - sP[:, 1].min()); y0 = sP[:, 1].min(); mt = lambda p: (np.asarray(p, float) - [0, y0, 0]) * SC; J = {'hips': (H.joint('upperleg01.L') + H.joint('upperleg01.R')) / 2 + [0, .3, 0], 'spine': H.joint('spine04'), 'chest': H.joint('spine02'), 'neck': H.joint('neck01'), 'head': H.joint('head')}
    for S in 'LR': J.update({b + S: H.joint(j + '.' + S) for b, j in (('arm', 'upperarm01'), ('fore', 'lowerarm01'), ('hand', 'wrist'), ('leg', 'upperleg01'), ('shin', 'lowerleg01'), ('foot', 'foot'))})
    J = {k: mt(v) for k, v in J.items()}; soleL = {S: J['foot' + S][1] for S in 'LR'}
    ALLB = [('kok', None, (0, 0, 0)), ('tekerA', 'kok', tuple(RH)), ('tekerQ', 'kok', tuple(FH)), ('pedal', 'kok', tuple(BB))] + [(b, PAR[b], tuple(J[b])) for b in BN]; M = Model(name, ALLB, ATL); nb = [b[0] for b in ALLB]
    M.V = mt(np.vstack(V)); M.UV = np.vstack(UV); M.F = np.vstack(F); w = np.vstack(W); w = np.c_[np.zeros((len(w), 4)), w]; tt = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, tt, 1); M.J = tt.astype(np.uint8); M.WT = (tw / tw.sum(1, keepdims=True)).astype(np.float32); M.N = mh.normals(M.V, M.F); AG.decimate(M, 11000)
    # ---- velosiped: rəng nümunələri atlasın altında ----
    SW = {}; Vb, Nb, Ub, Fb, Jb = [M.V], [M.N], [M.UV], [M.F], [M.J]; Wb = [M.WT]; n0 = [len(M.V)]
    for i, (k, c) in enumerate(dict(ram=K['bike'], ram2=K['bike2'], rez='1b1b1d', met='b9bcc0', oturacaq='3a2418', qab='8a6a42', isiq='fff2c0', qirmizi='d8261c', papaq=K['hatc'], papaq2=K['bike']).items()): A[800:832, i * 32:i * 32 + 32] = hexc(c); SW[k] = ((i * 32 + 16) / ATL, 816 / ATL)
    def put(P, c, b='kok'):
        P = np.asarray(P, float); nv, nu = P.shape[:2]; i = np.arange(nv * nu).reshape(nv, nu); a, b_, c_, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); f = np.vstack([np.c_[a, b_, c_], np.c_[a, c_, d]]); p = P.reshape(-1, 3); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); g = np.linalg.norm(fn, axis=1) > 1e-10; f, fn = f[g], fn[g]
        _, inv = np.unique(np.round(p, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((inv.max() + 1, 3)); [np.add.at(n, inv[f[:, k]], fn) for k in range(3)]; n = n[inv]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        jj = np.zeros((len(p), 4), np.uint8); jj[:, 0] = nb.index(b); ww = np.zeros((len(p), 4), np.float32); ww[:, 0] = 1; Vb.append(p); Nb.append(n); Ub.append(np.tile(SW[c], (len(p), 1))); Fb.append(f + n0[0]); Jb.append(jj); Wb.append(ww); n0[0] += len(p)
    T = lambda path, r, c, b='kok', nu=7, ref=(1, 0, 0): put(tube(np.array(path, float), np.full(len(path), r) if np.isscalar(r) else np.array(r), np.full(len(path), r) if np.isscalar(r) else np.array(r), nu, ref=ref), c, b)
    ring = lambda c, r, n=44: [c + [0, r * math.sin(q), r * math.cos(q)] for q in np.linspace(0, 2 * np.pi, n + 1)]
    for hub, b in ((RH, 'tekerA'), (FH, 'tekerQ')):
        T(ring(hub, WR - .022), .022, 'rez', b, 9); T(ring(hub, WR - .048), .009, 'met', b, 6); T([hub - [.045, 0, 0], hub + [.045, 0, 0]], .020, 'met', b, 6, (0, 1, 0))
        for i in range(10): q = i * np.pi / 5; T([hub + [.02 * (-1) ** i, 0, 0], hub + [0, (WR - .05) * math.sin(q), (WR - .05) * math.cos(q)]], .0028, 'met', b, 3)
    hd = np.array([0, .74, .315]); hd2 = np.array([0, .62, .355]); st = np.array([0, .60, -.205])
    for a, b in ((BB, st), (BB, hd2), (st, hd)): T([a, b], .017, 'ram')
    for x in (-.045, .045): T([BB + [x * .6, 0, 0], RH + [x, 0, 0]], .010, 'ram'); T([st + [x * .4, -.02, 0], RH + [x, 0, 0]], .009, 'ram'); T([hd2 + [x * .8, -.03, .01], hd2 + [x, -.07, .025], FH + [x, 0, 0]], .011, 'met')
    T([hd2 - [0, .03, -.01], hd + [0, .02, -.007]], .021, 'ram2'); T([hd, HB + [0, -.02, .02]], .012, 'met'); T([HB + [-GR - .05, 0, -.03], HB + [-GR + .06, .0, -.015], HB + [-.05, -.02, .02], HB + [.05, -.02, .02], HB + [GR - .06, 0, -.015], HB + [GR + .05, 0, -.03]], .011, 'met', ref=(0, 1, 0))
    for sg in (-1, 1): T([HB + [sg * (GR + .055), 0, -.031], HB + [sg * (GR - .04), 0, -.018]], .017, 'rez', ref=(0, 1, 0))
    T([st, SEAT - [0, .03, 0]], .012, 'met'); put(ell(tuple(SEAT + [0, -.012, -.02]), (.075, .026, .115), 12, 7), 'oturacaq'); T([HB + [.09, .01, .02], HB + [.09, .035, .02]], [.024, .016], 'met', nu=9); put(ell((0, WR * 2 + .065, .50), (.030, .030, .036), 10, 6), 'isiq'); put(ell((0, .50, -.375), (.022, .022, .014), 8, 5), 'qirmizi')
    for c, r in ((FH, WR + .03), (RH, WR + .03)): put(np.stack([np.stack([np.full(13, x * (1 - .0)), c[1] + (r - .012 * (abs(x) > .03)) * np.sin(q), c[2] + (r - .012 * (abs(x) > .03)) * np.cos(q)], -1) for x in (.036, .02, -.02, -.036) for q in [np.radians(np.linspace(40 if c is FH else 60, 150 if c is FH else 190, 13))]]), 'ram')
    bs = lambda s, h, y: [(sx * s, y, .43 + sz * s * .75) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1), (1, 1))]; put(np.array([bs(.09, 0, .66), bs(.12, 0, .80)]), 'qab'); put(np.array([bs(.115, 0, .80), bs(.085, 0, .665)]), 'qab'); put(np.array([[(-.09, .665, .36), (.09, .665, .36)], [(-.09, .665, .50), (.09, .665, .50)]])[:, ::-1], 'qab') # səbət
    T(ring(BB + [.035, 0, 0], .055, 16), .006, 'met', 'pedal', 4)
    for sg in (-1, 1): e = BB + [sg * .055, sg * CR, 0]; T([BB + [sg * .05, 0, 0], e], .009, 'met', 'pedal'); T([e + [0, 0, 0], e + [sg * .10, 0, 0]], [.018, .018], 'rez', 'pedal', 5, (0, 1, 0))
    T([BB - [.055, 0, 0], BB + [.055, 0, 0]], .014, 'met', 'pedal', 6, (0, 1, 0))
    hv = mt(bP[:13380][(bW[:13380] @ C)[:, BN.index('head')] > .9]); top = hv[:, 1].max(); e = mt(ey)[1]; hh = hv[(hv[:, 1] > e + .02)]; rx = np.abs(hh[:, 0]).max(); zc = (hh[:, 2].max() + hh[:, 2].min()) / 2; rz = (hh[:, 2].max() - hh[:, 2].min()) / 2
    if K['hat'] == 'kepka':
        tl = rotm(-9, 0, 5); base = e + (top - e) * .42; hc = np.array([0, base, zc]); th = np.linspace(0, 2 * np.pi, 25); pr = [(0, 1.12), (.012, 1.16), (.035, 1.36), (.055, 1.38), (.075, 1.22), (.090, .85), (.098, .35), (.099, .001)]; f = (top - base + .022) / .099
        put(np.stack([(np.stack([-rx * r * np.cos(th), np.full(25, y * f), rz * r * np.sin(th) + .008], -1)) @ tl.T + hc for y, r in pr]), 'papaq', 'head')
        a = np.radians(np.linspace(20, 160, 13)); W_ = lambda k, dy: np.stack([rx * 1.10 * np.cos(a) * (1 + .1 * k), np.full(13, .006 + dy) - .022 * k * np.sin(a), rz * 1.08 * np.sin(a) + k * .055 * np.sin(a) ** .6], -1) @ tl.T + hc
        put(np.stack([W_(1, 0), W_(0, .004), ]), 'papaq', 'head'); put(np.stack([W_(0, -.004), W_(1, -.004)]), 'papaq', 'head')
    else: # yaylıq: başı örtür, çənə altında düyün
        ch_ = e - .100; c0 = np.array([0, (ch_ + top) / 2, zc - .004]); hy2 = (top - ch_) / 2 + .016; u = np.linspace(0, 2 * np.pi, 29); rows = []
        for v in np.linspace(0, 1, 11): # üz oval açıqlığından arxaya
            ph = np.pi * (.36 + .64 * v); r = np.stack([-(rx + .020) * np.sin(ph) * np.cos(u) * 1.02, hy2 * np.sin(ph) ** .8 * np.sin(u), np.full(29, -(rz + .020) * np.cos(ph) * -1)], -1); r[:, 1] += .012 * math.sin(np.pi * v); rows.append(r * [1, 1, 1] + c0)
        put(np.stack(rows)[::-1][:, ::-1] if False else np.stack(rows), 'papaq', 'head'); ch = c0 + [0, -hy2 + .004, .045]; put(ell(tuple(ch), (.022, .018, .018), 8, 6), 'papaq', 'head')
        for sg in (-1, 1): T([ch, ch + [sg * .025, -.035, .012], ch + [sg * .035, -.075, .006]], [.010, .020, .004], 'papaq', 'chest', 6)
    M.V, M.N, M.UV, M.F, M.J, M.WT = map(np.vstack, (Vb, Nb, Ub, Fb, Jb, Wb)); M.J = M.J.astype(np.uint8); M.WT = M.WT.astype(np.float32)
    # ---- pedal animasiyası: iki sümüklü IK ----
    def pose(t, wave=0.):
        th = 2 * np.pi * t; R = {}; T_ = {}; s = math.sin(th); hp = SEAT + [.012 * s, .075, -.015]; R['hips'] = rotm(14, 0, 2.5 * s); T_['hips'] = hp; q = {'@hips': tuple(hp - J['hips'])}; R['spine'] = rotm(24, 0, 1.5 * s); R['chest'] = rotm(30, 0, 0); R['neck'] = rotm(16, 0, 0); R['head'] = rotm(4 + 1.5 * math.sin(2 * th), 5 * s, 0)
        for b in ('spine', 'chest', 'neck', 'head'): T_[b] = T_[PAR[b]] + R[PAR[b]] @ (J[b] - J[PAR[b]])
        def ik(a, b, c, root, tgt, hint):
            """a-b-c zənciri: tgt-yə çatır, oynaq hint tərəfə bükülür"""
            p = T_[root] + R[root] @ (J[a] - J[root]); l1 = np.linalg.norm(J[b] - J[a]); l2 = np.linalg.norm(J[c] - J[b]); d = tgt - p; L = min(np.linalg.norm(d), (l1 + l2) * .998); u = d / np.linalg.norm(d); h = hint - (hint @ u) * u; h /= np.linalg.norm(h); ca = np.clip((l1 ** 2 + L ** 2 - l2 ** 2) / (2 * l1 * L), -1, 1); e = p + u * l1 * ca + h * l1 * math.sqrt(1 - ca ** 2); w = p + u * L
            R[a] = to(R[root] @ (J[b] - J[a]), e - p) @ R[root]; R[b] = to(R[a] @ (J[c] - J[b]), w - e) @ R[a]; T_[a] = p; T_[b] = e; T_[c] = w
        for S, sg in (('L', 1), ('R', -1)):
            pd = BB + np.array([sg * PX, sg * CR * math.cos(th), sg * CR * math.sin(th)]); ik('leg' + S, 'shin' + S, 'foot' + S, 'hips', pd + [0, soleL[S] + .012, -.075], np.array([sg * .10, .3, 1.])); R['foot' + S] = rotm(8 + 9 * math.sin(th + (0 if sg > 0 else np.pi)), 0, 0) @ axrot(np.array([0, 1., 0]), 0)
            ik('arm' + S, 'fore' + S, 'hand' + S, 'chest', HB + np.array([sg * GR, .045, -.075]), np.array([sg * .9, -.55, -.3])); f = J['hand' + S] - J['fore' + S]; R['hand' + S] = to(R['fore' + S] @ f, np.array([-sg * .05, -.35, 1.])) @ R['fore' + S]
        for b in BN: q[b] = euler((R[PAR[b]].T if PAR[b] in R else np.eye(3)) @ R[b])
        q['pedal'] = (360 * t, 0, 0); q['tekerA'] = q['tekerQ'] = (720 * t, 0, 0); return q
    M.anim('Ride', 1.0, pose, 24); M.albedo, M.normal = A, NM; M.write(f'{OUT}/models/{name}.glb', True, embed=False)
    for q, a in (('_a', A), ('_n', NM)): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); (im if q == '_a' else im.resize((512, 512), 1)).save(f'{OUT}/textures/{name}{q}.png', optimize=True)
    print(name, 'tris', len(M.F), 'verts', len(M.V))
if __name__ == '__main__':
    for n in sys.argv[2:] or CFG: make(n)
