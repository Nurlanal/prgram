"""Blender: animasiya → 30 k/s sümük matrisləri. python newch_an.py <mənbə> <çıxış.npz> [hərəkətin adı]"""
import bpy,sys,re,numpy as np
from mathutils import Matrix
f,out=sys.argv[1:3]
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
if 'blend' in f[-7:]: bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if f.endswith('glb'): bpy.ops.import_scene.gltf(filepath=f)
    else: bpy.ops.import_scene.fbx(filepath=f,use_anim=True)
sc=bpy.context.scene;fps=sc.render.fps/sc.render.fps_base
print('FPS',fps)
for o in bpy.data.objects:
    print(o.type,o.name,[round(x,2) for x in o.dimensions],o.parent and o.parent.name,len(o.data.polygons) if o.type=='MESH' else '',[m and m.name for m in o.data.materials] if o.type=='MESH' else '')
for a in bpy.data.actions: print('ACT',a.name,tuple(a.frame_range))
A=max([o for o in bpy.data.objects if o.type=='ARMATURE'],key=lambda o:len(o.data.bones))
print(A.name,A.animation_data and A.animation_data.action,[b.name for b in A.data.bones])
act=A.animation_data and A.animation_data.action
if len(sys.argv)>3:
    act=bpy.data.actions[sys.argv[3]];A.animation_data.action=act
    for t in A.animation_data.nla_tracks:t.mute=True
    if act.slots:A.animation_data.action_slot=act.slots[0]
for o in bpy.data.objects:
    if o.type=='MESH':
        for m in o.modifiers: m.show_viewport=False
        if o.data.shape_keys and o.data.shape_keys.animation_data: o.data.shape_keys.animation_data_clear()
a,b=act.frame_range if act else (1,1)
N=int((b-a)/fps*30)+1; nm=[x.name for x in A.data.bones]
W=A.matrix_world
rest=np.array([W@x.matrix_local for x in A.data.bones]);R=np.empty((N,len(nm),4,4),np.float32);dg=bpy.context.evaluated_depsgraph_get()
for i in range(N):
    t=a+i*fps/30;sc.frame_set(int(t),subframe=t-int(t));w=A.matrix_world
    for k,n in enumerate(nm): R[i,k]=w@A.pose.bones[n].matrix
np.savez(out,names=nm,rest=rest,pose=R,par=[nm.index(x.parent.name) if x.parent else -1 for x in A.data.bones]);print('OK',N)
