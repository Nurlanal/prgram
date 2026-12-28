extends SceneTree
# 2-ci (LV=3 ilə 3-cü) səviyyənin şəkilləri: -- <ön ad> <keyfiyyət> <metr ...>   (--fixed-fps 60, xvfb ilə). Bot metrdən 3.5 saniyə əvvəl başlayıb qaçır.
func _init() -> void:
	await process_frame; var a := OS.get_cmdline_user_args(); RenderingServer.render_loop_enabled = false; seed(int(OS.get_environment("SEED")) + 5); var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; var sv := root.get_node("Save"); sv.safe = 0; m.guard.set_process(false); sv.quality = int(a[1]); m.apply_quality(); sv.weather = int(OS.get_environment("HAVA")) if OS.has_environment("HAVA") else 1; sv.time_mode = 0
	for i in range(2, a.size()):
		var d := float(a[i]); m.start_game(int(OS.get_environment("LV")) if OS.has_environment("LV") else 2, maxf(0.0, d - 60.0)); m.bot = true; var n := 0
		while m.dist < d and n < 900: n += 1; m.player.invul = 1.0; await process_frame
		for l in m.hud.pops.get_children(): l.queue_free()
		m.hud.hint_l.visible = false; m.player.invul = 0.0; RenderingServer.render_loop_enabled = true; for q in 3: await process_frame
		await RenderingServer.frame_post_draw; print(d, " route ", m.dist, " üçbucaq ", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME), " çağırış ", Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)); root.get_texture().get_image().save_png("%s_%d.png" % [a[0], i - 2]); RenderingServer.render_loop_enabled = false
	quit()
