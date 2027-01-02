import json,os,sys,urllib.request,concurrent.futures as cf
S=sys.argv[1]; H={'User-Agent':'asset-fetch'}
def get(u,d=None):
    for k in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()
            if d: os.makedirs(os.path.dirname(d),exist_ok=True); open(d,'wb').write(b); return d
            return b
        except Exception as e: err=e
    print('XƏTA',u,err)
M='boulder_01 namaqualand_boulder_02 namaqualand_boulder_05 rock_07 rock_09 stone_01 rock_moss_set_01 grass_medium_01 grass_bermuda_01 shrub_01 shrub_03 dead_tree_trunk dry_branches_medium_01 concrete_road_barrier wooden_military_crate old_military_crate ammo_box metal_jerrycan_green barrel_03 old_tyre vintage_radio_transceiver wooden_crate_01 old_military_compressor russian_food_cans_01 wooden_lantern_01 folding_wooden_stool tree_small_02'.split()
T='rocky_terrain_02 withered_grass brown_mud_dry rock_face_03 rocky_trail hessian_230 rusty_corrugated_iron sparse_grass dry_ground_rocks raw_plank_wall'.split()
jobs=[]
for m in M:
    f=json.loads(get(f'https://api.polyhaven.com/files/{m}')); g=f['gltf']['1k']['gltf']; d=f'{S}/ph/{m}/'
    jobs.append((g['url'],d+m+'.gltf')); jobs+= [(v['url'],d+k) for k,v in g['include'].items()]
for t in T:
    f=json.loads(get(f'https://api.polyhaven.com/files/{t}'))
    for k,n in (('Diffuse','c'),('nor_gl','n'),('arm','o')):
        if k in f: jobs.append((f[k]['1k']['jpg']['url'],f'{S}/pht/{t}-{n}.jpg'))
        else: print(t,'yoxdur',k,list(f))
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(lambda a:get(*a),jobs))
