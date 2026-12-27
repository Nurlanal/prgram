"""Modelleme kitabxanasi: parca (grid) -> atlas teksturasi + AO + skin + animasiya -> GLB."""
import numpy as np, json, struct, io, math
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
import bpy  # mathutils-i aktivlesdirir
from mathutils.bvhtree import BVHTree
from mathutils import Vector
rng = np.random.default_rng(7)

# ---------- kuy (noise) ----------
_N = gaussian_filter(np.random.default_rng(3).random((64, 64, 64)), 0.8, mode='wrap')
_N = (_N - _N.min()) / (_N.max() - _N.min())
def noise(p, f):
    q = np.asarray(p, float) * f
    if q.ndim == 1: return float(noise(q[None], 1)[0])
    return map_coordinates(_N, [q[..., 0] % 64, q[..., 1] % 64, q[..., 2] % 64], order=1, mode='grid-wrap')
def fbm(p, f, o=4):
    s = 0; a = 0.5; t = 0
    for i in range(o):
        s = s + a * noise(np.asarray(p) + i * 7.3, f * 2 ** i); t += a; a *= .5
    return s / t
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    t = np.asarray(t)[..., None]; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def lerp_keys(x, keys):
    k = np.array(keys, float); return [np.interp(x, k[:, 0], k[:, i]) for i in range(1, k.shape[1])]

# ---------- formalar ----------
def tube(path, ra, rb, nu=12, ref=(0, 0, 1), p=2.0, cap0=True, cap1=True, off=None):
    """path (n,3); ra: yan radius, rb: ref istiqametinde radius. cavab (nv,nu+1,3)"""
    path = np.asarray(path, float); n = len(path)
    ra = np.broadcast_to(np.asarray(ra, float), n).copy(); rb = np.broadcast_to(np.asarray(rb, float), n).copy()
    pp = np.broadcast_to(np.asarray(p, float), n)
    T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    ref = np.asarray(ref, float); th = -np.linspace(0, 2 * np.pi, nu + 1)
    c, s = np.cos(th), np.sin(th); R = []
    for i in range(n):
        side = np.cross(T[i], ref); side /= np.linalg.norm(side) + 1e-9
        fw = np.cross(side, T[i]); e = 2 / pp[i]
        cc = np.sign(c) * np.abs(c) ** e; sn = np.sign(s) * np.abs(s) ** e
        R.append(path[i] + np.outer(cc * ra[i], side) + np.outer(sn * rb[i], fw))
    if cap0: R.insert(0, np.repeat(path[:1], nu + 1, 0))
    if cap1: R.append(np.repeat(path[-1:], nu + 1, 0))
    return np.array(R)
def smooth_path(pts, vals, n):
    """nezaret noqtelerinden hamar yol ve radiuslar (Catmull-Rom)"""
    A = np.hstack([np.asarray(pts, float), np.asarray(vals, float)]); m = len(A)
    out = []
    for t in np.linspace(0, m - 1 - 1e-6, n):
        i = int(t); f = t - i
        p0, p1, p2, p3 = A[max(i - 1, 0)], A[i], A[min(i + 1, m - 1)], A[min(i + 2, m - 1)]
        out.append(.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3))
    out = np.array(out); return out[:, :3], out[:, 3:]
def ell(c, r, nu=12, nv=8, axis=1, rot=None):
    v = np.linspace(0, np.pi, nv + 1); u = np.linspace(0, 2 * np.pi, nu + 1)
    V, U = np.meshgrid(v, u, indexing='ij')
    P = np.stack([np.sin(V) * np.cos(U), -np.cos(V), -np.sin(V) * np.sin(U)], -1)
    P = P * np.asarray(r)
    if rot is not None: P = P @ rotm(*rot).T
    return P + np.asarray(c)
def _herm(P, k, corner):
    """P (n,m,d): 0-cı ox üzrə k dəfə sıx hamar əyri; `corner` dərəcədən iti künclər iti qalır"""
    n = len(P)
    if k < 2: return P
    if n < 3: return lin(P, k)
    D = np.diff(P, axis=0); per = np.allclose(P[0], P[-1], atol=1e-6); L = np.linalg.norm(D[..., :3], axis=-1, keepdims=True)
    prev = np.concatenate([D[-1:] if per else D[:1], D]); nxt = np.concatenate([D, D[:1] if per else D[-1:]]); lp = np.concatenate([L[-1:] if per else L[:1], L]); ln = np.concatenate([L, L[:1] if per else L[-1:]])
    cs = (prev[..., :3] * nxt[..., :3]).sum(-1, keepdims=True) / (lp * ln + 1e-12); ok = (cs > math.cos(math.radians(corner))) & (lp > 1e-6) & (ln > 1e-6) & (np.maximum(lp, ln) < 6 * np.minimum(lp, ln) + 1e-9)
    # tangens: qeyri-bərabər addım üçün (uzunluğa görə), künclərdə birtərəfli
    T = (prev / (lp + 1e-9) * ln + nxt / (ln + 1e-9) * lp) / (lp + ln + 1e-9); m0 = np.where(ok[:-1], T[:-1] * L, D); m1 = np.where(ok[1:], T[1:] * L, D); o = []
    for j in range(k): t = j / k; o.append((2 * t ** 3 - 3 * t * t + 1) * P[:-1] + (t ** 3 - 2 * t * t + t) * m0 + (-2 * t ** 3 + 3 * t * t) * P[1:] + (t ** 3 - t * t) * m1)
    return np.vstack([np.stack(o, 1).reshape(-1, *P.shape[1:]), P[-1:]])
def lin(P, k):
    """0-cı ox üzrə k dəfə sıx, xətti (rənglər üçün)"""
    if k < 2: return P
    t = (np.arange(k) / k).reshape(1, k, 1, 1); return np.vstack([(P[:-1, None] * (1 - t) + P[1:, None] * t).reshape(-1, *P.shape[1:]), P[-1:]])
def dense(P, ku=2, kv=1):
    """şəbəkəni hamar sıxlaşdırır: ku çevrə, kv uzunluq üzrə"""
    P = np.asarray(P, float); Q = _herm(P, kv, 48); return _herm(Q.transpose(1, 0, 2), ku, 78).transpose(1, 0, 2)
def rotm(x, y, z):
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def quat(x, y, z):
    M = rotm(x, y, z); w = math.sqrt(max(0, 1 + M[0, 0] + M[1, 1] + M[2, 2])) / 2
    if w > 1e-3: return [(M[2, 1] - M[1, 2]) / (4 * w), (M[0, 2] - M[2, 0]) / (4 * w), (M[1, 0] - M[0, 1]) / (4 * w), w]
    from mathutils import Matrix
    q = Matrix(M.tolist()).to_quaternion(); return [q.x, q.y, q.z, q.w]

class Part:
    def __init__(s, P, color, weights, tex=(64, 64), height=None, flip=False, normal=None, ao=1.0, double=False):
        s.P = np.asarray(P, float); s.color = color; s.w = weights; s.tex = tex; s.height = height; s.flip = flip; s.ao = ao; s.double = double
def solid(c, var=.06, f=40):
    c = hexc(c) if isinstance(c, str) else np.asarray(c)
    return lambda p, n, u, v: np.clip(c * (1 - var + 2 * var * fbm(p, f, 3))[..., None], 0, 1)
def bone(name): return lambda p: {name: np.ones(len(p))}
def chain(axis, stops):
    """stops: [(koordinat, sumuk)...] artan; aralarda hamar kecid"""
    def f(p):
        x = p[:, axis] if isinstance(axis, int) else axis(p); w = {}
        ks = [k for k, _ in stops]
        for i, (k, b) in enumerate(stops):
            t = np.zeros(len(ks)); t[i] = 1
            w[b] = w.get(b, 0) + np.interp(x, ks, t)
        return w
    return f

class Model:
    def __init__(s, name, bones, atlas=512):
        s.name = name; s.parts = []; s.bones = bones; s.atlas = atlas; s.anims = {}; s.extra = {}
    def add(s, *a, **k): s.parts.append(Part(*a, **k))
    def anim(s, name, dur, fn, fps=24, loop=True):
        n = max(2, int(round(dur * fps)) + 1); ts = np.linspace(0, dur, n)
        s.anims[name] = (ts, [fn(t / dur) for t in ts])
    def pack(s):
        """raf uzre yerlesdirme; sigmirsa teksturalari kicildir"""
        sc = 1.0
        while True:
            order = sorted(s.parts, key=lambda p: -p.tex[1]); x = y = h = 0; ok = True
            for p in order:
                w, hh = max(4, int(p.tex[0] * sc)), max(4, int(p.tex[1] * sc))
                if x + w + 4 > s.atlas: x = 0; y += h; h = 0
                if x + w + 4 > s.atlas or y + hh + 4 > s.atlas: ok = False; break
                p.rect = (x + 2, y + 2, w, hh); x += w + 4; h = max(h, hh + 4)
            if ok: break
            sc *= .96
        print(s.name, 'atlas scale %.2f' % sc)
    def geometry(s):
        V, N, UV, F, W, off = [], [], [], [], [], 0
        for p in s.parts:
            P = p.P; nv, nu = P.shape[:2]
            idx = np.arange(nv * nu).reshape(nv, nu)
            a, b, c, d = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
            f = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); pts = P.reshape(-1, 3)
            if p.flip: f = f[:, ::-1]
            fn = np.cross(pts[f[:, 1]] - pts[f[:, 0]], pts[f[:, 2]] - pts[f[:, 0]])
            good = np.linalg.norm(fn, axis=1) > 1e-10; f = f[good]; fn = fn[good]
            _, inv = np.unique(np.round(pts, 5), axis=0, return_inverse=True); inv = inv.ravel()
            nn = np.zeros((inv.max() + 1, 3))
            for k in range(3): np.add.at(nn, inv[f[:, k]], fn)
            n = nn[inv]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
            rx, ry, rw, rh = p.rect
            uu = np.tile(np.linspace(0, 1, nu), nv); vv = np.repeat(np.linspace(0, 1, nv), nu)
            uv = np.c_[(rx + .5 + uu * (rw - 1)) / s.atlas, (ry + .5 + vv * (rh - 1)) / s.atlas]
            p.N = n.reshape(P.shape); w = p.w(pts)
            if p.double:
                f = np.vstack([f, f[:, ::-1] + len(pts)]); pts = np.vstack([pts, pts]); n = np.vstack([n, -n]); uv = np.vstack([uv, uv])
                w = {k: np.r_[np.broadcast_to(q, len(q)), q] for k, q in w.items()}
            p.off = off; V.append(pts); N.append(n); UV.append(uv); F.append(f + off); W.append(w); off += len(pts)
        s.V, s.N, s.UV, s.F = np.vstack(V), np.vstack(N), np.vstack(UV), np.vstack(F)
        bn = [b[0] for b in s.bones]; full = np.zeros((off, len(bn))); o = 0
        for w, v in zip(W, V):
            for k, q in w.items(): full[o:o + len(v), bn.index(k)] += np.broadcast_to(q, len(v))
            o += len(v)
        full = np.clip(full, 0, None); top = np.argsort(-full, 1)[:, :4]
        if top.shape[1] < 4: top = np.pad(top, ((0, 0), (0, 4 - top.shape[1])))
        tw = np.take_along_axis(full, top, 1)
        if len(bn) < 4: tw[:, len(bn):] = 0
        s.J = top.astype(np.uint8); s.WT = (tw / tw.sum(1, keepdims=True)).astype(np.float32)
    def ao(s, rays=20, dist=.35):
        bvh = BVHTree.FromPolygons([tuple(v) for v in s.V], [tuple(f) for f in s.F.tolist()])
        g = np.random.default_rng(1); d = g.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
        ao = np.ones(len(s.V))
        for i, (v, n) in enumerate(zip(s.V, s.N)):
            dd = d + n * 1.05; o = Vector(v + n * dist * .02); hit = 0
            for r in dd:
                h = bvh.ray_cast(o, Vector(r), dist)
                if h[0] is not None: hit += 1 - .6 * h[3] / dist
            ao[i] = 1 - hit / rays
        s.AO = ao
    def bake(s, normal_strength=1.0):
        A = np.zeros((s.atlas, s.atlas, 3)); H = np.zeros((s.atlas, s.atlas, 3)); H[:] = (.5, .5, 1)
        for p in s.parts:
            x, y, w, h = p.rect; nv, nu = p.P.shape[:2]
            vv, uu = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij')
            co = [vv * (nv - 1), uu * (nu - 1)]
            def up(G): return np.stack([map_coordinates(G[..., k], co, order=1) for k in range(G.shape[2])], -1)
            pos = up(p.P); nr = up(p.N); col = np.clip(p.color(pos, nr, uu, vv), 0, 1)
            a = up(s.AO[p.off:p.off + nv * nu].reshape(nv, nu, 1))[..., 0]
            col = col * (1 - p.ao * .75 * (1 - np.clip(a, 0, 1)))[..., None]
            if p.height is not None:
                hh = p.height(pos, uu, vv) * normal_strength
                gx = np.gradient(hh, axis=1); gy = np.gradient(hh, axis=0)
                n = np.stack([-gx, gy, np.ones_like(hh)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
            else: n = np.zeros((h, w, 3)); n[..., 2] = 1
            for T, src in ((A, col), (H, n * .5 + .5)):
                T[y - 2:y + h + 2, x - 2:x + w + 2] = np.pad(src, ((2, 2), (2, 2), (0, 0)), mode='edge')
        s.albedo, s.normal = A, H
    def build(s, out, ao_dist=.35, normal=True, ns=1.0):
        s.pack(); s.geometry(); s.ao(dist=ao_dist); s.bake(ns); s.write(out, normal)
        t = out.replace('/models/', '/textures/').replace('.glb', '')
        for q, a in (('_a', s.albedo), ('_n', s.normal)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(t + q + '.png', optimize=True)
        print('  verts %d tris %d bones %d anims %s' % (len(s.V), len(s.F), len(s.bones), list(s.anims)))
    def write(s, out, normal=True, embed=True):
        buf = bytearray(); views = []; acc = []
        def view(b, target=None):
            while len(buf) % 4: buf.append(0)
            v = dict(buffer=0, byteOffset=len(buf), byteLength=len(b))
            if target: v['target'] = target
            buf.extend(b); views.append(v); return len(views) - 1
        def ac(a, ct, ty, target=None, mm=False):
            d = dict(bufferView=view(a.tobytes(), target), componentType=ct, count=len(a), type=ty)
            if mm: d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
            acc.append(d); return len(acc) - 1
        f32 = lambda a: np.asarray(a, np.float32)
        def png(im):
            b = io.BytesIO(); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(b, 'PNG', optimize=True); return b.getvalue()
        images = [dict(bufferView=view(png(s.albedo)), mimeType='image/png', name=s.name + '_albedo')] if embed else []
        mat = dict(name=s.name, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.9))
        if embed: mat['pbrMetallicRoughness']['baseColorTexture'] = dict(index=0)
        if normal and embed:
            images.append(dict(bufferView=view(png(s.normal)), mimeType='image/png', name=s.name + '_normal')); mat['normalTexture'] = dict(index=1)
        at = dict(POSITION=ac(f32(s.V), 5126, 'VEC3', 34962, True), NORMAL=ac(f32(s.N), 5126, 'VEC3', 34962), TEXCOORD_0=ac(f32(s.UV), 5126, 'VEC2', 34962),
                  JOINTS_0=ac(s.J, 5121, 'VEC4', 34962), WEIGHTS_0=ac(f32(s.WT), 5126, 'VEC4', 34962))
        ind = ac(s.F.astype(np.uint32).ravel(), 5125, 'SCALAR', 34963)
        bn = [b[0] for b in s.bones]; pos = {b[0]: np.array(b[2], float) for b in s.bones}
        nodes = []; roots = []
        for n, par, p in s.bones:
            nodes.append(dict(name=n, translation=(pos[n] - (pos[par] if par else 0)).tolist()))
        for i, (n, par, p) in enumerate(s.bones):
            if par: nodes[bn.index(par)].setdefault('children', []).append(i)
            else: roots.append(i)
        ibm = np.tile(np.eye(4), (len(bn), 1, 1))
        for i, n in enumerate(bn):
            ibm[i, 3, :3] = -pos[n]
            if getattr(s, 'align', None): R, t = s.align[n]; ibm[i, :3, :3] = R.T; ibm[i, 3, :3] = t - pos[n]
        skin = dict(joints=list(range(len(bn))), inverseBindMatrices=ac(f32(ibm).reshape(-1, 16), 5126, 'MAT4'), skeleton=roots[0])
        nodes.append(dict(name=s.name, mesh=0, skin=0)); 
        nodes.append(dict(name='Root', children=roots + [len(nodes) - 1]))
        anims = []
        for an, (ts, poses) in s.anims.items():
            ti = ac(f32(ts), 5126, 'SCALAR', mm=True); ch = []; sm = []
            used = set().union(*poses)
            for b in sorted(used):
                if b.startswith('@'):
                    k = b[1:]; base = np.array(nodes[bn.index(k)]['translation'])
                    a = f32([base + np.array(q.get(b, (0, 0, 0))) for q in poses]); path = 'translation'; ty = 'VEC3'
                elif b.startswith('#'):
                    k = b[1:]; a = f32([q.get(b, (1, 1, 1)) for q in poses]); path = 'scale'; ty = 'VEC3'
                else:
                    k = b; a = np.array([quat(*q.get(b, (0, 0, 0))) for q in poses])
                    for i in range(1, len(a)):
                        if a[i] @ a[i - 1] < 0: a[i] *= -1
                    a = f32(a); path = 'rotation'; ty = 'VEC4'
                sm.append(dict(input=ti, output=ac(a, 5126, ty), interpolation='LINEAR')); ch.append(dict(sampler=len(sm) - 1, target=dict(node=bn.index(k), path=path)))
            anims.append(dict(name=an, channels=ch, samplers=sm))
        g = dict(asset=dict(version='2.0', generator='Miris asset pipeline'), scene=0, scenes=[dict(nodes=[len(nodes) - 1])], nodes=nodes,
                 meshes=[dict(name=s.name, primitives=[dict(attributes=at, indices=ind, material=0)])], skins=[skin], materials=[mat],
                 textures=[dict(source=i, sampler=0) for i in range(len(images))], samplers=[dict(magFilter=9729, minFilter=9987)], images=images, accessors=acc, bufferViews=views)
        if not images: del g['images'], g['textures'], g['samplers']
        if anims: g['animations'] = anims
        while len(buf) % 4: buf.append(0)
        g['buffers'] = [dict(byteLength=len(buf))]
        j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4)
        with open(out, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf))); f.write(struct.pack('<II', len(j), 0x4E4F534A) + j); f.write(struct.pack('<II', len(buf), 0x004E4942) + buf)
