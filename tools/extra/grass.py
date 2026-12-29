"""Grass.blend → grass.json (4 ot yarpağının toru). python3 grass.py <Grass.blend> <çıxış> <bpy qovluğu>"""
import sys, json; sys.path.insert(0, sys.argv[3])
import bpy
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], use_scripts=False); O = {}
for i in range(1, 5):
    m = bpy.data.objects[f'grass{i}'].data; uv = m.uv_layers.active
    O[f'grass{i}'] = dict(v=[[round(c, 4) for c in v.co] for v in m.vertices], f=[list(p.vertices) for p in m.polygons], uv=[[[round(x, 4) for x in uv.data[l].uv] for l in p.loop_indices] for p in m.polygons])
json.dump(O, open(sys.argv[2], 'w'))
