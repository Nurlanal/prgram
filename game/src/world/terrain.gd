class_name Terrain
extends Node3D
## Kvadrat ağac LOD relyefi; xanalar WorkerThreadPool-da yüklənir, valideyn yalnız 4 uşaq hazır olanda əvəzlənir.
class Tile:
	var l: int; var c: int; var r: int; var node: MeshInstance3D; var state := 0  # 0 boş,1 yüklənir,2 hazır
	var kids: Array = []; var used := 0; var hmin := -28.0; var hmax := 100.0; var sea := false; var mat: ShaderMaterial; var tx: Array = []; var task := -1
var store: TileStore; var ox := 0.0; var oz := 0.0      # üzən başlanğıc (dünya, z=-şimal)
var detail := 1.5; var maxl := 8
var root: Tile; var mesh: ArrayMesh; var shader: Shader; var shared := {}; var frame := 0; var jobs := 0; var ready_n := 0
var _done: Array = []; var _mx := Mutex.new(); var _sea_h: ImageTexture; var _sea_a: ImageTexture; var _sea_x: ImageTexture; var _want: Array = []; var _live := 0

func setup(st: TileStore, sh: Dictionary) -> void:
	store = st; shared = sh; shader = load("res://shaders/terrain.gdshader"); mesh = _grid()
	var im := Image.create(67, 67, false, Image.FORMAT_RGB8); im.fill(Color8(720 >> 8, 720 & 255, 0)); _sea_h = ImageTexture.create_from_image(im)
	im = Image.create(4, 4, false, Image.FORMAT_RGB8); im.fill(Color8(16, 40, 56)); _sea_a = ImageTexture.create_from_image(im); im.fill(Color8(255, 0, 0)); _sea_x = ImageTexture.create_from_image(im)
	root = _mk(0, 0, 0)

## Bitmiş tapşırıq gözlənilmirsə WorkerThreadPool onu (və xananın teksturalarını) yaddaşda saxlayır
var _tasks := {}
func _exit_tree() -> void:
	for id in _tasks: WorkerThreadPool.wait_for_task_completion(id)
	_tasks.clear()
func _grid() -> ArrayMesh:
	var N := 64; var v := PackedVector3Array(); var uv := PackedVector2Array(); var u2 := PackedVector2Array(); var ix := PackedInt32Array(); var nn := PackedVector3Array()
	for j in N+1:
		for i in N+1: v.append(Vector3(i, 0, j)/N); uv.append(Vector2(i, j)/N); u2.append(Vector2.ZERO); nn.append(Vector3.UP)
	for j in N:
		for i in N: var a := j*(N+1)+i; ix.append_array([a, a+1, a+N+1, a+1, a+N+2, a+N+1])
	var e: Array[int] = []      # ətək: kənar boyu aşağı salınmış təpələr
	for i in N: e.append(i)
	for j in N: e.append(j*(N+1)+N)
	for i in N: e.append((N+1)*(N+1)-1-i)
	for j in N: e.append((N-j)*(N+1))
	var b := v.size()
	for k in e: v.append(v[k]); uv.append(uv[k]); u2.append(Vector2(1, 0)); nn.append(Vector3.UP)
	for q in e.size(): var a := e[q]; var a2 := e[(q+1) % e.size()]; var s := b+q; var s2 := b+(q+1) % e.size(); ix.append_array([a, s, a2, a2, s, s2])
	var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = v; ar[Mesh.ARRAY_NORMAL] = nn; ar[Mesh.ARRAY_TEX_UV] = uv; ar[Mesh.ARRAY_TEX_UV2] = u2; ar[Mesh.ARRAY_INDEX] = ix
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); return m

func _mk(l: int, c: int, r: int) -> Tile: var t := Tile.new(); t.l = l; t.c = c; t.r = r; return t
func _size(l: int) -> float: return Geo.ROOT/float(1 << l)
func set_origin(x: float, z: float) -> void: ox = x; oz = z; _reorigin(root)
func _reorigin(t: Tile) -> void:
	if t.node: t.node.position = _pos(t)
	for k in t.kids: _reorigin(k)
func _pos(t: Tile) -> Vector3: var s := _size(t.l); return Vector3(-Geo.HALF+t.c*s-ox, 0, -Geo.HALF+t.r*s-oz)

func _can_split(t: Tile) -> bool:
	if t.sea or t.l >= maxl: return false
	if t.l < 3: return true
	return store.has(0, t.l+1, t.c*2, t.r*2) or store.has(5, t.l+1, t.c*2, t.r*2)

func _dist(t: Tile, p: Vector3) -> float:
	var s := _size(t.l); var o := _pos(t); return Vector3(maxf(maxf(o.x-p.x, p.x-o.x-s), 0), maxf(p.y-t.hmax, 0), maxf(maxf(o.z-p.z, p.z-o.z-s), 0)).length()

## p: kameranın səhnə koordinatı. true — bütün lazımi xanalar hazırdır
func update(p: Vector3) -> bool:
	frame += 1; _mx.lock(); var d := _done; _done = []; _mx.unlock()
	for q in d: _finish(q)
	_want.clear(); var ok := _visit(root, p, true)
	_want.sort_custom(func(a, b): return a[0] < b[0])
	for w in _want:
		if jobs >= 6: break
		var t: Tile = w[1]; t.state = 1; jobs += 1; t.task = WorkerThreadPool.add_task(_load.bind(t), false, "tile"); _tasks[t.task] = true
	return ok

func _show(t: Tile, v: bool) -> void:
	if t.node: t.node.visible = v
func _hide_all(t: Tile) -> void:
	for k in t.kids: _show(k, false); _hide_all(k)

func _visit(t: Tile, p: Vector3, _top := false) -> bool:
	t.used = frame; var dd := _dist(t, p)
	if t.state == 0: _want.append([dd/_size(t.l)*0.2+t.l*0.0, t])
	if t.state != 2: return false
	if _can_split(t) and dd < _size(t.l)*detail:
		if t.kids.is_empty(): for j in 2: for i in 2: t.kids.append(_mk(t.l+1, t.c*2+i, t.r*2+j))
		var rd := true
		for k in t.kids: 
			if k.state != 2: rd = false
		if rd:
			_show(t, false); var ok := true
			for k in t.kids: ok = _visit(k, p) and ok
			return ok
		for k in t.kids: k.used = frame; if k.state == 0: _want.append([_dist(k, p)/_size(k.l), k])
		_show(t, true); _hide_all(t); return false
	_show(t, true)
	if not t.kids.is_empty(): _hide_all(t); _prune(t)
	return true

func _prune(t: Tile) -> void:
	for k in t.kids:
		if k.state == 1 or frame-k.used < 40: return
		if not k.kids.is_empty(): _prune(k); return
	for k in t.kids:
		if k.node: k.node.queue_free(); _live -= 1
	t.kids.clear()

func _load(t: Tile) -> void:
	var res := []
	if store.has(0, t.l, t.c, t.r):
		var h := store.image(0, t.l, t.c, t.r); h.convert(Image.FORMAT_RGB8); var d := h.get_data(); var lo := 65535; var hi := 0
		for i in range(0, d.size(), 21): var q := d[i]*256+d[i+1]; lo = mini(lo, q); hi = maxi(hi, q)
		var a := store.image(1, t.l, t.c, t.r); var x := store.image(2, t.l, t.c, t.r); a.convert(Image.FORMAT_RGB8); x.convert(Image.FORMAT_RGB8); a.generate_mipmaps(); x.generate_mipmaps()
		res = [ImageTexture.create_from_image(h), ImageTexture.create_from_image(a), ImageTexture.create_from_image(x), lo*0.1-100.0, hi*0.1-100.0]
	_mx.lock(); _done.append([t, res]); _mx.unlock()

func _finish(q: Array) -> void:
	jobs -= 1; var t: Tile = q[0]; WorkerThreadPool.wait_for_task_completion(t.task); _tasks.erase(t.task); var R: Array = q[1]; t.state = 2; var s := _size(t.l); var m := ShaderMaterial.new(); m.shader = shader
	if R.is_empty(): t.sea = true; R = [_sea_h, _sea_a, _sea_x, -28.0, -28.0]
	t.hmin = R[3]; t.hmax = R[4]; m.set_shader_parameter("ht", R[0]); m.set_shader_parameter("alb", R[1]); m.set_shader_parameter("aux", R[2]); m.set_shader_parameter("size", s)
	m.set_shader_parameter("org", Vector2(fposmod(-Geo.HALF+t.c*s, 46720.0*512.0/512.0), fposmod(-Geo.HALF+t.r*s, 46720.0)))
	for k in shared: m.set_shader_parameter(k, shared[k])
	var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = m; n.position = _pos(t); n.visible = false; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.custom_aabb = AABB(Vector3(0, t.hmin-s*0.1, 0), Vector3(s, t.hmax-t.hmin+s*0.1+5, s)); add_child(n); t.node = n; t.mat = m; _live += 1
