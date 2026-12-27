extends SceneTree
# Səs səviyyələri: hər qrup azalır/çoxalır, dərhal təsir edir, yadda qalır; ayarlardan və pauzadan.
var m: Node; var ok := 0; var bad := 0
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func touch(p: Vector2, on: bool) -> void:
	var e := InputEventScreenTouch.new(); e.position = root.get_final_transform() * p; e.pressed = on; Input.parse_input_event(e); Input.flush_buffered_events()
func press(txt: String) -> bool:
	await w(3)
	for b in m.hud.find_children("*", "Button", true, false):
		if b.is_visible_in_tree() and not b.is_queued_for_deletion() and ((b as Button).text.begins_with(txt) if txt != "" else (b as Button).text == ""):
			var c: Vector2 = b.get_global_rect().get_center(); touch(c, true); await w(2); touch(c, false); await w(3); return true
	print("  düymə yoxdur: ", txt); return false
func lv(k: String) -> void: # − / + düyməsinə toxunur
	await w(3)
	for b in m.hud.panel.find_children("*", "Button", true, false):
		if b.get_meta("lv", "") == k: var c: Vector2 = b.get_global_rect().get_center(); touch(c, true); await w(2); touch(c, false); await w(3); return
	chk("düymə tapılmadı " + k, false)
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); var sv := root.get_node("Save"); var sx := root.get_node("Sfx")
	for k in sv.LEVELS: sv.set(k, 7)
	var i1: int = sx.idx; for n in sx.OFF: sx.play(n)
	chk("sintez nidalar çalınmır", sx.idx == i1)
	sv.sound = true; sv.music = true; m.to_menu(); await w(3); chk("adi səviyyə əvvəlki səsdir", is_equal_approx(sx.gain(7), 1.0) and sx.gain(10) > 1.9 and sx.gain(0) == 0.0)
	await press("Ayarlar"); await press("Səs səviyyəsi"); chk("panel açılır", m.hud.panel.has_meta("snd"))
	var bx: Rect2 = m.hud.panel.get_child(1).get_child(0).get_global_rect(); chk("panel ekrana sığır", bx.position.y >= 0.0 and bx.end.y <= m.hud.root.size.y and bx.end.x <= m.hud.root.size.x)
	for k in sv.LEVELS:
		await lv(k + "+"); chk(k + " çoxalır", sv.get(k) == 8); await lv(k + "-"); await lv(k + "-"); chk(k + " azalır", sv.get(k) == 6)
	for q in 5: await lv("v_fx+")
	chk("yuxarı hədd", sv.v_fx == 10)
	for q in [["m_allah", "v_voice"], ["a_xeyir", "v_voice"], ["it", "v_animal"], ["zeng", "v_road"], ["goy", "v_nature"], ["coin", "v_fx"]]:
		sv.set(q[1], 7); sx.play(q[0]); var a: float = sx.pool[(sx.idx - 1 + sx.pool.size()) % sx.pool.size()].volume_db; sv.set(q[1], 3); sx.play(q[0]); var b: float = sx.pool[(sx.idx - 1 + sx.pool.size()) % sx.pool.size()].volume_db
		sv.set(q[1], 0); var i0: int = sx.idx; sx.play(q[0]); chk(q[0] + " səviyyəyə tabedir", absf(a) < 0.01 and b < -10.0 and sx.idx == i0)
	sv.v_music = 10; for q in 400: sx._process(0.016)
	var hi: float = sx.music.volume_db; sv.v_music = 2; for q in 400: sx._process(0.016)
	chk("musiqi dərhal dəyişir", hi > sx.music.volume_db + 15.0); sv.v_nature = 0; for q in 600: sx._process(0.016)
	chk("təbiət susur", sx.day.volume_db < -60.0)
	await press("Adi"); chk("adi səviyyəyə qayıdır", sv.LEVELS.all(func(k: String) -> bool: return sv.get(k) == 7)); await lv("v_animal-"); await press("Hazırdır"); chk("ayarlara qayıdır", m.hud.panel != null and not m.hud.panel.has_meta("snd"))
	var f := ConfigFile.new(); f.load("user://miris.cfg"); chk("yadda qalır", f.get_value("miris", "v_animal", -1) == 6)
	await press("Səslər"); chk("səs bağlı", not sv.sound); await press("Səs səviyyəsi"); await lv("v_animal+"); chk("səviyyə dəyişəndə səs açılır", sv.sound and sv.v_animal == 7)
	var br: Rect2 = m.hud.panel.find_children("*", "Panel", true, false)[2].get_global_rect(); touch(br.get_center(), true); await w(2); touch(br.get_center(), false); await w(2); chk("zolağa toxunmaq", sv.v_music == 3)
	m.hud.close_panel(); m.hud.close_panel(); await w(3); await press("OYNA"); await press("1. Kənd"); await w(100); await press(""); await press("Səs səviyyəsi"); await lv("v_road-"); chk("pauzada dəyişir", paused and sv.v_road == 6); await press("Hazırdır"); chk("pauzaya qayıdır", paused and m.hud.panel.has_meta("pause")); await press("Davam et"); chk("davam", not paused)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
