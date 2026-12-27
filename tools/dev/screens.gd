extends SceneTree
# Hər vəziyyətin (tullanma, sürüşmə, yıxılma, menyular) şəkli.
var pre := ""
func snap(n: String, k := 3) -> void:
	RenderingServer.render_loop_enabled = true
	for i in k: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s_%s.png" % [pre, n])
func skip(n: int) -> void:
	RenderingServer.render_loop_enabled = false   # --fixed-fps ilə; CPU qənaəti
	for i in n: await process_frame
func _init() -> void:
	pre = OS.get_cmdline_user_args()[0]; var want := OS.get_cmdline_user_args()[1]
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 4: await process_frame
	var sv := root.get_node("Save"); sv.quality = 2; m.apply_quality()
	if want == "ui":
		await snap("menu", 5); m.hud.show_settings(); await snap("set"); m.hud.show_help(); await snap("help"); m.hud.close_panel(); m.start_game(); await skip(100); m.toggle_pause(); await snap("pause"); m.toggle_pause()
		m.coins = 130; m.hearts = 1; m.score = 900; m.state = m.S.RUN; m.player.fall(); m.hearts = 0; m.state = m.S.DOWN; m.t = 0.0; await skip(130); await snap("down"); m._game_over(); await skip(20); await snap("over"); m.do_continue(); await skip(75); await snap("cont")
	else:
		m.start_game(); m.world.tod = 0.1; await skip(100); m.spawn.reset(); m.spawn.cursor = -9999.0; var p: Player = m.player
		var z := func(d: float) -> float: return p.position.z - d
		m.spawn.solid("o_haybale", 0, z.call(6.2)); m.spawn.animal("inek", 3.0, z.call(13.0), 2.1); m.spawn.animal("dana", -2.4, z.call(9.0), -2.1); await skip(18); p.jump(); await skip(20); await snap("jump", 2)
		m.spawn.reset(); m.spawn.cursor = -9999.0; m.spawn.solid("o_beam", 0, z.call(6.5)); m.spawn.animal("at", -2.6, z.call(13.0), -2.1); m.spawn.animal("keci", 2.1, z.call(10.0)); await skip(26); p.slide(); await skip(14); await snap("slide", 2)
		m.spawn.reset(); m.spawn.cursor = -9999.0
		for i in 3: m.spawn.animal("qoyun", -2.1 + i * 0.3, z.call(9.0 + i * 1.6)); m.spawn.animal("quzu", 2.0 - i * 0.2, z.call(8.0 + i * 1.4), 2.0)
		m.spawn.animal("toyuq", 0.3, z.call(8.5)); m.spawn.animal("xoruz", -0.5, z.call(10.0)); m.spawn.animal("it", 0.8, z.call(12.5), 0.8); await snap("herd", 2)
		m.spawn.reset(); m.spawn.cursor = -9999.0; await skip(40); m.spawn.animal("essek", 0.0, z.call(4.0)); await skip(26); await snap("hit", 1); await skip(100); await snap("fall", 2); await skip(26); await snap("getup", 1)
	quit()
