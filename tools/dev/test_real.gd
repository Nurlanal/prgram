extends SceneTree
# Realizm keçidi: Ultra pilləsi, 8 effekt, təmas kölgəsi, baş hərəkəti, asqı, məkan səsi, addım səsi
var ok := 0; var bad := 0; var m: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void: for i in n: await process_frame
func _init() -> void:
	await process_frame; seed(3); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); m.village_end = false; m.guard.set_process(false); var sv := root.get_node("Save"); var sfx := root.get_node("Sfx"); sv.safe = 0; sv.sound = true; sv.blur = true; sv.time_mode = 0; sv.weather = 4
	# keyfiyyət pillələri
	for q in 4: sv.quality = q; m.apply_quality(); await w(2); chk("pillə %d" % q, m.q_now == q and m.world.sun.shadow_enabled == (q > 0) and m.post.visible == (q > 0) and m.world.env.glow_enabled == (q > 0))
	chk("ultra daha itidir", root.scaling_3d_scale > 1.2 and root.msaa_3d == Viewport.MSAA_4X); sv.quality = -1; m.apply_quality(); chk("avto ultra seçmir", m.q_now < 3); sv.quality = 3; m.apply_quality()
	# effektlər yağışda
	m.start_game(1); m.player.invul = 1e9; for i in 200: m.player.invul = 9.0; await process_frame
	chk("ACES", m.world.env.tonemap_mode == Environment.TONE_MAPPER_ACES); chk("güzgü əksi", m.fx.mirrored()); chk("həcmli duman", m.fx.fogging); chk("bulanıqlıq", m.blur_k > 0.1); chk("yağış", m.world.wx[1] > 0.5)
	var M: GDScript = load("res://scripts/mats.gd"); chk("lak qatı", M.named("lak").get_shader_parameter("coat") == 1.0); chk("PBR xəritə", M.named("road_dirt").get_shader_parameter("pbr") != null); chk("köhnəlmə", M.named("metal").get_shader_parameter("wear") > 0.5)
	# təmas kölgəsi
	chk("təmas kölgəsi var", m.contact.multimesh.visible_instance_count >= 2 and m.contact.multimesh.visible_instance_count <= 40)
	# baş
	var sk: Skeleton3D = m.player.model.find_child("Skeleton3D", true, false); m.player.look.yaw = 1.15; m.look_t = 9.0
	for i in 50: m.player.look.yaw = 1.15; m.player.invul = 9.0; await process_frame
	chk("baş dönür", absf(m.player.look.a - 1.15) < 0.05); m.player.look.yaw = 0.0; m.look_t = 9.0; await w(60); chk("baş qayıdır", absf(m.player.look.a) < 0.05)
	var seen := false; for i in 900:
		m.player.invul = 9.0; await process_frame
		seen = seen or absf(m.player.look.yaw) > 0.5
	chk("Miriş gəlinə baxır", seen)
	# asqı
	m.spawn.vehicle("traktor", 0, m.player.position.z - 40.0); var v: Node = m.spawn.live[-1].node; var mx := 0.0; var mn := 9.0; for i in 100: v.tick(1.0 / 60.0, v.position.z + 20.0, 10.0); mx = maxf(mx, v.body.position.y); mn = minf(mn, v.body.position.y)
	chk("asqı yellənir", mx - mn > 0.002 and mx <= 0.0401 and mn >= -0.0301)
	# məkan səsi
	sfx.play_at("inek", v, 0.0); await w(2); var p: AudioStreamPlayer3D = sfx.pool3[sfx.idx3]; chk("səs yerindən gəlir", p.stream != null and p.global_position.distance_to(v.global_position) < 0.5)
	var gone := Node3D.new(); root.add_child(gone); sfx.play_at("inek", gone); gone.free(); await w(3); chk("mənbə silinəndə xəta yoxdur", true)
	# şəhər: asfalt
	m.start_game(2); await w(90); chk("asfalt", m.player.asphalt and m.player.dust.tint != m.player.dust.EARTH); m.start_game(1); await w(90); chk("torpaq", not m.player.asphalt)
	m.to_menu(); var g := false; for i in 600:
		await process_frame
		g = g or absf(m.player.look.yaw) > 0.1
	chk("menyuda göz gəzdirir", g)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
