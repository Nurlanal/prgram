extends SceneTree
# 2-ci səviyyə (Bakıya qaçış) sınaqları: seçim, keçid, hissələr, maneələr, yoxlama nöqtəsi, finiş, mükafat, yaddaş
var ok := 0; var bad := 0; var m: Node; var sv: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("SƏHV: ", n)
func w(n: int) -> void: for i in n: await process_frame
func btn(t: String, r: Node = null) -> Button:
	for c in (r if r else root).get_children():
		if c is Button and c.text == t and c.is_visible_in_tree(): return c
		var q := btn(t, c); if q: return q
	return null
func press(t: String) -> void: var b := btn(t); chk("düymə var: " + t, b != null); if b: b.pressed.emit(); await w(2)
func run_to(d: float) -> void:
	var n := 0
	while m.dist < d and m.state in [m.S.RUN, m.S.INTRO] and n < 6000: n += 1; m.player.invul = 9.0; await process_frame
func _init() -> void:
	await process_frame; seed(11); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; sv = root.get_node("Save"); sv.sound = false; sv.music = false; sv.quality = 1; sv.time_mode = 0; sv.weather = 1; sv.coins = 0; sv.owned = [[0], [0], [0], [0]]; sv.worn = [0, 0, 0, 0]; sv.record2 = 0;
	var R: GDScript = load("res://scripts/route.gd"); var W: Node = m.world; var SP: Node = m.spawn
	# seçim ekranı
	await press("OYNA"); chk("OYNA oyunu dərhal başlatmır", m.state == m.S.MENU); await press("Geri"); chk("Geri menyuya qaytarır", btn("OYNA") != null); await press("OYNA"); await press("1. Kənd"); chk("1-ci səviyyə", m.stage == 1 and m.state == m.S.INTRO and not m.hud.route.visible and not W.city(-1000.0))
	m.to_menu(); await w(2); await press("OYNA"); await press("2. Bakı"); chk("2-ci səviyyə", m.stage == 2 and m.state == m.S.INTRO and m.hud.route.visible); chk("ilk seqment Lökbatandır", W.segs[0].type >= R.T0 and R.last_part(W.segs[0].type - R.T0) == 0); await w(70); chk("qaçış başlayır", m.state == m.S.RUN)
	# demo keçidləri
	var D: GDScript = load("res://scripts/demo.gd"); chk("demo adi oyunda bağlıdır", not D.on() and m.hud.panel == null); m.to_menu(); await w(2)
	for i in D.SPOTS.size():
		m.hud.show_spots(); await w(1); await press(D.SPOTS[i][0])
		if D.SPOTS[i][1] < 0: chk("keçid: tapşırıqlar", m.hud.panel != null and m.hud.panel.has_meta("qst") and root.get_node("Save").q_list[0][3] > 0.0); m.hud.close_panel(); await w(2); continue
		if D.SPOTS[i][1] == 0: await w(20); chk("keçid: " + D.SPOTS[i][0], m.dressing and m.player.mat.get_shader_parameter("expr") == 2.0); m.hud._dress_done(); await w(2); continue
		await w(70); chk("keçid: " + D.SPOTS[i][0], m.stage == D.SPOTS[i][1] and m.dist >= D.SPOTS[i][2] and m.dist < D.SPOTS[i][2] + 30.0 and m.state in [m.S.RUN, m.S.MEET] and m.hud.panel == null)
	m.jump(4)
	for i in 300:
		if m.state == m.S.RUN: break
		await w(1)
	await w(5); chk("demo: ilk düzülüş köynək ipidir", m.spawn.live.any(func(o: Variant) -> bool: return o.kind == "o_washline"))
	var low := 9.0; var ip: Node = (load("res://models/o_washline.glb") as PackedScene).instantiate(); for q in ip.find_children("*", "MeshInstance3D", true, false):
		for si in q.mesh.get_surface_count():
			for v in q.mesh.surface_get_arrays(si)[Mesh.ARRAY_VERTEX]: if absf(v.x) < 3.4: low = minf(low, v.y)
	ip.free(); chk("köynəklərin altından sürüşmək olur", low > 1.12 and low < 1.35)
	m.jump(4); await w(5); m.restart(); chk("yenidən başla həmin yerdən", m.dist == D.SPOTS[4][2] and m.spot == 4); m.start_game(1); chk("adi oyun əvvəldən", m.dist == 0.0 and m.spot == -1); m.start_game(2)
	# marşrut cədvəli
	var good := true; for i in R.LAST_SEG + 1:
		for h in R.HALF[R.type_at(i)]: good = good and ResourceLoader.exists("res://models/b%s.glb" % h)
	for l in R.MARKS: good = good and ResourceLoader.exists("res://models/%s.glb" % l.n)
	chk("bütün modellər var", good); chk("hissə sərhədləri", R.part(499.0) == 0 and R.part(500.0) == 1 and R.part(2999.0) == 5 and R.part(9999.0) == 5)
	var pr := 0.0; var mono := true; for i in 300: var c: float = R.cruise(i * 10.0); mono = mono and c >= pr - 0.001; pr = c
	chk("sürət yalnız artır", mono and R.cruise(0.0) >= 18.0 and R.cruise(2999.0) > R.cruise(10.0) + 4.0); mono = true; pr = 0.0; for i in 300: var c: float = R.tod(i * 10.0); mono = mono and c >= pr; pr = c
	chk("günorta → gecə", mono and R.tod(0.0) < 0.15 and R.tod(3000.0) > 0.58)
	# bütün yolu gedib: hər sətirdə keçid var, yaddaş, hissə adları
	m.start_game(2); m.bot = false; await w(70); m.player.invul = 1e9; var kinds := {}; var blocked := 0; var rows := 0; var maxseg := 0; var seen := {}; var marks := {}; var cps := []; var holes := 0; var n := 0; var t0 := Time.get_ticks_msec(); var lit := 0.0
	while m.dist < 2940.0 and n < 14000:
		n += 1; m.player.invul = 9.0; m.magnet = 0.0; await process_frame
		if not m.cp_m in cps: cps.append(m.cp_m)
		if n % 10 == 0:
			for k in W.marks: marks[k] = true
			maxseg = maxi(maxseg, (W.get("free") as Dictionary).keys().filter(func(q: int) -> bool: return q >= R.T0).size() + W.segs.size()); lit = maxf(lit, W.night)
			var z: float = m.player.position.z; var cov := false
			for s in W.segs: cov = cov or absf(s.z - (z - 30.0)) <= 20.01
			if not cov: holes += 1
			for o in SP.live: # dayanan maneələr: eyni yerdə üç hündür maneə olmaz
				if o.group == "solid" and not seen.has(o.node.get_instance_id()): kinds[o.kind] = true
				elif o.group in ["vehicle", "animal"]: kinds[o.kind] = true
			for o in SP.live:
				if o.group != "solid" or o.y0 > 0.5 or o.pos.z > z - 20.0: continue
				rows += 1; var hi := {}
				for q in SP.live:
					if q.group == "solid" and absf(q.pos.z - o.pos.z) < 1.5 and q.y0 < 0.5: hi[roundi(q.pos.x / 2.1)] = maxf(hi.get(roundi(q.pos.x / 2.1), 0.0), q.y1)
				if hi.size() == 3 and hi.values().min() > 1.0: blocked += 1
	print("yol: ", n, " kadr, ", Time.get_ticks_msec() - t0, " ms, seqment yaddaşda ən çox ", maxseg, ", maneə növü ", kinds.keys()); chk("yol sona çatır", m.dist >= 2940.0); chk("keçilməz sətir yoxdur", blocked == 0 and rows > 100); chk("yolda boşluq yoxdur", holes == 0); chk("yaddaşda az seqment", maxseg <= 16); chk("gecə olur", lit > 0.9)
	chk("6 yoxlama nöqtəsi", cps == [0.0, 500.0, 1000.0, 1500.0, 2000.0, 2500.0]); for l in R.MARKS: chk("görünür: " + l.n, marks.has(l.n))
	for k in ["b_konus", "b_blok", "b_cuxur", "b_yesik", "b_slaqbaum", "b_temir", "b_banner", "c_sari", "c_taksi", "c_marsrut", "c_avtobus", "c_yuk", "c_moped", "piyada1", "piyada2", "pisik"]: chk("çıxır: " + k, kinds.has(k))
	chk("kənd maneəsi yoxdur", not kinds.has("o_beam") and not kinds.has("traktor") and not kinds.has("inek"))
	# 28 Mall: ağsaqqal, söhbət, yeni dövrə (finiş yoxdur)
	m.score = 5000.0; m.coins = 40; var c0: int = sv.coins; var tot: int; n = 0
	while m.state == m.S.RUN and n < 900: n += 1; m.player.invul = 9.0; m.coins = 40; await process_frame
	chk("28 Malla çatır", m.state == m.S.MEET and W.host != null); n = 0
	while m.said == 0 and n < 900: n += 1; await process_frame
	var ho: Vector3 = W.host.global_position - m.player.position; chk("ağsaqqalla üz-üzə dayanır", n < 900 and m.speed == 0.0 and absf(ho.x) < 0.1 and ho.z < -1.0 and ho.z > -1.6 and absf(W.host.rotation.y) < 0.1); chk("ağsaqqal baxır", W.host.ap.current_animation == "Ask"); chk("Miriş görünür", m.player.visible and m.player.model.visible); chk("qapı açılıb", W.marks["y_mall"].get_node("qapi1").position.x > 3.0)
	chk("mükafat", sv.coins == c0 + 540 and m.coins == 0); chk("rekord 2", sv.record2 >= 5000 and sv.record2_m >= 2980); chk("geyim hədiyyəsi", 5 in sv.owned[1] and 5 in sv.owned[0])
	chk("ilk söz Mirişindir", m.TALK[0][1] == "m_dede" and not root.get_node("Sfx").streams.has("a_kim"))
	for q in m.TALK: chk("səs var: " + q[1], root.get_node("Sfx").streams.get(q[1]) != null)
	while m.said < 1: await process_frame
	await w(3); chk("Miriş danışır", m.player.ap.current_animation == "Mine" and m.hud.line.find_children("*", "Label", true, false).any(func(l: Label) -> bool: return "Mənəm e" in l.text)); m.toggle_pause(); var at: float = m.t; chk("söhbətdə fasilə olur", paused and btn("Davam et") != null); await w(20); chk("fasilədə söhbət dayanır", is_equal_approx(m.t, at)); await press("Davam et"); chk("fasilə bitir", not paused)
	while m.said < 2: await process_frame
	await w(3); chk("ağsaqqal cavab verir", W.host.ap.current_animation == "Grown" and m.hud.line.find_children("*", "Label", true, false).any(func(l: Label) -> bool: return "böyük oğlan" in l.text))
	m.hearts = 2; tot = m.total(); n = 0
	while m.state == m.S.MEET and n < 900: n += 1; await process_frame
	print("söhbət ", n, " kadr"); chk("söhbətin sonunda Bulvar", m.lap == 0 and m.stage == 3 and m.state == m.S.INTRO and n > 200 and n < 400); chk("nəticə ekranı yoxdur", m.hud.panel == null and m.hud.game.visible)
	chk("xal, can və yol davam edir", m.score >= 5000.0 and m.hearts == 2 and absi(m.total() - tot) <= 1 and m.dist < 2.0); chk("bulvar açıldı", R.bul and W.segs[0].type >= R.T0 + 15 and not W.marks.has("y_mall") and m.hud.route.visible); await w(4); chk("söhbət bağlandı", m.hud.line == null and root.get_node("Sfx").duck == 1.0)
	for i in 420: m.player.invul = 9.0; await process_frame
	W.base += 1960.0 - W.route(m.player.position.z); n = 0
	while m.lap == 0 and n < 200: n += 1; m.player.invul = 9.0; await process_frame
	chk("bulvardan sonra kənd", m.lap == 1 and m.stage == 1 and not R.bul and not W.city(0.0) and W.segs[0].type < R.T0 and W.marks.is_empty() and not m.hud.route.visible)
	for i in 420: m.player.invul = 9.0; await process_frame
	chk("ikinci dövrədə qaçış", m.state == m.S.RUN and m.speed > 17.0 and m.total() > tot + 60); chk("ağsaqqal obyekti qalmır", W.host == null)
	# ikinci dövrə: yenidən Bakı, yenidən söhbət, bu dəfə “Keç”
	m.dist = 1330.0; m.level = 5; n = 0
	while m.stage == 1 and n < 2500: n += 1; m.player.invul = 9.0; await process_frame
	chk("ikinci dövrədə Bakı", m.stage == 2 and m.lap == 1 and m.total() > tot + 1400 and m.score >= 5000.0); tot = m.total(); m.odo += 100.0; chk("yol sayğacı", m.total() == tot + 100)
	m.start_game(2, 2960.0); m.lap = 1; m.hearts = 3; n = 0
	while m.said == 0 and n < 1500: n += 1; m.player.invul = 9.0; await process_frame
	await w(20); await press("Keç"); n = 0
	while m.stage == 2 and n < 60: n += 1; await process_frame
	chk("Keç bulvarı açır", m.stage == 3 and n < 60); await w(50); chk("qaranlıq açılır", not is_instance_valid(m.hud.veil))
	m.start_game(2, 2960.0); n = 0
	while m.said == 0 and n < 1500: n += 1; m.player.invul = 9.0; await process_frame
	m.to_menu(); await w(3); chk("söhbətdən menyuya", m.state == m.S.MENU and m.hud.line == null and W.marks.is_empty()); m.start_game(2)
	var DR: GDScript = load("res://scripts/dress.gd"); sv.worn = [5, 5, 0, 0]; m.player.dress.wear(sv.worn); await w(2); chk("şlyapa geyilir", m.player.dress.hats["h_slyapa"].visible and DR.ITEMS[1][5].p < 0)
	m.start_game(); chk("yenidən qaç", m.stage == 2 and m.dist == 0.0 and m.player.visible and m.state == m.S.INTRO); await w(80)
	# yıxılma və yoxlama nöqtəsi
	m.start_game(2, 1480.0, 700.0); await w(70); await run_to(1530.0); chk("Bayıl nöqtəsi", m.cp_m == 1500.0 and m.part == 3); m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(5); chk("uduzma", m.state == m.S.OVER); var bn := btn("%s – oradan başla" % R.NAMES[3]); chk("nöqtə düyməsi", bn != null); if bn: bn.pressed.emit()
	await w(3); chk("nöqtədən başlayır", m.stage == 2 and absf(m.dist - 1500.0) < 1.0 and m.score >= 600.0 and m.state == m.S.INTRO); await w(80); chk("nöqtədən sonra qaçır", m.state == m.S.RUN and m.dist > 1500.0); chk("tod uyğun", absf(W.tod - R.tod(m.dist)) < 0.03)
	m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(4); sv.coins = 500; m.do_continue(); await w(5); chk("manatla davam", m.state != m.S.OVER and m.stage == 2)
	# kənddən keçid
	m.to_menu(); await w(3); chk("menyu kəndə qayıdır", m.stage == 1 and m.state == m.S.MENU and W.marks.is_empty() and not W.city(0.0) and W.segs[0].type < R.T0)
	m.start_game(1); await w(70); m.dist = 1330.0; m.level = 5; m.coins = 7; c0 = sv.coins; n = 0; 
	while m.stage == 1 and n < 2500: n += 1; m.player.invul = 9.0; await process_frame
	print("keçid ", n, " kadr"); chk("kənddən şəhərə keçid", m.stage == 2 and m.state == m.S.RUN and m.dist < 30.0 and m.total() > 1330 and m.hud.route.visible); chk("kənd rekordu yazıldı", sv.record_m >= 1450 and sv.coins >= c0 + 107); chk("hündür dağ yox olur", W.city(m.player.position.z)); n = 0
	while m.dist < 560.0 and n < 3000: n += 1; m.player.invul = 9.0; await process_frame
	chk("keçiddən sonra qaçış davam edir", m.dist >= 560.0 and m.part == 1); var old := false; for s in W.segs: old = old or s.type < R.T0
	chk("kənd seqmentləri getdi", not old and (W.get("free") as Dictionary).keys().filter(func(q: int) -> bool: return q < R.T0).is_empty()); chk("dağ görünmür", not W.mount.visible and W.ufuq.visible)
	m.to_menu(); await w(2); m.start_game(1); await w(80); chk("kənd yenə işləyir", m.stage == 1 and m.state == m.S.RUN and W.mount.visible and not W.ufuq.visible and m.world.elders.any(func(e: Node3D) -> bool: return e.visible))
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
