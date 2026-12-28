class_name World extends Node3D
## Sonsuz kənd yolu: seqment hovuzu, gecə-gündüz, yağış, dağlar və yolun əyilməsi.
const SEG := 40.0
const TYPES := 8
const SUN := 1.38
const AMB := 1.75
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
enum { AUTO, CLEAR, CLOUD, FOG, RAIN, STORM, SNOW }
#              bulud yağış duman qar yaş_yer qaranlıq
const WX := [[0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [0.85, 0.0, 0.0, 0.0, 0.0, 0.0], [0.35, 0.0, 1.0, 0.0, 0.15, 0.0], [1.0, 0.8, 0.0, 0.0, 1.0, 0.0], [1.0, 1.3, 0.12, 0.0, 1.0, 1.0], [0.45, 0.0, 0.12, 1.0, 0.0, 0.0]]
var weather := CLEAR
var wx: Array = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var flash := 0.0
var thunder := 0.0
var bolt := 3.0
var night := 0.0
var lowsun := 0.0            # alatoran: günəş üfüqdədir
var sun_dir := Vector3.UP
var sun_rgb := Color.WHITE
var occl: Array = []
## Evlərin yeri (tərəf, x, z, en, hündürlük) – occlusion culling üçün
var houses: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://models/houses.json"))
## vaxt: [t, səma yuxarı, üfüq, işıq rəngi, enerji, ətraf rəng, ətraf enerji, gecə, günəş yüksəkliyi, azimut]
const KEYS := [
	[0.00, "2f6fc4", "b9d8ee", "fff0d6", 1.0, "bccbe2", 0.56, 0.0, 48.0, 35.0],
	[0.30, "3672c0", "c4dcec", "ffeccb", 1.0, "bccbe2", 0.56, 0.0, 42.0, 20.0],
	[0.44, "5a68bc", "f0b48c", "ffb27a", 0.95, "a8a4bc", 0.56, 0.25, 11.0, -12.0],
	[0.54, "10183c", "3a4470", "9fb4ec", 0.42, "5a6a96", 0.62, 1.0, 38.0, -30.0],
	[0.80, "0c1434", "2e3c66", "9fb4ec", 0.42, "5a6a96", 0.62, 1.0, 46.0, -10.0],
	[0.90, "5574b4", "f6c8a4", "ffcaa0", 0.90, "a4a8c6", 0.54, 0.2, 14.0, 60.0],
	[1.00, "2f6fc4", "b9d8ee", "fff0d6", 1.0, "bccbe2", 0.56, 0.0, 48.0, 35.0]]

func _ready() -> void:
	var we := WorldEnvironment.new(); env = Environment.new(); we.environment = env; add_child(we)
	env.background_mode = Environment.BG_COLOR; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 0.76; env.tonemap_white = 6.0
	env.adjustment_enabled = true; env.adjustment_contrast = 1.0; env.adjustment_saturation = 0.93
	env.glow_enabled = true; env.glow_intensity = 0.45; env.glow_strength = 0.9; env.glow_bloom = 0.04; env.glow_hdr_threshold = 1.0; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT
	env.fog_enabled = true; env.fog_mode = Environment.FOG_MODE_DEPTH; env.fog_depth_begin = 35.0; env.fog_depth_end = 190.0; env.fog_depth_curve = 1.1; env.fog_density = 0.9
	sun = DirectionalLight3D.new(); sun.shadow_enabled = true; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; sun.directional_shadow_max_distance = 42.0; sun.shadow_opacity = 0.82; sun.shadow_blur = 1.2; sun.directional_shadow_fade_start = 0.75; add_child(sun)
	backdrop = Node3D.new(); add_child(backdrop)
	var dome := MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 380.0; sp.height = 760.0; sp.radial_segments = 32; sp.rings = 16; dome.mesh = sp
	sky_m = Mats.sh("sky"); sky_m.set_shader_parameter("noise", Mats.t("noise")); sky_m.set_shader_parameter("day_t", Mats.t("sky_day")); sky_m.set_shader_parameter("dusk_t", Mats.t("sky_dusk")); sky_m.render_priority = -100; dome.material_override = sky_m; dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; dome.ignore_occlusion_culling = true; backdrop.add_child(dome)
	mount = MeshInstance3D.new(); mount.mesh = _mountains(); mnt_m = Mats.sh("mount"); mnt_m.set_shader_parameter("far_t", Mats.t("pano_far")); mnt_m.set_shader_parameter("near_t", Mats.t("pano_near")); mnt_m.render_priority = -90; mount.material_override = mnt_m; mount.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mount.ignore_occlusion_culling = true; backdrop.add_child(mount)
	ufuq = MeshInstance3D.new(); ufuq.mesh = mount.mesh; ufq_m = Mats.sh("ufuq"); ufq_m.set_shader_parameter("tex", Mats.t("ufuq")); ufq_m.set_shader_parameter("lit", Mats.t("ufuq_g")); ufq_m.render_priority = -89; ufuq.material_override = ufq_m; ufuq.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ufuq.ignore_occlusion_culling = true; ufuq.visible = false; backdrop.add_child(ufuq)
	rain_node = Node3D.new(); add_child(rain_node); rain_m = Mats.sh("rain")
	for i in 3:
		var c := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 2.6 + i * 3.5; cy.bottom_radius = cy.top_radius; cy.height = 13.0; cy.cap_top = false; cy.cap_bottom = false; cy.radial_segments = 20; cy.rings = 0; c.mesh = cy
		var m: ShaderMaterial = rain_m.duplicate(); m.set_shader_parameter("cells", Vector2(70.0 + i * 55.0, 4.0 + i * 1.5)); c.material_override = m; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; c.rotation_degrees = Vector3(7, i * 40.0, 0); rain_node.add_child(c)
	rain_node.visible = false
	for i in 2: var e := Elders.new(); e.setup(); e.visible = false; elders.append(e)
	var pm := PlaneMesh.new(); pm.size = Vector2(7.6, SEG); pm.subdivide_depth = 19; pm.subdivide_width = 2
	for i in 8:
		var r := MeshInstance3D.new(); r.mesh = pm; r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.extra_cull_margin = 14.0; add_child(r); roads.append(r); r.visible = false

func _mountains() -> CylinderMesh: # foto-panorama üçün silindr
	var c := CylinderMesh.new(); c.top_radius = 300.0; c.bottom_radius = 300.0; c.height = 240.0; c.cap_top = false; c.cap_bottom = false; c.radial_segments = 48; c.rings = 1; return c

func quality(q: int) -> void:
	env.glow_enabled = q > 0
	sun.shadow_enabled = q > 0 and Save.lvl < 2; ahead = [3, 4, 4, 5][q]; sun.directional_shadow_max_distance = [20.0, 28.0, 44.0, 60.0][q]
	RenderingServer.directional_shadow_atlas_set_size([1024, 1024, 2048, 4096][q], true)

func _seg(type: int) -> Dictionary:
	if free.has(type) and not free[type].is_empty(): return free[type].pop_back()
	var s := {type = type, node = Node3D.new(), oc = []}; add_child(s.node)
	if type >= Route.T0:
		for k in Route.HALF[type - Route.T0]: s.node.add_child(Mats.make("b" + k))
		return s
	for k in ["l", "r"]: s.node.add_child(Mats.make("s%d_%s" % [type, k]))
	if Boot.on(): return s # telefonda örtmə sistemi (Embree) işlədilmir
	for h in houses[str(type)]:
		var o := OccluderInstance3D.new(); var b := BoxOccluder3D.new(); b.size = Vector3(4.2, 2.6, 6.0); o.occluder = b; s.node.add_child(o); s.oc.append([o, Vector3(h[0] * h[1], 1.4, h[2])])
	return s

## Ağsaqqalların oturduğu boş yerlər (evlərin qabağı): seqment növü -> [tərəf, z]
const SPOTS := {0: [[-1, -15.8], [-1, -3.8], [-1, 12.2], [1, -13.2], [1, 0.2], [1, 13.2]], 1: [[-1, -11.8], [-1, 0.2], [-1, 12.2], [1, -3.8], [1, 13.2]], 2: [[-1, -16.2], [-1, 8.4], [1, -3.8], [1, 7.2]], 3: [[1, -7.2]], 4: [[-1, -8.2]], 5: [[-1, 11.4], [1, 13.2]], 6: [[-1, -11.8], [-1, -3.8], [-1, 8.2], [1, 7.2]], 7: [[-1, 12.2], [1, 12.6]]}
var elders: Array[Elders] = []
# ---- 2-ci səviyyə: Lökbatan dairəsi → 28 May (bax: Route) ----
const NO_GATE := -1.0e9
var gate := NO_GATE          # bu z-dən irəli (kiçik z) şəhər yolu başlayır; 1e9 – hər yer şəhərdir
var base := 0.0              # marşrutun 0-cı metri bu z-dədir
var wheel: Node3D            # Şeytan çarxının fırlanan hissəsi
var host: Dede               # 28 Mall-ın qabağında Mirişi gözləyən ağsaqqal
const HOST := Vector3(0.0, 0.0, 9.35) # 28 Mall-a nisbətən (marşrutda 3012.65 m): Mirişlə üz-üzə
var marks := {}              # tanınan yerlər: ad -> Node3D
var ufq_m: ShaderMaterial
var ufuq: MeshInstance3D
var ufuq_k := 0.0            # Bakı üfüqünün görünməsi
var prep := 0
func route(z: float) -> float: return base - z
func city(z: float) -> bool: return z < gate
var no_eld := 0 # neçə seqmentdir ağsaqqal yoxdur

func _seat(s: Dictionary) -> void:
	s.eld = null; no_eld += 1
	if segs.size() > 0 and no_eld < 3 and randf() > 0.4: return
	for e in elders:
		if e.visible: continue
		var q: Array = SPOTS[s.type].pick_random()
		if e.get_parent(): e.get_parent().remove_child(e)
		s.node.add_child(e)
		e.position = Vector3(q[0] * 3.8, 0.02, q[1]); e.rotation = Vector3(0, (-PI / 2 + 0.25) * q[0], 0); e.begin(); s.eld = e; no_eld = 0; return

func seat_side(z: float) -> float:
	for e in elders:
		if e.visible and z + 5.0 > e.global_position.z and z - 14.0 < e.global_position.z: return signf(e.global_position.x)
	return 0.0

## m0 >= 0: 2-ci səviyyə marşrutun m0-cı metrindən başlayır (oyunçu z = 0-dadır); m0 < 0: kənd
func reset(m0 := -1.0, bulvar := false) -> void:
	Route.bul = bulvar
	for s in segs: _release(s)
	for k in marks: marks[k].queue_free()
	marks.clear(); gate = 1.0e9 if m0 >= 0.0 else NO_GATE; base = maxf(m0, 0.0); _drop(m0 < 0.0, 0 if m0 < 0.0 else int(m0 / Route.PART)); _drop_map(); ufuq_k = 1.0 if m0 >= 0.0 else 0.0
	if m0 >= 0.0: segs.clear(); next_z = base - floorf(m0 / SEG) * SEG + SEG * 0.5; last = -1; bend_t = 0.0; advance(0.0); return
	segs.clear(); next_z = SEG * 0.5 + SEG * 0.25; last = -1; bend_t = 0.0; advance(0.0)

func turn() -> void: # kəndin sonu: növbəti seqmentdən şəhər yolu başlayır
	if gate == NO_GATE: gate = next_z + SEG * 0.5; base = gate

func _drop_map() -> void: # şəhər və bulvar hissələri eyni vaxtda yaddaşda qalmır
	for ty in free.keys():
		if ty >= Route.T0 and (ty >= Route.T0 + 15) != Route.bul:
			for s in free[ty]: s.node.queue_free()
			free.erase(ty)

func _drop(town: bool, part := 0) -> void: # yaddaş: lazım olmayan hissələrin hovuzu boşaldılır
	for ty in free.keys():
		if (town and ty >= Route.T0) or (not town and ty < Route.T0) or (ty >= Route.T0 and Route.last_part(ty - Route.T0) < part):
			for s in free[ty]:
				for e in elders:
					if e.get_parent() == s.node: s.node.remove_child(e)
				s.node.queue_free()
			free.erase(ty)

func _ready_next(pz: float) -> void: # növbəti hissənin modelləri əvvəlcədən, kadr-kadr yüklənir ki, oyun ilişməsin
	prep += 1
	if prep % 12 != 0: return
	var m := route(pz); var p := int(m / Route.PART)
	for ty in Route.types_ahead(m + 160.0, 320.0):
		if not free.has(ty + Route.T0) and not segs.any(func(s: Dictionary) -> bool: return s.type == ty + Route.T0): free[ty + Route.T0] = [_seg(ty + Route.T0)]; free[ty + Route.T0][0].node.visible = false; return
	if prep % 240 == 0: _drop(false, p)

## Tanınan yerlər. Uzaqda olanda miqyası kiçildilib cl məsafəsində göstərilir (perspektiv eynidir, amma dumanda itmir).
func _landmarks(pz: float) -> void:
	for l in Route.marks():
		var rel: float = l.m - route(pz); var on: bool = gate != NO_GATE and rel < l.see and rel > -float(l.get("back", 60.0))
		if on and not marks.has(l.n):
			var n := Mats.make(l.n); add_child(n); marks[l.n] = n
			if l.n == "y_mall": # sürüşən qapı: iki tay, main.gd açıb-bağlayır
				for i in 2: var q := Mats.make("y_qapi"); q.name = "qapi%d" % i; q.position = Vector3([-1.0, 1.0][i], 0, -2.55); n.add_child(q)
				host = Dede.new(); n.add_child(host); host.position = HOST
			elif l.n == "y_carx": wheel = Mats.make("y_carx_t"); n.add_child(wheel); wheel.position.y = 27.0
			for mi in Mats.meshes(n): mi.extra_cull_margin = 60.0
		elif not on and marks.has(l.n): marks[l.n].queue_free(); marks.erase(l.n)
		if not on: continue
		if l.n == "y_alov" and not Route.bul: var v := Route.alov(route(pz)); marks[l.n].position = Vector3(v.x, v.y, pz - v.z); marks[l.n].scale = Vector3.ONE * v.w; marks[l.n].rotation.y = 0.35; continue
		var k := minf(1.0, float(l.cl) / maxf(rel, 1.0)); var n2: Node3D = marks[l.n]; n2.position = Vector3(l.x * k, l.y * k, pz - rel * k); n2.scale = Vector3.ONE * k * float(l.get("k", 1.0)); n2.rotation.y = deg_to_rad(l.yaw)

func _release(s: Dictionary) -> void:
	s.node.visible = false; s.road.visible = false
	if s.eld: s.eld.visible = false; s.eld = null
	for o in s.oc: o[0].visible = false
	if not free.has(s.type): free[s.type] = []
	free[s.type].append(s)

func advance(pz: float) -> void:
	while next_z > pz - ahead * SEG:
		if city(next_z):
			var m := route(next_z); var idx := int(floorf(m / SEG)); if idx > Route.last_seg(): break
			var ct := Route.type_at(idx); var cs := _seg(ct + Route.T0); cs.z = next_z; cs.node.position.z = next_z; cs.node.visible = true; cs.eld = null; cs.road = _road(next_z, "road_bulvar" if Route.bul else "road_zebra" if idx % 4 == 1 and idx >= 38 else "road_asfalt"); segs.append(cs); next_z -= SEG; continue
		var ty: int = [0, 6, 2][randi() % 3] if last == -1 else randi() % TYPES
		while ty == last: ty = randi() % TYPES
		last = ty; var s := _seg(ty); s.z = next_z; s.node.position.z = next_z; s.node.visible = true
		s.road = _road(next_z, "road_stone" if int(floorf(-next_z / 320.0)) % 2 == 1 else "road_dirt")
		for o in s.oc: o[0].visible = true
		_seat(s); segs.append(s); next_z -= SEG
	while segs.size() > 0 and segs[0].z - SEG * 0.5 > pz + 9.0: _release(segs.pop_front())

func _road(z: float, mat: String) -> MeshInstance3D:
	for r in roads:
		if not r.visible: r.visible = true; r.position = Vector3(0, 0.0, z); r.material_override = Mats.named(mat); return r
	return null

func tick(dt: float, pz: float, speed: float) -> void:
	bend_t -= dt * speed
	if bend_t <= 0.0: bend_t = randf_range(90.0, 190.0); bend_to = Vector2([-0.0016, -0.0009, 0.0, 0.0009, 0.0016].pick_random(), randf_range(-0.0010, -0.0002))
	bend = bend.lerp(bend_to, minf(1.0, dt * 0.35 * speed / 10.0)); mount.rotate_y(bend.x * speed * dt * 0.9)
	RenderingServer.global_shader_parameter_set("bend", bend); RenderingServer.global_shader_parameter_set("player_z", pz)
	advance(pz)
	if gate != NO_GATE: _landmarks(pz); _ready_next(pz)
	var here := pz < gate; ufuq_k = move_toward(ufuq_k, 1.0 if here else 0.0, dt * 0.5); ufuq.visible = ufuq_k > 0.01; mount.visible = ufuq_k < 0.99; mount.position.y = -90.0 * ufuq_k * ufuq_k
	if ufuq.visible: ufq_m.set_shader_parameter("a", ufuq_k); ufq_m.set_shader_parameter("k", 1.0 if Route.bul else smoothstep(1100.0, 1750.0, route(pz))); ufuq.rotation.y = lerpf(ufuq.rotation.y, bend.x * 60.0, minf(1.0, dt))
	for s in segs:
		if s.eld: s.eld.tick(dt, pz)
	if not is_instance_valid(host) or host.is_queued_for_deletion(): host = null
	if is_instance_valid(wheel): wheel.rotation.z += dt * 0.12
	for s in segs:
		for o in s.oc:
			var w: Vector3 = o[1]; var d := maxf(0.0, pz - (s.z + w.z)); o[0].position = w + Vector3(bend.x, bend.y, 0) * d * d

func light(dt: float, cam: Vector3, front := false) -> void:
	for i in 6: wx[i] = move_toward(wx[i], WX[weather][i], dt * 0.35)
	var cl: float = wx[0]; var fall: float = wx[1]; var fogk: float = wx[2]; var snow: float = wx[3]; wet = wx[4]; _storm(dt)
	var a: Array = KEYS[0]; var b: Array = KEYS[1]
	for i in KEYS.size() - 1:
		if tod >= KEYS[i][0] and tod <= KEYS[i + 1][0]: a = KEYS[i]; b = KEYS[i + 1]
	var k: float = smoothstep(a[0], b[0], tod); var g := Color("8b97a3")
	var top := Color(a[1]).lerp(Color(b[1]), k); var hor := Color(a[2]).lerp(Color(b[2]), k); var sc := Color(a[3]).lerp(Color(b[3]), k); var se := lerpf(a[4], b[4], k)
	night = lerpf(a[7], b[7], k); var ac := Color(a[5]).lerp(Color(b[5]), k); var ae := lerpf(a[6], b[6], k)
	var dim := lerpf(1.0, 0.42, night); hor = hor.lerp(g * dim, cl * 0.72); top = top.lerp(Color("5a6672") * dim, cl * 0.8); se *= 1.0 - lerpf(0.62, 0.15, night) * cl; ae *= 1.0 + lerpf(0.10, 0.75, night) * cl
	var pale := Color("c3cad0") * dim; hor = hor.lerp(pale, maxf(fogk * 0.85, snow * 0.6)); top = top.lerp(pale * 0.92, maxf(fogk * 0.8, snow * 0.45)); se *= 1.0 - 0.35 * fogk
	var dk: float = wx[5] * (1.0 - 0.75 * night); hor *= 1.0 - 0.42 * dk; top *= 1.0 - 0.52 * dk; se *= 1.0 - 0.35 * dk; ae *= 1.0 - 0.28 * dk
	if flash > 0.0: hor = hor.lerp(Color("dfe6ff"), flash * 0.45); top = top.lerp(Color("c9d4ff"), flash * 0.45); ae += flash * 0.7
	var el := deg_to_rad(lerpf(a[8], b[8], k)); var az := deg_to_rad(lerpf(a[9], b[9], k))
	var dir := Vector3(sin(az) * cos(el), sin(el), -cos(az) * cos(el))
	var ld := Vector3(-0.34, maxf(0.42, dir.y), 0.62).normalized() if night < 0.6 else Vector3(0.4, 0.8, 0.3).normalized()
	if front: ld = Vector3(-0.38, 0.5, -0.9).normalized()
	var tn: float = ufuq_k * night; sc = sc.lerp(Color("c9bda8"), 0.62 * tn); ac = ac.lerp(Color("8f8d96"), 0.55 * tn) # şəhər gecəsi: göy ay işığı yox, isti küçə işığı
	sun.look_at_from_position(ld * 10.0, Vector3.ZERO); sun.light_color = sc; sun.light_energy = se * SUN; var sl := sc.srgb_to_linear() * se * SUN
	RenderingServer.global_shader_parameter_set("sun_l", ld); RenderingServer.global_shader_parameter_set("sun_e", Vector3(sl.r, sl.g, sl.b))
	var al := ac.srgb_to_linear() * ae * AMB * (1.0 + 1.4 * night); var gl := sc.srgb_to_linear() * se * 0.36 * Color(1.0, 0.86, 0.66) + al * 0.60 # yerdən qayıdan işıq
	env.glow_intensity = lerpf(0.45, 0.85, night); env.glow_hdr_threshold = lerpf(1.0, 0.82, night) # gecə fənər və pəncərələr parıldayır
	gl += Color(0.105, 0.066, 0.030) * tn; al += Color(0.058, 0.052, 0.046) * tn # gecə şəhər işığı
	RenderingServer.global_shader_parameter_set("amb_sky", al.linear_to_srgb()); RenderingServer.global_shader_parameter_set("amb_gnd", gl.linear_to_srgb())
	var lo := smoothstep(0.30, 0.42, tod) * (1.0 - smoothstep(0.52, 0.56, tod)) + smoothstep(0.82, 0.90, tod) * (1.0 - smoothstep(0.94, 1.0, tod)); sky_m.set_shader_parameter("duskk", lo); lowsun = lo * (1.0 - cl); sun_dir = dir; sun_rgb = sc
	env.ambient_light_color = ac; env.ambient_light_energy = ae; env.fog_light_color = hor; env.background_color = hor; env.fog_depth_end = lerpf(lerpf(190.0, 120.0, maxf(cl, snow * 0.8)), 58.0, fogk); env.fog_depth_begin = lerpf(lerpf(35.0, 12.0, cl), 3.0, fogk)
	ufq_m.set_shader_parameter("hor", hor); ufq_m.set_shader_parameter("light", sc * se * 1.0 + ac * ae * 0.3); ufq_m.set_shader_parameter("haze", maxf(cl * 0.30, fogk * 0.85))
	for m in [sky_m, mnt_m]: m.set_shader_parameter("hor", hor); m.set_shader_parameter("sun_dir", dir if m == sky_m else ld)
	sky_m.set_shader_parameter("top", top); sky_m.set_shader_parameter("sun_col", sc * (1.0 - maxf(cl, fogk))); sky_m.set_shader_parameter("nightk", night * (1.0 - maxf(cl, fogk) * 0.8)); sky_m.set_shader_parameter("cover", lerpf(0.24, 1.0, maxf(cl, fogk)))
	mnt_m.set_shader_parameter("light", sc * se * 1.0 + ac * ae * 0.3); mnt_m.set_shader_parameter("haze", maxf(cl * 0.30, fogk * 0.85)); mnt_m.set_shader_parameter("snowk", snow)
	RenderingServer.global_shader_parameter_set("wet", wet); RenderingServer.global_shader_parameter_set("snow", snow); RenderingServer.global_shader_parameter_set("night", clampf(night + cl * 0.25, 0.0, 1.0)); RenderingServer.global_shader_parameter_set("sky_refl", hor.lerp(top, 0.35))
	backdrop.position = Vector3(cam.x * 0.5, 0, cam.z); rain_node.position = cam + Vector3(0, 0, -1.5); rain_node.visible = fall > 0.03 or snow > 0.03
	for c in rain_node.get_children(): (c.material_override as ShaderMaterial).set_shader_parameter("amount", fall); (c.material_override as ShaderMaterial).set_shader_parameter("flakes", snow)
	Sfx.night = night; Sfx.wet = fall

func set_weather(k: int, now := false) -> void:
	weather = k
	if now: wx = WX[k].duplicate(); flash = 0.0

func _storm(dt: float) -> void: # ildırım: tək yumşaq parıltı, dalınca göy gurultusu
	flash = move_toward(flash, 0.0, dt * 1.8)
	if thunder > 0.0:
		thunder -= dt
		if thunder <= 0.0: Sfx.play("goy", -3.0, randf_range(0.88, 1.08))
	if weather != 5: return
	bolt -= dt
	if bolt <= 0.0: bolt = randf_range(6.0, 12.0); flash = 1.0; thunder = randf_range(0.5, 1.6)
