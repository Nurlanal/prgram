extends SceneTree
# Avtomatik sınaq: hər düymə real toxunma hadisəsi ilə basılır; jestlər; hər maneə/heyvanla toqquşma; canlar; davam; rekordun saxlanması.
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
func swipe(d: Vector2) -> void:
	var c := Vector2(360, 700); touch(c, true); await w(1)
	var e := InputEventScreenDrag.new(); e.position = root.get_final_transform() * (c + d); Input.parse_input_event(e); Input.flush_buffered_events(); await w(1); touch(c + d, false); await w(1)
func clear() -> void: m.spawn.reset(); m.spawn.cursor = -1e9
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); var sv := root.get_node("Save"); var S = m.S; var p = m.player
	await press("Ayarlar"); chk("ayarlar açılır", m.hud.panel != null)
	for q in [["Musiqi", "music"], ["Səslər", "sound"], ["Qrafika", "quality"]]: var a = sv.get(q[1]); await press(q[0]); chk("ayar " + q[0], sv.get(q[1]) != a)
	await press("Bağla"); chk("ayarlar bağlanır", m.hud.panel == null); await press("Necə"); chk("kömək", m.hud.panel != null); await press("Aydındır"); chk("kömək bağlanır", m.hud.panel == null); await press("Ayarlar"); await press("Foto"); chk("foto müəllifləri", m.hud.panel != null and m.hud.panel.get_global_rect().size.y <= 1930.0); await press("Geri"); await press("Bağla"); chk("müəlliflər bağlanır", m.hud.panel == null)
	sv.quality = 1; sv.time_mode = 0; sv.weather = 0; await press("OYNA"); await press("1. Kənd"); chk("oyun başlayır", m.state == S.INTRO); await w(90); chk("qaçış", m.state == S.RUN); clear()
	await swipe(Vector2(90, 0)); chk("sağa", p.lane == 2); await w(20); await swipe(Vector2(-90, 0)); chk("sola", p.lane == 1); await swipe(Vector2(0, -90)); chk("tullanma", p.air); await w(60); chk("yerə enmə", not p.air); await swipe(Vector2(0, 90)); chk("sürüşmə", p.slide_t > 0.0); await w(60)
	await press(""); chk("pauza", paused); var z: float = p.position.z; await w(20); chk("pauzada dayanır", p.position.z == z); await press("Davam et"); chk("pauzadan çıxış", not paused)
	m.notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST); chk("geri düyməsi pauza", paused); m.notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST); chk("geri düyməsi davam", not paused)
	m.notification(Node.NOTIFICATION_APPLICATION_PAUSED); chk("arxa plana keçəndə pauza", paused); await press("Yenidən başla"); chk("yenidən başla", m.state == S.INTRO and not paused); await w(90)
	for k in Spawner.OBST: # dayan → zərbə; düzgün hərəkət → keçid
		for mode in 2:
			clear(); m.hearts = 3; p.invul = 0.0; p.lane = 1; p.prev_lane = 1; p.position.x = 0.0; m.spawn.solid(k, 0, p.position.z - 14.0); var low: bool = k in Spawner.LOW
			for i in 110:
				await process_frame
				if mode == 1 and not m.spawn.live.is_empty():
					var d: float = p.position.z - m.spawn.live[0].pos.z; if d > 0.0 and d < p.speed * 0.32 and not p.air and p.slide_t <= 0.0:
						if low: p.jump()
						elif k == "o_cart": p.shift(1)
						else: p.slide()
				if m.state == S.DOWN: break
			chk("%s %s" % [k, "zərbə" if mode == 0 else "keçid"], (m.hearts == 2) == (mode == 0))
			while m.state != S.RUN: await process_frame
	for k in Animal.DEF:
		clear(); m.hearts = 3; p.invul = 0.0; p.lane = 1; p.prev_lane = 1; p.position.x = 0.0; m.spawn.animal(k, 0.0, p.position.z - 7.0, 0.0); var a = m.spawn.live[0].node; if k in ["at", "inek", "dana", "quzu", "it"]: a.kind = "essek"
		await w(170); a.kind = k; chk("heyvan " + k, (m.hearts == 3) if k in ["toyuq", "xoruz"] else (m.hearts == 2))
		while m.state != S.RUN: await process_frame
	for k in ["i_coin", "i_nar", "i_magnet", "i_tea", "i_double", "i_heart"]:
		clear(); m.hearts = 2; var c0: int = m.coins; m.spawn.item(k, 0, p.position.z - 4.0); p.lane = 1; await w(40)
		chk("bonus " + k, {"i_coin": m.coins > c0, "i_nar": m.coins >= c0 + 25, "i_magnet": m.magnet > 0, "i_tea": m.tea > 0, "i_double": m.dbl > 0, "i_heart": m.hearts == 3}[k])
	m.tea = 0.0; p.aura.visible = false; p.invul = 0.0; m.coins = 150; m.hearts = 1; clear(); p.lane = 1; p.position.x = 0.0; m.spawn.solid("o_cart", 0, p.position.z - 9.0); await w(240); chk("oyun bitdi", m.state == S.OVER); var rec: int = sv.record; chk("rekord", rec > 0)
	var f := ConfigFile.new(); f.load("user://miris.cfg"); chk("rekord diskdə", f.get_value("miris", "record", 0) == rec); var c1: int = sv.coins; await press("Davam et"); chk("davam et", sv.coins == c1 - 100 and m.hearts == 2); await w(120); chk("davam qaçış", m.state == S.RUN)
	m._game_over(); m.hearts = 0; m.state = S.DOWN; m._game_over(); await w(3); await press("Baş menyu"); chk("baş menyu", m.state == S.MENU)
	m.start_game(); await w(5); var e: Elders; for q in m.world.elders: if q.visible: e = q; break
	chk("ağsaqqallar yol kənarında", e != null and absf(e.global_position.x) > 3.0 and e.el.size() == 3)
	if e:
		clear(); var ez := e.global_position.z; var es := signf(e.global_position.x); m.set_process(false)
		for d in [["inek", 3.9, 0.0], ["at", 4.1, -5.2], ["dana", 3.9, 2.1], ["quzu", 4.0, -5.0]]:
			for sd in [-1.0, 1.0]: m.spawn.animal(d[0], sd * d[1], ez, sd * d[2]); var an: Animal = m.spawn.live[-1].node; chk("heyvan ağsaqqala dəymir " + d[0], an.position.x * es < 0.0 and an.tx * es < 2.4); clear()
		e.greeted = false; for q in 60: e.tick(0.016, ez + 13.0); await process_frame
		chk("salamlaşma", e.el.all(func(x: Dictionary) -> bool: return x.ap.assigned_animation == "Greet"))
		var sx := root.get_node("Sfx"); var snd: bool = sv.sound; sv.sound = true; for x in sx.pool: x.stop(); x.stream = null
		e.said = false; print("testdə sürət: ", m.speed); m.speed = 9.0; m.player.position.z = ez + 40.0; m._salam(); chk("uzaqdan salam yoxdur", not e.said)
		m.salam_t = 5.0; m.player.position.z = ez + 9.0; m._salam(); chk("fasilə bitməyib: söz deyilmir, əl eləyirlər", e.said and e.greeted and m.reply_t <= 0.0 and m.salam_t == 5.0); e.said = false; m.salam_t = 0.0
		m.player.position.z = ez + 9.0; m._salam(); var hits: int = sx.pool.filter(func(x: AudioStreamPlayer) -> bool: return x.stream == sx.streams["m_salam"]).size(); m._salam()
		chk("Miriş salam verir (bir dəfə)", e.said and sx.streams["m_salam"] != null and hits == 1 and sx.pool.filter(func(x: AudioStreamPlayer) -> bool: return x.stream == sx.streams["m_salam"]).size() == 1)
		chk("növbəti salam 15–34 san sonra", m.salam_t >= 15.0 and m.salam_t <= 34.0)
		var ax := func() -> int: return sx.pool.filter(func(x: AudioStreamPlayer) -> bool: return x.stream == sx.streams["a_xeyir"]).size()
		m.state = m.S.RUN; m._reply(0.5); chk("cavab salamdan əvvəl gəlmir", ax.call() == 0)
		m._reply(0.6); m._reply(2.0); chk("ağsaqqallar cavab verir (bir dəfə)", sx.streams["a_xeyir"] != null and ax.call() == 1)
		sv.sound = snd; m.set_process(true); m.to_menu()
	var sr := root.get_node("Sfx"); var so: bool = sv.sound; sv.sound = true
	for an in ["qoyun", "quzu", "essek", "it", "toyuq", "toyuq2"]:
		var real := true
		for q in 5: sr.play(an); real = real and sr.last.get(an, "") in sr.VAR[an]
		chk("real səs çalınır: " + an, real)
	sv.sound = so; m.to_menu(); await w(3); chk("giriş şəkli", m.hud.menu.get_child(1) is TextureRect and (m.hud.menu.get_child(1) as TextureRect).size.y >= m.hud.menu.size.y)
	var sf := root.get_node("Sfx"); root.get_node("Save").sound = true # real heyvan səsləri: hər variant səslənir, dalbadal təkrar yoxdur
	for k in ["inek", "keci", "xoruz"]:
		var heard := {}; var rep := false; var prev: AudioStream = null
		for q in 12:
			sf.play(k); var st: AudioStream = sf.pool[(sf.idx - 1 + sf.pool.size()) % sf.pool.size()].stream; heard[st] = 1; rep = rep or st == prev; prev = st
		chk("səs variantları " + k, heard.size() == sf.VAR[k].size() and not rep and not heard.has(null))
	for k in ["at", "dana"]: chk("səs " + k, sf.streams[k] != null and sf.streams[k].get_length() > 0.9)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
