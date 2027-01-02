class_name World extends Node3D
## Gecə dağ xəritəsi: relyef, əşyalar, toqquşma, ot, işıq, göy, duman, sübh.
signal progress(f: float, t: String)
const SURF := {wood = ["trench_wall", "duckboard", "fence", "fence_broken", "table", "crate", "crate_mil", "crate_old", "tower", "stool", "trunk"], metal = ["uaz", "barrel", "hedgehog", "compressor", "mast", "jerrycan", "ammo_box"], stone = ["bunker", "ruin", "barrier", "rock_a", "rock_b", "rock_c", "boulder_a"], sand = ["bags_high", "bags_low", "tent"]}
const MOON := Vector3(-.74, .46, -.36)
const SUN := Vector3(.93, .16, -.34)
var size := 384
var H: PackedFloat32Array
var SP: PackedByteArray
var lay := {}
var cover: PackedVector3Array = []
var sky_mat: ShaderMaterial
var env: Environment
var we: WorldEnvironment
var moon: DirectionalLight3D
var lamps: Array = []
var beams: Array = []
var grass: Array = []
var nav_map: RID
var dawn := 0.0
var flash := 0.0
var _ft := 8.0
var _t := 0.0
var props: Dictionary = {}
var smokes: Array = []
var region: NavigationRegion3D
var dust: CPUParticles3D
var focus: Node3D

func build() -> void:
	lay = JSON.parse_string(FileAccess.get_file_as_string("res://data/layout.json")); H = FileAccess.get_file_as_bytes("res://data/height.bin").to_float32_array(); SP = FileAccess.get_file_as_bytes("res://data/splat.bin")
	for c in lay.cover: cover.append(Vector3(c[0], c[1], c[2]))
	_sky(); progress.emit(.1, "Relyef"); await get_tree().process_frame
	_terrain(); progress.emit(.35, "Mühit"); await get_tree().process_frame
	await _props(); progress.emit(.75, "Ot və işıqlar"); await get_tree().process_frame
	_grass(); _lights(); progress.emit(.88, "Naviqasiya"); await get_tree().process_frame
	region = NavigationRegion3D.new()
	if ResourceLoader.exists("res://data/nav.res"): region.navigation_mesh = load("res://data/nav.res")
	add_child(region); nav_map = get_world_3d().navigation_map
	_ambient(); Cfg.changed.connect(quality); quality(); set_dawn(0.0); progress.emit(1.0, "")

func height(x: float, z: float) -> float:
	var n := size + 1; var u := clampf(x + size * .5, 0, size - .001); var v := clampf(z + size * .5, 0, size - .001); var i := int(u); var j := int(v); var a := u - i; var b := v - j
	var h00 := H[j * n + i]; var h10 := H[j * n + i + 1]; var h01 := H[(j + 1) * n + i]; var h11 := H[(j + 1) * n + i + 1]
	return lerpf(lerpf(h00, h10, a), lerpf(h01, h11, a), b)

func normal(x: float, z: float) -> Vector3: return Vector3(height(x - .5, z) - height(x + .5, z), 1.0, height(x, z - .5) - height(x, z + .5)).normalized()

func ground_surf(x: float, z: float) -> String:
	var n := size + 1; var k := (clampi(roundi(z + size * .5), 0, size) * n + clampi(roundi(x + size * .5), 0, size)) * 4
	return "stone" if SP[k + 1] > 130 else "dirt" if SP[k] > 120 or SP[k + 2] > 150 else "grass"

func _terrain() -> void:
	var t: Node3D = load("res://models/terrain.glb").instantiate(); add_child(t); Mats.dress(t, false, false)
	for c in t.find_children("*", "MeshInstance3D", true, false):
		var lo: bool = c.name.ends_with("_1"); c.set_meta("lo", lo); c.add_to_group("terr")
	var m: Node3D = load("res://models/mountains.glb").instantiate(); add_child(m); Mats.dress(m, false, false); m.add_to_group("mount")
	var b := StaticBody3D.new(); b.collision_layer = 1; b.set_meta("s", "ground"); var s := HeightMapShape3D.new(); s.map_width = size + 1; s.map_depth = size + 1; s.map_data = H; var cs := CollisionShape3D.new(); cs.shape = s; b.add_child(cs); add_child(b)
	# xəritə sərhədi
	var w := StaticBody3D.new(); w.collision_layer = 8; w.set_meta("s", "ground")
	for e in [[Vector3(-100, 50, 0), Vector3(4, 200, 400)], [Vector3(100, 50, 0), Vector3(4, 200, 400)], [Vector3(0, 50, 168), Vector3(400, 200, 4)], [Vector3(0, 50, -182), Vector3(400, 200, 4)]]:
		var c := CollisionShape3D.new(); var q := BoxShape3D.new(); q.size = e[1]; c.shape = q; c.position = e[0]; w.add_child(c)
	add_child(w)

func prop_mesh(n: String) -> Mesh:
	if not props.has(n):
		var s: Node3D = load("res://models/%s.glb" % n).instantiate(); var mi: MeshInstance3D = s.find_children("*", "MeshInstance3D", true, false)[0]; var me: ArrayMesh = mi.mesh
		for i in me.get_surface_count(): me.surface_set_material(i, Mats.mat(Mats.surf(me, i)))
		props[n] = me; s.free()
	return props[n]

static func xf(o: Dictionary) -> Transform3D:
	var b := Basis(Vector3.UP, deg_to_rad(o.r))
	if o.has("t"): b = b * Basis.from_euler(Vector3(deg_to_rad(o.t[0]), 0, deg_to_rad(o.t[1])))
	return Transform3D(b.scaled_local(Vector3.ONE * o.s), Vector3(o.p[0], o.p[1], o.p[2]))

func _props() -> void:
	var g := {}; var surf := {}; var shp := {}; var n := 0
	for k in SURF:
		for m in SURF[k]: surf[m] = k
	for o in lay.props:
		var t := xf(o); var c := 80.0 if o.m in ["rock_a", "rock_b", "rock_c", "boulder_a", "bush"] else 32.0
		var key := "%s|%d|%d" % [o.m, floori(t.origin.x / c), floori(t.origin.z / c)]; g.get_or_add(key, []).append(t)
		if o.c != "": _collide(o, t, surf.get(o.m, "stone"), shp)
		n += 1
		if n % 150 == 0: progress.emit(.35 + .4 * n / lay.props.size(), "Mühit"); await get_tree().process_frame
	for key in g:
		var m: String = key.get_slice("|", 0); var me := prop_mesh(m); var L: Array = g[key]; var mi := MultiMeshInstance3D.new(); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = me; mm.instance_count = L.size()
		var cen: Vector3 = L[0].origin; mi.position = cen
		for i in L.size(): var t: Transform3D = L[i]; t.origin -= cen; mm.set_instance_transform(i, t)
		mi.multimesh = mm; var r := me.get_aabb().size.length(); var big := r > 5.0 or m.begins_with("rock") or m == "boulder_a"
		mi.visibility_range_end = 0.0 if big else clampf(r * 42.0, 22.0, 130.0); mi.visibility_range_end_margin = 2.0
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if r > .55 and m != "duckboard" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.add_to_group("prop"); mi.set_meta("end", mi.visibility_range_end); add_child(mi)
		if m.begins_with("rock") or m == "boulder_a": _far(mi, mm, me)
	# böyük tikililər örtücü kimi
	for o in lay.props:
		if o.m == "bunker":
			var oc := OccluderInstance3D.new(); var bx := BoxOccluder3D.new(); bx.size = Vector3(6.6, .8, 4.6); oc.occluder = bx; oc.transform = xf(o) * Transform3D(Basis(), Vector3(0, 2.6, 0)); add_child(oc)
	var fl := MeshInstance3D.new(); fl.mesh = prop_mesh("flag"); fl.set_surface_override_material(0, Mats.mat("flag")); fl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; fl.extra_cull_margin = 1.0; var poles: Array = lay.props.filter(func(o): return o.m == "pole")
	for o in poles: var f := fl.duplicate(); f.position = Vector3(o.p[0] + .04, o.p[1] + 6.9, o.p[2]); f.rotation.y = -.3; add_child(f)
	fl.free()

## Uzaq qayalar üçün sadə mesh: idxal zamanı yaranan LOD indekslərindən qurulur.
func _far(near: MultiMeshInstance3D, mm: MultiMesh, me: Mesh) -> void:
	var lo := low_mesh(me); if lo == me: return
	var f := MultiMeshInstance3D.new(); var q := MultiMesh.new(); q.transform_format = MultiMesh.TRANSFORM_3D; q.mesh = lo; q.instance_count = mm.instance_count; f.multimesh = q; f.position = near.position; f.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; f.add_to_group("prop"); f.add_to_group("rfar"); near.add_to_group("rnear"); add_child(f)
	for i in mm.instance_count: q.set_instance_transform(i, mm.get_instance_transform(i))

var _low := {}
func low_mesh(me: Mesh) -> Mesh:
	if _low.has(me): return _low[me]
	var out := ArrayMesh.new(); var ok := false
	for i in me.get_surface_count():
		var d := RenderingServer.mesh_get_surface(me.get_rid(), i); var a := me.surface_get_arrays(i); var best: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var bl: Array = []
		for l in d.get("lods", []):
			if l is PackedByteArray: bl.append(l)
			elif l is Dictionary and l.has("index_data"): bl.append(l.index_data)
			elif l is Array: bl.append_array(l.filter(func(x): return x is PackedByteArray))
		for b: PackedByteArray in bl:
			var wide: bool = d.vertex_count > 65535; var n := b.size() / (4 if wide else 2)
			if n >= 90 and n < best.size():
				var ix := PackedInt32Array(); ix.resize(n); ok = true
				for k in n: ix[k] = b.decode_u32(k * 4) if wide else b.decode_u16(k * 2)
				best = ix
		if best.size() == (a[Mesh.ARRAY_INDEX] as PackedInt32Array).size(): best = cluster(a[Mesh.ARRAY_VERTEX], best, me.get_aabb()); ok = true
		a[Mesh.ARRAY_INDEX] = best; out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); out.surface_set_material(i, me.surface_get_material(i))
	_low[me] = out if ok else me; return _low[me]

## LOD-u olmayan mesh üçün: təpələr kobud şəbəkəyə yığılır, cırlaşmış üçbucaqlar atılır.
static func cluster(v: PackedVector3Array, ix: PackedInt32Array, bb: AABB) -> PackedInt32Array:
	var c := bb.get_longest_axis_size() / 6.0; var m := {}; var o := PackedInt32Array()
	for k in range(0, ix.size(), 3):
		var t := [0, 0, 0]
		for j in 3: t[j] = m.get_or_add(Vector3i((v[ix[k + j]] / c).round()), ix[k + j])
		if t[0] != t[1] and t[1] != t[2] and t[0] != t[2]: o.append_array(PackedInt32Array(t))
	return o

func _collide(o: Dictionary, t: Transform3D, s: String, shp: Dictionary) -> void:
	var b := StaticBody3D.new(); b.collision_layer = 1; b.set_meta("s", s); b.set_meta("m", o.m); var cs := CollisionShape3D.new(); var me := prop_mesh(o.m); var ab := me.get_aabb(); var key := "%s%.2f" % [o.m, o.s]
	if not shp.has(key):
		match o.c:
			"box": var x := BoxShape3D.new(); x.size = (ab.size * Vector3(.94, 1, .94) * float(o.s)).max(Vector3.ONE * .06); shp[key] = [x, ab.get_center() * float(o.s)]
			"convex":
				var x: ConvexPolygonShape3D = me.create_convex_shape(true, true); var p := x.points
				for i in p.size(): p[i] *= float(o.s)
				x.points = p; shp[key] = [x, Vector3.ZERO]
			_: shp[key] = [me.create_trimesh_shape(), Vector3.ZERO]; shp[key][0].backface_collision = true
	cs.shape = shp[key][0]; cs.position = shp[key][1]; b.add_child(cs); b.transform = Transform3D(t.basis.orthonormalized(), t.origin); add_child(b)

func _grass() -> void:
	var f := FileAccess.get_file_as_bytes("res://data/grass.bin").to_float32_array(); var k := 0; var C: int = lay.chunk; var ma := Mats.mat("grass"); var A := prop_mesh("grass_a"); var B := prop_mesh("grass_b")
	for ci in lay.grass.size():
		var n: int = lay.grass[ci]; if n < 20: k += n * 5; continue
		var cen := Vector3((ci % (size / C)) * C + C * .5 - size * .5, 0, (ci / (size / C)) * C + C * .5 - size * .5); cen.y = height(cen.x, cen.z)
		for w in 2:
			var idx: Array = []
			for i in n:
				if (i % 3 == 0) == (w == 1):
					idx.append(i)
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = B if w else A; mm.instance_count = idx.size()
			for i in idx.size(): var o: int = k + idx[i] * 5; mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, f[o + 3]).scaled(Vector3.ONE * f[o + 4]), Vector3(f[o], f[o + 1], f[o + 2]) - cen))
			var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = ma; mi.position = cen; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mi); grass.append([mi, idx.size()])
		k += n * 5

func _sky() -> void:
	env = Environment.new(); sky_mat = ShaderMaterial.new(); sky_mat.shader = load("res://shaders/sky.gdshader"); sky_mat.set_shader_parameter("noise", load("res://textures/noise.png")); sky_mat.set_shader_parameter("moon_dir", MOON); sky_mat.set_shader_parameter("sun_dir", SUN)
	env.background_mode = Environment.BG_COLOR; env.background_color = Color.BLACK
	var dome := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 1; sm.height = 2; sm.radial_segments = 32; sm.rings = 16; dome.mesh = sm; dome.material_override = sky_mat; dome.custom_aabb = AABB(Vector3.ONE * -5000, Vector3.ONE * 10000); dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; dome.ignore_occlusion_culling = true; sky_mat.render_priority = -100; add_child(dome)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_white = 6.0
	env.fog_enabled = true; env.fog_sky_affect = 0.0; env.fog_aerial_perspective = 0.0; env.glow_enabled = false; env.glow_intensity = .55; env.glow_bloom = .04; env.glow_hdr_threshold = 1.0; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	env.adjustment_enabled = false; env.adjustment_saturation = .88; env.adjustment_contrast = 1.05
	we = WorldEnvironment.new(); we.environment = env; add_child(we)
	moon = DirectionalLight3D.new(); moon.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; moon.shadow_bias = .06; moon.shadow_normal_bias = 1.4; moon.light_angular_distance = .5; add_child(moon)

func _omni(p: Vector3, c: Color, e: float, r: float) -> OmniLight3D:
	var l := OmniLight3D.new(); l.position = p; l.light_color = c; l.light_energy = e; l.omni_range = r; l.omni_attenuation = 1.3; l.distance_fade_enabled = true; l.distance_fade_begin = 45; l.distance_fade_length = 15; add_child(l); return l

func _lights() -> void:
	for o in lay.props:
		var p := Vector3(o.p[0], o.p[1], o.p[2])
		if o.m == "lantern": lamps.append({l = _omni(p + Vector3(0, .32, 0), Color(1, .70, .42), 1.3, 8.0), e = 1.3, s = randf() * 9})
		elif o.m == "tower":
			var mn := MeshInstance3D.new(); mn.mesh = prop_mesh("searchlight"); var piv := Node3D.new(); piv.position = p + Vector3(0, 5.1, 0) + Basis(Vector3.UP, deg_to_rad(o.r)) * Vector3(0, 0, -.9); add_child(piv); piv.add_child(mn); mn.position.y = -.05
			var ln := MeshInstance3D.new(); ln.mesh = prop_mesh("searchlight_lens"); ln.material_override = Mats.mat("lens"); ln.position.y = .93; piv.add_child(ln)
			var sl := SpotLight3D.new(); sl.spot_range = 70; sl.spot_angle = 11; sl.spot_attenuation = .7; sl.light_energy = 7; sl.light_color = Color(.95, .97, 1); sl.position = Vector3(0, .93, -.25); piv.add_child(sl)
			var cone := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = .16; cy.bottom_radius = 5.2; cy.height = 30; cy.radial_segments = 20; cy.rings = 1; cy.cap_top = false; cy.cap_bottom = false; cone.mesh = cy; cone.rotation.x = PI / 2; cone.position = Vector3(0, .93, -15.2)
			var cm := ShaderMaterial.new(); cm.shader = Shader.new(); cm.shader.code = "shader_type spatial; render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled; uniform float k = 1.0; void fragment(){ float e = abs(dot(NORMAL, VIEW)); float l = 1.0 - UV.y * 2.0; ALBEDO = vec3(0.75, 0.82, 1.0) * 0.16 * k * pow(e, 1.6) * pow(clamp(l, 0.0, 1.0), 1.5); }"
			cone.material_override = cm; cone.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; piv.add_child(cone); beams.append({n = piv, r = deg_to_rad(o.r), s = randf() * 9, on = true, l = sl, c = cone, m = ln, hp = 20.0})
	# sığınacağın içi üçün əks zondu
	for o in lay.props:
		if o.m == "bunker": var rp := ReflectionProbe.new(); rp.size = Vector3(7, 3, 5); rp.interior = true; rp.update_mode = ReflectionProbe.UPDATE_ONCE; rp.position = Vector3(o.p[0], o.p[1] + 1.3, o.p[2]); rp.ambient_mode = ReflectionProbe.AMBIENT_DISABLED; rp.add_to_group("probe"); add_child(rp)

func _ambient() -> void:
	dust = CPUParticles3D.new(); dust.amount = 70; dust.lifetime = 7; dust.preprocess = 7; dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; dust.emission_box_extents = Vector3(9, 3, 9); dust.direction = Vector3(1, .05, .3); dust.spread = 25; dust.gravity = Vector3.ZERO; dust.initial_velocity_min = .4; dust.initial_velocity_max = 1.3; dust.scale_amount_min = .5; dust.scale_amount_max = 1.4; dust.local_coords = false
	var q := QuadMesh.new(); q.size = Vector2.ONE * .018; var m := StandardMaterial3D.new(); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_texture = load("res://textures/fx_glow.png"); m.albedo_color = Color(.8, .75, .65, .5); m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP; q.material = m; dust.mesh = q; dust.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(dust)
	# alçaq duman lopaları
	for p in [Vector3(-8, 0, 60), Vector3(-40, 0, 30), Vector3(-30, 0, -14), Vector3(8, 0, -24), Vector3(40, 0, -30), Vector3(-12, 0, -150), Vector3(20, 0, -152)]:
		var s := CPUParticles3D.new(); s.amount = 7; s.lifetime = 16; s.preprocess = 16; s.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; s.emission_box_extents = Vector3(13, .4, 9); s.direction = Vector3(1, 0, .2); s.gravity = Vector3.ZERO; s.initial_velocity_min = .3; s.initial_velocity_max = .8; s.scale_amount_min = 7; s.scale_amount_max = 13; s.angle_max = 360
		var gr := Gradient.new(); gr.set_color(0, Color(1, 1, 1, 0)); gr.set_color(1, Color(1, 1, 1, 0)); gr.add_point(.5, Color(1, 1, 1, .10)); s.color_ramp = gr
		var qm := QuadMesh.new(); var fm := StandardMaterial3D.new(); fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; fm.albedo_texture = load("res://textures/fx_smoke.png"); fm.albedo_color = Color(.55, .62, .75); fm.vertex_color_use_as_albedo = true; fm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; fm.billboard_keep_scale = true; fm.proximity_fade_enabled = false; fm.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA; fm.distance_fade_min_distance = 3; fm.distance_fade_max_distance = 14; qm.material = fm; s.mesh = qm; s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		s.position = Vector3(p.x, height(p.x, p.z) + 1.0, p.z); add_child(s); smokes.append(s)

func quality() -> void:
	var v := Cfg.p(); moon.shadow_enabled = v.shadow > 0; moon.directional_shadow_max_distance = maxf(10, v.sdist); env.glow_enabled = v.post >= 2
	for c in get_tree().get_nodes_in_group("terr"):
		if c.get_meta("lo"): c.visibility_range_begin = 78; c.visibility_range_end = 0.0
		else: c.visibility_range_end = 80
	var near_r: float = [38.0, 55.0, 75.0, 110.0][Cfg.q()]; var k: float = [.55, .75, 1.0, 1.25][Cfg.q()]
	for r in get_tree().get_nodes_in_group("rnear"): r.visibility_range_end = near_r + 30
	for r in get_tree().get_nodes_in_group("rfar"): r.visibility_range_begin = near_r + 30
	for r in get_tree().get_nodes_in_group("prop"): if r.get_meta("end", 0.0) > 0: r.visibility_range_end = r.get_meta("end") * k
	for g in grass: g[0].visibility_range_end = v.gfar + 34.0; g[0].multimesh.visible_instance_count = int(g[1] * v.grass)
	Mats.mat("grass").set_shader_parameter("far", v.gfar)
	for s in smokes: s.visible = v.parts > .5
	dust.visible = v.parts > .5
	for b in beams: b.l.shadow_enabled = v.post >= 3
	for r in get_tree().get_nodes_in_group("probe"): r.visible = v.post >= 2

## 0 – dərin gecə, 1 – günəş çıxıb
func set_dawn(t: float) -> void:
	dawn = t; var a := smoothstep(0.0, .55, t); var b := smoothstep(.5, 1.0, t)
	var dir := MOON.normalized().slerp(SUN.normalized(), smoothstep(.42, .58, t)); moon.look_at_from_position(dir * 50.0, Vector3.ZERO)
	moon.light_color = Color(.62, .74, 1.0).lerp(Color(1, .74, .50), smoothstep(.45, .6, t)); moon.light_energy = .85 * (1 - smoothstep(.25, .5, t)) + 1.9 * b
	env.ambient_light_color = Color(.26, .34, .50).lerp(Color(.42, .42, .52), a).lerp(Color(.62, .58, .58), b); env.ambient_light_energy = lerpf(lerpf(.52, .95, a), 1.0, b)
	var fc := Color(.060, .078, .112).lerp(Color(.17, .15, .18), a).lerp(Color(.54, .46, .41), b); env.fog_light_color = fc; env.fog_light_energy = 1.0; env.fog_density = lerpf(.0085, .0045, b); env.fog_height = 20.0; env.fog_height_density = .012
	sky_mat.set_shader_parameter("dawn", t); sky_mat.set_shader_parameter("haze", fc)

func _process(dt: float) -> void:
	_t += dt
	for l in lamps: l.l.light_energy = l.e * (.86 + .10 * sin(_t * 9.0 + l.s) + .06 * sin(_t * 23.0 + l.s * 3.0))
	for b in beams:
		if b.on: b.n.rotation = Vector3(-.16 + .05 * sin(_t * .21 + b.s), b.r + .75 * sin(_t * .17 + b.s), 0)
	var gust := .55 + .35 * sin(_t * .31) + .2 * sin(_t * .83 + 1.0); RenderingServer.global_shader_parameter_set("g_wind", Vector4(.9, .35, gust, 0))
	# uzaq şimşək
	_ft -= dt
	if _ft <= 0.0 and dawn < .5:
		_ft = randf_range(11, 27); var a := randf_range(-.9, .9); sky_mat.set_shader_parameter("flash_dir", Vector3(sin(a), .1, -cos(a))); var tw := create_tween()
		for i in randi_range(2, 4): tw.tween_property(self, "flash", randf_range(.5, 1.3), .04); tw.tween_property(self, "flash", randf_range(0, .3), randf_range(.05, .16))
		tw.tween_property(self, "flash", 0.0, .35); get_tree().create_timer(randf_range(2.5, 5.5)).timeout.connect(func(): if is_inside_tree(): Sfx.play("thunder", randf_range(.25, .5), 1.0, "Amb"))
	sky_mat.set_shader_parameter("flash", flash)
	if focus and is_instance_valid(focus): dust.global_position = focus.global_position + Vector3(0, .6, 0)

func break_light(pos: Vector3, dir: Vector3) -> bool:
	for b in beams:
		if not b.on: continue
		var c: Vector3 = b.n.global_position + Vector3(0, .93, 0); var k := (c - pos).dot(dir); if k > 0 and (pos + dir * k).distance_to(c) < .42: b.on = false; b.l.visible = false; b.c.visible = false; b.m.visible = false; Sfx.at("glass", c, 1.0, 8); return true
	return false
