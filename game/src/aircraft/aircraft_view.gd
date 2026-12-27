class_name AircraftView
extends Node3D
## Xarici model: materiallar (PBR + clearcoat), hərəkətli səthlər, şassi, işıqlar.
var id: String; var info: Dictionary; var model: Node3D; var parts := {}; var rest := {}; var lights: Array = []; var mats := {}; var fan_a := [0.0, 0.0]; var spray: Array = []; var vapor: Array = []; var lland: Array[SpotLight3D] = []
static var _cache := {}
static func info_of(k: String) -> Dictionary: return JSON.parse_string(FileAccess.get_file_as_string("res://assets/aircraft/%s.json" % k))
static func paint(tex: String, col := Color.WHITE, rg := "", em := "") -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = col; m.roughness = .30; m.metallic = 0.0; m.metallic_specular = .5; m.clearcoat_enabled = true; m.clearcoat = .9; m.clearcoat_roughness = .06; m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	if tex != "": m.albedo_texture = load("res://assets/tex/%s.webp" % tex)
	if rg != "": m.roughness_texture = load("res://assets/tex/%s.webp" % rg); m.roughness = 1.0
	if em != "": m.emission_enabled = true; m.emission_texture = load("res://assets/tex/%s.webp" % em); m.emission = Color.BLACK; m.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY; m.emission = Color(1, .86, .62); m.emission_energy_multiplier = 0.0
	return m
static func materials(k: String) -> Dictionary:
	if _cache.has(k): return _cache[k]
	var P := Airport.pbr; var M := {fuselage=paint(k+"_body", Color(.77, .78, .79), k+"_rough", k+"_emis"), belly=paint("", Color(.66, .69, .72)), wing=paint("", Color(.55, .58, .61)), spoiler=paint("", Color(.50, .53, .56)), tail=paint("", Color(.04, .15, .29)), tail_fin=paint("fin"), nacelle=paint("", Color(.76, .78, .80)), fuselage_plain=paint("", Color(.74, .76, .78)),
		chrome=P.call(Color(.86, .87, .89), .12, 1.0), hot=P.call(Color(.32, .29, .27), .38, .9), dark=P.call(Color(.035, .037, .04), .6, .3), fan=P.call(Color(.20, .21, .23), .28, .85), spinner=P.call(Color(.10, .11, .12), .3, .4), tire=P.call(Color(.028, .028, .03), .92), metal=P.call(Color(.66, .68, .70), .28, .9), gearpaint=P.call(Color(.78, .80, .81), .45, .2)}
	M.fan.cull_mode = BaseMaterial3D.CULL_DISABLED; _cache[k] = M; return M
static func apply(n: Node, M: Dictionary) -> void:
	if n is MeshInstance3D:
		for i in n.mesh.get_surface_count():
			var mt: Material = n.mesh.surface_get_material(i); var nm := mt.resource_name if mt else ""
			if M.has(nm): n.set_surface_override_material(i, M[nm])
	for c in n.get_children(): apply(c, M)
## təyyarə/kabinə ayrıca render qatındadır ki, eniş faraları öz gövdəsini işıqlandırmasın
static func set_layer(n: Node, bit: int) -> void:
	if n is VisualInstance3D and not n is Light3D: n.layers = bit
	for c in n.get_children(): set_layer(c, bit)
static func make_static(k: String) -> Node3D:
	var n: Node3D = load("res://assets/aircraft/%s.glb" % k).instantiate(); apply(n, materials(k)); n.set_meta("ground", info_of(k).dims.ground); return n
func setup(k: String) -> void:
	id = k; info = info_of(k); model = load("res://assets/aircraft/%s.glb" % k).instantiate(); add_child(model); mats = materials(k); apply(model, mats); set_layer(model, 2)
	_collect(model); var w: Array = info.wingtip; var dm: Dictionary = info.dims; var base := Cells._mat("light", {glow="glow"}); base.set_shader_parameter("gain", 1.0)
	_light("nav", Vector3(w[0]+.05, w[1], w[2]), Color(.05, 1, .3)*2, base, .35); _light("nav", Vector3(-w[0]-.05, w[1], w[2]), Color(1, .05, .04)*2, base, .35); _light("nav", Vector3(info.tail_light[0], info.tail_light[1], info.tail_light[2]+.1), Color(1, 1, 1)*1.5, base, .3)
	for s in [-1, 1]: _light("strobe", Vector3(s*(w[0]+.05), w[1]+.05, w[2]+.2), Color(1, 1, 1)*9, base, .7)
	_light("beacon", Vector3(info.beacon[0], info.beacon[1], info.beacon[2]), Color(1, .06, .03)*6, base, .9); _light("beacon", Vector3(0, -dm.fh*.62, info.beacon[2]), Color(1, .06, .03)*6, base, .9)
	for s in [-1, 1]:
		_light("land", Vector3(s*info.land_light[0], info.land_light[1], info.land_light[2]-.25), Color(1, .97, .9)*7, base, 1.2); var L := SpotLight3D.new(); L.position = Vector3(s*info.land_light[0], info.land_light[1], info.land_light[2]-.4); L.rotation_degrees = Vector3(-5, -s*1.5, 0); L.spot_range = 520; L.spot_angle = 24; L.spot_attenuation = .45; L.light_cull_mask = 1; L.light_energy = 0; L.light_color = Color(1, .96, .88); L.shadow_enabled = false; add_child(L); lland.append(L)
	for s in [-1, 1]: vapor.append(_trail(Vector3(s*w[0], w[1], w[2]+.5), .55, 90, .7, Color(1, 1, 1, .25))); 
	for s in [-1, 1]: var e: Array = info.engine; vapor.append(_trail(Vector3(s*e[0], e[1], e[2]+info.nac_r*4), .9, 240, 4.0, Color(1, 1, 1, .35)))
	for s in [-1, 1]: var g: Array = info.gear.main; spray.append(_trail(Vector3(s*g[0], g[1]+.2, g[2]+1), 1.2, 90, 1.1, Color(.85, .88, .92, .35)))
func _trail(p: Vector3, sz: float, n: int, life: float, c: Color) -> CPUParticles3D:
	var q := CPUParticles3D.new(); q.position = p; q.amount = n; q.lifetime = life; q.local_coords = false; q.emitting = false; q.direction = Vector3(0, .25, 1); q.spread = 9; q.initial_velocity_min = 1; q.initial_velocity_max = 3; q.gravity = Vector3.ZERO; q.scale_amount_min = sz*.7; q.scale_amount_max = sz*1.3
	var cv := Curve.new(); cv.add_point(Vector2(0, .35)); cv.add_point(Vector2(1, 2.0)); cv.max_value = 2; q.scale_amount_curve = cv; var g := Gradient.new(); g.set_color(0, c); g.set_color(1, Color(c, 0)); q.color_ramp = g
	var m := QuadMesh.new(); var t := StandardMaterial3D.new(); t.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; t.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; t.vertex_color_use_as_albedo = true; t.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX; t.albedo_texture = _soft(); m.material = t; q.mesh = m; add_child(q); return q
static var _sf: ImageTexture
static func _soft() -> ImageTexture:
	if _sf == null:
		var im := Image.create(32, 32, false, Image.FORMAT_RGBA8)
		for y in 32: for x in 32: im.set_pixel(x, y, Color(1, 1, 1, pow(clampf(1-Vector2(x-15.5, y-15.5).length()/16, 0, 1), 1.5)))
		_sf = ImageTexture.create_from_image(im)
	return _sf
func _collect(n: Node) -> void:
	if n is Node3D: parts[String(n.name)] = n; rest[String(n.name)] = n.transform
	for c in n.get_children(): _collect(c)
func _light(k: String, p: Vector3, c: Color, base: ShaderMaterial, sz: float) -> void:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_colors = true; m.use_custom_data = true; var q := Cells.Quad.make(); q.surface_set_material(0, base); m.mesh = q; m.instance_count = 1; m.buffer = PackedFloat32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, c.r, c.g, c.b, 1, 0, 0, sz, 0]); var i := MultiMeshInstance3D.new(); i.multimesh = m; i.position = p; i.custom_aabb = AABB(Vector3.ONE*-60, Vector3.ONE*120); i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(i); lights.append([k, i])
func _rot(nm: String, deg: float, slide := Vector3.ZERO) -> void:
	if not parts.has(nm): return
	var a: Array = info.hinge[nm].axis; var T: Transform3D = rest[nm]; parts[nm].transform = Transform3D(Basis(Vector3(a[0], a[1], a[2]).normalized(), deg_to_rad(deg)), T.origin+slide)
func sync(fm: FlightModel, dt: float, L: Dictionary, night: float, wet: float) -> void:
	var f: float = fm.flap_val(0); var c: float = fm.s.mac*.1*f/35.0
	for s in ["R", "L"]:
		var g := 1.0 if s == "R" else -1.0
		for n in ["flap_in_", "flap_out_"]: _rot(n+s, f*g*-1.0, Vector3(0, -c*.25, c))
		_rot("aileron_"+s, (fm.ail*20.0*g*1.0-f*.12)*g*-1.0 if false else -g*(-fm.ail*g*20.0+f*.12))
		_rot("elevator_"+s, g*fm.elev*52.0*1.0)
		for i in 3: _rot("spoiler%d_%s" % [i, s], g*(fm.spoiler_pos*48.0+(maxf(fm.ail*g, 0)*22.0 if i > 0 and not fm.on_ground else 0.0)))
	_rot("rudder", fm.rud*28.0)
	var gp: float = fm.gear_pos; var t := smoothstep(0.0, 1.0, gp)
	for n in ["gear_L", "gear_R", "gear_N"]:
		if not parts.has(n): continue
		var P: Node3D = parts[n]; P.visible = gp > .03; var R: Transform3D = rest[n]; var i := 0 if n == "gear_N" else (1 if n == "gear_L" else 2); var cmp: float = clampf(fm.gear_comp[i]-.17, -.2, .25) if fm.on_ground else -.22
		var ax := Vector3.RIGHT if n == "gear_N" else Vector3(0, 0, 1 if n == "gear_L" else -1); var ang := (1-t)*(100.0 if n == "gear_N" else 86.0); var b := Basis(ax, deg_to_rad(ang if n == "gear_N" else ang))
		if n == "gear_N": b = b*Basis(Vector3.UP, -fm._steer() if fm.on_ground else 0.0)
		P.transform = Transform3D(b, R.origin+Vector3(0, cmp*.6*t, 0))
	for i in 2: fan_a[i] += fm.n1[i]*dt*70.0; var n: String = ["fan_L", "fan_R"][i]; if parts.has(n): parts[n].rotation.z = fan_a[i]
	var tm := Time.get_ticks_msec()/1000.0
	for l in lights:
		match l[0]:
			"nav": l[1].visible = L.nav
			"strobe": var x := fmod(tm, 1.2); l[1].visible = L.strobe and (x < .06 or (x > .16 and x < .22))
			"beacon": l[1].visible = L.beacon and fmod(tm+.3, 1.1) < .12
			"land": l[1].visible = L.land
	for s in lland: s.light_energy = (45.0 if L.land else 0.0)*clampf(night+.15, 0, 1); s.visible = L.land and night > .05
	mats.fuselage.emission_energy_multiplier = night*.9
	vapor[0].emitting = fm.buffet > .1 and fm.tas > 60 or (fm.nz > 1.6 and fm.py < 5000); vapor[1].emitting = vapor[0].emitting
	var con: bool = fm.py > 8200 and fm.engines_running(); vapor[2].emitting = con; vapor[3].emitting = con
	for s in spray: s.emitting = fm.on_ground and wet > .25 and fm.gs > 18
