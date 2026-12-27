extends SceneTree
# Geyim ekranı: yoxlamaq, almaq, pul çatmamaq, geymək, yadda saxlamaq, zədəli yaddaş, ekrana sığmaq, oyunda qalmaq.
var m: Node; var ok := 0; var bad := 0
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func tap(b: Control) -> void:
	for on in [true, false]:
		var e := InputEventScreenTouch.new(); e.position = root.get_final_transform() * b.get_global_rect().get_center(); e.pressed = on; Input.parse_input_event(e); Input.flush_buffered_events(); await w(3)
func btn(txt: String) -> Button:
	for b in m.hud.find_children("*", "Button", true, false): if b.is_visible_in_tree() and not b.is_queued_for_deletion() and (b as Button).text.begins_with(txt): return b
	print("  düymə yoxdur: ", txt); return null
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); var sv := root.get_node("Save"); var D: GDScript = load("res://scripts/dress.gd"); var d: Node = m.player.dress
	sv.worn = [0, 0, 0, 0]; sv.owned = [[0], [0], [0], [0]]; sv.coins = 200; sv.weather = 4; sv.time_mode = 2; sv.sound = false; m.to_menu(); await w(3)
	chk("otaq menyuda gizlidir", not d.visible); await tap(btn("Geyim")); var p: Control = m.hud.panel
	chk("geyim ekranı açılır", p != null and p.has_meta("dress") and d.visible and m.dressing and not m.hud.menu.visible); chk("otaqda yağış yoxdur, gündüzdür", not m.world.rain_node.visible and m.world.night < 0.1)
	await tap(p.cards[2]); chk("toxunanda Mirişin üstündə yoxlanır", d.hats.has("h_hesir") and d.hats["h_hesir"].visible and d.mat.get_shader_parameter("no_cap") and sv.worn[0] == 0 and sv.coins == 200)
	await tap(p.act); chk("alınır və geyilir", sv.coins == 80 and sv.worn[0] == 2 and 2 in sv.owned[0] and p.act.disabled)
	await tap(p.act); chk("iki dəfə pul çıxmır", sv.coins == 80)
	await tap(p.cards[4]); chk("pul çatmayanda alınmır", p.act.disabled and p.act.text.contains("çatmır")); p._act(); chk("pul çatmayanda dəyişmir", sv.coins == 80 and sv.worn[0] == 2)
	await tap(p.tiles[1]); chk("yer dəyişir, alınmamış papaq çıxır", p.slot == 1 and d.hats["h_hesir"].visible); await tap(p.cards[1]); await tap(p.act); chk("pencək 80 ₼", sv.coins == 0 and sv.worn[1] == 1 and d.mat.get_shader_parameter("jac_c").a == 1.0)
	await tap(p.cards[0]); chk("öz geyimi pulsuz qaytarılır", not p.act.disabled); await tap(p.act); chk("öz pencəyi", sv.worn[1] == 0 and sv.coins == 0 and d.mat.get_shader_parameter("jac_c").a == 0.0)
	for s in 4: p._open(s); await w(2); for n in D.ITEMS[s].size(): p.pick = n; p._show(); chk("geyim %d/%d" % [s, n], p.name_l.text == D.ITEMS[s][n].n and p.act.text != "")
	chk("çəkmə", d.mat.get_shader_parameter("boots") == 1.0)
	for z in [Vector2i(720, 1280), Vector2i(720, 1600), Vector2i(1280, 800)]:
		root.size = z; await w(4); var R: Rect2 = p.get_global_rect(); var all := true
		for b in p.find_children("*", "Button", true, false): if not b.is_queued_for_deletion() and not R.encloses(b.get_global_rect()): all = false
		chk("ekrana sığır %s" % z, all); var feet: Vector2 = m.cam.unproject_position(Vector3.ZERO); var top: Vector2 = m.cam.unproject_position(Vector3(0, 1.88, 0)); var k: float = R.size.y / m.cam.get_viewport().get_visible_rect().size.y
		chk("Miriş tam görünür %s" % z, top.y * k > 90 and feet.y * k < R.size.y - 455)
		for b in p.tiles: chk("yan yerlər panelə girmir %s" % z, b.get_global_rect().end.y < R.size.y - 440 and b.get_global_rect().position.y > 100)
	root.size = Vector2i(720, 1280); await w(3); await tap(btn("Hazırdır")); chk("menyuya qayıdır, hava bərpa olunur", m.hud.panel == null and m.hud.menu.visible and not d.visible and not m.dressing and m.world.weather == 4 and m.world.night > 0.5)
	chk("alınmamış geyim qalmır", d.mat.get_shader_parameter("boots") == 0.0 and d.hats["h_hesir"].visible); m.hud.show_dress(); await w(2); chk("geri düyməsi", m.hud.close_panel() and m.hud.menu.visible and not m.dressing)
	var f := ConfigFile.new(); f.load("user://miris.cfg"); chk("yadda qalır", f.get_value("miris", "worn", [])[0] == 2 and 1 in f.get_value("miris", "owned", [])[1])
	await w(3); await tap(btn("OYNA")); await w(3); await tap(btn("1. Kənd")); await w(60); chk("oyunda papaq qalır", d.hats["h_hesir"].visible and not d.visible and m.state != m.S.MENU)
	sv.worn = [9, "x", 3]; sv.owned = [5]; sv._fix_dress(); chk("zədəli yaddaş", sv.worn == [0, 0, 0, 0] and sv.owned.size() == 4); sv.worn = [3, 0, 0, 0]; sv._fix_dress(); chk("alınmamış geyim geyilə bilməz", sv.worn[0] == 0)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
