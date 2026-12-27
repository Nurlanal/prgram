extends SceneTree
# Hava və günün vaxtı menyudan və pauzadan dəyişir; seçim yadda qalır; hər hava öz effektini verir.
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
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await w(3); var sv := root.get_node("Save"); var W = m.world
	sv.weather = 0; sv.time_mode = 0; sv.sound = false; m.to_menu(); await w(3)
	chk("baş menyuda Hava düyməsi", await press("Hava")); chk("hava paneli", m.hud.panel != null and not m.hud.menu.visible)
	var i := 1
	for n in ["Günəşli", "Buludlu", "Dumanlı", "Yağışlı", "Tufan", "Qarlı"]:
		await press(n); chk(n + " seçilir və dərhal görünür", sv.weather == i and W.weather == i and absf(W.wx[0] - W.WX[i][0]) < 0.01 and absf(W.wx[3] - W.WX[i][3]) < 0.01); i += 1
		chk(n + " yağıntı", W.rain_node.visible == (n in ["Yağışlı", "Tufan", "Qarlı"]))
	for q in [["Gündüz", 1], ["Axşam", 3], ["Gecə", 2]]: await press(q[0]); chk("vaxt " + q[0], sv.time_mode == q[1] and absf(W.tod - m.TOD[q[1]]) < 0.02)
	await press("Hazırdır"); await w(3); chk("menyuya qayıdır", m.hud.panel == null and m.hud.menu.visible and m.state == m.S.MENU)
	var f := ConfigFile.new(); f.load("user://miris.cfg"); chk("seçim yadda qalır", f.get_value("miris", "weather", -1) == 6 and f.get_value("miris", "time_mode", -1) == 2)
	await press("Ayarlar"); await press("Hava və vaxt"); chk("ayarlardan açılır", m.hud.panel.has_meta("wx")); m.hud.close_panel(); await w(3); chk("geri düyməsi ilə bağlanır", m.hud.panel == null and m.hud.menu.visible)
	await press("OYNA"); await press("1. Kənd"); await w(120); chk("oyunda seçilmiş hava qalır", W.weather == 6 and W.wx[3] > 0.99)
	await press(""); chk("pauza", paused); await press("Hava və vaxt"); await press("Yağışlı"); chk("pauzada dəyişir", paused and sv.weather == 4 and W.wx[1] > 0.7 and W.wx[3] < 0.01); await press("Hazırdır"); chk("pauzaya qayıdır", paused and m.hud.panel != null and m.hud.panel.has_meta("pause")); await press("Davam et"); chk("davam", not paused)
	W.set_weather(5); sv.weather = 5; W.bolt = 0.0; W.light(0.016, m.cam.position); chk("ildırım çaxır", W.flash > 0.5); var th: float = W.thunder; for q in 200: W.light(0.016, m.cam.position)
	chk("göy guruldayır, parıltı sönür", th > 0.0 and W.thunder <= 0.0 and W.flash < 0.01 and W.bolt > 2.0 and ResourceLoader.exists("res://audio/goy.ogg"))
	sv.weather = 0; sv.time_mode = 0; m.start_game(); chk("avto: açıq hava ilə başlayır", W.weather == 1); m.state = m.S.RUN; m.dist = m.rain_at + 1.0; m._weather(0.016); chk("avto: hava özü dəyişir", W.weather > 1 and m.rain_end > m.dist); m.dist = m.rain_end + 1.0; m._weather(0.016); chk("avto: hava açılır", W.weather == 1 and m.rain_at > m.dist)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
