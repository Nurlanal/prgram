class_name Player extends CharacterBody3D
## Oyunçu: sinəyə bərkidilmiş kamera, tam bədən, hərəkət, atış, sağlamlıq. Dözüm həddi yoxdur – qaçış limitsizdir.
signal died
signal hurt_sig(from: Vector3)
signal shot(pos: Vector3, radius: float)
signal msg(t: String)
const CAM_H := [1.40, .92, .36]
const COL_H := [1.78, 1.25, .62]
const SPEED := [[2.5, 5.6], [1.5, 1.5], [.75, .75]]
var g: Game
var cam: Camera3D
var rig: Node3D
var vm: ViewModel
var torch: SpotLight3D
var torch_on := false
var fill: OmniLight3D
var near_w := 0.0
var body: Node3D
var bap: AnimationPlayer
var col: CollisionShape3D
var shape: CapsuleShape3D
# nişan və kamera
var yaw := 0.0
var pitch := 0.0
var cyaw := 0.0
var cpitch := 0.0
var cv := Vector2.ZERO
var roll := 0.0
var look := Vector2.ZERO           # bu kadrda toplanan baxış (radian)
var look_r := Vector2.ZERO
var shake := Vector3.ZERO
var shake_v := Vector3.ZERO
var cam_h := 1.4
var land := 0.0
var land_v := 0.0
var stride := 0.0
var step_s := 0.0
var lean := 0.0
var lean_to := 0.0
# giriş
var mv := Vector2.ZERO
var want_sprint := false
var fire := false
var fire_p := false
var aim := false
var stance := 0
# vəziyyət
var hp := 100.0
var kits := 1
var dead := false
var locked := false
var can_shoot := true
var own := {rifle = true, pistol = true, shotgun = false}
var ammo := {rifle = [30, 120], pistol = [15, 45], shotgun = [7, 0]}
var w := "rifle"
var next_w := ""
var cd := 0.0
var rl := -1.0
var rl_snd := 0
var pump := -1.0
var draw_t := 0.0
var bloom := 0.0
var since_shot := 9.0
var moving := false
var sprinting := false
var grounded_t := 0.0
var vault_t := -1.0
var vault_a := Vector3.ZERO
var vault_b := Vector3.ZERO
var heal_t := -1.0
var vel_h := Vector3.ZERO
var hurt_v := 0.0
var regen_t := 0.0
var expo := 1.0
var breath := 0.0
var fall_v := 0.0
var shots := 0
var hits := 0
var god := false
var ammo_inf := false

func setup(game: Game) -> void:
	g = game; collision_layer = 2; collision_mask = 1 | 8; floor_max_angle = deg_to_rad(50); floor_snap_length = .45; safe_margin = .03
	shape = CapsuleShape3D.new(); shape.radius = .32; shape.height = COL_H[0]; col = CollisionShape3D.new(); col.shape = shape; col.position.y = COL_H[0] / 2; add_child(col)
	rig = Node3D.new(); rig.top_level = true; rig.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(rig)
	cam = Camera3D.new(); cam.keep_aspect = Camera3D.KEEP_WIDTH; cam.near = .03; cam.far = 1800; cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; rig.add_child(cam)
	vm = ViewModel.new(); cam.add_child(vm); vm.setup()
	torch = SpotLight3D.new(); torch.spot_range = 38; torch.spot_angle = 27; torch.spot_angle_attenuation = .7; torch.spot_attenuation = .85; torch.light_energy = 5.0; torch.light_cull_mask = 1; torch.light_color = Color(1, .96, .88); torch.visible = false; torch.position = Vector3(.10, -.08, -.1); torch.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; cam.add_child(torch); fill = OmniLight3D.new(); fill.light_cull_mask = 2; fill.omni_range = 2.2; fill.light_energy = 0; fill.position = Vector3(-.25, .35, .1); fill.light_color = Color(.85, .9, 1); fill.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; cam.add_child(fill)
	body = load("res://models/pbody.glb").instantiate(); add_child(body); Mats.dress(body); bap = body.find_children("*", "AnimationPlayer", true, false)[0]; loop_all(bap); body.top_level = true; body.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	for m in body.find_children("*", "MeshInstance3D", true, false): m.extra_cull_margin = 2.0; m.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	Cfg.changed.connect(_cfg); _cfg(); vm.equip(w)

static func loop_all(ap: AnimationPlayer) -> void:
	for a in ap.get_animation_list():
		if not (a.begins_with("death") or a.ends_with("reload")): ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR

func _cfg() -> void: torch.shadow_enabled = Cfg.p().spot

func spawn(p: Vector3, y: float) -> void:
	global_position = p + Vector3.UP * .1; yaw = y; cyaw = y; pitch = 0; cpitch = 0; cv = Vector2.ZERO; velocity = Vector3.ZERO; vel_h = Vector3.ZERO; dead = false; stance = 0; rl = -1; pump = -1; heal_t = -1; vault_t = -1; lean_to = 0; aim = false; fire = false; hurt_v = 0; reset_physics_interpolation(); cam_h = CAM_H[0]; roll = 0; shake = Vector3.ZERO; vm.stop()

func aim_basis() -> Basis: return Basis.from_euler(Vector3(pitch, yaw, 0))
func eye() -> Vector3: return cam.global_position
func chest() -> Vector3: return global_position + Vector3.UP * (cam_h - .08)
func vis_k() -> float: return [1.0, .62, .38][stance] * (1.25 if moving else .9) * (1.7 if torch_on else 1.0)

func add_look(d: Vector2) -> void: look += d

func _physics_process(dt: float) -> void:
	if g == null or not g.playing: return
	if vault_t >= 0.0:
		vault_t += dt / .55; var u := clampf(vault_t, 0, 1); var s := u * u * (3 - 2 * u); global_position = vault_a.lerp(vault_b, s) + Vector3.UP * sin(u * PI) * .22
		if vault_t >= 1.0: vault_t = -1; velocity = -Basis(Vector3.UP, yaw).z * 1.5
		return
	var dir := Vector3.ZERO
	if not dead and not locked: dir = Basis(Vector3.UP, yaw) * Vector3(mv.x, 0, mv.y)
	if dir.length() > 1: dir = dir.normalized()
	moving = dir.length() > .12; sprinting = want_sprint and moving and mv.y < -.35 and not aim and rl < 0 and heal_t < 0 and not dead
	if sprinting and stance > 0 and room(0): stance = 0
	sprinting = sprinting and stance == 0
	var sp: float = SPEED[stance][1 if sprinting else 0] * (.62 if aim and stance == 0 else 1.0) * (.55 if heal_t >= 0 else 1.0)
	vel_h = vel_h.lerp(dir * sp, 1 - exp(-dt * (9.0 if is_on_floor() else 1.6)))
	velocity.x = vel_h.x; velocity.z = vel_h.z
	if is_on_floor():
		if fall_v < -4.5:
			land_v -= minf(-fall_v, 12) * .28
			Sfx.play("step", .9, .7); Sfx.play("cloth", .7)
			if fall_v < -11:
				damage((-fall_v - 11) * 9, global_position)
		grounded_t = .12; fall_v = 0
	else: velocity.y -= 14.5 * dt; grounded_t -= dt; fall_v = velocity.y
	move_and_slide(); vel_h = Vector3(velocity.x, 0, velocity.z) if is_on_wall() else vel_h
	if global_position.y < g.world.height(global_position.x, global_position.z) - 3: global_position.y = g.world.height(global_position.x, global_position.z) + .2
	var h: float = COL_H[stance]; shape.height = maxf(.645, move_toward(shape.height, h, dt * 4)); col.position.y = shape.height / 2

func room(st: int) -> bool:
	var q := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * .3, global_position + Vector3.UP * (COL_H[st] + .05), 1); return get_world_3d().direct_space_state.intersect_ray(q).is_empty()

func set_stance(s: int) -> void:
	if dead or locked: return
	if s == stance: s = 0
	if s < stance and not room(s): msg.emit("Burada qalxmaq olmur"); return
	stance = s; Sfx.play("cloth", .6)

func jump() -> void:
	if dead or locked or vault_t >= 0: return
	if stance > 0: set_stance(0); return
	if try_vault(): return
	if grounded_t > 0: velocity.y = 4.7; grounded_t = 0; Sfx.play("cloth", .6)

func try_vault() -> bool:
	var sp := get_world_3d().direct_space_state; var f := -Basis(Vector3.UP, yaw).z; var o := global_position
	var lo := sp.intersect_ray(PhysicsRayQueryParameters3D.create(o + Vector3.UP * .45, o + Vector3.UP * .45 + f * 1.15, 1))
	if lo.is_empty() or not sp.intersect_ray(PhysicsRayQueryParameters3D.create(o + Vector3.UP * 1.45, o + Vector3.UP * 1.45 + f * 1.7, 1)).is_empty(): return false
	for d in [1.9, 1.5, 1.1]:
		var a: Vector3 = o + Vector3.UP * 1.6 + f * d; var dn := sp.intersect_ray(PhysicsRayQueryParameters3D.create(a, a + Vector3.DOWN * 3.2, 1))
		if dn.is_empty() or dn.normal.y < .6: continue
		var y: float = dn.position.y - o.y; if y > 1.25 or y < -1.6: continue
		var q := PhysicsShapeQueryParameters3D.new(); q.shape = shape; q.collision_mask = 1; q.margin = -.05; q.transform = Transform3D(Basis(), dn.position + Vector3.UP * (shape.height / 2 + .08)); if not sp.intersect_shape(q, 1).is_empty(): continue
		vault_t = 0; vault_a = o; vault_b = dn.position + Vector3.UP * .03; Sfx.play("cloth", .9); return true
	return false

func lean_cmd(s: int) -> void: lean_to = 0.0 if signf(lean_to) == s else float(s)
func toggle_torch() -> void:
	if not dead:
		torch_on = not torch_on; torch.visible = torch_on; Sfx.play("flash", .7)

func switch_to(n: String) -> void:
	if dead or n == w or not own[n] or vault_t >= 0: return
	rl = -1; pump = -1; heal_t = -1; w = n; draw_t = vm.clip_len("draw") if vm.cur != "" else .4; vm.equip(n); Sfx.play("cloth", .5); Sfx.play("magIn", .35, 1.2)
func next_weapon() -> void:
	var o := WeaponDB.ORDER; var i := o.find(w)
	for k in range(1, 4):
		if own[o[(i + k) % 3]]:
			switch_to(o[(i + k) % 3]); return

func reload() -> void:
	var W: Dictionary = WeaponDB.W[w]; if dead or rl >= 0 or draw_t > 0 or heal_t >= 0 or ammo[w][0] >= W.mag or (ammo[w][1] <= 0 and not ammo_inf): return
	rl = 0; rl_snd = 0; vm.play("shell_in" if w == "shotgun" else "reload")

func use_kit() -> void:
	if dead or heal_t >= 0 or kits <= 0 or hp >= 99: return
	rl = -1; heal_t = 0; vm.stop(); Sfx.play("med", .8)

func _process(dt: float) -> void:
	if g == null or not g.playing: return
	dt = minf(dt, .05); _look(dt); _weapon(dt); _body(dt); _health(dt)

func _look(dt: float) -> void:
	var prev := Vector2(yaw, pitch)
	if not dead and not locked: yaw -= look.x; pitch = clampf(pitch - look.y, -1.35, 1.30)
	look = Vector2.ZERO; var d := Vector2(yaw - prev.x, pitch - prev.y); look_r = look_r.lerp(d / maxf(dt, .001) * .016, 1 - exp(-dt * 14))
	# kamera bədənə bağlıdır: nişan qabaqda gedir, kamera yayla çatır
	var st: float = Cfg.d.stab; var k := lerpf(210, 90, st) * (1.0 + vm.ads * 2.6); var c := 2.0 * sqrt(k) * .92
	var e := Vector2(yaw - cyaw, pitch - cpitch); var n := 3; var h := dt / n
	for i in n: cv += (e * k - cv * c) * h; cyaw += cv.x * h; cpitch += cv.y * h; e = Vector2(yaw - cyaw, pitch - cpitch)
	var mx := lerpf(.24, .03, vm.ads); cyaw = clampf(cyaw, yaw - mx, yaw + mx); cpitch = clampf(cpitch, pitch - mx * .7, pitch + mx * .7)
	# addım
	var sp := Vector2(velocity.x, velocity.z).length() if vault_t < 0 else 0.0; var on := is_on_floor() and sp > .25
	if on: stride += dt * (2.6 + sp * 1.28) * (.8 if stance == 2 else 1.0)
	var idx := floorf(stride / PI)
	if on and idx != step_s: step_s = idx; _step(sp)
	var q := (1.0 - st * .62) * (1 - vm.ads * .72); var m := clampf(sp / 4.5, 0, 1.25); var s := sin(stride); var cc := cos(stride * 2)
	# zərbə yayı
	shake_v += (-shake * 190.0 - shake_v * 17.0) * dt; shake += shake_v * dt; land_v += (-land * 130.0 - land_v * 15.0) * dt; land += land_v * dt
	breath += dt * (1.45 + clampf(sp / 6, 0, 1) * 2.4 + hurt_v); var br := sin(breath) * (1 + m * .8 + (1 - hp / 100.0))
	lean = lerpf(lean, lean_to if stance < 2 and not sprinting else 0.0, 1 - exp(-dt * 8)); var side := Basis(Vector3.UP, cyaw).x
	var lx := lean * .42
	if absf(lx) > .02:
		var a := global_position + Vector3.UP * cam_h; var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a, a + side * (lx + signf(lx) * .2), 1)); if not r.is_empty(): lx = signf(lx) * maxf(0, a.distance_to(r.position) - .2)
	cam_h = lerpf(cam_h, CAM_H[stance], 1 - exp(-dt * 8)); var tr := look_r.x * .9 - velocity.dot(side) * .006
	roll = lerpf(roll, tr, 1 - exp(-dt * 7)); var bp := global_position if not is_physics_interpolated_and_enabled() else get_global_transform_interpolated().origin
	var up := Vector3(0, cam_h + land * .9 + cc * .026 * m * q + br * .0035, 0); var fwd := -Basis(Vector3.UP, cyaw).z
	rig.global_position = bp + up + side * (lx + s * .020 * m * q) + fwd * .12
	var dz := 1.25 if dead else 0.0
	rig.global_basis = Basis.from_euler(Vector3(cpitch + shake.x + cc * .0065 * m * q + br * .0016 + land * .25, cyaw + shake.y + s * .0055 * m * q, roll + shake.z + s * .0085 * m * q - lean * .20 + dz * 0), EULER_ORDER_YXZ)
	if dead: _dead_cam(dt)
	cam.fov = lerpf(cam.fov, float(Cfg.d.fov) * lerpf(1.0, .72, vm.ads) + (3.0 if sprinting else 0.0), 1 - exp(-dt * 10))
	# silah divara yaxınlaşanda geri çəkilir
	var ab := aim_basis(); var wr := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(cam.global_position, cam.global_position - ab.z * .95, 1)); vm.wall = lerpf(vm.wall, 0.0 if wr.is_empty() else clampf((.95 - cam.global_position.distance_to(wr.position)) / .6, 0, 1), 1 - exp(-dt * 10))
	vm.low = lerpf(vm.low, 1.0 if vault_t >= 0 or heal_t >= 0 or dead else 0.0, 1 - exp(-dt * 9))
	vm.update(dt, Vector2(yaw - cyaw - shake.y, pitch - cpitch - shake.x * .8), look_r, stride, sp if on else 0.0, lean, aim and rl < 0 and not sprinting and draw_t <= 0, sprinting and since_shot > .25, since_shot > 4 and not aim and rl < 0)

var dcam := 0.0
func _dead_cam(dt: float) -> void:
	dcam = minf(1, dcam + dt * 1.1); var u := dcam * dcam; var gy := g.world.height(global_position.x, global_position.z); rig.global_position.y = lerpf(rig.global_position.y, gy + .2, u); rig.rotation.z = lerpf(rig.rotation.z, 1.2, u); rig.rotation.x = lerpf(rig.rotation.x, .15, u)

func _step(sp: float) -> void:
	var on := "ground"; var c := get_last_slide_collision(); var q := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * .3, global_position + Vector3.DOWN * .5, 1); var r := get_world_3d().direct_space_state.intersect_ray(q)
	if not r.is_empty(): on = r.collider.get_meta("s", "ground")
	if on == "ground": on = g.world.ground_surf(global_position.x, global_position.z)
	var v: float = [.5, .25, .22][stance] * (1.5 if sprinting else 1.0)
	match on:
		"stone": Sfx.play("stepIn", v, .95)
		"wood": Sfx.play("stepIn", v, .72)
		"metal": Sfx.play("stepIn", v, 1.25)
		_: Sfx.play("step", v, .9 if on == "grass" else 1.0)
	if randf() < .55: Sfx.play("cloth", v * .5)
	if sprinting and on in ["dirt", "grass"]: g.fx.burst("step", global_position, Vector3.UP)
	g.noise(global_position, [9.0, 3.5, 1.5][stance] * (2.2 if sprinting else 1.0) * clampf(sp / 2.5, .4, 1.2))

func _weapon(dt: float) -> void:
	since_shot += dt; cd -= dt; draw_t -= dt; bloom = move_toward(bloom, 0, dt * 2.2); var W: Dictionary = WeaponDB.W[w]
	if dead: return
	if heal_t >= 0:
		heal_t += dt; if heal_t >= 2.2: heal_t = -1; kits -= 1; hp = minf(100, hp + 60); msg.emit("Yara sarındı"); vm.play("draw")
	elif rl >= 0: _reload(dt, W)
	elif draw_t <= 0:
		if vm.clip == "draw" and vm.act_to > 0 and vm.ct >= vm.clip_len("draw"): vm.stop()
		if pump >= 0:
			pump += dt / .55; if pump >= .25 and rl_snd == 0: rl_snd = 1; Sfx.play("pump", .8); g.fx.shell(vm.eject(), cam.global_basis * Vector3(1.9, 1.2, .2), true)
			if pump >= 1: pump = -1; vm.stop()
	if can_shoot and not locked and not sprinting and heal_t < 0 and draw_t <= 0 and cd <= 0 and pump < 0 and vault_t < 0 and (fire if W.auto else fire_p):
		if rl >= 0 and w == "shotgun" and ammo[w][0] > 0: rl = -1; vm.stop()
		elif rl < 0:
			if ammo[w][0] > 0: _shoot(W)
			elif fire_p: Sfx.play("bolt", .4, 1.5); reload()
	fire_p = false

func _reload(dt: float, W: Dictionary) -> void:
	if w == "shotgun":
		rl += dt
		if vm.clip == "shell_in":
			if vm.ct >= .25: vm.play("shell"); rl_snd = 0
		else:
			var L := .48; vm.ct = vm.ct
			if vm.ct > L * .55 and rl_snd == 0:
				rl_snd = 1; Sfx.play("shell", .7, .8); Sfx.play("magIn", .4, 1.4); ammo[w][0] += 1
				if not ammo_inf:
					ammo[w][1] -= 1
			if vm.ct >= L:
				if ammo[w][0] >= W.mag or ammo[w][1] <= 0: rl = -1; vm.stop()
				else: vm.ct = 0; rl_snd = 0
		return
	var D := 2.25 if w == "rifle" else 1.6; rl += dt / D; vm.seek(rl)
	if rl > .16 and rl_snd == 0: rl_snd = 1; Sfx.play("magOut", .8)
	if rl > .62 and rl_snd == 1: rl_snd = 2; Sfx.play("magIn", .9); vm.kick += .25
	if rl > .84 and rl_snd == 2: rl_snd = 3; Sfx.play("bolt", .8)
	if rl >= 1:
		var n: int = mini(W.mag - ammo[w][0], ammo[w][1] if not ammo_inf else 999); ammo[w][0] += n; if not ammo_inf: ammo[w][1] -= n
		rl = -1; vm.stop()

func _shoot(W: Dictionary) -> void:
	cd = W.rof; since_shot = 0; ammo[w][0] -= 1; shots += 1; vm.relax = 0; vm.fire(W.kick)
	var o := cam.global_position; var b := cam.global_basis * vm.transform.basis.orthonormalized() if vm.ads > .6 else aim_basis(); var bs := aim_basis() if vm.ads <= .6 else b.slerp(aim_basis(), .75)
	var sp: float = lerpf(W.spread * (1 + bloom) * [1.0, .75, .6][stance] * (1.6 if moving else 1.0), W.ads * (1 + bloom * 1.4), vm.ads); var any := false; var mz := vm.muzzle()
	for i in W.pel:
		var a := randf() * TAU; var r := sqrt(randf()) * sp; var d := (bs * Vector3(cos(a) * r, sin(a) * r, -1)).normalized(); any = g.bullet(o, d, W.dmg, W.head, W.range, mz, i == 0 or i % 3 == 0) or any
	if any: hits += 1
	bloom = minf(bloom + .22, 1.6); var k := .62 if stance == 1 else .45 if stance == 2 else 1.0; k *= lerpf(1.0, .78, vm.ads)
	pitch = minf(pitch + W.rec[0] * k * .62, 1.3); yaw += randf_range(-1, 1) * W.rec[1] * k; shake_v += Vector3(W.rec[0] * 22 * k, randf_range(-1, 1) * W.rec[1] * 14, randf_range(-1, 1) * .22 * W.kick)
	Sfx.play(W.snd, .95); g.fx.burst("smoke", mz, -aim_basis().z); expo = maxf(.72, expo - .05)
	if w == "shotgun": pump = 0; rl_snd = 0; vm.play("pump_ads" if vm.ads > .5 else "pump")
	else: g.fx.shell(vm.eject(), cam.global_basis * Vector3(randf_range(1.6, 2.4), randf_range(.9, 1.6), .3) + velocity)
	shot.emit(global_position, W.noise); if ammo[w][0] == 0 and ammo[w][1] > 0: get_tree().create_timer(.35).timeout.connect(func(): if rl < 0 and ammo[w][0] == 0: reload())

func damage(d: float, from: Vector3) -> void:
	if dead or god or not g.playing: return
	hp -= d; regen_t = 0; hurt_v = minf(1, hurt_v + d / 40); var l := (Basis(Vector3.UP, -cyaw) * (from - global_position)).normalized(); shake_v += Vector3(randf_range(.3, .8), 0, clampf(l.x, -1, 1) * 1.1) * clampf(d / 14, .5, 1.8); Sfx.play("punch", .8); hurt_sig.emit(from)
	if hp <= 0: hp = 0; dead = true; dcam = 0; stance = 0; torch_on = false; Sfx.play("slam", .5, 1.6); died.emit()

func _health(dt: float) -> void:
	regen_t += dt; if hp < 35 and regen_t > 6 and not dead: hp = minf(35, hp + dt * 3)
	hurt_v = lerpf(hurt_v, clampf((40 - hp) / 60, 0, .6), 1 - exp(-dt * 1.6))
	Sfx.loop("breath_run" if sprinting else "breath", .28 if sprinting else .10 + clampf((50 - hp) / 90, 0, .4), "Fx"); Sfx.loop("breath" if sprinting else "breath_run", 0, "Fx"); Sfx.loop("heart", clampf((38 - hp) / 30, 0, .9) if not dead else 0.0, "Fx", 1.15)
	# qapalı məkan: yuxarı şüa
	if Engine.get_process_frames() % 20 == 0: var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(chest(), chest() + Vector3.UP * 5, 1)); Sfx.indoor = 0.0 if r.is_empty() else 1.0
	# ekspozisiya: sensor parlaqlığa gecikmə ilə uyğunlaşır
	var L := .55 * smoothstep(.55, 1.0, g.world.dawn); L += .30 + near_w * .45 if torch_on else 0.0; fill.light_energy = lerpf(fill.light_energy, .22 + (.35 + near_w * .5 if torch_on else 0.0), .1)
	if torch_on and Engine.get_process_frames() % 8 == 0: var nr := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(eye(), eye() - cam.global_basis.z * 7, 1)); near_w = 0.0 if nr.is_empty() else clampf(1.0 - eye().distance_to(nr.position) / 6.0, 0, 1)

	for l in g.world.lamps:
		var D := chest().distance_to(l.l.global_position)
		if D < 9:
			L += .35 * (1 - D / 9)
	var tgt := clampf(1.55 - L * .8, .8, 1.6); expo = lerpf(expo, tgt, 1 - exp(-dt * (2.6 if tgt < expo else .9)))

func _body(dt: float) -> void:
	var sp := Vector2(velocity.x, velocity.z).length(); var bp := get_global_transform_interpolated().origin if is_physics_interpolated_and_enabled() else global_position
	var b := Basis(Vector3.UP, cyaw + PI); var l := b.inverse() * Vector3(velocity.x, 0, velocity.z); body.visible = not dead and stance < 2
	body.global_transform = Transform3D(b, bp - b.z * (.17 if stance == 0 else .12)); var a := "idle_low"; var s := 1.0
	if stance == 1: a = "crouch_aim"; body.global_position.y += .04 * absf(sin(stride)) * clampf(sp, 0, 1)
	elif sp > .3: a = "run_low" if sp > 3.6 else "strafe_l" if absf(l.x) > absf(l.z) * 1.4 and l.x > 0 else "strafe_r" if absf(l.x) > absf(l.z) * 1.4 else "walk_low"; s = (sp / 4.4 if a == "run_low" else sp / 1.5) * (-1.0 if l.z < -.3 and a == "walk_low" else 1.0)
	if bap.current_animation != a: bap.play(a, .22)
	bap.speed_scale = s
