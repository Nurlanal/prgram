extends SceneTree
# Oyunu botla işlədir, müəyyən anlarda şəkil çəkir.  -- --bot out_prefix n interval [tod wet]
# render_loop_enabled söndürülür ki, yalnız lazım olan kadrlar çəkilsin (--fixed-fps ilə işlədilməlidir)
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var n := int(a[2]); var iv := int(a[3])
	await process_frame
	var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 5: await process_frame
	root.get_node("Save").quality = (int(OS.get_environment("Q")) if OS.has_environment("Q") else 2); m.apply_quality()
	if a.size() > 4: m.world.tod = float(a[4]); m.world.wet = float(a[5]); m.world.wet_to = float(a[5])
	if a.size() > 5 and float(a[5]) > 0: root.get_node("Save").rain_mode = 1
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(a[1] + "_menu.png"); m.start_game()
	if a.size() > 4: m.world.tod = float(a[4]); m.world.wet = float(a[5]); m.rain_at = 0.0 if float(a[5]) > 0 else 9e9
	for s in n:
		RenderingServer.render_loop_enabled = false
		for i in iv: await process_frame
		RenderingServer.render_loop_enabled = true
		for i in 3: await process_frame
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("%s_%d.png" % [a[1], s]); print(s, " dist ", int(m.dist), " hearts ", m.hearts, " state ", m.state, " live ", m.spawn.live.size(), " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " prims ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	quit()
