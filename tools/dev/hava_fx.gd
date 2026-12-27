extends SceneTree
# Yağış, əks, duman, gecə bloom, rəng korreksiyası: -- <ön ad> [keyfiyyət]   (--fixed-fps 60 ilə)
func _init() -> void:
	await process_frame; var a := OS.get_cmdline_user_args(); var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; var sv := root.get_node("Save"); sv.quality = int(a[1]) if a.size() > 1 else 2; m.apply_quality(); m.start_game(); RenderingServer.render_loop_enabled = false; for i in 170: await process_frame
	m.hud.visible = false; m.bride.near_t = 99.0; var i := 0
	for v in [[4, 1], [4, 2], [3, 1], [1, 3], [1, 2], [1, 1]]: # [hava, vaxt]
		sv.weather = v[0]; sv.time_mode = v[1]; m.apply_weather(); for q in 70: m.player.invul = 1.0; m.spawn.reset(); await process_frame
		if v[0] == 4: m.spawn.vehicle("traktor", 1, m.player.position.z - 9.0); m.spawn.solid("o_barrel", -1, m.player.position.z - 5.0); await process_frame
		RenderingServer.render_loop_enabled = true; for q in 4: m.player.invul = 0.0; await process_frame
		await RenderingServer.frame_post_draw; print("qara? ", m.guard.dark(), " rejim ", sv.safe); root.get_texture().get_image().save_png("%s_%d.png" % [a[0], i]); i += 1; RenderingServer.render_loop_enabled = false
	quit()
