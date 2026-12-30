"""Blender: .blend/.glb → düz torlar (dünya məkanı, y yuxarı) + bağlama pozasındakı sümüklər. python newch_bl.py <mənbə> <çıxış.npz>"""
import bpy, sys, numpy as np
f, out = sys.argv[1:3]
if f.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=f, use_scripts=False)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f) if f.endswith('.glb') else bpy.ops.import_scene.fbx(filepath=f, use_anim=False)
A = max([o for o in bpy.data.objects if o.type == 'ARMATURE'], key=lambda o: len(o.data.bones)); A.data.pose_position = 'REST'; bpy.context.view_layer.update()
nm = [b.name for b in A.data.bones]; Z = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); W = np.array(A.matrix_world)
D = dict(names=nm, J=np.array([(W @ np.array(b.matrix_local))[:3, 3] for b in A.data.bones]) @ Z.T); k = 0; info = []
for o in bpy.data.objects:
    if o.type != 'MESH' or not o.vertex_groups: continue
    me = o.data; me.calc_loop_triangles(); n = len(me.vertices); v = np.empty(n * 3); (me.shape_keys.reference_key.data if me.shape_keys else me.vertices).foreach_get('co', v); M = np.array(o.matrix_world); v = (np.c_[v.reshape(-1, 3), np.ones(n)] @ M.T)[:, :3] @ Z.T
    L = len(me.loops); vi = np.empty(L, int); me.loops.foreach_get('vertex_index', vi); N = np.empty(L * 3); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]) @ Z.T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    uv = np.empty(L * 2); me.uv_layers[0].data.foreach_get('uv', uv); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T); mt = np.empty(len(me.loop_triangles), int); me.loop_triangles.foreach_get('material_index', mt)
    w = np.zeros((n, len(nm)), np.float32); gi = [nm.index(g.name) if g.name in nm else -1 for g in o.vertex_groups]
    for x in me.vertices:
        for g in x.groups:
            if gi[g.group] >= 0: w[x.index, gi[g.group]] += g.weight
    D.update({f'v{k}': v, f'l{k}': vi, f'n{k}': N, f'u{k}': uv.reshape(-1, 2), f't{k}': T.reshape(-1, 3), f'm{k}': mt, f'w{k}': w}); info.append(o.name + '|' + '|'.join(m.name for m in me.materials)); k += 1
D['info'] = info; np.savez_compressed(out, **D); print('OK', info)
