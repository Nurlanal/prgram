"""Backlash avtomatı (Lagst, Sketchfab Standard) və zirehli maşın (Pasha, Sketchfab Standard; teksturası istifadə olunmur). Yalnız şəxsi tərtib.
python3 -I prep2.py <backlash qovluğu> <scene.glb> <iş qovluğu> <usd-core>; sonra ../city/pack.mjs <iş> <meshopt> ../../assets/private/xtr2.json"""
import sys, json; from pathlib import Path
sys.path[:0] = [sys.argv[4], str(Path(__file__).resolve().parent)]
from pxr import Usd, UsdGeom
from glb import load
import numpy as np; from PIL import Image
B, SC, W = sys.argv[1], sys.argv[2], Path(sys.argv[3]); OUT = Path(__file__).resolve().parents[2] / 'assets/private'; size, k = {}, {}
def wr(n, P, tri):
    V, N, U, I, o = [], [], [], [], 0
    for v, nn, u, f in P: V.append(v); N.append(nn); U.append(u); I.append(f + o); o += len(v)
    V, N, U, I = map(np.concatenate, (V, N, U, I)); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12); q = np.round(np.c_[V * 2e4, N * 60, U * 4e3]).astype(np.int64); _, a, b = np.unique(q, axis=0, return_index=True, return_inverse=True)
    np.c_[V[a], N[a], U[a]].astype('<f4').tofile(W / f'{n}.v'); b.ravel()[I].reshape(-1).astype('<u4').tofile(W / f'{n}.i'); size[n] = [round(float(x), 3) for x in np.ptp(V, axis=0)]; k[n] = tri; print(n, len(I), V.min(0).round(3), V.max(0).round(3))
t = np.radians(14.5); S = .0112; c0 = np.array([0, 3.46, -6.4]); Rx = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]])
F = lambda v: ((v - c0) * [-1, 1, -1]) @ np.array([[1, 0, 0], [0, np.cos(t), np.sin(t)], [0, -np.sin(t), np.cos(t)]]).T
for n, p in dict(muzzle=(43.6, 24.7), foregrip=(17.1, 14.5), rail=(13.9, 22.2), rear=(-9, 17), post=(40, 29), eject=(7.1, 16.7), mag=(9.5, 4)).items(): print('  ', n, (F(np.array([[0, p[1], p[0]]]))[0] * S + [0, -.03, .022]).round(3))
st = Usd.Stage.Open(B + '/scene.usdc'); G = {'Gun|0': [], 'Gun|1': [], 'Gun|2': []}
for p in st.Traverse():
    if not p.IsA(UsdGeom.Mesh): continue
    n = p.GetName(); g = 'Gun|0' if n.startswith(('Barrel', 'Body', 'Safety', 'Trigger')) else 'Gun|1' if n.startswith('Eject') else 'Gun|2' if n.startswith('Clip_004') else None
    if not g: continue
    m = UsdGeom.Mesh(p); q = np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0)); v = np.array(m.GetPointsAttr().Get()); v = (np.c_[v, np.ones(len(v))] @ q)[:, :3]; N = np.array(m.GetNormalsAttr().Get()) @ np.linalg.inv(q[:3, :3]).T; uv = np.array(UsdGeom.PrimvarsAPI(p).GetPrimvar('st0').Get(), float)
    G[g].append((F(v) * S + [0, -.03, .022], F(N + c0), np.c_[uv[:, 0], uv[:, 1]], np.array(m.GetFaceVertexIndicesAttr().Get()).reshape(-1, 3)))
for g, t_ in zip(G, (4600, 80, 420)): wr(g, G[g], t_)
im = lambda n, s: Image.open(f'{B}/0/material_{n}.jpg').convert('RGB').resize((s, s), Image.LANCZOS)
im('baseColor', 1024).point(lambda v: min(255, int(255 * (v / 255) ** .85 * 1.1))).save(OUT / 'gun-c.webp', quality=70, method=6); im('normal', 1024).save(OUT / 'gun-n.webp', quality=60, method=6)
Image.merge('RGB', [Image.new('L', (512, 512), 255), im('metallicRoughness_rough', 512).getchannel(0), im('metallicRoughness_metal', 512).getchannel(0)]).save(OUT / 'gun-o.webp', quality=62, method=6)
_, O, _ = load(SC); A = [[], []]
for _, v, N, uv, f, m in O:
    if m not in (58, 59, 60): continue
    T = v[f]; c = T.mean(1); f = f[(c[:, 0] > 5.6) & (c[:, 2] > .2) & (c[:, 2] < 1.4) & (c[:, 0] < 6.9)]
    if len(f): A[m == 60].append((v, N, f))
al = np.concatenate([v[f].reshape(-1, 3) for q in A for v, N, f in q]); h = al[:, [0, 2]] - al[:, [0, 2]].mean(0); e, ev = np.linalg.eigh(h.T @ h); a = np.arctan2(ev[1, 1], ev[0, 1]); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); q = al @ R.T; lo, hi = q.min(0), q.max(0); s = 5.6 / (hi - lo)[0]; c = np.r_[(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
for i, P in enumerate(A):
    Q = []
    for v, N, f in P:
        p, n = (v @ R.T - c) * s, N @ R.T; ax = np.abs(n).argmax(1); u = np.where((ax == 0)[:, None], p[:, [2, 1]], np.where((ax == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])); Q.append((p, n, u * .33 / 4 + .5, f))
    wr(f'Apc|{i}', Q, (3000, 900)[i])
for g in size: size[g] = [round(float(x), 2) for x in (hi - lo) * s] if g[0] == 'A' else size[g]
json.dump({'size': size, 'glass': [], 'k': k}, open(W / 'info.json', 'w'))
