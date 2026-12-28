class_name Fx extends Node3D
## Görüntü effektləri: planar əks (güzgü kamerası), həcmli duman, sıçrantılar, bloom və rəng korreksiyası.
const LAYER := 2        # yol, yağış bu qatdadır: güzgü kamerası onları görmür
const SIZE := [0.0, 0.30, 0.5, 0.7]
const ROADS := ["road_dirt", "road_stone", "road_asfalt", "road_zebra", "road_bulvar"]
const STEPS := [0, 3, 5, 8]
var world: World
var cam: Camera3D
var q := 1
var mirror: SubViewport
var mcam: Camera3D
var menv := Environment.new()
var fogging := false
var safe := 0          # Guard: 1+ olanda güzgü kamerası işləmir
var splash: MultiMeshInstance3D
var spl_m: ShaderMaterial
var post: ShaderMaterial
var frame := 0
var dens := 0.0
#            kölgə çaları               işıq çaları               doyma  kontrast
const DAY := [Vector3(0.96, 1.00, 1.05), Vector3(1.01, 1.00, 0.97), 1.02, 0.24]
const DUSK := [Vector3(0.94, 0.94, 1.12), Vector3(1.03, 0.99, 0.94), 0.96, 0.24]
const NIGHT := [Vector3(0.84, 0.93, 1.18), Vector3(1.05, 1.00, 0.94), 0.94, 0.26]
const RAINY := [Vector3(0.90, 0.99, 1.08), Vector3(0.96, 1.00, 1.04), 0.86, 0.32]
const MIST := [Vector3(0.98, 1.00, 1.03), Vector3(1.01, 1.00, 0.99), 0.88, 0.14]
const FROST := [Vector3(0.92, 0.98, 1.10), Vector3(1.00, 1.00, 1.01), 0.96, 0.22]
const SAHIL := [Vector3(0.93, 1.01, 1.08), Vector3(1.02, 1.00, 0.96), 1.12, 0.26] # bulvar: firuzəyi kölgə, isti işıq
var grade: Array = DAY.duplicate()

func setup(w: World, c: Camera3D, p: ShaderMaterial) -> void:
	world = w; cam = c; post = p
	mirror = SubViewport.new(); mirror.render_target_update_mode = SubViewport.UPDATE_DISABLED; mirror.msaa_3d = Viewport.MSAA_DISABLED; mirror.mesh_lod_threshold = 6.0; mirror.positional_shadow_atlas_size = 0; mirror.handle_input_locally = false; mirror.gui_disable_input = true; add_child(mirror)
	mcam = Camera3D.new(); mcam.cull_mask = 0xFFFFF & ~LAYER; mcam.near = 0.2; mcam.far = 400.0; mcam.environment = menv; mirror.add_child(mcam)
	menv.background_mode = Environment.BG_COLOR; menv.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; menv.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED; menv.tonemap_mode = Environment.TONE_MAPPER_LINEAR; menv.tonemap_exposure = 0.5; menv.fog_enabled = true; menv.fog_mode = Environment.FOG_MODE_DEPTH
	for r in world.roads: r.layers = LAYER
	for n in world.rain_node.get_children(): (n as MeshInstance3D).layers = LAYER
	for k in ROADS: (Mats.named(k) as ShaderMaterial).set_shader_parameter("refl", mirror.get_texture())
	splash = MultiMeshInstance3D.new(); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var sq := QuadMesh.new(); sq.size = Vector2.ONE; mm.mesh = sq; mm.instance_count = 220; splash.multimesh = mm; splash.layers = LAYER; splash.custom_aabb = AABB(Vector3(-9, -9, -1e6), Vector3(18, 18, 2e6)); splash.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; splash.ignore_occlusion_culling = true
	for i in 220: mm.set_instance_transform(i, Transform3D.IDENTITY)
	spl_m = Mats.sh("splash"); splash.material_override = spl_m; add_child(splash); splash.visible = false

func quality(k: int) -> void:
	q = k; (splash.multimesh as MultiMesh).visible_instance_count = [0, 130, 220, 220][q]
	if q == 0: mirror.render_target_update_mode = SubViewport.UPDATE_DISABLED

func mirrored() -> bool: return q > 0 and safe < 1 and world.wx[3] < 0.5 and (world.wet > 0.05 or Route.bul and Save.lvl == 0) # bulvarda quru havada da: dəniz və cilalı daş

func tick(dt: float, plain := false) -> void: # plain: geyim otağı, effektsiz
	var w := world; var fall: float = w.wx[1]; var fogk: float = w.wx[2]; var snow: float = w.wx[3]; frame += 1
	# planar əks: kamera yol səthinə görə güzgülənir; ortada iki kadrdan bir çəkilir
	var on := mirrored() and not plain
	if on:
		var vs := Vector2(get_viewport().get_visible_rect().size); var s := Vector2i(vs * SIZE[q] * minf(1.0, 1280.0 / vs.y)).maxi(16)
		if mirror.size != s: mirror.size = s
		mirror.mesh_lod_threshold = 6.0 if world.wet > 0.05 else 14.0
		if frame % ([1, 2, 1, 1][q] if world.wet > 0.05 else [1, 3, 2, 2][q]) == 0: # quru bulvarda daha seyrək
			var t := cam.global_transform; var m := func(v: Vector3) -> Vector3: return Vector3(v.x, -v.y, v.z)
			mcam.global_transform = Transform3D(Basis(m.call(t.basis.x), -m.call(t.basis.y), m.call(t.basis.z)), m.call(t.origin)); mcam.fov = cam.fov; mcam.keep_aspect = cam.keep_aspect
			var e := w.env; menv.background_color = e.background_color; menv.ambient_light_color = e.ambient_light_color; menv.ambient_light_energy = e.ambient_light_energy; menv.fog_light_color = e.fog_light_color; menv.fog_depth_begin = e.fog_depth_begin; menv.fog_depth_end = e.fog_depth_end; menv.fog_depth_curve = e.fog_depth_curve; menv.fog_density = e.fog_density
			mirror.render_target_update_mode = SubViewport.UPDATE_ONCE
	elif mirror.render_target_update_mode != SubViewport.UPDATE_DISABLED: mirror.render_target_update_mode = SubViewport.UPDATE_DISABLED
	for k in ROADS: var rm: ShaderMaterial = Mats.named(k); rm.set_shader_parameter("refl_on", 1.0 if on else 0.0); rm.set_shader_parameter("rain", fall if q > 0 else 0.0)
	splash.visible = q > 0 and fall > 0.05 and not plain; spl_m.set_shader_parameter("rain", fall)
	# həcmli duman: dumanlı havada qalın, yağış, qar, alatoran və gecədə nazik
	dens = 0.050 * fogk + 0.007 * minf(fall, 1.0) + 0.007 * snow + 0.008 * w.lowsun * (1.0 - fogk) + 0.005 * w.night * (1.0 - fogk); fogging = q > 0 and dens > 0.001 and not plain
	if fogging:
		var c: Color = w.env.fog_light_color.srgb_to_linear() * lerpf(0.95, 0.75, w.night); var sc := w.sun_rgb.srgb_to_linear(); g("fog_c", Vector4(c.r, c.g, c.b, 1.0)); g("fog_sc", Vector4(sc.r, sc.g, sc.b, 1.0))
	g("fog_sun", Vector4(w.sun_dir.x, w.sun_dir.y, w.sun_dir.z, (0.28 * w.lowsun + 0.25 * fogk * (1.0 - w.night)) * (1.0 - 0.8 * fall)))
	g("fog_p", Vector4(dens if fogging else 0.0, lerpf(0.42, 0.16, fogk), lerpf(0.9, 0.65, fogk), STEPS[q]))
	# bloom: gecə pəncərə, fənər və faralar daha geniş işıqlanır
	w.env.glow_intensity = lerpf(0.45, 2.2, w.night); w.env.glow_strength = lerpf(0.9, 1.25, w.night); w.env.glow_hdr_threshold = lerpf(1.0, 0.60, w.night); w.env.glow_bloom = lerpf(0.04, 0.07, w.night)
	# rəng korreksiyası: vaxt və havanın qarışığı, hamar keçid
	for i in 4:
		var v = lerp(lerp(SAHIL[i] if Route.bul else DAY[i], DUSK[i], w.lowsun), NIGHT[i], w.night); v = lerp(v, RAINY[i], clampf(maxf(w.wx[0] * 0.6, fall), 0.0, 1.0) * (1.0 - 0.6 * w.night)); v = lerp(v, MIST[i], fogk * 0.8); v = lerp(v, FROST[i], snow * 0.8); grade[i] = DAY[i] if plain else v
	_rays(plain); post.set_shader_parameter("shadow_t", grade[0]); post.set_shader_parameter("light_t", grade[1]); post.set_shader_parameter("satur", grade[2]); post.set_shader_parameter("contr", grade[3]); post.set_shader_parameter("drops", 0.0 if plain else clampf(fall, 0.0, 1.0))

func _rays(plain: bool) -> void: # günəş şüaları: son keçid günəşə tərəf parlaq səmanı toplayır, palma və evlər onu kəsir
	var w := world; var f := cam.global_basis * Vector3(0, 0, -1); var d := w.sun_dir; var k := 0.0; var u := Vector2(0.5, -0.2)
	if not plain and q > 0 and d.dot(f) > 0.12:
		u = cam.unproject_position(cam.global_position + d * 100.0) / get_viewport().get_visible_rect().size
		k = (0.30 + 0.45 * w.lowsun) * (1.0 - smoothstep(0.3, 0.9, w.night)) * (1.0 - clampf(maxf(w.wx[0], w.wx[1]), 0.0, 1.0)) * (1.0 - 0.7 * w.wx[2]) * smoothstep(1.9, 0.6, (u - Vector2(0.5, 0.5)).length())
	ray = k; var c := w.sun_rgb; post.set_shader_parameter("ray", Vector3(u.x, u.y, k)); post.set_shader_parameter("ray_c", Vector3(c.r, c.g, c.b))
var ray := 0.0

static func g(k: String, v: Vector4) -> void: RenderingServer.global_shader_parameter_set(k, v)
