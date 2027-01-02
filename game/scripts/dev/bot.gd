extends Node
## Missiyanı başdan sona oynayan bot: naviqasiya, nişan, sığınacaq, istifadə. Nəticəni BOT sətri ilə yazır.
var main: Node
var g: Game
var P: Player
var path: PackedVector3Array = []
var pi := 0
var rep := 0.0
var t := 0.0
var deaths := 0
var maxw := 0
var bad_spawn := 0
var seen := {}
var lim := 900.0
var last := Vector3.ZERO
var stuck := 0.0
var tgt: Enemy
var hide_t := 0.0
var step := -1
var stt := 0.0
var dmg := 0.0
var god := false
var close := 99.0
func _ready() -> void:
	var D := get_parent(); main = D.main; g = D.g; P = g.player; lim = float(D.arg("lim", "900")); var m := int(D.arg("m", "0")); Cfg.d.diff = int(D.arg("diff", "1")); god = D.arg("god") == "1"; main.hud.set_meta("bot", true); main.hud.touch = false
	g.finished.connect(func(i): print("BOT bitdi m%d vaxt %.0f ölüm %d öldürmə %d başdan %d atış %d dəyən %d pis_spawn %d gözləmə max %d" % [i + 1, t, deaths, g.kills, g.heads, P.shots, P.hits, bad_spawn, maxw]); get_tree().quit())
	g.failed.connect(_dead)
	main.start(m, int(D.arg("s", "0"))); main.menu.hide_all(); P.god = god
func _dead() -> void:
	deaths += 1; print("BOT öldü addım %d, t %.0f" % [g.step, t])
	if deaths > 12: get_tree().quit(1)
	else: main.retry.call_deferred()
func aim_at(p: Vector3, dt: float, k: float) -> float:
	var v := p - P.eye(); var y := atan2(-v.x, -v.z); var pt := atan2(v.y, Vector2(v.x, v.z).length()); var dy := wrapf(y - P.yaw, -PI, PI); var dp := pt - P.pitch; var a := 1 - exp(-dt * k); P.add_look(Vector2(-dy * a, -dp * a)); return Vector2(dy, dp).length()
func _physics_process(dt: float) -> void:
	if g == null or not g.playing or P.dead or get_tree().paused: return
	t += dt; if t > lim: print("BOT vaxt bitdi m%d addım %d %s yer %s canlı %d növbə %d ölüm %d" % [g.mi + 1, g.step, g.M.steps[mini(g.step, g.M.steps.size() - 1)].get("t", ""), P.global_position, g.living(), g.queue.size(), deaths]); get_tree().quit(1); return
	if g.step != step:
		step = g.step; stt = t
		if step < g.M.steps.size():
			print("BOT addım %d «%s» t %.0f hp %.0f sursat %s" % [step, g.M.steps[step].get("t", ""), t, P.hp, P.ammo.rifle])
	if g.M.steps[mini(g.step, g.M.steps.size() - 1)].has("waves") and fmod(t, 25) < dt: print("BOT ", int(t), " hp ", int(P.hp), " dalğa ", g.wave, " növbə ", g.spawn_q.size(), " ", g.foes.filter(func(e): return e.alive()).map(func(e): return "%d/%d/%d%s" % [e.D, e.st, e.cs, "G" if e.sees else ""]))
	if fmod(t, 40) < dt:
		for e in g.foes:
			if e.alive() and e.D > 42 and e.st == 4:
				print("BOT uzaq ", e.id, " ", e.global_position.snapped(Vector3.ONE * .1), " vel ", e.vel.length(), " yol ", e.pi, "/", e.path.size(), " hədəf ", e.goal.snapped(Vector3.ONE * .1), " cs ", e.cs, " lost ", e.lost_t, " supp ", e.supp, " hold ", e.hold_t)
	maxw = maxi(maxw, g.living())
	for e in g.foes:
		if e.active and not seen.has(e.get_instance_id() * 1000 + int(e.hp + 1) * 0) and e.hunt and e.alive():
			seen[e.get_instance_id() * 1000] = 1; var v: Vector3 = e.global_position + Vector3.UP - P.eye(); if v.length() < 36 or v.normalized().dot(-P.cam.global_basis.z) > .6 and g.los(P.eye(), e.global_position + Vector3.UP * 1.5): bad_spawn += 1
		if not e.active or not e.alive(): seen.erase(e.get_instance_id() * 1000)
	P.mv = Vector2.ZERO; P.want_sprint = false; P.fire = false; g.holding = false
	if g.step >= g.M.steps.size() or g.ending: return
	var s: Dictionary = g.M.steps[g.step]
	if s.has("look"): P.add_look(Vector2(.05, 0)); return
	if s.has("stance") and P.stance != s.stance: P.set_stance(s.stance); return
	if s.has("torch") and not P.torch_on: P.toggle_torch()
	elif not s.has("torch") and P.torch_on: P.toggle_torch()
	# hədəf seç
	rep -= dt; if rep <= 0: rep = .25; _pick()
	if s.has("targets"):
		if fmod(t, 5) < dt: print("BOT hədəf ", P.global_position, " ", g.targets.map(func(q): return [q.ok, g.los(P.eye(), q.n.global_position + (P.eye() - q.n.global_position).normalized() * .4)]), " atış ", P.shots, " yol ", pi, "/", path.size(), " ", P.vm.ads)
		for q in g.targets:
			if not q.ok and not g.los(P.eye(), q.n.global_position + (P.eye() - q.n.global_position).normalized() * .4):
				P.aim = false
				if P.stance > 0:
					P.set_stance(0)
			if not q.ok and not g.los(P.eye(), q.n.global_position + (P.eye() - q.n.global_position).normalized() * .4): _walk(g.at(q.n.global_position.x, q.n.global_position.z + 11), dt); return
			if not q.ok:
				P.aim = true; var er := aim_at(q.n.global_position, dt, 8)
				if er < .006 and P.vm.ads > .9:
					P.fire = true; P.fire_p = true
				break
		if P.ammo[P.w][0] == 0: P.reload()
		return
	if P.hp < 45 and P.kits > 0 and tgt == null: P.use_kit()
	if tgt:
		var D := tgt.global_position.distance_to(P.global_position); P.aim = D > 6; var er := aim_at(tgt.global_position + Vector3.UP * (.85 if tgt.crouch else 1.15) + tgt.vel * .05, dt, 6.0)
		if er < .03 + .25 / D and (P.vm.ads > .8 or D < 6): P.fire = fmod(t, .9) < .45; P.fire_p = P.fire
		if P.ammo[P.w][0] == 0:
			if P.ammo[P.w][1] > 0:
				P.reload()
			else:
				P.next_weapon()
		if P.stance == 0 and D > 8: P.set_stance(1)
		return
	P.aim = false
	if P.ammo[P.w][0] < WeaponDB.W[P.w].mag * .5 and P.ammo[P.w][1] > 0: P.reload()
	if P.stance > 0 and g.step > 0 and not s.has("waves"): P.set_stance(0)
	if g.near != null and (g.near.k == "mission" or g.near.k == "item" and (g.near.i.k != "med" or P.kits < 3)):
		g.holding = true
		if g.near.k == "mission":
			return
	var to = null
	if s.has("go"): to = g.at(s.go[0], s.go[1])
	elif s.has("use"): to = g.at(s.use[0], s.use[1])
	elif s.has("waves"): to = g.at(1.5, -119.5) if P.hp > 40 else g.at(0, -115)
	elif s.has("clear") and g.living() > 0:
		var bd := 1e9
		for e in g.foes:
			if e.alive() and e.D < bd:
				bd = e.D; to = e.global_position
	if s.has("waves") and to != null and Vector2(P.global_position.x - to.x, P.global_position.z - to.z).length() < 1.5: aim_at(P.eye() + Vector3(sin(t * .6) * 8, -.5, -9), dt, 3); return
	if to != null: _walk(to, dt)
func _pick() -> void:
	tgt = null; var bd := 1e9
	for e in g.foes:
		if not e.alive(): continue
		var v: Vector3 = e.eye() - P.eye(); var D := v.length(); var c := D * (1 if v.normalized().dot(-P.aim_basis().z) > .3 else 2); if e.st < Enemy.S.COMBAT and D > 40: continue
		if c < bd and D < 90 and g.los(P.eye(), e.eye()): bd = c; tgt = e
func _walk(to: Vector3, dt: float) -> void:
	if pi >= path.size() or path[path.size() - 1].distance_to(g.nav_pt(to)) > 1.5 or stuck > 1.2: path = NavigationServer3D.map_get_path(g.world.nav_map, P.global_position, to, true); pi = 1
	if P.global_position.distance_to(last) < .5: stuck += dt
	else: stuck = 0; last = P.global_position
	if stuck > .9: P.jump()
	if stuck > 12: print("BOT ilişdi ", P.global_position, " → ", to); stuck = 0
	if pi >= path.size(): return
	var v := path[pi] - P.global_position; v.y = 0; if v.length() < .45: pi += 1; return
	aim_at(P.eye() + v.normalized() * 6, dt, 9); var l := Basis(Vector3.UP, -P.yaw) * v.normalized(); P.mv = Vector2(l.x, l.z); P.want_sprint = l.z < -.8 and g.M.steps[g.step].has("go") and g.living() == 0
