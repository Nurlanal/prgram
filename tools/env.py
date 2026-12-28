"""Kend muhiti: binalar, agaclar, maneeler, bonuslar ve 40 m-lik kuce seqmentleri -> GLB (material adina gore bolunmus)."""
import sys
from lib import *
OUT = sys.argv[1]; SEG = 40.0
class S:
    """statik mesh: material -> (pos, nrm, uv, col)"""
    HD = (1, 1); BV = 0. # sıxlıq (çevrə, uzunluq) və taxtaların yumru kənarı
    def __init__(s): s.g = {}
    def tri(s, m, P, N, UV, C, F):
        if m == 'metal': m = 'paint'; C = np.full(3, .58)
        g = s.g.setdefault(m, [[], [], [], [], [], 0]); P = np.asarray(P, float).reshape(-1, 3); C = np.asarray(C, float); C = np.broadcast_to(C, (len(P), 3)) if C.ndim < 2 else C
        g[0].append(P); g[1].append(np.asarray(N, float).reshape(-1, 3)); g[2].append(np.asarray(UV, float).reshape(-1, 2)); g[3].append(C); g[4].append(np.asarray(F) + g[5]); g[5] += len(P)
    def quad(s, m, a, b, c, d, scale=1.0, col=(1, 1, 1), sub=1.4, uv=None, n=None):
        """a-b alt kenar, d-c ust kenar (saat eqrebinin eksi)"""
        a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]; lu = max(np.linalg.norm(b - a), np.linalg.norm(c - d)); lv = max(np.linalg.norm(d - a), np.linalg.norm(c - b)); nu, nv = max(1, round(lu / sub)), max(1, round(lv / sub))
        u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); u = u[..., None]; v = v[..., None]; P = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
        if n is None: n = np.cross(b - a, d - a) + np.cross(c - b, a - b) * 0; n = n / (np.linalg.norm(n) + 1e-9)
        UV = np.concatenate([u * lu / scale, -v * lv / scale], -1) if uv is None else np.concatenate([uv[0] + u * (uv[2] - uv[0]), uv[3] + v * (uv[1] - uv[3])], -1)
        i = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1); A, B, C, D = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); s.tri(m, P, np.tile(n, (P.shape[0] * P.shape[1], 1)), UV, col, np.vstack([np.c_[A, B, C], np.c_[A, C, D]]))
    def box(s, m, c, z, scale=1.0, col=(1, 1, 1), rot=(0, 0, 0), sub=1.4, faces='xXyYzZ'):
        c = np.asarray(c, float); h = np.asarray(z, float) / 2; R_ = rotm(*rot); bv = min(S.BV, h.min() * .45)
        if bv > 0: return s.bevel(m, c, h, R_, bv, scale, col, sub, faces)
        p = lambda x, y, z_: c + R_ @ (np.array([x, y, z_]) * h)
        q = dict(Z=((-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)), z=((1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1)), X=((1, -1, 1), (1, -1, -1), (1, 1, -1), (1, 1, 1)), x=((-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)), Y=((-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1)), y=((-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)))
        for f in faces: s.quad(m, *[p(*k) for k in q[f]], scale=scale, col=col, sub=sub)
    def bevel(s, m, c, h, R_, b, scale, col, sub, faces):
        """kənarları yumrulanmış qutu: hər üz + 45 dərəcəlik haşiyə, normallar hamar"""
        for ax in range(3):
            u_, v_ = (ax + 1) % 3, (ax + 2) % 3
            if h[u_] < h[v_]: u_, v_ = v_, u_
            for sg in (-1, 1):
                if 'xyz'[ax] not in faces.lower(): continue
                g = lambda H: np.unique(np.r_[-H, -H + b * .5, -H + b, np.linspace(-H + b, H - b, max(2, round(2 * H / sub) + 1)), H - b, H - b * .5, H]); U, V = np.meshgrid(g(h[u_]), g(h[v_])); q = np.zeros(U.shape + (3,)); q[..., u_] = U; q[..., v_] = V; q[..., ax] = sg * h[ax]
                k = np.clip(q, -(h - b), h - b); d = q - k; n = d / (np.linalg.norm(d, axis=-1, keepdims=True) + 1e-12); P = k + n * b; i = np.arange(U.size).reshape(U.shape); A, B, C, D = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); F = np.vstack([np.c_[A, B, C], np.c_[A, C, D]]); p = P.reshape(-1, 3); fn = np.cross(p[F[0, 1]] - p[F[0, 0]], p[F[0, 2]] - p[F[0, 0]])
                e = np.zeros(3); e[ax] = sg; mid = F[len(F) // 4]; fn = np.cross(p[mid[1]] - p[mid[0]], p[mid[2]] - p[mid[0]]); F = F if fn @ e > 0 else F[:, ::-1]; s.tri(m, p @ R_.T + c, n.reshape(-1, 3) @ R_.T, np.stack([(U + h[u_]) / scale, -(V + h[v_]) / scale], -1), col, F)
    def grid(s, m, P, uvs=(1, 1), col=(1, 1, 1), uvfn=None):
        P = np.asarray(P, float); ku, kv = S.HD
        if ku > 1 or kv > 1:
            if not callable(col) and np.ndim(col) == 2: col = lin(lin(np.asarray(col).reshape(P.shape), kv).transpose(1, 0, 2), ku).transpose(1, 0, 2).reshape(-1, 3)
            P = dense(P, ku, kv)
        nv, nu = P.shape[:2]; i = np.arange(nv * nu).reshape(nv, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); F = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); p = P.reshape(-1, 3)
        fn = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-10; F = F[ok]; fn = fn[ok]; _, inv = np.unique(np.round(p, 5), axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((inv.max() + 1, 3))
        for k in range(3): np.add.at(n, inv[F[:, k]], fn)
        n = n[inv]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; u, v = np.meshgrid(np.linspace(0, uvs[0], nu), np.linspace(0, uvs[1], nv)); C = col(p) if callable(col) else col
        s.tri(m, p, n, np.stack([u, v], -1) if uvfn is None else uvfn(p), C, F)
    def tube(s, m, path, r, nu=8, uvs=None, col=(1, 1, 1), rb=None, ref=(0, 0, 1), **k):
        P = np.asarray(path, float); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); r = np.asarray(r, float); s.grid(m, tube(P, r, r if rb is None else rb, nu, ref=ref, **k), uvs or (max(1, round(float(np.max(r)) * 6)), max(1, L)), col)
    def card(s, m, c, w, h, yaw, pitch=0, col=(1, 1, 1), n=None, uv=(0, 0, 1, 1)):
        R_ = rotm(0, yaw, 0) @ rotm(pitch, 0, 0); c = np.asarray(c, float); p = lambda x, y: c + R_ @ np.array([x * w / 2, y * h / 2, 0]); s.quad(m, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), col=col, sub=99, uv=uv, n=n)
    def add(s, o, pos=(0, 0, 0), yaw=0, sc=1.0):
        R_ = rotm(0, yaw, 0)
        for m, g in o.g.items():
            t = s.g.setdefault(m, [[], [], [], [], [], 0]); base = t[5]
            for P, N, U, C, F in zip(*g[:5]): t[0].append(P * sc @ R_.T + pos); t[1].append(N @ R_.T); t[2].append(U); t[3].append(C); t[4].append(F + base); t[5] += len(P)
        return s
    def write(s, name, ao=1.2, rays=18, rough=None):
        M = {k: [np.vstack(g[0]), np.vstack(g[1]), np.vstack(g[2]), np.vstack(g[3]).copy(), np.vstack(g[4])] for k, g in s.g.items()}
        if ao:
            V = []; F = []; o = 0
            for k, (P, N, U, C, f) in M.items():
                if k in ('leaf', 'leaf_dark', 'needle', 'flower', 'tuft', 'wire', 'pool', 'palma'): continue
                V.append(P); F.append(f + o); o += len(P)
            if not V: V = [np.zeros((3, 3))]; F = [np.array([[0, 1, 2]])]
            bvh = BVHTree.FromPolygons(np.vstack(V).tolist(), np.vstack(F).tolist()); g = np.random.default_rng(1); d = g.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); ground = -.02
            for k, (P, N, U, C, f) in M.items():
                if k in ('leaf', 'leaf_dark', 'needle', 'flower', 'tuft', 'wire', 'glow', 'pool', 'palma', 'cam', 'deniz', 'alov', 'isiq', 'isiq2', 'fara', 'tabela', 'ekran', 'bayraq'): continue
                a = np.ones(len(P)); key = {}
                for i in range(len(P)):
                    kk = tuple(np.round(np.r_[P[i], N[i]], 2))
                    if kk in key: a[i] = key[kk]; continue
                    dd = d + N[i] * 1.05; org = Vector(P[i] + N[i] * .03 + 0 * d[0]); h = 0
                    for r_ in dd:
                        q = bvh.ray_cast(org, Vector(r_), ao)
                        if q[0] is not None: h += 1 - .5 * q[3] / ao
                        elif r_[1] < 0 and (P[i][1] - ground) < ao * .5 and k not in ('grass',): h += .55
                    a[i] = 1 - .85 * h / rays; key[kk] = a[i]
                C *= a[:, None]
        buf = bytearray(); views = []; acc = []
        def ac(a, ct, ty, tg, mm=False, norm=False):
            b = a.tobytes()
            while len(buf) % 4: buf.append(0)
            views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), target=tg)); buf.extend(b); q = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=ty)
            if mm: q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
            if norm: q['normalized'] = True
            acc.append(q); return len(acc) - 1
        pr = []; mats = []; tr = 0
        for k, (P, N, U, C, f) in M.items():
            c4 = (np.clip(np.c_[C, np.ones(len(C))], 0, 1) * 255).astype(np.uint8); tr += len(f)
            pr.append(dict(attributes=dict(POSITION=ac(P.astype(np.float32), 5126, 'VEC3', 34962, True), NORMAL=ac(N.astype(np.float32), 5126, 'VEC3', 34962), TEXCOORD_0=ac(U.astype(np.float32), 5126, 'VEC2', 34962), COLOR_0=ac(c4, 5121, 'VEC4', 34962, norm=True)), indices=ac(f.astype(np.uint32).ravel(), 5125, 'SCALAR', 34963), material=len(mats))); mats.append(dict(name=k, doubleSided=k in ('leaf', 'leaf_dark', 'needle', 'flower', 'tuft', 'palma')))
        while len(buf) % 4: buf.append(0)
        g = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name=name, mesh=0)], meshes=[dict(name=name, primitives=pr)], materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))]); j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4)
        with open((f'{OUT}/../assets/props/{name}.glb' if name[:2] == 'p_' else f'{OUT}/models/{name}.glb'), 'wb') as fo: fo.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + buf)
        print(name, tr, 'tris', len(M), 'mats')
W = hexc
# ================= binalar (on teref +Z) =================
CELL = dict(d_dark=(0, 0, 256, 512), d_brown=(256, 0, 256, 512), d_red=(512, 0, 256, 512), d_grey=(768, 0, 256, 512), w_shut=(1024, 0, 384, 512), w_brown=(1408, 0, 384, 512), d_gate=(1792, 0, 256, 512), w_bars=(0, 512, 768, 512), w_blue=(768, 512, 512, 512), w_white=(1280, 512, 512, 512))
STYLE = {}
def photo(s, k, x, y, z, w, h, flip=False):
    """foto atlasından bir xana (qapı/pəncərə) - z müstəvisində düzbucaqlı"""
    a, b, c, d = CELL[k]; e = 2.; u = ((a + e) / 2048, (b + e) / 1024, (a + c - e) / 2048, (b + d - e) / 1024); u = (u[2], u[1], u[0], u[3]) if flip else u
    s.quad('front', (x - w / 2, y - h / 2, z), (x + w / 2, y - h / 2, z), (x + w / 2, y + h / 2, z), (x - w / 2, y + h / 2, z), uv=u, sub=9)
def window(s, x, y, z, w=.9, h=1.1, fr='6a4a2c', rot=0, sh=None, k=None):
    k = k or STYLE.get('win', 'w_brown'); W2 = {'w_bars': 1.95, 'w_blue': 1.45, 'w_white': 1.35, 'w_shut': 1.05}.get(k, 1.08) * w; H2 = h * {'w_blue': 1.32, 'w_white': 1.28}.get(k, 1.08); c = W(fr)
    if k == 'w_bars': # açıq qapaqlar bir az irəli
        photo(s, k, x, y, z + .045, W2, H2)
    else: photo(s, k, x, y, z + (.03 if k in ('w_blue', 'w_white') else .02), W2, H2)
    if k in ('w_brown', 'w_shut'):
        for dx in (-W2 / 2, W2 / 2): s.box('planks', (x + dx, y, z + .05), (.10, H2 + .1, .14), .8, sub=9)
        s.box('planks', (x, y + H2 / 2 + .05, z + .06), (W2 + .3, .13, .18), .8, sub=9)
    elif k == 'w_bars': s.box('planks', (x, y + H2 / 2 + .05, z + .06), (W2 * .56, .12, .20), .8, sub=9)
    s.box('stone', (x, y - H2 / 2 - .05, z + .09), (min(W2, w * 1.3) + .25, .10, .28), 1.6, sub=9)
def door(s, x, z, w=1.05, h=2.05, col='7a5230', k=None):
    k = k or STYLE.get('door', 'd_brown'); photo(s, k, x, h / 2 + .06, z + .06, w, h)
    for dx in (-w / 2 - .06, w / 2 + .06): s.box('planks', (x + dx, h / 2, z + .06), (.14, h + .1, .18), .9, sub=2)
    s.box('planks', (x, h + .10, z + .07), (w + .42, .16, .22), .9, sub=2); s.box('stone', (x, .07, z + .28), (w + .5, .16, .6), 1.6)
def hip(s, w, d, y, h, ov=.45, m='roof', sc=2.0, ridge=.5):
    a, b = w / 2 + ov, d / 2 + ov; r = max(0, a - b * (2 * ridge)); y0 = y - .10; A, B, C, D = (-a, y0, b), (a, y0, b), (a, y0, -b), (-a, y0, -b); E, F = (-r, y + h, 0), (r, y + h, 0)
    s.quad(m, A, B, F, E, sc, sub=1.6); s.quad(m, C, D, E, F, sc, sub=1.6); s.quad(m, B, C, F, F, sc, sub=1.6); s.quad(m, D, A, E, E, sc, sub=1.6); s.box('planks', (0, y0 - .05, 0), (2 * a, .10, 2 * b), 1.4, faces='yxXzZ')
    s.tube('roof', [E, F] if r > .1 else [(-.1, y + h, 0), (.1, y + h, 0)], .11, 8, ref=(0, 1, 0)); 
    for p, q in ((A, E), (B, F), (C, F), (D, E)): s.tube('roof', [np.array(p), np.array(q)], .085, 6, ref=(0, 1, .01))
def gable(s, w, d, y, h, ov=.4, m='roof', sc=2.0, wall='stone', ws=1.8):
    a, b = w / 2 + ov, d / 2 + ov; y0 = y - ov * h / (d / 2); s.quad(m, (-a, y0, b), (a, y0, b), (a, y + h, 0), (-a, y + h, 0), sc); s.quad(m, (a, y0, -b), (-a, y0, -b), (-a, y + h, 0), (a, y + h, 0), sc)
    s.quad('planks', (a, y0 - .05, b), (-a, y0 - .05, b), (-a, y + h - .06, 0), (a, y + h - .06, 0), 1.4); s.quad('planks', (-a, y0 - .05, -b), (a, y0 - .05, -b), (a, y + h - .06, 0), (-a, y + h - .06, 0), 1.4)
    for sg in (1, -1):
        x = w / 2 * sg; p = [(x, y, d / 2 * sg), (x, y, -d / 2 * sg), (x, y + h, 0)]; n = (sg, 0, 0); s.tri(wall, p, [n] * 3, [(0, 0), (d / ws, 0), (d / ws / 2, -h / ws)], (.9, .9, .9), [[0, 1, 2]])
        for z in (b, -b): s.box('planks', ((a - .02) * sg, y0 + (h + y - y0) / 2 - .02, z / 2), (.07, .20, np.hypot(b, y + h - y0)), 1.0, rot=(np.degrees(np.arctan2(y + h - y0, b)) * (1 if z > 0 else -1), 0, 0))
def chimney(s, x, y, z): s.box('stone', (x, y, z), (.5, 1.2, .5), 1.2); s.box('roof', (x, y + .66, z), (.66, .12, .66), 1.0)
def house_a():
    s = S(); w, d, h = 7.0, 5.2, 2.9; s.box('stone', (0, h / 2, 0), (w, h, d), 1.9, faces='xXzZ'); hip(s, w, d, h, 1.7); chimney(s, 1.9, h + 1.2, -.6); door(s, 0, d / 2)
    for x in (-2.2, 2.2): window(s, x, 1.55, d / 2)
    for sg in (-1, 1):
        t = S(); window(t, 0, 1.55, 0); s.add(t, (sg * w / 2, 0, 0), 90 * sg)
    s.box('planks', (0, 2.45, d / 2 + .75), (2.6, .08, 1.6), 1.2, rot=(9, 0, 0)); 
    for x in (-1.15, 1.15): s.box('planks', (x, 1.18, d / 2 + 1.4), (.12, 2.36, .12), 1.0)
    s.box('planks', (2.3, .45, d / 2 + .35), (1.5, .07, .4), 1.); s.box('planks', (1.7, .22, d / 2 + .35), (.08, .44, .36), 1.); s.box('planks', (2.9, .22, d / 2 + .35), (.08, .44, .36), 1.); return s
def arch(s, m, x, y, z, w, h, dp, col=(1, 1, 1)):
    a = np.linspace(0, np.pi, 11); s.tube(m, [(x + w / 2 * math.cos(q), y + h + w * .42 * math.sin(q), z) for q in a], .10, 5, col=col, ref=(0, 0, 1), rb=dp)
def pot(s, x, y, z, k=1.0, m='flower', seed=0):
    s.tube('paint', [(x, y, z), (x, y + .05 * k, z), (x, y + .26 * k, z), (x, y + .32 * k, z)], [.11 * k, .125 * k, .17 * k, .19 * k], 9, col=W('a9552f')); foliage(s, m, (x, y + .47 * k, z), .13 * k, 4, .62 * k, np.random.default_rng(seed), flat=.8)
def rug(s, a, b, h, z0, col=(1, 1, 1)):
    """divardan / meheccerden asilan xalca: a-b yuxari kenar"""
    a, b = np.array(a, float), np.array(b, float); n = np.cross(b - a, [0, 1., 0]); n = -n / np.linalg.norm(n); u, v = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 6)); P = a + (b - a) * u[..., None]; P = P + np.array([0, -1., 0]) * ((1 - v) * h)[..., None] + n * (z0 + .025 * np.sin(u * 9 + v * 3) * (1 - v))[..., None]; s.grid('carpet', P, uvfn=lambda p: np.stack([u.ravel(), 1 - v.ravel()], -1), col=col)
def house2(col='efe0bd', trim='3f6d78', sh=None, stone=True, w=8.0, d=5.2, ov=1.35, rugs=1, seed=0):
    s = S(); s.box('stone', (0, 1.45, 0), (w, 2.9, d), 1.7, faces='xXzZ') if stone else s.box('plaster', (0, 1.45, 0), (w, 2.9, d), 2.8, faces='xXzZ', col=W(col))
    if not stone: s.box('stone', (0, .32, 0), (w + .14, .64, d + .14), 1.7, faces='xXzZY')
    z = d / 2; f = z + ov; s.box('plaster', (0, 4.25, 0), (w, 2.7, d), 2.8, faces='xXzZ', col=W(col)); s.box('planks', (0, 2.92, ov / 2), (w + .25, .20, d + ov + .15), 1.4); hip(s, w + .1, d + ov, 5.75, 1.75, .55); s_ = S()
    # damı eyvana doğru sürüşdür
    for k in ('roof', 'planks'): pass
    door(s, -1.15, z, 1.1, 2.1, '6d4526'); window(s, 1.35, 1.62, z, .95, 1.15, trim, sh=sh); window(s, -3.05, 1.62, z, .85, 1.1, trim, sh=sh); window(s, 3.1, 1.62, z, .7, 1.1, trim)
    t = S(); door(t, 0, 0, .95, 2.0, trim); s.add(t, (0, 3.02, z)); [window(s, x, 4.32, z, 1.05, 1.35, trim, sh=sh) for x in (-2.35, 2.35)]
    px = np.linspace(-w / 2 + .1, w / 2 - .1, 5)
    for x in px: s.box('planks', (x, 4.35, f), (.15, 2.75, .15), 1.); s.box('planks', (x, 5.45, f), (.62, .12, .13), 1.); s.box('planks', (x, 5.30, f), (.38, .12, .12), 1.)
    for x in px[[0, 2, 4]]: s.box('planks', (x, 1.45, f), (.20, 2.9, .20), 1.); s.box('stone', (x, .15, f), (.36, .30, .36), 1.2)
    s.box('planks', (0, 3.94, f), (w, .10, .13), 1.); s.box('planks', (0, 3.12, f), (w, .08, .10), 1.)
    for x in np.linspace(-w / 2 + .25, w / 2 - .25, 30): s.box('paint', (x, 3.52, f), (.055, .78, .055), col=W('8a5e38'), sub=9, faces='xXZ')
    g = np.random.default_rng(seed)
    for i in range(rugs): x = px[1 + i * 2] - .9 + g.uniform(-.1, .2); rug(s, (x, 4.01, f), (x + 1.35, 4.01, f), 1.25, .10)
    for x in (px[0] + .55, px[3] - .5, px[4] - .4): pot(s, x, 4.0, f - .02, .8, 'flower', int(x * 9 + 50) % 97)
    for sg in (-1, 1): t = S(); window(t, 0, 4.3, 0, .95, 1.2, trim, sh=sh); window(t, 0, 1.6, 0, .8, 1.0, trim); s.add(t, (sg * w / 2, 0, 0), 90 * sg)
    pot(s, -2.0, 0, f - .15, 1.35, 'flower', 3); pot(s, .2, 0, z + .35, 1.2, 'leaf', 4); chimney(s, -2.2, 6.95, -.6); return s
def house1(col='cfe0dc', trim='2f6c8a', sh='3f86a0', w=7.2, d=5.0):
    s = S(); h = 3.0; z = d / 2; s.box('plaster', (0, h / 2, 0), (w, h, d), 2.8, faces='xXzZ', col=W(col)); s.box('stone', (0, .35, 0), (w + .14, .70, d + .14), 1.7, faces='xXzZY')
    for x in (-w / 2, w / 2): 
        for i in range(7): s.box('stone', (x * 1.004, .9 + i * .33, z * 1.004), (.44 if i % 2 else .30, .31, .30 if i % 2 else .44), 1.3, sub=9)
    hip(s, w, d, h, 1.65, .5); door(s, 0, z + .04, 1.1, 2.1, trim); [window(s, x, 1.75, z, 1.0, 1.2, trim, sh=sh) for x in (-2.15, 2.15)]; chimney(s, 1.7, h + 1.25, -.5)
    for sg in (-1, 1): t = S(); window(t, 0, 1.7, 0, .95, 1.1, trim, sh=sh); s.add(t, (sg * w / 2, 0, 0), 90 * sg)
    # tənək talvarı
    for x in (-1.5, 1.5): s.box('planks', (x, 1.25, z + 1.35), (.13, 2.5, .13), 1.)
    for zz in (.2, .75, 1.35): s.box('planks', (0, 2.52, z + zz), (3.4, .09, .09), 1.)
    g = np.random.default_rng(int(w * 10)); [s.card('leaf', (g.uniform(-1.6, 1.6), 2.62 + g.uniform(-.08, .2), z + g.uniform(.1, 1.5)), 1.1, 1.1, g.uniform(0, 360), g.uniform(-90, -50), n=(0, .9, .4)) for q in range(9)]; [s.card('leaf', (x + g.uniform(-.15, .15), 1.1 + .55 * q, z + 1.4), .7, .7, g.uniform(-40, 40), g.uniform(-20, 20), n=(0, .5, .85)) for x in (-1.5, 1.5) for q in range(3)]
    for q in range(5): x = g.uniform(-1.3, 1.3); zz = z + g.uniform(.4, 1.3); [s.grid('paint', ell((x + g.normal(0, .035), 2.38 - .035 * k, zz + g.normal(0, .03)), (.032,) * 3, 5, 3), col=W('4a2350') * g.uniform(.8, 1.3)) for k in range(8)]
    pot(s, -1.0, 0, z + .45, 1.3, 'flower', 5); pot(s, 1.0, 0, z + .45, 1.15, 'flower', 6); bench(s, 2.35, z + .5); return s
def bench(s, x, z): s.box('planks', (x, .46, z), (1.5, .07, .4), 1.); [s.box('planks', (x + q, .22, z), (.08, .44, .36), 1.) for q in (-.6, .6)]
def woodpile():
    s = S(); g = np.random.default_rng(4)
    for r in range(6):
        for i in range(12 - r % 2): x = -1.3 + i * .235 + (r % 2) * .118; q = g.uniform(.095, .118); s.tube('bark', [(x, .12 + r * .195, -.28), (x, .12 + r * .195, .26 + g.uniform(0, .06))], q, 6, uvs=(1, .6), cap0=False, cap1=False); s.grid('paint', np.array([[(x + q * math.cos(-a), .12 + r * .195 + q * math.sin(-a), .30) for a in np.linspace(0, 6.283, 7)], [(x, .12 + r * .195, .30)] * 7])[:, ::-1], col=W('c9a06a') * g.uniform(.75, 1.1))
    for x in (-1.5, 1.5): s.tube('bark', [(x, 0, 0), (x, 1.5, 0)], .06, 6)
    return s
def crates():
    s = S(); g = np.random.default_rng(6)
    for cx, cy, cz, c in ((-.45, .16, 0, 'b3202a'), (.42, .16, .04, 'e08a28'), (0, .47, -.02, '6b9a30')):
        s.box('planks', (cx, cy, cz), (.8, .30, .55), .8)
        for q in range(15): s.grid('paint', ell((cx + (q % 5 - 2) * .145, cy + .17 + g.random() * .05, cz + (q // 5 - 1) * .165), (.08,) * 3, 7, 5), col=W(c) * g.uniform(.75, 1.2))
    return s
def pumpkins():
    s = S(); g = np.random.default_rng(9)
    for x, z, r in ((-.5, 0, .30), (.1, .1, .36), (.62, -.05, .26), (-.1, -.42, .24)):
        q = ell((x, r * .78, z), (r, r * .8, r), 17, 8); a = np.arctan2(q[..., 2] - z, q[..., 0] - x); c = np.array([x, r * .78, z]); q = c + (q - c) * (1 - .09 * np.abs(np.sin(a * 5)))[..., None]; q[:, -1] = q[:, 0]; s.grid('paint', q, col=W('cf7420') * g.uniform(.8, 1.1)); s.tube('paint', [(x, r * 1.45, z), (x + .03, r * 1.45 + .12, z)], [.035, .025], 5, col=W('6b6a36'))
    return s
def ruglin():
    s = S(); [s.tube('bark', [(x, 0, 0), (x, 1.95, 0)], .055, 6) for x in (-1.75, 1.75)]; s.tube('bark', [(-1.9, 1.85, 0), (1.9, 1.85, 0)], .045, 6, ref=(0, 1, 0)); [rug(s, (x, 1.90, 0), (x + 1.45, 1.90, 0), 1.6, .055) for x in (-1.6, .12)]; return s
def jugs():
    s = S(); 
    for x, z, k in ((-.3, 0, 1.), (.15, .12, .8), (.42, -.1, .62)): P, r = smooth_path([(x, y * k, z) for y in (0, .12, .38, .60, .70, .82, .86)], [(q * k, q * k) for q in (.13, .21, .25, .15, .085, .10, .13)], 12); s.tube('paint', P, r[:, 0], 12, col=W('a65a34') * (.85 + .25 * k))
    return s
def garland(L=9.4, y=5.6):
    s = S(); q = np.linspace(-1, 1, 15); f = lambda t: y - .9 * (1 - t * t); s.tube('paint', [(t * L / 2, f(t), 0) for t in q], .012, 3, col=W('5a4a38'), ref=(0, 1, 0)); C = ['d8322e', 'f2c033', '2f8fb8', '4fa04a', 'f3ede0', 'c94f9a']
    for i, t in enumerate(np.linspace(-.94, .94, 22)): x = t * L / 2; w = .17; a, b, c = (x - w, f(t - .036), 0), (x + w, f(t + .036), 0), (x, f(t) - .42, .03); s.tri('cloth', [a, c, b], [(0, 0, 1)] * 3, [(0, 0)] * 3, W(C[i % 6]), [[0, 1, 2]])
    return s
def shop():
    s = S(); w, d, h = 6.6, 5.0, 3.1; s.box('plaster', (0, h / 2, 0), (w, h, d), 3.0, faces='xXzZ', col=W('8fc3c9')); s.box('stone', (0, .3, 0), (w + .12, .6, d + .12), 1.8, faces='xXzZY'); gable(s, w, d, h, 1.3, wall='plaster', ws=3.0); door(s, -1.6, d / 2 + .06, 1.05, 2.05, '2f6c8a')
    window(s, 1.2, 1.6, d / 2 + .02, 2.3, 1.3, '2f6c8a'); s.box('paint', (0, 2.86, d / 2 + .12), (4.3, .92, .1), col=W('3d2a1a'), sub=9); s.quad('sign', (-2.05, 2.46, d / 2 + .19), (2.05, 2.46, d / 2 + .19), (2.05, 3.26, d / 2 + .19), (-2.05, 3.26, d / 2 + .19), uv=(0, 0, 1, 1), sub=9)
    n = 10
    for i in range(n): x0 = .0 - .1 + i * .265; c = W('c8372d') if i % 2 else W('f3ead8'); s.quad('paint', (x0, 2.0, d / 2 + 1.15), (x0 + .265, 2.0, d / 2 + 1.15), (x0 + .265, 2.36, d / 2 + .1), (x0, 2.36, d / 2 + .1), col=c, sub=9); s.quad('paint', (x0, 1.86, d / 2 + 1.15), (x0 + .265, 1.86, d / 2 + 1.15), (x0 + .265, 2.0, d / 2 + 1.15), (x0, 2.0, d / 2 + 1.15), col=c * .9, sub=9)
    for i, (cx, cc) in enumerate(((.35, 'b3202a'), (1.25, 'e2902a'), (2.15, '4c8a2e'))):
        s.box('planks', (cx, .42, d / 2 + .75), (.78, .30, .6), .8); s.box('planks', (cx, .14, d / 2 + .75), (.66, .28, .5), .8); g = np.random.default_rng(i)
        for q in range(15): s.grid('paint', ell((cx + (q % 5 - 2) * .14, .60 + g.random() * .05, d / 2 + .57 + (q // 5) * .17), (.075,) * 3, 7, 5), col=W(cc) * g.uniform(.8, 1.15))
    return s
def barn():
    s = S(); w, d, h = 8.5, 6.0, 3.0; s.box('stone', (0, .6, 0), (w, 1.2, d), 1.9, faces='xXzZ'); s.box('planks_grey', (0, 2.1, 0), (w - .1, 1.8, d - .1), 1.5, faces='xXzZ'); gable(s, w, d, h, 1.9, m='tin', sc=1.6, wall='planks_grey', ws=1.5)
    s.box('paint', (0, 1.25, d / 2 + .01), (2.8, 2.5, .04), col=(.07, .05, .04), sub=9)
    for sg in (-1, 1):
        t = S(); t.box('planks', (.7, 1.25, 0), (1.4, 2.5, .08), 1.1); t.box('planks', (.7, 1.25, .06), (.14, 2.8, .05), 1., rot=(0, 0, 28)); t.box('planks', (.7, .35, .06), (1.4, .14, .05), 1.); t.box('planks', (.7, 2.15, .06), (1.4, .14, .05), 1.); s.add(t, (sg * 1.42, 0, d / 2 + .05), -62 if sg > 0 else 180 + 62)
    s.add(haybale(), (3.1, 0, d / 2 + .75), 12); s.add(haybale(), (3.0, .78, d / 2 + .7), -8, .9); t = S(); 
    for x in (-3.1,): window(s, x, 2.0, d / 2 - .04, .8, .7)
    return s
def coop():
    s = S(); s.box('planks', (0, 1.0, 0), (2.2, 1.1, 1.6), 1.1, faces='xXzZy'); gable(s, 2.2, 1.6, 1.55, .6, .25, 'planks_grey', 1.2, 'planks', 1.1); s.box('paint', (-.4, .88, .81), (.5, .62, .03), col=(.06, .045, .03), sub=9)
    for x in (-1, 1):
        for z in (-.7, .7): s.box('planks', (x, .23, z), (.1, .46, .1), 1.)
    s.box('planks', (-.4, .30, 1.25), (.42, .05, 1.1), 1., rot=(32, 0, 0)); 
    for i in range(5): s.box('paint', (-.4, .12 + i * .10, 1.62 - i * .175), (.40, .03, .04), col=W('5b3d22'), sub=9)
    for x in (.35, .75): s.box('hay', (x, .98, .82), (.32, .28, .08), 1.)
    return s
def haybale():
    s = S(); P, r = smooth_path([(-.98, .40, 0), (-.95, .40, 0), (0, .41, 0), (.95, .40, 0), (.98, .40, 0)], [(.34, .32), (.42, .39), (.44, .41), (.42, .39), (.34, .32)], 14); q = tube(P, r[:, 0], r[:, 1], 24, ref=(0, 1, 0), p=6); q = q + ((fbm(q, 9, 3) - .5) * .09)[..., None] * np.array([.2, 1, 1]); q[..., 1] = np.maximum(q[..., 1], 0); q[:, -1] = q[:, 0]
    s.grid('hay', q, (2.6, 2.0)); 
    for x in (-.5, .5): s.tube('paint', [(x + .0, .40 + .425 * math.sin(a) * 1.06, .455 * math.cos(a) * 1.05) for a in np.linspace(0, 2 * np.pi, 13)], .012, 4, col=W('6d5430'), ref=(1, 0, 0), cap0=False, cap1=False)
    return s
def haystack():
    s = S(); y = np.array([0, .3, .9, 1.6, 2.2, 2.7, 3.0, 3.1]); r = np.array([1.35, 1.55, 1.6, 1.35, .95, .5, .2, .02]); P, q = smooth_path([(0, a, 0) for a in y], [(a, a) for a in r], 16); t = tube(P, q[:, 0], q[:, 1], 20); d = t * [1, 0, 1]; t = t + d * ((fbm(t, 3, 3) - .5) * .5)[..., None]; t[:, -1] = t[:, 0]; s.grid('hay', t, (5, 2.4)); s.tube('planks', [(0, 2.8, 0), (.05, 3.8, 0)], .05, 6); return s
def wall(L=4.0, h=1.25, seed=0):
    s = S(); s.box('rubble', (0, h / 2, 0), (L, h, .45), 1.6, faces='xXzZY', sub=.8); g = np.random.default_rng(seed); x = -L / 2
    while x < L / 2 - .1:
        w = g.uniform(.38, .62); w = min(w, L / 2 - x); e = ell((x + w / 2, h + .04, 0), (w * .54, .13, .29), 7, 4); s.grid('rubble', e, (.5, .3), col=(np.ones(3) * g.uniform(.85, 1.1))); x += w
    return s
def gate():
    s = S()
    for sg in (-1, 1): s.box('stone', (sg * 1.75, 1.15, 0), (.6, 2.3, .6), 1.5); s.box('roof', (sg * 1.75, 2.36, 0), (.8, .12, .8), 1.4)
    s.box('planks', (0, 2.36, 0), (3.1, .18, .3), 1.); s.quad('roof', (-1.7, 2.46, .55), (1.7, 2.46, .55), (1.7, 2.85, 0), (-1.7, 2.85, 0), 1.7); s.quad('roof', (1.7, 2.46, -.55), (-1.7, 2.46, -.55), (-1.7, 2.85, 0), (1.7, 2.85, 0), 1.7)
    for sg in (-1, 1):
        s.box('planks', (sg * .72, 1.1, 0), (1.42, 2.1, .06), 1.); photo(s, 'd_gate', sg * .72, 1.1, .035, 1.42, 2.1, sg > 0)
        for y in (.35, 1.85): s.box('metal', (sg * .85, y, .06), (1.1, .07, .03), sub=9)
        s.tube('metal', [(sg * .16 + .06 * math.cos(a), 1.05 + .06 * math.sin(a), .07) for a in np.linspace(0, 6.28, 9)], .012, 4)
    return s
def fence(L=4.0, seed=0):
    s = S(); g = np.random.default_rng(seed)
    for i in range(3): x = -L / 2 + i * L / 2; s.tube('bark', [(x, 0, 0), (x + g.normal(0, .02), .6, 0), (x + g.normal(0, .03), 1.15, 0)], [.065, .06, .05], 7)
    for y in (.42, .85): s.tube('bark', [(-L / 2 - .1, y + g.normal(0, .04), .06), (0, y + g.normal(0, .03), .07), (L / 2 + .1, y + g.normal(0, .04), .06)], .042, 6, ref=(0, 1, 0))
    return s
def well():
    s = S(); a = np.linspace(0, -2 * np.pi, 21); ring = lambda r, y: np.stack([r * np.cos(a), 0 * a + y, r * np.sin(a)], -1); s.grid('stone', np.array([ring(.95, 0), ring(.92, .45), ring(.92, .9), ring(.70, .92), ring(.68, .2), ring(.02, .19)]), (3.4, 1.4)); 
    s.grid('water', np.array([ring(.68, .55), ring(.01, .56)])); 
    for sg in (-1, 1): s.box('planks', (sg * .86, 1.35, 0), (.14, 2.1, .14), 1.)
    s.tube('bark', [(-1.0, 1.75, 0), (1.0, 1.75, 0)], .085, 9, ref=(0, 1, 0)); s.tube('metal', [(1.0, 1.75, 0), (1.12, 1.75, 0), (1.12, 1.5, .1), (1.3, 1.5, .1)], .02, 5, ref=(0, 1, .2)); gable(s, 2.0, 1.5, 2.3, .6, .25, 'roof', 1.6, 'planks', 1.)
    s.tube('paint', [(.1, 1.70, .08), (.1, 1.15, .08)], .012, 4, col=W('8a744d')); s.tube('metal', [(.1, .92, .08), (.1, 1.18, .08)], [.10, .13], 10, cap1=False); return s
def spring():
    s = S(); s.box('stone', (0, 1.1, -.2), (3.4, 2.2, .7), 1.8, sub=.8); s.box('stone', (0, 2.3, -.2), (3.7, .22, .9), 1.6); t = np.linspace(0, np.pi, 11); s.tube('stone', [(.85 * math.cos(q), 1.05 + .75 * math.sin(q), .18) for q in t], .13, 6, col=(1.1, 1.05, .95), ref=(0, 0, 1)); s.box('paint', (0, .95, .155), (1.5, 1.3, .02), col=W('4b463c'), sub=9)
    s.box('stone', (0, .28, .75), (2.2, .56, .14), 1.5); s.box('stone', (-1.05, .28, .45), (.14, .56, .7), 1.5); s.box('stone', (1.05, .28, .45), (.14, .56, .7), 1.5); s.quad('water', (-1, .46, .72), (1, .46, .72), (1, .46, .15), (-1, .46, .15), 1.); s.tube('metal', [(0, 1.2, .1), (0, 1.2, .42), (0, 1.14, .48)], .04, 7, ref=(0, 1, 0)); s.tube('water', [(0, 1.13, .48), (0, .9, .52), (0, .46, .54)], [.022, .026, .04], 6); return s
def foliage(s, m, c, r, n, size, g, dark=.62, flat=1.0):
    for i in range(n):
        d = g.normal(size=3); d /= np.linalg.norm(d); d[1] = d[1] * .9 + .08; rr = r * (.55 + .5 * g.random() ** .5); p = np.asarray(c) + d * rr * [1, flat, 1]; nn = d * .85 + [0, .5, 0]; nn /= np.linalg.norm(nn); k = np.clip(dark + (1 - dark) * (d[1] * .5 + .55), .4, 1.05); s.card(m, p, size * g.uniform(.8, 1.2), size * g.uniform(.8, 1.2), g.uniform(0, 360), g.uniform(-50, 50), col=(k, k, k * .96), n=nn)
def tree(kind=0, seed=0):
    s = S(); g = np.random.default_rng(seed); H_ = [2.3, 1.7, 2.6][kind]
    if kind < 2:
        s.tube('bark', [(0, -.1, 0), (.03, .4, 0), (-.05, H_ * .6, .04), (.05, H_ + .5, 0)], [.27, .18, .15, .10], 9, uvs=(2, 2.5))
        for i in range(5): a = i * 1.257 + g.random(); e = np.array([math.cos(a) * 1.25, H_ + 1.0 + g.random() * .5, math.sin(a) * 1.25]); s.tube('bark', [(0, H_ * .75, 0), e * [.45, 0, .45] + [0, H_ + .35, 0], e], [.10, .065, .03], 6)
        m = ['leaf', 'leaf_dark'][kind]
        for i in range(6): a = i * 1.047; q = 1.15 if i else 0; foliage(s, m, (math.cos(a) * q, H_ + 1.25 + (.75 if i == 0 else g.uniform(-.15, .35)), math.sin(a) * q), 1.05, 8, 1.75, g)
        if kind == 1:
            for i in range(9): d = g.normal(size=3); d /= np.linalg.norm(d); s.grid('paint', ell(np.array([0, H_ + 1.25, 0]) + d * [2.0, 1.35, 2.0], (.10, .10, .10), 6, 4), col=W('c22a2c'))
    else:
        s.tube('bark', [(0, -.1, 0), (0, 1.5, 0), (.05, 7.5, 0)], [.22, .16, .04], 8, uvs=(2, 6))
        for i in range(9): y = 1.8 + i * .82; foliage(s, 'needle', (0, y, 0), [.6, .85, 1., 1., .95, .85, .7, .5, .3][i], 7, 1.45, g, flat=.9)
    return s
def bush(m='leaf', seed=0, n=10, r=.5): s = S(); foliage(s, m, (0, .5, 0), r, n, 1.15, np.random.default_rng(seed), flat=.8); return s
def tuft(): s = S(); [s.card('tuft', (0, .30, 0), .95, .64, a, col=(1, 1, 1), n=(0, 1, 0)) for a in (0, 60, 120)]; return s
def pole():
    s = S(); s.tube('bark', [(0, -.2, 0), (0, 3, 0), (0, 6.4, 0)], [.14, .115, .09], 8, col=(.9, .85, .8), uvs=(1, 5)); s.box('planks', (0, 5.9, 0), (1.5, .11, .11), 1.)
    for x in (-.62, 0, .62): s.tube('paint', [(x, 5.95, 0), (x, 6.12, 0)], [.035, .045], 7, col=W('e9ece8'))
    return s
def lamp(): s = pole(); s.tube('metal', [(0, 5.0, 0), (.6, 5.3, 0), (1.0, 5.2, 0)], .025, 5); s.tube('metal', [(1.0, 5.22, 0), (1.0, 5.05, 0)], [.05, .22], 10, cap1=False); s.grid('glow', ell((1.0, 5.04, 0), (.10, .10, .10), 8, 6)); s.quad('pool', (-2.6, .05, 3.6), (4.6, .05, 3.6), (4.6, .05, -3.6), (-2.6, .05, -3.6), uv=(0, 0, 1, 1)); return s
def flagpole(): s = S(); s.tube('metal', [(0, 0, 0), (0, 6.2, 0)], [.05, .035], 8); s.grid('paint', ell((0, 6.25, 0), (.08,) * 3, 8, 6), col=W('e0b43c')); s.box('stone', (0, .15, 0), (.8, .3, .8), 1.5); u, v = np.meshgrid(np.linspace(0, 1, 13), np.linspace(0, 1, 6)); s.grid('flag', np.stack([.05 + u * 2.1, 6.05 - (1 - v) * 1.15, 0 * u], -1), uvfn=lambda p: np.stack([(p[:, 0] - .05) / 2.1, 1 - (p[:, 1] - 4.9) / 1.15], -1)); return s
# ================= maneeler =================
def wheel(s, c, r=.55):
    c = np.array(c, float); a = np.linspace(0, 2 * np.pi, 21); s.tube('planks', [c + [0, r * math.sin(q), r * math.cos(q)] for q in a], .05, 6, ref=(1, 0, 0), cap0=False, cap1=False); s.tube('metal', [c + [0, (r + .05) * math.sin(q), (r + .05) * math.cos(q)] for q in a], .012, 4, rb=.05, ref=(1, 0, 0), cap0=False, cap1=False); s.tube('planks', [c - [.12, 0, 0], c + [.12, 0, 0]], .09, 9, ref=(0, 1, 0))
    for q in range(8): b = q * np.pi / 4; s.tube('planks', [c, c + [0, r * math.sin(b), r * math.cos(b)]], .028, 5, ref=(1, 0, 0))
def cart():
    s = S(); s.box('planks', (0, .72, 0), (1.35, .09, 2.2), 1.1); 
    for sg in (-1, 1): s.box('planks', (sg * .66, .98, 0), (.07, .48, 2.2), 1.); wheel(s, (sg * .84, .60, .1)); s.box('planks', (sg * .42, .68, 1.65), (.09, .09, 1.5), 1.)
    for z in (-1.08, 1.08): s.box('planks', (0, .98, z), (1.35, .48, .07), 1.)
    q = ell((0, 1.15, 0), (.72, .72, 1.12), 18, 10); q = q + ((fbm(q, 5, 3) - .5) * .30)[..., None]; q[:, -1] = q[:, 0]; q[..., 1] = np.maximum(q[..., 1], .9); s.grid('hay', q, (3, 1.6)); s.tube('planks', [(.3, 1.4, -.3), (.75, 2.35, -.9)], .022, 5); return s
def beam(L=6.9):
    s = S(); s.tube('bark', [(-L / 2 - .3, 1.42, 0), (0, 1.38, .03), (L / 2 + .3, 1.42, 0)], [.17, .19, .16], 11, ref=(0, 1, 0), uvs=(2, 5), col=(1.15, 1.05, .9))
    for sg in (-1, 1): s.box('planks', (sg * (L / 2 + .1), .85, 0), (.26, 1.7, .26), 1.); s.tube('metal', [(sg * (L / 2 - .35), 1.40, .0), (sg * (L / 2 - .25), 1.40, .0)], .195, 11, ref=(0, 1, 0))
    for i, x in enumerate((-2.1, 0, 2.1)): s.tube('paint', [(x - .42, 1.39 + .004 * abs(x), .02), (x + .42, 1.39 + .004 * abs(x), .02)], .205, 12, ref=(0, 1, 0), col=W('c8372d') if i % 2 == 0 else W('f1e9d8'))
    return s
def shirt(s, x0, y0, col, pat=0, k=1.0, long=True, roll=0.0, seed=0):
    """ipə çiyinlərindən sancılmış köynək. uv = naxış nömrəsi * 2 + .5 + metr (special.gdshader, kind 2)"""
    g = np.random.default_rng(seed); ph = g.uniform(0, 6, 4); R_ = rotm(0, 0, roll); base = W(col) ** .52; base = mix(base, base.mean(), .12); T = lambda P: (np.asarray(P, float) * k) @ R_.T + [x0, y0, 0]; hd, S.HD = S.HD, (1, 1)
    def put(P, shade, uo=0.): # P: (satır, sütun, 3) yerli ölçü
        nv, nu = P.shape[:2]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[nv // 2], axis=0), axis=1))]; U = np.stack([np.tile(L + uo, (nv, 1)) + pat * 2 + .5, P[..., 1] + 1.], -1).reshape(-1, 2); s.grid('cloth', T(P), col=base * np.asarray(shade).reshape(-1, 1), uvfn=lambda p: U)
    # gövdə: ətəkdən yaxaya qədər halqalar (y, yarım en, yarım dərinlik)
    Y = np.array([-.80, -.77, -.66, -.52, -.38, -.24, -.13, -.06, -.015, .02, .045]); H = np.array([.255, .254, .246, .238, .240, .248, .250, .238, .198, .125, .080]); D = np.array([.050, .050, .048, .046, .050, .056, .054, .046, .036, .040, .046])
    yy = np.interp(np.linspace(0, 10, 19), np.arange(11), Y); hh = np.interp(yy, Y, H); dd = np.interp(yy, Y, D); th = np.linspace(-np.pi / 2, 1.5 * np.pi, 33); c, z = np.cos(th), np.sin(th); low = np.clip(-yy / .8, 0, 1)
    fold = np.sin(th[None] * 5 + ph[0] + yy[:, None] * 2.5) * .55 + np.sin(th[None] * 9 + ph[1] - yy[:, None] * 4) * .30 + np.sin(yy[:, None] * 17 + c[None] * 4 + ph[2]) * .25; amp = (.004 + .015 * low)[:, None]
    P = np.stack([hh[:, None] * np.sign(c) * np.abs(c) ** .8, yy[:, None] + .0 * th[None], dd[:, None] * np.sign(z) * np.abs(z) ** .7 + fold * amp], -1); P[:2, :, 1] += -.045 * (1 - np.abs(c) ** 2) + .012 # yumru ətək
    P[:, -1] = P[:, 0]; put(P, (.90 + .13 * fold) * (.86 + .14 * np.clip((yy + .85) * 4, 0, 1))[:, None])
    # qollar: çiyindən aşağı sallanır, manjetlə bitir
    for sg in (-1, 1):
        n = 12 if long else 7; t = np.linspace(0, 1, n); e = -.60 if long else -.30; q = np.linspace(0, 2 * np.pi, 15); cx = sg * (.205 + (.155 if long else .115) * t ** .8 + .012 * np.sin(t * 5 + ph[3])); cy = -.048 + (e + .048) * t; w = (.085 if long else .088) - (.034 if long else .010) * t; d = (.036 - .010 * t) * np.clip(.25 + t * 7, 0, 1)
        f = np.sin(t[:, None] * 26 + q[None] + ph[1]) * .5 + np.sin(q[None] * 3 + ph[2]) * .5; tilt = sg * (-.95 + 1.25 * np.clip(t * 2.2, 0, 1))[:, None]; P = np.stack([cx[:, None] + w[:, None] * np.cos(q), cy[:, None] + w[:, None] * np.cos(q) * tilt, d[:, None] * np.sin(q) + .005 * f], -1); P[:, -1] = P[:, 0]; put(P, .88 + .12 * f)
        if long: a = np.array([.0, .055]); P = np.stack([np.full((2, 1), cx[-1]) + .057 * np.cos(q) + sg * .010 * a[:, None] / .055, (e - a)[:, None] + .010 + .057 * np.cos(q) * .30 * sg, .031 * np.sin(q) + 0 * a[:, None]], -1); P[:, -1] = P[:, 0]; put(P, np.full((2, 15), .80))
    # ön: düymə zolağı, düymələr, cib, yaxalıq (z+ üz)
    front = lambda x, y: np.interp(y, Y, D) * np.sqrt(np.clip(1 - (x / np.interp(y, Y, H)) ** 2, 0, 1)) ** .7 + .0165 * np.clip(-y / .8, 0, 1) + .006
    y = np.linspace(-.79, .025, 14); X = np.array([-.017, .017]); put(np.stack([np.tile(X, (14, 1)), np.tile(y[:, None], (1, 2)), np.tile(front(0, y)[:, None], (1, 2))], -1), np.full((14, 2), 1.06))
    for y in np.linspace(-.70, -.04, 6): s.grid('paint', T(ell((0, y, front(0, y) + .002), (.0085, .0085, .004), 7, 3)), col=W('f4efe2') * (.55 if pat == 0 and base.mean() > .8 else 1))
    X, Yp = np.meshgrid(np.linspace(.07, .165, 5), np.linspace(-.29, -.175, 5)); put(np.stack([X, Yp, front(X, Yp) + .003], -1), np.r_[np.full((4, 5), 1.0), np.full((1, 5), .78)])
    for sg in (-1, 1): # yaxalıq qanadı: boyundan önə qatlanır
        P = np.array([[(sg * .012, -.012, .062), (sg * .050, -.062, .068), (sg * .098, -.030, .058)], [(sg * .012, .030, .060), (sg * .050, .022, .062), (sg * .096, .018, .044)], [(sg * .010, .062, .050), (sg * .048, .070, .040), (sg * .082, .066, .006)]]); put(P[:, ::sg], np.array([[1.08] * 3, [1.04] * 3, [.92] * 3]))
    q = np.linspace(0, np.pi, 11); P = np.stack([np.stack([.083 * np.cos(q), np.full(11, h), -.046 * np.sin(q) + .004], -1) for h in (.012, .070)]); put(P, np.full((2, 11), .84)) # arxa yaxalıq
    for sg in (-1, 1): s.box('planks', T((sg * .165, .012, 0)), (.020, .095, .030), .4, col=(1.25, 1.15, 1.), rot=(0, 0, roll + sg * .08)) # sancaq
    S.HD = hd
def washline(L=6.9):
    """paltar ipi: yuyulmuş kişi köynəkləri (altından sürüşülür, ətək 1.2 m-dən aşağı düşmür)"""
    s = S(); 
    for sg in (-1, 1): s.tube('bark', [(sg * (L / 2 + .1), 0, 0), (sg * (L / 2 + .1), 2.35, 0)], .07, 7)
    q = np.linspace(-1, 1, 15); s.tube('paint', [(x * (L / 2 + .1), 2.06 + .18 * x * x, 0) for x in q], .010, 5, col=W('d8d2c2'), ref=(0, 1, 0)); g = np.random.default_rng(3)
    # rəng, naxış (0 düz, 1 zolaq, 2 dama, 3 nazik zolaq), ölçü, uzun qol
    K = [('f1ede2', 0, 1., 1), ('b5403a', 2, .98, 1), ('8fb2cf', 3, 1., 1), ('e9e2d0', 1, .92, 0), ('4c6f94', 0, 1., 1), ('6f8f5a', 2, .96, 1), ('f1ede2', 3, .98, 1)]
    for i, (x, (c, p, k, l)) in enumerate(zip(np.linspace(-2.94, 2.94, 7), K)): shirt(s, x, 2.035 + .18 * (x / 3.55) ** 2, c, p, k, bool(l), .10 * x / 3.55 + g.uniform(-.03, .03), i)
    return s
def logs():
    s = S(); 
    for y, xs in ((.17, (-.36, 0, .36)), (.47, (-.18, .18)), (.74, (0,))):
        for z in xs: s.tube('bark', [(-.98, y, z), (0, y + .01, z), (.98, y, z)], .175, 9, ref=(0, 1, 0), uvs=(2, 2), col=(1.1, 1, .9)); [s.grid('paint', ell((sg * .975, y, z), (.02, .15, .15), 9, 6), col=W('c79a62')) for sg in (-1, 1)]
    return s
def hurdle():
    s = S(); 
    for x in (-.85, .85): s.box('planks', (x, .45, 0), (.12, .92, .12), 1.); s.box('planks', (x, .25, .22), (.09, .62, .09), 1., rot=(35, 0, 0))
    for y in (.38, .72): s.box('planks', (0, y, .05), (1.95, .15, .05), 1., col=(1.2, 1.1, .9))
    return s
def melons():
    s = S(); g = np.random.default_rng(2)
    def mel(c, r): q = ell(c, (r, r * .92, r), 42, 24, rot=(g.uniform(0, 180), g.uniform(0, 180), 0)); a = np.tile(np.linspace(0, 1, 43), 25) + .012 * np.sin(np.repeat(np.linspace(0, 1, 25), 43) * 40); C = np.where((np.sin(a * 2 * np.pi * 7) > 0)[:, None], W('2c5a24'), W('7fae4a')); s.grid('paint', q, col=lambda p: C)
    for x, z in ((-.66, -.2), (-.22, -.25), (.22, -.2), (.66, -.22), (-.45, .2), (0, .22), (.45, .2)): mel((x, .23, z), .24)
    for x, z in ((-.35, 0), (.1, -.02), (.5, .0)): mel((x, .58, z), .22)
    return s
def barrel():
    s = S(); 
    for x, z in ((-.42, 0), (.42, .06)): s.tube('planks', [(x, 0, z), (x, .3, z), (x, .62, z), (x, .92, z)], [.30, .375, .375, .30], 16, uvs=(2, 1)); [s.tube('metal', [(x, y, z), (x, y + .06, z)], r, 16, cap0=False, cap1=False) for y, r in ((.14, .355), (.72, .36))]
    return s
def rocks():
    s = S(); g = np.random.default_rng(5)
    for x, y, z, r in ((-.6, .24, 0, .38), (.05, .30, .05, .46), (.66, .22, -.05, .36), (-.25, .16, .42, .24), (.42, .15, .42, .22)): q = ell((x, y, z), (r, r * .8, r * .85), 40, 26); q = q + (q - [x, y, z]) * ((fbm(q, 4, 2) - .5) * .9 + (fbm(q, 13, 3) - .5) * .16)[..., None]; q[:, -1] = q[:, 0]; s.grid('stone', q, (1.4, .8))
    return s
# ================= bonuslar =================
def coin(): 
    s = S(); a = np.linspace(0, -2 * np.pi, 25); ring = lambda r, z: np.stack([r * np.cos(a), r * np.sin(a), 0 * a + z], -1); s.grid('coin', np.array([ring(.30, .035), ring(.32, .02), ring(.32, -.02), ring(.30, -.035)]), uvfn=lambda p: np.full((len(p), 2), .12))
    for z, sg in ((.036, 1), (-.036, -1)): P = np.array([ring(.31, z), ring(.001, z)]); P = P[:, ::-1] if sg > 0 else P; P = P[:, ::-1]; s.grid('coin', P[:, ::1], uvfn=lambda p, sg=sg: np.stack([.5 + sg * p[:, 0] / .64, .5 - p[:, 1] / .64], -1))
    return s
def heart():
    s = S(); t = np.linspace(0, -2 * np.pi, 33); x = 16 * np.sin(-t) ** 3; y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t); R_ = []
    for v in np.linspace(-np.pi / 2, np.pi / 2, 9): k = np.cos(v) ** .6 * .0235; R_.append(np.stack([x * k, y * k, 0 * x + .15 * np.sin(v)], -1))
    s.grid('gloss', np.array(R_)[:, ::-1], col=W('e0182d')); return s
def magnet():
    s = S(); a = np.linspace(0, np.pi, 13); P = [(.24, -.30, 0), (.24, -.14, 0)] + [(.24 * math.cos(q), .24 * math.sin(q), 0) for q in a] + [(-.24, -.14, 0), (-.24, -.30, 0)]; s.tube('gloss', P, .085, 9, col=W('d3202b')); 
    for sg in (-1, 1): s.tube('metal', [(.24 * sg, -.29, 0), (.24 * sg, -.42, 0)], .088, 9)
    return s
def tea():
    s = S(); P, r = smooth_path([(0, y, 0) for y in (-.34, -.30, -.18, -.02, .12, .30)], [(q, q) for q in (.13, .165, .175, .115, .13, .185)], 16); s.tube('glass', P, r[:, 0], 16, cap1=False); s.tube('gloss', P[:14], r[:14, 0] * .93, 16, col=W('b5461a')); s.tube('gloss', [(0, -.40, 0), (0, -.375, 0), (0, -.35, 0)], [.17, .30, .32], 18, col=W('f3efe6')); s.tube('gold', [(0, .285, 0), (0, .30, 0)], .188, 16, cap0=False, cap1=False); s.box('gloss', (.23, -.31, .06), (.08, .07, .08), col=(1, 1, 1), sub=9); return s
def nar():
    s = S(); s.grid('gloss', ell((0, 0, 0), (.28, .265, .28), 16, 11), col=lambda p: mix(W('b0121f'), W('e2543a'), fbm(p, 8, 2))); 
    for i in range(6): a = i * 1.047; s.tube('gloss', [(.05 * math.cos(a), .24, .05 * math.sin(a)), (.065 * math.cos(a), .32, .065 * math.sin(a)), (.12 * math.cos(a), .39, .12 * math.sin(a))], [.03, .032, .003], 5, col=W('c4362c'))
    return s
def double():
    s = S(); s.add(coin(), (-.14, -.08, 0)); s.add(coin(), (.14, .10, .06)); return s
def skeyt(): # skeytbord: ucları qalxan taxta, zımpara üzlük, iki ox, dörd təkər; uzunluğu z boyu, təkərlər y = 0-da
    s = S(); z = np.linspace(-.46, .46, 25); w = .118 * np.sqrt(np.clip(1 - np.clip((np.abs(z) - .34) / .125, 0, 1) ** 2, .0004, 1)); y = .125 + .055 * np.clip((np.abs(z) - .29) / .17, 0, 1) ** 1.6; x = np.linspace(-1, 1, 9)
    top = np.array([[(a * b, c + .008 * a * a, d) for a in x] for b, c, d in zip(w, y, z)]); bot = top - [0, .016, 0]; ring = np.concatenate([top, bot[:, ::-1], top[:, :1]], 1)
    s.grid('paint', top[:, ::-1] + [0, .0015, 0], col=lambda p: np.where((np.abs(p[..., 2:3]) < .035), W('ffb52e'), W('26262b')) * (.85 + .3 * fbm(p, 60, 2))[..., None]); s.grid('gloss', bot, col=lambda p: np.where(((p[..., 2:3] * 9 + p[..., 0:1] * 4) % 1) < .5, W('d8322c'), W('f3c13a'))); s.grid('planks', ring[:, 8:11]); s.grid('planks', ring[:, 17:])
    for q in (-.27, .27):
        s.box('metal', (0, .100, q), (.07, .02, .09)); s.tube('metal', [(-.10, .040, q), (.10, .040, q)], .011, 8); s.box('metal', (0, .068, q), (.05, .05, .04))
        for g in (-1, 1): s.tube('gloss', [(g * .078, .036, q), (g * .084, .036, q), (g * .112, .036, q), (g * .118, .036, q)], [.028, .036, .036, .028], 16, col=W('f1ead6'))
    return s
def star(): # yumru kənarlı, qabarıq ulduz
    s = S(); t = np.linspace(0, 2 * np.pi, 61) + np.pi / 2; r = np.interp(np.abs(((t - np.pi / 2) / (2 * np.pi / 5) + .5) % 1 - .5) * 2, [0, .12, 1], [.114, .104, .052]); R_ = []
    for k, z in ((.001, .040), (.35, .032), (.72, .020), (.94, .011), (1., 0), (.94, -.011), (.72, -.020), (.35, -.032), (.001, -.040)): R_.append(np.stack([r * k * np.cos(t), r * k * np.sin(t), 0 * t + z], -1))
    h = S.HD; S.HD = (1, 1); s.grid('gold', np.array(R_)[:, ::-1]); S.HD = h; return s
# ================= kuce seqmentleri =================
def hill(x, z):
    a = np.abs(x); p = np.stack([np.cos(z / SEG * 2 * np.pi) * 6, np.sin(z / SEG * 2 * np.pi) * 6, x * .10], -1); return ss(13, 46, a) * (3.2 + 7.5 * fbm(p, .45, 2)) + ss(8, 30, a) * 1.0 - .03
def ground(s, side):
    xs = np.array([3.3, 5, 8, 12, 16, 21, 27, 34, 42, 52]) * side; zs = np.linspace(-SEG / 2, SEG / 2, 21); X, Z = np.meshgrid(xs, zs) if side > 0 else np.meshgrid(xs[::-1], zs); Y = hill(X, Z); P = np.stack([X, Y, Z], -1)[::-1]; a = np.abs(X)[::-1].ravel()
    c = lambda p: np.clip(mix(W('ffffff'), W('d8c49a'), .75 * ss(9, 4.5, a)) * (.78 + .4 * noise(p, .35))[..., None], 0, 1); s.grid('grass', P, col=c, uvfn=lambda p: p[:, [0, 2]] / 3.2)
LIB = {}
def P_(n): 
    if n not in LIB: LIB[n] = PROPS[n]()
    return LIB[n]
def scatter(s, side, g, n, x0=9, x1=34, kinds=('tree_a', 'tree_b', 'tree_c')):
    for i in range(n): x = side * g.uniform(x0, x1); z = -SEG / 2 + (i + g.uniform(.15, .85)) * SEG / n; s.add(P_(g.choice(kinds)), (x, float(hill(np.array(x), np.array(z))), z), g.uniform(0, 360), g.uniform(.85, 1.3))
def tufts(s, side, g, n=22):
    for i in range(n): s.add(P_('tuft'), (side * g.choice([g.uniform(3.55, 4.35), g.uniform(3.6, 4.2), g.uniform(5.3, 8)]), -.02, g.uniform(-19.5, 19.5)), g.uniform(0, 180), g.uniform(.55, 1.05))
FX = dict(wall=4.75, gate=4.75, fence=4.6, h2a=8.45, h2b=8.45, h2c=8.45, h1a=8.1, h1b=8.1, h1c=8.1, house_a=8.5, shop=7.7, barn=9.0, woodpile=4.75, ruglin=4.9)
HS = []
def line(s, side, items):
    z = -SEG / 2
    for n, L in items:
        if n:
            c = z + L / 2; s.add(P_(n), (side * FX[n], 0, c), 90 if side < 0 else -90)
            if FX[n] > 7: HS.append([side, FX[n], c])
        z += L
    print('   uzunluq', z + SEG / 2)
def half(kind, side, seed):
    s = S(); g = np.random.default_rng(seed); ground(s, side); yw = 90 if side < 0 else -90; at = lambda n, x, z, dy=0, sc=1.0: s.add(P_(n), (side * x, float(hill(np.array(side * x), np.array(z))) + .0, z), yw + dy, sc); w = ('wall', 4.0); G_ = ('gate', 4.0); f = ('fence', 4.0); o = lambda L: (None, L)
    fl = lambda *zs: [at('flowerbush' if i % 3 != 2 else 'bush', 4.15 + .1 * (i % 2), z, i * 70, .72 + .1 * (i % 3)) for i, z in enumerate(zs)]
    if kind == 'house': line(s, side, [('h2a', 8.4), w, ('h1a', 7.6), G_, w, ('h2b', 8.4), ('ruglin', 3.6)]); fl(-10.6, -9.0, 5.0, 6.8); at('woodpile', 4.1, 5.8, 0, .8); at('tree_a', 7.2, -9.4, 0, 1.1); at('tree_b', 7.4, 6.6, 0, 1.15); at('tree_a', 7.4, 18.4); at('jugs', 4.3, -11.3)
    elif kind == 'balcony': line(s, side, [w, ('h2c', 8.4), G_, ('h1b', 7.6), w, ('h2a', 8.4), ('fence', 3.6)]); fl(-19, -17.3, -5.4, 5.2, 6.8, 17.2); at('tree_c', 7.2, -18.0); at('tree_a', 7.4, 6.4, 0, 1.2); at('tree_b', 7.0, 18.2); at('crates', 4.2, -7.0); at('pumpkins', 4.25, 4.1)
    elif kind == 'shop': line(s, side, [('h1c', 7.6), w, ('shop', 7.2), o(5.4), ('h2b', 8.4), G_, ('wall', 3.4)]); at('well', 6.2, 2.0); at('flag', 4.9, -.4); at('barrel', 4.6, -7.7, 90, .9); at('crates', 4.3, -8.8); fl(-11.4, -9.9, 17.4, 19); at('tree_b', 8.4, 2.6, 0, 1.15); at('tree_a', 7.4, -10.4, 0, 1.15); at('tree_a', 7.4, 18.4); at('jugs', 4.5, 4.0)
    elif kind == 'farm': line(s, side, [f, f, o(3.6), ('barn', 9.2), f, f, o(4.0), ('fence', 4), ('fence', 3.6)]); at('coop', 6.1, -10.2); at('haystack', 7.4, 9.0, 0, 1.15); at('haystack', 7.9, 17.6, 40); at('haybale', 5.7, 12.6, 25); at('haybale', 6.0, 13.6, 80); at('haybale', 5.8, 13.1, 50); at('tree_a', 7.4, -17.0, 0, 1.2); at('cart', 5.6, 11.0, 40); at('tree_b', 8.6, 13.4, 0, 1.2); at('pumpkins', 4.3, -11.2); at('woodpile', 5.4, 2.6); fl(-14, 4.6, 6.4, 19)
    elif kind == 'spring': line(s, side, [('h2c', 8.4), w, w, o(7.2), w, ('h1a', 7.6), G_]); at('spring', 5.4, 0); at('tree_a', 6.4, -4.4, 0, 1.25); at('tree_a', 7.2, 3.8, 0, 1.3); at('tree_c', 8.4, -.2, 0, 1.1); at('tree_b', 7.4, -8.8, 0, 1.1); fl(-10.6, -7, -2.6, 2.7, 5.6); at('jugs', 4.2, 1.7); at('tree_c', 9.5, 18)
    elif kind == 'meadow': line(s, side, [f, f, ('h1b', 7.6), f, f, f, ('fence', 4.4), f, f]); at('haystack', 7.2, -17.6); at('haystack', 7.8, 6.2, 70, 1.15); at('haybale', 6.0, 9.2, 30); at('tree_a', 6.8, 13, 0, 1.25); at('tree_b', 7.2, 2.4, 0, 1.15); at('tree_c', 7.4, 18.2, 0, 1.1); at('tree_a', 7.2, -13.6, 0, 1.05); at('melons_', 4.3, 7.6); fl(-18.5, -14, -1.5, 1, 11, 16)
    elif kind == 'orchard':
        line(s, side, [w, w, G_, w, ('ruglin', 4.0), w, w, ('h2a', 8.4), ('wall', 3.6)]); [(at('tree_b', 7.0, z, z * 40, 1.1), at('tree_b', 11.4, z + 3, z * 77, 1.1)) for z in (-18, -13, -7.6, -2.4, 3.2, 18.4)]; at('barrel', 4.35, -9.6, 90, .9); fl(-18.6, -15.2, -6.4, 1.2, 4.6); at('crates', 4.25, -12.4)
    elif kind == 'big': line(s, side, [G_, ('h2b', 8.4), ('h1c', 7.6), w, ('h2c', 8.4), w, ('wall', 3.6)]); at('tree_a', 7.2, 1.8, 0, 1.15); at('tree_b', 7.2, 14.6, 0, 1.15); at('tree_c', 8, 18.8); fl(1.0, 2.8, 13.4, 15.2, 18.4); at('woodpile', 4.15, 17.0, 0, .85); at('jugs', 4.2, -16.6); at('pumpkins', 4.2, 12.6)
    if side < 0 and kind in ('house', 'shop', 'big'): s.add(P_('garland'), (0, 0, -3.6 if kind == 'house' else 7.0), 0)
    scatter(s, side, g, 5, 14, 34); tufts(s, side, g, 20)
    if side > 0:  # elektrik xetti
        for z in (-10, 10): s.add(P_('lamp' if z > 0 else 'pole'), (4.15, 0, z), 180 if z > 0 else 0)
        for x in (-.62, 0, .62):
            for z0 in (-10, 10): q = np.linspace(0, 1, 7); s.tube('wire', [(4.15 + x, 6.1 - .45 * 4 * t * (1 - t), z0 + 20 * t - (20 if z0 > 0 else 0) * 0 - (0)) for t in q], .010, 3, col=(.08, .08, .08), cap0=False, cap1=False)
    return s
def styled(st, f):
    def g(): STYLE.clear(); STYLE.update(st); r = f(); STYLE.clear(); return r
    return g
def elders(): # ağsaqqalların yeri: söykənəcəkli skamya, xalça, samovarlı masa, nərd
    s = S(); s.box('planks', (0, .455, -.02), (2.75, .06, .46), 1.); [s.box('planks', (x, .21, -.02), (.10, .43, .40), 1.) for x in (-1.2, 0, 1.2)]
    for y in (.70, .90): s.box('planks', (0, y, -.27), (2.75, .13, .035), 1., rot=(-8, 0, 0))
    for x in (-1.25, 1.25): s.box('planks', (x, .55, -.26), (.08, 1.0, .06), 1.)
    s.box('carpet', (0, .492, -.01), (2.6, .015, .48), 1.3); s.box('planks', (1.95, .62, .05), (.95, .05, .62), 1.)
    for x in (1.55, 2.35):
        for z in (-.18, .28): s.box('planks', (x, .30, z), (.06, .60, .06), 1.)
    g = W('d9a441'); X, Z = 2.18, -.06 # samovar
    s.tube('gold', [(X, y, Z) for y in (.645, .665, .69, .72, .76, .84, .93, .98, 1.0, 1.03, 1.06, 1.10)], [.10, .10, .05, .05, .10, .135, .13, .10, .07, .075, .05, .055], 16, col=g); s.tube('gold', [(X, .78, Z + .12), (X, .78, Z + .19), (X, .75, Z + .20)], .012, 6, col=g)
    for sg in (-1, 1): s.tube('gold', [(X + sg * .12, .90, Z), (X + sg * .18, .92, Z), (X + sg * .18, .86, Z), (X + sg * .13, .82, Z)], .010, 6, col=g)
    for i, (x, z) in enumerate(((1.98, .24), (2.16, .26))): # armudu stəkan + nəlbəki
        s.tube('gloss', [(x, .648, z), (x, .652, z), (x, .66, z)], [.03, .052, .056], 12, col=W('f3efe6')); s.tube('gloss', [(x, .655 + k, z) for k in (0, .02, .045, .07, .085)], [.018, .023, .016, .022, .025], 10, col=W('b5461a'))
    s.box('planks', (1.70, .665, .08), (.40, .035, .44), .5, rot=(0, 8, 0)); s.box('paint', (1.70, .684, .08), (.35, .004, .39), col=W('d8b27a'), rot=(0, 8, 0), sub=9) # nərd taxtası
    for i in range(6):
        for q in (0, 1): z = .08 + (.12 if q else -.12); x = 1.56 + i * .055; s.tri('paint', [(x - .02, .6875, z + (.06 if q else -.06)), (x + .02, .6875, z + (.06 if q else -.06)), (x, .6875, z - (.05 if q else -.05))], [(0, 1, 0)] * 3, [(0, 0)] * 3, tuple(W('5a2a18' if (i + q) % 2 else '22201e')), [[0, 1, 2] if q else [0, 2, 1]])
    for i, (x, z) in enumerate(((1.57, -.04), (1.62, .20), (1.73, .19), (1.78, -.05), (1.84, .02), (1.67, .05))): s.tube('gloss', [(x, .687, z), (x, .698, z)], .019, 10, col=W('f1e6cf' if i % 2 else '2a1a14'))
    return s
def disk(s, m, c, prof, nu, col): # x oxu ətrafında fırlanan profil: [(x, r)...]
    c = np.asarray(c, float); q = np.linspace(0, 2 * np.pi, nu + 1); s.grid(m, np.stack([np.stack([np.full(nu + 1, x), -r * np.cos(q), r * np.sin(q)], -1) + c for x, r in prof]), col=W(col))
def teker(R, w, lug, rim='c9b27a'): # traktor təkəri: protektorlu rezin + disk
    s = S(); h = w / 2; disk(s, 'paint', (0, 0, 0), [(-h * .8, R * .62), (-h, R * .72), (-h * .95, R * .92), (-h * .7, R), (h * .7, R), (h * .95, R * .92), (h, R * .72), (h * .8, R * .62)], 26, '6e6a63')
    for i in range(lug):
        for sg in (-1, 1): a = 360 * (i + .25 * sg) / lug; r = np.radians(a); s.box('paint', (sg * h * .48, (R - .008) * np.cos(r), (R - .008) * np.sin(r)), (h * .92, .035, R * .10), col=W('79756d'), rot=(a, 0, 0), faces='xXYzZ')
    disk(s, 'paint', (0, 0, 0), [(-h * .72, .001), (-h * .70, R * .16), (-h * .45, R * .22), (-h * .45, R * .52), (-h * .82, R * .63)], 22, rim); disk(s, 'paint', (0, 0, 0), [(h * .82, R * .63), (h * .45, R * .52), (h * .45, R * .22), (h * .70, R * .16), (h * .72, .001)], 22, rim)
    for i in range(6): r = i * np.pi / 3; [s.box('paint', (sg * h * .46, R * .3 * np.cos(r), R * .3 * np.sin(r)), (.03, .035, .035), col=W('8a7f68')) for sg in (-1, 1)]
    return s
def traktor(): # köhnə kənd traktoru, üzü +Z
    s = S(); BL, BD = W('6f97ab'), W('5a7c8e'); GR = W('8d8a85'); s.box('paint', (0, .82, .05), (.42, .42, 2.2), col=GR, sub=.6) # ötürücü qutusu
    pr = [(-.34, .98), (-.36, 1.30), (-.30, 1.46), (-.16, 1.53), (0, 1.55), (.16, 1.53), (.30, 1.46), (.36, 1.30), (.34, .98)]; zs = [.28, .75, 1.25, 1.62, 1.70]; k = [1, 1, .97, .92, .84]; G = np.array([[(x * q, .98 + (y - .98) * (1 - (1 - q) * .8), z) for x, y in pr[::-1]] for z, q in zip(zs, k)]); s.grid('paint', G, col=BL) # kapot
    s.grid('paint', np.array([[(x * .84, .98 + (y - .98) * .87, 1.70) for x, y in pr[::-1]], [(0, 1.2, 1.71)] * 9]), col=GR)
    for i in range(6): s.box('paint', (0, 1.03 + i * .07, 1.715), (.46, .022, .02), col=W('8b8f93'))
    for sg in (-1, 1):
        s.tube('metal', [(sg * .31, 1.22, 1.62), (sg * .31, 1.22, 1.76)], [.07, .10], 12, col=W('c9ccd0'), ref=(0, 1, 0)); s.grid('glow', ell((sg * .31, 1.22, 1.765), (.082, .082, .02), 12, 6)); [s.box('paint', (sg * .352, 1.12 + .055 * i, .95), (.012, .025, .62), col=GR) for i in range(4)]
        a = np.radians(np.linspace(-8, 172, 15)); R = .80; s.grid('paint', np.stack([np.stack([np.full(15, sg * x), .66 + (R - dr) * np.sin(a), -.72 + (R - dr) * np.cos(a)], -1) for x, dr in ((.46, .0), (.90, .0), (.92, .05))][::sg]), col=BL); s.grid('paint', np.stack([np.stack([np.full(15, sg * x), .66 + (R - dr) * np.sin(a), -.72 + (R - dr) * np.cos(a)], -1) for x, dr in ((.46, .02), (.90, .02))][::-sg]), col=BD)
        s.grid('paint', np.stack([np.stack([np.full(15, sg * .46), .66 + r * np.sin(a), -.72 + r * np.cos(a)], -1) for r in (R, .35)][::-sg]), col=BD) # iç divar
        for z in (-1.02, .20): s.box('paint', (sg * .56, 1.78, z), (.055, 1.02, .055), col=BL) # kabinə dirəkləri
        s.box('paint', (sg * .56, 1.30, -.41), (.05, .05, 1.2), col=BD); s.tube('metal', [(sg * .56, 1.9, .22), (sg * .78, 1.95, .28)], .012, 5); s.box('paint', (sg * .82, 1.93, .29), (.13, .20, .03), col=GR); s.box('paint', (sg * .55, .50, .35), (.34, .05, .42), col=GR)
        s.box('metal', (sg * .34, .44, 1.32), (.50, .10, .12)) # ön ox
    s.box('paint', (0, 2.32, -.41), (1.36, .10, 1.50), col=W('e9e4d6')); s.box('paint', (0, 2.25, -.41), (1.22, .05, 1.36), col=BD); s.box('paint', (0, 1.42, .22), (1.10, .34, .05), col=BL); s.box('paint', (0, .98, -.40), (.90, .08, 1.15), col=GR); s.box('paint', (0, 1.40, -1.03), (1.1, .5, .04), col=BD)
    s.box('paint', (0, 1.17, -.55), (.46, .12, .42), col=W('3a2a20')); s.box('paint', (0, 1.40, -.78), (.46, .42, .08), col=W('3a2a20')) # oturacaq
    s.tube('metal', [(0, 1.38, .16), (0, 1.55, -.06)], .018, 6); ang = np.linspace(0, 2 * np.pi, 19); s.tube('paint', [(.19 * np.cos(q), 1.555 + .19 * np.sin(q) * .55, -.06 + .19 * np.sin(q) * .83) for q in ang], .015, 6, col=GR, ref=(0, 1, 0), cap0=False, cap1=False)
    s.tube('metal', [(.2, 1.5, 1.05), (.2, 1.85, 1.05), (.2, 2.30, 1.05)], [.045, .055, .035], 9, col=(.35, .33, .32)); s.tube('metal', [(0, .55, -1.05), (0, .52, -1.40)], .04, 6); s.box('sign', (0, .72, 1.74), (.44, .12, .015)) if False else (s.box('paint', (0, .80, 1.36), (.40, .24, .66), col=GR), s.box('paint', (0, .60, 1.32), (.18, .30, .16), col=GR), s.box('paint', (0, .82, 1.72), (.52, .13, .06), col=W('b9b4a6')))
    for m in s.g: # pas və toz: köhnə, solğun boya
        g = s.g[m]
        for i, (P, C) in enumerate(zip(g[0], g[3])): n = fbm(P, 3.2, 4); r = ss(.56, .70, n) * .55 * (m == 'paint'); d = .30 * ss(.95, .35, P[:, 1]); C = mix(C, W('8a5636') * (.7 + .5 * fbm(P, 30, 2))[:, None], r); g[3][i] = np.clip(mix(C, W('b09a78'), d) * (.88 + .24 * fbm(P, 9, 2))[:, None], 0, 1)
    return s
PROPS = dict(house_a=house_a, shop=shop, barn=barn, coop=coop, haybale=haybale, haystack=haystack, wall=wall, gate=gate, fence=fence, well=well, spring=spring, tree_a=lambda: tree(0, 1), tree_b=lambda: tree(1, 2), tree_c=lambda: tree(2, 3), bush=bush, flowerbush=lambda: bush('flower', 4, 11, .55), tuft=tuft, pole=pole, lamp=lamp, flag=flagpole, cart=cart, barrel=barrel, h2a=styled(dict(win='w_bars', door='d_dark'), lambda: house2('e9c98a', '2f6c78', '3f8a96', rugs=1, seed=1)), h2b=styled(dict(win='w_blue', door='d_red'), lambda: house2('d9836a', 'e8dcc0', '6d8f5a', stone=False, rugs=2, seed=2)), h2c=styled(dict(win='w_brown', door='d_brown'), lambda: house2('9cc4cf', '7a4a28', 'a8542f', rugs=1, seed=3)), h1a=styled(dict(win='w_white', door='d_grey'), lambda: house1('f0e2c0', '3d7f94', '3f93a8')), h1b=styled(dict(win='w_brown', door='d_dark'), lambda: house1('b9d3b4', '7a3f28', 'b0522f')), h1c=styled(dict(win='w_shut', door='d_brown'), lambda: house1('eab98c', '4a6b3a', '5d8a48')), woodpile=woodpile, crates=crates, pumpkins=pumpkins, melons_=melons, ruglin=ruglin, jugs=jugs, garland=garland)
if __name__ == '__main__':
    what = sys.argv[2]
    if what == 'props':
        for n in PROPS: P_(n).write('p_' + n, .9)
    elif what == 'houses': # seqmentlərdəki evlərin yeri -> occluder-lər
        json.dump({i: [[a, round(b, 2), round(c, 1)] for a, b, c in json.load(open(f'{OUT}/../build/houses_{i}.json'))] for i in range(8)}, open(f'{OUT}/models/houses.json', 'w'))
    elif what == 'traktor': S.HD = (2, 2); S.BV = .012; traktor().write('traktor', .7); setattr(S, 'HD', (2, 1)); setattr(S, 'BV', 0.); teker(.66, .40, 14).write('teker_a', 0); teker(.42, .24, 12).write('teker_q', 0)
    elif what == 'elders': elders().write('skamya', .6)
    elif what == 'items':
        HD_ = dict(o_melons=(1, 1), o_rocks=(1, 1), o_haybale=(3, 2), o_cart=(2, 2), i_coin=(3, 2), i_double=(3, 2), i_nar=(3, 2), i_heart=(3, 2)); BV_ = dict(o_hurdle=.02, o_cart=.014, o_beam=.025)
        for n, f, a in (('o_haybale', haybale, .6), ('o_logs', logs, .5), ('o_hurdle', hurdle, .5), ('o_melons', melons, .4), ('o_barrel', barrel, .5), ('o_rocks', rocks, .5), ('o_cart', cart, .8), ('o_beam', beam, .5), ('o_washline', washline, 0), ('i_coin', coin, 0), ('i_heart', heart, 0), ('i_magnet', magnet, 0), ('i_tea', tea, 0), ('i_nar', nar, 0), ('i_double', double, 0), ('i_star', star, 0), ('i_skeyt', skeyt, 0)):
            if len(sys.argv) > 3 and n != sys.argv[3]: continue
            S.HD = HD_.get(n, (3, 2)); S.BV = BV_.get(n, 0.); f().write(n, a)
    else:
        KINDS = [('house', 'balcony'), ('balcony', 'house'), ('shop', 'big'), ('farm', 'meadow'), ('meadow', 'farm'), ('spring', 'orchard'), ('big', 'shop'), ('orchard', 'spring')]
        i = int(what); a, b = KINDS[i]; half(a, -1, 100 + i).write(f's{i}_l', 1.3, 14); half(b, 1, 200 + i).write(f's{i}_r', 1.3, 14); json.dump(HS, open(f'{OUT}/../build/houses_{i}.json', 'w'))
