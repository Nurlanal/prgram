extends SceneTree
# Gəlinin yaxından şəkilləri: -- <ön ad>   (--fixed-fps 60 ilə)
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	root.get_node("Save").quality = 2; m.apply_quality(); m.start_game(); for i in 70: await process_frame
	m.process_mode = Node.PROCESS_MODE_DISABLED; m.spawn.reset(); m.hud.visible = false; m.player.visible = false; var z: float = m.player.position.z; var b: Node3D = m.bride; b.visible = true; b.position = Vector3(0, 0, z); b.rotation = Vector3.ZERO; b.bouquet.visible = true; b.process_mode = Node.PROCESS_MODE_ALWAYS; var i := 0
	for v in [["Run", 0.1, Vector3(1.4, 1.5, -2.6), 0.85], ["Run", 0.35, Vector3(-1.2, 1.7, 3.0), 0.8], ["Throw", 0.32, Vector3(-3.0, 1.4, -0.4), 0.9], ["Throw", 0.52, Vector3(-2.6, 1.4, -1.6), 0.9], ["Stand", 0.3, Vector3(0.25, 1.55, -1.0), 1.42]]:
		b.ap.play(v[0]); b.ap.seek(v[1], true); b.ap.pause(); m.cam.fov = 42.0; m.cam.position = v[2] + Vector3(0, 0, z); m.cam.look_at(Vector3(0, v[3], z)); m.world.light(0.0, m.cam.position, v[2].z < 0.0)
		for k in 3: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [OS.get_cmdline_user_args()[0], i]); i += 1
	quit()
