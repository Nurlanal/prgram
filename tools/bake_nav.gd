extends SceneTree
## godot --headless --path game -s ../tools/bake_nav.gd  → game/data/nav.res
func _initialize() -> void: _run()
func _run() -> void:
	var lay: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/layout.json")); var H := FileAccess.get_file_as_bytes("res://data/height.bin").to_float32_array(); var S: int = lay.size; var n := S + 1
	var src := NavigationMeshSourceGeometryData3D.new(); var f := PackedVector3Array()
	var P := func(i: int, j: int) -> Vector3: return Vector3(i - S * .5, H[j * n + i], j - S * .5)
	for j in range(4, 346):
		for i in range(S / 2 - 100, S / 2 + 100):
			var a: Vector3 = P.call(i, j); var b: Vector3 = P.call(i + 1, j); var c: Vector3 = P.call(i, j + 1); var d: Vector3 = P.call(i + 1, j + 1); f.append_array([a, b, c, b, d, c])
	src.add_faces(f, Transform3D()); var k := 0
	for o in lay.props:
		if o.c == "" or absf(o.p[0]) > 100: continue
		var me := mesh(o.m); var b := Basis(Vector3.UP, deg_to_rad(o.r)); if o.has("t"): b = b * Basis.from_euler(Vector3(deg_to_rad(o.t[0]), 0, deg_to_rad(o.t[1])))
		var t := Transform3D(b.scaled_local(Vector3.ONE * o.s), Vector3(o.p[0], o.p[1], o.p[2])); var fa := me.get_faces() if o.c != "box" else box(me.get_aabb()); src.add_faces(fa, t); k += 1
	var nm := NavigationMesh.new(); nm.cell_size = .3; nm.cell_height = .2; nm.agent_radius = .6; nm.agent_height = 1.8; nm.agent_max_climb = .4; nm.agent_max_slope = 44; nm.region_min_size = 60; nm.edge_max_error = 1.0; nm.edge_max_length = 9; nm.filter_ledge_spans = false; nm.filter_low_hanging_obstacles = true; nm.filter_walkable_low_height_spans = true; nm.filter_baking_aabb = AABB(Vector3(-96, -20, -182), Vector3(192, 160, 330))
	var t0 := Time.get_ticks_msec(); NavigationServer3D.bake_from_source_geometry_data(nm, src); print("nav: ", nm.get_polygon_count(), " çoxbucaqlı, ", k, " əşya, ", Time.get_ticks_msec() - t0, " ms"); ResourceSaver.save(nm, "res://data/nav.res", ResourceSaver.FLAG_COMPRESS); quit()
var c := {}
func mesh(m: String) -> Mesh:
	if not c.has(m): var s: Node3D = load("res://models/%s.glb" % m).instantiate(); c[m] = s.find_children("*", "MeshInstance3D", true, false)[0].mesh; s.free()
	return c[m]
func box(a: AABB) -> PackedVector3Array:
	var b := BoxMesh.new(); b.size = a.size; var f := b.get_faces()
	for i in f.size():
		f[i] += a.get_center()
	return f
