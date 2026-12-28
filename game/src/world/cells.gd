class_name Cells
extends Node3D
## 2560 m xanalar: real bina konturları (MultiMesh), yollar, meşə. Arxa planda qurulur.
const S := 2560.0
const W := [24.0, 15.0, 11.0, 9.0, 7.0, 6.0, 5.0, 3.0]
var store: TileStore; var ox := 0.0; var oz := 0.0; var live := {}; var jobs := 0; var _done := []; var _mx := Mutex.new()
var radius := 7000.0; var tree_r := 3000.0; var bld_max := 6000; var tree_n := 1500; var night := false
var box: ArrayMesh; var house: ArrayMesh; var quad: ArrayMesh; var tree: ArrayMesh; var m_b: ShaderMaterial; var m_r: ShaderMaterial; var m_t: ShaderMaterial; var m_l: ShaderMaterial; var m_s: ShaderMaterial; var bshadow := true
func setup(st: TileStore) -> void:
	store = st; box = _box(false); house = _box(true); tree = _tree(); quad = Quad.make()
	m_b = _mat("building", {facade="facade", facade_e="facade_e"}); m_r = _mat("road", {asphalt="asphalt"}); m_s = _mat("bshadow", {}); m_s.render_priority = -20; m_t = _mat("tree", {tex="trees"}); m_l = _mat("light", {glow="glow"}); m_l.set_shader_parameter("gain", 1.6); m_l.set_shader_parameter("street", true)
	box.surface_set_material(0, m_b); house.surface_set_material(0, m_b); tree.surface_set_material(0, m_t); quad.surface_set_material(0, m_l)
static func _mat(s: String, t: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % s)
	for k in t: m.set_shader_parameter(k, load("res://assets/tex/%s.webp" % t[k]))
	return m
class Quad:
	static func make() -> ArrayMesh:
		var a := []; a.resize(Mesh.ARRAY_MAX); a[0] = PackedVector3Array([Vector3(-1, -1, 0), Vector3(1, -1, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)]); a[Mesh.ARRAY_TEX_UV] = PackedVector2Array([Vector2(0, 1), Vector2(1, 1), Vector2(1, 0), Vector2(0, 0)]); a[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
func _face(st: SurfaceTool, p: Array, n: Vector3) -> void:
	for i in ([0, 1, 2] if p.size() == 3 else [0, 1, 2, 0, 2, 3]): st.set_normal(n); st.set_uv(Vector2.ZERO); st.add_vertex(p[i])
## vahid qutu (x,z ±.5; y 0..1); ev variantında iki yamaclı dam
func _box(gable: bool) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var h := 0.68 if gable else 1.0; var b := -0.25
	for q in 4:
		var R := Basis(Vector3.UP, q*PI/2); _face(st, [R*Vector3(-.5, b, .5), R*Vector3(-.5, h, .5), R*Vector3(.5, h, .5), R*Vector3(.5, b, .5)], R*Vector3(0, 0, 1))
	if gable:
		var o := 0.55; for s in [1.0, -1.0]:
			var p := [Vector3(-o, h-.03, s*o), Vector3(-o, 1, 0), Vector3(o, 1, 0), Vector3(o, h-.03, s*o)]
			if s < 0: p.reverse()
			_face(st, p, Vector3(0, .8, s*.6)); var t := [Vector3(s*.5, h, .5), Vector3(s*.5, 1, 0), Vector3(s*.5, h, -.5)]
			if s < 0: t.reverse()
			_face(st, t, Vector3(s, 0, 0))
	else: _face(st, [Vector3(-.5, 1, .5), Vector3(-.5, 1, -.5), Vector3(.5, 1, -.5), Vector3(.5, 1, .5)], Vector3.UP)
	st.index(); return st.commit()
func _tree() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for q in 3:
		var R := Basis(Vector3.UP, q*PI/3); var p := [R*Vector3(-.5, 0, 0), R*Vector3(-.5, 1, 0), R*Vector3(.5, 1, 0), R*Vector3(.5, 0, 0)]; var u := [Vector2(0, 1), Vector2(0, 0), Vector2(1, 0), Vector2(1, 1)]
		for i in [0, 1, 2, 0, 2, 3]: st.set_normal(R*Vector3(0, 0, 1)); st.set_uv(u[i]); st.add_vertex(p[i])
	st.index(); return st.commit()
func set_origin(x: float, z: float) -> void:
	ox = x; oz = z
	for k in live: if live[k].node: live[k].node.position = _pos(k)
func _pos(k: Vector2i) -> Vector3: return Vector3(-Geo.HALF+k.x*S-ox, 0, -Geo.HALF+k.y*S-oz)
func update(p: Vector3) -> bool:
	_mx.lock(); var d := _done; _done = []; _mx.unlock()
	for q in d.slice(0, 2): _finish(q)
	if d.size() > 2: _mx.lock(); _done = d.slice(2)+_done; _mx.unlock()
	var wx := p.x+ox; var wz := p.z+oz; var c := Vector2i(int((wx+Geo.HALF)/S), int((wz+Geo.HALF)/S)); var n := int(ceil(radius/S)); var want := []; var alt_ok := p.y < 7000.0
	for j in range(-n, n+1):
		for i in range(-n, n+1):
			var k := c+Vector2i(i, j); var dd := Vector2(maxf(absf(wx+Geo.HALF-(k.x+.5)*S)-S/2, 0), maxf(absf(wz+Geo.HALF-(k.y+.5)*S)-S/2, 0)).length()
			if dd < radius and alt_ok and not live.has(k) and (store.has(3, 8, k.x, k.y) or store.has(4, 8, k.x, k.y) or store.has(0, 7, k.x/2, k.y/2)): want.append([dd, k])
	want.sort_custom(func(a, b): return a[0] < b[0])
	for w in want:
		if jobs >= 3: break
		jobs += 1; live[w[1]] = {node=null, mm=[], trees=null}; _tasks[w[1]] = WorkerThreadPool.add_task(_build.bind(w[1]), false, "cell")
	for k in live.keys():
		var L: Dictionary = live[k]; if L.node == null: continue
		var dd := Vector2(maxf(absf(wx+Geo.HALF-(k.x+.5)*S)-S/2, 0), maxf(absf(wz+Geo.HALF-(k.y+.5)*S)-S/2, 0)).length()
		if dd > radius*1.15 or not alt_ok: L.node.queue_free(); live.erase(k); continue
		var f := clampf(1.15-dd/radius, 0.12, 1.0)            # məsafə ilə kiçik binaları azalt (ölçüyə görə sıralanıb)
		for m in L.mm: m.visible_instance_count = int(m.instance_count*f)
		if L.trees: L.trees.visible = dd < tree_r
		if L.get("lamps"): L.lamps.visible = night
	return want.is_empty() and jobs == 0 and _done.is_empty()

var _tasks := {}
func _exit_tree() -> void:
	for k in _tasks: WorkerThreadPool.wait_for_task_completion(_tasks[k])
	_tasks.clear()
func _build(k: Vector2i) -> void:
	var R := {k=k}; var rng := RandomNumberGenerator.new(); rng.seed = hash(k); var hx := -Geo.HALF+k.x*S; var hy := Geo.HALF-k.y*S
	var b := store.unzip(store.read(3, 8, k.x, k.y))
	if b.size() > 4:
		var n := b.decode_u32(0); var m := mini(n, bld_max); var fb := PackedFloat32Array(); var fh := PackedFloat32Array(); var o := 4
		var st := 1.0/65535.0*S; var city := hx > 168000.0 and hx < 182000.0 and hy > 15000.0 and hy < 30000.0
		for i in m:
			var L := b.decode_u16(o+(3*n+i)*2)*0.25; var Wd := b.decode_u16(o+(4*n+i)*2)*0.25; var a := b.decode_u16(o+(5*n+i)*2)*PI/256.0; var h := b.decode_u16(o+(6*n+i)*2)*0.5
			var x := b.decode_u16(o+i*2)*st; var z := b.decode_u16(o+(n+i)*2)*st; var y := b.decode_u16(o+(2*n+i)*2)*0.1-100.0; var c := cos(a); var s := sin(a); var r1 := fposmod(x*0.731+z*0.217, 1.0); var r2 := fposmod(x*0.377+z*0.913, 1.0)
			if city and Landmarks.blocked(hx+x, hy-z): continue
			if city and Vector2(hx+x-172810.0, hy-z-20450.0).length() < 330.0: h = minf(h, 7.0+r1*5.0)      # İçərişəhər: 2–4 mərtəbə
			var g := L*Wd < 420.0 and h < 8.0; var row := PackedFloat32Array([c*L, 0, s*Wd, x, 0, h*(1.35 if g else 1.0), 0, y, -s*L, 0, c*Wd, z, r1, r2, 0, 0])
			if g: fh.append_array(row)
			else: fb.append_array(row)
		R.b = _mm(box, fb); R.h = _mm(house, fh)
	_roads(k, R)
	if tree_n > 0: _trees(k, R, rng, hx, hy)
	_mx.lock(); _done.append(R); _mx.unlock()

func _mm(ms: Mesh, buf: PackedFloat32Array, col := false) -> MultiMesh:
	if buf.is_empty(): return null
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_custom_data = true; m.use_colors = col; m.mesh = ms; m.instance_count = buf.size()/(20 if col else 16); m.buffer = buf; return m

func _roads(k: Vector2i, R: Dictionary) -> void:
	var b := store.unzip(store.read(4, 8, k.x, k.y))
	if b.size() < 8: return
	var n := b.decode_u32(0); var o := 4+n*4; var v := PackedVector3Array(); var nn := PackedVector3Array(); var uv := PackedVector2Array(); var cl := PackedColorArray(); var ix := PackedInt32Array(); var lamp := PackedFloat32Array(); var x0 := -Geo.HALF+k.x*S; var y0 := Geo.HALF-k.y*S
	for i in n:
		var c := b.decode_u16(4+i*4); var m := b.decode_u16(6+i*4); var P := PackedVector2Array()
		for j in m:
			var q := Vector2(b.decode_s16(o), b.decode_s16(o+2)); o += 4
			if j > 0:
				var pv := P[-1]; var ds := pv.distance_to(q); var sg := int(ds/45.0)
				for t in range(1, sg+1): P.append(pv.lerp(q, float(t)/(sg+1)))
			P.append(q)
		if v.size() > 60000: continue
		var w: float = W[c]; var col := Color(w/40.0, 1.0 if c <= 3 else 0.0, 0, 1); var len := 0.0; var base := v.size(); var lt := 20.0
		for j in P.size():
			var a := P[maxi(j-1, 0)]; var e := P[mini(j+1, P.size()-1)]; var d := (e-a).normalized(); var s := Vector2(-d.y, d.x)*w*0.5; var p := P[j]; if j > 0: len += p.distance_to(P[j-1])
			var h := store.height(x0+p.x, y0-p.y)+0.12
			v.append(Vector3(p.x+s.x, h, p.y+s.y)); v.append(Vector3(p.x-s.x, h, p.y-s.y)); nn.append(Vector3.UP); nn.append(Vector3.UP); uv.append(Vector2(0, len)); uv.append(Vector2(1, len)); cl.append(col); cl.append(col)
			if j > 0: var q := base+j*2; ix.append_array([q-2, q-1, q, q-1, q+1, q])
			if c <= 4 and len > lt:
				lt = len+(42.0 if c > 0 else 60.0); lamp.append_array([1, 0, 0, p.x+s.x*1.1, 0, 1, 0, h+8.5, 0, 0, 1, p.y+s.y*1.1, 1.0, 0.72 if c > 1 else 0.85, 0.42 if c > 1 else 0.66, 1, 0, 0, 0.9, 0])
	if v.is_empty(): return
	var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[0] = v; ar[1] = nn; ar[Mesh.ARRAY_TEX_UV] = uv; ar[Mesh.ARRAY_COLOR] = cl; ar[Mesh.ARRAY_INDEX] = ix
	var m2 := ArrayMesh.new(); m2.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); m2.surface_set_material(0, m_r); R.road = m2; R.lamps = _mm(quad, lamp, true)

func _trees(k: Vector2i, R: Dictionary, rng: RandomNumberGenerator, hx: float, hy: float) -> void:
	var l := 8 if store.has(2, 8, k.x, k.y) else 7; var sh := 8-l; var im := store.image(2, l, k.x >> sh, k.y >> sh)
	if im == null: return
	var s := S*(1 << sh); var fx := (k.x-((k.x >> sh) << sh))*S; var fz := (k.y-((k.y >> sh) << sh))*S; var f := PackedFloat32Array(); var tries := 0
	var fs := 0.0; for q in 64: var fc := im.get_pixel(clampi(int(((q%8+.5)/8*S+fx)/s*128), 0, 127), clampi(int(((q/8+.5)/8*S+fz)/s*128), 0, 127)); fs += fc.b/64.0
	var tn := int(tree_n*(1.0+1.6*fs))      # sıx meşəli xanada daha çox
	while tries < tn*2 and f.size() < tn*16:
		tries += 1; var x := rng.randf()*S; var z := rng.randf()*S; var c := im.get_pixel(clampi(int((x+fx)/s*128), 0, 127), clampi(int((z+fz)/s*128), 0, 127))
		var pr := c.b+(0.04 if c.r < 0.3 else 0.0)+(c.g*0.24)
		if rng.randf() > pr or c.r > 0.4: continue
		if airport_zone.is_valid() and airport_zone.call(hx+x, hy-z): continue
		var alt := store.height(hx+x, hy-z); var fst := c.b; var v := 0; var h := rng.randf_range(7.0, 14.0); var w := h*rng.randf_range(.75, 1.0)
		if fst > .55 and rng.randf() < .8: v = 4 if alt < 1500.0+rng.randf()*500.0 else 5; h = rng.randf_range(12.0, 19.0); w = h*1.6      # sıx meşə: bir lövhədə ağac topası
		elif alt > 1500.0: v = 3
		elif alt < 260.0 and hx > 100000.0: v = 2 if rng.randf() < .55 else rng.randi() % 2; h *= .75; w *= .75      # Abşeron: Eldar şamı
		else: v = rng.randi() % 2
		var a := rng.randf()*PI; f.append_array([cos(a)*w, 0, sin(a)*w, x, 0, h, 0, alt-0.4, -sin(a)*w, 0, cos(a)*w, z, float(v), rng.randf(), 0, 0])
	R.t = _mm(tree, f)
func _shade(n: Node3D, mm: MultiMesh, bb: AABB) -> void:
	if not bshadow: return
	var m := MultiMeshInstance3D.new(); m.multimesh = mm; m.material_override = m_s; m.custom_aabb = bb; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(m)
var airport_zone: Callable
func _finish(R: Dictionary) -> void:
	jobs -= 1; WorkerThreadPool.wait_for_task_completion(_tasks[R.k]); _tasks.erase(R.k)
	if not live.has(R.k): return
	var L: Dictionary = live[R.k]; var n := Node3D.new(); n.position = _pos(R.k); add_child(n); L.node = n; var bb := AABB(Vector3(-200, -60, -200), Vector3(S+400, 5000, S+400))
	for q in ["b", "h"]:
		if R.get(q): var m := MultiMeshInstance3D.new(); m.multimesh = R[q]; m.custom_aabb = bb; n.add_child(m); L.mm.append(R[q]); _shade(n, R[q], bb); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if q == "b" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if R.get("road"): var m := MeshInstance3D.new(); m.mesh = R.road; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(m)
	for q in ["t", "lamps"]:
		if R.get(q): var m := MultiMeshInstance3D.new(); m.multimesh = R[q]; m.custom_aabb = bb; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.visible = q == "t"; n.add_child(m); L["trees" if q == "t" else "lamps"] = m
