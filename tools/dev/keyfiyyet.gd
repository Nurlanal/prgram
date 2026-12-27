extends SceneTree
# Modellərin sıxlığı, lak qatı, sürət bulanıqlığı: -- <ön ad>   (--fixed-fps 60 ilə)
func shot(m: Node, n: String) -> void:
	RenderingServer.render_loop_enabled = true; for i in 3: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%s.png" % [OS.get_cmdline_user_args()[0], n]); RenderingServer.render_loop_enabled = false
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; var sv := root.get_node("Save"); sv.quality = 2; sv.weather = 1; sv.time_mode = 1; m.apply_quality(); m.start_game(); RenderingServer.render_loop_enabled = false; for i in 200: await process_frame
	for k in 2: # sürətli qaçış: bulanıq və bulanıqsız
		sv.blur = k == 0; m.dist = 380.0; m.bride.near_t = 9.0
		for i in 45: m.speed = 19.0; m.player.invul = 1.0; await process_frame
		m.speed = 19.0; await shot(m, "run%d" % k)
	m.process_mode = Node.PROCESS_MODE_DISABLED; m.spawn.reset(); m.hud.visible = false; m.player.visible = false; m.bride.visible = false; (m.post.get_child(0).material as ShaderMaterial).set_shader_parameter("blur", 0.0); var z: float = m.player.position.z; var c: Camera3D = m.cam; c.fov = 40.0; var M = load("res://scripts/mats.gd"); var h := Node3D.new(); root.add_child(h)
	for g in [["o", ["o_rocks", "o_barrel", "o_melons", "o_logs", "o_haybale", "o_hurdle"], 2.1, 0.0, Vector3(0, 2.2, 8.0)], ["i", ["i_coin", "i_star", "i_heart", "i_nar", "i_tea", "i_magnet"], 0.75, 0.6, Vector3(0, 1.1, 4.4)], ["a", ["qoyun", "inek", "it", "keci", "toyuq", "at"], 1.6, 0.0, Vector3(0, 2.0, 7.5)]]:
		for ch in h.get_children(): ch.free()
		for i in 6:
			var n: String = g[1][i]; var o: Node3D
			if g[0] == "a":
				o = (load("res://models/%s.glb" % n) as PackedScene).instantiate(); for mi in M.meshes(o): mi.material_override = M.skin(n); mi.extra_cull_margin = 14.0
			else: o = M.make(n)
			h.add_child(o); o.position = Vector3((i % 3 - 1) * g[2], g[3] + (0.75 if g[0] == "i" and i > 2 else 0.0), z - (0.0 if g[0] == "i" else floorf(i / 3.0) * 2.4)); o.rotation.y = 0.7 if g[0] == "a" else 0.3
		c.position = g[4] + Vector3(0, 0, z); c.look_at(Vector3(0, 0.45 if g[0] != "i" else 0.95, z - (1.0 if g[0] != "i" else 0.0))); m.world.light(0.0, c.position, false); await shot(m, g[0])
	quit()
