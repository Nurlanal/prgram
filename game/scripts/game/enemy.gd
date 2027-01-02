class_name Enemy extends Node3D
## Uydurma silahlı rəqib. Sonlu vəziyyət maşını: növbə, patrul, şübhə, axtarış, döyüş (sığınacaq, atış, irəliləmə, doldurma), ölüm.
enum S { IDLE, PATROL, SUSPICIOUS, SEARCH, COMBAT, DEAD }
enum C { MOVE, HOLD, PEEK, RELOAD }
const DIFF := [{react = 1.05, acc = .060, dmg = 5.0, see = .75, hp = 75.0}, {react = .72, acc = .044, dmg = 7.0, see = 1.0, hp = 95.0}, {react = .48, acc = .032, dmg = 9.5, see = 1.25, hp = 110.0}]
var g: Game
var st := S.IDLE
var cs := C.HOLD
var active := false
var hp := 100.0
var yaw := 0.0
var aim_yaw := 0.0
var aim_pitch := 0.0
var aware := 0.0            # 0..1, 1 – tam aşkar
var sees := false
var last := Vector3.ZERO    # oyunçunun son bilinən yeri
var lost_t := 0.0
var react := 0.0
var path: PackedVector3Array = []
var pi := 0
var goal := Vector3.ZERO
var vel := Vector3.ZERO
var speed := 0.0
var pts: Array = []
var pt := 0
var wait := 0.0
var think := 0.0
var crouch := false
var mag := 30
var burst := 0
var fire_t := 0.0
var hold_t := 0.0
var focus_t := 0.0
var supp := 0.0
var dead_t := 0.0
var acc_k := 1.0
var hunt := false            # son mövqedə: yeri təxminən bilir
var flank := 0.0
var body: Node3D
var ap: AnimationPlayer
var sk: Skeleton3D
var mod: AimMod
var gun: Node3D
var bones := {}
var anim := ""
var adt := 0.0
var af := 0
var id := 0
var step_d := 0.0
var d: Dictionary
var los_t := 0.0
var D := 99.0
var stuck := 0.0
var lp := Vector3.ZERO
var barked := 0.0

func setup(game: Game, i: int) -> void:
	g = game; id = i; body = load("res://models/elvin.glb").instantiate(); add_child(body); Mats.dress(body); ap = body.find_children("*", "AnimationPlayer", true, false)[0]; Player.loop_all(ap); ap.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	sk = body.find_children("*", "Skeleton3D", true, false)[0]; sk.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL; mod = AimMod.new(); sk.add_child(mod)
	for b in ["root", "spine", "neck", "head", "foot_L", "foot_R", "lowerleg_L", "lowerleg_R", "weapon"]: bones[b] = sk.find_bone(b)
	var ba := BoneAttachment3D.new(); ba.bone_name = "weapon"; sk.add_child(ba); gun = load("res://models/w_rifle.glb").instantiate(); ba.add_child(gun); Mats.dress(gun); physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	for m in find_children("*", "MeshInstance3D", true, false): m.visibility_range_end = 170
	visible = false; set_process(false)

func spawn(p: Vector3, route: Array, o := {}) -> void:
	d = DIFF[int(Cfg.d.diff)]; global_position = g.ground(p); lp = global_position; hp = d.hp * float(o.get("hp", 1.0)); active = true; visible = true; aware = 0; sees = false; mag = 30; st = S.PATROL if route.size() > 1 else S.IDLE; pts = route; pt = 0; path = []; vel = Vector3.ZERO; crouch = false; hunt = o.get("hunt", false); acc_k = 1.0 + .3 * randf(); dead_t = 0; wait = randf() * 2; think = randf() * .2; yaw = float(o.get("yaw", randf() * TAU)); aim_yaw = yaw; supp = 0; lost_t = 0; flank = randf_range(-1, 1); anim = ""; mod.flinch = Vector2.ZERO; mod.pitch = 0; mod.twist = 0; react = 0; body.position = Vector3.ZERO; body.rotation = Vector3.ZERO; gun.visible = true
	if hunt: st = S.COMBAT; last = g.player.global_position; cs = C.MOVE; react = d.react; _advance()
	_play("idle_low" if st < S.COMBAT else "idle_aim", 0.0); _anim(.01)

func retire() -> void: active = false; visible = false; st = S.DEAD; hp = 0
func alive() -> bool: return active and st != S.DEAD
func bone(n: String) -> Vector3: return sk.global_transform * sk.get_bone_global_pose(bones[n]).origin
func eye() -> Vector3: return global_position + Vector3.UP * (1.05 if crouch else 1.6)

# ---------- naviqasiya
func go(p: Vector3, run := false) -> bool:
	goal = p; path = NavigationServer3D.map_get_path(g.world.nav_map, global_position, p, true); pi = 1; speed = 3.9 if run else 1.5; stuck = 0; return path.size() > 1 and path[path.size() - 1].distance_to(p) < 3.0
func stop() -> void: path = []; pi = 0
func going() -> bool: return pi < path.size()

func _move(dt: float) -> void:
	var want := Vector3.ZERO
	if going():
		var t := path[pi]; var v := t - global_position; v.y = 0
		if v.length() < .35: pi += 1
		else: want = v.normalized() * speed
		if global_position.distance_to(lp) > .25: lp = global_position; stuck = 0
		else:
			stuck += dt
			if stuck > 2.5:
				stop(); stuck = 0
	for e in g.foes:
		if e != self and e.alive():
			var q: Vector3 = global_position - e.global_position; q.y = 0; var l := q.length()
			if l < 1.0 and l > .01:
				want += q / l * (1.0 - l) * 2.5
	vel = vel.lerp(want, 1 - exp(-dt * 7)); if vel.length() < .03: return
	var n := global_position + vel * dt; var nv := NavigationServer3D.map_get_closest_point(g.world.nav_map, n); nv = NavigationServer3D.map_get_closest_point(g.world.nav_map, Vector3(n.x, nv.y, n.z)); var f := Vector2(nv.x - n.x, nv.z - n.z)
	if f.length() > .9: n.x = lerpf(n.x, nv.x, .5); n.z = lerpf(n.z, nv.z, .5)
	n.y = lerpf(global_position.y, g.foot_y(n, nv.y), 1 - exp(-dt * 14)); global_position = n; step_d += vel.length() * dt
	if step_d > (1.5 if speed > 2 else .78):
		step_d = 0
		if D < 38:
			Sfx.at("step", global_position, .8 if speed > 2 else .4, 1.8, .9)

# ---------- hisslər
func _sense(dt: float) -> void:
	var p := g.player; var v := p.chest() - eye(); D = v.length(); var was := sees; sees = false
	if p.dead: aware = maxf(0, aware - dt); return
	var a := absf(wrapf(atan2(v.x, v.z) - (aim_yaw if st == S.COMBAT else yaw), -PI, PI)); var light: float = (.55 + g.world.dawn * .6 + g.world.flash * .3) * p.vis_k() * (1.9 if p.since_shot < .6 else 1.0) * float(d.see); var r := clampf(46.0 * light, 9, 95) * (1.6 if st == S.COMBAT else 1.0)
	if D < r and a < (1.15 if st < S.COMBAT else 1.7) or D < 2.2:
		sees = g.los(eye(), p.chest()) or g.los(eye(), p.eye() + Vector3.UP * .1)
	if sees:
		var k := clampf(1.5 - D / r, .18, 1.5) * lerpf(1.3, .5, a / 1.7); aware = minf(1, aware + dt * k * (1.1 if st < S.SUSPICIOUS else 2.2) * float(d.see)); last = p.global_position; lost_t = 0
		if not was and st == S.COMBAT: react = maxf(react, float(d.react) * randf_range(.45, .9))
	else:
		lost_t += dt; if st < S.COMBAT: aware = maxf(0, aware - dt * .10)

func hear(pos: Vector3, rad: float) -> void:
	if not alive(): return
	var q := global_position.distance_to(pos); if q > rad: return
	if q > rad * .45 and not g.los(eye(), pos + Vector3.UP):
		q *= 1.7
		if q > rad:
			return
	var loud := rad > 30; last = pos + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * q * .12
	if st < S.SUSPICIOUS:
		aware = maxf(aware, .5 if loud else .32)
		_to(S.SUSPICIOUS)
		if loud:
			wait = randf_range(.5, 1.1)
	elif st == S.SEARCH and loud: aware = maxf(aware, .6); go(last, true)

func alert(pos: Vector3) -> void:
	if alive() and st != S.COMBAT: last = pos; aware = maxf(aware, .8); _to(S.COMBAT); react = float(d.react) * randf_range(1.2, 2.2)

func _to(s: int) -> void:
	if s == st: return
	var o := st; st = s as S; stop()
	match s:
		S.SUSPICIOUS:
			wait = randf_range(1.2, 2.2); crouch = false
			if D < 45:
				Sfx.at("radio_talk", global_position, .35, 2.0, .85)
		S.SEARCH: wait = 0; pt = 0; crouch = false
		S.COMBAT:
			cs = C.HOLD; hold_t = randf_range(.2, .6); react = float(d.react) * randf_range(.85, 1.3)
			if o != S.COMBAT:
				g.call_out(self)
				if D < 60:
					Sfx.at("radio_talk", global_position, .8, 4.0, 1.15)
		S.PATROL: crouch = false; wait = 1

func tick(dt: float) -> void:
	if not active: return
	if st == S.DEAD: _dead(dt); return
	think -= dt; if think <= 0: var n := .12 if D < 45 else .25; _sense(n + -think); think = n; _brain()
	supp = maxf(0, supp - dt * .5); mod.flinch = mod.flinch.lerp(Vector2.ZERO, 1 - exp(-dt * 8))
	match st:
		S.IDLE:
			if aware >= .35:
				_to(S.SUSPICIOUS)
		S.PATROL:
			if aware >= .35: _to(S.SUSPICIOUS)
			elif not going():
				wait -= dt
				if wait <= 0:
					pt = (pt + 1) % pts.size(); go(pts[pt]); wait = randf_range(1.5, 4.5)
		S.SUSPICIOUS:
			_face(last, dt, 4); wait -= dt
			if aware >= 1: _to(S.COMBAT)
			elif wait <= 0:
				if aware > .3:
					_to(S.SEARCH)
				else:
					_to(S.PATROL if pts.size() > 1 else S.IDLE)
		S.SEARCH:
			if aware >= 1: _to(S.COMBAT)
			elif not going():
				wait -= dt
				if wait <= 0:
					pt += 1; wait = randf_range(1.2, 2.6)
					if pt > 5:
						aware = 0; _to(S.PATROL if pts.size() > 1 else S.IDLE)
						if pts.size() > 1: go(pts[0])
					else: go(last if pt == 1 else last + Vector3(randf_range(-9, 9), 0, randf_range(-9, 9)), pt == 1)
		S.COMBAT: _combat(dt)
	_move(dt)
	if st != S.COMBAT and st != S.SUSPICIOUS and vel.length() > .25: aim_yaw = atan2(vel.x, vel.z)
	yaw = lerp_angle(yaw, aim_yaw, 1 - exp(-dt * 7)); rotation.y = yaw; _pick_anim(); _anim(dt)

func _face(p: Vector3, dt: float, k: float) -> void:
	var v := p + Vector3.UP * 1.1 - eye(); aim_yaw = lerp_angle(aim_yaw, atan2(v.x, v.z), 1 - exp(-dt * k)); aim_pitch = lerpf(aim_pitch, atan2(v.y, Vector2(v.x, v.z).length()), 1 - exp(-dt * k))

func _brain() -> void:
	if st != S.COMBAT: return
	if hunt and lost_t > 2.0 and fmod(lost_t, 2.0) < .3: last = g.player.global_position + Vector3(randf_range(-4, 4), 0, randf_range(-4, 4))
	if not hunt and lost_t > 9: aware = .5; _to(S.SEARCH)

func _combat(dt: float) -> void:
	react -= dt; fire_t -= dt; hold_t -= dt; focus_t = focus_t + dt if sees else maxf(0, focus_t - dt * 2)
	if speed < 2 or not going() or sees: _face(g.player.chest() - Vector3.UP * 1.1 if sees else last, dt, 6.5)
	elif vel.length() > .5: aim_yaw = lerp_angle(aim_yaw, atan2(vel.x, vel.z), 1 - exp(-dt * 6))
	match cs:
		C.MOVE:
			crouch = false
			if sees and react <= 0 and D < 26: _trigger(dt, 1.9)
			if not going(): cs = C.HOLD; hold_t = randf_range(.4, 1.3); crouch = randf() < .8
		C.HOLD:
			crouch = true
			if mag <= 6: cs = C.RELOAD; hold_t = 2.1; Sfx.at("magOut", global_position, .6, 2)
			elif hold_t <= 0 and supp < 1.2: cs = C.PEEK; hold_t = randf_range(1.6, 3.6); burst = randi_range(3, 6); fire_t = randf_range(.1, .4)
		C.PEEK:
			crouch = not sees and not g.los(global_position + Vector3.UP * 1.05, g.player.chest()) and false or D > 30 and sees and g.los(global_position + Vector3.UP * 1.0, g.player.chest())
			if sees and react <= 0: _trigger(dt, 1.0)
			elif not sees and lost_t < 3.5 and lost_t > .6 and react <= 0 and randf() < dt * .8 and g.los(eye(), last + Vector3.UP * 1.2): _shoot_at(last + Vector3(randf_range(-.8, .8), randf_range(.8, 1.7), randf_range(-.8, .8)), 1.5)
			if hold_t <= 0 or supp > 1.5: _next()
		C.RELOAD:
			crouch = true
			if hold_t <= 0:
				mag = 30; Sfx.at("magIn", global_position, .6, 2); _next()

func _next() -> void:
	supp = minf(supp, .8)
	var r := randf()
	if mag <= 6: cs = C.HOLD; hold_t = 0
	elif lost_t > (2.5 if hunt else 4.0) or r < (.55 if hunt else .35) and D > 9: _advance()
	elif r < .7:
		cs = C.MOVE
		if not _cover(global_position, 16):
			_advance()
	else: cs = C.HOLD; hold_t = randf_range(.6, 1.9)

## Oyunçuya tərəf, yandan dolanaraq növbəti sığınacağa keçid. Uzun müddət görmürsə, atəş açmaq üçün görüş nöqtəsi axtarır.
func _advance() -> void:
	cs = C.MOVE; var t := last; var v := t - global_position; v.y = 0; var l := v.length()
	if l < 9 and sees: cs = C.PEEK; hold_t = 1.5; return
	if lost_t > 3.0 and l < 34 and _vantage(t): return
	if l < 9: go(g.nav_pt(t), false); return
	var side := Vector3(-v.z, 0, v.x).normalized() * flank * minf(l * .4, 14); var p := global_position + v.normalized() * minf(l * .55, 15) + side
	if not _cover(p, 11): go(g.nav_pt(p), true)

## oyunçunu görən ən yaxın mövqe
func _vantage(t: Vector3) -> bool:
	var best := 1e9; var bp := Vector3.ZERO; var tg := t + Vector3.UP * 1.2; var a0 := atan2(global_position.x - t.x, global_position.z - t.z)
	for i in 14:
		var a := a0 + randf_range(-1.5, 1.5); var r := randf_range(6.5, 20); var p := g.nav_pt(t + Vector3(sin(a) * r, 0, cos(a) * r)); var D := p.distance_to(t)
		if D < 5 or g.taken(p, self) or not g.los(p + Vector3.UP * 1.6, tg): continue
		var s := p.distance_to(global_position) + absf(D - 12) * .5; if s < best: best = s; bp = p
	return best < 1e8 and go(bp, true)

func _cover(c: Vector3, rad: float) -> bool:
	var best := 1e9; var bp := Vector3.ZERO; var tgt := (last if not sees else g.player.global_position) + Vector3.UP * 1.25; var n := 0
	for i in g.world.cover.size():
		var p := g.world.cover[i]; var q := p.distance_to(c); if q > rad or p.distance_to(tgt) < 7: continue
		if g.taken(p, self): continue
		var s := q + p.distance_to(global_position) * .35 + randf() * 3; if s >= best: continue
		n += 1; if n > 14: break
		if g.los(p + Vector3.UP * .7, tgt): continue
		best = s; bp = p
	if best > 1e8: return false
	return go(bp, true)

func _trigger(_dt: float, k: float) -> void:
	if fire_t > 0 or mag <= 0: return
	var da := absf(wrapf(atan2(g.player.global_position.x - global_position.x, g.player.global_position.z - global_position.z) - yaw, -PI, PI)); if da > .22: return
	if not g.may_fire(self): fire_t = .25; return
	_shoot_at(g.player.chest() + Vector3.UP * randf_range(-.25, .2), k); burst -= 1; fire_t = .115
	if burst <= 0: burst = randi_range(3, 6); fire_t = randf_range(.5, 1.25) + D * .006

func _shoot_at(p: Vector3, k: float) -> void:
	mag -= 1; var m := muzzle(); var v := (p - m).normalized(); var pl := g.player
	# dəqiqlik: ilk güllələr yayınır, hədəfə baxdıqca yaxşılaşır; hərəkət, qaranlıq və təzyiq pisləşdirir
	var s: float = float(d.acc) * k * acc_k * lerpf(2.6, 1.0, clampf(focus_t / 2.6, 0, 1)) * (1.45 if pl.sprinting else 1.15 if pl.moving else 1.0) * (1 + supp * .6) * [1.0, 1.12, 1.3][pl.stance]
	var a := randf() * TAU; var r := sqrt(randf()) * s; var b := Basis.looking_at(v); var dir := (b * Vector3(cos(a) * r, sin(a) * r, -1)).normalized(); g.fx.muzzle(m); var far := D > 45; Sfx.at("rifle_far" if far else "rifle", m, 1.0, 14 if far else 9, 1.0); g.foe_bullet(m, dir, float(d.dmg) * randf_range(.8, 1.25)); mod.flinch.y += .05
func muzzle() -> Vector3: return gun.global_transform * Vector3(0, .0675, -.555)

# ---------- zədə
## şüa ilə kəsişmə: 1 baş, 2 gövdə, 3 ayaq; [məsafə, hissə] və ya boş
func ray(o: Vector3, v: Vector3, mx: float) -> Array:
	var c := global_position + Vector3.UP * .9 - o; var k := c.dot(v); if k < 0 or k > mx + 2 or (c - v * k).length_squared() > 1.6: return []
	var h := bone("head") + Vector3.UP * .09; var q := (h - o).dot(v); if q > 0 and q < mx and (o + v * q).distance_to(h) < .135: return [q - .1, 1]
	var t := Geometry3D.get_closest_points_between_segments(o, o + v * mx, bone("root"), bone("neck") - Vector3.UP * .05); if t[0].distance_to(t[1]) < .215: return [maxf(0, o.distance_to(t[0]) - .18), 2]
	for s in ["L", "R"]:
		t = Geometry3D.get_closest_points_between_segments(o, o + v * mx, bone("root"), bone("foot_" + s))
		if t[0].distance_to(t[1]) < .12:
			return [maxf(0, o.distance_to(t[0]) - .1), 3]
	return []

func hurt(dm: float, part: int, v: Vector3) -> void:
	if not alive(): return
	hp -= dm * (.6 if part == 3 else 1.0); supp += .5; var l := Basis(Vector3.UP, yaw).inverse() * v; mod.flinch += Vector2(-l.x, -l.z * -1.0) * .35; react = maxf(react, .3)
	if hp <= 0: _die(part, l); return
	if st != S.COMBAT: last = g.player.global_position; aware = 1; _to(S.COMBAT)
	elif cs == C.PEEK and randf() < .5: _next()

func near_miss() -> void:
	supp += .22
	if st < S.COMBAT:
		hear(g.player.global_position, 200)

func _die(part: int, l: Vector3) -> void:
	st = S.DEAD; stop(); dead_t = 0; mod.pitch = 0; mod.flinch = Vector2.ZERO; var a := "death_crouch" if crouch else "death_head" if part == 1 else "death_side" if absf(l.x) > .75 else "death_fwd" if l.z > .2 else "death_back"; anim = a; ap.play(a, .06); Sfx.at("slam", global_position, .25, 2, 2.2); g.killed(self, part)

func _dead(dt: float) -> void:
	dead_t += dt
	if dead_t < 2.4:
		ap.advance(dt); var n := g.world.normal(global_position.x, global_position.z); var q := Quaternion(Vector3.UP, (Basis(Vector3.UP, -yaw) * n).normalized()); body.quaternion = body.quaternion.slerp(q, 1 - exp(-dt * 3))
	if dead_t > 40 and D > 25 or dead_t > 22 and g.foes.filter(func(e): return e.active).size() > 9:
		body.position.y -= dt * .3
		if body.position.y < -.8:
			retire()
	if Engine.get_process_frames() % 30 == id: D = global_position.distance_to(g.player.global_position)

# ---------- animasiya
func _pick_anim() -> void:
	var s := vel.length(); var a := "idle_low"; var c := st == S.COMBAT or st == S.SUSPICIOUS and aware > .5; var k := 1.0
	if c and cs == C.RELOAD: a = "crouch_reload"
	elif s > 2.4: a = "run_aim" if sees and D < 26 else "run_low"; k = s / (3.6 if a == "run_aim" else 4.4)
	elif s > .25:
		var l := Basis(Vector3.UP, yaw).inverse() * vel; a = "walk_aim" if c else "walk_low"; k = s / 1.5
		if c and absf(l.x) > absf(l.z): a = "strafe_l" if l.x > 0 else "strafe_r"
		elif l.z < 0: k = -k
	elif crouch: a = "crouch_aim"
	elif c or st == S.SEARCH: a = "idle_aim"
	if a != anim: _play(a, .24)
	ap.speed_scale = k; mod.pitch = lerpf(mod.pitch, aim_pitch if c else 0.0, .2)

func _play(a: String, b: float) -> void: anim = a; ap.play(a, b)
## uzaqdakı əsgərin skeleti daha seyrək yenilənir
func _anim(dt: float) -> void:
	adt += dt; af += 1; var n := 1 if D < 22 else 2 if D < 45 else 4 if D < 90 else 8
	if (af + id) % n != 0: return
	ap.advance(adt); sk.advance(adt); adt = 0
