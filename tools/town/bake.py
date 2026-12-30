"""Şəhər modeli ("City" — Voxelatio, CC BY 4.0) → oyunun formatı. python bake.py <city.npz+m*.png qovluğu> <assets/models>
Çıxış: town.json (bloklar, toqquşma qutuları, səki xəritəsi), town.webp (tekstura laylarının sütunu), town-b.webp (böyük atlas)"""
import sys, json, base64, numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
D, OUT = Path(sys.argv[1]), Path(sys.argv[2]); z = np.load(D / 'city.npz'); P, U, T, M = z['P'], z['U'], z['T'], z['M']
S = 8.0; OX, OZ = 440.0, 0.0; CX, CZ = -4.6, 5.2   # model vahidi → metr; oyun sahəsinin mərkəzi
P = np.c_[(P[:, 0] - CX) * S + OX, (P[:, 1] - .438) * S, (P[:, 2] - CZ) * S + OZ]
road = np.isin(M, [2, 3, 4]); side = M == 30
g = np.unique(T[road | side]); y = P[g, 1]; P[g, 1] = np.where(y > .1, .15, np.clip(y, -.02, 0))   # səki 0.38 → 0.15 m
A = P[T]; n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); ar = np.linalg.norm(n, axis=1); ok = (ar > 1e-5) & (A[..., 1].max(1) > -.03); T, M, A, n = T[ok], M[ok], A[ok], n[ok] / ar[ok][:, None]; road, side = road[ok], side[ok]
print('üçb', len(T), 'x', P[:, 0].min(), P[:, 0].max(), 'z', P[:, 2].min(), P[:, 2].max())
# ---------- toqquşma xəritəsi ----------
C = .35; W, H = int(378 * .7 / C), int(430 * .7 / C); X0, Z0 = OX - W * C / 2, OZ - H * C / 2
low = np.zeros((H, W), bool); top = np.zeros((H, W), np.float32); rd = np.zeros((H, W), bool); sd = np.zeros((H, W), bool)
q = (A[..., 0].max(1) > X0) & (A[..., 0].min(1) < X0 + W * C) & (A[..., 2].max(1) > Z0) & (A[..., 2].min(1) < Z0 + H * C); a = A[q]; kr, ks = road[q], side[q]
L = np.max([np.linalg.norm(a[:, i] - a[:, (i + 1) % 3], axis=1) for i in range(3)], 0); N = np.clip(np.ceil(L / .22).astype(int), 1, 700)
for m in np.unique(N):
    I = np.where(N == m)[0]; i, j = np.meshgrid(np.arange(m + 1), np.arange(m + 1), indexing='ij'); k = i + j <= m; b = np.stack([i[k], j[k], m - i[k] - j[k]], 1) / m
    for c in range(0, len(I), max(1, 400000 // len(b))):
        J = I[c:c + max(1, 400000 // len(b))]; p = np.einsum('kb,nbd->nkd', b, a[J]); ix = np.floor((p[..., 0] - X0) / C).astype(int); iz = np.floor((p[..., 2] - Z0) / C).astype(int); o = (ix >= 0) & (iz >= 0) & (ix < W) & (iz < H); yy = p[..., 1]
        gr = (kr | ks)[J][:, None] & o; lo = o & ~gr & (yy > .45) & (yy < 1.75); low[iz[lo], ix[lo]] = 1; up = o & ~gr; np.maximum.at(top, (iz[up], ix[up]), yy[up])
        f = kr[J][:, None] & o; rd[iz[f], ix[f]] = 1; f = ks[J][:, None] & o; sd[iz[f], ix[f]] = 1
sd = nd.binary_closing(sd, iterations=2) & ~low
# küçədən çatılmayan hər yer (bina içi, həyət) bağlanır; yol/səki olmayan sahə də
fr = ~low & (rd | sd | nd.binary_dilation(rd | sd, iterations=3)); lb, _ = nd.label(fr); big = np.bincount(lb[lb > 0]).argmax(); walk = lb == big; walk = nd.binary_opening(walk, iterations=1)
near = nd.binary_dilation(walk, iterations=3); solid = ~walk & near
# avtomobil və digər alçaq əşyalar öz hündürlüyünü saxlayır
t = np.where(low, top, 12); t = nd.grey_dilation(np.where(solid, t, 0), size=(3, 3)); cls = np.where(~solid, 0, np.where(t < 2.4, np.clip(np.ceil(t / .4), 2, 6), 30)).astype(int)
Rb = []; use = cls.copy()
for r in range(H):
    c = 0
    while c < W:
        v = use[r, c]
        if not v: c += 1; continue
        e = c
        while e < W and use[r, e] == v: e += 1
        b = r + 1
        while b < H and (use[b, c:e] == v).all(): b += 1
        use[r:b, c:e] = 0; Rb.append([round(X0 + (c + e) / 2 * C, 2), round(Z0 + (r + b) / 2 * C, 2), round((e - c) * C, 2), round((b - r) * C, 2), round(v * .4, 1)]); c = e
print('keçilən m²', walk.sum() * C * C, 'qutu', len(Rb))
gy = (sd & ~rd)[::2, ::2]; im = np.zeros((H, W, 3), np.uint8); im[walk & rd] = (90, 90, 96); im[walk & ~rd] = (150, 145, 130); im[(cls > 0) & (cls < 30)] = (220, 120, 30); im[cls == 30] = (60, 20, 20); Image.fromarray(im).save(D / 'map.png')
# ---------- teksturalar: hamısı 256² lay, ortocity ayrıca ----------
mats = sorted(set(M.tolist())); lay = {m: i for i, m in enumerate([m for m in mats if m != 1])}; Y = Image.new('RGB', (256, 256 * len(lay)))
for m, i in lay.items():
    f = D / f'm{m}.png'; I = Image.open(f).convert('RGB').resize((256, 256), Image.LANCZOS) if f.exists() else Image.new('RGB', (256, 256), (52, 46, 34)); Y.paste(I, (0, 256 * i))
Y.save(OUT / 'town.webp', quality=82, method=6); Image.open(D / 'm1.png').convert('RGB').save(OUT / 'town-b.webp', quality=82, method=6)
# ---------- bloklar ----------
B = 52.0; c = A.mean(1); bx = np.floor((c[:, 0] - P[:, 0].min()) / B).astype(int); bz = np.floor((c[:, 2] - P[:, 2].min()) / B).astype(int); key = bx * 100 + bz; V = []; Id = []; ch = []; nv = ni = 0; lo = P.min(0) - .1; hi = P.max(0) + .1; lo[1] = -.1
uv = U[T]; layer = np.array([lay.get(m, 255) for m in M]); win = np.isin(M, [11, 14, 17, 19, 21, 22, 27, 28, 29, 32, 33, 34, 36, 37, 7, 8])
def emit(I, big):
    global nv, ni
    for s in range(0, len(I), 20000):
        J = I[s:s + 20000]; p = np.round((A[J] - lo) / (hi - lo) * 65535).astype(np.int64).clip(0, 65535).reshape(-1, 3); u = np.round(uv[J] * 6000).clip(-32767, 32767).astype(np.int64).reshape(-1, 2); nn = np.repeat(np.round(n[J] * 127).astype(np.int64), 3, 0); l = np.repeat(np.where(big, 0, layer[J]) + 128 * win[J], 3)
        R = np.c_[p, u, nn, l]; q_, iv = np.unique(R, axis=0, return_inverse=True); iv = iv.ravel().astype('<u2'); assert len(q_) < 65536
        V.append(q_); Id.append(iv); ch.append([nv, len(q_), ni, len(iv), int(big)]); nv += len(q_); ni += len(iv)
for k in np.unique(key):
    I = np.where((key == k) & (M != 1))[0]; I2 = np.where((key == k) & (M == 1))[0]
    if len(I): emit(I, False)
    if len(I2): emit(I2, True)
V = np.concatenate(V); Id = np.concatenate(Id); by = b''.join([V[:, i].astype('<u2').tobytes() for i in range(3)] + [V[:, i].astype('<i2').tobytes() for i in (3, 4)] + [V[:, i].astype('i1').tobytes() for i in (5, 6, 7)] + [V[:, 8].astype('u1').tobytes()] + [Id.tobytes()])
J = dict(lo=lo.round(3).tolist(), hi=hi.round(3).tolist(), nv=nv, ni=ni, nl=len(lay), ch=ch, col=Rb, gx=gy.shape[1], gz=gy.shape[0], x0=X0, z0=Z0, c=C * 2, gy=base64.b64encode(np.packbits(gy.ravel()).tobytes()).decode(), bin=base64.b64encode(by).decode())
(OUT / 'town.json').write_text(json.dumps(J, separators=(',', ':'))); import zlib; print('təpə', nv, 'blok', len(ch), 'json', (OUT / 'town.json').stat().st_size >> 10, 'KB, sıxılmış', len(zlib.compress(by, 9)) >> 10, 'KB', [(OUT / f).stat().st_size >> 10 for f in ('town.webp', 'town-b.webp')])
