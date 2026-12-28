class_name Vehicle extends Node3D
## Qarşıdan gələnlər: traktor (tək və ya arabalı) və velosipedli uşaqlar. Üzləri oyunçuya (+Z) baxır.
const DEF := {
	"traktor": {hx = 0.90, hz = 1.55, h = 2.3, v = 3.4, trig = 62.0, shift = -0.17, snd = "siqnal"},
	"qosqu": {hx = 0.90, hz = 3.25, h = 2.3, v = 3.0, trig = 62.0, shift = 1.52, snd = "siqnal"},
	"velo1": {hx = 0.30, hz = 0.75, h = 1.65, v = 3.0, trig = 52.0, shift = 0.0, snd = "zeng"},
	"velo2": {hx = 0.30, hz = 0.75, h = 1.65, v = 2.6, trig = 52.0, shift = 0.0, snd = "zeng"},
	"velo3": {hx = 0.32, hz = 0.95, h = 1.7, v = 2.8, trig = 52.0, shift = 0.0, snd = "zeng"}, # yaşlı kişi
	# şəhər maşınları: m model, w təkərlərin yeri, wm təkər modeli, r radius
	"c_sari": {hx = 0.88, hz = 2.10, h = 1.5, v = 6.5, trig = 60.0, shift = 0.0, snd = "siqnal", wm = "c_teker", r = 0.33, w = [[0.76, 1.32], [0.76, -1.28]]},
	"c_taksi": {hx = 0.88, hz = 2.10, h = 1.9, v = 6.0, trig = 60.0, shift = 0.0, snd = "siqnal", wm = "c_teker", r = 0.33, w = [[0.76, 1.32], [0.76, -1.28]]},
	"c_marsrut": {hx = 0.93, hz = 2.45, h = 2.3, v = 6.0, trig = 60.0, shift = 0.0, snd = "siqnal", wm = "c_teker", r = 0.36, w = [[0.80, 1.62], [0.80, -1.50]]},
	"c_avtobus": {hx = 1.00, hz = 3.70, h = 3.0, v = 5.0, trig = 60.0, shift = 0.0, snd = "siqnal", wm = "c_teker_b", r = 0.46, w = [[0.86, 2.35], [0.86, -2.20]]},
	"c_yuk": {hx = 0.98, hz = 3.05, h = 2.35, v = 5.0, trig = 60.0, shift = 0.0, snd = "siqnal", wm = "c_teker_b", r = 0.44, w = [[0.84, 2.05], [0.84, -1.75]]},
	# bulvar: skuter sürən adamlar və gəzinti qatarı
	"v_samokat": {hx = 0.30, hz = 0.65, h = 1.75, v = 5.0, trig = 56.0, shift = 0.0, snd = "zeng"},
	"v_samokat2": {hx = 0.30, hz = 0.65, h = 1.75, v = 4.4, trig = 56.0, shift = 0.0, snd = "zeng"},
	"v_qatar": {hx = 0.90, hz = 3.55, h = 2.25, v = 3.2, trig = 60.0, shift = 0.2, snd = "zeng"},
	"c_moped": {hx = 0.32, hz = 0.95, h = 1.7, v = 6.0, trig = 56.0, shift = 0.0, snd = "zeng", wm = "c_teker_m", r = 0.29, w = [[0.0, 0.64], [0.0, -0.66]]}}
func town() -> bool: return kind[1] == "_"
func light() -> bool: return bike() or kind == "c_moped" or kind.begins_with("v_samokat") # yüngül: yana sürüb keçir
var kind := ""
var d: Dictionary
var body: Node3D
var ap: AnimationPlayer
var ride: Node3D     # skuter: təkərləri fırlanır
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
	if kind.begins_with("v_samokat"): # ayaq üstə sürən adam: piyada modeli, "Scoot" duruşu
		ride = Ride.make(Ride.SKUTER); body.add_child(ride); var pn := "piyada1" if k == "v_samokat" else "piyada2"; var pr: Node3D = (load("res://models/%s.glb" % pn) as PackedScene).instantiate(); body.add_child(pr)
		for mi in Mats.meshes(pr): mi.material_override = Mats.skin(pn); mi.extra_cull_margin = 14.0
		var pa: AnimationPlayer = pr.find_child("AnimationPlayer", true, false); pa.get_animation("Scoot").loop_mode = Animation.LOOP_LINEAR; pa.play("Scoot"); return
	body.position.z = d.shift; var tr := Mats.make(k if town() else "traktor"); body.add_child(tr)
	for mi in Mats.meshes(tr):
		for i in mi.mesh.get_surface_count():
			if mi.mesh.surface_get_material(i).resource_name == "paint": mi.set_surface_override_material(i, Mats.named("lak"))
			elif mi.mesh.surface_get_material(i).resource_name == "glow": mi.set_surface_override_material(i, Mats.named("fara"))
	if town():
		for q in d.get("w", []):
			for s in ([-1.0, 1.0] if q[0] > 0.0 else [1.0]): var w := Mats.make(d.wm); body.add_child(w); w.position = Vector3(q[0] * s, d.r, q[1]); w.scale = Vector3.ONE * (float(d.r) / {"c_teker": 0.33, "c_teker_b": 0.46, "c_teker_m": 0.29}[d.wm]); w.set_meta("r", d.r); wheels.append(w)
		if k == "c_moped": _driver(Vector3(0, 0.30, -0.34), 0.95)
		return
	for q in [["teker_a", 0.70, 0.66, -0.72], ["teker_q", 0.68, 0.42, 1.32]]:
		for s in [-1.0, 1.0]: var w := Mats.make(q[0]); body.add_child(w); w.position = Vector3(q[1] * s, q[2], q[3]); w.set_meta("r", q[2]); wheels.append(w)
	_driver(Vector3(0, 0.74, -0.58), 0.95)
	if k == "qosqu": var c := Mats.make("o_cart"); body.add_child(c); c.position.z = -3.72

func _driver(at: Vector3, sc: float) -> void:
	var dr: Node3D = (load("res://models/agsaqqal3.glb") as PackedScene).instantiate(); body.add_child(dr); dr.position = at; dr.scale = Vector3.ONE * sc # sürücü
	for mi in Mats.meshes(dr): mi.material_override = Mats.skin("agsaqqal3"); mi.extra_cull_margin = 14.0
	var da: AnimationPlayer = dr.find_child("AnimationPlayer", true, false); da.play("Sit"); da.advance(0.1); da.active = false

func begin(pos: Vector3, zigzag := false) -> void:
	position = pos; tx = pos.x; zig = zigzag; vel = Vector3.ZERO; going = false; called = false; hit = false; t = randf() * 3.0; rotation = Vector3.ZERO; scale = Vector3.ONE
	if ap: ap.play("Ride"); ap.advance(randf()); ap.speed_scale = 0.0

func struck(px: float) -> void: # uşaq yıxılmır: yana sürüb keçir; traktor əyləc verir
	hit = true; Sfx.play_at(d.snd, self, -2.0)
	if light(): tx = position.x + (1.0 if position.x >= px else -1.0) * 1.3; vel.z = 1.6
	else: vel.z = 0.0

func shove(px: float) -> void: # çay gücü: yoldan kənara çəkilir
	hit = true; tx = position.x + (3.4 if position.x > px + 0.05 or (absf(position.x - px) <= 0.05 and position.x > 0.0) else -3.4); Sfx.play_at(d.snd, self, -2.0); vel.z = d.v

# asqı: kuzov yaylı-amortizatorlu; yolun nahamarlığı və dönmə onu yellədir
var sp := Vector3.ZERO   # y, x-meyl, z-meyl
var sv := Vector3.ZERO
var bump_t := 0.0
func _suspend(dt: float) -> void:
	var soft := 1.0 if not town() else 0.55; bump_t -= dt * minf(1.0, vel.z)
	if bump_t <= 0.0: bump_t = randf_range(0.18, 0.7); sv += Vector3(randf_range(0.05, 0.16), randf_range(-0.10, 0.10), randf_range(-0.09, 0.09)) * soft
	var goal := Vector3(0, 0, clampf(vel.x * (-0.05 if light() else 0.022), -0.12, 0.12)); var h := minf(dt, 0.033)
	sv += ((goal - sp) * 140.0 - sv * 9.0) * h; sp += sv * h; body.position.y = clampf(sp.x, -0.03, 0.04); body.rotation.x = clampf(sp.y, -0.04, 0.04); body.rotation.z = clampf(sp.z, -0.15, 0.15)

func tick(dt: float, pz: float, pspeed: float) -> void:
	var dist := pz - position.z; t += dt
	if ap: ap.active = dist < 75.0
	if not going and dist < d.trig + pspeed: going = true; vel.z = d.v
	if not called and dist > 0.0 and dist < pspeed * 1.6 + 8.0: called = true; Sfx.play_at(d.snd, self, -7.0 if bike() else -5.0, randf_range(0.96, 1.05) * (1.12 if town() else 1.0))
	if zig and dist < pspeed * 1.7 + 9.0: zig = false; tx = Player.LANE * [-1, 1].pick_random() if absf(tx) < 0.5 else 0.0
	var side := 6.0 if hit else 2.6; vel.x = clampf((tx - position.x) * 4.0, -side, side); position += vel * dt
	rotation.y = lerp_angle(rotation.y, atan2(vel.x, maxf(vel.z, 1.5)) * 0.8, minf(1.0, dt * 7.0))
	if bike():
		ap.speed_scale = vel.z / (TAU * 0.27 * 2.0) * 1.15; rotation.z = lerpf(rotation.z, -vel.x * 0.09 + sin(t * 3.1) * 0.025, minf(1.0, dt * 7.0))
	else:
		if ride: Ride.roll(ride, vel.z * dt)
		for w in wheels: w.rotation.x += vel.z * dt / float(w.get_meta("r"))
		_suspend(dt)
