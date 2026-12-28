extends SceneTree
# Dözüm sınağı: telefon rejimində (LVL, Save.safe=1) uzun qaçış. -- <səviyyə> <kadr> ; yaddaş, düyün sayı və itən yol yoxlanır
func _init() -> void:
	await process_frame; var a := OS.get_cmdline_user_args(); seed(int(OS.get_environment("SEED")) + 11); var sv := root.get_node("Save"); sv.sound = false; sv.runs = 9; sv.quality = 1; sv.safe = 1; sv.weather = 0; sv.time_mode = 0; sv.lvl = int(OS.get_environment("LVL")) if OS.has_environment("LVL") else 2
	var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; m.guard.set_process(false); m.apply_quality(); m.hud.close_panel(); var lv := int(a[0]); m.start_game(lv); m.bot = true
	var N := int(a[1]); var st := {}; var overs := 0; var far := 0.0; var last := -1.0; var stuck := 0; var bad := []
	for i in N:
		if i < N / 2: m.player.invul = 1.0 # birinci yarıda ölümsüz (uzaq məsafə), ikincidə adi oyun
		await process_frame; var P: Node3D = m.player; st[m.S.keys()[m.state]] = st.get(m.S.keys()[m.state], 0) + 1; far = maxf(far, m.dist)
		if not P.position.is_finite() or absf(P.position.x) > 4.0 or P.position.y < -0.5 or P.position.y > 9.0: bad.append("%d yer %s" % [i, P.position])
		stuck = stuck + 1 if is_equal_approx(m.dist, last) else 0; last = m.dist
		if stuck == 600: overs += 1; stuck = 0; m.start_game(lv); m.bot = true
		if i % (N / 6) == 0: print("kadr %d mərhələ %d  %d m  düyün %d  yetim %d  yaddaş %.1f MB" % [i, m.stage, m.dist, Performance.get_monitor(Performance.OBJECT_NODE_COUNT), Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT), Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0])
	print("SON ən uzaq %d m, məğlubiyyət %d, hallar %s, pis %d %s" % [far, overs, st, bad.size(), bad.slice(0, 3)]); quit()
