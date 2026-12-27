class_name Animal extends Node3D
## Hər növün öz davranışı olan yüngül AI (vəziyyət maşını).
const DEF := {
	"qoyun": {hx = 0.32, hz = 0.55, h = 0.80, walk = 0.8, run = 4.0, snd = "qoyun"},
	"quzu": {hx = 0.22, hz = 0.32, h = 0.50, walk = 0.8, run = 5.2, snd = "quzu"},
	"inek": {hx = 0.42, hz = 0.95, h = 1.60, walk = 1.25, run = 4.0, snd = "inek"},
	"dana": {hx = 0.32, hz = 0.62, h = 1.05, walk = 2.3, run = 4.5, snd = "dana"},
	"at": {hx = 0.38, hz = 1.00, h = 1.90, walk = 1.4, run = 8.5, snd = "at"},
	"essek": {hx = 0.36, hz = 0.80, h = 1.60, walk = 1.1, run = 5.0, snd = "essek"},
	"keci": {hx = 0.26, hz = 0.50, h = 0.92, walk = 1.0, run = 4.6, snd = "keci"},
	"it": {hx = 0.24, hz = 0.45, h = 0.75, walk = 1.2, run = 7.0, snd = "it"},
	"toyuq": {hx = 0.18, hz = 0.20, h = 0.45, walk = 0.5, run = 3.6, snd = "toyuq"},
	"pisik": {hx = 0.16, hz = 0.28, h = 0.42, walk = 0.8, run = 5.0, snd = ""},
	"piyada1": {hx = 0.30, hz = 0.28, h = 1.75, walk = 1.45, run = 3.0, snd = ""}, # şəhər piyadaları: keçiddə yolu keçir
	"piyada2": {hx = 0.30, hz = 0.28, h = 1.75, walk = 1.15, run = 3.0, snd = ""},
	"xoruz": {hx = 0.20, hz = 0.24, h = 0.55, walk = 0.5, run = 4.4, snd = "xoruz"}}
var kind := ""
var d: Dictionary
var ap: AnimationPlayer
var state := ""
var t := 0.0
var tx := 0.0
var vel := Vector3.ZERO
var yaw := 0.0
var called := false
var flag := false
var cur := ""
var bump := 0.0

func setup(k: String) -> void:
	kind = k; d = DEF[k]; var n: Node3D = (load("res://models/%s.glb" % k) as PackedScene).instantiate(); add_child(n)
	for mi in Mats.meshes(n): mi.material_override = Mats.skin(k); mi.extra_cull_margin = 14.0
	ap = n.find_child("AnimationPlayer", true, false)
	for a in ap.get_animation_list(): ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR if a != "Call" else Animation.LOOP_NONE

func play(a: String, sp := 1.0) -> void:
	if cur == a and ap.is_playing(): ap.speed_scale = sp; return
	cur = a; ap.speed_scale = sp; ap.play(a, 0.2)

func begin(pos: Vector3, target_x: float) -> void:
	position = pos; tx = target_x; vel = Vector3.ZERO; t = randf_range(0.0, 2.0); called = false; flag = false; bump = 0.0; cur = ""; visible = true; scale = Vector3.ONE * (randf_range(0.94, 1.07) if not kind.begins_with("piyada") else randf_range(1.0, 1.06))
	state = "wait"; yaw = randf_range(-PI, PI)
	match kind:
		"qoyun": yaw = [PI / 2, -PI / 2, 0.4, PI - 0.4].pick_random() + randf_range(-0.3, 0.3); play("Eat" if randf() < 0.5 else "Idle")
		"quzu", "inek", "dana", "at", "pisik", "piyada1", "piyada2": yaw = -PI / 2 * signf(pos.x); play("Idle" if kind != "at" else "Eat")
		"essek": yaw = randf_range(-0.35, 0.35); play("Idle")
		"keci": yaw = 0.0; state = "hop"; play("Idle")
		"it": yaw = -PI / 2 * signf(pos.x); play("Idle")
		_: play("Eat" if randf() < 0.6 else "Idle")
	rotation = Vector3(0, yaw, 0); ap.advance(randf() * 1.5)

func call_out(vol := -4.0) -> void:
	if called: return
	called = true; Sfx.play_at(d.snd, self, vol, randf_range(0.93, 1.08))

func struck(_from_x: float) -> void:
	state = "hit"; t = 0.0; called = false; call_out(0.0); play("Call"); vel = Vector3(-4.2, 0, -1.5) if not kind.begins_with("piyada") else Vector3(-1.2, 0, 0.6)

func tick(dt: float, pz: float, px: float, pspeed: float) -> void:
	var dist := pz - position.z   # müsbət – qabaqdadır
	if dist > 75.0: ap.active = false; return
	ap.active = true; t += dt
	match kind:
		"qoyun": _sheep(dt, dist)
		"pisik": _crosser(dt, dist, pspeed * 1.15 + 3.0, d.run, "Run", 1.25)
		"piyada1", "piyada2": _crosser(dt, dist, maxf(58.0, pspeed * 3.6), d.walk, "Walk", d.walk / 1.25)
		"quzu": _crosser(dt, dist, pspeed * 1.35 + 4.0, d.run, "Run", 1.0)
		"inek": _crosser(dt, dist, maxf(52.0, pspeed * 3.4), d.walk, "Walk", 1.1)
		"dana": _crosser(dt, dist, maxf(34.0, pspeed * 2.0), d.walk, "Walk", 1.5)
		"at": _horse(dt, dist, pspeed)
		"essek": _donkey(dist)
		"keci": _goat(dt, dist)
		"it": _dog(dt, dist, px, pspeed)
		"toyuq", "xoruz": _bird(dt, dist, px)
	if state == "hit": vel *= 1.0 - minf(1.0, dt * 3.0)
	position += vel * dt
	if vel.length_squared() > 0.05 and state != "hit": yaw = atan2(vel.x, vel.z)
	rotation.y = lerp_angle(rotation.y, yaw, minf(1.0, dt * 8.0))

func _sheep(dt: float, dist: float) -> void:
	if state == "hit": return
	if state == "wait" and t > 3.0: state = "step"; t = 0.0; tx = position.x + randf_range(-0.25, 0.25); vel = Vector3(signf(tx - position.x) * d.walk * 0.4, 0, randf_range(-0.3, 0.3)); play("Walk", 0.7)
	elif state == "step" and t > 0.8: state = "wait"; t = randf_range(-1.0, 1.0); vel = Vector3.ZERO; play(["Eat", "Idle"].pick_random())
	if dist < 17.0 and not called and dist > 0.0:
		if randf() < dt * 5.0: state = "look"; vel = Vector3.ZERO; yaw = randf_range(-0.5, 0.5); play("Call"); call_out(-6.0)

func _crosser(_dt: float, dist: float, trig: float, sp: float, a: String, rate: float) -> void:
	if state == "wait" and dist < trig: state = "go"; vel = Vector3(signf(tx - position.x) * sp, 0, 0); play(a, rate); call_out(-5.0)
	elif state == "go" and (tx - position.x) * vel.x <= 0.0:
		state = "done"; vel = Vector3.ZERO; play("Idle"); yaw += randf_range(-0.6, 0.6); called = d.snd == ""
	elif state == "done" and dist < 14.0 and not called: call_out(-6.0); play("Call")

func _horse(_dt: float, dist: float, pspeed: float) -> void:
	if state == "wait" and dist < pspeed * 2.0 + 10.0: state = "rear"; t = 0.0; play("Call", 1.8); call_out(-1.0)
	elif state == "rear" and t > 0.55:
		state = "go"
		if flag: vel = Vector3(signf(tx - position.x) * 5.5, 0, -5.5)
		else: vel = Vector3(signf(tx - position.x) * d.run, 0, 0)
		play("Run", 1.1)
	elif state == "go" and (tx - position.x) * vel.x <= 0.0: vel = Vector3(0, 0, -8.0) if flag else Vector3.ZERO; state = "done"; play("Run" if flag else "Idle")

func _donkey(dist: float) -> void:
	if state == "hit": return
	if dist < 30.0 and dist > 0.0 and not called: call_out(-1.0); play("Call"); state = "bray"; t = 0.0
	elif state == "bray" and t > 1.6: state = "idle"; play("Idle")

func _goat(_dt: float, dist: float) -> void:
	if state == "hop" and dist < 42.0 and dist > 9.0 and t > 1.5:
		var l: int = clampi(roundi(position.x / Player.LANE) + [-1, 1].pick_random(), -1, 1); tx = l * Player.LANE
		if absf(tx - position.x) > 0.5: state = "jump"; t = 0.0; vel = Vector3(signf(tx - position.x) * d.run, 0, 0); play("Run", 1.2); call_out(-5.0)
		else: t = 0.6
	elif state == "jump":
		position.y = sin(clampf(t / (Player.LANE / d.run), 0.0, 1.0) * PI) * 0.55
		if (tx - position.x) * vel.x <= 0.0: position.x = tx; position.y = 0.0; vel = Vector3.ZERO; yaw = 0.0; state = "hop"; t = 0.0; play("Idle")

func _dog(dt: float, dist: float, px: float, pspeed: float) -> void:
	if state == "wait" and dist < 34.0: state = "go"; t = 0.0; play("Run"); call_out(-2.0)
	elif state == "go":
		vel.z = -pspeed * 0.62; vel.x = clampf((tx - position.x) * 4.0, -5.0, 5.0)
		if t > 1.2: t = 0.0; tx = clampi(roundi(position.x / Player.LANE) + randi_range(-1, 1), -1, 1) * Player.LANE; Sfx.play_at("it", self, -7.0, randf_range(0.9, 1.15))
		if dist < -1.5: state = "chase"; t = 0.0
	elif state == "chase":
		vel.z = -(pspeed * 0.93 if t < 3.0 else pspeed * 0.4); vel.x = clampf((px + 0.9 - position.x) * 3.0, -4.0, 4.0)
		if fmod(t, 0.9) < dt: Sfx.play_at("it", self, -8.0, randf_range(0.95, 1.1))

func _bird(dt: float, dist: float, px: float) -> void:
	if state == "wait":
		if kind == "xoruz" and dist < 32.0 and not called: call_out(-3.0); play("Call"); yaw = 0.0
		if dist < 11.5 and dist > -1.0:
			state = "flee"; t = 0.0; var s := 1.0 if position.x - px + randf_range(-0.8, 0.8) >= 0.0 else -1.0
			vel = Vector3(s * d.run * randf_range(0.8, 1.5), 0, randf_range(-6.0, -1.0)); play("Run", 1.2); Sfx.play_at("toyuq2", self, -7.0, randf_range(0.9, 1.2))
	elif state == "flee":
		var lift := 1.5 if kind == "xoruz" else 0.45; position.y = maxf(0.0, sin(minf(t * 1.7, PI)) * lift)
		if fmod(t, 0.35) < dt: vel.x += randf_range(-1.5, 1.5)
		if absf(position.x) > 3.7: vel.x *= 0.6
		if t > 2.4: vel = Vector3.ZERO; state = "done"; play("Idle"); position.y = 0.0
