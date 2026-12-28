extends SceneTree
# Velosipeddə tarazlıq (+1000 ₼) və skuterdə fəndlər (+100 ₼): düymələr, iki barmaq, çətinlik, yıxılma
var ok := 0; var bad := 0; var m: Node; var st: Control; var p: Node3D
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("SƏHV: ", n)
func w(n: int) -> void: for i in n: await process_frame
func touch(i: int, pos: Vector2, on: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = pos; e.pressed = on; m._unhandled_input(e)
func drag(i: int, pos: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = pos; m._unhandled_input(e)
func at(i: int) -> Vector2: var s: Vector3 = st.spot(i); return Vector2(s.x, s.y)
func go(k: int) -> void: # boş yolda minik üstündə
	m.start_game(3); await w(75); m.spawn.reset(); m.spawn.cursor = -1.0e9; m.bride.next = 1e9; m.rain_at = 1e9; m.hearts = 3; p.invul = 0.0; m.skate = 12.0; p.skate(true, k); st.mount(); await w(40)
func balance(gap: float, delay: int, err: float) -> bool: # oyunçu: şkalaya gecikmə ilə baxır, hədəfdən "err" qədər yanılır
	st.a = 0.0; st.v = 0.0; st.won = false; st.cool = 0.0; st.lift(); var hist := []; var n := 0; var aim := 42.0
	while st.on and n < 1500:
		n += 1; hist.append(st.a + st.v * gap); if n % 25 == 0: aim = 42.0 + randf_range(-err, err)
		st.hold = hist[maxi(0, hist.size() - 1 - delay)] < aim; st.tm += 1.0 / 60; st._balance(1.0 / 60, p)
		if m.state != m.S.RUN: break
	return st.won
func rate(gap: float, delay: int, err: float) -> float:
	var y := 0
	for i in 40:
		if await balance(gap, delay, err): y += 1
		m.state = m.S.RUN; m.hearts = 3; p.locked = false; m.skate = 12.0; p.skate(true, 2)
	return y / 40.0
func _init() -> void:
	await process_frame; seed(3); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame; var sv := root.get_node("Save"); sv.sound = false; sv.music = false; sv.quality = 1; sv.weather = 1; sv.coins = 0; st = m.stunt; p = m.player
	chk("menyuda düymə yoxdur", st.mode() == 0); await go(0); chk("skeytdə düymə yoxdur", st.mode() == 0 and not st.press(0, Vector2(st.size.x - 100, st.size.y - 130)))
	# skuter: üç fənd
	for k in 3:
		await go(1); chk("skuterdə düymələr", st.mode() == 1); var c0: int = m.coins; var spin := 0.0; var y := 0.0; var top := -9.0
		touch(0, at(k), true); touch(0, at(k), false); chk("fənd başlayır " + st.NAMES[k], p.trick == k and p.air); var n := 0
		while p.air and n < 90:
			n += 1; y = maxf(y, p.position.y); if n == 20: spin = absf([p.model.rotation.y - PI, p.board.get_meta("deck").rotation.y, p.model.rotation.x][k]); top = (p.model.basis * Vector3(0, 0.95, 0) + p.model.position).y; if k == 1: chk("ayaq yığılır", p.ap.current_animation == "Whip"); var g: Node3D = p.board.get_meta("w")[2]; chk("sükan yerində qalır", g.rotation.y == 0.0)
			await process_frame
		await w(2); chk("hərəkət görünür", spin > 1.0 and y > 1.4 and absf(top - 0.95) < 0.02); chk("+100 ₼ " + st.NAMES[k], m.coins == c0 + 100 and st.tricks == 1); await w(12); chk("düz dayanır", absf(p.model.rotation.x) < 0.05 and p.model.position.length() < 0.01 and p.board.position.length() < 0.01 and p.ap.current_animation == "Scoot" and (p.board.get_meta("deck") as Node3D).position.length() < 0.001 and p.board.get_meta("w")[1].position.is_equal_approx(Vector3(0, 0.11, -0.48)))
	await w(20); var c1: int = m.coins; st.trick(0); await w(12); st.trick(1); p.slide(); await w(25); chk("yarımçıq fəndə pul yoxdur", m.coins == c1 and m.hearts == 3 and p.trick < 0); await w(70)
	c1 = m.coins; m.spawn.solid("v_dondurma", 0, p.position.z - 9.0); st.trick(2); await w(60); chk("fənddə dəyəndə skuter də, can da gedir", m.hearts == 2 and not p.skating and m.coins == c1 and p.trick < 0 and p.model.rotation.x == 0.0)
	await go(1); m.skate = 0.2; st.trick(0); c1 = m.coins; await w(60); chk("vaxt havada bitəndə fənd sayılır", m.coins == c1 + 100 and not p.skating and m.hearts == 3)
	# velosiped: iki barmaq
	await go(2); chk("velosipeddə düymə", st.mode() == 2); touch(0, at(0), true); chk("ön qalxır", st.on and st.hold and not m.touching); var s0: float = m.skate; await w(8); chk("velosiped əyilir", p.model.rotation.x < -0.1 and p.board.rotation.x < -0.1 and (p.board.basis * Vector3(0, 0, -0.5) + p.board.position).distance_to(Vector3(0, 0, 0.5)) < 0.02); chk("vaxt dayanır", m.skate == s0)
	touch(1, Vector2(300, 600), true); drag(1, Vector2(200, 600)); chk("o biri barmaq zolaq dəyişir", p.lane == 0 and st.hold); touch(1, Vector2(200, 600), false); chk("düymə hələ basılıdır", st.hold); touch(0, at(0), false); chk("buraxanda", not st.hold)
	await w(120); chk("buraxılanda ön enir, can getmir", not st.on and p.tilt < 0.01 and m.hearts == 3 and p.skating and m.coins < 1000); await w(60); chk("vaxt yenə gedir", m.skate < s0)
	touch(0, at(0), true); await w(130); chk("basılı saxlayanda arxası üstə yıxılır", m.hearts == 2 and not p.skating and m.state == m.S.DOWN and p.tilt == 0.0); touch(0, at(0), false)
	await go(2); st.lift(); await w(10); p.jump(); await w(3); chk("tullananda tarazlıq pozulur", not st.on and p.skating); await go(2); st.lift(); m.toggle_pause(); chk("fasilədə düymə buraxılır", not st.hold); m.toggle_pause()
	# uduş
	await go(2); c1 = m.coins; st.lift(); st.got = 4.99; st.a = 42.0; st.v = 0.0; await w(4); chk("+1000 ₼", m.coins == c1 + 1000 and st.won and not st.on); st.lift(); chk("bir velosipedə bir dəfə", not st.on and not st.press(0, at(0))); await w(60); chk("ön yavaş enir", p.tilt == 0.0 and p.model.position.length() < 0.01); m.spawn.item("i_velo", 0, p.position.z - 5.0); await w(40); chk("yeni velosiped yeni şans", not st.won and st.mode() == 2)
	# çətinlik
	await go(2); m.set_process(false)
	var pro: float = await rate(0.25, 9, 3.0); var mid: float = await rate(0.20, 13, 8.0); var nov: float = await rate(0.0, 15, 10.0); print("uğur: usta %.2f, orta %.2f, naşı %.2f" % [pro, mid, nov]); chk("usta bacarır", pro > 0.6); chk("orta oyunçuya çətindir", mid > 0.15 and mid < 0.7); chk("naşı bacarmır", nov < 0.15); m.set_process(true)
	# yol: velosipeddən sonra tam kəsən maneə yoxdur
	m.start_game(3); await w(75); m.spawn.reset(); m.spawn.town = true; m.spawn.bag = []; m.spawn.cursor = p.position.z - 40.0; m.spawn.item("i_velo", 0, p.position.z - 30.0); var ez: float = m.spawn.easy_z; var full := 0; var far := 0
	for i in 60: m.spawn.generate(p.position.z - i * 7.0, 20.0, 100.0)
	for o in m.spawn.live:
		if o.hx > 2.0: if o.pos.z > ez + 25.0: full += 1
		if o.group == "solid": far += 1
	chk("velosipeddən sonra yol açıqdır", full == 0 and far > 5)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
