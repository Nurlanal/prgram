extends SceneTree
# Skeyt: götürmək, uzanıb altından keçmək, alçaq maneədən hoppanmaq, bitmək, uzun qaçışda yıxılmamaq.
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
func ride() -> void: m.skate = m.SKATE; m.player.skate(true); m.player.invul = 0.0
func _init() -> void:
	await process_frame; sv = root.get_node("Save"); sv.sound = false; sv.weather = 1; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3); var P: Node = m.player
	await start(); m.spawn.item("i_skeyt", 0, P.position.z - 1.5); await w(12)
	chk("götürülür", m.skate > 11.0 and P.skating and P.board.visible and P.ap.current_animation == "Skate"); await w(40); chk("taxtanın üstündədir", absf(P.model.position.y - P.DECK) < 0.02 and m.hud.bar["skate"].visible)
	for k in ["o_beam", "o_washline", "o_cart", "b_slaqbaum", "b_temir", "b_banner"]:
		clear(); ride(); P.position.y = 0.0; m.spawn.solid(k, 0, P.position.z - 9.0); var lay := false; var s0: float = m.score
		for i in 80: await w(1); lay = lay or (P.ap.current_animation == "Lie" and P.height() < 0.7)
		chk("uzanıb keçir: " + k, lay and m.hearts == 3 and m.state == m.S.RUN and m.score > s0 + 25.0); chk("sonra qalxır: " + k, P.ap.current_animation == "Skate")
	for k in ["inek", "at", "dana", "essek"]:
		clear(); ride(); m.spawn.animal(k, 0.0, P.position.z - 9.0); var lay := false
		for i in 80: await w(1); lay = lay or P.ap.current_animation == "Lie"
		chk("heyvanın altından: " + k, lay and m.hearts == 3)
	for k in ["traktor", "qosqu", "c_sari", "c_avtobus", "c_yuk"]:
		clear(); ride(); m.spawn.vehicle(k, 0, P.position.z - 26.0); var lay := false; var top := 0.0
		for i in 130: await w(1); lay = lay or P.ap.current_animation == "Lie"; top = maxf(top, m.cam.position.y)
		chk("maşının altından: " + k, lay and m.hearts == 3 and m.state == m.S.RUN); chk("kamera içindən keçmir %s %.2f" % [k, top], top > load("res://scripts/vehicle.gd").DEF[k].h + 0.15)
	for k in ["o_haybale", "o_hurdle", "b_konus"]:
		clear(); ride(); m.spawn.solid(k, 0, P.position.z - 9.0); var up := 0.0
		for i in 80: await w(1); up = maxf(up, P.position.y)
		chk("hoppanır: " + k, up > 1.0 and m.hearts == 3)
	clear(); ride(); m.spawn.solid("o_beam", 0, P.position.z - 9.0); P.jump(); await w(80); chk("havada olanda da uzanır", m.hearts == 3)
	clear(); ride(); m.spawn.solid("o_cart", 1, P.position.z - 9.0); var l2 := false
	for i in 60: await w(1); l2 = l2 or P.ap.current_animation == "Lie"
	chk("yan zolaqdakına uzanmır", not l2)
	clear(); ride(); m.bouquet_hit(); chk("buket sürəti kəsmir", m.speed > 9.0); m.skate = 0.1; await w(30); chk("vaxt bitir", not P.skating and not P.board.visible and P.ap.current_animation == "Run" and P.invul > 0.5 and P.model.position.y == 0.0)
	clear(); ride(); m.skate = 0.12; m.spawn.solid("o_beam", 0, P.position.z - 4.0); await w(70); chk("maneənin altında bitmir", m.hearts == 3 and not P.skating)
	# uzun qaçış: skeytdə heç vaxt yıxılmır (kənd və şəhər)
	for st in [1, 2]:
		m.start_game(st); m.village_end = false; var shifts := 0
		for i in 4200:
			await w(1)
			if m.state == m.S.RUN:
				ride(); m.tea = 0.0
				if i % 37 == 0: P.shift([-1, 1].pick_random()); shifts += 1
		chk("70 saniyə yıxılmır, səviyyə %d, %d m" % [st, m.dist], m.hearts == 3 and m.dist > 500.0 and shifts > 50)
	P.skate(false); m.start_game(1); chk("yeni oyunda skeyt yoxdur", not P.skating and m.skate == 0.0); m.skate = 5.0; P.skate(true); m.state = m.S.RUN; m._meet_begin(); chk("görüşdə düşür", not P.skating and m.skate == 0.0)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
