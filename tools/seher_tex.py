"""Bakı səviyyəsinin teksturaları: asfalt, səki daşı, əhəngdaşı hörgü (ağlay), quru torpaq, beton. Prosedural.
   python seher_tex.py ../game/textures   (sonra: python pbr.py ../game)"""
import os, re, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'textures.py')).read(); exec(src[:src.index("c, h, m, d = rocks(512")])
n = 1024; Y, X = np.mgrid[0:n, 0:n] / n
# asfalt: xırda çınqıl, yamaqlar, nazik çatlar
g = nz(n, .9); g2 = nz(n, 1.8); b = fb(n, 90, 4); st = ss(.60, .78, g2); c = mix(hx('55565a'), hx('74757a'), b); c = c * (.90 + .20 * g)[..., None]; c = mix(c, hx('9a9994'), st * .28); h = .22 * g + .16 * g2
f1, f2, i = vor(n, 5, 5, 1, False, 21); wob = .05 * (fb(n, 14) - .5); cr = ss(.022, .004, np.abs(f2 - f1 + wob)) * ss(.45, .62, fb(n, 70, 3)); c = c * (1 - .55 * cr)[..., None]; h = h - .5 * cr
pt = ss(.02, .0, np.maximum(np.abs(X - .27) - .10, np.abs(Y - .33) - .055) + .008 * (fb(n, 10) - .5)); c = c * (1 - .22 * pt)[..., None]; save('road_asfalt', c, h, 2)
if 'asfalt' in sys.argv: sys.exit()
# səki: 4x4 plitə + bordür xətti
k = 4; u, v = (X * k) % 1, (Y * k) % 1; e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); t = np.random.default_rng(5).random((k, k))[(Y * k).astype(int), (X * k).astype(int)]; m = ss(.006, .03, e)
c = mix(hx('a39d92'), hx('c4bdaf'), t * .6 + .4 * fb(n, 30)) * (.86 + .22 * nz(n, 1.2))[..., None]; c = mix(hx('5e594f'), c, m); save('seki', c, m * .7 + .2 * nz(n, 1.4), 5)
# ağlay: Bakının açıq əhəngdaşı, düz yonulmuş sıralar
r = 8; row = (Y * r).astype(int); off = np.random.default_rng(8).random(r)[row]; q = 4; u = (X * q + off) % 1; idx = ((X * q + off).astype(int) % q); v = (Y * r) % 1; t = np.random.default_rng(6).random((r, q))[row, idx]; t2 = np.random.default_rng(7).random((r, q))[row, idx]
e = np.minimum(np.minimum(u, 1 - u) / q, np.minimum(v, 1 - v) / r); m = ss(.0015, .006, e + .0015 * (fb(n, 5) - .5)); por = ss(.62, .80, nz(n, 1.6)) * (.4 + .6 * fb(n, 30)); lay = nz(n, 30, 2)
c = mix(hx('c9b38c'), hx('e2d2ae'), .55 * t + .45 * lay); c = mix(c, hx('b59a74'), ss(.70, 1, t2) * .5); c = c * (.88 + .18 * fb(n, 10))[..., None]; c = c * (1 - .30 * por)[..., None]; c = mix(hx('8f7d60'), c, m); save('aglay', c, m * .7 - .35 * por + .15 * lay + .12 * t, 6)
# quru torpaq: Abşeronun boz-sarı gilli yeri, seyrək quru ot
b = fb(n, 70, 6); s = fb(n, 4, 3); c = mix(hx('a8946f'), hx('cdbb95'), b) * (.82 + .32 * s)[..., None]; f1, f2, i = vor(n, 60, 60, 1, False, 9); rr = np.random.default_rng(2).random(3600)[i]; pb = ss(.34, .20, f1 / (.3 + .9 * rr)) * (rr > .6)
c = mix(c, mix(hx('8c8473'), hx('d9d0ba'), rr), pb * .85); dry = ss(.62, .85, fb(n, 26, 4)) * (.4 + .6 * nz(n, .8, 4)); c = mix(c, hx('8d8447'), dry * .55); save('quru', c, .5 * b + .25 * s + .4 * pb + .2 * dry, 5)
# beton: qəlib izləri, ləkə, məsamə
b = fb(n, 60, 5); st = nz(n, 5, 70); por = ss(.70, .85, nz(n, 1.7)); c = mix(hx('98958d'), hx('bcb8ae'), .6 * b + .4 * st) * (.92 + .12 * nz(n, 1))[..., None]; ln = ss(.003, .0012, np.abs((Y * 2) % 1 - .5) / 2); c = c * (1 - .25 * ln - .25 * por)[..., None]; save('beton', c, .4 * b - .5 * ln - .4 * por + .1 * nz(n, 1), 4)
for k in ('road_asfalt', 'seki', 'aglay', 'quru', 'beton'):
    for q in ('', '_n'):
        t = open(f'{OUT}/planks{q}.png.import').read(); t = re.sub(r'(?s)metadata=\{.*?\n\}\n', '', t); t = re.sub(r'(?m)^(uid|path[.\w]*|dest_files)=.*\n', '', t).replace(f'planks{q}.png', f'{k}{q}.png'); f = f'{OUT}/{k}{q}.png.import'
        if not os.path.exists(f): open(f, 'w').write(t)
