"""3-cü səviyyə, Dənizkənarı Bulvar: minik modelləri, maneələr, tanınan yerlər və 8 növ 40 m-lik hissə -> GLB.
   python bulvar.py ../game minik | mane | yer [ad ...] | seg 0..7"""
from baku import *
import baku as K, surus as U
V = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bulvar.json')))
DK = W('26282c'); AG = W('f2efe6'); circ = lambda c, r, n=40, ax=0: [np.asarray(c, float) + ([0, r * math.sin(q), r * math.cos(q)] if ax == 0 else [r * math.cos(q), r * math.sin(q), 0]) for q in np.linspace(0, 2 * np.pi, n + 1)]
def lov(s, k, c, w, h, yaw=0, back=True):
    c = np.asarray(c, float); R = rotm(0, yaw, 0); p = lambda x, y, z: c + R @ np.array([x, y, z])
    if back: s.box('paint', c - R @ np.array([0, 0, .035]), (w + .06, h + .06, .06), col=W('e9e6dc'), rot=(0, yaw, 0), sub=99)
    s.quad('lovhe', p(-w / 2, -h / 2, .01), p(w / 2, -h / 2, .01), p(w / 2, h / 2, .01), p(-w / 2, h / 2, .01), uv=V[k], sub=99)
def zont(s, x, z, c, h=2.5, r=1.35, y=0.): # kafe çətiri, içi də görünür
    s.tube('paint', [(x, y, z), (x, y + h, z)], .03, 6, col=AG); q = np.linspace(0, 2 * np.pi, 9)
    for i in range(8):
        a, b = q[i], q[i + 1]; P = lambda t, rr, yy: (x + rr * math.sin(t), y + yy, z + rr * math.cos(t)); col = c if i % 2 == 0 else AG
        s.quad('paint', P(a, r, h - .42), P(b, r, h - .42), P(b, .02, h + .05), P(a, .02, h + .05), col=col, sub=99); s.quad('paint', P(b, r, h - .43), P(a, r, h - .43), P(a, .02, h + .04), P(b, .02, h + .04), col=col * .6, sub=99); s.quad('paint', P(a, r, h - .60), P(b, r, h - .60), P(b, r, h - .42), P(a, r, h - .42), col=col * .92, sub=99)
def masa(s, x, z, y=0., n=3): # dəyirmi masa və stullar
    lathe(s, 'gloss', (x, y + .70, z), [(.001, -.03), (.40, -.03), (.40, 0), (.001, 0)], 16, AG); s.tube('paint', [(x, y, z), (x, y + .7, z)], .03, 6, col=DK)
    for i in range(n):
        a = i * 2 * np.pi / n + .5; cx, cz = x + .68 * math.cos(a), z + .68 * math.sin(a); s.box('planks', (cx, y + .43, cz), (.36, .04, .36), 1., rot=(0, -np.degrees(a), 0), sub=99); s.box('planks', (cx + .17 * math.cos(a), y + .66, cz + .17 * math.sin(a)), (.04, .40, .36), 1., rot=(0, -np.degrees(a), 0), sub=99); [s.tube('paint', [(cx + u, y, cz + w), (cx + u, y + .43, cz + w)], .014, 4, col=DK) for u in (-.13, .13) for w in (-.13, .13)]
# ================= miniklər (z irəli) =================
def velo(): # çərçivə, sükan, oturacaq; təkər və pedal ayrıca fırlanır
    s = S(); c = W('c8202c'); st = U.v(0, .80, -.215); hd = U.v(0, .86, .335); hd2 = U.v(0, .68, .395); T = lambda p, r, m='gloss', col=c, n=9, ref=(1, 0, 0): s.tube(m, p, r, n, col=col, ref=ref); m1 = W('c9ccd2')
    [T([a, b], .021) for a, b in ((U.BB, st), (U.BB, hd2), (st - [0, .06, -.02], hd))]; T([hd2 - [0, .02, -.005], hd + [0, .03, -.01]], .026)
    for x in (-.055, .055): T([U.BB + [x * .5, 0, 0], U.RH + [x, 0, 0]], .012); T([st + [x * .3, -.06, .015], U.RH + [x, 0, 0]], .010); T([hd2 + [x * .7, -.03, .01], hd2 + [x, -.09, .03], U.FH + [x, 0, 0]], .014)
    T([st, U.SEAT - [0, .03, 0]], .014, 'metal'); s.grid('paint', ell(tuple(U.SEAT + [0, -.015, -.03]), (.085, .030, .145), 14, 8), col=W('1c1c1f')); T([hd, U.HB + [0, -.02, .02]], .014, 'metal')
    H = U.HB; g = U.GR; T([H + [-g - .06, 0, -.05], H + [-g + .06, 0, -.02], H + [-.05, -.02, .02], H + [.05, -.02, .02], H + [g - .06, 0, -.02], H + [g + .06, 0, -.05]], .013, 'metal', ref=(0, 1, 0)); [T([H + [sg * (g + .065), 0, -.052], H + [sg * (g - .05), 0, -.022]], .020, 'paint', W('1b1b1d'), ref=(0, 1, 0)) for sg in (-1, 1)]
    s.grid('fara', ell((0, .84, .47), (.045, .045, .04), 10, 6)); s.grid('gloss', ell((0, .62, -.42), (.028, .028, .016), 8, 5), col=W('ff2a1c')); s.grid('gold', ell(tuple(H + [.12, .03, .0]), (.028, .022, .028), 10, 6))
    for ce, a0, a1 in ((U.FH, 35, 140), (U.RH, 55, 185)): q = np.radians(np.linspace(a0, a1, 15)); r = U.WR + .035; s.grid('gloss', np.array([[ce + [x, (r + (.0 if abs(x) < .02 else -.012)) * math.sin(t), (r + (.0 if abs(x) < .02 else -.012)) * math.cos(t)] for t in q] for x in (.034, .014, -.014, -.034)]), col=c)
    b = lambda w, y, z0: [(-w, y, z0 - .10), (w, y, z0 - .10), (w, y, z0 + .10), (-w, y, z0 + .10), (-w, y, z0 - .10)]; s.grid('planks', np.array([b(.12, .73, .52), b(.15, .92, .53)])[:, ::-1], (4, 1)); s.grid('planks', np.array([b(.145, .92, .53), b(.115, .735, .52)])[:, ::-1], (4, 1)); s.box('planks', (0, .735, .52), (.24, .015, .2), 1., sub=99); return s
def teker(): # velosiped təkəri, mərkəz (0,0,0)
    s = S(); s.tube('paint', circ((0, 0, 0), U.WR - .018, 44), .020, 8, col=W('1a1a1c'), ref=(1, 0, 0), cap0=False, cap1=False); s.tube('metal', circ((0, 0, 0), U.WR - .042, 40), .009, 5, ref=(1, 0, 0), cap0=False, cap1=False); s.tube('metal', [(-.05, 0, 0), (.05, 0, 0)], .022, 8, ref=(0, 1, 0))
    [s.tube('metal', [(.022 * (-1) ** i, 0, 0), (0, (U.WR - .045) * math.sin(q), (U.WR - .045) * math.cos(q))], .003, 3, ref=(1, 0, 0)) for i in range(14) for q in (i * np.pi / 7,)]; return s
def pedal():
    s = S(); s.tube('metal', circ((.04, 0, 0), .085, 20), .008, 4, ref=(1, 0, 0), cap0=False, cap1=False); s.tube('metal', [(-.06, 0, 0), (.06, 0, 0)], .016, 6, ref=(0, 1, 0))
    for sg in (-1, 1): s.tube('metal', [(sg * .06, 0, 0), (sg * .06, sg * U.CR, 0)], .011, 6, ref=(1, 0, 0)); s.box('paint', (sg * .125, sg * U.CR - .008, 0), (.11, .022, .08), col=DK, sub=99); s.tube('metal', [(sg * .055, sg * U.CR, 0), (sg * .13, sg * U.CR, 0)], .008, 5, ref=(0, 1, 0))
    return s
def skuter(sukan=False): # elektrik skuteri: göyərtə; sukan=True – sükan və ön çəngəl ("fırfıra" fəndində yalnız göyərtə fırlanır)
    s = S(); c = W('16a06a'); B2 = U.SB; T = lambda p, r, m='gloss', col=DK, n=10, ref=(1, 0, 0): s.tube(m, p, r, n, col=col, ref=ref); q = np.radians(np.linspace(40, 175, 11)); qanad = lambda ce: s.grid('gloss', np.array([[ce + [x, .135 * math.sin(t), .135 * math.cos(t)] for t in q] for x in (.035, -.035)]), col=DK)
    if not sukan:
        s.box('gloss', (0, U.SD - .045, -.06), (.19, .055, .78), col=DK, sub=99); s.box('paint', (0, U.SD - .012, -.08), (.17, .014, .70), col=W('3c3e44'), sub=99); s.box('gloss', (0, U.SD - .045, -.06), (.20, .018, .74), col=c, sub=99); T([(0, U.SD - .05, .30), (0, .21, .40), (0, .30, .455)], .034, col=c)
        s.grid('gloss', ell((0, .20, -.60), (.03, .018, .014), 8, 5), col=W('ff2a1c')); qanad(U.SRR); return s
    T([(0, .22, .475), B2 + [0, -.02, .01]], [.030, .024], col=DK); T([(0, .24, .47), (0, .42, .445)], .036, col=c); T([B2 + [-U.SG - .06, 0, -.02], B2 + [-.05, 0, 0], B2 + [.05, 0, 0], B2 + [U.SG + .06, 0, -.02]], .015, 'metal', ref=(0, 1, 0)); [T([B2 + [sg * (U.SG + .07), 0, -.022], B2 + [sg * (U.SG - .06), 0, -.006]], .021, 'paint', W('1b1b1d'), ref=(0, 1, 0)) for sg in (-1, 1)]
    s.box('gloss', B2 + [0, .02, -.005], (.09, .03, .07), col=W('0c0d10'), sub=99); s.grid('fara', ell(tuple(B2 + [0, -.09, .045]), (.035, .035, .025), 10, 6)); [T([(x, .27, .47), U.SF + [x, 0, 0]], .012, col=c) for x in (-.045, .045)]; qanad(U.SF); return s
def kicik_teker():
    s = S(); disk(s, 'paint', (0, 0, 0), [(-.022, .06), (-.025, U.SR - .01), (-.012, U.SR), (.012, U.SR), (.025, U.SR - .01), (.022, .06)], 20, '1a1a1c'); disk(s, 'gloss', (0, 0, 0), [(-.020, .001), (-.022, .062), (.022, .062), (.020, .001)], 14, 'b9bdc4'); [s.box('paint', (sg * .021, .035 * math.sin(a), .035 * math.cos(a)), (.004, .016, .016), col=DK, sub=99) for sg in (-1, 1) for a in np.arange(0, 6.2, 1.26)]; return s
def qatar(): # bulvarın gəzinti qatarı: lokomotiv və vaqon, üzü +Z
    s = S(); c = W('c8202c'); y0 = .34; B(s, 'paint', (0, .62, 2.35), (1.30, .62, 1.7), col=c, sub=99); disk(s, 'paint', (0, .98, 2.70), [(-.52, .001), (-.52, .30), (.52, .30), (.52, .001)], 18, 'c8202c'); lathe(s, 'gold', (0, 1.0, 2.85), [(.09, 0), (.09, .55), (.15, .62), (.15, .72), (.02, .72)], 12)
    [s.grid('fara', ell((x, .78, 3.22), (.12, .12, .05), 12, 7)) for x in (-.42, .42)]; B(s, 'paint', (0, .36, 3.24), (1.34, .16, .12), col=W('f3c13a'), sub=99); lov(s, 'qatar', (0, 1.98, 2.40), 1.2, .28, 0); s.box('paint', (0, 2.18, 1.55), (1.50, .08, 1.9), col=AG, sub=99)
    for x in (-.66, .66): [s.tube('paint', [(x, .9, z), (x, 2.16, z)], .03, 6, col=W('f3c13a')) for z in (.75, 2.25)]
    B(s, 'planks', (0, .80, 1.05), (1.2, .10, .5), sub=99); B(s, 'planks', (0, 1.10, .82), (1.2, .5, .06), sub=99)
    B(s, 'paint', (0, .55, -1.75), (1.34, .34, 3.7), col=W('1f4a86'), sub=99); s.box('paint', (0, 2.18, -1.75), (1.56, .08, 3.9), col=AG, sub=99); [s.quad('paint', (x0, 2.02, z1), (x0, 2.02, z0), (x0, 2.15, z0), (x0, 2.15, z1), col=W(['c8202c', 'f2efe6'][i % 2]), sub=99) if x0 < 0 else s.quad('paint', (x0, 2.02, z0), (x0, 2.02, z1), (x0, 2.15, z1), (x0, 2.15, z0), col=W(['c8202c', 'f2efe6'][i % 2]), sub=99) for x0 in (-.78, .78) for i in range(10) for z0, z1 in ((-3.7 + .39 * (9 - i) + .39, -3.7 + .39 * (9 - i)),)]
    for z in (-.3, -1.3, -2.3, -3.2): B(s, 'planks', (0, .86, z), (1.24, .08, .46), sub=99); B(s, 'planks', (0, 1.12, z - .24), (1.24, .46, .05), sub=99)
    for x in (-.70, .70): [s.tube('paint', [(x, .7, z), (x, 2.16, z)], .026, 6, col=W('f3c13a')) for z in (-3.5, -1.75, 0)]
    s.box('metal', (0, .42, .25), (.12, .08, .5), sub=99); [s.add(teker_s(.30, .16, 'f3c13a'), (x, .30, z)) for x in (-.58, .58) for z in (2.75, 1.45, -.6, -2.9)]; return s
# ================= maneələr =================
def skamya2(): s = S(); s.add(skamya(), (0, 0, .08)); return s
def gul(): s = S(); lathe(s, 'aglay', (0, 0, 0), [(.30, 0), (.36, .08), (.55, .40), (.60, .42), (.58, .46), (.50, .44), (.02, .40)], 20); s.add(bush('flower', 3, 12, .44), (0, .14, 0), 0, .86); [lathe(s, 'aglay', (sg * .72, 0, 0), [(.14, 0), (.24, .26), (.25, .30), (.02, .28)], 12) for sg in (-1, 1)]; [s.add(bush('flower', 5 + sg, 6, .24), (sg * .72, .10, 0), 0, .6) for sg in (-1, 1)]; return s
def kafe(): s = S(); masa(s, 0, 0, 0, 4); zont(s, 0, 0, W('d8452c'), 2.35, 1.0); [s.tube('glass', [(x, .72, z), (x, .84, z)], [.035, .05], 8) for x, z in ((.15, .1), (-.14, -.12))]; return s
def dondurma():
    s = S(); B(s, 'gloss', (0, .78, 0), (1.35, .66, .80), col=W('f7d9e3'), sub=99); lov(s, 'dondurma', (0, .80, .42), 1.15, .30, 0, False); lov(s, 'dondurma', (0, .80, -.42), 1.15, .30, 180, False); B(s, 'metal', (0, 1.13, 0), (1.42, .05, .86), sub=99); [s.add(teker_s(.28, .06, 'f3c13a'), (sg * .70, .28, 0)) for sg in (-1, 1)]; [s.tube('paint', [(x, 1.1, z), (x, 1.98, z)], .022, 6, col=W('c25a86')) for x in (-.6, .6) for z in (-.33, .33)]
    for i in range(8):
        u0, u1 = -.76 + .19 * i, -.76 + .19 * (i + 1); c = W('e0608c') if i % 2 == 0 else AG
        for sg in (1, -1): a, b = (u0, u1) if sg > 0 else (u1, u0); s.quad('paint', (a, 1.94, sg * .56), (b, 1.94, sg * .56), (b, 2.20, 0), (a, 2.20, 0), col=c, sub=99); s.quad('paint', (b, 1.93, sg * .56), (a, 1.93, sg * .56), (a, 2.19, 0), (b, 2.19, 0), col=c * .6, sub=99); s.quad('paint', (a, 1.80, sg * .56), (b, 1.80, sg * .56), (b, 1.94, sg * .56), (a, 1.94, sg * .56), col=c * .9, sub=99)
    for i, c in enumerate(('f6e3b8', 'e88aa8', '7a4a2c', 'a8d8b0')): x = -.45 + .3 * i; lathe(s, 'gold', (x, 1.16, .12), [(.02, 0), (.07, .16)], 10); s.grid('gloss', ell((x, 1.35, .12), (.085, .085, .085), 10, 7), col=W(c))
    return s
def lent(): # yolun üstündən asılan parça lövhə
    s = S(); [s.tube('paint', [(x, 0, 0), (x, 2.75, 0)], .05, 8, col=AG) for x in (-3.75, 3.75)]; [s.grid('gold', ell((x, 2.80, 0), (.09,) * 3, 10, 7)) for x in (-3.75, 3.75)]; s.tube('paint', [(-3.75, 2.40, 0), (3.75, 2.40, 0)], .012, 4, col=W('222222'), ref=(0, 1, 0)); u = np.linspace(-1, 1, 21); b = V['lent']
    s.grid('lovhe', np.stack([np.stack([u * 3.5, y - .06 * (1 - u ** 2), .06 * np.sin(u * 9) * (2.4 - y)], -1) for y in (1.36, 1.85, 2.38)]), uvfn=lambda p: np.stack([b[0] + (b[2] - b[0]) * (p[:, 0] / 7 + .5), b[3] - (b[3] - b[1]) * np.repeat([0, .47, 1], 21)], -1)); return s
def isiqlar(): # işıqlı zəncir: iki dirək, sallanan lampalar
    s = S(); [s.tube('planks', [(x, 0, 0), (x, 2.45, 0)], .08, 8) for x in (-3.75, 3.75)]; x = np.linspace(-3.75, 3.75, 25); g = np.random.default_rng(2)
    for k, (h, dp) in enumerate(((2.35, .30), (1.95, .28))): y = h - dp * (1 - (x / 3.75) ** 2); s.tube('paint', np.stack([x, y, 0 * x], -1), .016, 5, col=DK, ref=(0, 0, 1)); [(s.tube('paint', [(x[i], y[i], 0), (x[i], y[i] - .10, 0)], .018, 5, col=DK), s.grid('isiq2', ell((x[i], y[i] - .17, 0), (.065, .08, .065), 8, 6))) for i in range(2, 24, 2)]
    zol(s, (0, 1.38, 0), (7.4, .11, .09), 18, '16a06a', 'f4f2ec'); return s
# ================= tanınan yerlər =================
def tag(k): # yolun üstündə giriş tağı
    s = S()
    for x in (-5.2, 5.2): B(s, 'aglay', (x, 2.6, 0), (1.3, 5.2, 1.3), sub=2.); B(s, 'aglay', (x, .25, 0), (1.7, .5, 1.7), sub=9.); B(s, 'aglay', (x, 5.3, 0), (1.7, .22, 1.7), sub=9.); s.add(bush('flower', 2, 10, .5), (x, .3, 1.5), 0, .9)
    B(s, 'aglay', (0, 6.0, 0), (12.2, 1.2, 1.2), sub=3.); B(s, 'aglay', (0, 6.7, 0), (12.8, .22, 1.6), sub=9.); lov(s, k, (0, 6.0, .64), 9.6, 1.0, 0); q = np.linspace(0, np.pi, 17); s.tube('aglay', [(4.55 * math.cos(t), 4.2 + 1.25 * math.sin(t), 0) for t in q], .22, 8, ref=(0, 0, 1)); [s.grid('isiq2', ell((-5.2 + 1.3 * i, 6.95, .5), (.10,) * 3, 8, 6)) for i in range(9)]; return s
def parasut(H_=62.): # Paraşüt qülləsi: göyə uzanan şəbəkə qüllə
    s = S(); c = W('dfe3e6'); w = lambda y: 4.6 * (1 - y / H_) ** 1.35 + .85; L = np.linspace(0, H_, 15); cr = ((1, 1), (-1, 1), (-1, -1), (1, -1)); B(s, 'beton', (0, -.4, 0), (15, 1.2, 15)); B(s, 'aglay', (0, 1.6, 0), (6.5, 3.0, 6.5)); cam(s, (-2.6, .6, 3.27), (2.6, .6, 3.27), (2.6, 2.8, 3.27), (-2.6, 2.8, 3.27), .5, 4, 1)
    for a, b in cr: s.tube('paint', [(a * w(y), y, b * w(y)) for y in L], .16, 5, col=c)
    for y0, y1 in zip(L[:-1], L[1:]):
        for i in range(4): (a, b), (a2, b2) = cr[i], cr[(i + 1) % 4]; p, q, r, t = (a * w(y0), y0, b * w(y0)), (a2 * w(y1), y1, b2 * w(y1)), (a2 * w(y0), y0, b2 * w(y0)), (a * w(y1), y1, b * w(y1)); [s.tube('paint', e, .07, 3, col=c) for e in ((p, q), (r, t), (t, q))]
    lathe(s, 'paint', (0, H_, 0), [(1.4, 0), (2.4, .5), (2.4, 1.5), (1.2, 2.0), (.12, 2.2), (.08, 9)], 14, W('c8202c')); s.tube('paint', [(0, H_ + 1, 0), (0, H_ + 2.4, 5), (0, H_ + 2.2, 9)], .25, 6, col=W('c8202c'), ref=(1, 0, 0)); lathe(s, 'isiq2', (0, H_ + 11, 0), [(.01, 0), (.25, .2), (.01, .5)], 8); return s
def qabiq(s, c, r, h, a0, a1, tilt, m='paint', col=(1.05, 1.05, 1.04), n=9): # ləçək: qabarıq örtük, iki üzlü
    c = np.asarray(c, float); u = np.linspace(0, 1, 9); q = np.radians(np.linspace(a0, a1, n)); R_ = []
    for k in u: rr = r * (1 - .10 * k - .82 * k ** 2.6) ; y = h * math.sin(k * np.pi / 2) ** .9; out = tilt * k * (1 - k) * 2; R_.append(np.stack([c[0] + (rr + out) * np.sin(q) * (1 - .55 * k ** 3), np.full(n, c[1] + y), c[2] + (rr + out) * np.cos(q) * (1 - .55 * k ** 3)], -1))
    P = np.array(R_); s.grid(m, P, (2, 3), col); s.grid(m, P[:, ::-1] - [0, .05, 0], (2, 3), np.array(col) * .82)
def mirvari(): # "Mirvari" kafesi: ağ beton ləçəklər
    s = S(); B(s, 'aglay', (0, .15, 0), (17, .3, 17), sub=4.); q = np.linspace(0, 2 * np.pi, 9)[:-1]
    for i, a in enumerate(q): # hər ləçək: sütundan yuxarı açılıb qatlanır
        D = np.array([math.cos(a), 0, math.sin(a)]); T_ = np.array([-math.sin(a), 0, math.cos(a)]); t = np.linspace(0, 1, 9); C = np.outer(.8 + 6.6 * t, D) + np.outer(.3 + 3.9 * np.sin(np.minimum(t * 1.25, 1.12) * np.pi / 2), [0, 1, 0]); wd = .30 + 2.45 * t ** 1.1; P = np.stack([C + T_ * (sg * wd)[:, None] + np.array([0, 1, 0]) * (dy * t)[:, None] for sg, dy in ((-1, -.55), (-.5, .15), (0, .45), (.5, .15), (1, -.55))], 1); s.grid('paint', P, (3, 2), (1.08, 1.08, 1.06)); s.grid('paint', P[:, ::-1] - [0, .10, 0], (3, 2), (.86, .87, .88))
    lathe(s, 'cam', (0, .3, 0), [(3.4, 0), (3.4, 2.6)], 20, (.8, .5, .5)); [zont(s, 7.6 * math.cos(a), 7.6 * math.sin(a), W(['1f7a9a', 'd8452c'][i % 2]), 2.4, 1.2, .3) or masa(s, 7.6 * math.cos(a), 7.6 * math.sin(a), .3) for i, a in enumerate(q + .39)]; return s
def xalca(): # Xalça Muzeyi: bükülmüş xalça formasında bina
    s = S(); R1 = 7.2; L = 30.; q = np.linspace(np.radians(-68), np.radians(262), 41); f = lambda r, z: np.stack([r * np.cos(q), 8.0 + r * np.sin(q), np.full(41, z)], -1); zs = np.linspace(L / 2, -L / 2, 9); P = np.array([f(R1, z) for z in zs]); uv = lambda p: np.stack([np.tile(np.linspace(0, 6, 41), 9), np.repeat(np.linspace(0, 5, 9), 41)], -1)
    s.grid('carpet', P, uvfn=uv, col=(1.05, 1., .95)); s.grid('carpet', np.array([f(R1 - .5, z) for z in zs])[:, ::-1], uvfn=uv, col=(.55, .5, .48))
    for z, sg in ((L / 2, 1), (-L / 2, -1)): sp = np.array([[(r * math.cos(a), 8. + r * math.sin(a), z) for a in q] for r in ((R1, R1 - .5) if sg > 0 else (R1 - .5, R1))]); s.grid('gold', sp); t = np.linspace(0, 4.2 * np.pi, 80); rr = np.linspace(R1 - .7, 1.0, 80); s.tube('gold', np.stack([rr * np.cos(t - 1.2), 8. + rr * np.sin(t - 1.2), np.full(80, z - sg * .4)], -1), .16, 5, ref=(0, 0, 1)); w = np.linspace(0, 2 * np.pi, 41); s.grid('cam', np.array([[(r * math.cos(a), 8. + r * math.sin(a), z - sg * 1.0) for a in w[::sg]] for r in (R1 - .6, .02)]), col=(.7, .4, .5))
    B(s, 'aglay', (0, .6, 0), (17, 1.2, 34), sub=5.); [B(s, 'aglay', (x, 1.6, 0), (.8, 2.4, 31), sub=6.) for x in (-3.4, 3.4)]; x0 = R1 * math.cos(q[0]); s.grid('carpet', np.array([[(x0 + d, 1.32 - .02 * d, z) for d in (0, 3, 7)] for z in zs]), (2, 6)); lov(s, 'xalca', (0, 2.6, L / 2 + 1.2), 6.4, 1.3, 0); [s.tube('metal', [(x, 1.2, L / 2 + 1.15), (x, 2.2, L / 2 + 1.15)], .06, 6) for x in (-2.6, 2.6)]; return s
def deniz_ev(): # dənizdə lotus formalı mərkəz
    s = S(); lathe(s, 'beton', (0, -2.5, 0), [(23, 0), (23, 3.2), (.1, 3.2)], 28); lathe(s, 'cam', (0, .7, 0), [(15, 0), (15, 7)], 32, (.7, .5, 0.))
    for i in range(8): qabiq(s, (0, .7, 0), 19.5, 19 if i % 2 == 0 else 15, i * 45 - 21, i * 45 + 21, 5., col=(1.06, 1.06, 1.05) if i % 2 == 0 else (.95, .97, 1.0))
    lathe(s, 'cam', (0, 7.5, 0), [(9, 0), (7, 5), (.2, 8.5)], 24, (.7, .4, 0.)); return s
def carx(): # Şeytan çarxının dayağı; mərkəz y = 27
    s = S(); c = AG; [s.tube('gloss', [(sx * 11, 0, sz * 2.6), (sx * .5, 27, sz * 1.5)], [.55, .38], 8, col=c) for sx in (-1, 1) for sz in (-1, 1)]; disk_z(s, 'gloss', (0, 27, 0), 1.3, 2.2, W('c8202c')); B(s, 'aglay', (0, .5, 0), (26, 1.0, 9), sub=5.); B(s, 'gloss', (0, 2.2, 3.4), (7, 2.4, 2.4), col=W('22406e'), sub=99); lov(s, 'carx', (0, 2.6, 4.66), 6.0, 1.3, 0); return s
def disk_z(s, m, c, r, t, col, n=20): q = np.linspace(0, 2 * np.pi, n + 1); s.grid(m, np.array([[(c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), c[2] + z) for a in q] for rr, z in ((.01, t / 2), (r, t / 2), (r, -t / 2), (.01, -t / 2))][::-1]), col=col)
def carx_t(): # fırlanan hissə: çənbər, millər, kabinlər
    s = S(); R1 = 22.
    for z in (-1., 1.): s.tube('gloss', circ((0, 0, z), R1, 60, 2), .20, 6, col=AG, ref=(0, 0, 1), cap0=False, cap1=False); s.tube('gloss', circ((0, 0, z), R1 - 2.2, 48, 2), .10, 5, col=AG, ref=(0, 0, 1), cap0=False, cap1=False)
    for i in range(24):
        a = i * np.pi / 12; D = np.array([math.cos(a), math.sin(a), 0]); [s.tube('paint', [D * .8 + [0, 0, z * .8], D * R1 + [0, 0, z]], .05, 4, col=AG, ref=(0, 0, 1)) for z in (-1., 1.)]; s.tube('paint', [D * R1 + [0, 0, -1], D * R1 + [0, 0, 1]], .08, 4, col=AG, ref=(1, 0, 0)); s.grid('isiq2', ell(tuple(D * R1 + [0, 0, 1.25]), (.16,) * 3, 6, 4)); s.grid('gloss', ell(tuple(D * (R1 + 1.5)), (1.05, 1.05, 1.25), 12, 8), col=W(['c8202c', '1f7a9a', 'f3c13a', '1f7a5a'][i % 4])); s.tube('cam', circ(tuple(D * (R1 + 1.5)), 1.04, 12, 2), .22, 4, col=(.8, .4, .5), ref=(0, 0, 1), cap0=False, cap1=False)
    return s
# ================= küçə hissələri =================
def qayiq(c='f2efe6', y=-1.): # yaxta
    s = S(); z = np.linspace(-4.2, 4.6, 11); w = 1.35 * np.clip(1 - ((z + 1.) / 5.7) ** 2, 0, 1) ** .55; P = np.array([[(-a, .95 + .03 * max(b, 0) ** 1.5, b), (-a * .75, .1, b), (0, -.35, b), (a * .75, .1, b), (a, .95 + .03 * max(b, 0) ** 1.5, b)] for a, b in zip(w, z)]); s.grid('gloss', P[:, ::-1], col=W(c)); s.grid('planks', P[:, [0, 4]] - [0, .06, 0], (1, 4)); B(s, 'gloss', (0, 1.5, -.6), (1.6, 1.1, 2.6), col=W(c), sub=99); [cam(s, *[np.array(q) for q in ((sg * .81, 1.45, -.6 - sg * -1.1), (sg * .81, 1.45, -.6 - sg * 1.1), (sg * .81, 1.9, -.6 - sg * 1.1), (sg * .81, 1.9, -.6 - sg * -1.1))], .25) for sg in (-1, 1)]
    s.tube('metal', [(0, 1.9, .4), (0, 9., .4)], .05, 6); s.tube('metal', [(0, 2.9, .4), (0, 2.8, -3.6)], .04, 5, ref=(1, 0, 0)); return s
def gondol():
    s = S(); z = np.linspace(-3, 3, 13); w = .52 * np.clip(1 - (z / 3.05) ** 2, 0, 1) ** .6; h = .30 + .9 * (np.abs(z) / 3) ** 4; P = np.array([[(-a, b, d), (-a * .7, b - .28, d), (0, b - .40, d), (a * .7, b - .28, d), (a, b, d)] for a, b, d in zip(w, h, z)]); s.grid('gloss', P[:, ::-1], col=W('17181c')); s.grid('gloss', P - [0, -.01, 0], col=W('7a1f24')); [B(s, 'carpet', (0, .22, d), (.7, .10, .5), sub=99) for d in (-.8, .5)]; return s
def korpu(L=8., h=1.9, w=2.4): # tağlı körpü, uzunluğu x boyu
    s = S(); x = np.linspace(-L / 2, L / 2, 15); y = h * (1 - (x / (L / 2)) ** 2) * .85 + .12; s.grid('seki', np.array([np.stack([x, y, np.full(15, z)], -1) for z in (w / 2, -w / 2)]), (4, 1))
    for z in (w / 2, -w / 2): sg = 1 if z > 0 else -1; lo = np.maximum(-.9, h * 1.0 * np.sqrt(np.clip(1 - (x / (L * .40)) ** 2, 0, 1)) - .75); P = np.array([np.stack([x, np.minimum(lo, y - .25), np.full(15, z)], -1), np.stack([x, y + .10, np.full(15, z)], -1)]); s.grid('stone', P[:, ::sg], (4, 1)); s.tube('plaster', np.stack([x, y + .95, np.full(15, z)], -1), .07, 6, ref=(0, 0, 1)); [s.tube('plaster', [(a, b, z), (a, b + .92, z)], [.05, .07], 6) for a, b in zip(x[::2], y[::2])]
    return s
def kosk(c='1f7a9a'): # sahil köşkü
    s = S(); lathe(s, 'aglay', (0, 0, 0), [(2.6, 0), (2.6, .22), (.05, .22)], 8); [s.tube('plaster', [(2.2 * math.cos(a), .2, 2.2 * math.sin(a)), (2.2 * math.cos(a), 2.9, 2.2 * math.sin(a))], [.12, .10], 8) for a in np.arange(0, 6.2, .785)]; lathe(s, 'plaster', (0, 2.9, 0), [(2.4, 0), (2.5, .22), (.1, .22)], 8); lathe(s, 'gloss', (0, 3.1, 0), [(2.7, 0), (1.9, .55), (.9, 1.35), (.12, 1.9), (.03, 2.5)], 8, W(c)); return s
def icare(): # velosiped icarəsi
    s = S(); B(s, 'gloss', (0, 1.25, 0), (2.4, 2.5, 1.5), col=W('1f7a5a'), sub=99); cam(s, (-.95, 1.0, .77), (.95, 1.0, .77), (.95, 2.0, .77), (-.95, 2.0, .77), .5, 2, 1, .9); B(s, 'paint', (0, 2.58, .2), (2.8, .14, 2.2), col=AG, sub=99); lov(s, 'icare', (0, 2.92, .9), 2.7, .46, 0)
    for i in range(3): a = 2.3 + .8 * i; s.add(velo(), (a, 0, .1)); [s.add(teker(), (a, h[1], .1 + h[2])) for h in (U.RH, U.FH)]; s.add(pedal(), (a, U.BB[1], .1 + U.BB[2]))
    [(s.add(skuter(), (-2.0 - .6 * i, 0, .1)), s.add(skuter(True), (-2.0 - .6 * i, 0, .1)), [s.add(kicik_teker(), (-2.0 - .6 * i, U.SR, .1 + h[2])) for h in (U.SF, U.SRR)]) for i in range(3)]; return s
def fevvare(): s = S(); lathe(s, 'aglay', (0, 0, 0), [(3.4, 0), (3.4, .55), (3.1, .55), (3.1, .32), (.05, .32)], 28); lathe(s, 'water', (0, .42, 0), [(3.1, 0), (.05, .02)], 28); lathe(s, 'aglay', (0, .3, 0), [(.6, 0), (.3, 1.2), (1.5, 1.6), (1.4, 1.66), (.25, 1.55), (.18, 2.5), (.8, 2.75), (.05, 2.7)], 18); [s.tube('water', [(1.4 * math.cos(a), 1.95, 1.4 * math.sin(a)), (1.75 * math.cos(a), 2.1, 1.75 * math.sin(a)), (2.3 * math.cos(a), .5, 2.3 * math.sin(a))], [.02, .035, .05], 5) for a in np.arange(0, 6.2, .523)]; return s
def dosem(s, side, x1): seki(s, side, x1, 'aglay'); x = sorted((side * (K.R0 + .35), side * (x1 - .35))); flat(s, 'aglay', x[0], x[1], -20, 20, HP + .04, 3.) # kənardan aralı ikinci qat: bardürün kölgəsi bütün səkini qaraltmasın
def sahil(s, i): # sol: dəniz tərəfi
    sd = -1; x1 = 9.6 if i != 3 else 11.5; dosem(s, sd, x1); rih(s, sd, x1 + .1, -2.4, HP); deniz(s, sd, x1 + .4); at = lambda o, x, z, y=HP, dy=0, sc=1.: s.add(o, (-x, y, z), 90 + dy, sc)
    if i in (0, 2): [B(s, 'plaster', (-x1 + .3, HP + .45, z), (.16, .9, .16), sub=99, faces='xXzZ') for z in np.arange(-19.5, 20, 1.0)]; B(s, 'plaster', (-x1 + .3, HP + .98, 0), (.34, .16, 40), sub=10.)
    else: rail(s, (-x1 + .3, HP, 20), (-x1 + .3, HP, -20), 1.0, 34, 'e9e6dc')
    [at(palma(k + i, 5.4 + .5 * (k % 2)), 6.3, z, HP, k * 50) for k, z in enumerate((-15, -5, 5, 15))]; [at(fener(4.6, .5, True), 4.6, z, HP, 90) for z in (-10, 10)]; [at(skamya(), 8.3, z, HP, 180) for z in ((-10, 0) if i % 2 else (0, 10))]
    [s.add(bush('flower', k + i, 8, .42), (-6.3, HP, z), 0, .9) for k, z in enumerate((-12.5, -2, 8, 17.5))]
    if i == 1: # körpü və yaxtalar
        B(s, 'planks_grey', (-22, .06, -2), (25, .20, 2.6)); [s.tube('bark', [(-x, -3, -2 + z), (-x, .75, -2 + z)], .13, 6) for x in range(12, 35, 4) for z in (-1.2, 1.2)]; [s.add(qayiq(c), (-x, -1.05, z), 90 + 180 * (z > 0) * 0) for x, z, c in ((16, -7.2, 'f2efe6'), (26, -7.4, 'dfe8f0'), (20, 4.2, 'f2efe6'), (31, 4.0, '22406e'))]
    if i == 2: s.add(kosk(), (-7.0, HP, 12.0), 22); s.add(qayiq(), (-34, -1.05, -6), 20)
    if i == 3: B(s, 'planks', (-9.4, HP + .04, 0), (3.2, .08, 40), sub=6.); [s.add(P_('rocks_'), (-12.6, -.9, z), z * 40, 1.7) for z in np.arange(-18, 20, 4.5)]
def park(s, i): # sağ: park tərəfi; arxada Neftçilər prospektinin binaları
    sd = 1; dosem(s, sd, 9.0); at = lambda o, x, z, y=HP, dy=0, sc=1.: s.add(o, (x, y, z), -90 + dy, sc); g = np.random.default_rng(900 + i); flat(s, 'grass', 9.0, 44, -20, 20, HP + .02, 4.); B(s, 'beton', (9.0, HP + .05, 0), (.16, .16, 40), sub=10.)
    [at(fener(4.6, .5, True), 4.6, z, HP, 90) for z in (-10, 10)]; tr = lambda q: [at(P_('tree_' + 'abc'[k % 3]), x, z, HP, k * 70, sc) for k, (x, z, sc) in enumerate(q)]; ev = lambda *q: at(klassik(*q[:4], (1, 2), q[4]), 30, q[5], 0)
    if i != 2: [s.add(bush('flower', k + 3 * i, 9, .45), (10.0, HP, z), 0, 1.) for k, z in enumerate(np.arange(-17, 19, 5.5))]
    if i == 0: s.add(icare(), (11.4, HP, -4), -90); tr([(13, 9, 1.), (17, -14, 1.1), (15, 16, 1.)]); at(skamya(), 7.8, 6); at(skamya(), 7.8, 13); ev(24, 4, 81, ('m0', 'q', 'm3', 'm7'), 1, 0); at(palma(4), 6.2, 17); at(palma(5), 6.2, -14)
    if i == 1: s.add(fevvare(), (14, HP, 0)); flat(s, 'aglay', 9.1, 19, -5, 5, HP + .05, 3.); tr([(13, -12, 1.), (14, 12, 1.05), (21, -5, 1.2), (21, 8, 1.1)]); [at(skamya(), 9.6, z, HP + .05) for z in (-3.6, 3.6)]; ev(22, 5, 82, ('m6', 'm8', 'q', 'm1'), 2, -6); [at(palma(k), 6.2, z, HP, k * 60) for k, z in enumerate((-16, -5, 5, 16))]
    if i == 2: # Kiçik Venesiya: kanal, körpü, qayıqlar
        return
    if i == 3: # çayxana, uşaq karuseli
        flat(s, 'aglay', 9.1, 17, -16, 0, HP + .05, 3.); B(s, 'plaster', (17.5, 2.0, -8), (5, 3.8, 12), col=LS); s.add(vit2('kafe'), (14.95, HP, -8), -90); [(zont(s, x, z, W(['1f7a5a', 'd8452c'][k % 2]), 2.5, 1.3, HP + .05), masa(s, x, z, HP + .05)) for k, (x, z) in enumerate(((11, -14), (11, -10), (11, -6), (11, -2)))]
        lathe(s, 'paint', (14, HP, 9), [(3.2, 0), (3.2, .3), (.05, .3)], 20, W('c8202c')); s.tube('gold', [(14, .4, 9), (14, 4.2, 9)], .22, 10); [s.tube('gold', [(14 + 2.5 * math.cos(a), .4, 9 + 2.5 * math.sin(a)), (14 + 2.5 * math.cos(a), 3.4, 9 + 2.5 * math.sin(a))], .035, 6) for a in np.arange(0, 6.2, .785)]; [s.grid('gloss', ell((14 + 2.5 * math.cos(a), 1.3, 9 + 2.5 * math.sin(a)), (.24, .30, .24), 9, 6), col=W(['f2efe6', '7a4a2c', '3a3c40'][k % 3])) for k, a in enumerate(np.arange(0, 6.2, .785))]
        for k in range(16): a, b = k * np.pi / 8, (k + 1) * np.pi / 8; c = W('c8202c') if k % 2 == 0 else AG; P = lambda t, r, y: (14 + r * math.sin(t), HP + y, 9 + r * math.cos(t)); s.quad('paint', P(a, 3.4, 3.2), P(b, 3.4, 3.2), P(b, .05, 4.6), P(a, .05, 4.6), col=c, sub=99); s.quad('paint', P(b, 3.4, 3.19), P(a, 3.4, 3.19), P(a, .05, 4.59), P(b, .05, 4.59), col=c * .6, sub=99)
        ev(22, 4, 84, ('m4', 'q', 'm9', 'm5'), 3, 2); tr([(21, 14, 1.), (12, 17, .9)]); at(palma(2), 6.2, 4); at(palma(3), 6.2, 15)
    if i in (4, 5): # Xalça muzeyi tərəfi: geniş meydan, sərvlər
        flat(s, 'aglay', 9.1, 40, -20, 20, HP + .05, 3.); [s.add(P_('tree_c'), (x, HP, z), z * 30, .95) for x, z in (((11, -15), (11, 15)) if i == 4 else ((11, -8), (11, 8)))]; [s.add(gul(), (10.6, HP + .05, z), 90, 1.3) for z in ((-5, 5) if i == 4 else (-16, 0, 16))]; at(qulle(15, 13, [40, 54][i - 4], 91 + i), 44, -6 if i == 4 else 8, 0); [at(palma(k), 6.2, z, HP, k * 60) for k, z in enumerate((-12, 0, 12))]
    if i in (6, 7): # Yeni Bulvar: şüşə qüllələr, çəmən
        at(qulle(16, 14, [46, 34][i - 6], 95 + i), 34, -10, 0); at(qulle(14, 14, [30, 58][i - 6], 97 + i), 36, 10, 0); tr([(13, -14, .9), (15, 2, 1.), (13, 15, .9), (21, -4, 1.1)]); [at(palma(k), 6.2, z, HP, k * 60) for k, z in enumerate((-15, -5, 5, 15))]
        if i == 6: s.add(icare(), (11.4, HP, 8), -90)
        else: [(zont(s, 11.5, z, W('f3c13a'), 2.4, 1.3, HP), masa(s, 11.5, z, HP)) for z in (-8, -4)]; at(skamya(), 7.8, 8)
def vit2(k): s = S(); cam(s, (-5.4, .5, .06), (5.4, .5, .06), (5.4, 2.7, .06), (-5.4, 2.7, .06), .5, 6, 1, .9); lov(s, k, (0, 3.15, .12), 4.2, .7, 0); return s
def venesiya(s, i): # sağ tərəf: 9-20 m arası kanal
    dosem(s, 1, 8.6); rih(s, 1, 8.8, -1.2, HP); rail(s, (8.5, HP, 20), (8.5, HP, 3.2 if i == 0 else -20), 1.0, 16 if i == 0 else 34, 'e9e6dc'); 
    if i == 0: rail(s, (8.5, HP, .8), (8.5, HP, -20), 1.0, 19, 'e9e6dc')
    s.quad('water', (9.0, -.45, 20), (17, -.45, 20), (17, -.45, -20), (9.0, -.45, -20), sub=4.); rih(s, 1, 17.2, -1.2, HP); flat(s, 'grass', 17.4, 44, -20, 20, HP, 4.); flat(s, 'aglay', 17.4, 20, -20, 20, HP + .03, 3.)
    if i == 0: s.add(korpu(9.4), (13, HP - .1, 2)); s.add(gondol(), (12, -.35, -9), 4); s.add(gondol(), (14.6, -.35, 13), 170); lov(s, 'venesiya', (7.9, 2.5, 13), 2.6, .56, -72); s.tube('metal', [(7.9, 0, 12.95), (7.9, 2.3, 12.95)], .05, 6)
    else: s.add(gondol(), (11.6, -.35, 6), -6); lathe(s, 'stone', (14, -.8, -6), [(2.4, 0), (2.2, .9), (.05, 1.1)], 12); s.add(P_('tree_c'), (14, .15, -6), 0, .8); s.add(bush('flower', 3, 9, .4), (14, .2, -4.6), 0, 1.)
    for k, (z, c, r) in enumerate(((-13, 'e9b98a', 'a8452c'), (-4, 'f0e2c0', 'b0522f'), (6, 'd9907a', 'a8452c'), (15, 'e6d8a8', 'b0522f'))): # rəngli evciklər
        h = 5.2 + 1.2 * (k % 2); B(s, 'plaster', (23.5, h / 2, z), (6, h, 7.6), col=W(c) * 1.05); B(s, 'roof', (23.5, h + .14, z), (6.8, .28, 8.4), sub=9.); t = S(); [pen(t, x, y, 1.0, 1.5, 0, 2) for x in (-2.3, 0, 2.3) for y in ((.9, 3.3) if h > 6 else (1.1,))]; s.add(t, (20.5, 0, z), -90)
    [s.add(fener(4.6, .5, True), (4.6, HP, z)) for z in (-10, 10)]; [s.add(palma(k), (6.0, HP, z), k * 60) for k, z in enumerate((-15, -5, 6, 16))]; [s.add(bush('flower', k, 8, .42), (6.0, HP, z), 0, .9) for k, z in enumerate((-11, 0, 11))]
SOL = [0, 1, 2, 1, 0, 2, 3, 3]
def hisse(i):
    K.G_ = np.random.default_rng(800 + i); s = S(); sahil(s, SOL[i]); s.write(f'b{15 + i}_l', 1.3, 10); s = S(); venesiya(s, i - 2) if i in (2, 3) else park(s, {0: 0, 1: 1, 4: 4, 5: 5, 6: 6, 7: 7}[i] if i != 5 else 5); s.write(f'b{15 + i}_r', 1.3, 10)
if __name__ == '__main__':
    what, rest = sys.argv[2], sys.argv[3:]; ok = lambda n: not rest or n in rest
    if what == 'seg': [hisse(int(k)) for k in rest]
    elif what == 'minik':
        for n, f, a in (('i_velo', velo, 0), ('i_velo_t', teker, 0), ('i_velo_p', pedal, 0), ('i_skuter', skuter, 0), ('i_skuter_g', lambda: skuter(True), 0), ('i_skuter_t', kicik_teker, 0), ('v_qatar', qatar, .7)): f().write(n, a) if ok(n) else None
    elif what == 'mane':
        for n, f, a in (('v_skamya', skamya2, .4), ('v_gul', gul, .4), ('v_kafe', kafe, .5), ('v_dondurma', dondurma, 0), ('v_lent', lent, 0), ('v_isiqlar', isiqlar, 0)): f().write(n, a) if ok(n) else None
    elif what == 'yer':
        for n, f, a in (('y_tag', lambda: tag('tag'), .8), ('y_son', lambda: tag('son'), .8), ('y_parasut', parasut, 0), ('y_mirvari', mirvari, .3), ('y_xalca', xalca, 0), ('y_denizev', deniz_ev, 0), ('y_carx', carx, 0), ('y_carx_t', carx_t, 0)): f().write(n, a, 10) if ok(n) else None
