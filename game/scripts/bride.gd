class_name Bride extends Node3D
## Mirişi qovan gəlin: bəzən dalınca yaxınlaşır, bəzən kameranın arxasında qalır, hər 500 metrdən bir gül buketi atır.
## Buket Mirişin zolağına uçur: zolağı dəyişsən yayınırsan, dəysə Miriş büdrəyir və yavaşıyır (can getmir).
const EVERY := 500.0
const NEAR := 2.1
const FAR := 9.5
const OFFX := 0.98           # dar telefon ekranında da tam görünsün
const FLY := 1.05
var main: Node
var ap: AnimationPlayer
var bouquet: Node3D        # əlindəki
var fly: Node3D            # havadakı
var mark: MeshInstance3D   # düşəcəyi yer
var petals: MultiMeshInstance3D
var pp := PackedVector3Array()
var pv := PackedVector3Array()
var pa := PackedFloat32Array()
var gap := FAR
var near_t := 0.0
var rest_t := 0.0
var side := 1.0
var next := EVERY
var throw_t := -1.0        # atma hərəkətinin vaxtı
var fly_t := -1.0          # buketin uçuşu
var from := Vector3.ZERO   # Mirişə nisbətən
var tx := 0.0
var landed := false
var near_k := 0.0          # 0..1, kamera buna görə geri çəkilir
var seen := {}             # sınaqlar üçün: atılan, dəyən, yayınılan

func setup(m: Node) -> void:
	main = m; var g: Node3D = (load("res://models/gelin.glb") as PackedScene).instantiate(); add_child(g); g.rotation.y = PI
	for mi in Mats.meshes(g): mi.material_override = Mats.skin("gelin"); mi.extra_cull_margin = 14.0
	ap = g.find_child("AnimationPlayer", true, false); for a in ["Run", "Stand"]: ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	var sk: Skeleton3D = g.find_children("*", "Skeleton3D", true, false)[0]; var veil := BoneAttachment3D.new(); sk.add_child(veil); veil.bone_name = "duvaq"; var v := Mats.make("gelin_duvaq", false); veil.add_child(v)
	for mi in Mats.meshes(v): mi.set_surface_override_material(0, Mats.sh("duvaq"))
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://models/gelin.json")); var r: Array = d.rot; var hand := BoneAttachment3D.new(); sk.add_child(hand); hand.bone_name = "handR"
	bouquet = Mats.make("buket"); hand.add_child(bouquet); bouquet.transform = Transform3D(Basis(Vector3(r[0], r[1], r[2]), Vector3(r[3], r[4], r[5]), Vector3(r[6], r[7], r[8])), Vector3(d.fist[0], d.fist[1], d.fist[2]))
	fly = Mats.make("buket"); fly.top_level = true; add_child(fly); fly.visible = false
	mark = MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(1.7, 1.7); mark.mesh = pm; mark.top_level = true; mark.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mark.extra_cull_margin = 14.0; var mm := ShaderMaterial.new(); mm.shader = Shader.new()
	mm.shader.code = "shader_type spatial; render_mode unshaded, depth_draw_never, shadows_disabled, world_vertex_coords;\n#include \"res://shaders/common.gdshaderinc\"\nuniform float k = 0.0;\nvoid vertex() { VERTEX = bent(VERTEX); }\nvoid fragment() { float r = length(UV - 0.5) * 2.0; float q = mix(1.0, 0.45, k); float ring = smoothstep(0.10, 0.0, abs(r - q * 0.88)); ALBEDO = vec3(1.0, 0.12, 0.22); ALPHA = clamp(ring * 0.95 + 0.30 * step(r, q * 0.88), 0.0, 1.0); }"
	mark.material_override = mm; add_child(mark); mark.visible = false
	petals = MultiMeshInstance3D.new(); petals.top_level = true; var q := QuadMesh.new(); q.size = Vector2(0.075, 0.06); petals.multimesh = MultiMesh.new(); petals.multimesh.transform_format = MultiMesh.TRANSFORM_3D; petals.multimesh.use_colors = true; petals.multimesh.mesh = q; petals.multimesh.instance_count = 36; petals.custom_aabb = AABB(Vector3(-9, -9, -1e6), Vector3(18, 18, 2e6)); petals.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var pmt := ShaderMaterial.new(); pmt.shader = Shader.new(); pmt.shader.code = "shader_type spatial; render_mode cull_disabled, ambient_light_disabled, world_vertex_coords;\n#include \"res://shaders/common.gdshaderinc\"\nvoid vertex() { VERTEX = bent(VERTEX); }\nvoid fragment() { if (length((UV - 0.5) * vec2(2.0, 2.0)) > 1.0) discard; ALBEDO = COLOR.rgb; EMISSION = COLOR.rgb * amb_sky.rgb; }"
	petals.material_override = pmt; add_child(petals); pp.resize(36); pv.resize(36); pa.resize(36); pa.fill(9.0); petals.visible = false; begin(false)

func begin(on := true) -> void: # yeni oyun; menyuda gizlidir
	gap = 4.6; near_t = 6.5 if on else 0.0; rest_t = 0.0; next = EVERY; throw_t = -1.0; fly_t = -1.0; side = 1.0; near_k = 0.0; visible = on; fly.visible = false; mark.visible = false; petals.visible = false; pa.fill(9.0); bouquet.visible = true; position = Vector3(1.3, 0, main.player.position.z + gap); rotation = Vector3.ZERO; ap.play("Run"); seen = {throws = 0, hits = 0, dodges = 0}

func tick(dt: float, running: bool) -> void:
	var p: Vector3 = main.player.position; _petals(dt)
	if not running: _stand(dt, p); return
	var sp: float = main.speed
	if main.dist > next - sp * 1.9: near_t = maxf(near_t, 4.5)
	near_t = maxf(0.0, near_t - dt)
	if near_t <= 0.0:
		rest_t += dt
		if rest_t > 9.0: rest_t = 0.0; near_t = 4.5
	var want := NEAR if near_t > 0.0 else FAR
	# yan seç: boş tərəf, mümkün qədər yolun ortasına yaxın
	var best := side; var bc := 1e9
	for s in [side, -side]:
		var x: float = p.x + s * OFFX; var c := absf(x) * 0.5 + (0.0 if s == side else 0.8) + (9.0 if absf(x) > 3.0 else 0.0) + _block(x, 5.0) * 4.0
		if c < bc: bc = c; best = s
	side = best; var gx := clampf(p.x + side * OFFX, -3.0, 3.0); position.x = lerpf(position.x, gx, minf(1.0, dt * 5.0)); gap = move_toward(gap, want, dt * (4.5 if want < gap else 2.5)); near_k = move_toward(near_k, 1.0 if want < FAR else 0.0, dt * 1.1)
	var hop := _block(position.x, 1.6); position.y = move_toward(position.y, 1.15 * hop, dt * (7.0 if hop > 0.0 else 4.0)); position.z = p.z + gap; rotation.y = lerp_angle(rotation.y, clampf((position.x - gx) * 0.35, -0.4, 0.4), minf(1.0, dt * 8.0)); visible = gap < 6.8
	if throw_t < 0.0:
		if visible and ap.current_animation != "Run": ap.play("Run", 0.2)
		ap.speed_scale = clampf(sp / 11.0, 0.9, 1.6)
		if main.dist >= next and main.state == main.S.RUN and gap < NEAR + 0.6: throw_t = 0.0; next = (floorf(main.dist / EVERY) + 1.0) * EVERY; bouquet.visible = true; ap.speed_scale = 1.0; ap.play("Throw", 0.08); main.hud.pop("Gəlin gül atır! Yayın!", Color("ff9db4"), true)
	else:
		throw_t += dt; near_t = maxf(near_t, 1.5)
		if throw_t > 0.47 and bouquet.visible: _release(p)
		if throw_t > 0.93: throw_t = -1.0; ap.play("Run", 0.15)
	if fly_t < 0.0 and throw_t < 0.0 and near_t <= 0.0: bouquet.visible = true # növbəti buket
	_fly(dt, p)

func farewell() -> void: # finiş: axırıncı buketini Mirişin dalınca atır
	near_t = 9.0; fly_t = -1.0; mark.visible = false; fly.visible = false; throw_t = 0.0; next = 1e9; visible = true; gap = minf(gap, 3.4); bouquet.visible = true; ap.speed_scale = 1.0; ap.play("Throw", 0.08)

func left(dt: float) -> void: # Miriş 28 Mall-a girdi: gəlin qapının qabağında qalır
	_petals(dt); throw_t = -1.0; fly.visible = false; mark.visible = false; fly_t = -1.0; position.y = 0.0; rotation.y = lerp_angle(rotation.y, 0.0, minf(1.0, dt * 6.0)); ap.speed_scale = 1.0
	if ap.current_animation != "Stand": ap.play("Stand", 0.25)

func _block(x: float, ahead: float) -> float: # gəlinin yolunda maneə varmı
	for o in main.spawn.live:
		if o.group in ["solid", "vehicle"] and o.node.visible and o.y0 < 1.5 and absf(o.pos.x - x) < o.hx + 0.45 and position.z - o.pos.z < ahead + o.hz and position.z - o.pos.z > -o.hz - 0.7: return 1.0
	return 0.0

func _release(p: Vector3) -> void:
	bouquet.visible = false; from = bouquet.global_position - p; tx = (main.player.lane - 1) * Player.LANE; fly_t = 0.0; landed = false; fly.visible = true; mark.visible = true; seen.throws += 1

func _fly(dt: float, p: Vector3) -> void:
	if fly_t < 0.0: return
	fly_t += dt; var k := fly_t / FLY
	if k < 1.0: # Mirişlə birlikdə irəli gedir, qövslə zolağa enir
		var a := from + Vector3(p.x, 0, 0); fly.global_position = Vector3(lerpf(a.x, tx, k), lerpf(from.y + p.y, 1.05, k) + 1.7 * 4.0 * k * (1.0 - k) * 0.5, p.z + lerpf(from.z, 0.0, k)); fly.rotation = Vector3(-7.0 * k, 0.5, 2.0 * k); mark.global_position = Vector3(tx, 0.03, p.z - 0.05); (mark.material_override as ShaderMaterial).set_shader_parameter("k", k); return
	if not landed:
		landed = true; mark.visible = false
		if absf(p.x - tx) < 0.95 and p.y < 1.25: seen.hits += 1; fly.visible = false; fly_t = -1.0; burst(p + Vector3(0, 1.25, 0.1), 36); main.bouquet_hit(); return
		seen.dodges += 1; main.bouquet_dodged(); from = Vector3(tx, 1.05, p.z)
	var q := (fly_t - FLY) / 0.4; fly.global_position = Vector3(from.x, maxf(0.06, from.y * (1.0 - q * q)), from.z - 3.0 * q) # yanından keçib yola düşür
	if q >= 1.0: fly.visible = false; fly_t = -1.0; burst(fly.global_position + Vector3(0, 0.1, 0), 24)

func _stand(dt: float, p: Vector3) -> void: # Miriş yıxılanda çatıb başının üstündə durur
	if fly_t >= 0.0: fly.visible = false; mark.visible = false; fly_t = -1.0; burst(fly.global_position, 24)
	throw_t = -1.0; near_k = move_toward(near_k, 0.0, dt); near_t = 3.0; rest_t = 0.0; visible = true; bouquet.visible = true; position.y = move_toward(position.y, 0.0, dt * 4.0); var g := p + Vector3(-1.15, 0, 1.0); var d := Vector3(g.x - position.x, 0, g.z - position.z)
	if d.length() > 0.12: position += d.normalized() * minf(d.length(), dt * 9.0); ap.speed_scale = 1.1; if ap.current_animation != "Run": ap.play("Run", 0.15)
	else:
		ap.speed_scale = 1.0; if ap.current_animation != "Stand": ap.play("Stand", 0.25)
	gap = position.z - p.z; rotation.y = lerp_angle(rotation.y, atan2(position.x - p.x, position.z - p.z), minf(1.0, dt * 6.0))

func burst(at: Vector3, n: int) -> void:
	petals.visible = true
	for i in n: pp[i] = at + Vector3(randf_range(-0.2, 0.2), randf_range(-0.15, 0.2), randf_range(-0.2, 0.2)); pv[i] = Vector3(randf_range(-2.0, 2.0), randf_range(0.6, 3.0), randf_range(-1.6, 1.0) - main.speed * 0.75); pa[i] = randf() * 0.3; petals.multimesh.set_instance_color(i, [Color("c8283a"), Color("f0a0ac"), Color("fbf0e8"), Color("d9596a")][i % 4])

func _petals(dt: float) -> void:
	if not petals.visible: return
	var any := false
	for i in pa.size():
		pa[i] += dt
		if pa[i] > 2.2: petals.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -9, 0))); continue
		any = true; pv[i].y -= 4.2 * dt; pv[i] *= 1.0 - 1.6 * dt; pp[i] += pv[i] * dt; pp[i].y = maxf(pp[i].y, 0.03); var s := clampf((2.2 - pa[i]) * 3.0, 0.01, 1.0); petals.multimesh.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(pa[i] * 5.0 + i, i, pa[i] * 3.0)).scaled(Vector3.ONE * s), pp[i]))
	petals.visible = any
