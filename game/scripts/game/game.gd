class_name Game extends Node3D
## Oyunun gedişi: düşmən hovuzu, güllələr, səs-küy, missiya addımları, nəzarət nöqtələri.
signal say(who: String, t: String, sec: float)
signal objective(t: String)
signal finished(mission: int)
signal failed
signal toast(t: String)
var world: World
var player: Player
var fx: Fx
var foes: Array[Enemy] = []
var playing := false
var mi := 0
var step := 0
var M: Dictionary
var mark = null              # cari hədəf nöqtəsi (Vector3) və ya null
var prog := 0.0
var step_t := 0.0
var sub := 0
var queue: Array = []
var say_t := 0.0
var items: Array = []
var targets: Array = []
var waves: Array = []
var wave := 0
var surv := 0.0
var kills := 0
var fire_tok := 0.0
var tok_e: Enemy
var near = null
var use_hold := 0.0
var holding := false
var time := 0.0
var heads := 0
var spawn_q: Array = []
var _sp_t := 0.0
var ending := false
var resume := false
var check := {}

func setup(w: World) -> void:
	world = w; fx = Fx.new(); add_child(fx); fx.setup(w); player = Player.new(); add_child(player); player.setup(self); player.shot.connect(noise); player.died.connect(_died); player.msg.connect(func(t): toast.emit(t))
	for i in Cfg.PRESET[3].ai: var e := Enemy.new(); add_child(e); e.setup(self, i); foes.append(e)
	Sfx.space = get_world_3d().direct_space_state; Sfx.ear = player.cam; world.focus = player

# ---------- köməkçilər
func ground(p: Vector3) -> Vector3: var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(p.x, world.height(p.x, p.z) + 1.2, p.z), Vector3(p.x, world.height(p.x, p.z) - 2, p.z), 1)); return r.position if not r.is_empty() else Vector3(p.x, world.height(p.x, p.z), p.z)
func foot_y(p: Vector3, ny: float) -> float: var h := world.height(p.x, p.z); return h if absf(h - ny) < .9 else ny
func at(x: float, z: float) -> Vector3: return Vector3(x, world.height(x, z), z)
func nav_pt(p: Vector3) -> Vector3: return NavigationServer3D.map_get_closest_point(world.nav_map, at(p.x, p.z))
func los(a: Vector3, b: Vector3) -> bool: return get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a, b, 1)).is_empty()
func taken(p: Vector3, me: Enemy) -> bool:
	for e in foes:
		if e != me and e.alive() and (e.goal.distance_squared_to(p) < 2.5 and e.going() or e.global_position.distance_squared_to(p) < 2.5):
			return true
	return false
func living() -> int:
	var n := 0
	for e in foes:
		if e.alive():
			n += 1
	return n
func noise(p: Vector3, r: float) -> void:
	for e in foes:
		e.hear(p, r)
## eyni anda yalnız bir-iki rəqib atəş açır ki, oyunçu dərhal məhv olmasın
func may_fire(e: Enemy) -> bool:
	if tok_e == e or fire_tok <= 0 or tok_e == null or not tok_e.alive(): tok_e = e; fire_tok = .55; return true
	return randf() < .18 * (1 + int(Cfg.d.diff))
func call_out(e: Enemy) -> void:
	for o in foes:
		if o != e and o.alive() and o.global_position.distance_to(e.global_position) < 26:
			o.alert(e.last)

## Oyunçunun gülləsi: dünya, düşmən və hədəflər
func bullet(o: Vector3, d: Vector3, dmg: float, head: float, rng: float, mz: Vector3, tr: bool) -> bool:
	var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(o, o + d * rng, 1)); var mx := rng if r.is_empty() else o.distance_to(r.position); var best: Enemy; var bt := mx; var bp := 0
	for e in foes:
		if not e.alive(): continue
		var h := e.ray(o, d, bt); if not h.is_empty() and h[0] < bt: best = e; bt = h[0]; bp = h[1]
	var end := o + d * bt; if tr: fx.tracer(mz + d * 1.5, end)
	if best:
		fx.burst("blood", end, -d); best.hurt(dmg * (head if bp == 1 else 1.0) * clampf(1.25 - bt / rng * .6, .5, 1.0), bp, d); Sfx.at("punch", end, .5, 5); if bp == 1: heads += 1
		return true
	for e in foes:
		if e.alive():
			var c := e.global_position + Vector3.UP * 1.2; var k := (c - o).dot(d)
			if k > 0 and k < mx + 2 and (o + d * k).distance_to(c) < 1.6:
				e.near_miss()
	for t in targets:
		if t.ok: continue
		var q: Vector3 = t.n.global_position; var k := (q - o).dot(d); if k > 0 and k < mx + .3 and (o + d * k).distance_to(q) < .24: t.ok = true; Sfx.at("clang", q, 1.0, 12); fx.burst("spark", q, -d); create_tween().tween_property(t.n, "rotation:x", -PI * .48, .25); return true
	if world.break_light(o, d): return true
	if not r.is_empty(): fx.impact(r.position, r.normal, _surf(r)); noise(r.position, 10)
	return false
func _surf(r: Dictionary) -> String: var s: String = r.collider.get_meta("s", "ground"); return world.ground_surf(r.position.x, r.position.z) if s == "ground" else s

func foe_bullet(o: Vector3, d: Vector3, dmg: float) -> void:
	var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(o, o + d * 160, 1)); var mx := 160.0 if r.is_empty() else o.distance_to(r.position); var p := player; var a := p.global_position + Vector3.UP * .15; var b := p.chest() + Vector3.UP * .3
	if p.stance == 2: a = p.global_position + Vector3.UP * .2 + Basis(Vector3.UP, p.yaw).z * 1.0
	var c := Geometry3D.get_closest_points_between_segments(o, o + d * mx, a, b); var q := c[0].distance_to(c[1]); fx.tracer(o + d * 1.2, o + d * mx)
	if q < .24: p.damage(dmg, o)
	else:
		if q < 2.2: Sfx.at("crack", c[0], clampf(1.3 - q * .4, .3, 1), 3, 1, false)
		if not r.is_empty() and r.position.distance_to(p.global_position) < 35: fx.impact(r.position, r.normal, _surf(r))

func killed(_e: Enemy, _part: int) -> void: kills += 1
func enemy(p: Vector3, route := [], o := {}) -> Enemy:
	var lim: int = Cfg.p().ai; if living() >= lim: return null
	for e in foes:
		if not e.active:
			e.spawn(nav_pt(p), route.map(func(q): return nav_pt(q)), o); return e
	var old: Enemy
	for e in foes:
		if e.st == Enemy.S.DEAD and (old == null or e.dead_t > old.dead_t) and e.D > 14:
			old = e
	if old: old.retire(); old.spawn(nav_pt(p), route.map(func(q): return nav_pt(q)), o)
	return old

## Dalğa üçün yer: oyunçunun görüş sahəsindən kənar və ya maneə arxası, ən azı 38 m
func far_spawn(list: Array) -> Vector3:
	var c: Array = list.duplicate(); c.shuffle(); var f := -player.cam.global_basis.z
	for pass_ in 2:
		for q in c:
			var p := at(q[0] + randf_range(-4, 4), q[1] + randf_range(-4, 4)); var v := p + Vector3.UP - player.eye(); if v.length() < 38: continue
			if pass_ == 1 or v.normalized().dot(f) < .55 or not los(player.eye(), p + Vector3.UP * 1.5):
				var a := nav_pt(p); var w := NavigationServer3D.map_get_path(world.nav_map, a, nav_pt(player.global_position), true)
				if w.size() > 1 and w[w.size() - 1].distance_to(player.global_position) < 5: return a
	return Vector3.INF

# ---------- missiya
func start(m: int, s := 0) -> void:
	mi = m; M = Missions.M[m]; ending = false; kills = 0; heads = 0; time = 0; queue.clear(); spawn_q.clear(); for e in foes: e.retire()
	for i in items: i.n.queue_free()
	items.clear(); for t in targets: t.n.queue_free()
	targets.clear(); world.set_dawn(M.get("dawn", 0.0)); for b in world.beams: b.on = true; b.l.visible = true; b.c.visible = true; b.m.visible = true
	for it in M.get("items", []): _item(it)
	var sp: Array = M.start
	for i in range(s, -1, -1):
		if M.steps[i].has("cp"):
			sp = M.steps[i].cp; break
	player.spawn(ground(at(sp[0], sp[1])), deg_to_rad(sp[2])); player.hp = 100; player.torch_on = false; player.torch.visible = false; player.own = {rifle = m > 0, pistol = true, shotgun = m >= 3}; player.ammo = {rifle = [30, 150], pistol = [15, 45], shotgun = [7, 21 if m >= 3 else 0]}; player.kits = 1 + (1 if m >= 3 else 0); player.can_shoot = m > 0
	if s > 0 and not check.is_empty() and check.m == m: player.hp = maxf(60, check.hp); player.ammo = check.ammo.duplicate(true); player.own = check.own.duplicate(); player.kits = maxi(1, check.kits); player.can_shoot = true
	player.w = ""; player.switch_to("rifle" if player.own.rifle else "pistol"); playing = true; Sfx.loop("wind", .55); Sfx.loop("crickets", M.get("crick", .3)); Sfx.loop("battle_far", M.get("battle", 0.0)); Sfx.music(M.get("mus", "")); step = s - 1; resume = s > 0; _next(); resume = false

func _item(it: Array) -> void:
	var n := MeshInstance3D.new(); n.mesh = world.prop_mesh({ammo = "ammo_box", med = "crate", shotgun = "w_shotgun"}[it[0]]); add_child(n); n.global_position = ground(at(it[1], it[2])) + Vector3.UP * (.03 if it[0] == "shotgun" else 0.0); n.rotation.y = randf() * TAU
	if it[0] == "shotgun": n.rotation = Vector3(0, .6, PI / 2); n.position.y += .04
	if it[0] == "med": n.scale = Vector3.ONE * .55; var c := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = Vector3(.22, .01, .07); c.mesh = b; c.position = Vector3(0, .36, 0); var m := StandardMaterial3D.new(); m.albedo_color = Color(.6, .08, .06); c.material_override = m; n.add_child(c); var c2 := c.duplicate(); c2.rotation.y = PI / 2; n.add_child(c2)
	items.append({n = n, k = it[0], ok = true})

func _next() -> void:
	step += 1; step_t = 0; sub = 0; prog = 0; holding = false
	if step >= M.steps.size(): _finish(); return
	var s: Dictionary = M.steps[step]; mark = null
	if s.has("cp"):
		check = {m = mi, hp = player.hp, ammo = player.ammo.duplicate(true), own = player.own.duplicate(), kits = player.kits}; Cfg.d.mission = mi; Cfg.d.step = step
		Cfg.save()
		if step > 0:
			toast.emit("Nəzarət nöqtəsi yadda saxlandı")
	if s.has("go"): mark = at(s.go[0], s.go[1])
	if s.has("use"): mark = at(s.use[0], s.use[1])
	for l in s.get("say", []): queue.append(l)
	for e in s.get("foes", []): enemy(at(e[0][0], e[0][1]), e.map(func(q): return at(q[0], q[1])), {yaw = randf() * TAU})
	if s.has("give"): player.own[s.give] = true; player.can_shoot = true; player.switch_to(s.give)
	if s.has("targets"):
		for t in world.lay.targets: var n := MeshInstance3D.new(); n.mesh = world.prop_mesh("target"); add_child(n); n.global_position = Vector3(t[0], t[1] + 1.15, t[2]); var po := MeshInstance3D.new(); po.mesh = world.prop_mesh("pole"); po.scale = Vector3(.6, .14, .6); add_child(po); po.global_position = Vector3(t[0], t[1] + .02, t[2] - .03); targets.append({n = n, ok = false}); n.tree_exiting.connect(po.queue_free)
	if s.has("waves"):
		waves = s.waves; wave = clampi(Cfg.d.wave, 0, waves.size() - 1) if resume else 0; surv = 0.0
		for i in wave:
			surv += waves[i].sec
		_wave()
	if s.has("mus"): Sfx.music(s.mus)
	if s.has("battle"): Sfx.loop("battle_far", s.battle)
	objective.emit(s.get("t", ""))

func _wave() -> void:
	Cfg.d.wave = wave; check = {m = mi, hp = maxf(player.hp, 70), ammo = player.ammo.duplicate(true), own = player.own.duplicate(), kits = maxi(1, player.kits)}; check.ammo.rifle[1] = maxi(check.ammo.rifle[1], 90); Cfg.save()
	var w: Dictionary = waves[wave]; for i in int(w.n * [0.75, 1.0, 1.2][int(Cfg.d.diff)] + .5): spawn_q.append(w.from)
	if w.has("say"): queue.append(w.say)
	toast.emit("Dalğa %d / %d" % [wave + 1, waves.size()]); for it in w.get("items", []): _item(it)

func _finish() -> void:
	if ending: return
	ending = true; mark = null; objective.emit(""); Cfg.d.unlocked = maxi(Cfg.d.unlocked, mini(mi + 1, Missions.M.size() - 1)); Cfg.d.mission = mini(mi + 1, Missions.M.size() - 1); Cfg.d.step = 0; check = {}; Cfg.save(); get_tree().create_timer(2.2).timeout.connect(func(): if is_inside_tree() and ending: playing = false; finished.emit(mi))

func _died() -> void: get_tree().create_timer(2.6).timeout.connect(func(): if is_inside_tree() and player.dead: playing = false; failed.emit())
func retry() -> void: start(mi, Cfg.d.step if Cfg.d.mission == mi else 0)

func _physics_process(dt: float) -> void:
	if not playing: return
	fire_tok -= dt
	for e in foes: e.tick(dt)

func _process(dt: float) -> void:
	if not playing: return
	time += dt; step_t += dt; _talk(dt); _use(dt); if player.dead or ending: return
	if spawn_q.size() > 0 and living() < [4, 6, 8][int(Cfg.d.diff)]:   # eyni anda meydanda olan rəqib sayı
		_sp_t -= dt
		if _sp_t <= 0:
			_sp_t = randf_range(.8, 2.2); var p := far_spawn(spawn_q[0])
			if p != Vector3.INF and enemy(p, [], {hunt = true}):
				spawn_q.pop_front()
	var s: Dictionary = M.steps[step]; var ok := false; var P := player.global_position
	if s.has("go"): ok = Vector2(P.x - s.go[0], P.z - s.go[1]).length() < float(s.go[2]) and (not s.has("clear") or living() == 0)
	elif s.has("use"): ok = prog >= 1
	elif s.has("look"): prog += absf(player.look_r.x) + absf(player.look_r.y); ok = prog > 3.0
	elif s.has("stance"): ok = player.stance == int(s.stance)
	elif s.has("targets"):
		ok = targets.all(func(t): return t.ok)
		if not ok:
			for t in targets:
				if not t.ok:
					mark = t.n.global_position - Vector3.UP * .9; break
	elif s.has("clear"):
		ok = living() == 0 and spawn_q.is_empty() and step_t > 1.0; mark = null; var bd := 1e9
		if living() <= 2:
			for e in foes:
				if e.alive() and e.D < bd:
					bd = e.D; mark = e.global_position
	elif s.has("wait"): ok = step_t >= float(s.wait) and queue.is_empty()
	elif s.has("waves"): ok = _survive(dt)
	if s.has("torch") and not player.torch_on: ok = false
	if s.has("dark"): world.set_dawn(0)
	if ok:
		if s.has("done"):
			queue.append(s.done)
	if ok: _next()

func _survive(dt: float) -> bool:
	surv += dt; var all := 0.0; var upto := 0.0
	for i in waves.size():
		all += waves[i].sec
		if i <= wave:
			upto += waves[i].sec
	world.set_dawn(clampf(surv / all, 0, 1) * .97); Sfx.loop("crickets", .2 * (1 - world.dawn)); var left := living() + spawn_q.size(); prog = surv / all
	if wave < waves.size() - 1:
		if surv >= upto or left == 0 and surv > upto - waves[wave].sec * .45:
			surv = maxf(surv, upto); wave += 1; _wave()
	elif left == 0 and surv > all * .9 or surv > all + 60: world.set_dawn(1); return true
	return false

func _use(dt: float) -> void:
	near = null; var P := player.global_position; var s: Dictionary = M.steps[step] if step < M.steps.size() else {}
	if s.has("use") and Vector2(P.x - s.use[0], P.z - s.use[1]).length() < float(s.use[2]): near = {t = s.get("act", "Yoxla"), hold = s.get("hold", 1.0), k = "mission"}
	for i in items:
		if i.ok and near == null and i.n.global_position.distance_to(P) < 1.9:
			near = {t = {ammo = "Sursat götür", med = "Tibbi dəst götür", shotgun = "Tüfəngi götür"}[i.k], hold = 0.0, k = "item", i = i}
	if near == null or not holding: use_hold = maxf(0, use_hold - dt * 2); return
	use_hold += dt; if use_hold < float(near.hold): return
	use_hold = 0; holding = false
	if near.k == "mission": prog = 1; Sfx.play("pickup", .7)
	else: _take(near.i)

func _take(i: Dictionary) -> void:
	match i.k:
		"ammo":
			player.ammo.rifle[1] = mini(240, player.ammo.rifle[1] + 90); player.ammo.pistol[1] = mini(90, player.ammo.pistol[1] + 15)
			if player.own.shotgun:
				player.ammo.shotgun[1] = mini(42, player.ammo.shotgun[1] + 7)
		"med":
			if player.kits >= 3:
				toast.emit("Tibbi dəst yeri doludur"); return
		"shotgun": player.own.shotgun = true; player.ammo.shotgun = [7, mini(42, player.ammo.shotgun[1] + 14)]; player.switch_to("shotgun")
	if i.k == "med": player.kits += 1
	i.ok = false; i.n.visible = false; Sfx.play("pickup", .8); toast.emit({ammo = "Sursat götürüldü", med = "Tibbi dəst götürüldü", shotgun = "XƏZRİ-12 götürüldü"}[i.k])

func _talk(dt: float) -> void:
	say_t -= dt; if say_t > 0 or queue.is_empty(): return
	var l: Array = queue.pop_front(); var sec: float = 1.6 + l[1].length() * .052; say_t = sec + .35; say.emit(l[0], l[1], sec)
	if l[0] in ["Qərargah", "Radio"]: Sfx.play("squelch", .5, 1, "Ui"); Sfx.play("radio_talk", .22, 1, "Ui")
	elif l[0] == "…": Sfx.play("radio_lost", .5, 1, "Ui")
