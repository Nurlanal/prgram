extends SceneTree
# -- --bot <toxum> <saniyə> [səviyyə 1|2] ; 2-ci səviyyədə finişlər də sayılır
# Başsız dözümlülük sınağı: bot N oyun saniyəsi oynayır; xətalar, hovuz ölçüsü, ölüm sayı.
func _init() -> void:
	await process_frame; seed(int(OS.get_cmdline_user_args()[1])); var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var st := int(OS.get_cmdline_user_args()[3]) if OS.get_cmdline_user_args().size() > 3 else 1; m.start_game(st); m.village_end = false; var fin := 0; var was := false; var games := 0; var best := 0.0; var falls := 0; var ph := 3; var causes := {}
	for i in int(OS.get_cmdline_user_args()[2]) * 60:
		await process_frame
		if m.hearts < ph:
			falls += 1
			for o in m.spawn.live:
				if o.done and o.group in ["solid", "animal"] and absf(o.pos.z - m.player.position.z) < 3.0: causes[o.kind] = causes.get(o.kind, 0) + 1
		if m.state == m.S.FIN and not was: fin += 1
		was = m.state == m.S.FIN; ph = m.hearts; best = maxf(best, m.dist)
		if m.state == m.S.OVER: games += 1; m.start_game(st); ph = 3
	print("finiş %d" % fin); print("SOAK oyun:%d yıxılma:%d ən uzaq:%d m rekord:%d düyün:%d canlı:%d obyekt:%d səbəb:%s" % [games, falls, best, root.get_node("Save").record, root.get_tree().get_node_count(), m.spawn.live.size(), Performance.get_monitor(Performance.OBJECT_COUNT), causes]); quit()
