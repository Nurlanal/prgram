#!/usr/bin/env python3
"""Birinci şəxs qolları: "First Person arms" (DJMaesen / bumstrum, CC BY 4.0) → oyun formatı.
qol.py mənbə.glb kamuflyaj.webp çıxış.glb [önizləmə.png]
Sümüklər oyunun adlarına keçir, qola 2 burulma sümüyü əlavə olunur, qol parçası kamuflyajla örtülür."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
b = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]
CT = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); c = NC[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', c * t.itemsize)
    return np.stack([np.frombuffer(bn, t, c, o + k * s) for k in range(a['count'])]) if s != c * t.itemsize else np.frombuffer(bn, t, c * a['count'], o).reshape(-1, c)
raw = lambda i: bn[(v := j['bufferViews'][j['images'][i]['bufferView']]).get('byteOffset', 0):][:v['byteLength']]
N = j['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
def local(x):
    if 'matrix' in x: return np.array(x['matrix'], float).reshape(4, 4).T
    m = np.eye(4); q = x.get('rotation', [0, 0, 0, 1]); X, Y, Z, W = q
    m[:3, :3] = np.array([[1-2*(Y*Y+Z*Z), 2*(X*Y-Z*W), 2*(X*Z+Y*W)], [2*(X*Y+Z*W), 1-2*(X*X+Z*Z), 2*(Y*Z-X*W)], [2*(X*Z-Y*W), 2*(Y*Z+X*W), 1-2*(X*X+Y*Y)]]) * np.array(x.get('scale', [1, 1, 1]))
    m[:3, 3] = x.get('translation', [0, 0, 0]); return m
def world(i): return (world(par[i]) if i in par else np.eye(4)) @ local(N[i])
pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']
P, Nr, UV, Jn, W, I = acc(A['POSITION']), acc(A['NORMAL']), acc(A['TEXCOORD_0']), acc(A['JOINTS_0']).astype(int), acc(A['WEIGHTS_0']).astype('f8'), acc(pr['indices']).ravel()
sk = j['skins'][0]; IB = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
name = [N[i]['name'].rsplit('_', 1)[0] for i in sk['joints']]
G = {'thumb': 1, 'point': 2, 'middle': 3, 'ring': 4, 'pink': 5}
def nn(s):
    if s[:2] not in ('L_', 'R_'): return None
    k, d = s[2:], '.' + s[0]
    if k in ('arm', 'elbow', 'wrist', 'palm'): return {'arm': 'Arm_1', 'elbow': 'Arm_2', 'wrist': 'Hand_1', 'palm': 'Hand_2'}[k] + d
    q, i = G[k[:-1]], int(k[-1]); return f'Finger_{q}_{i + (q == 1)}' + d
nm = [nn(s) for s in name]; M0 = [world(i) for i in sk['joints']]
# bağlama pozası skeletin öz pozasıdır: təpələr dünya fəzasına çevrilir
h = np.c_[P, np.ones(len(P))]; Wn = W / W.sum(1, keepdims=True)
S = np.stack([M0[k] @ IB[k] for k in range(len(nm))]); T = (S[Jn] * Wn[..., None, None]).sum(1)
pos = np.einsum('nij,nj->ni', T, h)[:, :3]; nrm = np.einsum('nij,nj->ni', T[:, :3, :3], Nr); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
B = {k: M0[i] for i, k in enumerate(nm) if k}; names = [k for k in nm if k]
for s in 'LR':
    e, w = B['Arm_2.' + s], B['Hand_1.' + s]
    for t, f in (('Twist_1.', .5), ('Twist_2.', .9)):
        m = e.copy(); m[:3, 3] = e[:3, 3] * (1 - f) + w[:3, 3] * f; B[t + s] = m; names.append(t + s)
    B['Finger_1_1.' + s] = B['Finger_1_2.' + s].copy(); names.append('Finger_1_1.' + s)
ix = {k: i for i, k in enumerate(names)}; F = np.zeros((len(P), len(names)))
side = np.where(np.abs(pos - B['Hand_1.L'][:3, 3]).sum(1) < np.abs(pos - B['Hand_1.R'][:3, 3]).sum(1), 'L', 'R')
for v in range(len(P)):
    for a, w in zip(Jn[v], Wn[v]):
        if w < 1e-5: continue
        k = nm[a] or 'Arm_1.' + side[v]; s = k[-2:]
        if k[:-2] in ('Finger_2_4', 'Finger_3_4', 'Finger_4_4', 'Finger_5_4'): k = k[:-3] + '3' + s
        if k[:-2] == 'Finger_1_5': k = 'Finger_1_4' + s
        if k[:-2] == 'Arm_2':  # burulma qol boyu bərabər paylanır, biləkdə "konfet kağızı" sıxılması olmur
            e, w_ = B['Arm_2' + s][:3, 3], B['Hand_1' + s][:3, 3]; d = w_ - e; t = np.clip((pos[v] - e) @ d / (d @ d), 0, 1)
            if t < .5: F[v, ix['Arm_2' + s]] += w * (1 - t / .5); F[v, ix['Twist_1' + s]] += w * t / .5
            else: u = min(1, (t - .5) / .4); F[v, ix['Twist_1' + s]] += w * (1 - u); F[v, ix['Twist_2' + s]] += w * u
        else: F[v, ix[k]] += w
o = np.argsort(-F, 1)[:, :4]; w4 = np.take_along_axis(F, o, 1); w4 /= w4.sum(1, keepdims=True); w8 = np.round(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
# UV adaları: qol parçası skeletdən tanınır
p = np.arange(len(P))
def find(a):
    while p[a] != a: p[a] = p[p[a]]; a = p[a]
    return a
key = {}
for v in range(len(P)): p[find(v)] = find(key.setdefault(tuple(np.round(UV[v], 5)), v))
for a, c, d in I.reshape(-1, 3): p[find(a)] = find(c); p[find(c)] = find(d)
arm = F[:, [i for k, i in ix.items() if k[:3] in ('Arm', 'Twi')]].sum(1); isl = {}
for v in range(len(P)): isl.setdefault(find(v), []).append(v)
SZ = 1024; mk = Image.new('L', (SZ, SZ)); dr = ImageDraw.Draw(mk)
for r, vs in isl.items():
    f = arm[vs].mean(); print('ada', len(vs), round(float(f), 2), np.round(UV[vs].min(0), 2), np.round(UV[vs].max(0), 2))
    if f > .8:
        q = set(vs)
        for t in I.reshape(-1, 3):
            if t[0] in q: dr.polygon([tuple(UV[k] % 1.0001 * SZ) for k in t], fill=255)
m = np.asarray(mk.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(.8)), np.float32)[..., None] / 255
C, O, R = [np.asarray(Image.open(io.BytesIO(raw(i))).convert('RGB').resize((SZ, SZ), 3), np.float32) for i in range(3)]
y, x = np.mgrid[0:SZ, 0:SZ]; nr = R / 127.5 - 1
cam = np.asarray(Image.open(sys.argv[2]).convert('RGB').resize((1024, 1024)).crop((110, 480, 836, 1010)).resize((SZ * 7 // 10, SZ * 7 // 10), 3), np.float32); H_ = len(cam)
cam = cam[(H_ - 1 - (y - .34 * SZ).astype(int)).clip(0, H_ - 1), (x + 20).clip(0, H_ - 1)]
g = cam.mean(2, keepdims=True); cam = (g + (cam - g) * .85 - 60) * .92 + 40  # tünd, solğun hərbi parça
bl = lambda a, r: np.asarray(Image.fromarray(np.clip(a * 127 + 128, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), np.float32) / 127 - 1.008
hgt = nr[..., 1] * .35 + bl(nr[..., 1], 6) * .5; fold = np.clip(1 + hgt, .55, 1.5) * (.35 + .65 * (O[..., 0] / 255) ** 1.6)
rg = np.random.default_rng(5); wv = 1 + .06 * np.sin((x + y) * 2.2) * np.sin((x - y) * 2.2) + rg.normal(0, .035, x.shape)
slv = cam * (fold * wv)[..., None] * .80 + np.clip(bl(nr[..., 1], 3) - .12, 0, 1)[..., None] * np.array([34, 31, 25])
skin = np.clip((C.max(2) - 62) / 25, 0, 1)[..., None] * (C[..., :1] > C[..., 2:] * 1.18)
gl = C * 1.25 + np.array([27, 26, 23]) * (.55 + .45 * (O[..., :1] / 255) ** 2)  # əlcək: tünd dəri, detalları itməsin
out = np.where(m > 0, 1, 0) * 0 + (C * .80 * skin + gl * (1 - skin)) * (1 - m) + slv * m
im = Image.fromarray(np.clip(out, 0, 255).astype('u1'))
rgh = O.copy(); rgh[..., 1:2] = O[..., 1:2] * (1 - m) + np.clip(O[..., 1:2] * .2 + 195, 0, 255) * m; rgh[..., 2] = 0
def wp(a, q, s): f = io.BytesIO(); a.resize((s, s), 3).save(f, 'WEBP', quality=q, method=6); return f.getvalue()
imgs = [('fa-c', wp(im, 86, 1024)), ('fa-n', wp(Image.fromarray(R.astype('u1')), 88, 1024)), ('fa-o', wp(Image.fromarray(np.clip(rgh, 0, 255).astype('u1')), 78, 512))]
buf = bytearray(); V = []; AC = []
def put(d, tgt=None): 
    buf.extend(b'\0' * (-len(buf) % 4)); V.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(d), **({'target': tgt} if tgt else {})}); buf.extend(d); return len(V) - 1
def ac(a, ct, ty, tgt=None, **k): AC.append({'bufferView': put(a.tobytes(), tgt), 'componentType': ct, 'count': len(a), 'type': ty, **k}); return len(AC) - 1
nd = [{'name': 'arms', 'mesh': 0, 'skin': 0}, {'name': '_rootJoint', 'children': []}]
for k in names: nd.append({'name': k, 'matrix': [float(v) for v in B[k].T.ravel()]}); nd[1]['children'].append(len(nd) - 1)
at = {'POSITION': ac(pos.astype('f4'), 5126, 'VEC3', 34962, min=pos.min(0).tolist(), max=pos.max(0).tolist()), 'NORMAL': ac(np.c_[np.round(nrm * 127), np.zeros(len(P))].astype('i1'), 5120, 'VEC3', 34962, normalized=True),
      'TEXCOORD_0': ac(UV.astype('f4'), 5126, 'VEC2', 34962), 'JOINTS_0': ac(o.astype('u1'), 5121, 'VEC4', 34962), 'WEIGHTS_0': ac(w8.astype('u1'), 5121, 'VEC4', 34962, normalized=True)}
V[AC[at['NORMAL']]['bufferView']]['byteStride'] = 4
g = {'asset': {**j['asset'], 'generator': 'tools/qol.py'}, 'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': nd,
     'meshes': [{'name': 'arms', 'primitives': [{'attributes': at, 'indices': ac(I.astype('u2'), 5123, 'SCALAR', 34963), 'material': 0}]}],
     'skins': [{'joints': list(range(2, len(nd))), 'inverseBindMatrices': ac(np.stack([np.linalg.inv(B[k]).T for k in names]).astype('f4').reshape(-1, 16), 5126, 'MAT4')}],
     'materials': [{'name': 'arms', 'normalTexture': {'index': 1}, 'occlusionTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}}}],
     'samplers': [{}], 'textures': [{'source': i, 'sampler': 0} for i in range(3)], 'images': [{'name': k, 'mimeType': 'image/webp', 'bufferView': put(d)} for k, d in imgs], 'accessors': AC, 'bufferViews': V}
buf.extend(b'\0' * (-len(buf) % 4)); g['buffers'] = [{'byteLength': len(buf)}]; s = json.dumps(g, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(sys.argv[3], 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(s) + len(buf)) + struct.pack('<II', len(s), 0x4e4f534a) + s + struct.pack('<II', len(buf), 0x4e4942) + buf)
print(len(P), len(I) // 3, len(names), len(s) + len(buf), [len(d) for _, d in imgs])
if len(sys.argv) > 4: im.save(sys.argv[4])
