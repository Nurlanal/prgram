#!/usr/bin/env python3
"""karabin.py giriş.glb çıxış.glb — animasiyalı karabindən köhnə qol meşini və teksturalarını çıxarır.
Skelet və klip qalır; hər sümüyün bağlama matrisi extras.b-yə yazılır (oyun hərəkəti yeni qollara ötürür)."""
import json, struct, sys
import numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]
sk = j['skins'][0]; a = j['accessors'][sk['inverseBindMatrices']]; v = j['bufferViews'][a['bufferView']]
M = np.frombuffer(bn, 'f4', a['count'] * 16, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4, 4).astype(float)
for i, m in zip(sk['joints'], M):
    if j['nodes'][i]['name'][:2] in ('L_', 'R_'): j['nodes'][i]['extras'] = {'b': [round(float(x), 6) for x in np.linalg.inv(m).ravel()]}
del sk['inverseBindMatrices']
for x in j['nodes']:
    if 'mesh' in x and 'skin' in x: arm = x.pop('mesh'); x.pop('skin')
def keep(L, used):  # istifadə olunmayanları atır, yeni nömrələri qaytarır
    u = sorted(used); return [L[i] for i in u], {o: k for k, o in enumerate(u)}
j['meshes'], mm = keep(j['meshes'], set(range(len(j['meshes']))) - {arm})
for x in j['nodes']:
    if 'mesh' in x: x['mesh'] = mm[x['mesh']]
pr = [p for m in j['meshes'] for p in m['primitives']]
j['materials'], m = keep(j['materials'], {p['material'] for p in pr})
for p in pr: p['material'] = m[p['material']]
def refs(o):
    if isinstance(o, dict):
        for k, x in o.items():
            if k.endswith('Texture') and isinstance(x, dict): yield x
            else: yield from refs(x)
tx = list(refs(j['materials'])) if isinstance(j['materials'], dict) else [r for q in j['materials'] for r in refs(q)]
j['textures'], m = keep(j['textures'], {t['index'] for t in tx})
for t in tx: t['index'] = m[t['index']]
src = [t['extensions']['EXT_texture_webp'] for t in j['textures']]; j['images'], m = keep(j['images'], {s['source'] for s in src})
for s in src: s['source'] = m[s['source']]
sm = [s for an in j['animations'] for s in an['samplers']]
use = {x for p in pr for x in [p['indices'], *p['attributes'].values()]} | {x for s in sm for x in (s['input'], s['output'])}
j['accessors'], m = keep(j['accessors'], use)
for p in pr: p['indices'] = m[p['indices']]; p['attributes'] = {k: m[x] for k, x in p['attributes'].items()}
for s in sm: s['input'] = m[s['input']]; s['output'] = m[s['output']]
own = j['accessors'] + j['images']; j['bufferViews'], m = keep(j['bufferViews'], {x['bufferView'] for x in own})
for x in own: x['bufferView'] = m[x['bufferView']]
out = bytearray()
for v in j['bufferViews']:
    out.extend(b'\0' * (-len(out) % 4)); o = v.get('byteOffset', 0); v['byteOffset'] = len(out); out.extend(bn[o:o + v['byteLength']])
out.extend(b'\0' * (-len(out) % 4)); j['buffers'] = [{'byteLength': len(out)}]
s = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); s += b' ' * (-len(s) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(s) + len(out)) + struct.pack('<II', len(s), 0x4e4f534a) + s + struct.pack('<II', len(out), 0x4e4942) + out)
print(len(b), '→', 28 + len(s) + len(out), 'bayt')
