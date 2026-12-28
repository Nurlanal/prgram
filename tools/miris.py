"""Miris: CC0 MakeHuman bedeni + kostyum meshi, referans sekilden foto-uz, 17 sumuklu rig, 17 animasiya."""
import os, sys, json
from lib import *
import mh
import agsaqqal as AG
K = AG.K  # None: Miriş; əks halda ağsaqqal variantı (AGSAQQAL=1..3)
from scipy.interpolate import RBFInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import distance_transform_edt
OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
REF = None if K else np.asarray(Image.open(HERE + '/ref/miris_sheet.png').convert('RGB'), float) / 255
ATL = 2048

# ---------- beden: orta-yasli kisi, sekildeki nisbetler ----------
def macro(age, mus, wei):
    m = {}
    for a, wa in (('young', 1 - age), ('old', age)):
        m[f'macrodetails/caucasian-male-{a}'] = wa
        for k, wm in (('averagemuscle', 1 - abs(mus)), ('maxmuscle' if mus > 0 else 'minmuscle', abs(mus))):
            for w, ww in (('averageweight', 1 - abs(wei)), ('maxweight' if wei > 0 else 'minweight', abs(wei))): m[f'macrodetails/universal-male-{a}-{k}-{w}'] = wa * wm * ww
    return m
Hm = mh.Human({**macro(*K['macro']), **K['mods']} if K else {**macro(.55, .1, .32), 'head/head-square': .35, 'nose/nose-hump-incr': .5, 'nose/nose-volume-incr': .5, 'chin/chin-width-incr': .4, 'head/head-fat-incr': .35})
MAP = {'pelvis': 'hips', 'root': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'breast': 'chest', 'clavicle': 'chest', 'shoulder01': 'chest', 'neck': 'neck',
       'upperarm': 'arm', 'lowerarm': 'fore', 'wrist': 'hand', 'metacarpal': 'hand', 'finger': 'hand', 'upperleg': 'leg', 'lowerleg': 'shin', 'foot': 'foot', 'toe': 'foot'}
BN = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + S for S in 'LR' for b in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')]
PAR = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for S in 'LR': PAR.update({'arm' + S: 'chest', 'fore' + S: 'arm' + S, 'hand' + S: 'fore' + S, 'leg' + S: 'hips', 'shin' + S: 'leg' + S, 'foot' + S: 'shin' + S})
C = np.zeros((Hm.nb, len(BN)))
for i, n in enumerate(Hm.bn):
    k = next((v for p, v in sorted(MAP.items(), key=lambda t: -len(t[0])) if n.startswith(p)), 'head'); C[i, BN.index(k + n[-1] if k in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot') else k)] = 1

# yumruq: barmaqlar bukulur
def axrot(a, d):
    a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); d = np.radians(d); return np.eye(3) + np.sin(d) * K + (1 - np.cos(d)) * K @ K
P0 = Hm.P.copy(); D_ = np.zeros_like(P0)
for S in 'LR':
    kn = Hm.joint('finger5-1.' + S) - Hm.joint('finger2-1.' + S); wr = Hm.joint('wrist.' + S)
    for f in (2, 3, 4, 5, 1):
        js = [Hm.joint(f'finger{f}-{k}.{S}') for k in (1, 2, 3)]; tip = Hm.joint(f'finger{f}-3.{S}', 'tail'); ang = [40, 30, 45] if f == 1 else [62, 78, 52]; cu = .22 if K and S == 'L' else 1.  # ağsaqqalın sol əli açıqdır
        def fk(sg):
            G = np.eye(4); out = []
            for j, a in zip(js, ang): R = np.eye(4); R[:3, :3] = axrot(kn, a * sg * cu); R[:3, 3] = j - R[:3, :3] @ j; G = G @ R; out.append(G)
            return out
        if f > 1:
            g = min((fk(1), fk(-1)), key=lambda G: np.linalg.norm(G[2][:3, :3] @ tip + G[2][:3, 3] - wr))
            if f == 3: tgt = (g[0][:3, :3] @ js[1] + g[0][:3, 3]) * .45 + (g[1][:3, :3] @ js[2] + g[1][:3, 3]) * .55; pn = tgt - (js[0] + js[1]) / 2; tgt = tgt + pn / np.linalg.norm(pn) * .10
        else:  # bas barmaq yumrugun ustune yatir
            a, b = tip - js[0], tgt - js[0]; c = np.cross(a, b); an = np.degrees(np.arctan2(np.linalg.norm(c), a @ b)); g = []; G = np.eye(4)
            for jn, t in zip(js, (.72, .30, .25)): R = np.eye(4); R[:3, :3] = axrot(c, an * t * cu); R[:3, 3] = jn - R[:3, :3] @ jn; G = G @ R; g.append(G)
        for k in range(3): w = Hm.W[:, Hm.bn.index(f'finger{f}-{k + 1}.{S}')][:, None]; D_ += w * (P0 @ g[k][:3, :3].T + g[k][:3, 3] - P0)
Hm.P = P0 + D_

# ---------- uz fotosu: (x,y) -> sekil pikseli ----------
EY = Hm.joint('eye.L'); ey, ex = EY[1] - .02, EY[0]
MHL = np.array([(-ex, ey), (ex, ey), (0, ey - .47), (0, ey - .36), (-.245, ey - .67), (.245, ey - .67), (0, ey - .67), (0, ey - 1.05), (-.66, ey - .65), (.66, ey - .65), (-.74, ey), (.74, ey), (0, ey + .36)])
LM = {'neutral': [(231, 194), (295, 195), (265, 247), (266, 235), (231, 258), (293, 258), (266, 264), (266, 312), (190, 262), (322, 262), (185, 195), (326, 195), (258, 162)],
 'angry': [(792, 642), (838, 646), (813, 681), (816, 671), (790, 695), (828, 699), (811, 697), (812, 728), (758, 690), (850, 690), (757, 645), (858, 648), (812, 614)],
 'laugh': [(995, 634), (1036, 634), (1013, 663), (1018, 656), (985, 677), (1030, 677), (1010, 684), (1012, 728), (950, 690), (1048, 685), (952, 640), (1052, 634), (1005, 607)],
 'shock': [(1165, 634), (1208, 634), (1187, 665), (1195, 655), (1176, 690), (1207, 690), (1190, 688), (1190, 730), (1130, 690), (1224, 690), (1128, 640), (1228, 634), (1183, 607)]}
MHX = {'neutral': {4: (-.29, -.62), 5: (.29, -.62), 6: (0, -.685)}, 'angry': {}, 'laugh': {4: (-.32, -.63), 5: (.32, -.63), 6: (0, -.78)}, 'shock': {4: (-.24, -.72), 5: (.24, -.72), 6: (0, -.75)}}
def mhl(k):
    a = MHL.copy()
    for i, (x, y) in MHX[k].items(): a[i] = (x, ey + y)
    return a
WARP = {k: RBFInterpolator(mhl(k), np.array(v, float), kernel='thin_plate_spline', smoothing=.002) for k, v in LM.items()}
def photo(k, x, y):
    q = WARP[k](np.c_[np.ravel(x), np.ravel(y)]).reshape(np.shape(x) + (2,)); return np.stack([map_coordinates(REF[..., c], [q[..., 1], q[..., 0]], order=1, mode='nearest') for c in range(3)], -1)
if not K: gx, gy = np.meshgrid(np.linspace(-.4, .4, 60), np.linspace(ey - .85, ey + .05, 80)); STAT = {k: (photo(k, gx, gy).reshape(-1, 3).mean(0), photo(k, gx, gy).reshape(-1, 3).std(0)) for k in LM}
def face_col(k, x, y):
    c = photo(k, x, y); m, s = STAT[k]; m0, s0 = STAT['neutral']; return np.clip((c - m) / s * (s * .35 + s0 * .65) + m0, 0, 1)
LGX, LGY = np.linspace(-.9, .9, 91), np.linspace(ey - 1.2, ey + .6, 91)
def lowpass(k):  # fotodaki yan isiq/kolge ferqini yumsaldir
    X, Y = np.meshgrid(LGX, LGY); c = photo(k, X, Y); lim = np.interp(Y - ey, [-1.1, -1.0, -.7, 0, .5], [.2, .3, .54, .62, .55]); w = ((np.abs(X) < lim) & (Y > ey - 1.02) & (Y < ey + .28 + .24 * X)).astype(float); g = lambda a: gaussian_filter(a, 8)
    lo = np.stack([g(c[..., i] * w) / (g(w) + 1e-4) for i in range(3)], -1); return np.clip((SKIN / np.clip(lo, .05, 1)) ** .7, .6, 1.9)
def fmask(q):
    y = q[..., 1] - ey; x = q[..., 0]; lim = np.interp(y, [-1.1, -1.0, -.7, 0, .5], [.22, .34, .59, .67, .62]); top = .34 + .24 * x; return ss(lim, lim - .16, np.abs(x)) * ss(top + .02, top - .07, y) * ss(-1.10, -.98, y) * ss(.5, .8, q[..., 2])
SKT = np.asarray(Image.open(mh.D + '/textures/skin_old_caucasian_male.jpg').convert('RGB'), float) / 255
def samp(T, uv): h, w = T.shape[:2]; return np.stack([map_coordinates(T[..., c], [uv[..., 1] * h - .5, uv[..., 0] * w - .5], order=1, mode='nearest') for c in range(3)], -1)
SKIN = np.array(K['skin']) if K else photo('neutral', *np.meshgrid(np.r_[np.linspace(-.45, -.25, 20), np.linspace(.25, .45, 20)], np.linspace(ey - .55, ey - .2, 20))).reshape(-1, 3).mean(0); SK0 = SKT[1000:1060, 1640:1720].reshape(-1, 3).mean(0)
LOW = {} if K else {k: lowpass(k) for k in LM}
ear = lambda q: ss(.70, .76, np.abs(q[..., 0])) * ss(.24, .30, q[..., 2]) * ss(.62, .56, q[..., 2]) * ss(ey - .40, ey - .34, q[..., 1]) * ss(ey + .16, ey + .08, q[..., 1])
def hair(q):
    y, z = q[..., 1] - ey, q[..., 2]; fr = np.interp(y, [-.7, -.4, -.25, 0, .3, .6], [.05, .2, .58, .64, .80, 1.05]); yl = np.interp(z, [-.2, .1, .3, .45, .6], [-.72, -.62, -.42, -.26, -.24])
    return ss(fr + .05, fr - .06, z) * ss(yl - .05, yl + .09, y) * (1 - ear(q))
TMP = {'laugh': .43, 'shock': .47} # gicgah ləkəsinin başladığı en (üzün eni ±.67)
TSG = 1 # ləkə olan tərəf
def head_color(k):
    def f(q, n, uv):
        base = np.clip(samp(SKT, uv) / SK0 * SKIN, 0, 1); base = mix(base, SKIN * [.95, .84, .80], .25); base = base * (1 - .10 * ss(ey - .55, ey - .9, q[..., 1]) * ss(.2, .8, q[..., 2]))[..., None]
        if K: return AG.haircol(q, np.clip(samp(SKT, uv) / SK0 * SKIN, 0, 1), ey, ss(.30, .62, hair(q)))
        lg = np.stack([map_coordinates(LOW[k][..., i], [(q[..., 1] - LGY[0]) / (LGY[1] - LGY[0]), (q[..., 0] - LGX[0]) / (LGX[1] - LGX[0])], order=1, mode='nearest') for i in range(3)], -1)
        fc = np.clip(face_col(k, q[..., 0], q[..., 1]) * lg, 0, 1); m = fmask(q)
        if k in TMP and q.ndim == 3: # foto izi: bir gicgahda (qaşdan kənarda) papaqdan düşən tünd ləkə dəri ilə əvəz olunur
            dx, dy = q[..., 0] * TSG, q[..., 1] - ey; zone = ss(TMP[k], TMP[k] + .03, dx) * ss(-.32, -.22, dy); dark = (fc.mean(-1) < .84 * base.mean(-1)) * zone > .5
            m = m * (1 - np.clip(gaussian_filter((gaussian_filter(dark * 1., 3) > .06) * 1., 5.0) * 1.5, 0, 1))
        c = mix(base, fc, m); st = noise(np.stack([q[..., 0], q[..., 1] * .22, q[..., 2]], -1), 90); st2 = noise(np.stack([q[..., 0], q[..., 1] * .3, q[..., 2]], -1), 34)
        hr = np.array([.085, .080, .078]) + (.02 + .13 * st ** 2)[..., None] + (.10 * st2 * np.exp(-((q[..., 1] - ey) / .35) ** 2))[..., None]; return mix(c, hr, ss(.30, .62, hair(q) + .35 * (st - .5)))
    return f

# ---------- parcalar ----------
def tweed(c1, c2, f=1.0):
    c1, c2 = hexc(c1), hexc(c2)
    def fn(p):
        g = np.random.default_rng(5); wv = .5 + .5 * np.sin((p[..., 1] + np.abs(((p[..., 0] + p[..., 2] * .6) * 45 * f) % 1 - .5) * .022) * 900 * f); r = gaussian_filter(g.random(p.shape[:-1]), .6); r = np.clip((r - .5) * 1.9 + .5, 0, 1)
        t = np.clip(.12 * wv + .30 * fbm(p, 420 * f, 2) + .66 * r - .06, 0, 1); return mix(c1, c2, t) * (.86 + .28 * fbm(p, 14, 2))[..., None]
    return fn
def comps(F, n): r = F[:, [0, 1, 2, 0]].ravel(); c = F[:, [1, 2, 0, 2]].ravel(); return connected_components(coo_matrix((np.ones(len(r)), (r, c)), (n, n)), directed=False)[1]
RAW = []  # her biri: xam noqte, ucbucaq, uv (0..1 atlas), ceki, reng fn, hundurluk fn
def add(Q, F, FU, uv, W, win, rect, color, height=None, ao=1.0):
    """uv tikislerini ayirir ve atlas pencəresine kocurur"""
    key, inv = np.unique(np.c_[F.ravel(), FU.ravel()], axis=0, return_inverse=True); inv = inv.ravel(); t = np.c_[uv[:, 0], 1 - uv[:, 1]][key[:, 1]]
    x, y, w, h = rect; a = (np.c_[(t[:, 0] - win[0]) / (win[1] - win[0]) * w + x, (t[:, 1] - win[2]) / (win[3] - win[2]) * h + y]); RAW.append(dict(Q=Q[key[:, 0]], src=key[:, 0], F=inv.reshape(-1, 3), px=a, uv=t, W=W[key[:, 0]] @ C, rect=rect, color=color, height=height, ao=ao))
def fill(F, FU, P, uv, sel, bulge):
    """acilan boslugu (goz yarigi, agiz) yelpikle baglayir"""
    e = {}
    for t, u in zip(F, FU):
        for a in range(3): e[(t[a], t[(a + 1) % 3])] = (u[a], u[(a + 1) % 3])
    bd = {a: (b, v) for (a, b), v in e.items() if (b, a) not in e}; nf, nu, nP, nuv = [], [], [], []
    seen = set()
    for s in list(bd):
        if s in seen: continue
        lp = [s]; seen.add(s); us = [bd[s][1][0]]
        while bd[lp[-1]][0] != s and bd[lp[-1]][0] in bd and len(lp) < 400:
            b = bd[lp[-1]][0]
            if b in seen: break
            lp.append(b); seen.add(b); us.append(bd[b][1][0])
        c = P[lp].mean(0)
        if not sel(c, len(lp)): continue
        i = len(P) + len(nP); j = len(uv) + len(nuv); nP.append(c + [0, 0, bulge(c)]); nuv.append(uv[us].mean(0)); n = len(lp)
        for a in range(n): nf.append([lp[(a + 1) % n], lp[a], i]); nu.append([us[(a + 1) % n], us[a], j])
    return np.vstack([F, nf]), np.vstack([FU, nu]), np.vstack([P, nP]), np.vstack([uv, nuv]), nf

sP, sq, su, suv, sW, dead = Hm.proxy('outfit_male_elegantsuit01')
bP, bq, bu, buv, bW = Hm.body(); bq = bq.astype(int); bu = bu.astype(int); bM = bW @ C
hid = np.zeros(len(bP), bool); hid[dead] = True; top = np.c_[buv[:, 0], 1 - buv[:, 1]]; uc = top[bu].mean(1); ok = (bq < 13380).all(1) & ~hid[bq].all(1) & ~((uc[:, 0] < .16) & (uc[:, 1] > .35) & (uc[:, 1] < .47)) & ~((uc[:, 0] > .75) & (uc[:, 1] > .85) & (uc[:, 0] < .94))
hw = bM[:, [BN.index('head'), BN.index('neck'), BN.index('chest')]].sum(1); hands = bM[:, [BN.index('handL'), BN.index('handR'), BN.index('foreL'), BN.index('foreR')]].sum(1)
# bas
cq = bP[bq].mean(1); under = (bq < 13380).all(1) & (bP[bq][..., 1].min(1) > 5.6) & (cq[:, 1] < 6.7) & (cq[:, 2] > 0) & (np.abs(cq[:, 0]) < .75) # yaxalığın altında qalan boyun dərisi (deşik görünməsin)
m = (ok & (hw[bq].min(1) > .5) & (bP[bq][..., 1].min(1) > 6.35)) | (under & (hw[bq].min(1) > .5)); F, FU = mh.tris(bq[m]), None
def both(q, u):
    f = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); g = np.vstack([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]); k = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); return f[k], g[k]
F, FU = both(bq[m], bu[m]); N = mh.normals(bP, F); hP = bP + N * (hair(bP) * .055 - .05 * (hid | (bP[:, 1] < 6.35)))[:, None]
hP = AG.grow(hP, N, ey) if K else hP
F, FU, hP, huv, nf = fill(F, FU, hP, buv, lambda c, n: c[1] > ey - 1.0 and c[2] > .6 and not (K and c[1] > ey - .3), lambda c: .035 if c[1] > ey - .2 else .0); hW = np.vstack([bW, np.tile(bW[np.argmax(bM[:, BN.index('head')])], (len(hP) - len(bW), 1))]); print('dolgu', len(hP) - len(bP))
HWIN = (.63, 1.0, .17, .87); hh_ = lambda q, uv: 1.6 * samp(SKT, uv).mean(-1) * 3 + .8 * fbm(q, 40, 2); tv = np.c_[huv[:, 0], 1 - huv[:, 1]]; inn = ((tv[FU][..., 0] > HWIN[0]) & (tv[FU][..., 1] < HWIN[3])).all(1)
add(hP, F[inn], FU[inn], huv, hW, HWIN, (1364, 0, 680, 1290), head_color('neutral'), hh_)
def islands(P, F, FU, uv, W, scale, slots, color, height):
    c = comps(FU, len(uv))[FU[:, 0]]; t = np.c_[uv[:, 0], 1 - uv[:, 1]]
    for i in np.unique(c):
        f = c == i; b = t[FU[f]].reshape(-1, 2); lo, hi = b.min(0) - .002, b.max(0) + .002; w, h = np.ceil((hi - lo) * scale).astype(int); x, y = slots(w, h); print('  ada', f.sum(), lo.round(2), hi.round(2), (x, y, w, h)); add(P, F[f], FU[f], uv, W, (lo[0], hi[0], lo[1], hi[1]), (x, y, w, h), color, height)
CUR = [1364, 1296, 0]
def slot(w, h):
    if CUR[0] + w > 2046: CUR[0] = 1364; CUR[1] += CUR[2] + 4; CUR[2] = 0
    r = (CUR[0], CUR[1]); CUR[0] += w + 4; CUR[2] = max(CUR[2], h); assert CUR[1] + h < 2047, 'atlas'; return r
islands(hP, F[~inn], FU[~inn], huv, hW, 900, slot, head_color('neutral'), hh_)
if K:  # göz almaları
    eP, eq, eu, euv, eW, _ = Hm.proxy('eyes_low-poly'); eF, eFU = both(eq, eu); EYT = np.asarray(Image.open(mh.D + '/textures/eyes_brown.png').convert('RGB'), float) / 255
    add(eP, eF, eFU, euv, eW, (0, 1, 0, 1), (690, 1884, 160, 160), lambda q, n, uv: samp(EYT, uv) * [.86, .82, .78], lambda q, uv: 0 * uv[..., 0], .3)
# eller
m = ok & (hands[bq].min(1) > .5); F, FU = both(bq[m], bu[m]); skc = lambda q, n, uv: np.clip(samp(SKT, uv) / SK0 * SKIN * [.93, .88, .85], 0, 1)
islands(bP, F, FU, buv, bW, 1150, slot, skc, lambda q, uv: 4 * samp(SKT, uv).mean(-1))
# kostyum: qalstuk koynek qatina cevrilir
F, FU = both(sq, su); isl = comps(FU, len(suv)); MHT = np.asarray(Image.open(mh.D + '/textures/outfit_male_elegantsuit01.jpg').convert('RGB'), float) / 255; tuv = np.c_[suv[:, 0], 1 - suv[:, 1]]
lum = samp(gaussian_filter(MHT, (3, 3, 0)), tuv).mean(-1); kind = {}
for i in np.unique(isl):
    k = isl == i; lo, hi = tuv[k].min(0), tuv[k].max(0)
    kind[i] = 'shirt' if lum[k].mean() > .4 or (lo[1] < .03 and .34 < lo[0] < .4) else 'pants' if lo[1] > .47 and k.sum() > 650 else 'button' if k.sum() < 45 else 'jacket'
FK = np.array([kind[i] for i in isl[FU[:, 0]]]); shirt = isl[np.argmin(np.hypot(*(tuv - [.40, .10]).T))]; sv = np.unique(F[isl[FU[:, 0]] == shirt]); 
vuv = np.zeros((len(sP), 2)); vuv[F.ravel()] = tuv[FU.ravel()]; col = samp(MHT, vuv[sv]); p = sP[sv]; tie = (np.abs(p[:, 0]) < .34) & (p[:, 1] < p[:, 1].max() - .55) & (p[:, 2] > .8)
flat = (np.abs(p[:, 0]) > .20) & (np.abs(p[:, 0]) < .75) & (p[:, 2] > .5) & (p[:, 1] < p[:, 1].max() - .75)
def quad(p): return np.c_[np.ones(len(p)), np.abs(p[:, 0]), p[:, 0] ** 2, p[:, 1], p[:, 1] ** 2]
co = np.linalg.lstsq(quad(p[flat]), p[flat, 2], rcond=None)[0]; z = quad(p) @ co; tie &= p[:, 2] > z - .02; sP = sP.copy(); sP[sv[tie], 2] = np.minimum(p[tie, 2], z[tie] + .015); print('qalstuk noqteleri', tie.sum())
JT, PT = (tweed(*K['jacket'], .8), tweed(*K['pants'], 1.1)) if K else (tweed('4a3524', 'a5845c', .8), tweed('3c3d42', '94949a', 1.1)); SH = K['shirt'] if K else ('c9bda6', 'ece4d3'); FOLD = MHT.mean(-1); FOLD = FOLD / (gaussian_filter(FOLD, 60) + .02)
ISL_IMG = None
def suit_c(q, n, uv):
    p = q * .1; k = ISL_IMG; fo = np.clip(samp(np.repeat(FOLD[..., None], 3, 2), uv)[..., 0], .55, 1.25)[..., None]; jac = JT(p) * (.25 + .75 * fo); pan = PT(p) * (.4 + .6 * np.clip(fo, .8, 1.2))
    st = .5 + .5 * np.sin(p[..., 0] * 900); sh = mix(hexc(SH[0]), hexc(SH[1]), np.clip(.35 + .4 * st + .5 * fbm(p, 130, 2) - .1, 0, 1)); y = q[..., 1]
    pl = np.exp(-((np.abs(q[..., 0]) - .16) / .012) ** 2) * (y < 6.35) * (q[..., 2] > .7); sh = sh * (1 - .25 * pl)[..., None]; d = np.hypot(q[..., 0], ((y - 6.12) % .62) - .31); bt = ss(.062, .045, d) * (y < 6.3) * (q[..., 2] > .7) * (k == 1); sh = mix(sh, hexc('a99b80'), bt)
    c = np.where((k == 0)[..., None], jac, np.where((k == 1)[..., None], sh, np.where((k == 2)[..., None], pan, hexc('2c1d12') * (.8 + .5 * fbm(p, 300, 2))[..., None]))); return np.clip(c, 0, 1)
def suit_h(q, uv):
    p = q * .1; r = np.random.default_rng(6).random(q.shape[:-1]); return .9 * r + 1.4 * fbm(p, 330, 2) + 5 * fbm(p * [1, .6, 1], 18, 2) + 14 * (ISL_IMG != 1) * samp(np.repeat(gaussian_filter(FOLD, 1.2)[..., None], 3, 2), uv)[..., 0]
kid = {'jacket': 0, 'shirt': 1, 'pants': 2, 'button': 3}; add(sP, F, FU, suv, sW, (0, 1, 0, 1), (0, 0, 1360, 1360), suit_c, suit_h); RAW[-1]['kind'] = np.array([kid[k] for k in FK])
# ayaqqabi
fP, fq, fu, fuv, fW, _ = Hm.proxy('shoes_shoes04'); F, FU = both(fq, fu); k_ = np.c_[fuv[:, 0], 1 - fuv[:, 1]][FU].mean(1); k_ = ~((k_[:, 0] > .83) & (k_[:, 1] < .28)); print('corab', (~k_).sum(), fP[F[~k_]].reshape(-1, 3).min(0), fP[F[~k_]].reshape(-1, 3).max(0)); F, FU = F[k_], FU[k_]; SHT = np.asarray(Image.open(mh.D + '/textures/outfit_shoes04.jpg').convert('RGB'), float) / 255
def shoe_c(q, n, uv): return np.clip(samp(SHT, uv) * [1.0, .86, .78] * 1.05 + [.012, .008, .005], 0, 1)
add(fP, F, FU, fuv, fW, (0, 1, 0, 1), (0, 1366, 680, 680), shoe_c, lambda q, uv: 9 * samp(gaussian_filter(SHT, (1, 1, 0)), uv).mean(-1) * 3, .7)

# ---------- olcu, durus ----------
ymin = fP[:, 1].min(); NK = Hm.joint('neck02'); SC = .0985
def met(q): q = np.asarray(q, float); k = 1 + .10 * ss(6.75, 7.35, q[..., 1]); r = NK + (q - NK) * k[..., None]; return (r - [0, ymin, 0]) * SC
ja = {'hips': (Hm.joint('upperleg01.L') + Hm.joint('upperleg01.R')) / 2 + [0, .25, 0], 'spine': Hm.joint('spine04'), 'chest': Hm.joint('spine02'), 'neck': Hm.joint('neck01'), 'head': Hm.joint('head')}
for S in 'LR': ja.update({'arm' + S: Hm.joint('upperarm01.' + S), 'fore' + S: Hm.joint('lowerarm01.' + S), 'hand' + S: Hm.joint('wrist.' + S), 'leg' + S: Hm.joint('upperleg01.' + S), 'shin' + S: Hm.joint('lowerleg01.' + S), 'foot' + S: Hm.joint('foot.' + S)})
JA = {k: met(v) for k, v in ja.items()}
def to(a, b): a = a / np.linalg.norm(a); b = np.array(b, float); b /= np.linalg.norm(b); c = np.cross(a, b); return axrot(c, np.degrees(np.arctan2(np.linalg.norm(c), a @ b))) if np.linalg.norm(c) > 1e-6 else np.eye(3)
RA = {b: np.eye(3) for b in BN}; TW = -35
for S, sg in (('L', 1), ('R', -1)):
    RA['arm' + S] = to(JA['fore' + S] - JA['arm' + S], (.13 * sg, -1, -.02)); d = RA['arm' + S] @ (JA['hand' + S] - JA['fore' + S]); RA['fore' + S] = axrot(np.array([0, 1., 0]), sg * TW) @ to(d, (.07 * sg, -1, .05)) @ RA['arm' + S]; RA['hand' + S] = RA['fore' + S]
    RA['leg' + S] = to(JA['shin' + S] - JA['leg' + S], (.012 * sg, -1, .0)); RA['shin' + S] = to(JA['foot' + S] - JA['shin' + S], (.0 * sg, -1, -.02)); RA['foot' + S] = axrot(np.array([0, 1., 0]), -4 * sg)
pos_r = {}
for b in BN: p = PAR[b]; pos_r[b] = JA[b].copy() if p is None else pos_r[p] + RA[p] @ (JA[b] - JA[p])
def skin_rest(P, W): return sum(W[:, i:i + 1] * ((P - JA[b]) @ RA[b].T + pos_r[b]) for i, b in enumerate(BN))
sh_ = RAW[-1]; low0 = skin_rest(met(sh_['Q']), sh_['W'] / sh_['W'].sum(1, keepdims=True)); dy = low0[:, 1].min()
for b in BN: pos_r[b] = pos_r[b] - [0, dy, 0]
low0 = low0 - [0, dy, 0]; B = [(b, PAR[b], tuple(pos_r[b])) for b in BN]
YERI = os.environ.get('YERI') # piyada: oturmur, yeriyir
M = Model((('piyada' + YERI) if YERI else 'dede' if AG.DURAN else 'agsaqqal' + os.environ['AGSAQQAL']) if K else 'miris', B, ATL); H = bone('head'); M.align = {b: (RA[b], pos_r[b] - RA[b] @ JA[b]) for b in BN}

# ---------- kepka (xam bas koordinatinda qurulur) ----------
CO = np.array([0, ey + .57, .60]); KS = 9.35
cc = lambda P: met(np.asarray(P) @ rotm(-13, 0, 6).T * KS * [1.0, 1.05, .97] + CO)
def cap_c(sh):
    f = tweed(*(K['hatc'] if K else ('29292d', '96969a')), 1.0)
    return lambda p, n, u, v: f(p) * (1 - sh(u, v))[..., None]
wh = lambda p, u, v: 1.6 * np.random.default_rng(6).random(p.shape[:-1]) + 2.4 * fbm(p, 330, 2)
CK = [(0, .083, .110, .098), (.006, .094, .120, .108), (.018, .111, .134, .122), (.034, .1195, .140, .131), (.050, .115, .133, .127), (.064, .096, .110, .108), (.074, .066, .076, .075), (.080, .032, .036, .034), (.081, .001, .001, .001)]
cy = .081 * np.sin(np.linspace(0, np.pi / 2, 20)); rx, rf, rb = lerp_keys(cy, CK); a = -np.pi / 2 - 2 * np.pi * np.linspace(0, 1, 65); seam8 = lambda a: np.exp(-((((a + np.pi / 8) * 8 / (2 * np.pi)) % 1 - .5) / .05) ** 2)
ca, sa = np.cos(a), np.sin(a); rp = np.sin(np.linspace(0, np.pi, 20))[:, None]; cr = 1 - .028 * seam8(a)[None] * rp + .008 * np.sin(a * 5 + 1)[None] * rp
Cx = rx[:, None] * ca * cr; Cz = np.where(sa > 0, rf[:, None] * sa, rb[:, None] * sa) * cr; Cy = np.repeat(cy[:, None], 65, 1) - .016 * np.clip(Cz / .13, 0, 1) ** 2 * np.linspace(.2, 1, 20)[:, None] + .003 * np.sin(a * 3)[None] * rp
def part(P, col, rect, **k): M.add(P, col, H, rect[2:], **k); M.parts[-1].rect = rect
if not K or K['hat'] == 'kepka':
    part(cc(np.stack([Cx, Cy, Cz], -1)), cap_c(lambda u, v: .55 * np.exp(-((((-2 * np.pi * u - np.pi / 2 + np.pi / 8) * 8 / (2 * np.pi)) % 1 - .5) / .02) ** 2) * ss(1, .9, v) + .35 * ss(.09, .0, v)), (688, 1368, 668, 330), height=wh)
    part(cc(ell((0, .081, 0), (.014, .006, .014), 12, 5)), cap_c(lambda u, v: 0 * u), (688, 1704, 64, 32))
    va = np.radians(np.linspace(168, 12, 31)); vv = np.linspace(0, 1, 7)[:, None]; L = .034 * np.sin(np.linspace(0, np.pi, 31)) ** .55
    Vz = .104 * np.sin(va) + vv * L * 1.2; Vx = .087 * np.cos(va) * (1 + .13 * vv * np.sin(np.linspace(0, np.pi, 31))); Vy = .004 - .019 * vv ** 1.5 * np.sin(np.linspace(0, np.pi, 31)) + 0 * Vx
    top_ = np.stack([Vx, Vy + .004, Vz], -1); bot = np.stack([Vx, Vy - .0035, Vz], -1)[::-1]
    part(cc(np.vstack([top_, bot])), cap_c(lambda u, v: .5 * np.exp(-((v - .5) / .05) ** 2) + .5 * (v > .56)), (688, 1742, 600, 128), height=wh, flip=True)
if K: AG.extras(M, part, wh, cc, H, pos_r)

# ---------- animasiyalar ----------
pos = {b[0]: np.array(b[2], float) for b in B}; par = {b[0]: b[1] for b in B}
PTS = []
for S, sg in (('L', 1), ('R', -1)):
    fp = low0[low0[:, 0] * sg > 0]; mx = np.median(fp[:, 0]); PTS += [('foot' + S, (mx, 0, fp[:, 2].min() + .01)), ('foot' + S, (mx, 0, fp[:, 2].max() - .03)), ('hand' + S, tuple(pos_r['hand' + S] + [0, -.11, 0])), ('fore' + S, tuple(pos_r['fore' + S] + [0, 0, -.05])), ('shin' + S, tuple(pos_r['shin' + S] + [0, 0, .07]))]
PTS += [('hips', (0, .84, -.12)), ('chest', (0, 1.3, -.14)), ('chest', (0, 1.25, .15)), ('head', (0, 1.6, -.1)), ('head', (0, 1.6, .15)), ('head', (0, 1.78, 0))]
def low(pose):
    G = {}
    for b, pa, _ in B:
        R = rotm(*pose.get(b, (0, 0, 0)))
        if pa is None: G[b] = (R, pos[b])
        else: Rp, tp = G[pa]; G[b] = (Rp @ R, tp + Rp @ (pos[b] - pos[pa]))
    return min((G[b][1] + G[b][0] @ (np.array(p) - pos[b]))[1] for b, p in PTS)
def ground(pose, air=0., x=0., z=0.):
    q = dict(pose); q['@hips'] = (x, -low(pose) + air, z); return q
sin, cos, pi = math.sin, math.cos, math.pi
def runpose(t, k=1.0):
    q = {}; w = 2 * pi * t
    for S, o in (('L', 0), ('R', pi)):
        s = sin(w + o); c = cos(w + o)
        q['leg' + S] = ((-20 - 46 * s) * k, 0, 0); q['shin' + S] = (12 + 98 * k * ((1 + cos(w + o - .15)) / 2) ** 1.6, 0, 0)
        q['foot' + S] = (24 * max(0, -s) - 10 * max(0, s), 0, 0); sg = 1 if S == 'L' else -1
        q['arm' + S] = (6 + 52 * s * k, 0, sg * (11 + 5 * s)); q['fore' + S] = (-88 + 16 * s, sg * -18, 0)
        q['hand' + S] = (0, 0, 0)
    s = sin(w); q['hips'] = (6, 9 * s, 3.5 * cos(w)); q['spine'] = (7, -8 * s, 0); q['chest'] = (5, -13 * s, -2 * cos(w)); q['neck'] = (-7, 6 * s, 0); q['head'] = (-9, 5 * s, 2 * cos(w)); return q
ANIM = M.anim
if K: M.anim = lambda n, *a, **k: ANIM({'Angry': 'Call'}.get(n, n), *a, **k) if YERI and n in ('Walk', 'Idle', 'Angry', 'Run') else None  # Mirişin animasiyaları ağsaqqala lazım deyil
M.anim('Run', .60, lambda t: ground(runpose(t), .055 * (.5 - .5 * cos(4 * pi * t + .5))), 30)
def walk(t):
    q = {}; w = 2 * pi * t
    for S, o in (('L', 0), ('R', pi)):
        s = sin(w + o); sg = 1 if S == 'L' else -1
        q['leg' + S] = (-4 - 24 * s, 0, 0); q['shin' + S] = (6 + 46 * max(0, cos(w + o)) ** 1.5, 0, 0); q['foot' + S] = (-12 * max(0, s) + 14 * max(0, -s), 0, 0)
        q['arm' + S] = (24 * s, 0, sg * 5); q['fore' + S] = (-18 + 10 * s, 0, 0)
    s = sin(w); q['hips'] = (0, 5 * s, 2.5 * cos(w)); q['spine'] = (2, -3 * s, 0); q['chest'] = (2, -7 * s, 0); q['head'] = (-2, 3 * s, 2.5 * cos(w)); return ground(q)
M.anim('Walk', 1.0, walk)
def idle(t):
    b = sin(2 * pi * t); l = sin(2 * pi * t * 1.0 + 1)
    return ground({'chest': (1.6 * b, 2 * l, 0), 'spine': (1, 0, 1.0 * l), 'hips': (0, 0, 1.2 * l), 'head': (2 - 1.4 * b, 12 * sin(2 * pi * t + .5), 2 * l), 'armL': (-3 - 1.5 * b, 0, 5 + b), 'armR': (-3 + 1.5 * b, 0, -5 - b), 'foreL': (-16, 0, 0), 'foreR': (-16, 0, 0),
                   'legL': (0, 0, 3 - 1.2 * l), 'legR': (0, 0, -3 - 1.2 * l), 'footL': (0, 8, -3), 'footR': (0, -8, 3)})
M.anim('Idle', 3.2, idle, 12)
def blend(a, b, t):
    ks = set(a) | set(b); return {k: tuple(np.array(a.get(k, (0, 0, 0)), float) * (1 - t) + np.array(b.get(k, (0, 0, 0)), float) * t) for k in ks}
def keyed(keys, extra=None):
    ts = [k[0] for k in keys]
    def f(t):
        i = max(0, min(len(ts) - 2, int(np.searchsorted(ts, t, 'right')) - 1)); u = min(1, max(0, (t - ts[i]) / (ts[i + 1] - ts[i]))); u = u * u * (3 - 2 * u)
        p = blend(keys[i][1], keys[i + 1][1], u); air = keys[i][2] * (1 - u) + keys[i + 1][2] * u; z = 0
        if extra: extra(t, p)
        return ground(p, air, z=z)
    return f
R0 = runpose(.25); R1 = runpose(.62)
JUMP = {'hips': (10, 0, 0), 'spine': (12, 0, 0), 'chest': (6, 0, 0), 'head': (-14, 0, 0), 'legL': (-98, 0, 6), 'shinL': (100, 0, 0), 'legR': (-70, 0, -8), 'shinR': (112, 0, 0), 'footL': (18, 0, 0), 'footR': (22, 0, 0), 'armL': (-20, 0, 72), 'armR': (-20, 0, -72), 'foreL': (-32, 0, 0), 'foreR': (-32, 0, 0)}
STR = {'hips': (4, 0, 0), 'spine': (4, 0, 0), 'head': (-4, 0, 0), 'legL': (-48, 0, 0), 'shinL': (28, 0, 0), 'legR': (22, 0, 0), 'shinR': (40, 0, 0), 'footR': (25, 0, 0), 'armL': (-35, 0, 60), 'armR': (-60, 0, -50), 'foreL': (-30, 0, 0), 'foreR': (-40, 0, 0)}
def noground(f):  # tullanisda hundurluyu oyun kodu verir
    def g(t): q = f(t); q['@hips'] = (0, min(.0, 0), 0); return q
    return g
M.anim('Jump', .72, noground(keyed([(0, R0, 0), (.22, STR, 0), (.5, JUMP, 0), (.8, STR, 0), (1, R0, 0)])), 24, False)
SL = {'hips': (-62, 0, 8), 'spine': (14, 0, 0), 'chest': (18, 0, 0), 'neck': (12, 0, 0), 'head': (14, 0, 0), 'legL': (-24, 0, 8), 'shinL': (8, 0, 0), 'footL': (-8, 0, 0), 'legR': (-62, 0, -14), 'shinR': (82, 0, 0), 'footR': (10, 0, 0), 'armL': (48, 0, 38), 'foreL': (-22, 0, 0), 'armR': (-52, 0, -44), 'foreR': (-36, 0, 0)}
def wob(t, p): p['head'] = tuple(np.array(p['head']) + [0, 5 * sin(t * 25), 0]); p['armR'] = tuple(np.array(p['armR']) + [0, 0, 6 * sin(t * 30)])
M.anim('Slide', .75, keyed([(0, R1, 0), (.2, SL, 0), (.82, SL, 0), (1, R1, 0)], wob), 24, False)
F1 = {'hips': (38, 0, 6), 'spine': (20, 0, 0), 'chest': (14, 0, 0), 'head': (-34, 0, 0), 'legL': (-62, 0, 0), 'shinL': (70, 0, 0), 'legR': (38, 0, 0), 'shinR': (50, 0, 0), 'armL': (-140, 0, 40), 'armR': (-120, 0, -55), 'foreL': (-20, 0, 0), 'foreR': (-30, 0, 0)}
F2 = {'hips': (-18, 0, -12), 'spine': (-6, 0, 0), 'chest': (0, 0, 0), 'head': (-22, 0, 14), 'legL': (-72, 0, 26), 'shinL': (30, 0, 0), 'legR': (-96, 0, -22), 'shinR': (62, 0, 0), 'armL': (-60, 0, 95), 'armR': (-50, 0, -100), 'foreL': (-30, 0, 0), 'foreR': (-40, 0, 0)}
SIT = {'hips': (-24, 0, 0), 'spine': (-6, -5, 0), 'chest': (2, -10, 0), 'neck': (6, -8, 0), 'head': (4, -12, 8), 'legL': (-69, 0, 20), 'shinL': (4, 0, 0), 'footL': (-6, 0, 0), 'legR': (-121, 0, -12), 'shinR': (108, 0, 0), 'armL': (-168, 0, 26), 'foreL': (-112, 26, 0), 'armR': (52, 0, -26), 'foreR': (-6, 0, 0)}
def dizzy(t, p):
    k = ss(.5, .62, t) * 1.0; p['head'] = tuple(np.array(p['head']) + [9 * k * cos(t * 26), 0, 13 * k * sin(t * 26)]); p['chest'] = tuple(np.array(p['chest']) + [3 * k * cos(t * 26 - 1), 0, 4 * k * sin(t * 26 - 1)])
M.anim('Fall', 2.2, keyed([(0, R0, 0), (.13, F1, .14), (.27, F2, .30), (.36, blend(F2, SIT, .4), 0), (.42, blend(F2, SIT, .8), .07), (.5, SIT, 0), (1, SIT, 0)], dizzy), 24, False)
CR_ = {'hips': (28, 0, 0), 'spine': (18, 0, 0), 'head': (-24, 0, 0), 'legL': (-100, 0, 8), 'shinL': (110, 0, 0), 'legR': (-60, 0, -8), 'shinR': (118, 0, 0), 'footR': (30, 0, 0), 'armL': (-40, 0, 20), 'armR': (-20, 0, -30), 'foreL': (-40, 0, 0), 'foreR': (-40, 0, 0)}
M.anim('GetUp', .8, keyed([(0, SIT, 0), (.5, CR_, 0), (1, R0, 0)]), 24, False)
def hit(t):
    a = sin(pi * t); q = runpose(.25 + t); q = blend(q, dict(q, spine=(34, 0, 14 * sin(t * 20)), chest=(16, 0, 10 * sin(t * 20)), head=(-34, 0, 12 * sin(t * 26)), armL=(-95 + 60 * sin(t * 22), 0, 70), armR=(-95 - 60 * sin(t * 22), 0, -70), foreL=(-25, 0, 0), foreR=(-25, 0, 0)), a)
    return ground(q, .06 * a)
M.anim('Hit', .6, hit, 30, False)
def laugh(t):
    s = sin(2 * pi * t * 4); b = .5 + .5 * sin(2 * pi * t)
    return ground({'hips': (4, 0, 0), 'spine': (10 + 10 * b + 2.5 * s, 0, 0), 'chest': (4 + 3.5 * s, 0, 0), 'neck': (-6, 0, 0), 'head': (-20 - 4 * b + 4 * s, 0, 7 * sin(2 * pi * t)), 'armL': (-24, 0, 14 + 2 * s), 'foreL': (-74, -58, 0), 'armR': (-30 - 3 * s, 0, -12), 'foreR': (-80, 62, 0),
                   'legL': (-14, 0, 6), 'shinL': (20, 0, 0), 'footL': (-8, 8, 0), 'legR': (-14, 0, -6), 'shinR': (20, 0, 0), 'footR': (-8, -8, 0)})
M.anim('Laugh', 1.8, laugh, 24)
def angry(t):
    s = sin(2 * pi * t * 5); st = max(0, sin(2 * pi * t * 2)) ** 2
    return ground({'hips': (3, -6, 0), 'spine': (9, 0, 0), 'chest': (7, -8, 2 * s), 'head': (-4, 6 + 7 * sin(2 * pi * t * 2), 0), 'armR': (-122 + 13 * s, 0, -24), 'foreR': (-78 - 16 * s, 0, 0), 'armL': (14, 0, 34), 'foreL': (-88, -52, 0),
                   'legL': (-46 * st, 0, 7), 'shinL': (54 * st, 0, 0), 'legR': (0, 0, -7), 'footL': (0, 10, -7), 'footR': (0, -10, 7)})
M.anim('Angry', 1.6, angry, 24)
def mine(t): # "mənəm e, ay dədə, Miriş": əlini sinəsinə qoyur, başını tərpədir
    k = float(ss(0, .16, t) * ss(1, .84, t)); s = sin(2 * pi * t * 5) * k; b = sin(2 * pi * t); return ground({'spine': (2 + 5 * k, 0, 0), 'chest': (2 + 1.5 * s, 0, 0), 'neck': (2, 0, 0), 'head': (-6 * k + 4 * s, 0, 5 * k), 'armR': (-3 - 32 * k - 2 * s, 0, -5 - 9 * k), 'foreR': (-16 - 92 * k, 62 * k, 0), 'armL': (-3 - 14 * k, 0, 6 + 8 * k), 'foreL': (-16 - 34 * k - 4 * s, 0, 0),
                   'legL': (0, 0, 3), 'legR': (0, 0, -3), 'footL': (0, 8, -3), 'footR': (0, -8, 3)})
M.anim('Mine', 2.5, mine, 20, False)
# skeyt: yan duruş (dizlər bükülü, qollar açıq, baş yola baxır) və taxtanın üstündə arxası üstə uzanmaq (ayaqlar qabaqda)
def skate(t):
    b = sin(2 * pi * t); c = cos(2 * pi * t); return ground({'hips': (8, -80, 2 * b), 'spine': (12, 20, 2 * c), 'chest': (6, 20, 0), 'neck': (-4, 18, 0), 'head': (-12, 18, 0), 'legL': (-38 - 3 * c, 0, 15), 'shinL': (52 + 6 * c, 0, 0), 'footL': (-20 - 3 * c, 0, -9), 'legR': (-38 - 3 * c, 0, -15), 'shinR': (52 + 6 * c, 0, 0), 'footR': (-20 - 3 * c, 0, 9),
                   'armL': (-14 + 5 * b, 0, 62 + 6 * c), 'foreL': (-24, 0, 0), 'armR': (-10 - 5 * b, 0, -58 - 6 * c), 'foreR': (-28, 0, 0)})
M.anim('Skate', 1.4, skate, 20)
def lie(t):
    b = sin(2 * pi * t); return ground({'hips': (-84, 0, 1.5 * b), 'spine': (5, 0, 0), 'chest': (9, 0, 0), 'neck': (18, 0, 0), 'head': (22 + 2 * b, 0, 0), 'legL': (-10, 0, 5), 'shinL': (13, 0, 0), 'footL': (12, 0, 0), 'legR': (-14, 0, -5), 'shinR': (18, 0, 0), 'footR': (12, 0, 0), 'armL': (-24, 0, 7), 'foreL': (-30, 0, 0), 'armR': (-24, 0, -7), 'foreR': (-30, 0, 0)})
M.anim('Lie', .7, lie, 20)
import surus
if not K or YERI: surus.anims(M.anim if not K else ANIM, pos, par, BN, None if not K else ('Scoot',)) # velosiped və skuter; piyada yalnız skuter sürür
if K and not YERI:
    M.anim = ANIM; M.posr = pos_r; M.mouth = met((0, ey - .69, 1.42)) - [0, dy, 0]; hy_ = AG.SEAT - (pos['legL'][1] - .115) if not AG.DURAN else 0.; M.hipoff = [0, hy_ - dy, 0]; cane, G_ = AG.seat_anims(M, B, pos, par); AG.props(M, cane, G_)
def assemble():
    global ISL_IMG
    M.geometry(); V, N, UV, F, J, WT = [M.V], [M.N], [M.UV], [M.F], [M.J], [M.WT]; o = len(M.V); wf = [np.eye(len(BN))[np.full(o, BN.index('head'))]]
    for r in RAW:
        r['P'] = met(r['Q']); w = r['W'] / r['W'].sum(1, keepdims=True); f = r['F']; _, inv = np.unique(r['src'], return_inverse=True); fn = np.cross(r['P'][f[:, 1]] - r['P'][f[:, 0]], r['P'][f[:, 2]] - r['P'][f[:, 0]]); nn = np.zeros((inv.max() + 1, 3))
        for k in range(3): np.add.at(nn, inv[f[:, k]], fn)
        r['N'] = nn[inv] / (np.linalg.norm(nn[inv], axis=1, keepdims=True) + 1e-12); t = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, t, 1); r['off'] = o; o += len(w)
        V.append(r['P']); N.append(r['N']); UV.append(r['px'] / ATL); F.append(f + r['off']); J.append(t.astype(np.uint8)); WT.append((tw / tw.sum(1, keepdims=True)).astype(np.float32))
    M.V, M.N, M.UV, M.F, M.J, M.WT = map(np.vstack, (V, N, UV, F, J, WT)); M.ao(rays=24, dist=.10); M.bake(.55)
    for r in RAW:
        x, y, w, h = r['rect']; f = r['F']; I, Bc, _ = mh.raster(r['px'] - [x, y], np.zeros(len(r['px'])), f, w, h); d, near = distance_transform_edt(I < 0, return_indices=True); I = I[near[0], near[1]]; Bc = Bc[near[0], near[1]]
        up = lambda G: (G[f[I]] * Bc[..., None]).sum(2); q, n, uv = up(r['Q']), up(r['N']), up(r['uv']); a = up(M.AO[r['off']:r['off'] + len(r['P'])][:, None])[..., 0]; r['baked'] = q, n, uv, a
        if 'kind' in r: ISL_IMG = r['kind'][I]
        c = r['color'](q, n, uv) * (1 - .72 * r['ao'] * (1 - np.clip(a * 1.08, 0, 1)))[..., None]; hh = r['height'](q, uv) * .5; g = np.stack([-np.gradient(hh, axis=1), np.gradient(hh, axis=0), np.ones_like(hh)], -1); edge = (d > 3)[..., None]
        g = np.where(edge, [0, 0, 1], g / np.linalg.norm(g, axis=-1, keepdims=True)); M.albedo[y:y + h, x:x + w] = np.clip(c, 0, 1); M.normal[y:y + h, x:x + w] = g * .5 + .5
if __name__ == '__main__':
    assemble()
    if K: AG.decimate(M)
    M.write(OUT + f'/models/{M.name}.glb', True, embed=False)
    for q, a_ in (('_a', M.albedo), ('_n', M.normal)): Image.fromarray((np.clip(a_, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + '/textures/' + M.name + q + '.png') if not K else Image.fromarray((np.clip(a_, 0, 1) * 255 + .5).astype(np.uint8)).resize((1024, 1024) if q == '_a' else (512, 512), 1).save(OUT + '/textures/' + M.name + q + '.png')
    print('verts %d tris %d' % (len(M.V), len(M.F)))
    if K: sys.exit()
    # geyim maskası (Dress/skin.gdshader): R pencək, G şalvar, B şalvarda hündürlük (uzunboğaz çəkmə üçün) / ayaqqabı dərisi
    mk = np.zeros((ATL, ATL, 3)); sr = next(r for r in RAW if 'kind' in r); fr = RAW[RAW.index(sr) + 1]; x, y, w, h = sr['rect']; ISL_IMG_ = ISL_IMG; hy = (sr['baked'][0][..., 1] - ymin) * SC
    mk[y:y + h, x:x + w] = np.stack([ISL_IMG_ == 0, ISL_IMG_ == 2, (ISL_IMG_ == 2) * np.clip(hy / .8, 0, 1)], -1); x, y, w, h = fr['rect']; al = M.albedo[y:y + h, x:x + w]; mk[y:y + h, x:x + w, 2] = al[..., 0] - al[..., 2] < .14
    lm = M.albedo ** 2.2 @ [.3, .59, .11]; print('orta parlaqliq', [round(float(lm[q].mean()), 4) for q in (mk[..., 0] > .5, mk[..., 1] > .5, np.pad((mk[1366:2046, :680, 2] > .5), ((1366, 2), (0, 1368))), np.pad(np.ones((330, 668), bool), ((1368, 350), (688, 692))))])
    Image.fromarray((mk * 255).astype(np.uint8)).resize((512, 512), 1).save(OUT + '/textures/miris_m.png')
    r = RAW[0]; q, n, uv, a = r['baked']; x, y, w, h = r['rect']; m = (fmask(q) > .004) & (uv[..., 0] > .75); yy, xx = np.where(m); x0, x1, y0, y1 = max(xx.min() - 6, 0), min(xx.max() + 6, w), max(yy.min() - 6, 0), min(yy.max() + 6, h); s = np.s_[y0:y1, x0:x1]
    mo = ss(.40, .30, np.abs(q[s][..., 0])) * ss(.26, .18, np.abs(q[s][..., 1] - ey + .72)) # ağızın içi: yarığın kölgəsi dişlərin üstünə düşməsin
    st = [np.clip(head_color(k)(q[s], n[s], uv[s]) * (1 - .72 * (1 - np.clip(np.maximum(a[s], ({"laugh": .93, "shock": .93}.get(k, .62)) * mo) * 1.08, 0, 1)))[..., None], 0, 1) for k in ('neutral', 'angry', 'laugh', 'shock')]; print('uz', x1 - x0, y1 - y0)
    Image.fromarray((np.hstack(st) * 255).astype(np.uint8)).save(OUT + '/textures/miris_faces.png'); json.dump(dict(rect=[(x + x0) / ATL, (y + y0) / ATL, (x1 - x0) / ATL, (y1 - y0) / ATL]), open(OUT + '/models/miris_face.json', 'w'))
