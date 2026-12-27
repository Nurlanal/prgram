extends SceneTree
# İkon (512) və veb yükləmə posteri üçün UI-sız kadrlar.
func _init() -> void:
	await process_frame; seed(3); var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 3: await process_frame
	root.get_node("Save").quality = 2; m.apply_quality(); m.hud.visible = false; m.player.anim("Idle", 0.0)
	for i in 20: await process_frame
	m.set_process(false); var c: Camera3D = m.cam; m.player.rotation.y = 0.0; var o := OS.get_cmdline_user_args()[0]
	c.position = Vector3(0.12, 1.5, -1.5); c.look_at(Vector3(0, 1.53, 0)); c.fov = 42.0
	for i in 3: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(o + "_i.png")
	c.position = Vector3(-0.3, 1.5, -2.9); c.look_at(Vector3(0, 1.5, 0)); c.fov = 50.0
	for i in 3: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(o + "_p.png"); quit()
