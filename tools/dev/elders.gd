extends SceneTree
# Ağsaqqallara yaxından və qaçış kamerasından baxış.  -- --bot out_prefix [tod]
func _init() -> void:
	var a := OS.get_cmdline_user_args(); await process_frame; seed(4)
	var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 3: await process_frame
	root.get_node("Save").quality = (int(OS.get_environment("Q")) if OS.has_environment("Q") else 2); m.apply_quality(); m.start_game(); m.bot = true
	if a.size() > 2: m.world.tod = float(a[2])
	RenderingServer.render_loop_enabled = false; var e: Node3D; var t := 0
	while true:
		await process_frame; t += 1
		for q in m.world.elders:
			if q.visible and m.player.position.z - q.global_position.z < 9.0 and m.player.position.z > q.global_position.z: e = q
		if e or t > 3000: break
	print("tapıldı ", e != null, " qabaqcadan salam: ", e.greeted if e else false, " kadr ", t); m.hud.visible = false
	RenderingServer.render_loop_enabled = true; for i in 3: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(a[1] + "_0.png")
	m.process_mode = Node.PROCESS_MODE_DISABLED
	for lb in [1.0, 0.0]: # poliqon qiyməti: eyni kadr; 0 = ağsaqqalsız
		e.visible = lb > 0.0
		for k in 3: await process_frame
		await RenderingServer.frame_post_draw; print("lod ", lb, " prims ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	e.visible = true
	var cam := Camera3D.new(); root.add_child(cam); cam.fov = 50; cam.current = true; var g := e.global_transform
	for i in 2:
		cam.global_position = g * [Vector3(0.6, 1.5, 4.2), Vector3(-2.2, 1.45, 2.2)][i]; cam.look_at(g * Vector3(0.45 - i * 0.6, 0.85, 0))
		for k in 3: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [a[1], i + 1])
	quit()
