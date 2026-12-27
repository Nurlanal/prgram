extends SceneTree
# Gəlin: qovur, hər 500 metrdən bir buket atır, dəymək/yayınmaq, yıxılanda çatır, menyuda görünmür.
var m: Node; var b: Node; var ok := 0; var bad := 0
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func run(sec: float, lane := -1) -> void: # maneəsiz qaçış
	for i in int(sec * 60.0):
		m.spawn.reset(); m.spawn.cursor = m.player.position.z - 200.0
		if lane >= 0 and b.fly_t > 0.2: m.player.lane = lane
		await process_frame
func to(d: float) -> void: m.dist = d; m.level = int(d / 250.0)
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await w(3); b = m.bride; var sv := root.get_node("Save"); sv.sound = false; sv.time_mode = 1; sv.weather = 1
	chk("menyuda görünmür", not b.visible); m.start_game(); await run(3.5); chk("oyunun əvvəlində qovur", b.visible and b.position.z > m.player.position.z + 1.0 and b.gap < 3.0 and b.ap.current_animation == "Run")
	m.player.lane = 1; await run(1.0); chk("Mirişin qabağını örtmür", absf(b.position.x - m.player.position.x) > 0.7)
	for l in [0, 2]: m.player.lane = l; await run(1.2); chk("yoldan çıxmır", absf(b.position.x) <= 3.01)
	await run(6.0); chk("sonra geridə qalır", not b.visible and b.near_k < 0.05)
	chk("500 metrdən əvvəl atmır", b.seen.throws == 0); m.player.lane = 1; to(470.0); var h: int = m.hearts; var sc: float = m.score
	await run(7.0); chk("500 m: bir dəfə atır, dəyir", b.seen.throws == 1 and b.seen.hits == 1); chk("buket can aparmır", m.hearts == h and m.state == m.S.RUN); chk("sonra 1000 m gözləyir", b.next == 1000.0 and b.seen.throws == 1)
	to(970.0); m.player.lane = 1; sc = m.score; await run(6.0, 0); chk("1000 m: zolağı dəyişən yayınır", b.seen.throws == 2 and b.seen.dodges == 1 and b.seen.hits == 1); chk("yayınana xal", m.score > sc + 50.0)
	await run(4.0); chk("havada buket qalmır", not b.fly.visible and not b.mark.visible and b.bouquet.visible)
	to(1470.0); m.player.lane = 1; var i := 0
	while b.fly_t < 0.1 and i < 600: await run(0.017); i += 1
	m.player.invul = 0.0; m.player.air = false; m.player.position.y = 0.0; m.spawn.solid("o_cart", 0, m.player.position.z - 0.3); m.player.position.x = 0.0; await w(2); chk("yıxılanda uçan buket itir", m.state == m.S.DOWN and not b.fly.visible and not b.mark.visible)
	await w(100); chk("yıxılanda gəlin çatıb durur", b.visible and b.ap.current_animation == "Stand" and Vector2(b.position.x - m.player.position.x, b.position.z - m.player.position.z).length() < 1.8); var h2: int = m.hearts; chk("yalnız bir can", h2 == h - 1)
	m.player.invul = 9.0; await run(3.0); chk("Miriş qalxanda yenə qovur", m.state == m.S.RUN and b.ap.current_animation == "Run")
	to(1970.0); m.tea = 8.0; i = 0
	while b.seen.throws < 4 and i < 500: await run(0.017); i += 1
	m.tea = 3.0; await run(0.9); var v: float = m.speed; await run(0.35); chk("çay gücü buketdən qoruyur", b.seen.throws == 4 and m.speed > v * 0.8)
	var n0: int = b.seen.throws; m.tea = 0.0; to(3400.0); await run(2.5); chk("yarış qabağa atılanda da tək atır (%d)" % (b.seen.throws - n0), b.seen.throws == n0 + 1 and b.next == 3500.0)
	m.toggle_pause(); var z: float = b.position.z; var f: float = b.fly_t; await w(20); chk("pauzada dayanır", b.position.z == z and b.fly_t == f); m.toggle_pause()
	m.to_menu(); await w(3); chk("menyuya qayıdanda itir", not b.visible and not b.fly.visible and not b.petals.visible); m.start_game(); await w(3); chk("yeni oyun sıfırdan", b.next == 500.0 and b.seen.throws == 0 and b.visible)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
