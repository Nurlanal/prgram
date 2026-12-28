class_name Canli
extends Node3D
## Canlılıq: yol kənarına prosedur düzülən ot və güllər, uçan ləçəklər, kəpənəklər, qağayılar, bulvarda gəzişənlər,
## fənərlərin işıq hüzmələri və dənizdə güzgü əksi. Bitkilər və işıqlar MultiMesh-dir: hər növ cəmi bir çəkilişdir.
## Yerlər təsadüfi saxlanmır: hər 5 metrlik xana öz nömrəsindən hesablanır, ona görə eyni yer həmişə eynidir.
const CELL := 5.0
const CELLS := 15
const NT := 20                 # xanada ot
const NF := 7                  # xanada gül
const CONES := 40
var world: World
var fx: Fx
var q := 1
var tuft: MultiMeshInstance3D
var flower: MultiMeshInstance3D
var cone: MultiMeshInstance3D
var bird: MultiMeshInstance3D
var fly: MultiMeshInstance3D
var sea: MeshInstance3D
var sea_m: ShaderMaterial
var lamps: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://models/lampalar.json"))
var had := []                  # xana yeri -> orada qurulmuş xananın açarı
var people: Array[Node3D] = []
var walk: Array[float] = []
var rng := RandomNumberGenerator.new()
var sig := ""

func setup(w: World, f: Fx) -> void:
	world = w; fx = f; had.resize(CELLS); had.fill("")
	tuft = _mm(_cards(0.95, 0.62, 3), CELLS * NT, "tuft"); flower = _mm(_cards(0.80, 0.80, 2), CELLS * NF, "flower")
	for x in [tuft, flower]: x.material_override = Mats.named("tuft" if x == tuft else "flower")
	var cy := CylinderMesh.new(); cy.top_radius = 0.16; cy.bottom_radius = 1.9; cy.height = 1.0; cy.cap_top = false; cy.cap_bottom = false; cy.radial_segments = 14; cy.rings = 1
	cone = _mm(cy, CONES, "huzme"); cone.material_override = Mats.sh("huzme"); bird = _mm(_wings(), 12, "qus"); bird.material_override = Mats.sh("qus")
	var p := PlaneMesh.new(); p.size = Vector2(2, 2); fly = _mm(p, 60, "ucan"); fly.material_override = Mats.sh("ucan")
	for x in [bird, fly]: for i in x.multimesh.instance_count: x.multimesh.set_instance_transform(i, Transform3D.IDENTITY)
	if Save.lvl == 0: _sea()

func _mm(m: Mesh, n: int, nm: String) -> MultiMeshInstance3D:
	var x := MultiMeshInstance3D.new(); x.name = nm; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = m; mm.instance_count = n; x.multimesh = mm
	x.custom_aabb = AABB(Vector3(-60, -10, -1e6), Vector3(120, 60, 2e6)); x.ignore_occlusion_culling = true; x.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; x.visible = false; add_child(x)
	for i in n: mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -50, 0)))
	return x

func _cards(w: float, h: float, n: int) -> ArrayMesh: # çarpaz kartlar; dibi bir az tünddür
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in n:
		var a := PI * i / n; var d := Vector3(cos(a), 0, sin(a)) * w * 0.5; var v := [-d, d, d + Vector3.UP * h, -d + Vector3.UP * h]; var uv := [Vector2(0, 1), Vector2(1, 1), Vector2(1, 0), Vector2(0, 0)]
		for k in [0, 2, 1, 0, 3, 2]: st.set_normal(Vector3.UP); st.set_color(Color.WHITE * (0.62 if k < 2 else 1.0)); st.set_uv(uv[k]); st.add_vertex(v[k])
	return st.commit()

func _wings() -> ArrayMesh: # quş: gövdə, quyruq və iki oynaqlı qanad; üzü +Z
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var V := [Vector3(0, 0, 0.30), Vector3(0.05, 0, 0.08), Vector3(0, 0.04, -0.05), Vector3(-0.05, 0, 0.08), Vector3(0.07, 0, -0.34), Vector3(-0.07, 0, -0.34), Vector3(0.40, 0, 0.13), Vector3(0.36, 0, -0.05), Vector3(0.82, 0, -0.08), Vector3(-0.40, 0, 0.13), Vector3(-0.36, 0, -0.05), Vector3(-0.82, 0, -0.08), Vector3(0.03, 0, -0.08), Vector3(-0.03, 0, -0.08)]
	for t in [[0, 1, 2], [0, 2, 3], [2, 4, 5], [1, 6, 7], [1, 7, 12], [6, 8, 7], [3, 10, 9], [3, 13, 10], [9, 10, 11]]:
		for k in t: st.set_normal(Vector3.UP); st.add_vertex(V[k])
	return st.commit()

func _sea() -> void: # bulvarda dənizin üst qatı: güzgü kamerasının şəklini göstərir. Güzgüdə çəkilmir (Fx.LAYER)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var xs := [12.5, 18.0, 28.0, 45.0, 80.0, 150.0]
	for i in xs.size() - 1:
		for j in 16:
			var z0 := 10.0 - j * 12.0; var z1 := z0 - 12.0
			for c in [[xs[i], z0], [xs[i + 1], z0], [xs[i + 1], z1], [xs[i], z0], [xs[i + 1], z1], [xs[i], z1]]: st.set_normal(Vector3.UP); st.set_uv(Vector2((c[0] - 10.0) / 40.0, c[1] / 40.0)); st.add_vertex(Vector3(-c[0], 0, c[1]))
	sea = MeshInstance3D.new(); sea.mesh = st.commit(); sea_m = Mats.sh("deniz"); sea_m.set_shader_parameter("noise", Mats.t("noise")); sea_m.set_shader_parameter("refl", fx.mirror.get_texture()); sea_m.set_shader_parameter("refl_on", 1.0)
	sea.material_override = sea_m; sea.layers = Fx.LAYER; sea.extra_cull_margin = 40.0; sea.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; sea.visible = false; add_child(sea)

func quality(k: int) -> void: q = k; had.fill("")

func _place(p: float) -> void: # hansı səviyyə, hansı zolaq
	var c0 := int(floorf((p + 6.0) / CELL))
	for i in CELLS:
		var c := c0 - i; var slot := posmod(c, CELLS); var z := (c + 0.5) * CELL; var kind := 0
		if world.city(z):
			if Route.bul: var ty := Route.type_at(int(floorf(world.route(z) / World.SEG))) - 15; kind = [2, 3, 4, 4, 5, 5, 2, 2][clampi(ty, 0, 7)]
		else: kind = 1
		var key := "%d_%d_%d" % [c, kind, q]
		if had[slot] != key: had[slot] = key; _fill(slot, c, kind, z)

func _fill(slot: int, c: int, kind: int, z: float) -> void: # kind: 0 boş, 1 kənd yolunun kənarı, 2 park çəməni, 3 fəvvarə meydanının ətrafı, 4 kanalın sahili, 5 muzeyin qabağı
	rng.seed = hash(c * 7919 + kind); var nt: int = [0, 9, 15, NT][q] if kind > 0 else 0; var nf: int = [0, 3, 5, NF][q] if kind > 0 else 0; if kind >= 4: nt = nt / 2
	for i in NT + NF:
		var fl := i >= NT; var on := i - NT < nf if fl else i < nt; var x := 0.0; var y := 0.0; var s := rng.randf_range(0.30, 0.62) if not fl else rng.randf_range(0.30, 0.55); var yaw := rng.randf() * TAU; var dz := rng.randf_range(-0.5, 0.5) * CELL; var r := rng.randf(); var sd := -1.0 if rng.randf() < 0.5 else 1.0
		match kind:
			1: x = sd * lerpf(3.62, 5.6, r * r); y = -0.03
			2, 3:
				x = lerpf(9.35, 17.0, r * r); y = 0.17
				if kind == 3 and absf(fposmod(world.route(z + dz), World.SEG) - 20.0) < 6.0: x = 20.0 + r * 5.0
			5: x = lerpf(9.25, 10.4, r * r); y = 0.17; s *= 0.8 # muzeyin səkisinin kənarı
			4: x = 20.4 - 0.6 * r; y = 0.0; s *= 0.8
		var t := Transform3D(Basis(Vector3.UP, yaw).scaled(Vector3(s, s * (1.0 + 0.4 * r), s)), Vector3(x, y, z + dz)) if on else Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -50, 0))
		if fl: flower.multimesh.set_instance_transform(slot * NF + i - NT, t)
		else: tuft.multimesh.set_instance_transform(slot * NT + i, t)

func _lights(pz: float) -> void: # görünən hissələrin lampaları; hissə dəyişəndə yenidən düzülür
	var key := ""
	for s in world.segs: key += "%d:%d," % [s.type, int(s.z)]
	if key == sig: return
	sig = key; var n := 0; var mm := cone.multimesh
	for s in world.segs:
		if s.type < Route.T0: continue
		for h in Route.HALF[s.type - Route.T0]:
			for l in lamps.get(h, []):
				if n < CONES and s.z + l[2] < pz + 6.0: var hh: float = l[1] - 0.1; mm.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3(hh / 4.6, hh, hh / 4.6)), Vector3(l[0], hh * 0.5 + 0.1, s.z + l[2]))); n += 1
	mm.visible_instance_count = n

func _walkers(dt: float, pz: float) -> void: # səkidə gəzişən adamlar: maneə deyil, sadəcə mənzərədir
	var on := Route.bul and q > 0 and world.city(pz)
	if on and people.is_empty():
		for i in 4:
			var pn := "piyada%d" % (i % 2 + 1); var n: Node3D = (load("res://models/%s.glb" % pn) as PackedScene).instantiate(); add_child(n); people.append(n); walk.append([1.15, -1.25, -1.05, 1.3][i])
			for mi in Mats.meshes(n): mi.material_override = Mats.skin(pn); mi.extra_cull_margin = 14.0; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var ap: AnimationPlayer = n.find_child("AnimationPlayer", true, false); ap.get_animation("Walk").loop_mode = Animation.LOOP_LINEAR; ap.play("Walk", -1, absf(walk[i]) / 1.25); ap.seek(i * 0.27)
			n.position = Vector3([-7.25, 7.15, -5.35, 5.35][i], 0.19, pz - 14.0 - i * 13.0)
	for i in people.size():
		var n := people[i]; n.visible = on
		if not on: n.position.z = pz + 99.0; continue
		n.position.z += walk[i] * dt; n.rotation.y = 0.0 if walk[i] > 0.0 else PI
		if n.position.z > pz + 7.0 or n.position.z < pz - 120.0: n.position.z = pz - 58.0 - i * 6.0

func tick(dt: float, pz: float, plain: bool) -> void:
	visible = not plain
	if plain: return
	var w := world; var bad: float = maxf(w.wx[1], maxf(w.wx[3], w.wx[2] * 0.8)); var town := w.city(pz)
	tuft.visible = q > 0; flower.visible = q > 0 and w.wx[3] < 0.6
	if q > 0: _place(pz)
	var lit: float = smoothstep(0.25, 0.75, w.night) * (1.0 + 0.9 * w.wx[2]) * (1.0 - 0.3 * w.wx[3]); cone.visible = q > 0 and lit > 0.01
	if cone.visible: _lights(pz); cone.material_override.set_shader_parameter("k", 0.34 * lit)
	bird.visible = q > 0 and w.night < 0.7 and bad < 0.5
	if bird.visible: # bulvarda dəniz üstündə qağayı, kənddə və şəhərdə tünd quş dəstəsi
		var m: ShaderMaterial = bird.material_override; m.set_shader_parameter("yer", Vector4(-17.0, 9.5, -34.0, 11.0) if Route.bul else Vector4(5.0, 21.0, -52.0, 17.0)); m.set_shader_parameter("rng", Vector3(1.0, 1.0, 1.0) if Route.bul else Vector3(0.20, 0.19, 0.20)); m.set_shader_parameter("boy", 1.0 if Route.bul else 0.7)
	fly.visible = q > 0 and bad < 0.3 and (not town or Route.bul) and w.night < 0.8; (fly.multimesh as MultiMesh).visible_instance_count = [0, 36, 48, 60][q]
	if sea:
		sea.visible = Route.bul and town and fx.mirrored()
		if sea.visible: sea.position = Vector3(0, -1.0, snappedf(pz, 12.0))
	_walkers(dt, pz)
