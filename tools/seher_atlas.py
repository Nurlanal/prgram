"""Bakı səviyyəsi: lövhə atlası (uydurma mağaza adları, yol nişanları), palma yarpağı, üfüq (təpələr, şəhər silueti, gecə işıqları).
   python seher_atlas.py ../game"""
import sys, json, re, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
G = sys.argv[1]; F = lambda z, n='Nunito': ImageFont.truetype(f'{G}/fonts/{n}-ExtraBold.ttf', z)
A = Image.new('RGB', (1024, 1024), (40, 40, 44)); d = ImageDraw.Draw(A); R = {}
def put(k, x, y, w, h, bg, fg, txt, z, border=None, n='Nunito'):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=bg)
    if border: d.rounded_rectangle([x + 5, y + 5, x + w - 6, y + h - 6], 12, outline=border, width=4)
    L = txt.split('\n'); th = h / len(L)
    for i, t in enumerate(L):
        q = z
        while d.textlength(t, F(q, n)) > w - 34: q -= 2
        d.text((x + w / 2, y + th * (i + .5)), t, font=F(q, n), fill=fg, anchor='mm')
    R[k] = [(x + 2) / 1024, (y + 2) / 1024, (x + w - 2) / 1024, (y + h - 2) / 1024]
BL = '#1d4f9c'; WH = '#f4f6f8'
put('baki', 0, 0, 512, 200, BL, WH, 'BAKI\nMərkəz  15 km', 74, WH); put('dairə', 512, 0, 512, 200, BL, WH, 'LÖKBATAN DAİRƏSİ\nƏlət         Bakı', 60, WH)
for i, (k, t) in enumerate((('salyan', 'SALYAN ŞOSESİ'), ('six', 'ŞIX ÇİMƏRLİYİ'), ('bayil', 'BAYIL'), ('neft', 'NEFTÇİLƏR PROSPEKTİ'))): put(k, 256 * i, 200, 256, 100, BL, WH, t.replace(' ', '\n', 1), 33, WH)
put('may', 0, 300, 512, 100, '#7a1420', '#ffffff', '28 MAY', 84); put('metro', 512, 300, 128, 128, '#c8202c', '#ffffff', 'M', 118, None, 'Baloo2'); put('kuce', 640, 300, 384, 100, BL, WH, '28 MAY KÜÇƏSİ', 50, WH)
put('temir', 0, 400, 512, 110, '#f0a818', '#1c1a18', 'TƏMİR İŞLƏRİ', 78, '#1c1a18'); put('marş', 640, 400, 192, 60, '#141414', '#ffb52a', '28 May', 44); put('mars2', 832, 400, 192, 60, '#f3f3ee', '#b01824', 'Bakı – 28 May', 30)
put('taksi', 640, 460, 192, 50, '#f5d020', '#1a1a1a', 'TAKSİ', 42); put('yem', 832, 460, 192, 50, '#1e7a48', '#ffffff', 'ÇATDIRILMA', 30)
SH = [('Çörək evi', '#6b3d1c', '#ffe9c0'), ('Dönər 28', '#b5281e', '#fff3da'), ('Aptek', '#0f7a4c', '#ffffff'), ('Xalça dünyası', '#5a1524', '#f0cf8a'), ('Çayxana', '#1f4a3a', '#ffe2a0'), ('Kitab evi', '#22406e', '#ffffff'), ('Qənnadı', '#c25a86', '#fff6ee'), ('Zərgər', '#1c1a22', '#e6bd5c'), ('Ayaqqabı', '#3c3a3a', '#ffffff'), ('Gül dükanı', '#3d7a3a', '#ffe8f0'), ('Meyvə-tərəvəz', '#d06a1a', '#ffffff'), ('Dərzi Əli', '#4a2f5c', '#f3e6ff')]
for i, (t, b, f) in enumerate(SH): put('m%d' % i, 512 * (i % 2), 512 + 64 * (i // 2), 512, 62, b, f, t, 46, None, 'Baloo2' if i % 3 else 'Nunito')
put('banner', 0, 896, 1024, 64, '#c8202c', '#ffffff', 'BAKIYA XOŞ GƏLMİŞSİNİZ!', 52, None, 'Baloo2'); put('finis', 0, 960, 700, 64, '#ffffff', '#c8202c', 'FİNİŞ  ·  28 MAY', 52, None, 'Baloo2'); put('yanacaq', 700, 960, 324, 64, '#0f6a8a', '#ffffff', 'YANACAQ', 48)
def ox(x, y, a): # yol nişanının oxu
    c, n = np.cos(np.radians(a)), np.sin(np.radians(a)); d.polygon([(x + 1.0 * (u * c - v * n), y + 1.0 * (u * n + v * c)) for u, v in ((30, 0), (4, -26), (4, -9), (-30, -9), (-30, 9), (4, 9), (4, 26))], fill=WH)
ox(400, 52, -90); ox(560, 150, 180); ox(958, 150, -90)
A.save(G + '/textures/tabela.png', optimize=True); json.dump(R, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tabela.json'), 'w'), ensure_ascii=False)
# palma yarpağı: orta damar + sallanan dilimlər
g = np.random.default_rng(4); P = Image.new('RGBA', (1024, 256), (70, 96, 40, 0)); q = ImageDraw.Draw(P)
for i in range(150):
    x = 20 + i * 6.5; k = min(1, x / 160) * min(1, (1024 - x) / 260 + .12); L = 118 * k * g.uniform(.86, 1.05)
    for s in (-1, 1): c = tuple(int(v * g.uniform(.72, 1.12)) for v in (92, 124, 52)); y = 128 + s * 2; e = (x + 52 + 26 * k, 128 + s * L); q.polygon([(x - 4, y), (x + 5, y), (e[0], e[1]), (e[0] - 5, e[1])], fill=c + (255,))
q.line([(0, 128), (1010, 128)], fill=(150, 140, 84, 255), width=7); P.save(G + '/textures/palma.png')
# üfüq: üst yarı – quru təpələr + dənizdə estakada; alt yarı – şəhər silueti. RGB rəng, A örtük; gecə işıqları ayrıca *_g
W, H = 2048, 256; O = np.zeros((H * 2, W, 4)); N = np.zeros((H * 2, W, 3)); X = np.arange(W); az = (X / W - .5) * 180 # solda mənfi
def fb(s, f): r = np.random.default_rng(s); return sum(np.interp(X * f * 2 ** o / W, np.arange(f * 2 ** o + 1), r.random(f * 2 ** o + 1)) * .5 ** o for o in range(5)) / 1.94
Y = np.arange(H)[::-1][:, None] / H # 0 üfüq, 1 yuxarı
lf = np.clip((22 - az) / 45, 0, 1)
def layer(T, h, col, var): m = Y < h[None]; c = np.array(col) * (1 + var * (fb(9, 40)[None, :, None] - .5)) * (.82 + .3 * np.clip(Y / np.maximum(h, .02), 0, 1))[..., None]; O[T:T + H][m] = np.concatenate([c, np.ones(c.shape[:2] + (1,))], -1)[m]
layer(0, (.10 + .55 * fb(1, 7)) * lf, (.60, .56, .50), .5); layer(0, (.03 + .34 * fb(2, 10)) * lf ** .7, (.66, .58, .44), .6); layer(H, (.10 + .40 * fb(3, 6)) * lf, (.55, .55, .52), .4)
for dep, (cnt, hm, sh) in enumerate(((150, .42, .72), (190, .30, .60), (240, .20, .50))):
    for i in range(cnt):
        a = g.uniform(-90, 90); far = a > 28; w = int(g.uniform(8, 26) * (.45 if far else 1)); h = hm * g.uniform(.3, 1) * (.42 if far else 1) * (1.2 if g.random() < .1 else .9); x = int((a / 180 + .5) * W); y1 = H * 2; y0 = int(H * 2 - h * H); c = np.array((sh * 1.04, sh * .98, sh * .88)) * g.uniform(.82, 1.12)
        O[y0:y1, x:x + w, :3] = c; O[y0:y1, x:x + w, 3] = 1; N[y0:y1, x:x + w] = 0; O[y0:y1, x:x + max(1, w // 3), :3] = c * .78
        for yy in range(y0 + 3, y1 - 2, 5):
            for xx in range(x + 1, min(W, x + w) - 1, 3 if far else 4):
                if xx < W: O[yy:yy + 2, xx:xx + 2, :3] *= .74; 
                if xx < W and g.random() < .42: N[yy:yy + 2, xx:xx + 2] = np.array((1, .72, .36)) * g.uniform(.5, 1)
for i in range(16): # dənizdə buruqlar
    x = int((g.uniform(30, 88) / 180 + .5) * W); h = int(g.uniform(10, 26)); O[H - h:H, x:x + 2] = (.42, .42, .42, 1); O[H - 4:H - 2, x - 6:x + 8] = (.42, .42, .42, 1)
Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8)).save(G + '/textures/ufuq.png'); Image.fromarray((np.clip(N, 0, 1) * 255).astype(np.uint8)).save(G + '/textures/ufuq_g.png')
for k in ('tabela', 'palma', 'ufuq', 'ufuq_g'):
    t = open(f'{G}/textures/{"leaf" if k == "palma" else "sign"}.png.import').read(); b = 'leaf' if k == 'palma' else 'sign'; t = re.sub(r'(?s)metadata=\{.*?\n\}\n', '', t); t = re.sub(r'(?m)^(uid|path[.\w]*|dest_files)=.*\n', '', t).replace(b + '.png', k + '.png'); f = f'{G}/textures/{k}.png.import'
    if not os.path.exists(f): open(f, 'w').write(t)
