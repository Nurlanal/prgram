class_name Mats
## Material kitabxanası: GLB-dəki material adına görə mobil üçün yüngül şeyder verir.
static var cache := {}
const TEX := ["stone", "grass", "roof", "planks", "planks_grey", "bark", "hay", "plaster", "tin", "carpet", "rubble", "seki", "aglay", "quru", "beton"]

static func t(n: String) -> Texture2D: return load("res://textures/%s.png" % n)

static func src(n: String) -> Shader: return load("res://shaders/%s.gdshader" % ("sade" if n in Save.bad else n)) # bu telefonda çökən şeyder sadəsi ilə əvəz olunur
static func sh(n: String) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = src(n); return m

static func paint(rough: float, spec: float, glow := 0.0, tint := Color.WHITE) -> ShaderMaterial:
	var m := sh("paint"); m.set_shader_parameter("rough", rough); m.set_shader_parameter("spec", spec); m.set_shader_parameter("glow", glow); m.set_shader_parameter("tint", tint); return m

static func named(n: String) -> Material:
	if cache.has(n): return cache[n]
	var m: ShaderMaterial; var key := n
	if n in TEX:
		m = sh("tex"); m.set_shader_parameter("tex", t(n)); m.set_shader_parameter("pbr", t(n + "_p")); m.set_shader_parameter("nrm", t(n + "_n")); m.set_shader_parameter("noise", t("noise"))
		if n == "tin": m.set_shader_parameter("metal", 0.7); m.set_shader_parameter("spec", 0.6)
		if n == "stone": m.set_shader_parameter("uvk", 0.5)
		if n == "rubble": m.set_shader_parameter("uvk", 0.8)
		if n == "grass": m.set_shader_parameter("macro", 0.6)
	elif n == "front": # foto qapı-pəncərə atlası
		m = sh("front"); m.set_shader_parameter("tex", t(n)); m.set_shader_parameter("nrm", t(n + "_n")); m.set_shader_parameter("noise", t("noise"))
	elif n.begins_with("road"):
		m = sh("road")
		if n == "road_zebra": n = "road_asfalt"; m.set_shader_parameter("zebra", 1.0)
		if n == "road_asfalt": m.set_shader_parameter("line", 1.0)
		m.set_shader_parameter("tex", t(n)); m.set_shader_parameter("pbr", t(n + "_p")); m.set_shader_parameter("nrm", t(n + "_n")); m.set_shader_parameter("noise", t("noise"))
	elif n in ["leaf", "leaf_dark", "needle", "flower", "tuft", "palma"]:
		m = sh("foliage"); m.set_shader_parameter("tex", t(n)); m.set_shader_parameter("noise", t("noise"))
	elif n in ["glow", "flag", "cloth", "water", "sign", "coin", "cam", "alov", "bayraq", "isiq", "isiq2", "tabela", "ekran"]:
		m = sh("special"); m.set_shader_parameter("kind", {"glow": 0, "flag": 1, "cloth": 2, "water": 3, "sign": 4, "coin": 5, "cam": 7, "alov": 8, "bayraq": 9, "isiq": 10, "isiq2": 11, "tabela": 12, "ekran": 13}[n]); m.set_shader_parameter("noise", t("noise"))
		if n in ["flag", "sign", "coin", "tabela", "ekran", "bayraq"]: m.set_shader_parameter("tex", t("flag" if n == "bayraq" else n))
	elif n == "fara": m = sh("special"); m.set_shader_parameter("kind", 6)
	elif n == "deniz": m = sh("deniz"); m.set_shader_parameter("noise", t("noise"))
	elif n == "pool": m = sh("pool")
	elif n == "glass": m = sh("glass")
	elif n == "metal": m = _wear(paint(0.45, 0.5, 0.0, Color(0.44, 0.44, 0.44)), 0.9, 0.45, 0.9)
	elif n == "gold": m = paint(0.3, 0.6, 0.16, Color(0.86, 0.50, 0.08)); m.set_shader_parameter("coat", 1.0)
	elif n == "gloss": m = paint(0.25, 0.5, 0.14, Color(0.80, 0.80, 0.80)); m.set_shader_parameter("coat", 1.0)
	elif n == "lak": m = _wear(paint(0.42, 0.4), 0.35, 0.0, 0.0); m.set_shader_parameter("coat", 1.0) # maşın boyası
	else: m = _wear(paint(0.80, 0.16), 0.55, 0.22, 0.25)
	cache[key] = m; return m

static func _wear(m: ShaderMaterial, w: float, r: float, st: float) -> ShaderMaterial: # köhnəlmə, pas, metal əksi
	m.set_shader_parameter("noise", t("noise")); m.set_shader_parameter("wear", w); m.set_shader_parameter("rust", r); m.set_shader_parameter("steel", st); return m

static func skin(n: String) -> ShaderMaterial:
	var k := "skin_" + n
	if not cache.has(k):
		var m := sh("skin"); m.set_shader_parameter("tex", t(n + "_a")); m.set_shader_parameter("nrm", t(n + "_n")); cache[k] = m
	return cache[k]

static func meshes(n: Node) -> Array[MeshInstance3D]:
	var r: Array[MeshInstance3D] = []
	for c in n.find_children("*", "MeshInstance3D", true, false): r.append(c)
	return r

static func make(model: String, shadow := true) -> Node3D:
	var n: Node3D = (load("res://models/%s.glb" % model) as PackedScene).instantiate()
	for mi in meshes(n):
		for i in mi.mesh.get_surface_count():
			mi.set_surface_override_material(i, named(mi.mesh.surface_get_material(i).resource_name))
		mi.extra_cull_margin = 14.0
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return n
