extends SceneTree
# Skeyt: götürmək; yalnız oyunçu əmr verəndə uzanıb/hoppanmaq; əmrsiz skeytin itməsi; bitmək; botla uzun qaçış.
var m: Node; var ok := 0; var bad := 0; var sv: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func clear() -> void: m.spawn.reset(); m.spawn.cursor = -1.0e6
func start(st := 1) -> void:
	m.start_game(st); m.bride.next = 1.0e9; clear()
	while m.state != m.S.RUN: await w(1)
	clear(); m.player.invul = 0.0; m.speed = 11.0
func rise() -> void: # yıxılandan sonra qalxıb davam edir
	for i in 400:
		if m.state == m.S.RUN: break
		await w(1)
	clear(); m.hearts = 3; P_().position.y = 0.0; m.speed = 11.0
func P_() -> Node3D: return m.player
func ride() -> void: m.skate = m.SKATE; m.player.skate(true); m.player.invul = 0.0
func _init() -> void:
	await process_frame; sv = root.get_node("Save"); sv.sound = false; sv.weather = 1; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); var P: Node = m.player
	await start(); m.spawn.item("i_skeyt", 0, P.position.z - 1.5); await w(12)
	chk("götürülür", m.skate > 11.0 and P.skating and P.board.visible and P.ap.current_animation == "Skate"); await w(40); chk("taxtanın üstündədir", absf(P.model.position.y - P.DECK) < 0.02 and m.hud.bar["skate"].visible)
	for pass_ in [true, false]: # true: oyunçu aşağı sürüşdürür, false: heç nə etmir
		for q in [["o_beam", 9.0], ["o_washline", 9.0], ["o_cart", 9.0], ["b_slaqbaum", 9.0], ["b_temir", 9.0], ["b_banner", 9.0], ["inek", 9.0], ["at", 9.0], ["dana", 9.0], ["essek", 9.0], ["traktor", 26.0], ["qosqu", 26.0], ["c_sari", 26.0], ["c_avtobus", 26.0], ["c_yuk", 26.0]]:
			clear(); ride(); m.over_h = 0.0; P.slide_t = 0.0; await w(20); P.invul = 0.0; m.speed = 11.0; var k: String = q[0]; var z: float = P.position.z - q[1]; var lay := false; var top := 0.0; var s0: float = m.score
			if k.begins_with("o_") or k in ["b_slaqbaum", "b_temir", "b_banner"]: m.spawn.solid(k, 0, z)
			elif q[1] < 20.0: m.spawn.animal(k, 0.0, z)
			else: m.spawn.vehicle(k, 0, z)
			var o = m.spawn.live[-1]; var sent := false
			for i in 170:
				if pass_ and not sent and P.position.z - o.pos.z - o.hz < 5.0: sent = true; P.slide()
				if o.done: break
				await w(1); lay = lay or P.ap.current_animation == "Lie"; top = maxf(top, m.cam.position.y)
				if sent and P.pinned: P.jump()
			if pass_:
				chk("əmrlə altından keçir: " + k, lay and m.hearts == 3 and P.skating and m.score > s0 + 25.0 and not P.air); await w(75); chk("sonra qalxır: " + k, P.ap.current_animation == "Skate")
				if q[1] > 20.0: chk("kamera içindən keçmir %s %.2f" % [k, top], top > load("res://scripts/vehicle.gd").DEF[k].h + 0.15)
			else: chk("əmrsiz uzanmır, skeyt də, can da gedir: " + k, not lay and not P.skating and not P.board.visible and m.skate == 0.0 and m.hearts == 2 and m.state == m.S.DOWN); await rise(); chk("qalxıb qaçır: " + k, m.state == m.S.RUN and not P.skating)
	for k in ["o_haybale", "o_hurdle", "b_konus"]:
		for go in [true, false]:
			clear(); P.position.y = 0.0; ride(); await w(10); P.invul = 0.0; m.speed = 11.0; m.spawn.solid(k, 0, P.position.z - 9.0); var up := 0.0; var o = m.spawn.live[-1]; var sent := false
			for i in 75:
				if go and not sent and P.position.z - o.pos.z < 3.0: sent = true; P.jump()
				await w(1); up = maxf(up, P.position.y)
			chk("hoppanma yalnız əmrlə: %s %s" % [k, go], (up > 1.0) == go and P.skating == go and m.hearts == (3 if go else 2)); await rise()
	clear(); ride(); await w(30); P.jump(); await w(6); P.slide(); await w(25); chk("havada aşağı: düşüb uzanır", P.ap.current_animation == "Lie"); await w(80)
	clear(); ride(); m.bouquet_hit(); chk("buket sürəti kəsmir", m.speed > 9.0); m.skate = 0.1; await w(30); chk("vaxt bitir", not P.skating and not P.board.visible and P.ap.current_animation == "Run" and P.invul > 0.5 and P.model.position.y == 0.0)
	clear(); ride(); m.speed = 11.0; m.spawn.solid("o_beam", 0, P.position.z - 4.0); m.skate = 0.12; P.slide(); await w(90); chk("maneənin altında bitmir", m.hearts == 3 and not P.skating)
	clear(); ride(); m.skate = 9.0; m.speed = 11.0; m.spawn.solid("o_cart", 1, P.position.z - 1.0); P.invul = 0.0; P.shift(1); await w(14); chk("yandan toxunma: can da, skeyt də qalır", m.hearts == 3 and P.skating and P.lane == 1); await w(60)
	clear(); ride(); m.skate = 0.05; await w(5); chk("vaxt bitəndə can getmir", m.hearts == 3 and not P.skating and m.state == m.S.RUN)
	for st in [1, 2]: # bot da əmrlə oynayır
		m.start_game(st); m.village_end = false; m.bot = true
		for i in 3000:
			await w(1)
			if m.state == m.S.RUN and not P.skating: ride()
			m.tea = 0.0; m.skate = maxf(m.skate, 5.0) if P.skating else 0.0; m.hearts = 3
		chk("50 saniyə, səviyyə %d, %d m" % [st, m.dist], m.dist > 250.0)
	m.bot = false
	P.skate(false); m.start_game(1); chk("yeni oyunda skeyt yoxdur", not P.skating and m.skate == 0.0); m.skate = 5.0; P.skate(true); m.state = m.S.RUN; m._meet_begin(); chk("görüşdə düşür", not P.skating and m.skate == 0.0)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
