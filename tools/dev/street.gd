extends SceneTree
# Küçə kənarına yaxından baxış (evlərin fasadını yoxlamaq üçün).  -- --bot out_prefix [tod]
func _init() -> void:
	var a := OS.get_cmdline_user_args(); await process_frame
	var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 3: await process_frame
	root.get_node("Save").quality = 2; m.apply_quality(); m.start_game()
	if a.size() > 2: m.world.tod = float(a[2])
	for i in 6: await process_frame
	m.set_process(false); m.set_physics_process(false); m.process_mode = Node.PROCESS_MODE_DISABLED
	for c in root.find_children("*", "CanvasLayer", true, false): c.visible = false
	var cam := Camera3D.new(); root.add_child(cam); cam.fov = 62; cam.current = true; var p: Vector3 = m.player.global_position
	for i in 4:
		var s := -1.0 if i % 2 == 0 else 1.0; cam.global_position = p + Vector3(-s * 1.5, 2.3, -8.0 - i * 9.0); cam.look_at(cam.global_position + Vector3(s * 1.0, 0.02, -0.75))
		for k in 3: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [a[1], i])
	quit()
