"""Bulvar səviyyəsinin lövhələri -> textures/bulvar.png, tools/bulvar.json.   python bulvar_atlas.py ../game"""
import sys, json, re, os
from PIL import Image, ImageDraw, ImageFont
G = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); N = 1024
F = lambda z, n='Baloo2': ImageFont.truetype(f'{G}/fonts/{n}-ExtraBold.ttf', z)
A = Image.new('RGB', (N, N), (40, 40, 44)); d = ImageDraw.Draw(A); R = {}
def put(k, x, y, w, h, bg, fg, txt, z, border=None):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=bg)
    if border: d.rounded_rectangle([x + 5, y + 5, x + w - 6, y + h - 6], 12, outline=border, width=4)
    L = txt.split('\n')
    for i, t in enumerate(L):
        q = z
        while d.textlength(t, F(q)) > w - 34: q -= 2
        d.text((x + w / 2, y + h / len(L) * (i + .5)), t, font=F(q), fill=fg, anchor='mm')
    R[k] = [(x + 2) / N, (y + 2) / N, (x + w - 2) / N, (y + h - 2) / N]
W = '#ffffff'
put('tag', 0, 0, 1024, 110, '#0f4f7a', W, 'DƏNİZKƏNARI BULVAR', 88); put('son', 0, 112, 1024, 110, '#0f4f7a', W, 'YOLUN AÇIQ OLSUN, MİRİŞ!', 80)
put('lent', 0, 224, 1024, 90, '#d8452c', W, 'BULVARDA GƏZİNTİ  ·  SKUTER  ·  SKEYT  ·  VELOSİPED', 56)
put('dondurma', 0, 316, 400, 90, '#f7d9e3', '#b0204e', 'DONDURMA', 74); put('icare', 402, 316, 622, 90, '#1f7a5a', W, 'VELOSİPED İCARƏSİ', 66)
put('venesiya', 0, 408, 512, 110, '#7a2f1c', '#ffe9c0', 'KİÇİK VENESİYA', 64, '#ffe9c0'); put('xalca', 514, 408, 510, 110, '#5a1524', '#f0cf8a', 'XALÇA MUZEYİ', 68, '#f0cf8a')
put('cay', 0, 520, 340, 84, '#1f4a3a', '#ffe2a0', 'ÇAYXANA', 62); put('qatar', 342, 520, 340, 84, '#c8202c', W, 'BULVAR QATARI', 48); put('carx', 684, 520, 340, 84, '#22406e', W, 'ŞEYTAN ÇARXI', 48)
put('kafe', 0, 606, 340, 84, '#6b3d1c', '#ffe9c0', 'SAHİL KAFESİ', 50); put('yol', 342, 606, 340, 84, '#1d4f9c', W, 'VELO YOLU', 56, W)
A.save(G + '/textures/bulvar.png', optimize=True); json.dump(R, open(H + '/bulvar.json', 'w'), ensure_ascii=False)
if not os.path.exists(G + '/textures/bulvar.png.import'):
    t = open(G + '/textures/tabela.png.import').read(); t = re.sub(r'(?m)^(uid|path[.\w]*|dest_files)=.*\n', '', re.sub(r'(?s)metadata=\{.*?\n\}\n', '', t)); open(G + '/textures/bulvar.png.import', 'w').write(t.replace('tabela.png', 'bulvar.png'))
