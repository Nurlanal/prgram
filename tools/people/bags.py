"""Kürək çantaları (lisenziyası məlum olmayan modellər — yalnız assets/private): npz (P,U,N künc-künc; M material; O obyekt) → iş/<ad>.bin + iş/<ad>.png
python3 -I bags.py <mənbə qovluğu> <iş qovluğu> <qalın şrift.ttf>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S, W, F = sys.argv[1:4]
Image.MAX_IMAGE_PIXELS = None


def az(w, h):
    """Azərbaycan bayrağı (1:2): mavi, qırmızı, yaşıl; ortada ağ aypara və səkkizguşəli ulduz"""
    k = 4; w *= k; h *= k
    im = Image.new('RGB', (w, h), (0, 146, 188)); d = ImageDraw.Draw(im)
    d.rectangle((0, h / 3, w, 2 * h / 3), fill=(228, 0, 43)); d.rectangle((0, 2 * h / 3, w, h), fill=(0, 175, 65))
    cx, cy, r = w / 2 - h * .025, h / 2, h * .15
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='white'); x, q = cx + h * .03, h * .125
    d.ellipse((x - q, cy - q, x + q, cy + q), fill=(228, 0, 43))
    sx, R = cx + h * .1, h * .0833
    d.polygon([(sx + (R if i % 2 == 0 else R * .55) * np.cos(i * np.pi / 8), cy + (R if i % 2 == 0 else R * .55) * np.sin(i * np.pi / 8)) for i in range(16)], fill='white')
    return im.resize((w // k, h // k), Image.LANCZOS)


def out(n, P, U, N, im):
    np.concatenate([P.ravel(), U.ravel(), N.ravel()]).astype('<f4').tofile(f'{W}/{n}.bin'); im.save(f'{W}/{n}.png'); im.save(f'{W}/{n}.webp', quality=80, method=6)
    print(n, len(P) // 3, 'üçb.', (P.max(0) - P.min(0)).round(3), im.size)


def wrap(U):
    return U - np.repeat(np.floor(U.reshape(-1, 3, 2).mean(1)), 3, 0)


def atlas(U, M, tiles, size):
    """tiles[i]=(şəkil, x, y, w, h) — kənarlarda 2 px ehtiyat"""
    im = Image.new('RGB', size); V = np.empty_like(U)
    for i, (t, x, y, w, h) in enumerate(tiles):
        im.paste(t.convert('RGB').resize((w, h), Image.LANCZOS), (x, y)); k = np.repeat(M == i, 3); u = np.clip(U[k], 2 / w, 1 - 2 / w)
        V[k] = np.stack([(x + u[:, 0] * w) / size[0], 1 - (y + (1 - u[:, 1]) * h) / size[1]], 1)
    return V, im


ld = lambda n: (lambda z: (z['P'], z['U'], z['N'], z['M'], z['O'], list(z['names'])))(np.load(f'{S}/{n}.npz'))
op = lambda p: Image.open(f'{S}/{p}')
P, U, N, M, O, _ = ld('ruck'); out('ruck', P, U, N, op('ruck/textures/Rucksack_Bag_BaseColor.png').convert('RGB').resize((512, 512), Image.LANCZOS))
P, U, N, M, O, _ = ld('diaper'); t = lambda n: op(f'rar/textures/{n}_albedo.jpg')
V, im = atlas(U, M, [(t('baoshen'), 0, 0, 640, 640), (t('small'), 640, 0, 256, 256), (t('black'), 640, 256, 256, 256), (t('back'), 0, 640, 256, 256), (t('back1'), 256, 640, 256, 256)], (896, 896)); out('diaper', P, V, N, im)
P, U, N, M, O, names = ld('ital'); U = wrap(U)
# İtaliya bayrağı olan nişan ayrıca obyektdir (0.29×0.187): UV-si önə proyeksiya ilə yenidən qurulur, üzərinə Azərbaycan bayrağı çəkilir
o = next(o for o in np.unique(O) if np.allclose(np.ptp(P[np.repeat(O == o, 3)], 0)[:2], (.29, .187), atol=.004)); fl = np.repeat(O == o, 3); a = P[fl].min(0); e = np.ptp(P[fl], 0)
U[fl] = (P[fl][:, :2] - a[:2]) / e[:2]; M = np.where(O == o, 2, M); print('nişan', o, fl.sum() // 3)
w, h = 384, 248; T = Image.new('RGB', (w, h), (22, 23, 24)); d = ImageDraw.Draw(T); d.rounded_rectangle((5, 5, w - 6, h - 6), 20, outline=(70, 72, 74), width=3)
g = az(344, 172); T.paste(g, (20, 58)); d.text((w / 2, 34), 'AZƏRBAYCAN', font=ImageFont.truetype(F, 36), fill=(235, 235, 235), anchor='mm')
g = lambda n: Image.eval(op(f'ital/0/{n}_baseColor.jpg').convert('RGB'), lambda v: min(255, int(v * 1.3)))
V, im = atlas(U, M, [(g(names[0]), 512, 0, 512, 512), (g(names[1]), 0, 0, 512, 512), (T, 0, 512, w, h)], (1024, 768)); out('ital', P, V, N, im)
