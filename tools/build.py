"""src/ + assets/ + vendor/ -> index.html (one self-contained file). Run: python3 tools/build.py"""
import base64
from pathlib import Path
R = Path(__file__).resolve().parent.parent
rd = lambda p: (R / p).read_text(encoding='utf8')
faces = ''
for w in (500, 700):
    for sub in ('latin', 'latin-ext'):
        d = base64.b64encode((R / f'assets/fonts/s-{w}-{sub}.woff2').read_bytes()).decode()
        r = 'U+0-FF,U+131,U+2000-206F,U+2190-2193' if sub == 'latin' else 'U+100-130,U+132-24F,U+259'
        faces += f"@font-face{{font-family:SMFont;font-weight:{w};src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{r}}}\n"
names = 'z0 z1 z2 z3 scr crw bru murad elvin aysel arms'.split()
data = ''.join(f'<script type="application/json" id="d-{n}">{rd(f"assets/characters/{n}.json")}</script>\n' for n in names)
for d, ns in (('textures', 'asph-c asph-n asph-o plast-c plast-n plast-o floor-c floor-n floor-o pave-c pave-n pave-o office-c office-e office-o'), ('models', 'uaz-c uaz-n uaz-o'), ('light', 'lma lmb lva lvb')):
    for n in ns.split():
        f = R / f'assets/{d}/{n}.webp'
        if f.exists():
            data += f'<script type="text/plain" id="d-{n}">data:image/webp;base64,{base64.b64encode(f.read_bytes()).decode()}</script>\n'
data += f'<script type="application/json" id="d-uaz">{rd("assets/models/uaz.json")}</script>\n'
if (R / 'assets/light/lmeta.json').exists():
    data += f'<script type="application/json" id="d-lmeta">{rd("assets/light/lmeta.json")}</script>\n'
game = '\n'.join(rd(f'src/{f}.js') for f in 'chars world cars details light audio fx actors weapons game'.split())
h = rd('src/index.src.html').replace('/*FONTS*/', faces).replace('<!--DATA-->', data)
h = h.replace('/*THREE*/', rd('vendor/three.min.js').replace('</script', '<\\/script')).replace('/*GAME*/', game)
(R / 'index.html').write_text(h, encoding='utf8')
print('index.html', len(h.encode()) // 1024, 'KB')
