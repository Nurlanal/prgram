extends SceneTree
# PBR xəritələri, planar əks, həcmli duman, bloom, rəng korreksiyası, yağış.
var ok := 0; var bad := 0; var m: Node; var sv: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func hava(k: int, t: int) -> void: sv.weather = k; sv.time_mode = t; m.apply_weather(); await w(4)
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await w(3); sv = root.get_node("Save"); sv.sound = false; sv.quality = 2; m.apply_quality(); var f: Node3D = m.fx; var M = load("res://scripts/mats.gd")
	for k in M.TEX + ["road_dirt", "road_stone"]: var x: Texture2D = M.named(k).get_shader_parameter("pbr"); chk("PBR " + k, x != null and x.get_width() == 512)
	chk("dəmir metaldır, daş yox", M.named("tin").get_shader_parameter("metal") > 0.5 and M.named("stone").get_shader_parameter("metal") == null)
	m.start_game(); await w(90); m.player.invul = 99.0
	await hava(1, 1); chk("günəşli: əks, duman, sıçrantı yoxdur", not f.mirrored() and not f.fogging and not f.splash.visible and f.mirror.render_target_update_mode == SubViewport.UPDATE_DISABLED); var g0: Array = f.grade.duplicate(); var gl: float = m.world.env.glow_intensity
	var road: ShaderMaterial = M.named("road_dirt"); chk("günəşlidə əks sönülüdür", road.get_shader_parameter("refl_on") == 0.0)
	await hava(4, 1); chk("yağış: əks, sıçrantı, damcı", f.mirrored() and f.splash.visible and road.get_shader_parameter("refl_on") == 1.0 and road.get_shader_parameter("rain") > 0.5 and f.post.get_shader_parameter("drops") > 0.5)
	var c: Vector3 = m.cam.global_position; var e: Vector3 = f.mcam.global_position; chk("güzgü kamerası yolun altındadır", e.y < 0.0 and absf(e.y + c.y) < 0.2 and absf(e.x - c.x) < 0.2 and absf(e.z - c.z) < 1.0); chk("güzgüyə baxış düzgündür", signf(f.mcam.global_basis.z.y) == -signf(m.cam.global_basis.z.y) and f.mcam.global_basis.determinant() > 0.9)
	chk("yol güzgüdə çəkilmir", f.mcam.cull_mask & m.world.roads[0].layers == 0); chk("yağışın rəngi başqadır", f.grade[2] < g0[2] - 0.05)
	await hava(3, 1); chk("duman qalındır", f.fogging and f.dens > 0.04)
	await hava(1, 3); chk("alatoranda nazik duman", f.fogging and f.dens < 0.02 and f.dens > 0.002)
	await hava(1, 2); chk("gecə bloom güclüdür", m.world.env.glow_enabled and m.world.env.glow_intensity > gl + 0.5); chk("gecə rəngi başqadır", f.grade[0].z > g0[0].z + 0.05)
	await hava(6, 1); chk("qarda gölməçə yoxdur", not f.mirrored())
	await hava(4, 1); sv.quality = 1; m.apply_quality(); await w(3); chk("orta: əks kiçik ölçüdədir", f.mirrored() and f.mirror.size.x < 0.4 * root.get_visible_rect().size.x)
	sv.quality = 0; m.apply_quality(); await w(3); chk("aşağı: ağır effektlər sönür", not f.mirrored() and not f.fogging and not f.splash.visible and road.get_shader_parameter("refl_on") == 0.0 and f.mirror.render_target_update_mode == SubViewport.UPDATE_DISABLED)
	sv.quality = 2; m.apply_quality(); m.to_menu(); await w(3); m.dress_room(true); await w(3); chk("geyim otağında effekt yoxdur", not f.fogging and f.post.get_shader_parameter("drops") == 0.0 and not f.splash.visible); m.dress_room(false)
	# qara səhnə qoruyucusu
	var gd: Node = m.guard; var blk := Image.create(90, 160, false, Image.FORMAT_RGB8); var lit := Image.create(90, 160, false, Image.FORMAT_RGB8); lit.fill(Color(0.03, 0.03, 0.05)); sv.quality = 2; sv.safe = 0; m.apply_quality(); await hava(4, 2)
	var st := {n = 0, need = 3}; gd.fake = func() -> Image: st.n += 1; return blk if sv.safe < st.need else lit
	m.start_game(); m.player.invul = 99.0; await w(150);
	m.player.invul = 99.0; await w(260); var c1: int = st.n; await w(200); chk("düzələndən sonra dayanır", sv.safe == 3 and st.n == c1)
	m.apply_quality(); chk("rejim yadda qalır", not m.post.visible); st.need = 0; m.pick_quality(); chk("əl ilə seçəndə effektlər qayıdır", sv.safe == 0 and m.post.visible and m.world.env.glow_enabled)
	st.need = 9; m.start_game(); m.player.invul = 99.0; await w(240); chk("ən çoxu 4 pillə", sv.safe == 4 and not m.world.sun.shadow_enabled); st.need = 0; m.pick_quality(); gd.fake = Callable()
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
