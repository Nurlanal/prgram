"""Butun sesler ve musiqi riyazi sintezle yaradilir (hazir yazi istifade edilmir)."""
import sys, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
OUT = sys.argv[1]; SR = 32000; R = np.random.default_rng(4)
T = lambda d: np.arange(int(d * SR)) / SR
def env(n, a=.01, r=.05): t = np.arange(n) / SR; d = n / SR; return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def band(x, lo, hi, o=2): return sosfilt(butter(o, [lo / (SR / 2), min(hi, SR * .49) / (SR / 2)], 'band', output='sos'), x)
def low(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
def high(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def save(n, x, g=.85, st=None):
    x = np.asarray(x); x = x / (np.abs(x).max() + 1e-9) * g; ch = 1 if x.ndim == 1 else 2
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', f'{OUT}/{n}.ogg'], input=(x * 32767).astype('<i2').tobytes(), check=True)
def curve(n, pts): p = np.array(pts, float); return np.interp(np.linspace(0, 1, n), p[:, 0], p[:, 1])
def glottal(f0, jit=.01, rough=0.):
    n = len(f0); f = f0 * (1 + jit * np.interp(np.arange(n), np.arange(0, n + 400, 400), R.normal(size=len(np.arange(0, n + 400, 400))))); ph = np.cumsum(f) / SR; p = ph % 1; g = np.where(p < .6, np.sin(np.pi * p / .6) ** 2, 0); g = np.diff(g, prepend=0) * 60
    if rough: g = g * (1 - rough * (np.floor(ph) % 2))
    return g
def formant(x, F, bw=(90, 110, 160, 220), amp=(1, .7, .4, .2)):
    """F: (n,k) zamanla deyisen formantlar; blok-blok ikinci derece rezonator"""
    y = np.zeros(len(x)); B = 160
    for k in range(F.shape[1]):
        z = np.zeros(2); o = np.zeros(len(x))
        for i in range(0, len(x), B): f = F[i, k]; r = np.exp(-np.pi * bw[k] / SR); o[i:i + B], z = lfilter([1 - r], [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r], x[i:i + B], zi=z)
        y += amp[k] * o / (np.abs(o).max() + 1e-9)
    return y
V = dict(a=(780, 1250, 2550, 3500), e=(520, 1850, 2550, 3500), E=(680, 1700, 2500, 3500), i=(300, 2250, 2950, 3600), o=(500, 880, 2450, 3300), O=(430, 1500, 2300, 3300), u=(330, 800, 2300, 3300), y=(290, 2150, 2900, 3600), v=(300, 900, 2200, 3300), m=(260, 1000, 2200, 3300))
def speak(seq, pitch, vib=0, breath=.05, rough=0.):
    """seq: [(herf, muddet, guc)]"""
    n = int(sum(s[1] for s in seq) * SR); t = 0; K = []; A = []
    for c, d, a in seq: K += [(t + d * .25, *V[c]), (t + d * .75, *V[c])]; A += [(t + d * .2, a), (t + d * .8, a)]; t += d
    K = np.array(K); A = np.array([(0, 0)] + A + [(t, 0)]); x = np.arange(n) / SR; F = np.stack([np.interp(x, K[:, 0], K[:, i]) for i in range(1, 5)], -1); f0 = curve(n, pitch) * (1 + vib * np.sin(2 * np.pi * 6 * x)); g = glottal(f0, .012, rough) + R.normal(size=n) * breath
    return formant(g, F) * np.interp(x, A[:, 0], A[:, 1])
def cat(*a, gap=.03): o = []; [o.extend([q, np.zeros(int(gap * SR))]) for q in a]; return np.concatenate(o)
def miris():
    save('m_ay', speak([('a', .16, 1), ('y', .14, .7), ('a', .10, .8), ('m', .06, .5), ('a', .26, 1)], [(0, 170), (.3, 260), (.6, 230), (1, 140)]))
    save('m_vay', cat(speak([('v', .05, .4), ('a', .17, 1), ('y', .10, .6)], [(0, 180), (.5, 250), (1, 190)]), speak([('v', .05, .4), ('a', .17, 1), ('y', .10, .6)], [(0, 170), (.5, 230), (1, 170)]), speak([('v', .05, .4), ('a', .36, 1), ('y', .16, .5)], [(0, 170), (.3, 215), (1, 105)])))
    save('m_hop', cat(speak([('o', .11, 1)], [(0, 170), (1, 290)], breath=.25), np.zeros(200)))
    save('m_uf', speak([('u', .12, .8), ('o', .16, 1)], [(0, 190), (1, 105)], breath=.35))
    def ha(p, c='a', a=1): n = int(.05 * SR); h = band(R.normal(size=n), 700, 2600) * np.hanning(n) * .35 * a; return np.concatenate([h, speak([(c, .11, a)], [(0, p), (1, p * .85)], breath=.12)])
    save('m_laugh', cat(*[ha(p, 'a', a) for p, a in ((205, .8), (225, 1), (215, 1), (200, .95), (188, .85), (172, .7), (160, .5))], gap=.025)); save('m_hehe', cat(*[ha(p, 'e', a) for p, a in ((210, .8), (225, 1), (195, .8))], gap=.02))
    save('m_ey', speak([('e', .30, 1), ('y', .16, .8)], [(0, 150), (.35, 235), (1, 150)], rough=.15)); save('m_angry', cat(speak([('E', .10, .9), ('v', .04, .4), ('a', .13, 1)], [(0, 150), (1, 190)], rough=.3), speak([('u', .09, .8), ('m', .06, .5), ('a', .12, 1), ('y', .08, .7)], [(0, 200), (1, 150)], rough=.3), speak([('o', .10, 1), ('v', .04, .4), ('a', .24, 1)], [(0, 175), (.4, 215), (1, 110)], rough=.3), gap=.04))
    save('m_oy', speak([('o', .16, 1), ('y', .14, .8), ('o', .20, .9), ('y', .18, .6)], [(0, 180), (.25, 260), (.5, 170), (.75, 220), (1, 130)])); save('m_wow', speak([('o', .12, .8), ('a', .18, 1), ('o', .30, .9)], [(0, 140), (.4, 250), (1, 150)]))
def bleat(d, f, F, trem, depth=.55, j=.02): n = int(d * SR); t = T(d); f0 = curve(n, [(0, f * .9), (.15, f * 1.06), (.7, f), (1, f * .82)]) * (1 + .03 * np.sin(2 * np.pi * trem * t)); g = glottal(f0, j) + R.normal(size=n) * .12; return formant(g, np.tile(np.array(F, float), (n, 1))) * (1 - depth * (.5 + .5 * np.sin(2 * np.pi * trem * t))) * env(n, .05, .15)
def animals():
    save('qoyun', bleat(.95, 210, (620, 1650, 2500, 3400), 7.5)); save('quzu', bleat(.62, 430, (760, 1950, 2900, 3700), 9)); save('keci', bleat(.75, 300, (820, 1900, 2700, 3600), 12, .8))
    def moo(d, f): n = int(d * SR); F = np.stack([curve(n, [(0, 240), (.25, 420), (.7, 520), (1, 300)]), curve(n, [(0, 700), (.4, 850), (1, 720)]), np.full(n, 2100.), np.full(n, 3000.)], -1); return low(formant(glottal(curve(n, [(0, f * .85), (.25, f * 1.12), (.6, f * 1.05), (1, f * .7)]), .015, .12) + R.normal(size=n) * .05, F, amp=(1, .5, .12, .05)), 2200) * env(n, .14, .35)
    save('inek', moo(1.5, 128)); save('dana', moo(.95, 215))
    n = int(1.35 * SR); t = T(1.35); f0 = curve(n, [(0, 620), (.12, 980), (.5, 800), (1, 380)]) * (1 + .07 * np.sin(2 * np.pi * 13 * t)); save('at', (formant(glottal(f0, .02), np.tile([1100., 2200, 3200, 4300], (n, 1)), amp=(1, .9, .6, .4)) + .22 * band(R.normal(size=n), 900, 5000)) * (.55 + .45 * np.sin(2 * np.pi * 13 * t)) * env(n, .04, .4))
    def hee(): n = int(.32 * SR); return (formant(glottal(curve(n, [(0, 520), (.5, 760), (1, 690)]), .04, .3), np.tile([900., 1900, 2900, 3900], (n, 1))) + .4 * band(R.normal(size=n), 1200, 5000)) * env(n, .03, .06) * .8
    def haw(): n = int(.42 * SR); return formant(glottal(curve(n, [(0, 330), (.3, 290), (1, 190)]), .03, .45) + R.normal(size=n) * .15, np.tile([720., 1250, 2400, 3300], (n, 1))) * env(n, .02, .12)
    save('essek', cat(hee(), haw(), hee(), haw(), haw() * .7, gap=.03))
    def cl(f, d): n = int(d * SR); return formant(glottal(curve(n, [(0, f), (.4, f * 1.25), (1, f * .75)]), .03) + R.normal(size=n) * .2, np.tile([1000., 2100, 3100, 4200], (n, 1))) * env(n, .006, d * .6)
    save('toyuq', cat(cl(420, .07), cl(440, .07), cl(430, .06), cl(560, .30), gap=.07)); save('toyuq2', cat(*[cl(R.uniform(520, 760), R.uniform(.05, .11)) for _ in range(9)], gap=.022))
    n = int(1.75 * SR); f0 = curve(n, [(0, 520), (.08, 640), (.14, 640), (.16, 760), (.28, 780), (.31, 900), (.40, 1040), (.72, 960), (.9, 760), (1, 560)]); a = curve(n, [(0, 0), (.03, 1), (.12, .8), (.145, .1), (.17, 1), (.27, .8), (.295, .15), (.34, 1), (.8, .9), (1, 0)]); save('xoruz', formant(glottal(f0, .012) + R.normal(size=n) * .15, np.tile([1050., 2150, 3150, 4200], (n, 1)), amp=(1, .9, .6, .3)) * a)
    def bark(f, d=.16): n = int(d * SR); return (formant(glottal(curve(n, [(0, f * .8), (.25, f * 1.5), (1, f * .7)]), .05, .35) + R.normal(size=n) * .7, np.tile([680., 1350, 2500, 3500], (n, 1)), bw=(140, 180, 260, 300))) * env(n, .008, .10)
    save('it', cat(bark(230), bark(250), np.zeros(1500), bark(235, .2), gap=.10))
def fx():
    n = int(.32 * SR); t = T(.32); save('coin', (np.sin(2 * np.pi * 1318 * t) * (t < .06) + np.sin(2 * np.pi * 1760 * t) * (t >= .06) + .35 * np.sin(2 * np.pi * 3520 * t)) * np.exp(-t * 11), .5)
    t = T(.7); save('power', sum(np.sin(2 * np.pi * f * np.clip(t - i * .07, 0, 9)) * np.exp(-np.clip(t - i * .07, 0, 9) * 8) * (t > i * .07) for i, f in enumerate((587, 740, 880, 1175, 1480))), .6)
    t = T(.35); save('jump', band(R.normal(size=len(t)), 400, 2600) * np.sin(np.pi * t / .35) ** 2 * np.linspace(.4, 1, len(t)), .5); t = T(.65); save('slide', band(R.normal(size=len(t)), 500, 4200) * env(len(t), .04, .35) * (1 + .5 * low(R.normal(size=len(t)), 30) * 8), .5)
    for i in range(2): t = T(.12); save(f'step{i}', (low(R.normal(size=len(t)), 900 + 300 * i) * np.exp(-t * 55) * 3 + np.sin(2 * np.pi * (95 - 10 * i) * t) * np.exp(-t * 45) + .25 * high(R.normal(size=len(t)), 3500) * np.exp(-t * 70)), .5)
    t = T(.7); save('crash', low(R.normal(size=len(t)), 1700) * np.exp(-t * 9) * 3 + np.sin(2 * np.pi * np.cumsum(70 + 80 * np.exp(-t * 20)) / SR) * np.exp(-t * 8) * 1.4 + sum(np.sin(2 * np.pi * f * t) * np.exp(-np.clip(t - d, 0, 9) * 38) * (t > d) * .5 for f, d in ((420, .05), (560, .16), (380, .25))))
    t = T(.35); save('bonk', np.sin(2 * np.pi * np.cumsum(520 * np.exp(-t * 6) + 180) / SR) * np.exp(-t * 14)); t = T(.09); save('click', np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60) + .4 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 80), .5)
    t = T(1.8); save('over', sum(np.sin(2 * np.pi * f * np.clip(t - i * .26, 0, 9)) * np.exp(-np.clip(t - i * .26, 0, 9) * 4) * (t > i * .26) for i, f in enumerate((587, 523, 466, 392, 294))), .6); t = T(1.6); save('record', sum((np.sin(2 * np.pi * f * np.clip(t - d, 0, 9)) + .4 * np.sin(4 * np.pi * f * np.clip(t - d, 0, 9))) * np.exp(-np.clip(t - d, 0, 9) * 4.5) * (t > d) for f, d in ((587, 0), (587, .14), (587, .28), (880, .42), (784, .66), (880, .80), (1175, .94))), .6)
    t = T(1.0); save('stars', sum(np.sin(2 * np.pi * f * t) * np.exp(-((t - d) / .06) ** 2) for f, d in ((2100, .1), (2500, .3), (2200, .5), (2650, .7), (2300, .9))), .35)
def traktor():
    """dizel mühərriki: iki silindrli 'tuq-tuq' + səsboğucu rezonansı; siqnal; velosiped zəngi"""
    n = int(3.0 * SR); y = np.zeros(n + SR); f = 11.0
    for i in range(int(3.0 * f)):
        p = int((i / f + (.012 if i % 2 else 0)) * SR); q = T(.16); g = (1.0 if i % 2 == 0 else .72) * (1 + .12 * R.normal()); b = np.sin(2 * np.pi * np.cumsum(62 + 95 * np.exp(-q * 45)) / SR) * np.exp(-q * 24) + band(R.normal(size=len(q)), 180, 1500) * np.exp(-q * 42) * 1.3 + .35 * np.sin(2 * np.pi * 210 * q) * np.exp(-q * 30); y[p:p + len(q)] += b * g
    y[:SR] += y[n:]; y = y[:n]; t = np.arange(n) / SR; y += .10 * band(np.tile(R.normal(size=n // 3), 3)[:n], 700, 3200) * (1 + np.sin(2 * np.pi * f * t)); save('traktor', np.tanh(y * 1.3), .8)
    t = T(.75); h = sum(np.tanh(2.5 * np.sin(2 * np.pi * fr * t)) for fr in (311, 392)) * env(len(t), .015, .08) * np.where((t < .28) | (t > .36), 1, 0); save('siqnal', low(h, 2600), .6)
    t = T(1.0); z = np.zeros(len(t))
    for d in (0, .075, .15, .42, .495, .57): u = np.clip(t - d, 0, 9); z += (t >= d) * sum(a * np.sin(2 * np.pi * fr * u) * np.exp(-u * k) for fr, a, k in ((2350, 1, 9), (3890, .6, 13), (5600, .35, 18)))
    save('zeng', z, .5)
def goy():
    """göy gurultusu: uzaq, yuvarlanan"""
    t = T(4.2); n = R.normal(size=len(t)); y = sum(a * np.clip((t - d) * 14, 0, 1) * np.exp(-np.clip(t - d, 0, 9) * k) for d, a, k in ((0, 1, 1.5), (.35, .8, 1.3), (.9, .9, 1.1), (1.6, .5, 1.2)))
    s = band(n, 28, 170) * y * 3 + band(R.normal(size=len(t)), 150, 700) * y ** 2 * .5; save('goy', np.tanh(s / np.abs(s).max() * 1.8) * np.clip((4.2 - t) * 1.5, 0, 1), .85)
def loopify(x, f=.6): k = int(f * SR); w = np.linspace(0, 1, k)[(slice(None),) + (None,) * (x.ndim - 1)]; y = x[:-k].copy(); y[:k] = x[:k] * w ** .5 + x[-k:] * (1 - w) ** .5; return y
def beds():
    n = int(8.6 * SR); a = band(R.normal(size=(n)), 500, 9000) * .5 + low(R.normal(size=n), 500) * .8; b = band(R.normal(size=(n)), 500, 9000) * .5 + low(R.normal(size=n), 500) * .8; d = np.zeros((n, 2))
    for i in range(700): p = R.integers(0, n - 500); q = np.arange(500) / SR; d[p:p + 500, R.integers(0, 2)] += np.sin(2 * np.pi * R.uniform(1500, 4500) * q) * np.exp(-q * 260) * R.uniform(.2, 1.2)
    save('rain', loopify(np.stack([a, b], -1) * .8 + d * .6), .6)
    n = int(16.6 * SR); w = np.stack([low(R.normal(size=n), 420) * (.6 + .4 * np.sin(np.arange(n) / SR * .8 + p)) for p in (0, 1)], -1) * .5
    for i in range(34):
        p = R.uniform(0, 15.2); f = R.uniform(2600, 5200); pan = R.random(); k = R.integers(2, 7); amp = R.uniform(.05, .22)
        for j in range(k): q = T(.075); s = np.sin(2 * np.pi * np.cumsum(f * (1 + .18 * np.sin(q * 55 + j))) / SR) * np.hanning(len(q)) * amp; o = int((p + j * .11) * SR); w[o:o + len(s)] += np.stack([s * (1 - pan), s * pan], -1)
    save('amb_day', loopify(w), .55)
    n = int(12.6 * SR); t = np.arange(n) / SR; c = lambda f, r, p: np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * r * t + p) > .2) * (np.sin(2 * np.pi * .7 * t + p) > -.3) * .12; w = np.stack([c(4300, 27, 0) + c(3900, 24, 2) * .5, c(4650, 30, 1) + c(3900, 24, 2) * .5], -1); w = np.stack([low(w[:, i], 7000) for i in (0, 1)], -1) + np.stack([low(R.normal(size=n), 350) * .35] * 2, -1); save('amb_night', loopify(w), .4)
def music():
    bpm = 126; e = 60 / bpm / 2; bars = 16; n = int(bars * 6 * e * SR); N = n + 3 * SR; mixd = np.zeros((N, 2))
    A3 = 220.; sc = [0, 1.5, 3, 5, 7, 8, 10, 12, 13.5, 15, 17, 19]; fr = lambda d: A3 * 2 ** ((sc[d % 7] + 12 * (d // 7)) / 12)
    def pluck(f, d, g=.996, br=.55): p = int(SR / f); b = R.uniform(-1, 1, p); b = low(np.tile(b, 3), 5200)[p:2 * p]; m = int(d * SR); x = np.zeros(m); x[:p] = b; fr_ = SR / f - p; y = lfilter([1], np.r_[1, np.zeros(p - 1), -g * br, -g * (1 - br)], x); return y * np.exp(-np.arange(m) / SR * 2.2)
    def put(x, t, g, pan): i = int(t * SR); x = x[:N - i]; mixd[i:i + len(x), 0] += x * g * (1 - pan) ** .5; mixd[i:i + len(x), 1] += x * g * pan ** .5
    m1 = [(4, 1), (4, 1), (5, 1), (4, 1), (3, 1), (2, 1), (3, 2), (2, 1), (1, 2), (0, 1), (2, 1), (2, 1), (3, 1), (2, 1), (1, 1), (0, 1), (1, 2), (0, 1), (0, 3)]
    m2 = [(7, 2), (7, 1), (8, 1), (7, 1), (6, 1), (5, 2), (6, 1), (4, 3), (5, 1), (6, 1), (5, 1), (4, 1), (3, 1), (2, 1), (3, 2), (2, 1), (4, 3)]
    m3 = [(7, 1), (6, 1), (5, 1), (6, 1), (5, 1), (4, 1), (5, 1), (4, 1), (3, 1), (4, 1), (3, 1), (2, 1), (3, 1), (2, 1), (1, 1), (2, 1), (1, 1), (0, 1), (1, 2), (0, 1), (0, 3)]
    t = 0
    for ph, m in enumerate((m1, m2, m1, m3)):
        for d, l in m:
            f = fr(d) * 2
            put(pluck(f, .5 + l * e), t * e, .55, .40); put(pluck(f * 1.003, .4 + l * e), t * e + .012, .30, .62)
            if l >= 2: put(pluck(f, .4), t * e + e, .34, .42); put(pluck(f, .3), t * e + e * 1.5, .26, .40)
            if ph in (1, 3):  # qarmon qati
                k = int(l * e * SR * .96); q = np.arange(k) / SR; s = sum(np.sign(np.sin(2 * np.pi * f / 2 * z * q + .06 * np.sin(2 * np.pi * 5.5 * q))) * a for z, a in ((1, .5), (1.004, .4), (2, .2))); put(low(s, 2600) * env(k, .02, .04), t * e, .10, .55)
            t += l
    dum = lambda: (lambda q: np.sin(2 * np.pi * np.cumsum(78 + 60 * np.exp(-q * 30)) / SR) * np.exp(-q * 11) + .15 * low(R.normal(size=len(q)), 800) * np.exp(-q * 60))(T(.4)); tak = lambda f=1900: (lambda q: band(R.normal(size=len(q)), f * .6, f * 1.8) * np.exp(-q * 48) + .4 * np.sin(2 * np.pi * 410 * q) * np.exp(-q * 50))(T(.14))
    for b in range(bars):
        for i, (k, g) in enumerate(((1, 1.), (0, .4), (0, .75), (1, .7), (0, .85), (0, .45))): put(dum() if k else tak(), (b * 6 + i) * e, g * (.75 if k else .42), .5 if k else .68)
        if b % 4 == 3: [put(tak(2300), (b * 6 + 4 + j * .5) * e, .4, .7) for j in range(4)]
        for j, dg in enumerate((0, 0)): f = [A3 / 2, A3 / 2, fr(3) / 2, A3 / 2, A3 / 2, fr(6) / 4, fr(4) / 4, A3 / 2][b % 8]; put(pluck(f, .9, .998, .6), (b * 6 + j * 3) * e, .5, .45)
    y = mixd[:n]; tail = mixd[n:N]; y[:len(tail)] += tail; d = int(.09 * SR); y = y + .22 * np.roll(y[:, ::-1], d, 0) + .10 * np.roll(y, 2 * d, 0); save('music', np.tanh(y / np.abs(y).max() * 1.6), .8)
globals()[sys.argv[2]]()
