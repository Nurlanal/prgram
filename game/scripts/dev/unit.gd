extends Node
## Ölçü və davranış yoxlamaları. Hər sətir OK / XƏTA ilə başlayır.
var g: Game
var bad := 0
func ok(c: bool, n: String, x := "") -> void:
	print(("OK " if c else "XƏTA ") + n + " " + x)
	if not c: bad += 1
func fr(n: int) -> void:
	for i in n: await get_tree().physics_frame
func _ready() -> void:
	var D := get_parent(); g = D.g; var main: Node = D.main; var P := g.player; main.hud.set_meta("bot", true); main.hud.touch = false; main.start(3); main.menu.hide_all(); g.ending = true; P.god = true
	for e in g.foes: e.retire()
	# hədəflər səngərdən görünürmü
	for t in g.world.lay.targets:
		var v: Vector3 = Vector3(t[0], t[1] + 1.15, t[2]); var n := 0
		for x in range(-16, 6):
			for s in [1.4]:
				var o: Vector3 = g.ground(g.at(x, 108.5)) + Vector3.UP * s
				if g.los(o, v + (o - v).normalized() * .4):
					n += 1
		ok(n > 3, "hədəf görünür", str(t) + " " + str(n))
	# bütün tapşırıq nöqtələri naviqasiya ilə əlçatandır
	for m in Missions.M:
		for s in m.steps:
			for k in ["go", "use"]:
				if s.has(k): var a := g.at(s[k][0], s[k][1]); var path := NavigationServer3D.map_get_path(g.world.nav_map, g.at(m.start[0], m.start[1]), a, true); var e := path[path.size() - 1] if path.size() else Vector3.INF; var d := Vector2(e.x - a.x, e.z - a.z).length(); ok(d < s[k][2] - .25, "əlçatan %s «%s»" % [m.n, s.t], "%.1f / %.1f" % [d, s[k][2]])
			for f in s.get("foes", []):
				for q in f: var p := g.nav_pt(g.at(q[0], q[1])); ok(Vector2(p.x - q[0], p.z - q[1]).length() < 2.5, "düşmən nöqtəsi", str(q))
	for q in Missions.N: var a := g.nav_pt(g.at(q[0], q[1])); var w := NavigationServer3D.map_get_path(g.world.nav_map, a, g.nav_pt(g.at(0, -115)), true); ok(w.size() > 1 and w[w.size() - 1].distance_to(g.at(0, -115)) < 4, "hücum yolu", str(q))
	# limitsiz qaçış: 40 s boyu sürət düşmür
	var bd := 0.0; var bc := Vector3.ZERO
	for x in range(-80, 81, 8):
		for z in range(-160, 150, 8):
			var c := g.at(x, z); var m := 99.0; if g.world.normal(x, z).y < .96: continue
			for o in g.world.lay.props:
				if o.c != "":
					m = minf(m, Vector2(o.p[0] - x, o.p[2] - z).length())
			if m > bd: bd = m; bc = c
	P.spawn(g.ground(bc), 0); P.want_sprint = true; var s0 := 0.0; var mn := 99.0
	for i in 2400:
		P.mv = Vector2(0, -1); P.add_look(Vector2(.04, 0)); await get_tree().physics_frame
		if i > 60: s0 = Vector2(P.velocity.x, P.velocity.z).length(); mn = minf(mn, s0) if i > 1800 else mn
	ok(mn > 4.5, "limitsiz qaçış", "%.1f m/s" % mn); P.want_sprint = false; P.mv = Vector2.ZERO
	# divar arxasından görmə və atəş yoxdur
	P.spawn(g.ground(g.at(0, -117)), 0); await fr(30); var e := g.enemy(g.at(-64, 4)); await fr(60); ok(e != null and not e.sees, "uzaq/divar arxası görünmür"); e.retire()
	P.spawn(g.ground(g.at(-14, -34)), 0); P.stance = 0; await fr(20); e = g.enemy(g.at(-14, -46), [], {yaw = 0.0}); var t0 := 0
	while e.st != Enemy.S.COMBAT and t0 < 900: t0 += 1; await get_tree().physics_frame
	ok(t0 > 15 and t0 < 600, "aşkar etmə ani deyil", "%.2f s, məsafə %.0f" % [t0 / 60.0, e.D]); P.god = false; var h := P.hp; var t1 := 0
	while P.hp >= h and t1 < 1200: t1 += 1; await get_tree().physics_frame
	ok(t1 > 20, "ilk zədəyə qədər", "%.2f s" % (t1 / 60.0)); P.god = true; P.hp = 100
	# güllə: baş öldürür
	var hd := e.bone("head") + Vector3.UP * .09; var o := hd + Vector3(0, 0, 6); g.bullet(o, (hd - o).normalized(), 36, 3.2, 200, o, false); ok(e.st == Enemy.S.DEAD, "baş atışı öldürür"); await fr(160); ok(e.visible, "cəsəd qalır")
	# duruşlar
	P.spawn(g.ground(g.at(0, 139)), 0); await fr(30); P.set_stance(2); await fr(60); ok(P.cam_h < .45, "sürünmə kamera", "%.2f" % P.cam_h); P.set_stance(1); await fr(60); ok(absf(P.cam_h - .92) < .05, "çömbəlmə"); P.jump(); await fr(60); ok(P.stance == 0, "tullanma ayağa qaldırır"); var y := P.global_position.y; P.jump(); await fr(14); ok(P.global_position.y > y + .4, "tullanma", "%.2f" % (P.global_position.y - y))
	# doldurma, silah dəyişmə, yara sarğısı
	for w in WeaponDB.ORDER:
		P.own[w] = true; P.switch_to(w); await fr(70); P.ammo[w] = [1, 30]; P.reload(); await fr(520 if w == "shotgun" else 170); ok(P.ammo[w][0] == WeaponDB.W[w].mag, "doldurma " + w, str(P.ammo[w]))
	P.hp = 30; P.kits = 1; P.use_kit(); await fr(150); ok(P.hp > 85 and P.kits == 0, "tibbi dəst", str(P.hp))
	P.switch_to("rifle"); await fr(60); P.ammo.rifle = [30, 60]; P.fire = true; await fr(60); P.fire = false; ok(P.ammo.rifle[0] < 22 and P.ammo.rifle[0] > 15, "atış sürəti", str(30 - P.ammo.rifle[0]) + "/s")
	# aşma
	var vz := 0
	for q in g.world.lay.props:
		if q.m == "bags_low" and vz == 0:
			for a in [0.0, PI / 2, PI, -PI / 2]:
				var c := Vector3(q.p[0], q.p[1], q.p[2]); P.spawn(g.ground(c + Vector3(sin(a), 0, cos(a)) * 1.25), a); await fr(20); if P.try_vault(): vz = 1; break
	ok(vz == 1, "kisə üstündən aşma"); await fr(60)
	# dünya: düşmə, sərhəd
	var fall := 0
	for i in 60:
		P.spawn(g.ground(g.at(randf_range(-90, 90), randf_range(-172, 158))), 0); await fr(25)
		if P.global_position.y < g.world.height(P.global_position.x, P.global_position.z) - 1:
			fall += 1
	ok(fall == 0, "xəritədən düşmə yoxdur")
	# GPU təxmini
	for q in [["Adreno (TM) 610", 4.0, 8, 0], ["Adreno (TM) 619", 6.0, 8, 1], ["Adreno (TM) 660", 8.0, 8, 2], ["Adreno (TM) 740", 12.0, 8, 3], ["Mali-G57 MC2", 6.0, 8, 1], ["Mali-G52 MC2", 4.0, 8, 0], ["Immortalis-G715 MC11", 12.0, 8, 3], ["PowerVR Rogue GE8320", 3.0, 8, 0]]: var r := Cfg.rate(q[0].to_lower(), q[1], q[2]); ok(r == q[3], "səviyyə " + q[0], "%d" % r)
	# mətnlər: bütün hərflər şriftdə var
	Look.fonts(); var miss := ""; var all := FileAccess.get_file_as_string("res://data/credits.txt") + Menu.NOTE
	for f in ["res://scripts/game/missions.gd", "res://scripts/ui/menu.gd", "res://scripts/ui/hud.gd", "res://scripts/game/game.gd"]: all += FileAccess.get_file_as_string(f)
	all = all.replace("→", "")
	for c in all:
		if c.unicode_at(0) > 126 and not Look.f5.has_char(c.unicode_at(0)) and not miss.contains(c):
			miss += c
	ok(miss == "", "şriftdə bütün hərflər", miss)
	print("BOT unit ", "TAM" if bad == 0 else "%d səhv" % bad); get_tree().quit(1 if bad else 0)
