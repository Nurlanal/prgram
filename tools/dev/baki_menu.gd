extends SceneTree
# Səviyyə seçimi, kənddən keçid, finiş və nəticə ekranlarının şəkilləri: -- <ön ad> <menu|kecid|finis>
var m: Node; var a: PackedStringArray; var i := 0
func snap() -> void:
	RenderingServer.render_loop_enabled = true; for q in 4: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [a[0], i]); i += 1; RenderingServer.render_loop_enabled = false
func w(n: int) -> void: for q in n: await process_frame
func _init() -> void:
	await process_frame; a = OS.get_cmdline_user_args(); RenderingServer.render_loop_enabled = false; seed(7); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; var sv := root.get_node("Save"); m.guard.set_process(false); sv.safe = 0; sv.quality = 2; m.apply_quality(); sv.weather = 1; sv.time_mode = 0; await w(5)
	if a[1] == "menu":
		sv.stars2 = 2; sv.record2 = 4210; sv.record2_m = 1730; m.hud.show_levels(); await w(3); await snap()
		m.start_game(2, 1500.0); await w(200); m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(30); await snap()
	elif a[1] == "kecid":
		m.start_game(1); await w(80); m.bot = true; m.dist = 1335.0; m.level = 5; m.world.tod = 0.9
		while m.world.gate < -1e8 or m.player.position.z - m.world.gate > 38.0: m.player.invul = 1.0; await process_frame
		await snap()
		while m.stage == 1: m.player.invul = 1.0; await process_frame
		m.player.invul = 1.0; await w(25); await snap()
	else:
		m.start_game(2, 2880.0); m.bot = true
		while m.dist < 2952.0: m.player.invul = 1.0; await process_frame
		await snap()
		while m.state != m.S.FIN: await process_frame
		await w(20); await snap()
		while m.world.route(m.player.position.z) < 3021.0: await process_frame
		await snap()
		while m.world.route(m.player.position.z) < 3025.5: await process_frame
		await snap()
		while m.player.visible: await process_frame
		await w(135); await snap(); m.bot = false; await w(110); await snap()
	quit()
