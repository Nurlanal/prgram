"""Lisenziyası məlum olmayan modellər (yalnız şəxsi tərtib üçün): enerji silahı, bankomat, 8 ağac, ot, 9 bağ fənəri.
python3 -I prep.py <gun.glb> <atm.glb> <trees qovluğu> <grass qovluğu> <grass.json> <iş qovluğu> <qalın şrift> <lanterns.obj>
sonra: node ../city/pack.mjs <iş qovluğu> <meshoptimizer> ../../assets/private/xtra.json"""
import sys, json, os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import load
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
GUN, ATM, TR, GR, GJ, W, FONT, LAN = sys.argv[1:9]; W = Path(W); OUT = Path(__file__).resolve().parents[2] / 'assets/private'; size, k = {}, {}
def wr(n, v, N, uv, ix, tri):
    np.c_[v, N, uv].astype('<f4').tofile(W / f'{n}.v'); np.asarray(ix).reshape(-1).astype('<u4').tofile(W / f'{n}.i')
    size[n] = [round(float(x), 3) for x in np.ptp(v, axis=0)]; k[n] = tri; print(n, len(v), 'təpə', len(ix), 'üçb.', size[n])
def weld(v, N, uv, ix):
    q = np.round(np.c_[v * 2e4, N * 60, uv * 4e3]).astype(np.int64); _, a, b = np.unique(q, axis=0, return_index=True, return_inverse=True); return v[a], N[a], uv[a], b.ravel()[ix]
# --- silah: lülə -z, dəstəyin ortası (0,-.04,.02)
_, v, N, _, ix, _ = load(GUN)[1][0]; S = 2.17; c = np.array([.0386, .1295, .0165])
T = lambda p: np.c_[-p[:, 2], p[:, 1], p[:, 0]]
if N is None:
    N = np.zeros_like(v); f = np.cross(v[ix[:, 1]] - v[ix[:, 0]], v[ix[:, 2]] - v[ix[:, 0]]); [np.add.at(N, ix[:, j], f) for j in range(3)]
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; P = T((v - c) * S) + [0, -.04, .02]; n = T(N)
wr('Ray', *weld(P, n, np.c_[P[:, 2] * .9 + P[:, 0] * .5 + .5, P[:, 1] * .9 + .5], ix), 5200)
# --- bankomat: 512² atlas, yuxarı sağ küncdə ekran
_, O, im = load(ATM); A = Image.new('RGB', (1024, 640), (20, 24, 30)); A.paste(im(1).convert('RGB').resize((512, 512), Image.LANCZOS), (0, 0))
s = im(3).convert('RGB').resize((512, 512), Image.LANCZOS); d = ImageDraw.Draw(s); d.rectangle((0, 222, 512, 411), fill=(24, 55, 88)); ft = ImageFont.truetype(FONT, 74); w = d.textlength('BANKOMAT', font=ft); d.text((256 - w / 2, 274), 'BANKOMAT', font=ft, fill=(200, 226, 255)); A.paste(s, (512, 0))
# --- fənərlər: materialların adına görə rəng lövhəsi (sağ yarı işıq saçır)
SW = {'stone': (128, 124, 116), 'stone.001': (112, 110, 104), 'stone.002': (138, 132, 120), 'stone.dark': (72, 72, 72), 'stone.detail': (94, 98, 84), 'metal': (92, 90, 86), 'metal.dark': (44, 44, 46), 'wood': (120, 82, 50), 'wood.001': (104, 70, 42), 'wood.002': (134, 96, 60), 'wood.003': (90, 60, 38), 'wood.dark': (62, 42, 30), 'wood.dark.001': (54, 38, 28), 'wood.dark.002': (70, 46, 32), 'wood.dark.red': (104, 34, 26), 'wood.grey': (118, 110, 100)}
SW.update({'wood.blue': (52, 78, 98), 'wood.blue.mixed': (66, 88, 100)}); GLW = {'emissions': (255, 214, 130), 'translucent': (236, 142, 58), 'translucent.001': (240, 156, 74), 'translucent.001.crest': (190, 60, 34)}; SL = {}; rg = np.random.default_rng(2)
for tab, x0 in ((SW, 0), (GLW, 512)):
    for i, (nm, c) in enumerate(tab.items()):
        x, y = x0 + i % 9 * 56, 514 + i // 9 * 62; g = rg.normal(0, 1, (56, 56)); g = (g + np.roll(g, 1, 0) + np.roll(g, 2, 0) + np.roll(g, 3, 0)) / 2 if 'wood' in nm else g; A.paste(Image.fromarray((np.array(c) * (1 + .09 * g[..., None])).clip(0, 255).astype('u1')), (x, y)); SL[nm] = (x + 4, y + 4)
A.save(OUT / 'atm-c.webp', quality=78, method=6)
V, NN, U, I, o = [], [], [], [], 0
for j, (_, v, n, uv, ix, _) in enumerate(O): V.append(v); NN.append(n); U.append(np.c_[uv[:, 0] * .5 + .5 * j, 1 - uv[:, 1] * .8]); I.append(ix + o); o += len(v)
wr('Atm', *weld(*map(np.concatenate, (V, NN, U)), np.concatenate(I)), 1500)
LV, LG, ob = [], {}, None
for l in open(LAN):
    if l[:2] == 'v ': LV.append(tuple(map(float, l.split()[1:4])))
    elif l[:2] == 'o ': ob = l[2:].strip()
    elif l[:7] == 'usemtl ': mt = l[7:].strip()
    elif l[:2] == 'f ' and mt != 'background':
        q = [int(t.split('/')[0]) - 1 for t in l.split()[1:]]; LG.setdefault(ob, {}).setdefault(mt, []).extend((q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1))
LV = np.array(LV)
for j, (nm, mm) in enumerate(LG.items()):
    al = LV[np.concatenate([np.array(f) for f in mm.values()]).ravel()]; b0, b1 = al.min(0), al.max(0); ft_ = al[al[:, 1] < b0[1] + .05]; c = np.r_[(ft_[:, 0].min() + ft_[:, 0].max()) / 2, b0[1], (ft_[:, 2].min() + ft_[:, 2].max()) / 2]; tot = sum(map(len, mm.values()))
    for i, (mt, f) in enumerate(mm.items()):
        f = np.array(f); fn = np.cross(LV[f[:, 1]] - LV[f[:, 0]], LV[f[:, 2]] - LV[f[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-12; f, fn = f[ok], fn[ok]; fu = fn / np.linalg.norm(fn, axis=1, keepdims=True); acc = np.zeros((len(LV), 3)); [np.add.at(acc, f[:, a], fn) for a in range(3)]; acc /= np.linalg.norm(acc, axis=1, keepdims=True) + 1e-12
        N = acc[f]; hard = (N * fu[:, None]).sum(2) < .8; N[hard] = np.repeat(fu[:, None], 3, 1)[hard]; v = LV[f].reshape(-1, 3); e = (v - b0) / (b1 - b0 + 1e-9); x, y = SL[mt]; uv = np.c_[(x + (e[:, 0] * .5 + e[:, 2] * .5) * 48) / 1024, 1 - (y + e[:, 1] * 48) / 640]
        wr(f'L{j}|{i}', *weld(v - c, N.reshape(-1, 3), uv, np.arange(len(v)).reshape(-1, 3)), max(20, round(760 * len(f) / tot))); size[f'L{j}|{i}'] = [round(float(z), 3) for z in b1 - b0]
    print('  ', j, nm, (b1 - b0).round(2))
# --- ağaclar: hər biri 256² lövhə (üst yarı yarpaq + şəffaflıq, alt yarı qabıq)
V, U, G, cur = [], [], {}, None
for l in open(f'{TR}/trees9.obj'):
    if l[0] == 'o': cur = G[l[2:].strip()] = []
    elif l[:2] == 'v ': V.append(tuple(map(float, l.split()[1:4])))
    elif l[:3] == 'vt ': U.append(tuple(map(float, l.split()[1:3])))
    elif l[:2] == 'f ':
        q = [tuple(int(x or 0) - 1 for x in t.split('/')[:2]) for t in l.split()[1:]]
        for i in range(1, len(q) - 1): cur.append((q[0], q[i], q[i + 1]))
V, U = np.array(V), np.array(U); AT = np.zeros((640, 1024, 4), 'u1'); R = np.random.default_rng(4)
TONE = {'Walnut_L': (.72, .85), 'Bark___S': (.62, .55), 'Bark___0': (.55, .5), 'Bottom_T': (.7, .7), 'Mossy_Tr': (.62, .6), 'Oak_Leav': (.6, .65), 'Sonnerat': (.8, .9), 'Bark___1': (.68, .65)}
for t, (name, f) in enumerate(G.items()):
    f = np.array(f); im = Image.open(f'{TR}/Texture/{name}.jpg').convert('RGB'); H = im.height; T = np.asarray(im.resize((256, 256), Image.LANCZOS)).astype(float); a = np.full((256, 256), 255.); lf = U[f[..., 1]][..., 1].mean(1) < .5
    L, K = f[lf], f[~lf]; cards = []
    par = {}
    def F(x):
        while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
        return x
    for q in L[..., 0]: r = F(q[0]); par[F(q[1])] = r; par[F(q[2])] = r
    cid = np.array([F(q) for q in L[:, 0, 0]]); rects = {}
    for c in np.unique(cid):
        q = L[cid == c].reshape(-1, 2); uv = U[q[:, 1]]; p = V[q[:, 0]]; u0, u1 = uv.min(0), uv.max(0); cor = np.array([[u0[0], u0[1]], [u1[0], u0[1]], [u1[0], u1[1]], [u0[0], u1[1]]]); j = [np.abs(uv - x).sum(1).argmin() for x in cor]; cards.append((p[j], uv[j])); rects[tuple(np.round(np.r_[u0, u1], 2))] = (u0, u1)
    a[:128] = 0
    for u0, u1 in rects.values():   # fon rəngi → şəffaflıq
        x0, x1, y0, y1 = int(u0[0] * 256), int(np.ceil(u1[0] * 256)), int(u0[1] * 256), int(np.ceil(u1[1] * 256)); q = T[y0:y1, x0:x1]; h, w = q.shape[:2]
        rim = np.concatenate([q[1:3].reshape(-1, 3), q[-3:-1].reshape(-1, 3), q[:, 1:3].reshape(-1, 3), q[:, -3:-1].reshape(-1, 3)]); bg = np.median(rim, 0); d = np.linalg.norm(q - bg, axis=2); lo = np.percentile(d, 46); d = np.clip((d - lo * .55) / (lo * .9 + 1e-6), 0, 1)
        yy, xx = np.mgrid[0:h, 0:w]; e = np.maximum(np.abs(xx / (w - 1) * 2 - 1), np.abs(yy / (h - 1) * 2 - 1)); r = np.hypot(xx / (w - 1) * 2 - 1, yy / (h - 1) * 2 - 1); d *= np.clip((1.18 - r) * 5, 0, 1) * np.clip((.98 - e) * 14, 0, 1)
        A_ = np.asarray(Image.fromarray((d * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.6))).astype(float); a[y0:y1, x0:x1] = A_
        m = A_ > 110
        if m.any(): q[~m] = q[m].mean(0)   # kənarda fon rəngi görünməsin
    b, sat = TONE[name]; g = T.mean(2, keepdims=True); T[:128] = ((g + (T - g) * sat) * b)[:128]; T[128:] = ((g + (T - g) * .55) * .8)[128:]
    bad = T[130:].sum(2) < 60; T[130:][bad] = T[130:][~bad].mean(0)
    X, Y = t % 4 * 256, t // 4 * 256; AT[Y:Y + 256, X:X + 256] = np.dstack([T, a]).clip(0, 255)
    tile = lambda uv: np.c_[(X + np.clip(uv[:, 0] * 256, 1, 255)) / 1024, 1 - (Y + np.clip(uv[:, 1] * 256, 1, 255)) / 640]
    kp = V[K[..., 0]].reshape(-1, 3); foot = kp[kp[:, 1] < kp[:, 1].min() + np.ptp(kp[:, 1]) * .06]; o = np.r_[foot[:, 0].mean(), max(kp[:, 1].min(), 0), foot[:, 2].mean()]; H = V[f[..., 0]].reshape(-1, 3)[:, 1].max() - o[1]; sc = 5 / H
    n_ = min(len(cards), 330); m = R.choice(len(cards), n_, replace=False); gr = min(1.75, (len(cards) / n_) ** .5) * 1.06
    P = np.concatenate([(cards[i][0] - cards[i][0].mean(0)) * gr + cards[i][0].mean(0) for i in m]); P = (P - o) * sc; uv = np.concatenate([cards[i][1] for i in m]); cc = P.mean(0); cc[1] = np.percentile(P[:, 1], 25); nn = np.repeat(P.reshape(-1, 4, 3).mean(1), 4, 0) - cc; nn /= np.linalg.norm(nn, axis=1, keepdims=True); q = np.arange(n_)[:, None] * 4
    nm = 'T' + str(t); wr(nm + '~', P, nn, tile(uv), np.concatenate([q + [0, 1, 2], q + [0, 2, 3]]), 99999)
    u, ix = np.unique(K.reshape(-1, 2), axis=0, return_inverse=True); ix = ix.reshape(-1, 3); p = (V[u[:, 0]] - o) * sc; N = np.zeros_like(p); fn = np.cross(p[ix[:, 1]] - p[ix[:, 0]], p[ix[:, 2]] - p[ix[:, 0]]); acc = np.zeros((len(V), 3)); [np.add.at(acc, u[ix[:, j], 0], fn) for j in range(3)]; N = acc[u[:, 0]]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; wr(nm, p, N, tile(U[u[:, 1]]), ix, 420); print('   ', name, 'hündürlük', round(H, 1), 'miqyas', round(sc, 3))
# --- ot: 4 yarpaq toru, iki foto zolağı
for i in (1, 2):
    im = Image.open(f'{GR}/Grass{i}.jpg').convert('RGB'); q = np.asarray(im.resize((1024, 64), Image.LANCZOS)).astype(float); gm = (q[..., 1] - q[..., 2] > 14); mean = q[gm].mean(0); col = np.stack([np.where(gm.any(0), (q[..., c] * gm).sum(0) / np.maximum(gm.sum(0), 1), mean[c]) for c in range(3)], 1); q[~gm] = np.broadcast_to(col, q.shape)[~gm]; AT[512 + 64 * (i - 1):576 + 64 * (i - 1)] = np.dstack([q * .8, np.full((64, 1024), 255.)])
Image.fromarray(AT, 'RGBA').save(OUT / 'flora.webp', quality=58, alpha_quality=60, method=6)
B = json.load(open(GJ))
def tuft(nm, blades, r0, h, seed):
    R = np.random.default_rng(seed); P, N, UV, I = [], [], [], []; o = 0
    for b in range(blades):
        g = B[f'grass{b % 4 + 1}']; v = np.array(g['v']); v = v - [0, v[:, 1].min(), 0]; L = v[:, 1].max(); v = v / L * [1.5, 1, 1.6]; hh = h * R.uniform(.55, 1.1); p = np.c_[v[:, 0] * hh * 1.15, v[:, 1] * hh, -v[:, 2] * hh - v[:, 1] ** 2 * hh * R.uniform(.1, .6)]
        t, q = R.uniform(0, 6.283), r0 * R.random() ** .5; rot = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]); a = R.uniform(0, 6.283); p = p @ rot.T + [np.cos(a) * q, -.01, np.sin(a) * q]
        for f, uv in zip(g['f'], g['uv']):
            uv = np.array(uv); P.append(p[f]); N.append(np.tile([0, .92, 0], (len(f), 1)) + (p[f] - [0, 0, 0]) * [.8, 0, .8]); UV.append(np.c_[uv[:, 0], 1 - (512 + 64 * (b % 4 > 1) + np.clip(1 - uv[:, 1], .06, .94) * 64) / 640])
            I += [[o, o + j, o + j + 1] for j in range(1, len(f) - 1)]; o += len(f)
    n = np.concatenate(N); wr(nm, np.concatenate(P), n / np.linalg.norm(n, axis=1, keepdims=True), np.concatenate(UV), np.array(I), 99999)
tuft('GrassA', 16, .22, .42, 1); tuft('GrassB', 11, .13, .28, 2)
json.dump({'size': size, 'glass': [], 'k': k}, open(W / 'info.json', 'w'))
