extends SceneTree
# Traktor və velosiped modellərinə yaxından baxış: -- <prefiks>
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	root.get_node("Save").quality = 2; m.apply_quality(); m.start_game(); RenderingServer.render_loop_enabled = false; for i in 90: await process_frame
	RenderingServer.render_loop_enabled = true
	m.process_mode = Node.PROCESS_MODE_DISABLED; m.spawn.reset(); m.hud.visible = false; m.player.visible = false; var z: float = m.player.position.z
	for q in [["traktor", -1], ["qosqu", 1], ["velo1", 0], ["velo2", -1], ["velo3", 1]]: m.spawn.vehicle(q[0], q[1], z - (8.0 if q[0] in ["traktor", "qosqu"] else 3.5))
	for o in m.spawn.live: o.node.process_mode = Node.PROCESS_MODE_ALWAYS; if o.node.ap: o.node.ap.advance(0.3)
	var pre: String = OS.get_cmdline_user_args()[0]; var c: Camera3D = m.cam; c.fov = 45.0
	var i := 0
	for v in [[Vector3(0.4, 2.2, 5.0), Vector3(0, 0.8, -8)], [Vector3(1.6, 1.25, -1.4), Vector3(-0.7, 0.62, -3.5)], [Vector3(-3.6, 0.9, -3.5), Vector3(-0.8, 0.7, -3.5)], [Vector3(0.3, 2.0, -3.9), Vector3(-2.1, 1.2, -8.0)], [Vector3(-1.2, 2.6, -13.5), Vector3(2.0, 0.9, -8.5)], [Vector3(1.2, 1.5, -1.5), Vector3(2.1, 1.05, -3.5)], [Vector3(-1.5, 1.2, -1.9), Vector3(-2.1, 0.9, -3.5)]]:
		c.position = v[0] + Vector3(0, 0, z); c.look_at(v[1] + Vector3(0, 0, z)); await process_frame; await process_frame; await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("%s_%d.png" % [pre, i]); i += 1
	quit()
