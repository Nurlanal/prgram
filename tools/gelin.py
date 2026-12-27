"""Mirişi qovan gəlin: CC0 MakeHuman bədəni (heç bir real adamın üzü deyil) + kodla qurulmuş gəlinlik, duvaq və gül buketi.
   python gelin.py ../game   -> gelin, gelin_duvaq, buket"""
import sys, os
from env import *
import mh, agsaqqal as AG
from usaq import axrot, to, euler, tex, MAP, LR
ATL = 1024; rng = np.random.default_rng(11)
BN = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in LR]
PAR = {'hips': 'kok', 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'duvaq': 'head', 'etekA': 'hips', 'etekO': 'hips'}
for s in 'LR': PAR.update({'arm' + s: 'chest', 'fore' + s: 'arm' + s, 'hand' + s: 'fore' + s, 'leg' + s: 'hips', 'shin' + s: 'leg' + s, 'foot' + s: 'shin' + s})

def lace(n=512):
    """təkrarlanan krujeva: çiçəklər, yarpaqlı budaqlar, mirvarilər -> hündürlük 0..1"""
    yy, xx = np.indices((n, n)) / n; H = np.zeros((n, n))
    def at(cx, cy): return (xx - cx + .5) % 1 - .5, (yy - cy + .5) % 1 - .5
    for cx, cy, r in [(.22, .20, .115), (.70, .34, .095), (.42, .62, .125), (.88, .80, .105), (.10, .78, .080), (.60, .92, .075), (.95, .10, .070), (.46, .36, .060), (.26, .44, .066), (.66, .74, .070), (.48, .08, .066), (.93, .52, .070), (.28, .94, .070), (.70, .12, .058)]:
        dx, dy = at(cx, cy); d = np.hypot(dx, dy); a = np.arctan2(dy, dx) + cx * 9
        for k, s in ((1., 0), (.62, .6)): p = r * k * (.62 + .38 * np.abs(np.cos((a + s) * 2.5))); H = np.maximum(H, ss(p, p * .86, d) * (.55 + .25 * s + .30 * (d / p) * (d < p)))
        H = np.maximum(H, ss(r * .16, r * .10, d))
        for j in range(3): # budaq + yarpaqlar
            t0 = cx * 7 + j * 2.1
            for q in np.linspace(.9, 2.1, 7):
                tt = t0 + (q - .9) * .55; ux, uy = at(cx + r * q * math.cos(tt), cy + r * q * math.sin(tt)); c, s_ = math.cos(tt + (1 if int(q * 10) % 2 else -1)), math.sin(tt + (1 if int(q * 10) % 2 else -1)); H = np.maximum(H, .62 * ss(1., .7, np.hypot((ux * c + uy * s_) / (r * .26), (-ux * s_ + uy * c) / (r * .11))))
    for cx, cy in rng.random((70, 2)): dx, dy = at(cx, cy); H = np.maximum(H, ss(.0075, .0045, np.hypot(dx, dy)))
    return H
def nrm(h, k): g = np.stack([-np.gradient(h, axis=1) * k, np.gradient(h, axis=0) * k, np.ones_like(h)], -1); return g / np.linalg.norm(g, axis=-1, keepdims=True) * .5 + .5

def bride():
    H = mh.Human({'macrodetails/caucasian-female-young': 1., 'macrodetails/universal-female-young-averagemuscle-averageweight': 1., 'head/head-oval': .5, 'chin/chin-width-decr': .25, 'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-angles-up': .7, 'nose/nose-scale-horiz-decr': .4, 'nose/nose-scale-vert-decr': .3, 'chin/chin-jaw-drop-decr': .3, 'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness': .5}); P0 = H.P.copy(); D = np.zeros_like(P0)
    for s in 'LR':
        kn = H.joint('finger5-1.' + s) - H.joint('finger2-1.' + s); wr = H.joint('wrist.' + s)
        for f in range(1, 6):
            js = [H.joint(f'finger{f}-{k}.{s}') for k in (1, 2, 3)]; tip = H.joint(f'finger{f}-3.{s}', 'tail'); ang = (12, 20, 25) if f == 1 else (52, 66, 42)
            def fk(sg):
                G = np.eye(4); o = []
                for j, a in zip(js, ang): R = np.eye(4); R[:3, :3] = axrot(kn, a * sg); R[:3, 3] = j - R[:3, :3] @ j; G = G @ R; o.append(G)
                return o
            g = min((fk(1), fk(-1)), key=lambda G: np.linalg.norm(G[2][:3, :3] @ tip + G[2][:3, 3] - wr))
            for k in range(3): w = H.W[:, H.bn.index(f'finger{f}-{k + 1}.{s}')][:, None]; D += w * (P0 @ g[k][:3, :3].T + g[k][:3, 3] - P0)
    H.P = P0 + D
    # korset altı hamar olsun: gövdə nöqtələri yumşaldılır (bədən cizgiləri görünmür)
    F1 = mh.tris(H.body()[1].astype(int)[(H.body()[1] < 13380).all(1)]); E_ = np.unique(np.sort(np.vstack([F1[:, [0, 1]], F1[:, [1, 2]], F1[:, [2, 0]]]), 1), axis=0); dg = np.bincount(E_.ravel(), minlength=len(H.P))[:, None] + 1e-9; tb = ss(H.joint('neck01')[1] - .1, H.joint('neck01')[1] - .7, H.P[:, 1]) * ss(1.75, 1.35, np.abs(H.P[:, 0])) * (H.P[:, 1] > H.joint('upperleg01.L')[1])
    for _ in range(36): Q = np.zeros_like(H.P); np.add.at(Q, E_[:, 0], H.P[E_[:, 1]]); np.add.at(Q, E_[:, 1], H.P[E_[:, 0]]); H.P += (Q / dg - H.P) * (tb * .6 * (dg[:, 0] > .5))[:, None]
    C = np.zeros((H.nb, len(BN)))
    for i, n in enumerate(H.bn): k = next((v for p, v in sorted(MAP.items(), key=lambda t: -len(t[0])) if n.startswith(p)), 'head'); C[i, BN.index(k + n[-1] if k in LR else k)] = 1
    bP, bq, bu, buv, bW = H.body(); bq, bu = bq.astype(int), bu.astype(int); bM = bW @ C; ey = H.joint('eye.L'); col = lambda *b: sum(bM[:, BN.index(x)] for x in b)
    yn = H.joint('neck01')[1]; yc = H.joint('spine02')[1]; yw = H.joint('spine04')[1] + .15; arms = col('armL', 'armR', 'foreL', 'foreR', 'handL', 'handR'); hands = col('handL', 'handR')
    # geyim qatı: gövdə və qollar bir az şişirdilir
    F0 = mh.tris(bq[(bq < 13380).all(1)]); N = mh.normals(bP, F0); cloth = ss(yn + .15, yn - .25, bP[:, 1]) * (1 - ss(.3, .7, hands)); bP = bP + N * (cloth * np.where(arms > .5, .035, .11))[:, None]
    sP, sq, su, suv, sW, _ = H.proxy('shoes_shoes02'); y0 = sP[:, 1].min() - .25; SC = 1.66 / (bP[:13380, 1].max() - y0); mt = lambda p: (np.asarray(p, float) - [0, y0, 0]) * SC
    A = np.zeros((ATL, ATL, 3)); A[:] = (.90, .87, .82); NM = np.zeros((ATL, ATL, 3)); NM[:] = (.5, .5, 1); V, UV, F, W, NN = [], [], [], [], []; o = 0
    def add(P, q, u, uv, Wt, r):
        nonlocal o
        f = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); g = np.vstack([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]); k = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f, g = f[k], g[k]
        key, inv = np.unique(np.c_[f.ravel(), g.ravel()], axis=0, return_inverse=True); t = np.clip(uv[key[:, 1]], 0, 1); x, y, s = r; F.append(inv.reshape(-1, 3) + o); V.append(P[key[:, 0]]); UV.append(np.c_[x + 1 + t[:, 0] * (s - 2), y + 1 + (1 - t[:, 1]) * (s - 2)] / ATL); W.append(np.asarray(Wt)[key[:, 0]] @ C); o += len(key); return inv.reshape(-1, 3), key[:, 0]
    ok = (bq < 13380).all(1) & ((bP[bq][..., 1].min(1) > yw - 1.1) | (arms[bq].min(1) > .4)) & (col('legL', 'legR', 'shinL', 'shinR')[bq].max(1) < .6)
    tf, src = add(bP, bq[ok], bu[ok], buv, bW, (0, 0, 512)); I, B, _ = mh.raster(UV[-1] * ATL, np.zeros(len(UV[-1])), tf, 512, 512)
    from scipy.ndimage import distance_transform_edt
    near = distance_transform_edt(I < 0, return_distances=False, return_indices=True); I = I[near[0], near[1]]; B = B[near[0], near[1]]; up = lambda G: (G[src][tf[I]] * B[..., None]).sum(2)
    q = up(bP); m = up(np.c_[arms, hands, col('head', 'neck')]); Lb = np.tile(lace(256), (2, 2)); Lc = Lb
    sk = tex('skin_young_caucasian_female.jpg', 512, 'RGB') * [.97, .84, .75]; hc = np.array([.13, .080, .055]); y, x = q[..., 1] - ey[1], np.abs(q[..., 0]) / ey[0]; fr = q[..., 2] > .5
    br = ss(.045, .015, np.abs(y - .21 - .055 * np.sin((x - .3) * 2.4))) * ss(.32, .48, x) * ss(1.72, 1.40, x) * fr * .85; lid = np.exp(-(((x - 1.02) / .42) ** 2 + ((y - .075) / .045) ** 2)) * fr * .55; ln = np.exp(-(((x - 1.05) / .46) ** 2 + ((y - .035) / .018) ** 2)) * fr * .7
    lp = np.exp(-((x / .60) ** 4 + ((y + .635) / .075) ** 4)) * fr * .72; ck = np.exp(-(((x - 1.2) / .45) ** 2 + ((y + .36) / .17) ** 2)) * fr * .26
    for a, c in ((ck, (.88, .45, .38)), (lid, (.45, .28, .22)), (ln, (.09, .06, .05)), (br, hc), (lp, (.66, .16, .17))): sk = mix(sk, np.array(c), a)
    sk = mix(sk, hc * (.75 + .5 * noise(np.stack([q[..., 0] * .3, q[..., 1], q[..., 2] * .3], -1), 14))[..., None], ss(.80, .90, y + .17 * x ** 2 - .05 * ss(.25, 0, x)) * (m[..., 2] > .5) * (q[..., 1] > ey[1] - .35)) # saç xətti
    ax = np.abs(q[..., 0]); sw = yn - .16 - .10 * np.exp(-(ax / .5) ** 2) # ürəkvari yaxa
    slv = ss(.4, .6, m[..., 0]) * ss(.62, .50, m[..., 1] + .05 * np.sin(q[..., 1] * 30)); yoke = ss(yn + .10, yn + .02, q[..., 1] + .03 * np.abs(np.sin(ax * 16))) * (m[..., 0] <= .6); bod = ss(sw + .03, sw - .03, q[..., 1]) * (m[..., 0] < .55)
    iv = np.array([.84, .80, .745]); dens = np.clip(ss(yc - .1, yc + .7, q[..., 1]) + ss(yw + .7, yw - .2, q[..., 1]), 0, 1); k_ = q[..., 0] + q[..., 2] * np.where(q[..., 0] >= 0, -1, 1) * np.where(m[..., 0] > .5, -1, 1); Lh = np.clip(map_coordinates(lace(256), [(q[..., 1] * 256 / 1.9) % 256, (k_ * 256 / 1.9) % 256], order=1, mode='wrap'), 0, 1)
    tul_ = mix(sk, iv, np.full(sk.shape[:2], .42)); lac = mix(tul_, iv, ss(.12, .35, Lh) * .92); sat = iv * (.88 + .20 * (Lh * (.55 + .45 * dens))[..., None]); c = mix(sk, lac, np.maximum(slv, yoke)); c = mix(c, sat, bod); A[:512, :512] = c
    NM[:512, :512] = mix(np.array([.5, .5, 1.]), nrm(gaussian_filter(Lh, .9), 1.6), np.clip(np.maximum(slv, yoke) + bod, 0, 1))
    # ətək parçası: atlaz + krujeva
    folds = fbm(np.stack([*np.meshgrid(np.linspace(0, 4, 512), np.linspace(0, 1, 512)), np.zeros((512, 512))], -1).reshape(-1, 3), 1, 3).reshape(512, 512); g = np.linspace(0, 1, 512)[:, None]; k = np.clip(ss(.34, .04, g) + ss(.45, .95, g) + .35, 0, 1); A[:512, 512:] = np.clip(iv * (.84 + .06 * folds + .24 * Lc * k)[..., None], 0, 1); NM[:512, 512:] = nrm(gaussian_filter(Lc * k, .9), 2.0)
    hP, hq, hu, huv, hW, _ = H.proxy('hair_rehmanpolanski_hair_bun_brown'); t = tex('hair_rehmanpolanski_hair_bun_brown.png', 256); a = map_coordinates(t[..., 3], [(1 - huv[:, 1]) * 255, huv[:, 0] * 255], order=1); k = a[hu].mean(1) > .35; add(hP, hq[k], hu[k], huv, hW, (0, 512, 256)); lu = t[..., :3].mean(-1, keepdims=True); A[512:768, :256] = np.clip(hc * 1.25 * np.clip(lu / (lu[t[..., 3] > .6].mean() + 1e-3), .35, 2.), 0, 1)
    add(sP, sq, su, suv, sW, (256, 512, 128)); A[512:640, 256:384] = iv * .95
    eP, eq, eu, euv, eW, _ = H.proxy('eyes_low-poly'); add(eP, eq, eu, euv, eW, (384, 512, 128)); A[512:640, 384:512] = tex('eyes_brown.png', 128, 'RGB') * .92
    J = {'hips': (H.joint('upperleg01.L') + H.joint('upperleg01.R')) / 2 + [0, .3, 0], 'spine': H.joint('spine04'), 'chest': H.joint('spine02'), 'neck': H.joint('neck01'), 'head': H.joint('head')}
    for s in 'LR': J.update({b + s: H.joint(j + '.' + s) for b, j in (('arm', 'upperarm01'), ('fore', 'lowerarm01'), ('hand', 'wrist'), ('leg', 'upperleg01'), ('shin', 'lowerleg01'), ('foot', 'foot'))})
    J = {k: mt(v) for k, v in J.items()}; hv = mt(bP[:13380][bM[:13380, BN.index('head')] > .9]); top = hv[:, 1].max(); wy = mt([0, yw, 0])[1]
    J['duvaq'] = np.array([0, top - .035, J['head'][2] - .055]); J['etekA'] = np.array([0, wy - .10, -.10]); J['etekO'] = np.array([0, wy - .10, .08]); AL = BN + ['duvaq', 'etekA', 'etekO']
    M = Model('gelin', [('kok', None, (0, 0, 0))] + [(b, PAR[b], tuple(J[b])) for b in AL], ATL); nb = [b[0] for b in M.bones]; M.V = mt(np.vstack(V)); M.UV = np.vstack(UV); M.F = np.vstack(F)
    w = np.vstack(W); w = np.c_[np.zeros(len(w)), w, np.zeros((len(w), 3))]; tt = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, tt, 1); M.J = tt.astype(np.uint8); M.WT = (tw / tw.sum(1, keepdims=True)).astype(np.float32); M.N = mh.normals(M.V, M.F); AG.decimate(M, 17000)
    Vb, Nb, Ub, Fb, Jb, Wb = [M.V], [M.N], [M.UV], [M.F], [M.J], [M.WT]; n0 = [len(M.V)]
    def put(P, uv, wf, flip=False):
        P = np.asarray(P, float); nv, nu = P.shape[:2]; i = np.arange(nv * nu).reshape(nv, nu); a, b_, c_, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); f = np.vstack([np.c_[a, b_, c_], np.c_[a, c_, d]]); f = f[:, ::-1] if flip else f; p = P.reshape(-1, 3); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); g = np.linalg.norm(fn, axis=1) > 1e-10; f, fn = f[g], fn[g]
        _, inv = np.unique(np.round(p, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((inv.max() + 1, 3)); [np.add.at(n, inv[f[:, k]], fn) for k in range(3)]; n = n[inv]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        w = np.zeros((len(p), len(nb))); [w.__setitem__((slice(None), nb.index(k)), np.broadcast_to(np.ravel(v), len(p))) for k, v in (wf if isinstance(wf, dict) else {wf: 1.}).items()]; tt = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, tt, 1)
        Vb.append(p); Nb.append(n); Ub.append(np.tile(uv, (len(p), 1)) if np.ndim(uv) == 1 else np.asarray(uv).reshape(-1, 2)); Fb.append(f + n0[0]); Jb.append(tt.astype(np.uint8)); Wb.append((tw / tw.sum(1, keepdims=True)).astype(np.float32)); n0[0] += len(p)
    SW = {}
    for i, (k, c) in enumerate(dict(lent='b3121c', lent2='8f0d16', inci='e8e2d6', cicek='d8d0c4', sac='2a1a12').items()): A[800:832, i * 32:i * 32 + 32] = hexc(c); SW[k] = np.array([(i * 32 + 16) / ATL, 816 / ATL])
    bv = mt(bP[:13380][(np.abs(bP[:13380, 1] - yw) < .22) & (arms[:13380] < .2)]); wx = np.abs(bv[:, 0]).max(); wz0, wz1 = bv[:, 2].min(), bv[:, 2].max(); wc = np.array([0, wy, (wz0 + wz1) / 2]); wz = (wz1 - wz0) / 2
    # ətək: büzməli, arxada quyruqlu
    nv, nu = 27, 235; v = np.linspace(0, 1, nv)[:, None]; a = np.linspace(0, 2 * np.pi, nu)[None]; sa, ca = np.sin(a), np.cos(a); k = np.interp(v, [0, .06, .16, .35, .65, 1], [0, .16, .36, .60, .82, 1.]); bk = np.clip(-ca, 0, 1); ple = np.sin(a * 13 + 1.2 * np.sin(a * 2)) * (.012 + .030 * v) * ss(0, .12, v)
    rx = (wx + .010) + (.47 - wx) * k + ple; rz = (wz + .010) + (.42 - wz) * k + ple + .50 * v ** 2.1 * bk ** 1.6; X = rx * sa; Z = wc[2] + rz * ca; Y = wy + .012 - (wy - .035) * v ** 1.02 - .035 * np.clip(ca, 0, 1) ** 6 * (1 - v) + 0 * a; P = np.stack([X, Y, Z], -1)
    s4 = (a / (2 * np.pi) * 6); uu = np.abs((s4 % 2) - 1); uv = np.stack([(512 + 3 + uu * 506 + 0 * v) / ATL, (3 + v * 506 + 0 * a) / ATL], -1); wl = .16 * ss(.15, .8, v); fw = ss(-.2, .8, ca); bw = ss(-.2, .8, -ca); v_ = ss(.05, .75, v)
    put(P, uv, {'legL': wl * ss(-.3, .5, sa) * fw, 'legR': wl * ss(-.3, .5, -sa) * fw, 'etekO': .75 * v_ * fw, 'etekA': .9 * v_ * bw, 'hips': 1 - (.75 * v_ * fw + .9 * v_ * bw) * .98 - wl * fw * .9 + .02}, flip=True)
    P2 = P.copy(); P2[..., 0] *= .985; g_ = (slice(8, None, 2), slice(None, None, 3)); O_, A_ = .75 * v_ * fw, .9 * v_ * bw; put(P2[g_], uv[g_], {'etekO': O_[g_], 'etekA': A_[g_], 'hips': (1 - (O_ + A_) * .98 + .02)[g_]}) # iç üzü
    # qırmızı lent (bel), arxada bant
    bl = np.stack([np.stack([(wx + d) * np.sin(-a[0]), np.full(nu, wy + h) - .03 * np.clip(np.cos(a[0]), 0, 1) ** 6, wc[2] + (wz + d) * np.cos(-a[0])], -1) for h, d in ((-.006, .012), (0, .021), (.030, .021), (.036, .010))]); put(bl, SW['lent'], {'spine': .5, 'hips': .5}, flip=True)
    zb = wc[2] - wz - .035
    for sg in (-1, 1):
        put(dense(tube(np.array([(0, wy + .015, zb), (sg * .05, wy + .055, zb - .02), (sg * .10, wy + .030, zb - .015), (sg * .07, wy - .012, zb - .02), (0, wy + .012, zb - .01)]), np.array([.008, .020, .024, .018, .008]), np.full(5, .006), 7), 2, 4), SW['lent'], 'hips'); n = 9; t_ = np.linspace(0, 1, n)
        T_ = tube(np.stack([sg * (.02 + .10 * t_), wy + .01 - .44 * t_, zb - .03 - .37 * t_ ** 1.15], -1), .020 + .008 * t_, np.full(n, .004), 6); T_ = dense(T_, 1, 3); k_ = np.clip((wy - T_[..., 1]) / .44, 0, 1) * .8; put(T_, SW['lent2'], {'hips': 1 - k_, 'etekA': k_})
    # beldəki və başdakı ağ çiçəklər, mirvari
    def flower(c, n, r, b):
        n = np.asarray(n, float) / np.linalg.norm(n); R = to(np.array([0, 0, 1.]), n + 1e-6); th = np.linspace(0, 2 * np.pi, 21); rr = r * (.66 + .34 * np.abs(np.cos(th * 2.5))); put(np.stack([np.stack([rr * s * np.cos(th), rr * s * np.sin(th), np.full(21, z)], -1) @ R.T + c for s, z in ((1., .25 * r), (.55, .30 * r), (.25, .1 * r))]), SW['cicek'], b); put(ell((0, 0, r * .22), (r * .17,) * 3, 7, 4) @ R.T + c, SW['inci'], b)
    for q in np.linspace(-1.15, 1.15, 11): flower([(wx + .030) * math.sin(q), wy - .012 - .035 * math.cos(q) ** 6, wc[2] + (wz + .030) * math.cos(q)], [math.sin(q), .35, math.cos(q)], .024 + .008 * (int(q * 9) % 2), 'hips')
    hh = hv[hv[:, 1] > mt(ey)[1] + .05]; hx = np.abs(hh[:, 0]).max(); hz = (hh[:, 2].max() + hh[:, 2].min()) / 2; hr = (hh[:, 2].max() - hh[:, 2].min()) / 2
    for q in np.linspace(-1.45, 1.45, 13): flower([(hx + .012) * math.sin(q), top - .045 + .025 * math.cos(q), hz + (hr + .002) * math.cos(q) * .62 - .01], [math.sin(q), .8, math.cos(q)], .017 + .006 * (abs(int(q * 7)) % 2), 'head')
    for sg in (-1, 1): # gicgahdan düşən qıvrım tellər
        for k, (dz, ln, w0) in enumerate(((.030, .30, .013), (.005, .36, .015), (-.022, .33, .014))):
            t_ = np.linspace(0, 1, 13); ph = t_ * 11 + k * 2; T_ = tube(np.stack([sg * (hx * .93 + .018 * t_ + .012 * np.sin(ph) * ss(.1, .4, t_)), mt(ey)[1] + .045 - ln * t_, hz + dz + .035 * np.sin(t_ * 3) + .012 * np.cos(ph) * ss(.1, .4, t_)], -1), w0 * (1 - .75 * t_ ** 3), w0 * .8 * (1 - .75 * t_ ** 3), 6); T_ = dense(T_, 2, 3); k_ = np.clip((mt(ey)[1] - .05 - T_[..., 1]) / .2, 0, 1); put(T_, SW['sac'], {'head': 1 - k_, 'chest': k_})
    M.V, M.N, M.UV, M.F, M.J, M.WT = map(np.vstack, (Vb, Nb, Ub, Fb, Jb, Wb)); M.J = M.J.astype(np.uint8); M.WT = M.WT.astype(np.float32)
    # ---- duruşlar: əl və ayaqlar hədəfə IK ilə çatır ----
    grip = lambda s: J['hand' + s] + (mt(H.joint('finger3-1.' + s)) - J['hand' + s]) * .95; HR = {}
    def solve(hip, tw, lean, head, feet, hands, veil, back, front, hd={}):
        R, T, q = {}, {}, {}; R['hips'] = rotm(lean * .4, tw, 0); T['hips'] = J['hips'] + hip; q['@hips'] = tuple(hip); R['spine'] = rotm(lean * .7, -tw * .2, 0); R['chest'] = rotm(lean, -tw, 0); R['neck'] = rotm(lean * .5 + head[0] * .4, head[1] * .5, 0); R['head'] = rotm(*head)
        for b in ('spine', 'chest', 'neck', 'head'): T[b] = T[PAR[b]] + R[PAR[b]] @ (J[b] - J[PAR[b]])
        def ik(a, b, c, root, tgt, hint):
            p = T[root] + R[root] @ (J[a] - J[root]); l1 = np.linalg.norm(J[b] - J[a]); l2 = np.linalg.norm(J[c] - J[b]); d = tgt - p; L = min(np.linalg.norm(d), (l1 + l2) * .995); u = d / np.linalg.norm(d); h = hint - (hint @ u) * u; h /= np.linalg.norm(h); ca = np.clip((l1 ** 2 + L ** 2 - l2 ** 2) / (2 * l1 * L), -1, 1); e = p + u * l1 * ca + h * l1 * math.sqrt(1 - ca ** 2); w = p + u * L
            R[a] = to(R[root] @ (J[b] - J[a]), e - p) @ R[root]; R[b] = to(R[a] @ (J[c] - J[b]), w - e) @ R[a]; T[a] = p; T[b] = e; T[c] = w
        for s, sg in (('L', 1), ('R', -1)):
            ik('leg' + s, 'shin' + s, 'foot' + s, 'hips', J['foot' + s] * [.8, 1, 1] + feet[s][0], np.array([0, .1, 1.])); R['foot' + s] = rotm(feet[s][1], 0, 0)
            ik('arm' + s, 'fore' + s, 'hand' + s, 'chest', np.asarray(hands[s], float), np.array([sg * .9, -.8, -.5])); R['hand' + s] = (to(R['fore' + s] @ (J['hand' + s] - J['fore' + s]), np.asarray(hd[s], float)) @ R['fore' + s]) if s in hd else R['fore' + s]
        R['duvaq'] = R['head'] @ rotm(*veil); R['etekA'] = R['hips'] @ rotm(*back); R['etekO'] = R['hips'] @ rotm(*front)
        for b in AL: q[b] = euler((R[PAR[b]].T if PAR[b] in R else np.eye(3)) @ R[b])
        HR.update(R); return q
    sh = J['armL'][1]
    def feet(t):
        o = {}
        for s, d in (('L', 0.), ('R', .5)):
            w = 2 * np.pi * (t + d); o[s] = (np.array([0, .02 + .16 * max(0, math.sin(w)) ** 1.3, .20 * math.cos(w) - .03]), 14 - 22 * math.cos(w))
        return o
    def run(t, rh=None, tw=0.):
        w = 2 * np.pi * t; s = math.sin(w); s2 = math.sin(2 * w); hl = (.33, wy - .16 + .015 * s2, .24); hr_ = (-.36, sh + .10 + .05 * s, .20 + .03 * s2) if rh is None else rh
        return solve(np.array([0, -.035 + .028 * s2, 0]), 7 * s + tw, 11, (-2 + 2 * s2, -4 * s, 2 * s), feet(t), dict(L=hl, R=hr_), (-26 + 7 * math.sin(2 * w + 1), 0, 6 * s), (-9 + 5 * math.sin(2 * w + .6), 6 * s, 3 * s), (-7 + 5 * math.sin(2 * w), 0, 4 * s), dict(R=(-.15, 1., .25)))
    run(0.); g0 = grip('R'); RB = HR['handR'].T @ rotm(16, 0, 10); fist = g0 - J['handR']
    M.anim('Run', .62, run, 24)
    KT = np.array([(0, -.36, sh + .10, .20), (.30, -.34, sh + .30, -.16), (.42, -.30, sh + .34, -.12), (.56, -.16, sh + .26, .36), (.70, -.10, sh - .06, .46), (1, -.36, sh + .10, .20)])
    def throw(t): return run(t * 1.5, tuple(np.interp(t, KT[:, 0], KT[:, k]) for k in (1, 2, 3)), float(np.interp(t, [0, .32, .56, .75, 1], [0, 16, -20, -14, 0])))
    M.anim('Throw', .93, throw, 24, False)
    st = {s: (np.array([0, 0, z]), 0.) for s, z in (('L', .05), ('R', -.03))}
    def stand(t): w = 2 * np.pi * t; b = math.sin(w); return solve(np.array([0, -.012 + .004 * b, 0]), 5 * b, 5 + b, (10 + 2 * math.sin(2 * w), 8 * b, 0), st, dict(L=(.21, wy + .02, .06), R=(-.24, sh - .02 + .03 * math.sin(4 * w), .36)), (-4 + 2 * b, 0, 2 * b), (1.5 * b, 0, b), (1.5 * b, 0, -b), dict(R=(.05 + .30 * math.sin(4 * w), 1., .3)))
    M.anim('Stand', 2.0, stand, 14); M.albedo, M.normal = A, NM; M.write(f'{OUT}/models/gelin.glb', True, embed=False)
    for q_, a_ in (('_a', A), ('_n', NM)): im = Image.fromarray((np.clip(a_, 0, 1) * 255 + .5).astype(np.uint8)); (im if q_ == '_a' else im.resize((512, 512), 1)).save(f'{OUT}/textures/gelin{q_}.png', optimize=True)
    json.dump(dict(fist=[round(float(x), 4) for x in fist], rot=[round(float(x), 5) for x in RB.T.ravel()]), open(f'{OUT}/models/gelin.json', 'w')); print('gelin tris', len(M.F), 'verts', len(M.V), 'boy', round(top, 2))
    # duvaq: başdan arxaya tökülən nazik tül (duvaq sümüyünün yerli koordinatı)
    sv = S(); n, h = 49, 29; u = np.linspace(-1, 1, n)[None]; v = np.linspace(0, 1, h)[:, None]; wd = np.interp(v, [0, .08, .25, 1], [.05, .085, .12, .30]); an = u * np.interp(v, [0, .3, 1], [1.25, .95, .70]); rp = .018 * np.sin(u * 15 + 1) * ss(.05, .5, v)
    P = np.stack([wd * np.sin(an) * 1.08, .040 - .96 * v ** 1.12 - .035 * (1 - np.cos(an)) * ss(.0, .1, v) + .02 * ss(.12, 0, v), -(wd * np.cos(an) * np.interp(v, [0, .1, .3, 1], [.4, 1.25, 1.25, .95]) + .16 * v ** 1.5 + rp) + .055 * ss(.14, 0, v)], -1); sv.grid('duvaq', P); g = sv.g['duvaq']; sv.write('gelin_duvaq', 0)

def bouquet():
    S.HD = (2, 1); s = S(); r2 = np.random.default_rng(4); cols = ['f7e6df', 'e8a0a8', 'c8283a', 'fbf3e8', 'd9596a']; R0 = .085; pts = []
    for i in range(19): # günbəz üzrə güllər
        y = 1 - i / 18 * .92; rr = math.sqrt(1 - y * y); a = i * 2.39996; pts.append(np.array([rr * math.cos(a), y, rr * math.sin(a)]))
    for i, d in enumerate(pts):
        c = W(cols[(i * 3 + i // 4) % 5]); R = to(np.array([0, 1., 0]), d + 1e-6); r = .034 + .006 * r2.random(); th = np.linspace(0, 2 * np.pi, 19); lay = []
        for k, (q, z) in enumerate(((.02, .30), (.30, .52), (.22, .30), (.55, .50), (.45, .18), (.85, .34), (1.0, .02), (.80, -.35), (.3, -.55))): w = 1 + .10 * np.sin(th * (3 if k < 4 else 5) + k * 1.3) * (q > .1); lay.append(np.stack([r * q * w * np.cos(-th), np.full(19, r * z), r * q * w * np.sin(-th)], -1))
        P = np.stack(lay)[::-1] @ R.T + d * R0 * [1, .8, 1] + [0, .17, 0]; dk = np.array([.95, .9, .85, 1., .55, 1.02, .5, .8, .45])[:, None, None]; s.grid('paint', P, col=np.clip(np.broadcast_to(c * dk, P.shape).reshape(-1, 3), 0, 1))
    for i in range(12): # yarpaqlar
        a = i * np.pi / 6 + .2; d = np.array([math.cos(a), 0, math.sin(a)]); e = np.array([-d[2], 0, d[0]]); q = [d * .05 + [0, .15, 0], d * .105 + [0, .165 + .02 * (i % 2), 0], d * .155 + [0, .15 + .03 * (i % 3), 0]]; w = (.004, .024, .002); P = np.stack([np.stack([p - e * k, p + [0, .006, 0], p + e * k]) for p, k in zip(q, w)]); s.grid('paint', P, col=W('3f7a34')); s.grid('paint', P[:, ::-1], col=W('2f5f28'))
    th = np.linspace(0, 2 * np.pi, 17); con = [(.012, -.13), (.020, -.02), (.034, .05), (.085, .14), (.10, .155)]; w = 1 + .08 * np.sin(th * 8); s.grid('paint', np.stack([np.stack([r * w * np.cos(-th), np.full(17, y), r * w * np.sin(-th)], -1) for r, y in con]), col=W('fbf6ea')); s.tube('paint', [(0, -.03, 0), (0, .02, 0)], .029, 10, col=W('b3121c'))
    for sg in (-1, 1): s.tube('paint', [(0, 0, .028), (sg * .03, -.05, .040), (sg * .025, -.13, .036)], [.008, .011, .005], 5, col=W('b3121c'))
    s.write('buket', .10); S.HD = (1, 1)
if __name__ == '__main__': bride(); bouquet()
