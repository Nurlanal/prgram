extends SceneTree
# Görüntü keyfiyyəti: sıx modellər, lak qatı, sürət bulanıqlığı və düyməsi, ACES.
var ok := 0; var bad := 0
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func tris(k: String) -> int:
	var n: Node = (load("res://models/%s.glb" % k) as PackedScene).instantiate(); var r := 0
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		for s in mi.mesh.get_surface_count(): r += mi.mesh.surface_get_array_index_len(s) / 3
	n.free(); return r
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await w(3); var sv := root.get_node("Save"); sv.sound = false; sv.quality = 2; sv.blur = true; m.apply_quality()
	for q in [["gelin", 40000], ["miris", 30000], ["agsaqqal1", 16000], ["velo1", 13000], ["qoyun", 14000], ["inek", 14000], ["at", 14000], ["toyuq", 10000], ["o_rocks", 9000], ["o_barrel", 2000], ["i_coin", 1200], ["i_star", 800], ["traktor", 14000]]: chk("sıx model %s %d" % [q[0], tris(q[0])], tris(q[0]) >= q[1])
	chk("ACES filmic", m.world.env.tonemap_mode == Environment.TONE_MAPPER_ACES)
	var M = load("res://scripts/mats.gd"); for k in ["gold", "gloss", "lak"]: chk("lak qatı " + k, M.named(k).get_shader_parameter("coat") == 1.0)
	chk("sikkə laklıdır, lövhə yox", M.named("coin").get_shader_parameter("kind") == 5 and M.named("sign").get_shader_parameter("kind") == 4)
	var pm: ShaderMaterial = m.post.get_child(0).material; chk("menyuda bulanıqlıq yoxdur", m.blur_k == 0.0)
	m.start_game(); await w(150)
	for i in 60: m.speed = 19.0; m.player.invul = 1.0; m.spawn.reset(); await process_frame
	chk("sürətdə bulanıqlıq", pm.get_shader_parameter("blur") > 0.5); var h: Vector4 = pm.get_shader_parameter("hero"); chk("Miriş maskası ekranda %s" % h, h.x > 0.2 and h.x < 0.8 and h.y > 0.4 and h.y < 0.95 and h.z > 0.03 and h.w > 0.03)
	sv.blur = false; await w(3); chk("söndürmək olur", pm.get_shader_parameter("blur") == 0.0); sv.blur = true
	for i in 60: m.speed = 19.0; m.player.invul = 1.0; m.spawn.reset(); await process_frame
	m.player.invul = 0.0; m.player.air = false; m.player.position.y = 0.0; m.player.slide_t = 0.0; m.spawn.solid("o_cart", m.player.lane - 1, m.player.position.z - 0.3); await w(4); chk("yıxılanda bulanıqlıq yoxdur", m.state == m.S.DOWN and pm.get_shader_parameter("blur") == 0.0)
	m.to_menu(); await w(3); m.hud.show_settings(); await w(3); var b: Button = null
	for x in m.hud.find_children("*", "Button", true, false):
		if x.text.begins_with("Sürət bulanıqlığı"): b = x
	chk("ayarlarda düymə", b != null and b.is_visible_in_tree() and Rect2(Vector2.ZERO, m.hud.root.size).encloses(b.get_global_rect()))
	if b: b.pressed.emit(); chk("düymə yadda saxlayır", sv.blur == false and b.text.ends_with("bağlı"))
	sv.quality = 0; m.apply_quality(); chk("aşağı keyfiyyətdə son keçid yoxdur", not m.post.visible)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
