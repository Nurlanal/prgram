"""town.json: foto-atlas UV-ləri yerinə səth növü + rəng + fasad koordinatı yazılır, qutu maşınlar çıxarılıb siyahıya salınır.
python3 facade.py <köhnə town.json> <yeni town.json>
lay = növ*16 + rəng. Növlər: 0 yol, 1 səki, 2 dam, 3 metal dam, 4 suvaq, 5 beton, 6 kərpic, 7–10 fasad (2×2 pəncərə), 11 vitrin, 14 pəncərə"""
import sys, json, base64
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
j = json.load(open(sys.argv[1])); b = base64.b64decode(j['bin']); N = j['nv']; o = 0
def rd(ty, n):
    global o
    a = np.frombuffer(b, ty, n, o); o += a.nbytes; return a
q = np.stack([rd('u2', N) for _ in range(3)], 1); uv = np.stack([rd('i2', N) for _ in range(2)], 1); nn = np.stack([rd('i1', N) for _ in range(3)], 1); ly = rd('u1', N) & 127
o += o % 2
ix = rd('u2', j['ni']); lo, hi = np.array(j['lo']), np.array(j['hi']); P = lo + q / 65535 * (hi - lo)
T = np.concatenate([ix[i:i + c].astype(int).reshape(-1, 3) + v for v, _, i, c, _ in j['ch']]); CH = np.repeat(np.arange(len(j['ch'])), [c[3] // 3 for c in j['ch']])
def comp(A, n): return connected_components(coo_matrix((np.ones(len(A) * 2), (np.r_[A[:, 0], A[:, 1]], np.r_[A[:, 1], A[:, 2]])), (n, n)), False)[1][A[:, 0]]
_, w = np.unique(np.round(P * 20).astype(int), axis=0, return_inverse=True); w = w.ravel(); W = w[T]; n0 = w.max() + 1
C = comp(W, n0); L = ly[T[:, 0]]; a = P[T]; n = nn[T[:, 0]] / 127.; n /= np.linalg.norm(n, axis=1, keepdims=True); ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2
# maşınlar və avtobuslar
car, kill = [], np.zeros(len(T), bool)
for c in np.unique(C[(L >= 40) & (L <= 49)]):
    m = C == c; v = a[m].reshape(-1, 3); s = np.ptp(v, axis=0); p = (v.min(0) + v.max(0)) / 2; kill |= m
    if 322 < p[0] < 612 and -165 < p[2] < 165: car.append([1 if L[m][0] <= 42 else 2 if L[m][0] == 46 else 0, round(float(p[0]), 1), round(float(p[2]), 1), int(s[2] > s[0])])
# hər hissə (bina) üçün sabit təsadüf
hs = lambda k, s=0: int((np.sin(k * 12.9898 + s * 78.233) * 43758.5453) % 1 * 997)
V = np.abs(n[:, 1]) < .3; ty = np.full(len(T), 5); pal = np.zeros(len(T), int); U = uv[T].astype(float)
bid = {}
for c in np.unique(C):
    m = C == c; p = a[m].reshape(-1, 3); g = np.ptp(p, axis=0); k = p.mean(0); big = g[1] > 5 and max(g[0], g[2]) > 6
    bid[c] = (round(k[0] / (4 if big else 30)) * 7 + round(k[2] / (4 if big else 30)) * 13, big)
PLAIN = [4, 5, 6, 4]; H = np.array([bid[c][0] for c in C]); hp = {h: (PLAIN[hs(h) % 4], hs(h, 1) % 10) for h in np.unique(H)}
pt = np.array([hp[h][0] for h in H]); pal = np.array([hp[h][1] for h in H])
pt[np.isin(L, [24, 25, 26])] = 6; pal[np.isin(L, [24, 25, 26])] = 10
low = a[:, :, 1].max(1) < .5; fl = ~V
ty[V] = pt[V]
ty[fl] = 2; pal[fl] %= 4
met = fl & np.isin(L, [5, 8, 14, 19, 25, 34, 37]); ty[met] = 3; pal[met] = 11 + H[met] % 3
ty[fl & low] = 1; pal[fl & low] = 0
rd_ = fl & low & np.isin(L, [1, 2, 3]); ty[rd_] = 0; pal[rd_] = L[rd_]
sm = np.isin(L, [15, 9, 4]) & ~low & ~np.isin(C, [c for c, x in bid.items() if x[1]]); ty[sm] = np.where(L[sm] == 4, 5, 3); pal[sm] = 14
# divar parçaları: eyni müstəvidə bağlı üçbucaqlar
GL = np.isin(L, [18, 21, 26, 28, 32, 36]); key = np.c_[np.round(n * 20), np.round((a.mean(1) * n).sum(1) * 10), GL][V].astype(int)
_, kk = np.unique(key, axis=0, return_inverse=True); kk = kk.ravel(); Q = W[V].astype(np.int64) + (kk[:, None].astype(np.int64)) * n0
_, Q2 = np.unique(Q, return_inverse=True); Q2 = Q2.reshape(-1, 3); pc = comp(Q2, Q2.max() + 1); iv = np.flatnonzero(V); od = np.argsort(pc, kind='stable'); st = {}
GP = {}  # hündürlüyə malik şüşələr: istiqamət + müstəvi üzrə
for t in np.flatnonzero(V & GL): GP.setdefault(tuple(np.round(n[t] * 4).astype(int)), []).append(t)
GP = {k: (np.array(v), a[v].mean(1)) for k, v in GP.items()}
def has_win(t, N_, R, x0, x1, y0, y1):
    g = GP.get(tuple(np.round(N_ * 4).astype(int)))
    if g is None: return False
    d = np.abs(g[1] @ N_ - a[t[0]][0] @ N_); u = g[1] @ R; return ((d < .8) & (u > x0) & (u < x1) & (g[1][:, 1] > y0) & (g[1][:, 1] < y1)).sum() > 1
FT = {6: 8, 7: 8, 10: 7, 13: 10, 33: 10, 12: 7, 27: 9, 35: 9, 31: 7, 24: 8, 16: 9, 20: 9}
for g in np.split(od, np.flatnonzero(np.diff(pc[od])) + 1):
    t = iv[g]
    if kill[t[0]] or sm[t[0]]: continue
    N_ = n[t[0]]; R = np.array([N_[2], 0, -N_[0]]); R /= np.linalg.norm(R); x = a[t] @ R; y = a[t][:, :, 1]; x0, y0, wd, ht = x.min(), y.min(), np.ptp(x), np.ptp(y); fill = ar[t].sum() / max(wd * ht, 1e-6); h = H[t[0]]
    if GL[t[0]] and wd < 5 and ht < 5:
        ty[t] = 14; pal[t] = hs(round(x0 * 3) + round(y0 * 5) * 31 + h) % 4; U[t] = np.stack([(x - x0) / wd, (y - y0) / ht], 2) * 6000; k = 'pəncərə'
    elif wd > 4.5 and ht > 5.5 and fill > .45 and not has_win(t, N_, R, x0, x0 + wd, y0, y0 + ht):
        ty[t] = FT.get(L[t[0]], 7 + hs(h, 2) % 4); u = (x - x0) / wd * max(1, round(wd / 3.4)) / 2; shop = y0 < 1
        if shop: m_ = max(1, round((ht / 6.2 - .66) * 2)); vv = (y - y0) / ht * (.66 + m_ / 2) - .66
        else: vv = (y - y0) / ht * max(1, round(ht / 3.1)) / 2
        U[t] = np.stack([u, vv], 2) * 1000; k = 'fasad+vitrin' if shop else 'fasad'
    elif y0 < 1 and wd > 4.5 and 2.8 < ht <= 5.5 and fill > .9:
        ty[t] = 11; U[t] = np.stack([(x - x0) / wd * max(1, round(wd / 3.4)) / 2, (y - y0) / ht], 2) * 1000; k = 'vitrin'
    else: k = 'düz'
    s = st.setdefault(k, [0, 0]); s[0] += 1; s[1] += ar[t].sum()
print({k: (v[0], int(v[1])) for k, v in st.items()}, 'maşın', len(car), 'silinən üçbucaq', kill.sum())
# yeni düzülüş: eyni yerdəki iki parça (böyük/kiçik) birləşir
cc = np.array([a[CH == c].reshape(-1, 3).mean(0) if (CH == c).any() else [0, 0, 0] for c in range(len(j['ch']))]); used = set(); grp = []
for i in range(len(cc)):
    if i in used: continue
    used.add(i); d = np.hypot(*(cc[:, [0, 2]] - cc[i, [0, 2]]).T); g = [i]; nv = j['ch'][i][1]
    for k in np.argsort(d):
        if k not in used and d[k] < 26 and nv + j['ch'][k][1] < 60000 and len(g) < 2: g.append(k); used.add(k); nv += j['ch'][k][1]
    grp.append(g)
ch, OV, OI, nv, ni, spl = [], [], [], 0, 0, 0
lay = ty * 16 + pal
for g in grp:
    t = np.flatnonzero(np.isin(CH, g) & ~kill)
    if not len(t): continue
    vi = T[t].ravel(); u = np.clip(np.round(U[t].reshape(-1, 2)), -32767, 32767).astype(int); world = np.isin(ty[t], [1, 2, 3, 4, 5, 6]).repeat(3); u[world] = 0
    F = np.c_[q[vi].astype(int), u, nn[vi].astype(int), lay[t].repeat(3)]; D, inv = np.unique(F, axis=0, return_inverse=True); inv = inv.ravel().astype(int)
    # üçbucaq sırası saxlanır, təpələr ilk istifadə sırası ilə
    _, first = np.unique(inv, return_index=True); rk = np.empty(len(D), int); s = np.argsort(first); rk[s] = np.arange(len(D)); D = D[s]; I = rk[inv]; assert len(D) < 65536
    ch.append([nv, len(D), ni, len(I), 0]); OV.append(D); OI.append(I); nv += len(D); ni += len(I)
D = np.concatenate(OV); I = np.concatenate(OI)
B = b''.join([D[:, k].astype('<u2').tobytes() for k in range(3)] + [D[:, k].astype('<i2').tobytes() for k in (3, 4)] + [D[:, k].astype('i1').tobytes() for k in (5, 6, 7)] + [D[:, 8].astype('u1').tobytes()]); B += b'\0' * (len(B) % 2); B += I.astype('<u2').tobytes()
j.update(nv=nv, ni=ni, ch=ch, car=car, bin=base64.b64encode(B).decode()); j.pop('nl', None); json.dump(j, open(sys.argv[2], 'w'), separators=(',', ':')); print('təpə', N, '→', nv, 'parça', len(ch), len(B))
