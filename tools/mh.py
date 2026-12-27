"""MakeHuman (CC0) bədən/geyim meşlərini oxuyur. Data: npm paketi ara3d-data (tools/fetch.sh yükləyir)."""
import struct, json, gzip, os, numpy as np
D = os.environ.get('MH_DATA', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../build/src/ara3d-data/package/assets'))
T = {'Uint32Array': '<u4', 'Float32Array': '<f4', 'Uint8Array': 'u1', 'Uint16Array': '<u2'}
def pack(f):
    b = gzip.open(f'{D}/{f}').read(); n = struct.unpack('<I', b[4:8])[0]; j = json.loads(b[8:8 + n]); o = 8 + n
    return j['meta'], {a['name']: np.frombuffer(b, T[a['type']], a['length'], o + a['offset']) for a in j['arrays']}
class Human:
    def __init__(s, mods):
        s.meta, a = pack('base.pack'); s.a = a; s.P = a['positions'].reshape(-1, 3).astype(float).copy(); tm, t = pack('targets.pack')
        for k, w in mods.items():
            o, n, sc = tm['targets'][k]
            if not n: continue
            i = t['idx'][o:o + n].astype(np.int64).cumsum() % 65536
            d = np.stack([(t[c + 'lo'][o:o + n].astype(np.uint16) | (t[c + 'hi'][o:o + n].astype(np.uint16) << 8)).astype(np.int64).cumsum() for c in 'xyz'], -1); d = ((d + 32768) % 65536 - 32768) * sc
            s.P[i] += d * w
        wo = a['wOff']; s.nb = len(s.meta['bones']); s.W = np.zeros((len(s.P), s.nb)); r = np.repeat(np.arange(len(s.P)), np.diff(wo)); np.add.at(s.W, (r, a['wBone']), a['wVal'])
        s.bn = [b['name'] for b in s.meta['bones']]
    def joint(s, bone, end='head'): b = s.meta['bones'][s.bn.index(bone)]; return s.P[s.meta['joints'][b[end]]].mean(0)
    def body(s):
        a = s.a; return s.P, a['faceVerts'].reshape(-1, 4), a['faceUVs'].reshape(-1, 4), a['uvs'].reshape(-1, 2), s.W
    def proxy(s, f):
        """geyimi bədənə oturdur -> (P, quads, uvquads, uv, W, silinən bədən nöqtələri)"""
        m, a = pack('proxies/' + f + '.pack'); r = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3); sc = [abs(s.P[i, k] - s.P[j, k]) / d for k, (i, j, d) in enumerate(m['scale'])]
        P = (s.P[r] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * sc; W = np.clip((s.W[r] * w[..., None]).sum(1), 0, None); W /= W.sum(1, keepdims=True) + 1e-9
        fs = a['faceSizes']; assert (fs <= 4).all(); 
        if (fs == 4).all(): q, u = a['faceVerts'].reshape(-1, 4), a['faceUVs'].reshape(-1, 4)
        else:
            o = np.r_[0, np.cumsum(fs)[:-1]]; k = np.minimum(np.arange(4)[None], fs[:, None] - 1) + o[:, None]; q, u = a['faceVerts'][k], a['faceUVs'][k]
        return P, q.astype(int), u.astype(int), a['uvs'].reshape(-1, 2), W, a.get('deleteVerts', np.zeros(0, int)).astype(int)
def tris(q): f = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); return f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
def raster(xy, z, F, W, H):
    """ortoqrafik z-bufer: (üçbucaq id, barisentrik); xy piksel, z böyük = yaxın"""
    I = np.full((H, W), -1); Zb = np.full((H, W), -1e9); B = np.zeros((H, W, 3)); t = xy[F]; lo = np.floor(t.min(1)).astype(int); hi = np.ceil(t.max(1)).astype(int)
    ar = (t[:, 1, 0] - t[:, 0, 0]) * (t[:, 2, 1] - t[:, 0, 1]) - (t[:, 2, 0] - t[:, 0, 0]) * (t[:, 1, 1] - t[:, 0, 1])
    for i in range(len(F)):
        if abs(ar[i]) < 1e-9: continue
        x0, y0 = max(lo[i, 0], 0), max(lo[i, 1], 0); x1, y1 = min(hi[i, 0], W - 1), min(hi[i, 1], H - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); a, b, c = t[i]
        w0 = ((b[0] - X) * (c[1] - Y) - (c[0] - X) * (b[1] - Y)) / ar[i]; w1 = ((c[0] - X) * (a[1] - Y) - (a[0] - X) * (c[1] - Y)) / ar[i]; w2 = 1 - w0 - w1; zz = w0 * z[F[i, 0]] + w1 * z[F[i, 1]] + w2 * z[F[i, 2]]
        s = np.s_[y0:y1 + 1, x0:x1 + 1]; m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4) & (zz > Zb[s]); Zb[s][m] = zz[m]; I[s][m] = i; B[s][m] = np.stack([w0, w1, w2], -1)[m]
    return I, B, Zb
def normals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def shade(P, F, C, yaw=0, box=None, W=300, H=640):
    """tez baxış"""
    a = np.radians(yaw); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); Q = P @ R.T; x0, x1, y0, y1 = box; s = min(W / (x1 - x0), H / (y1 - y0))
    xy = np.c_[(Q[:, 0] - (x0 + x1) / 2) * s + W / 2, H / 2 - (Q[:, 1] - (y0 + y1) / 2) * s]; I, B, _ = raster(xy, Q[:, 2], F, W, H); N = normals(Q, F); n = (N[F[I]] * B[..., None]).sum(2); L = np.array([.4, .5, .75]); d = np.clip((n @ L), 0, 1) * .8 + .22
    c = (C[F[I]] * B[..., None]).sum(2) * d[..., None]; c[I < 0] = (.35, .42, .5); return (np.clip(c, 0, 1) * 255).astype(np.uint8)
