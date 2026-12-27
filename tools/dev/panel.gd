extends SceneTree
# Bir pəncərənin şəkli.  -- --bot out.png metod
func _init() -> void:
	var a := OS.get_cmdline_user_args(); await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 4: await process_frame
	m.hud.call(a[2]); for i in 5: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(a[1]); quit()
