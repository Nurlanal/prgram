extends SceneTree
# istifade: -s view.gd -- model.glb out.png  anim@t,anim@t...  [yaw list] zoom cy
func _init() -> void:
	var a := OS.get_cmdline_user_args()
	var shots := a[2].split(",")
	var vp := SubViewport.new(); root.add_child(vp); vp.own_world_3d = true; vp.msaa_3d = Viewport.MSAA_4X; vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.size = Vector2i(int(a[5]) if a.size() > 5 else 1500, int(a[6]) if a.size() > 6 else 700)
	var w := Node3D.new(); vp.add_child(w)
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR
	e.environment.background_color = Color(.55, .65, .75); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color(.8, .85, .95); e.environment.ambient_light_energy = .4
	e.environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC; w.add_child(e)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-42, -35, 0); l.light_energy = .8; l.shadow_enabled = true; w.add_child(l)
	var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; var z := float(a[3]); cam.size = z; w.add_child(cam); cam.position = Vector3(0, float(a[4]), 20); cam.current = true
	var asp := float(vp.size.x) / vp.size.y; var step := z * asp / shots.size()
	var ps := (load(a[0]) as PackedScene) if a[0].begins_with("res://") else null
	RenderingServer.global_shader_parameter_set("player_z", 0.0)
	for i in shots.size():
		var s := shots[i].split("@"); var n: Node3D
		if ps: n = ps.instantiate()
		else:
			var d := GLTFDocument.new(); var st := GLTFState.new(); d.append_from_file(a[0], st); n = d.generate_scene(st)
		var nm := a[0].get_file().get_basename()
		if FileAccess.file_exists("res://textures/%s_a.png" % nm):
			var im := func(q: String) -> Texture2D: var g := Image.load_from_file("res://textures/%s%s.png" % [nm, q]); g.generate_mipmaps(); return ImageTexture.create_from_image(g)
			var m := ShaderMaterial.new(); m.shader = load("res://shaders/skin.gdshader"); m.set_shader_parameter("tex", im.call("_a")); m.set_shader_parameter("nrm", im.call("_n"))
			if FileAccess.file_exists("res://textures/%s_faces.png" % nm):
				var r: Array = JSON.parse_string(FileAccess.get_file_as_string("res://models/%s_face.json" % nm)).rect
				m.set_shader_parameter("faces", im.call("_faces")); m.set_shader_parameter("face_rect", Vector4(r[0], r[1], r[2], r[3])); m.set_shader_parameter("expr", float(s[3]) if s.size() > 3 else 0.0)
			for mi in n.find_children("*", "MeshInstance3D", true, false): (mi as MeshInstance3D).material_override = m
		w.add_child(n); n.position.x = (i + .5) * step - z * asp / 2; n.rotation_degrees.y = float(s[2]) if s.size() > 2 else 0.0
		var ap: AnimationPlayer = n.find_child("AnimationPlayer", true, false)
		if ap and ap.has_animation(s[0]): ap.play(s[0]); ap.seek(float(s[1]) * ap.get_animation(s[0]).length, true); ap.pause()
	for i in 4: await process_frame
	vp.get_texture().get_image().save_png(a[1]); quit()
