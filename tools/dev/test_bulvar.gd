extends SceneTree
# 3-cü səviyyə (Dənizkənarı Bulvar) və miniklər: seçim, bütün yol, skuter, skeyt, velosiped, can itməsi, sonu, rekord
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
func ready_run() -> void: # boş yol
	m.start_game(3); await w(75); m.spawn.reset(); m.spawn.cursor = -1.0e9; m.player.invul = 0.0; m.bride.next = 1e9; m.hearts = 3; m.rain_at = 1e9
func ride(k: String) -> void:
	m.spawn.item(k, m.player.lane - 1, m.player.position.z - 6.0); var n := 0
	while not (m.player.skating and Ride.ITEM[m.player.ride] == k) and n < 90: n += 1; await process_frame
	await w(3)
func past(o: Variant, act := "", at := 0.0) -> void: # maneənin üstünə get, at məsafədə hərəkət et
	var n := 0; var did := false
	while m.player.position.z - o.pos.z > -4.5 and m.state == m.S.RUN and n < 400:
		n += 1
		if act != "" and not did and m.player.position.z - o.pos.z < at: did = true; m.player.call(act)
		await process_frame
func _init() -> void:
	await process_frame; seed(int(OS.get_environment("SEED")) + 7); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; sv = root.get_node("Save"); sv.sound = false; sv.music = false; sv.quality = 1; sv.time_mode = 0; sv.weather = 1; sv.coins = 0; sv.record3 = 0; sv.record3_m = 0; sv.record2 = 0
	var R: GDScript = load("res://scripts/route.gd"); var RD: GDScript = load("res://scripts/ride.gd"); var W: Node = m.world; var SP: Node = m.spawn; var p: Node3D = m.player
	await press("OYNA"); await press("3. Bulvar"); chk("3-cü səviyyə", m.stage == 3 and m.home == 3 and R.bul and m.hud.route.visible and W.segs[0].type >= R.T0 + 15); await w(70); chk("qaçış başlayır", m.state == m.S.RUN)
	for i in R.last_seg() + 1:
		for h in R.HALF[R.type_at(i)]: chk("model b" + h, ResourceLoader.exists("res://models/b%s.glb" % h))
	for l in R.BUL_MARKS: chk("model " + l.n, ResourceLoader.exists("res://models/%s.glb" % l.n))
	for a in RD.RUN + RD.LOW: chk("hərəkət " + a, p.ap.has_animation(a))
	var mono := true; for i in 199: mono = mono and R.cruise(i * 10.0) <= R.cruise(i * 10.0 + 10.0) and R.tod(i * 10.0) <= R.tod(i * 10.0 + 10.0)
	chk("sürət və vaxt artır", mono and R.tod(1990.0) > 0.44)
	# bütün yol
	m.start_game(3); await w(70); var kinds := {}; var marks := {}; var cps := []; var holes := 0; var blocked := 0; var rows := 0; var n := 0; var t0 := Time.get_ticks_msec(); var mx := 0; var c0: int = sv.coins; var items := {}
	while m.stage == 3 and m.dist < 1960.0 and n < 9000:
		n += 1; m.player.invul = 9.0; m.magnet = 0.0; await process_frame
		if not m.cp_m in cps: cps.append(m.cp_m)
		if n % 10: continue
		for k in W.marks: marks[k] = true
		mx = maxi(mx, (W.get("free") as Dictionary).size() + W.segs.size()); var z: float = p.position.z; var cov := false
		for s in W.segs: cov = cov or absf(s.z - (z - 30.0)) <= 20.01
		if not cov: holes += 1
		for o in SP.live:
			if o.group == "item": items[o.kind] = true
			elif o.group != "coin": kinds[o.kind] = true
			if o.group != "solid" or o.y0 > 0.5 or o.pos.z > z - 20.0: continue
			rows += 1; var hi := {}
			for q in SP.live:
				if q.group == "solid" and absf(q.pos.z - o.pos.z) < 1.6 and q.y0 < 0.5: hi[roundi(q.pos.x / 2.1)] = maxf(hi.get(roundi(q.pos.x / 2.1), 0.0), q.y1)
			if hi.size() == 3 and hi.values().min() > 1.0: blocked += 1
	print("yol ", n, " kadr, ", Time.get_ticks_msec() - t0, " ms, seqment ən çox ", mx, ", növlər ", kinds.keys(), " ", items.keys()); chk("yol sona çatır", m.dist >= 1960.0); chk("boşluq yoxdur", holes == 0); chk("keçilməz sətir yoxdur", blocked == 0 and rows > 60); chk("yaddaşda az seqment", mx <= 16); chk("4 hissə", cps == [0.0, 500.0, 1000.0, 1500.0])
	for l in R.BUL_MARKS: chk("görünür " + l.n, marks.has(l.n))
	for k in ["v_skamya", "v_gul", "v_kafe", "v_dondurma", "v_lent", "v_isiqlar", "v_samokat", "v_samokat2", "v_qatar"]: chk("çıxır " + k, kinds.has(k))
	for k in RD.ITEM: chk("minik çıxır " + k, items.has(k))
	chk("kənd və şəhər maneəsi yoxdur", not kinds.keys().any(func(k: String) -> bool: return k.begins_with("o_") or k.begins_with("c_")))
	# sonu: yumşaq keçid, mükafat, kənd
	m.score = 4000.0; m.coins = 11; m.hearts = 2; c0 = sv.coins; var tot: int = m.total(); n = 0
	while m.stage == 3 and n < 200: n += 1; m.coins = 11 if not m.ending else m.coins; await process_frame
	chk("bulvardan sonra kənd", m.stage == 1 and m.lap == 1 and not R.bul and W.segs[0].type < R.T0 and W.marks.is_empty() and not m.hud.route.visible); chk("mükafat", sv.coins == c0 + 311); chk("rekord 3", sv.record3 >= 4000 and sv.record3_m >= 1970 and sv.record2 == 0); chk("xal, can, yol davam edir", m.score >= 4000.0 and m.hearts == 2 and m.total() >= tot); await w(100); chk("kənddə qaçır", m.state == m.S.RUN and not is_instance_valid(m.hud.veil))
	# miniklər
	for k in 3:
		await ready_run(); await ride(RD.ITEM[k]); chk("minir " + RD.NAME[k], p.skating and p.ride == k and p.board.visible and p.ap.current_animation == RD.RUN[k] and (m.hud.bar.skate.get_child(0) as Label).text == RD.NAME[k])
		chk("bir minik görünür", p.rides.filter(func(r: Node3D) -> bool: return r.visible).size() == 1)
		p.slide(); await w(6); chk("əyilir " + RD.NAME[k], p.ap.current_animation == RD.LOW[k] and p.height() < 1.25); await w(70)
		for h in ["v_lent", "v_isiqlar"]: m.skate = 9.0; SP.solid(h, 0, p.position.z - 30.0); await past(SP.live[-1], "slide", 7.0); chk("%s altından keçir %s" % [RD.NAME[k], h], m.state == m.S.RUN and m.hearts == 3 and p.skating)
		await w(40); m.skate = 9.0; SP.solid("v_skamya", 0, p.position.z - 30.0); await past(SP.live[-1], "jump", 4.5); chk(RD.NAME[k] + " skamyadan tullanır", m.hearts == 3 and p.skating); await w(40)
		m.skate = 0.03; await w(6); chk(RD.NAME[k] + " vaxtı bitəndə can getmir", m.hearts == 3 and not p.skating and not p.board.visible and m.state == m.S.RUN); await w(120); m.player.invul = 0.0
		await ride(RD.ITEM[k]); SP.solid("v_skamya", 0, p.position.z - 24.0); await past(SP.live[-1]); chk(RD.NAME[k] + " dəyəndə minik də, can da gedir", m.hearts == 2 and not p.skating and m.skate == 0.0 and m.state == m.S.DOWN)
	# skeyt altından, velosiped üstündən
	for k in ["v_kafe", "v_dondurma"]:
		await ready_run(); await ride("i_skeyt"); SP.solid(k, 0, p.position.z - 30.0); await past(SP.live[-1], "slide", 7.0); chk("skeyt altından " + k, m.hearts == 3 and p.skating)
		await ready_run(); await ride("i_velo"); SP.solid(k, 0, p.position.z - 34.0); await past(SP.live[-1], "jump", 8.2); chk("velosiped üstündən " + k, m.hearts == 3 and p.skating)
		await ready_run(); await ride("i_skuter"); SP.solid(k, 0, p.position.z - 30.0); await past(SP.live[-1], "slide", 7.0); chk("skuter altından keçmir " + k, m.hearts == 2 and not p.skating)
	await ready_run(); await ride("i_velo"); m.spawn.vehicle("v_qatar", 0, p.position.z - 45.0); var qo: Variant = SP.live[-1]; var nn := 0
	while p.position.z - qo.pos.z > (m.speed + qo.node.vel.z) * 0.46 and nn < 300: nn += 1; await process_frame
	p.jump(); await w(70); chk("velosiped qatarın üstündən", m.hearts == 3 and p.skating)
	# skuter: sürət və ikiqat xal; minik dəyişmək
	await ready_run(); await w(120); var v0: float = m.speed; await ride("i_skuter"); await w(60); chk("skuter sürətlidir", m.speed > v0 + 2.0); var s0: float = m.score; var d0: float = m.dist; await w(30); chk("skuterdə xal 2×", absf((m.score - s0) / (m.dist - d0) - 2.0) < 0.05)
	await ride("i_velo"); chk("skuterdən velosipedə", p.ride == 2 and p.rides[2].visible and not p.rides[1].visible); var a0: float = p.board.get_meta("w")[0].rotation.x; await w(2); chk("təkər fırlanır", p.board.get_meta("w")[0].rotation.x != a0)
	m.start_game(1); await w(3); chk("yeni oyunda minik yoxdur", not p.skating and not p.rides.any(func(r: Node3D) -> bool: return r.visible) and not R.bul)
	# yoxlama nöqtəsi, menyu
	m.start_game(3, 1490.0, 300.0); await w(75); n = 0
	while m.part < 3 and n < 200: n += 1; p.invul = 9.0; await process_frame
	m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(4); await press("Şeytan çarxı – oradan başla"); chk("nöqtədən başlayır", m.stage == 3 and m.dist >= 1500.0 and m.dist < 1503.0 and R.bul)
	n = 0
	while not m.ending and n < 3000: n += 1; p.invul = 9.0; await process_frame
	m.to_menu(); await w(60); chk("keçid vaxtı menyu", m.state == m.S.MENU and m.stage == 1 and m.lap == 0 and not R.bul); m.start_game(2); await w(80); chk("Bakı yenə işləyir", m.stage == 2 and not R.bul and W.segs[0].type >= R.T0 and W.segs[0].type < R.T0 + 15 and not (W.get("free") as Dictionary).keys().any(func(q: int) -> bool: return q >= R.T0 + 15))
	# bot canlı oynayır
	seed(5); m.start_game(3); m.bot = true; n = 0
	while m.stage == 3 and m.dist < 900.0 and n < 6000: n += 1; await process_frame; if m.state == m.S.DOWN: m.hearts = 3
	print("bot ", int(m.dist), " m, ", n, " kadr"); chk("bot keçir", m.dist >= 900.0)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
