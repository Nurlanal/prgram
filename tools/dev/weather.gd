extends SceneTree
# Hər havanın şəkli: -- <prefiks> [menyu|qacis] [hava,hava…] [vaxt]
func _init() -> void:
	var a := OS.get_cmdline_user_args(); await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var sv := root.get_node("Save"); sv.quality = 1; sv.time_mode = int(a[3]); m.apply_quality()
	if a[1] == "qacis": RenderingServer.render_loop_enabled = false; seed(3); m.start_game(); m.bot = true; for i in 420: await process_frame
	for k in a[2].split(","):
		sv.weather = int(k); m.apply_weather(); m.world.bolt = 99.0
		if a[1] != "qacis": m.hud.show_weather()
		for i in 3: await process_frame
		RenderingServer.render_loop_enabled = true
		for i in 3: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%s.png" % [a[0], k])
	quit()
