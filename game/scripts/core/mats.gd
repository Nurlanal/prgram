extends Node
## Materiallar modelin material adına görə bir dəfə qurulur və paylaşılır.
const TEX := "res://textures/"
var _m := {}
var _v := {}
var normals := true
const TINT := {tent = Color(.34, .36, .22), sandbag = Color(.80, .74, .60), wood = Color(.62, .56, .50), rust = Color(.62, .55, .50), uaz = Color(.62, .62, .48), elvin = Color(.95, .93, .90), bush = Color(.75, .66, .5)}
const ALIAS := {tent = "sandbag", steel = "metal", hedgehog = "metal"}

func _tex(n: String) -> Texture2D:
	for e in [".webp", ".png"]:
		if ResourceLoader.exists(TEX + n + e): return load(TEX + n + e)
	return null

func make(n: String) -> Material:
	match n:
		"terrain":
			var s := ShaderMaterial.new(); s.shader = load("res://shaders/terrain.gdshader")
			for k in ["t_grass", "t_dirt", "t_rock", "t_grav"]: s.set_shader_parameter(k, _tex(k + "-c"))
			s.set_shader_parameter("n_dirt", _tex("t_dirt-n")); s.set_shader_parameter("n_rock", _tex("t_rock-n")); s.set_shader_parameter("noise", _tex("noise")); return s
		"grass": var s := ShaderMaterial.new(); s.shader = load("res://shaders/grass.gdshader"); return s
		"flag": var s := ShaderMaterial.new(); s.shader = load("res://shaders/flag.gdshader"); s.set_shader_parameter("tex", _tex("flag")); return s
	var m := StandardMaterial3D.new(); m.resource_name = n
	match n:
		"dot": m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(1, .12, .06); m.disable_fog = true; return m
		"red": m.albedo_color = Color(.55, .07, .05); m.roughness = .5; return m
		"brass": m.albedo_color = Color(.72, .50, .22); m.metallic = .9; m.roughness = .35; return m
		"glass": m.albedo_color = Color(.03, .04, .05, .75); m.roughness = .08; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; return m
		"lens": m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(1.0, .96, .85) * 2.0; return m
	var f: String = ALIAS.get(n, n)
	m.albedo_texture = _tex(f + "-c"); m.albedo_color = TINT.get(n, Color.WHITE)
	if m.albedo_texture == null: push_warning("material: " + n)
	var nt := _tex(f + "-n"); var o := _tex(f + "-o")
	if nt: m.normal_enabled = normals; m.normal_texture = nt; m.set_meta("nrm", true)
	if o:
		m.orm_texture = null; m.roughness_texture = o; m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN; m.metallic_texture = o; m.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE; m.metallic = 1.0 if n in ["m4_main", "m4_furn", "m4_mag", "m4_sight", "ps_gun", "lt_gun", "metal", "steel"] else .5
		m.ao_enabled = true; m.ao_texture = o; m.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED; m.ao_light_affect = .35
	else: m.roughness = .85
	if n in ["tent", "sandbag"]: m.roughness_texture = null; m.roughness = 1.0; m.metallic_specular = .12
	if n in ["sandbag", "wood"]: m.vertex_color_use_as_albedo = true
	if n in ["bush", "elvin", "murad"]: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR if m.albedo_texture and m.albedo_texture.has_alpha() else BaseMaterial3D.TRANSPARENCY_DISABLED; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if n == "lantern_2": m.emission_enabled = true; m.emission = Color(1, .55, .2); m.emission_energy_multiplier = 2.5
	if n == "radio": m.emission_enabled = true; m.emission = Color(.05, .03, .0)
	return m

func mat(n: String) -> Material:
	if not _m.has(n): _m[n] = make(n)
	return _m[n]

## Birinci şəxs nüsxəsi: dərinlik sıxılır ki, silah divara girməsin.
func vm(n: String) -> Material:
	if not _v.has(n):
		var m := mat(n).duplicate() as StandardMaterial3D
		m.use_z_clip_scale = true; m.z_clip_scale = .35; m.disable_receive_shadows = false
		if n == "arms": m.roughness = .9
		_v[n] = m
	return _v[n]

func dress(root: Node, view := false, shadow := true) -> void:
	for c in root.find_children("*", "MeshInstance3D", true, false) + ([root] if root is MeshInstance3D else []):
		var me := (c as MeshInstance3D).mesh
		for i in me.get_surface_count():
			var nm := surf(me, i); (c as MeshInstance3D).set_surface_override_material(i, vm(nm) if view else mat(nm))
		(c as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow and not view else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func surf(me: Mesh, i: int) -> String:
	var o := me.surface_get_material(i); return o.resource_name if o else ""

func set_quality(n: bool) -> void:
	normals = n
	for a in [_m, _v]:
		for k in a:
			if a[k] is StandardMaterial3D and a[k].has_meta("nrm"): a[k].normal_enabled = n
	if _m.has("terrain"): _m.terrain.set_shader_parameter("use_normals", n)
	if _m.has("grass"): _m.grass.set_shader_parameter("far", Cfg.p().gfar)
