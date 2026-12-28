"""Küçə modellərindəki lampaların yerini tapır -> models/lampalar.json (Canli oradan işıq hüzmələri düzür).   python lampalar.py ../game"""
import sys, json, struct, glob, os, numpy as np
G = sys.argv[1]; out = {}
for f in sorted(glob.glob(G + '/models/b*_[lr].glb')):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; pts = []
    for m in J['meshes']:
        for p in m['primitives']:
            if J['materials'][p['material']]['name'] != 'isiq': continue
            a = J['accessors'][p['attributes']['POSITION']]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 12); q = np.frombuffer(B[o:o + st * a['count']], np.uint8).reshape(a['count'], st)[:, :12].copy().view('<f4'); pts += q.tolist()
    C = []
    for p in map(np.array, pts):
        for c in C:
            if np.linalg.norm(c[0] / c[1] - p) < .75: c[0] += p; c[1] += 1; break
        else: C.append([p.copy(), 1])
    r = [[round(float(x), 2) for x in c[0] / c[1]] for c in C]; r = [x for x in r if 3.5 < x[1] < 9.5 and abs(x[0]) < 12]
    if r: out[os.path.basename(f)[1:-4]] = r
json.dump(out, open(G + '/models/lampalar.json', 'w')); print({k: len(v) for k, v in out.items()}, out.get('15_l'))
