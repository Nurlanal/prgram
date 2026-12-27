class_name Vehicle extends Node3D
## Qarşıdan gələnlər: traktor (tək və ya arabalı) və velosipedli uşaqlar. Üzləri oyunçuya (+Z) baxır.
const DEF := {
	"traktor": {hx = 0.90, hz = 1.55, h = 2.3, v = 3.4, trig = 62.0, shift = -0.17, snd = "siqnal"},
	"qosqu": {hx = 0.90, hz = 3.25, h = 2.3, v = 3.0, trig = 62.0, shift = 1.52, snd = "siqnal"},
	"velo1": {hx = 0.30, hz = 0.75, h = 1.65, v = 3.0, trig = 52.0, shift = 0.0, snd = "zeng"},
	"velo2": {hx = 0.30, hz = 0.75, h = 1.65, v = 2.6, trig = 52.0, shift = 0.0, snd = "zeng"},
	"velo3": {hx = 0.32, hz = 0.95, h = 1.7, v = 2.8, trig = 52.0, shift = 0.0, snd = "zeng"}} # yaşlı kişi
var kind := ""
var d: Dictionary
var body: Node3D
var ap: AnimationPlayer
var wheels: Array[Node3D] = []
var vel := Vector3.ZERO
var tx := 0.0
var zig := false     # yaxınlaşanda zolağını bir dəfə dəyişir
var going := false
var called := false
var hit := false
var t := 0.0

func bike() -> bool: return kind.begins_with("velo")

func setup(k: String) -> void:
	kind = k; d = DEF[k]; body = Node3D.new(); add_child(body)
	if bike():
		var n: Node3D = (load("res://models/%s.glb" % k) as PackedScene).instantiate(); body.add_child(n); n.scale = Vector3.ONE * (1.28 if k == "velo3" else 1.0)
		for mi in Mats.meshes(n): mi.material_override = Mats.skin(k); mi.extra_cull_margin = 14.0
		ap = n.find_child("AnimationPlayer", true, false); ap.get_animation("Ride").loop_mode = Animation.LOOP_LINEAR; return
	body.position.z = d.shift; var tr := Mats.make("traktor"); body.add_child(tr)
	for mi in Mats.meshes(tr):
		for i in mi.mesh.get_surface_count():
			if mi.mesh.surface_get_material(i).resource_name == "paint": mi.set_surface_override_material(i, Mats.named("lak"))
			elif mi.mesh.surface_get_material(i).resource_name == "glow": mi.set_surface_override_material(i, Mats.named("fara"))
	for q in [["teker_a", 0.70, 0.66, -0.72], ["teker_q", 0.68, 0.42, 1.32]]:
		for s in [-1.0, 1.0]: var w := Mats.make(q[0]); body.add_child(w); w.position = Vector3(q[1] * s, q[2], q[3]); w.set_meta("r", q[2]); wheels.append(w)
	var dr: Node3D = (load("res://models/agsaqqal3.glb") as PackedScene).instantiate(); body.add_child(dr); dr.position = Vector3(0, 0.74, -0.58); dr.scale = Vector3.ONE * 0.95 # sürücü
	for mi in Mats.meshes(dr): mi.material_override = Mats.skin("agsaqqal3"); mi.extra_cull_margin = 14.0
	var da: AnimationPlayer = dr.find_child("AnimationPlayer", true, false); da.play("Sit"); da.advance(0.1); da.active = false
	if k == "qosqu": var c := Mats.make("o_cart"); body.add_child(c); c.position.z = -3.72

func begin(pos: Vector3, zigzag := false) -> void:
	position = pos; tx = pos.x; zig = zigzag; vel = Vector3.ZERO; going = false; called = false; hit = false; t = randf() * 3.0; rotation = Vector3.ZERO; scale = Vector3.ONE
	if ap: ap.play("Ride"); ap.advance(randf()); ap.speed_scale = 0.0

func struck(px: float) -> void: # uşaq yıxılmır: yana sürüb keçir; traktor əyləc verir
	hit = true; Sfx.play(d.snd, -2.0)
	if bike(): tx = position.x + (1.0 if position.x >= px else -1.0) * 1.3; vel.z = 1.6
	else: vel.z = 0.0

func shove(px: float) -> void: # çay gücü: yoldan kənara çəkilir
	hit = true; tx = position.x + (3.4 if position.x > px + 0.05 or (absf(position.x - px) <= 0.05 and position.x > 0.0) else -3.4); Sfx.play(d.snd, -2.0); vel.z = d.v

func tick(dt: float, pz: float, pspeed: float) -> void:
	var dist := pz - position.z; t += dt
	if ap: ap.active = dist < 75.0
	if not going and dist < d.trig + pspeed: going = true; vel.z = d.v
	if not called and dist > 0.0 and dist < pspeed * 1.6 + 8.0: called = true; Sfx.play(d.snd, -7.0 if bike() else -5.0, randf_range(0.96, 1.05))
	if zig and dist < pspeed * 1.7 + 9.0: zig = false; tx = Player.LANE * [-1, 1].pick_random() if absf(tx) < 0.5 else 0.0
	var side := 6.0 if hit else 2.6; vel.x = clampf((tx - position.x) * 4.0, -side, side); position += vel * dt
	rotation.y = lerp_angle(rotation.y, atan2(vel.x, maxf(vel.z, 1.5)) * 0.8, minf(1.0, dt * 7.0))
	if bike():
		ap.speed_scale = vel.z / (TAU * 0.27 * 2.0) * 1.15; rotation.z = lerpf(rotation.z, -vel.x * 0.09 + sin(t * 3.1) * 0.025, minf(1.0, dt * 7.0))
	else:
		for w in wheels: w.rotation.x += vel.z * dt / float(w.get_meta("r"))
		body.position.y = absf(sin(t * 17.0)) * 0.012; body.rotation.z = sin(t * 5.3) * 0.008 * minf(1.0, vel.z)
