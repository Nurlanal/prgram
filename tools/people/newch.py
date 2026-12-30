"""İstifadəçinin modelləri → oyunun 22 sümüklü skeleti. python newch.py <iş> <zombi.npz> <zombi teksturaları> <npc.npz> <npc diffuse> <npc normal>, sonra pack.mjs
zg: "ZOMBIE 3D MODEL FREE BY Oscar Creativo" — OSCAR CREATIVO; hero: "NPC walking" — syu_hada (hər ikisi CC BY 4.0, Sketchfab)"""
import sys, re
from pathlib import Path
A_ = sys.argv[1:]; sys.argv = ['', '', '', A_[0], '']; __file__ = str(Path(__file__).resolve())
exec((Path(__file__).parent / 'conv.py').read_text().split('# ---- ana xarakter')[0].replace('from pxr import Usd,UsdGeom,UsdShade', ''))
Image.MAX_IMAGE_PIXELS = None
def bone(n):
    n = re.sub(r'_0?\d+$', '', n).split(':')[-1].lower(); s = ''
    m = re.match(r'cc_base_([lr])_(.*)', n)
    if m: s = m[1].upper(); n = m[2]
    elif n.startswith('cc_base_'): n = n[8:]
    elif re.match('left|right', n): s = 'L' if n[0] == 'l' else 'R'; n = n[4 if s == 'L' else 5:]
    if s:
        for k, b in (('shoulder', 'clavicle'), ('clavicle', 'clavicle'), ('upleg', 'upperleg01'), ('thigh', 'upperleg01'), ('upperarm', 'upperarm01'), ('forearm', 'lowerarm01'), ('elbow', 'lowerarm01'), ('arm', 'upperarm01'), ('knee', 'lowerleg01'), ('calf', 'lowerleg01'), ('leg', 'lowerleg01'), ('foot', 'foot')):
            if n.startswith(k): return f'{b}.{s}'
        if 'toe' in n: return 'toe1-1.' + s
        if n in ('ribstwist', 'breast'): return 'spine01'
        return 'head' if n == 'eye' else 'wrist.' + s
    return {'boneroot': 'root', '_rootjoint': 'root', '': 'root', 'hip': 'root', 'hips': 'root', 'pelvis': 'root', 'waist': 'spine03', 'spine': 'spine03', 'spine01': 'spine03', 'spine1': 'spine01', 'spine02': 'spine01', 'spine2': 'spine01', 'necktwist01': 'neck01', 'necktwist02': 'neck01', 'neck': 'neck01', 'jawroot': 'jaw', 'teeth02': 'jaw'}.get(n, 'jaw' if n.startswith('tongue') else 'head')
def go(nm, f, h, uvf, tex, nt, src, dark=None):
    z = np.load(f); names = [str(x) for x in z['names']]; B = [bone(n) for n in names]; J = z['J']; g = lambda b: J[B.index(b)]
    print({b: names[B.index(b)] for b in BN if b in B}); P = []
    for k, inf in enumerate(z['info']):
        mats = str(inf).split('|')[1:]; T = z[f't{k}']; u = z[f'u{k}'].copy(); keep = np.zeros(len(T), bool)
        for i, m in enumerate(mats):
            q = z[f'm{k}'] == i; c = uvf(m)
            if c is None or not q.any(): continue
            keep |= q; li = np.unique(T[q]); a = u[li] % 1.0 if u[li].max() > 1.01 else u[li]; u[li] = np.c_[(c[0] + np.clip(a[:, 0], .002, .998) * c[2]), (c[1] + (1 - np.clip(a[:, 1], .002, .998)) * c[3])]
        T = T[keep]
        if not len(T): continue
        vi = z[f'l{k}']; N = z[f'n{k}']; key = np.round(np.c_[vi, N * 12, u * 4096]).astype(int); _, ii, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); T = iv.ravel()[T]; us, T2 = np.unique(T, return_inverse=True); ii = ii[us]; w = z[f'w{k}'][vi[ii]]; w = w / (w.sum(1, keepdims=True) + 1e-9)
        P.append((z[f'v{k}'][vi[ii]].astype(float), N[ii], u[ii], T2.reshape(-1, 3), w))
    side = lambda s: {'clavicle.' + s: g('clavicle.' + s), 'upperarm01.' + s: g('upperarm01.' + s), 'lowerarm01.' + s: g('lowerarm01.' + s), 'wrist.' + s: g('wrist.' + s), 'mid.' + s: J[next(i for i, n in enumerate(names) if re.search(('_%s_mid1' % s.lower()) + '|' + ('left' if s == 'L' else 'right') + 'handmiddle1', n.lower()))], 'upperleg01.' + s: g('upperleg01.' + s), 'lowerleg01.' + s: g('lowerleg01.' + s), 'foot.' + s: g('foot.' + s), 'toe1-1.' + s: g('toe1-1.' + s)}
    hd = g('head'); JO = {'root': (g('upperleg01.L') + g('upperleg01.R')) / 2, 'spine03': g('spine03'), 'spine01': g('spine01'), 'neck01': g('neck01'), 'head': hd, 'jaw': g('jaw') if 'jaw' in B else hd, **side('L'), **side('R')}
    V = np.concatenate([p[0] for p in P]); H = np.ptp(V[:, 1]); JO['jaw'] = JO['jaw'] if 'jaw' in B else hd + np.array([0, .02, .06]) * H / 1.8
    c = JO['root'] * [1, 0, 1]; retarget(nm, None, [BI[b] for b in B], {k: v - c for k, v in JO.items()}, h / H, [(v - c, N, u, t, w) for v, N, u, t, w in P], tex, *nt)
def sheet(l, size):
    C = Image.new('RGB', size, (40, 30, 28)); [C.paste(im.convert('RGB').resize((w, h_), Image.LANCZOS), (x, y)) for im, (x, y, w, h_) in l]; return C
# ---- zombi: 4 UDIM parça bir 1024 atlasda ----
D = Path(A_[2]); cell = {'Head': (0, 0, 512, 512), 'Body': (512, 0, 512, 512), 'Arm': (0, 512, 512, 512), 'Leg': (512, 512, 448, 448), 'Teeth': (960, 512, 64, 128), 'Tongue': (960, 640, 64, 64), 'Nails': (960, 704, 64, 128), 'Eye': (960, 832, 64, 64)}
im = lambda k, s: Image.open(D / f'MODEL_BAJA_Std_Skin_Head_{k}.100{s}.jpeg')
def zt(k, sc, q):
    l = [(im(k, i + 1), cell[n]) for i, n in enumerate(('Head', 'Body', 'Arm', 'Leg', 'Nails')) if q or i < 4]
    if q: l += [(Image.open(D / 'Std_Upper_Teeth_Diffuse.jpeg'), cell['Teeth']), (Image.open(D / 'Std_Tongue_Diffuse.jpeg'), cell['Tongue']), (Image.open(D / 'eye.jpeg'), cell['Eye'])]
    C = sheet(l, (1024, 1024)) if q else Image.new('RGB', (1024, 1024), (128, 128, 255) if k == 'Normal' else (0, 170, 0))
    if not q: [C.paste(i.convert('RGB').resize(c[2:], Image.LANCZOS), c[:2]) for i, c in l]
    return C.resize((sc, sc), Image.LANCZOS)
r = zt('Roughness', 512, 0).convert('L'); orm = Image.merge('RGB', [Image.new('L', r.size, 255), r, Image.new('L', r.size, 0)])
def zuv(m):
    if 'Eyelash' in m or 'Cornea' in m or 'Occl' in m or 'Tearline' in m: return None
    c = next(v for k, v in cell.items() if k.lower() in m.replace('Std_Skin_', '').lower()); return [x / 1024 for x in c]
col = zt('BaseColor', 1024, 1); col.save(W / 'zg.png')
go('zg', A_[1], 1.78, zuv, dict(tex=img(col, 80), nrm=img(flipg(zt('Normal', 512, 0)), 78), orm=img(orm, 70)), (8800, 1900), '')
# ---- ana xarakter ----
d = Image.open(A_[4]).convert('RGB').resize((1536, 1536), Image.LANCZOS); d.save(W / 'hero.png')
go('hero', A_[3], 1.80, lambda m: None if 'hair' in m else (0, 1, 1, -1), dict(tex=img(d, 84), nrm=img(flipg(Image.open(A_[5]).resize((768, 768), Image.LANCZOS)), 80)), (11000, 3000), '')
