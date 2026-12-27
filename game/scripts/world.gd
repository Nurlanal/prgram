class_name World extends Node3D
## Sonsuz kənd yolu: seqment hovuzu, gecə-gündüz, yağış, dağlar və yolun əyilməsi.
const SEG := 40.0
const TYPES := 8
var segs: Array = []           # [{z, l, r, road, type}]
var free := {}
var roads: Array[MeshInstance3D] = []
var env: Environment
var sun: DirectionalLight3D
var sky_m: ShaderMaterial
var mnt_m: ShaderMaterial
var rain_m: ShaderMaterial
var backdrop: Node3D
var mount: MeshInstance3D
var rain_node: Node3D
var next_z := 0.0
var last := -1
var ahead := 4
var bend := Vector2.ZERO
var bend_to := Vector2(0.0, -0.0006)
var bend_t := 0.0
var tod := 0.0
var wet := 0.0
var wet_to := 0.0
var night := 0.0
var flash := 0.0
var occl: Array = []
## Evlərin yeri (tərəf, x, z, en, hündürlük) – occlusion culling üçün
const HOUSES := {0: [[-1, 9.6, -11.0], [-1, 9.8, 9.5], [1, 9.8, -10.0], [1, 10.0, 10.0]], 1: [[-1, 9.8, -10.0], [-1, 10.0, 10.0], [1, 9.6, -11.0], [1, 9.8, 9.5]], 2: [[-1, 7.6, -5.5], [1, 10.0, -4.5], [1, 10.2, 11.5]], 3: [[-1, 11.0, -4.0]], 4: [[1, 11.0, -4.0]], 5: [], 6: [[-1, 10.0, -4.5], [-1, 10.2, 11.5], [1, 7.6, -5.5]], 7: []}
## vaxt: [t, səma yuxarı, üfüq, işıq rəngi, enerji, ətraf rəng, ətraf enerji, gecə, günəş yüksəkliyi, azimut]
const KEYS := [
	[0.00, "2f6fc4", "b9d8ee", "fff0d6", 1.0, "bccbe2", 0.56, 0.0, 48.0, 35.0],
	[0.30, "3672c0", "c4dcec", "ffeccb", 1.0, "bccbe2", 0.56, 0.0, 42.0, 20.0],
	[0.44, "5a68bc", "ffb070", "ff9c50", 0.90, "a89ab4", 0.50, 0.25, 11.0, -12.0],
	[0.54, "10183c", "3a4470", "94acf0", 0.30, "50629c", 0.62, 1.0, 38.0, -30.0],
	[0.80, "0c1434", "2e3c66", "94acf0", 0.30, "50629c", 0.62, 1.0, 46.0, -10.0],
	[0.90, "5574b4", "ffc79a", "ffc08a", 0.80, "a4a6c6", 0.48, 0.2, 14.0, 60.0],
	[1.00, "2f6fc4", "b9d8ee", "fff0d6", 1.0, "bccbe2", 0.56, 0.0, 48.0, 35.0]]

func _ready() -> void:
	var we := WorldEnvironment.new(); env = Environment.new(); we.environment = env; add_child(we)
	env.background_mode = Environment.BG_COLOR; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.fog_enabled = true; env.fog_mode = Environment.FOG_MODE_DEPTH; env.fog_depth_begin = 35.0; env.fog_depth_end = 190.0; env.fog_depth_curve = 1.1; env.fog_density = 0.9
	sun = DirectionalLight3D.new(); sun.shadow_enabled = true; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; sun.directional_shadow_max_distance = 42.0; sun.shadow_opacity = 0.82; sun.shadow_blur = 1.2; sun.directional_shadow_fade_start = 0.75; add_child(sun)
	backdrop = Node3D.new(); add_child(backdrop)
	var dome := MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 380.0; sp.height = 760.0; sp.radial_segments = 32; sp.rings = 16; dome.mesh = sp
	sky_m = Mats.sh("sky"); sky_m.set_shader_parameter("noise", Mats.t("noise")); sky_m.render_priority = -100; dome.material_override = sky_m; dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; dome.ignore_occlusion_culling = true; backdrop.add_child(dome)
	mount = MeshInstance3D.new(); mount.mesh = _mountains(); mnt_m = Mats.sh("mount"); mnt_m.set_shader_parameter("noise", Mats.t("noise")); mount.material_override = mnt_m; mount.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mount.ignore_occlusion_culling = true; backdrop.add_child(mount)
	rain_node = Node3D.new(); add_child(rain_node); rain_m = Mats.sh("rain")
	for i in 3:
		var c := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 2.6 + i * 3.5; cy.bottom_radius = cy.top_radius; cy.height = 13.0; cy.cap_top = false; cy.cap_bottom = false; cy.radial_segments = 20; cy.rings = 0; c.mesh = cy
		var m: ShaderMaterial = rain_m.duplicate(); m.set_shader_parameter("cells", Vector2(70.0 + i * 55.0, 4.0 + i * 1.5)); c.material_override = m; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; c.rotation_degrees = Vector3(7, i * 40.0, 0); rain_node.add_child(c)
	rain_node.visible = false
	var pm := PlaneMesh.new(); pm.size = Vector2(7.6, SEG); pm.subdivide_depth = 19; pm.subdivide_width = 2
	for i in 8:
		var r := MeshInstance3D.new(); r.mesh = pm; r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.extra_cull_margin = 14.0; add_child(r); roads.append(r); r.visible = false

func _mountains() -> ArrayMesh:
	var n := FastNoiseLite.new(); n.seed = 12; n.frequency = 0.010; n.fractal_type = FastNoiseLite.FRACTAL_RIDGED; n.fractal_octaves = 4
	var n2 := FastNoiseLite.new(); n2.seed = 5; n2.frequency = 0.012
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var A := 150; var RR := [105.0, 122.0, 140.0, 160.0, 182.0, 205.0, 228.0, 252.0, 278.0, 305.0, 335.0]
	for r in RR.size():
		for a in A + 1:
			var th := TAU * (a % A) / A; var x: float = sin(th) * RR[r]; var z: float = cos(th) * RR[r]; var k: float = float(r) / (RR.size() - 1)
			var hills := smoothstep(0.0, 0.25, k) * (13.0 + 13.0 * n2.get_noise_2d(x, z)); var pk := smoothstep(0.28, 0.80, k) * smoothstep(1.08, 0.86, k) * (22.0 + 46.0 * (n.get_noise_2d(x * 0.8, z * 0.8) * 0.5 + 0.5))
			st.add_vertex(Vector3(x, hills + pk - 5.0 - 30.0 * float(r == 0), z))
	for r in RR.size() - 1:
		for a in A:
			var i := r * (A + 1) + a; var j := i + A + 1
			for q in [i, i + 1, j, i + 1, j + 1, j]: st.add_index(q)
	st.generate_normals(); return st.commit()

func quality(q: int) -> void:
	sun.shadow_enabled = q > 0; ahead = [3, 4, 4][q]; sun.directional_shadow_max_distance = [20.0, 32.0, 44.0][q]
	RenderingServer.directional_shadow_atlas_set_size([1024, 1024, 2048][q], true)

func _seg(type: int) -> Dictionary:
	if free.has(type) and not free[type].is_empty(): return free[type].pop_back()
	var s := {type = type, node = Node3D.new(), oc = []}; add_child(s.node)
	for k in ["l", "r"]: s.node.add_child(Mats.make("s%d_%s" % [type, k]))
	for h in HOUSES[type]:
		var o := OccluderInstance3D.new(); var b := BoxOccluder3D.new(); b.size = Vector3(4.2, 2.6, 6.0); o.occluder = b; s.node.add_child(o); s.oc.append([o, Vector3(h[0] * h[1], 1.4, h[2])])
	return s

func reset() -> void:
	for s in segs: _release(s)
	segs.clear(); next_z = SEG * 0.5 + SEG * 0.25; last = -1; bend_t = 0.0; advance(0.0)

func _release(s: Dictionary) -> void:
	s.node.visible = false; s.road.visible = false
	for o in s.oc: o[0].visible = false
	if not free.has(s.type): free[s.type] = []
	free[s.type].append(s)

func advance(pz: float) -> void:
	while next_z > pz - ahead * SEG:
		var ty: int = [0, 6, 2][randi() % 3] if last == -1 else randi() % TYPES
		while ty == last: ty = randi() % TYPES
		last = ty; var s := _seg(ty); s.z = next_z; s.node.position.z = next_z; s.node.visible = true
		var r: MeshInstance3D
		for q in roads:
			if not q.visible: r = q; break
		r.visible = true; r.position = Vector3(0, 0.0, next_z); r.material_override = Mats.named("road_stone" if int(floorf(-next_z / 320.0)) % 2 == 1 else "road_dirt"); s.road = r
		for o in s.oc: o[0].visible = true
		segs.append(s); next_z -= SEG
	while segs.size() > 0 and segs[0].z - SEG * 0.5 > pz + 9.0: _release(segs.pop_front())

func tick(dt: float, pz: float, speed: float) -> void:
	bend_t -= dt * speed
	if bend_t <= 0.0: bend_t = randf_range(90.0, 190.0); bend_to = Vector2([-0.0016, -0.0009, 0.0, 0.0009, 0.0016].pick_random(), randf_range(-0.0010, -0.0002))
	bend = bend.lerp(bend_to, minf(1.0, dt * 0.35 * speed / 10.0)); mount.rotate_y(bend.x * speed * dt * 0.9)
	RenderingServer.global_shader_parameter_set("bend", bend); RenderingServer.global_shader_parameter_set("player_z", pz)
	advance(pz)
	for s in segs:
		for o in s.oc:
			var w: Vector3 = o[1]; var d := maxf(0.0, pz - (s.z + w.z)); o[0].position = w + Vector3(bend.x, bend.y, 0) * d * d

func light(dt: float, cam: Vector3, front := false) -> void:
	wet = move_toward(wet, wet_to, dt * 0.35)
	var a: Array = KEYS[0]; var b: Array = KEYS[1]
	for i in KEYS.size() - 1:
		if tod >= KEYS[i][0] and tod <= KEYS[i + 1][0]: a = KEYS[i]; b = KEYS[i + 1]
	var k: float = smoothstep(a[0], b[0], tod); var g := Color("8b97a3")
	var top := Color(a[1]).lerp(Color(b[1]), k); var hor := Color(a[2]).lerp(Color(b[2]), k); var sc := Color(a[3]).lerp(Color(b[3]), k); var se := lerpf(a[4], b[4], k)
	night = lerpf(a[7], b[7], k); var ac := Color(a[5]).lerp(Color(b[5]), k); var ae := lerpf(a[6], b[6], k)
	var dim := lerpf(1.0, 0.42, night); hor = hor.lerp(g * dim, wet * 0.72); top = top.lerp(Color("5a6672") * dim, wet * 0.8); se *= 1.0 - lerpf(0.62, 0.15, night) * wet; ae *= 1.0 + lerpf(0.10, 0.75, night) * wet
	var el := deg_to_rad(lerpf(a[8], b[8], k)); var az := deg_to_rad(lerpf(a[9], b[9], k))
	var dir := Vector3(sin(az) * cos(el), sin(el), -cos(az) * cos(el))
	var ld := Vector3(-0.55, maxf(0.42, dir.y), 0.42).normalized() if night < 0.6 else Vector3(0.4, 0.8, 0.3).normalized()
	if front: ld = Vector3(-0.38, 0.5, -0.9).normalized()
	sun.look_at_from_position(ld * 10.0, Vector3.ZERO); sun.light_color = sc; sun.light_energy = se
	env.ambient_light_color = ac; env.ambient_light_energy = ae; env.fog_light_color = hor; env.background_color = hor; env.fog_depth_end = lerpf(190.0, 120.0, wet); env.fog_depth_begin = lerpf(35.0, 12.0, wet)
	for m in [sky_m, mnt_m]: m.set_shader_parameter("hor", hor); m.set_shader_parameter("sun_dir", dir if m == sky_m else ld)
	sky_m.set_shader_parameter("top", top); sky_m.set_shader_parameter("sun_col", sc * (1.0 - wet)); sky_m.set_shader_parameter("nightk", night * (1.0 - wet * 0.8)); sky_m.set_shader_parameter("cover", lerpf(0.24, 1.0, wet))
	mnt_m.set_shader_parameter("light", sc * se * 1.0 + ac * ae * 0.3); mnt_m.set_shader_parameter("haze", wet * 0.35)
	RenderingServer.global_shader_parameter_set("wet", wet); RenderingServer.global_shader_parameter_set("night", clampf(night + wet * 0.25, 0.0, 1.0)); RenderingServer.global_shader_parameter_set("sky_refl", hor.lerp(top, 0.35))
	backdrop.position = Vector3(cam.x * 0.5, 0, cam.z); rain_node.position = cam + Vector3(0, 0, -1.5); rain_node.visible = wet > 0.03
	for c in rain_node.get_children(): (c.material_override as ShaderMaterial).set_shader_parameter("amount", wet)
	Sfx.night = night; Sfx.wet = wet
