class_name Dress extends Node3D
## Mirişin geyimi: papaq, pencək, şalvar, ayaqqabı. Rəng və naxış skin şeyderində, papaqlar ayrıca modeldir.
## Ekran açıq olanda kənd evinin otağı (döşəmə, divar, xalça) Mirişin arxasında qurulur.
enum { HAT, JACKET, PANTS, SHOES }
const SLOTS := ["Papaq", "Pencək", "Şalvar", "Ayaqqabı"]
## n ad, p qiymət (-1: alınmır, Bakı səviyyəsinin mükafatıdır), c rəng, k naxış (1 zolaq, 2 dama, 3 velvet), s naxış rəngi, d parça toxuması, g parıltı, m model, b uzunboğaz
const ITEMS := [
	[{n = "Boz kepka", p = 0, c = "77787e"}, {n = "Qara kepka", p = 60, c = "24262b", d = 0.75}, {n = "Həsir papaq", p = 120, c = "d9b978", m = "h_hesir"}, {n = "Boz papaq", p = 250, c = "a59c8c", m = "h_papaq", t = "agsaqqal3"}, {n = "Buxara papaq", p = 400, c = "2f2926", m = "h_papaq", t = "agsaqqal1"}, {n = "Şəhər şlyapası", p = -1, c = "2c313c", m = "h_slyapa"}],
	[{n = "Qəhvəyi tvid", p = 0, c = "7a6044"}, {n = "Yaşıl pencək", p = 80, c = "5a6048", d = 0.6}, {n = "Göy pencək", p = 150, c = "3a4a62", d = 0.55}, {n = "Damalı pencək", p = 280, c = "857a68", k = 2, s = "4a3a30", d = 0.6}, {n = "Toy kostyumu", p = 500, c = "30313a", k = 1, s = "8d8f9c", d = 0.45, g = 0.15}, {n = "Şəhər kostyumu", p = -1, c = "2f4a7c", d = 0.35, g = 0.12}],
	[{n = "Boz şalvar", p = 0, c = "6b6c74"}, {n = "Qara şalvar", p = 50, c = "33343a", d = 0.6}, {n = "Xaki şalvar", p = 90, c = "8d7b55", d = 0.45}, {n = "Velvet şalvar", p = 180, c = "5f4028", k = 3, d = 0.4}, {n = "Zolaqlı şalvar", p = 300, c = "33353f", k = 1, s = "8d8f9c", d = 0.45}],
	[{n = "Qara tufli", p = 0, c = "26211e"}, {n = "Qəhvəyi tufli", p = 60, c = "6d3f20", d = 0.8, g = 0.2}, {n = "Rezin qaloş", p = 90, c = "1b1c20", d = 0.25, g = 0.5}, {n = "Qara çəkmə", p = 220, c = "1d1b1b", d = 0.8, g = 0.4, b = true}, {n = "Sarı çəkmə", p = 350, c = "94602c", d = 0.8, g = 0.3, b = true}]]
const UN := ["hat", "jac", "pan", "sho"]
const ROOM := "shader_type spatial; render_mode unshaded, fog_disabled, shadows_disabled;
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform vec2 rep = vec2(1.0); uniform vec3 mul = vec3(1.0); varying vec3 p;
void vertex() { p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz - MODEL_MATRIX[3].xyz * vec3(0.0, 0.0, 1.0); }
void fragment() { bool fl = p.y < 0.03; float r = fl ? length(p.xz * vec2(1.0, 0.62)) / 3.0 : length((p.xy - vec2(0.0, 1.25)) * vec2(1.0, 0.72)) / 2.3;
	float l = 0.07 + 1.05 * exp(-r * r * 1.3); if (fl) l *= mix(0.22, 1.0, smoothstep(0.10, 0.52, length((p.xz - vec2(0.0, 0.05)) * vec2(1.0, 1.35))));
	ALBEDO = texture(tex, UV * rep, fl ? 0.6 : 2.2).rgb * mul * l * mix(vec3(0.75, 0.48, 0.34), vec3(1.0, 0.90, 0.74), clamp(l, 0.0, 1.0)); }"
var mat: ShaderMaterial
var head: BoneAttachment3D
var hats := {}

func setup(model: Node3D, m: ShaderMaterial) -> void:
	mat = m; mat.set_shader_parameter("mask", Mats.t("miris_m")); mat.set_shader_parameter("dress", true)
	var sk: Skeleton3D = model.find_children("*", "Skeleton3D", true, false)[0]; head = BoneAttachment3D.new(); sk.add_child(head); head.bone_name = "head"
	_room(); visible = false; wear(Save.worn)

func _room() -> void:
	for q in [["planks", Vector2(9, 24), Vector3(0, 0.004, -8), true, Vector2(6, 16), Vector3(0.50, 0.42, 0.36)], ["carpet", Vector2(2.3, 2.3), Vector3(0, 0.012, 0.1), true, Vector2.ONE, Vector3.ONE * 0.85], ["plaster", Vector2(9, 9), Vector3(0, 4.5, 1.9), false, Vector2(4, 4), Vector3(0.62, 0.50, 0.38)], ["carpet", Vector2(2.1, 2.1), Vector3(0, 1.42, 1.87), false, Vector2.ONE, Vector3.ONE * 0.50]]:
		var mi := MeshInstance3D.new(); var pm := PlaneMesh.new() if q[3] else QuadMesh.new(); pm.size = q[1]; mi.mesh = pm; mi.position = q[2]; mi.rotation.y = 0.0 if q[3] else PI
		var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = ROOM; m.set_shader_parameter("tex", Mats.t(q[0])); m.set_shader_parameter("rep", q[4]); m.set_shader_parameter("mul", q[5]); mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mi)

static func item(slot: int, i: int) -> Dictionary: return ITEMS[slot][clampi(i, 0, ITEMS[slot].size() - 1)]

func wear(w: Array) -> void:
	for s in 4:
		var d := item(s, w[s]); var c := Color(d.c); c.a = 0.0 if w[s] == 0 else 1.0 # 0-cı geyim: öz teksturası
		mat.set_shader_parameter(UN[s] + "_c", c); mat.set_shader_parameter(UN[s] + "_p", Vector4(d.get("k", 0), d.get("d", 0.7), d.get("g", 0.0), 0)); mat.set_shader_parameter(UN[s] + "_s", Color(d.get("s", "000000")))
	mat.set_shader_parameter("boots", 1.0 if item(SHOES, w[SHOES]).get("b", false) else 0.0)
	var h := item(HAT, w[HAT]); var key: String = h.get("m", "") + h.get("t", ""); mat.set_shader_parameter("no_cap", key != "")
	if key != "" and not hats.has(key):
		var n := Mats.make(h.m); head.add_child(n); hats[key] = n
		if h.has("t"): for mi in Mats.meshes(n): mi.set_surface_override_material(0, Mats.skin(h.t))
	for k in hats: hats[k].visible = k == key
