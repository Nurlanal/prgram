"""src/ + assets/ + vendor/ -> index.html (one self-contained file). Run: python3 tools/build.py
assets/private/ varsa (repoya qoyulmayan modellər), əlavə olaraq son-muqavimet.html — tam versiya — yazılır."""
import base64
import gzip
import json
import re
import subprocess
import sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
rd = lambda p: (R / p).read_text(encoding='utf8')
T85 = str.maketrans('<>&', ',:.')
def Z(i, b):
    """mətn/ikilik blok; sıxılma sərfəlidirsə, raw-deflate + base85 (data-z)"""
    b = b.encode() if isinstance(b, str) else b
    z = gzip.compress(b, 9, mtime=0)[10:-8]
    return f'<script type="text/plain" id="d-{i}" data-z="{len(b)}">{base64.b85encode(z + bytes(-len(z) % 4)).decode().translate(T85)}</script>\n'
def ZJ(i, t):
    """json: içindəki base64 massivlər əvvəlcə ikiliyə açılır (başlıq + ikilik), sonra sıxılır"""
    bl = []
    def f(m):
        b = base64.b64decode(m.group(1)); bl.append(b); return f'"\\u0001{len(bl) - 1}"'
    h = re.sub(r'"([A-Za-z0-9+/]{400,}={0,2})"', f, t).encode()
    if not bl:
        return Z(i, t)
    H = json.dumps([len(h)] + [len(b) for b in bl]).encode()
    return Z(i, H + b'\n' + h + b''.join(bl)).replace('data-z', 'data-j="1" data-z', 1)
def U32(t):
    """köhnə şeyder kompilyatoru 2^31-dən böyük sabiti oxumur: (b & 0xAAAAAAAA) >> 1 yerinə (b >> 1) & 0x55555555, nəticə eynidir"""
    t, n = re.subn(r'\( bits & 0x([89A-F][0-9A-F]{7})u \) >> (\d+)u', lambda m: f'(bits >> {m[2]}u) & 0x{int(m[1], 16) >> int(m[2]):08X}u', t)
    assert n == 4, 'three.js dəyişib: radicalInverse tapılmadı'
    return t
def ES(t):
    """köhnə Android WebView (Chrome 58+) oxuya bilsin: ?., ??=, sinif sahələri və s. köhnə sintaksisə çevrilir"""
    e = R / 'tools/compat/node_modules/.bin/esbuild'
    if not e.exists():
        sys.exit('esbuild yoxdur: npm i --prefix tools/compat')
    return subprocess.run([str(e), '--target=chrome58', '--charset=utf8', '--minify-whitespace', '--log-level=error'], input=t, capture_output=True, text=True, check=True).stdout.replace('</script', '<\\/script')
faces = ''
for w in (500, 700):
    for sub in ('latin', 'latin-ext'):
        d = base64.b64encode((R / f'assets/fonts/s-{w}-{sub}.woff2').read_bytes()).decode()
        r = 'U+0-FF,U+131,U+2000-206F,U+2190-2193' if sub == 'latin' else 'U+100-130,U+132-24F,U+259'
        faces += f"@font-face{{font-family:SMFont;font-weight:{w};src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{r}}}\n"
names = 'z0 z1 z2 z3 z4 z5 z6 zg scr crw bru murad elvin aysel hero hand'.split()
P = R / 'assets/private'
mates = 'murad elvin aysel'.split()
OLDZ = 'z0 z1 z2 z3'.split()  # köhnə yaradılmış zombilər: yerlərini hazır modellər tutur
data = ''.join(ZJ(n, rd(f'assets/characters/{n}.json')) for n in names if n not in mates)
MATE = lambda d: ''.join(ZJ(n, rd(f"assets/{d}/{n}.json" if (R / f"assets/{d}/{n}.json").exists() else f"assets/characters/{n}.json")) for n in mates)
for d, ns in (('textures', 'asph-c asph-n asph-o plast-c plast-n plast-o floor-c floor-n floor-o conc-c conc-n conc-o metl-c metl-n metl-o wood-c wood-n wood-o pave-c pave-n pave-o office-c office-e office-o'), ('models', 'zaz-c zaz-n zaz-o amb-c amb-n uaz-c uaz-n uaz-o side-c side-n side-a')):
    for n in ns.split():
        f = R / f'assets/{d}/{n}.webp'
        if f.exists():
            data += f'<script type="text/plain" id="d-{n}">data:image/webp;base64,{base64.b64encode(f.read_bytes()).decode()}</script>\n'
J = lambda i, p: ZJ(i, rd(p))
data += J('mocap', 'assets/anim/mocap.json') + J('extra', 'assets/anim/extra.json') + J('uaz', 'assets/models/uaz.json') + J('amb', 'assets/models/amb.json') + J('zaz', 'assets/models/zaz.json') + J('side', 'assets/models/side.json')
B = lambda i, p: Z(i, (R / p).read_bytes())
IM = lambda i, p: f'<script type="text/plain" data-im id="d-{i}">data:image/webp;base64,{base64.b64encode((R / p).read_bytes()).decode()}</script>\n'
# açıq lisenziyalı yeni modellər (CC BY 4.0)
data += ''.join(J(n, f'assets/models/{n}.json') for n in 'cor shvan bus hosp apt kit heli'.split())
data += ''.join(IM(n, f'assets/models/{n}.webp') for n in 'cor-c cor-o shvan-c shvan-o bus-c bus-o hosp-a hosp-b hosp-n apt-gran apt-lime apt-limen apt-pal apt-roof apt-stone kit-arch kit-fix kit-fur kit-prop kit-yard heli-c tile-c tile-n'.split())
data += J('frag', 'assets/models/frag.json') + ''.join(IM(n, f'assets/models/{n}.webp') for n in 'frag-c frag-n frag-o'.split())
data += B('m4', 'assets/models/m4a1.glb') + B('m4l', 'assets/models/m4a1_lod.glb') + B('arms', 'assets/models/fparms.glb') + B('carb', 'assets/models/carbine.glb') + B('ps', 'assets/models/pistol.glb') + B('lt', 'assets/models/r870.glb')
# açıq tərtibin keyfiyyətli zombiləri (CC BY 4.0, tools/people/store.py); şəxsi tərtib eyni adlarla öz modellərini işlədir
STZ = ''.join(J(n, f'assets/characters/{n}.json') for n in 'z7 z8 z9 za zb'.split())
TOWN = J('town', 'assets/models/town.json')
TOWN += J('icheri', 'assets/models/icheri.json') + ''.join(IM(f'ich-{a}', f'assets/models/ich-{a}.webp') for a in 'wc wn fc fn gc gn'.split())
P = R / 'assets/private'
game = '\n'.join(rd(f'src/{f}.js') for f in 'data chars world city cars vehicles details market props light audio fx gore tower actors motion hands weapons viewmodel voice arsenal perf lod batch crowd solid tps game meta forma shelter minimap navi direnis icheri town gait endless alov lobby qumbara tune cihaz bench'.split())
game = game.replace('/*VER*/', 'v' + re.search(r'versionCode="(\d+)"', rd('android/AndroidManifest.xml')).group(1))
game = ES('"use strict";\n' + game)
base = rd('src/index.src.html').replace('/*FONTS*/', faces).replace('/*THREE*/', ES(U32(rd('vendor/three.min.js')))).replace('/*COMPAT*/', rd('src/compat.js'))
PUB = ('index.html', 'direnis-play.html')  # yalnız açıq lisenziyalı modellər
PIC = lambda n: n not in PUB or n == 'direnis-play.html'  # istifadəçinin öz şəkilləri: yükləmə, menyu videosu, xəritə kartları
def write(name, extra, light):
    # yükləmə slaydşousu: assets/private/slides/*.webp (yalnız tam versiyada)
    sl = sorted((P / 'slides').glob('*.webp')) if name not in PUB else []
    if name == 'direnis-play.html':
        sl = sorted((P / 'slides').glob('*.webp'))[:1]  # mağaza: istifadəçinin yükləmə şəkli
    b64 = lambda f: 'data:image/webp;base64,' + base64.b64encode(f.read_bytes()).decode()
    li = R / 'assets/ui/load.webp'
    for n in 'lma lmb lva lvb'.split():
        extra += f'<script type="text/plain" id="d-{n}">data:image/webp;base64,{base64.b64encode((light / f"{n}.webp").read_bytes()).decode()}</script>\n'
    extra += Z('lmeta', (light / 'lmeta.json').read_text())
    d = re.sub(r'<script type="text/plain" id="d-(' + '|'.join(OLDZ) + r')"[^>]*>[^<]*</script>\n', '', data)
    h = base
    # bir şəkil varsa slaydşou yoxdur, şəkil sabit durur
    if len(sl) == 1:
        h = h.replace('--ld:url(/*LOADIMG*/);/*SLIDEV*/', f'--ld:url({b64(sl[0])});').replace('<!--SLIDES-->', '<style>#load:before{animation:none;background-position:50% 100%}</style>')
    if len(sl) > 1:
        n = len(sl)
        h = h.replace('--ld:url(/*LOADIMG*/);/*SLIDEV*/', ''.join(f'--s{i}:url({b64(f)});' for i, f in enumerate(sl)) + '--ld:var(--s1);')
        h = h.replace('<!--SLIDES-->', '<style>#load:before{display:none}#load .sl{animation-duration:%gs}@keyframes sld{0%%{opacity:0;transform:scale(1.07)}%.2f%%{opacity:1}%.2f%%{opacity:1}%.2f%%{opacity:0;transform:none}100%%{opacity:0;transform:none}}</style>' % (n * 4.5, 140 / (n * 4.5), 590 / (n * 4.5), 730 / (n * 4.5)) + ''.join(f'<i class="sl" style="background-image:var(--s{i})"></i>' for i in range(n))
            + "<script>(()=>{let k=0;try{k=+localStorage.getItem('sm-sl2')||0;localStorage.setItem('sm-sl2',(k+3)%%%d)}catch(e){}document.querySelectorAll('#load .sl').forEach((e,i)=>e.style.animationDelay=((i-k+%d)%%%d*4.5-1.4)+'s')})()</script>" % (n, n, n))
    if sl and PIC(name) and (P / 'loadmus.mp3').exists():
        h = h.replace(' · Hərəkət yazıları: mocap', ' · Yükləmə musiqisi: apalonbeats (Pixabay) · Hərəkət yazıları: mocap', 1)
        h = h.replace('<u id="ldb"></u></div></div>', '<u id="ldb"></u></div></div>\n<script type="text/plain" id="d-lmus">' + base64.b64encode((P / 'loadmus.mp3').read_bytes()).decode() + '</script><script>' + ES(rd('src/loadmus.js')) + '</script>', 1)
    if name.endswith('yoxla.html'):
        h = h.replace('/*GAME*/', '/*GAME*/\n' + ES(rd('src/demo.js'))).replace('<title>Dirəniş', '<title>Dirəniş – yoxlama')
    if name.endswith('atis.html'):
        h = h.replace('/*GAME*/', '/*GAME*/\n' + rd('src/newyear.js') + (rd('src/tree.js') if (P / 'tree.json').exists() else '') + rd('src/range.js')).replace('<title>Dirəniş', '<title>Dirəniş – atış meydanı')
    # menyu videosu ayrıca faylda qalır (HTML-in ölçü həddinə görə), yanında açılır
    if PIC(name) and (P / 'menu.webm').exists():
        h = h.replace('<!--MVID-->', f'<div id="mv" style="background-image:url({b64(P / "menu-poster.webp")})"><video id="mvid" muted loop playsinline preload="auto" disablepictureinpicture><source src="assets/private/menu.webm" type="video/webm"><source src="assets/private/menu.mp4" type="video/mp4"></video></div>', 1)
    # lobbidə xəritə şəkilləri (yalnız tam versiyada)
    if PIC(name):
        extra += ''.join(f'<script type="text/plain" id="d-mp-{f.stem}">{b64(f)}</script>\n' for f in sorted((P / 'maps').glob('*.webp')))
    if name not in PUB and (P / 'forma.json').exists():
        extra += '<script src="assets/private/forma.js"></script>\n'
    h = h.replace('/*VER*/', 'v' + re.search(r'versionCode="(\d+)"', rd('android/AndroidManifest.xml')).group(1))
    h = h.replace('<!--MVID-->', '').replace('/*SLIDEV*/', '').replace('<!--SLIDES-->', '').replace('/*LOADIMG*/', b64(li)).replace('<!--DATA-->', d + extra).replace('/*GAME*/', game)
    if name == 'direnis-play.html':
        assert '<i>Demo V1' in h; h = h.replace('<i>Demo V1', '<i>V1')
    (R / name).write_text(h, encoding='utf8')
    print(name, len(h.encode()) // 1024, 'KB')
# real səs yazıları (CC0): açıq yığımda HTML-də, şəxsi yığımda forma.js-də
SN = json.dumps({f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((R / 'assets/snd').glob('*.mp3'))})
# replikaların uzunluğu (san): səs açılmamış altyazının müddəti bilinsin
def voDur():
    import subprocess
    c = P / 'voice-dur.json'; o = json.loads(c.read_text()) if c.exists() else {}; r = {}
    for f in sorted((P / 'voice').glob('*.mp3')):
        k = f'{f.stem}|{f.stat().st_size}'
        if k not in o:
            try: o[k] = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout), 2)
            except (OSError, ValueError): continue
        r[f.stem] = o[k]
    c.write_text(json.dumps(o)); return r
# hərbi forma ayrıca faylda: assets/private/forma.js özünü <script id="d-forma"> kimi əlavə edir
if (P / 'forma.json').exists():
    m = re.match(r'<script type="text/plain" id="d-forma"([^>]*)>(.*)</script>', ZJ('forma', rd('assets/private/forma.json')), re.S)
    at = dict(re.findall(r'data-(\w+)="([^"]*)"', m[1]))
    bd = f"window.BAGD={(P / 'bags.json').read_text()};\n" if (P / 'bags.json').exists() else ''
    # dublyaj da buradadır: əsas HTML 32 MiB həddinə sığsın
    vo = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((P / 'voice').glob('*.mp3'))}
    vj = f";(()=>{{const e=document.createElement('script');e.type='text/plain';e.id='d-vo';e.dataset.d={json.dumps(json.dumps(voDur()))};e.textContent=JSON.stringify({json.dumps(vo)});document.body.append(e)}})()\n" if vo else ''
    vj += f";(()=>{{const e=document.createElement('script');e.type='text/plain';e.id='d-sn';e.textContent=JSON.stringify({SN});document.body.append(e)}})()\n"
    # şəhər mərkəzi də (əsas HTML-də yer yoxdur)
    for i, a, b in re.findall(r'<script type="text/plain"(?: data-im)? id="d-([\w-]+)"([^>]*)>([^<]*)</script>', TOWN):
        im = i not in ('town', 'icheri')
        vj += f";(()=>{{const e=document.createElement('script');e.type='text/plain';e.id='d-{i}';Object.assign(e.dataset,{json.dumps({'im': ''} if im else dict(re.findall(r'data-(\w+)="([^"]*)"', a)))});e.textContent={json.dumps(b)};document.body.append(e)}})()\n"
    (P / 'forma.js').write_text(bd + f"(()=>{{const e=document.createElement('script');e.type='text/plain';e.id='d-forma';Object.assign(e.dataset,{json.dumps(at)});e.textContent={json.dumps(m[2])};document.body.append(e)}})()\n" + vj)
# `build.py play`: Google Play yığımı — açıq versiya + layihənin öz dublyajı (Gemini ilə yaradılıb)
if 'play' in sys.argv:
    vo = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((P / 'voice').glob('*.mp3'))} if (P / 'voice').exists() else {}
    at = json.dumps(voDur()).replace('&', '&amp;').replace('"', '&quot;') if vo else ''
    write('direnis-play.html', MATE('characters') + STZ + TOWN + f'<script type="text/plain" id="d-sn">{SN}</script>\n' + (f'<script type="text/plain" id="d-vo" data-d="{at}">{json.dumps(vo)}</script>\n' if vo else ''), R / 'assets/light')
    sys.exit()
VAR = next((v for v in ('yoxla', 'atis') if v in sys.argv), None)
if not VAR:
    write('index.html', MATE('characters') + STZ + TOWN + f'<script type="text/plain" id="d-sn">{SN}</script>\n', R / 'assets/light')
if (P / 'city.json').exists():
    x = MATE('private') + J('city', 'assets/private/city.json') + (J('xtra', 'assets/private/xtra.json') if (P / 'xtra.json').exists() else '') + ''.join(f'<script type="text/plain" id="d-{n}">data:image/webp;base64,{base64.b64encode((P / f"{n}.webp").read_bytes()).decode()}</script>\n' for n in ('city-c', 'city-n', 'flora', 'atm-c', 'gun-c', 'gun-n', 'gun-o', 'rust-c', 'rust-n', 'rust-o', 'vw-c', 'vw-n', 'vw-o') if (P / f'{n}.webp').exists())
    x += ''.join(J(n, f'assets/private/{n}.json') for n in ('xtr2', 'z7', 'z8', 'z9', 'za', 'zb', 'zc', 'zd', 'ze', 'zf', 'rust', 'vw') if (P / f'{n}.json').exists())
    x += ''.join(J(n, f'assets/private/{n}.json') for n in 'zil scl gcl a200 acity cset metro metro-col zaf grz dan guns amv'.split())
    x += ''.join(IM(f.stem, f'assets/private/{f.name}') for f in sorted(P.glob('*.webp')) if re.match(r'(zil|scl|gcl|a200)-|ac-|cs-|mt-|zaf-p|grz-c|dan-c|amv-c|g-', f.name))
    x += ''.join(IM('u-' + f.stem, f'assets/private/ico/{f.name}') for f in sorted((P / 'ico').glob('*.webp')))
    x += ''.join(B(i, f'assets/private/{f}') for i, f in (('lan', 'lantern.glb'),) if (P / f).exists())
    if (P / 'flare.webp').exists():
        x += f'<script type="text/plain" id="d-flare">data:image/webp;base64,{base64.b64encode((P / "flare.webp").read_bytes()).decode()}</script>\n'
    if (P / 'zsnd').exists():
        x += '<script type="text/plain" id="d-zs">' + json.dumps({f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((P / 'zsnd').glob('*.mp3'))}) + '</script>\n'
    if (P / 'help.mp3').exists():
        x += f'<script type="text/plain" id="d-help">{base64.b64encode((P / "help.mp3").read_bytes()).decode()}</script>\n'
    if VAR == 'atis' and (P / 'tree.json').exists():
        x += J('tree', 'assets/private/tree.json')
    # `build.py yoxla`: zombisiz yoxlama demosu; `build.py atis`: atış meydanı
    write(f'son-muqavimet-{VAR}.html' if VAR else 'son-muqavimet.html', x, P / 'light' if (P / 'light/lmeta.json').exists() else R / 'assets/light')
