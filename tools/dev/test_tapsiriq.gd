extends SceneTree
# Gündəlik tapşırıqlar: seçim, sayğaclar, mükafat, ardıcıl gün, gün dəyişməsi, zədəli yaddaş, ekrana sığmaq.
var m: Node; var ok := 0; var bad := 0; var Q: GDScript; var sv: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func tap(b: Control) -> void:
	if b == null: return
	for on in [true, false]:
		var e := InputEventScreenTouch.new(); e.position = root.get_final_transform() * b.get_global_rect().get_center(); e.pressed = on; Input.parse_input_event(e); Input.flush_buffered_events(); await w(3)
func btn(txt: String) -> Button:
	for b in m.hud.find_children("*", "Button", true, false): if b.is_visible_in_tree() and not b.is_queued_for_deletion() and (b as Button).text.begins_with(txt): return b
	bad += 1; print("  düymə yoxdur: ", txt); return null
func set_q(a: String, n: float) -> void: sv.q_list = [[a, n, 40, 0.0, 0], ["mall", 1, 80, 0.0, 0], ["bouquet", 5, 150, 0.0, 0]]
func p() -> float: return sv.q_list[0][3]
func obj(k: String) -> Object: # Mirişin yanında bir obyekt
	m.spawn.reset(); m.spawn.cursor = -1.0e6; var z: float = m.player.position.z
	if k[0] == "i": m.spawn.item(k, m.player.lane - 1, z - 0.5) if k != "i_coin" else m.spawn.coin(m.player.lane - 1, z - 0.5)
	else: m.spawn.solid(k, m.player.lane - 1 if not k in ["o_beam", "o_washline"] else 0, z - 7.0)
	return m.spawn.live[-1]
func pass_(act: String) -> void: # maneəni tullanaraq və ya sürüşərək keçir
	for i in 90:
		if m.spawn.live.is_empty(): return
		var d: float = m.player.position.z - m.spawn.live[0].pos.z
		if d < 2.8 and d > 2.2: m.player.call(act)
		await w(1)
func run_() -> void:
	m.start_game(1); m.bride.next = 1.0e9; m.spawn.reset(); m.spawn.cursor = -1.0e6
	for i in 200:
		if m.state == m.S.RUN: break
		await w(1)
	m.spawn.reset(); m.spawn.cursor = -1.0e6; m.player.invul = 0.0
func _init() -> void:
	await process_frame; sv = root.get_node("Save"); Q = load("res://scripts/quest.gd"); sv.sound = false; sv.music = false; sv.coins = 0; sv.q_day = ""; sv.q_last = ""; sv.q_streak = 0; sv.q_list = []
	m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await w(3)
	chk("açılışda üç tapşırıq", sv.q_list.size() == 3 and sv.q_day == Q.today())
	var seen := {}; var good := true
	for i in 400:
		var a: Array = Q.make("2027-%02d-%02d-%d" % [i % 12 + 1, i % 28 + 1, i]); good = good and Q.valid(a) and a[0][0] != a[1][0] and a[1][0] != a[2][0] and a[0][0] != a[2][0]
		for q in a: seen[q[0]] = 1; good = good and not Q.text(q).contains("%")
	chk("hər gün üç fərqli tapşırıq", good); chk("bütün növlər çıxır", seen.size() == Q.TXT.size()); chk("eyni gün eyni tapşırıq", Q.make("2027-01-05") == Q.make("2027-01-05"))
	# oyundakı hadisələr
	await run_(); set_q("coin", 3); obj("i_coin"); await w(3); chk("pul sayılır", p() == 1.0); obj("i_nar"); await w(3); chk("nar 25 pul, tamamlanır", p() == 3.0 and Q.waiting() == 1)
	set_q("item", 5); obj("i_tea"); await w(3); chk("hədiyyə sayılır", p() == 1.0); m.tea = 0.0; m.player.invul = 0.0
	set_q("jump", 5); obj("o_hurdle"); await pass_("jump"); chk("tullanmaq sayılır %s" % p(), p() == 1.0 and m.hearts == 3)
	set_q("slide", 5); obj("o_beam"); await pass_("slide"); chk("sürüşmək sayılır %s" % p(), p() == 1.0 and m.hearts == 3)
	set_q("jump", 5); obj("o_hurdle"); m.spawn.live[0].pos.x += 2.1; m.spawn.live[0].node.position.x += 2.1; await w(90); chk("yanından keçmək sayılmır", p() == 0.0)
	set_q("dist", 5000); var d0: int = m.total(); await w(60); chk("yol sayılır", absf(p() - (m.total() - d0)) < 2.0 and p() > 5.0)
	set_q("bouquet", 9); m.bouquet_dodged(); chk("buket", p() == 1.0); set_q("clean", 5000); m.clean = 300.0; await w(2); chk("yıxılmadan", p() > 299.0); obj("o_cart"); await w(60); chk("yıxılanda sıfırlanır, ən yaxşısı qalır", m.clean < 30.0 and p() > 299.0 and m.hearts == 2)
	await run_(); set_q("score", 5000); m.score = 700.0; await w(2); chk("xal", p() >= 700.0); m.start_game(2, 1000.0, 3000.0); set_q("score", 5000); for i in 90: await w(1)
	chk("yoxlama nöqtəsinin xalı sayılmır", p() < 200.0)
	await run_(); set_q("city", 1); m._enter_city(); chk("Bakıya çatmaq", p() == 1.0)
	set_q("mall", 1); sv.q_list[1][0] = "near"; m._reward(); chk("28 Mall", p() == 1.0)
	# mükafat
	m.to_menu(); sv.coins = 0; set_q("coin", 10); sv.q_list[0][3] = 10.0; m.hud.show_menu(); await w(3); await tap(btn("Tapşırıqlar: mükafat")); chk("səhifə açılır", m.hud.panel.has_meta("qst"))
	await tap(btn("Al")); chk("mükafat verilir", sv.coins == 40 and sv.q_list[0][4] == 1 and sv.q_streak == 0); chk("iki dəfə verilmir", Q.claim(0) == 0 and sv.coins == 40)
	sv.q_list[1][3] = 1.0; sv.q_list[2][3] = 5.0; m.hud.show_quests(); await w(2); await tap(btn("Al")); await tap(btn("Al")); chk("üçü də: əlavə mükafat", sv.coins == 40 + 80 + 150 + 100 and sv.q_streak == 1 and sv.q_last == sv.q_day)
	await tap(btn("Bağla")); chk("menyuya qayıdır, pul yenilənir", m.hud.menu != null and m.hud.menu.visible and btn("Tapşırıqlar  3/3") != null)
	var f := ConfigFile.new(); f.load("user://miris.cfg"); chk("yadda qalır", f.get_value("miris", "q_streak", 0) == 1 and f.get_value("miris", "q_list", [])[2][4] == 1)
	# günlər
	sv.q_day = "2027-03-01"; sv.q_last = "2027-03-01"; chk("saat bir gün geri: köhnələr qalır", not Q.roll("2027-02-28")); chk("ertəsi gün yeniləri", Q.roll("2027-03-02") and sv.q_list == Q.make("2027-03-02") and sv.q_streak == 1); chk("ardıcıl gün mükafatı artır", Q.bonus() == 120)
	sv.coins = 0; sv.q_list[0][3] = float(sv.q_list[0][1]); Q.roll("2027-03-04"); chk("unudulan mükafat özü verilir, ardıcıllıq qırılır", sv.coins == 40 and sv.q_streak == 0)
	for i in 3: sv.q_list[i][3] = float(sv.q_list[i][1])
	Q.roll("2027-03-05"); chk("unudulan üçü də: əlavə mükafat və ardıcıllıq", sv.coins == 40 + 270 + 100 and sv.q_streak == 1); chk("saat çox irəli getmişdisə oyun ilişmir", Q.roll("2026-12-28"))
	for z in [5, [], [[1]], [["coin", 0, 1, 1, 0], ["coin", 1, 1, 1, 0], ["dist", 1, 1, 1, 0]], [["yox", 1, 1, 1, 0], ["coin", 1, 1, 1, 0], ["dist", 1, 1, 1, 0]]]: chk("zədəli yaddaş", not Q.valid(z))
	# pauzada və oyun sonunda
	sv.q_day = Q.today(); set_q("coin", 10); await run_(); m.toggle_pause(); await w(3); await tap(btn("Tapşırıqlar")); chk("pauzada açılır", paused and m.hud.panel.has_meta("qst")); m.notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST); await w(2); chk("pauzaya qayıdır", paused and m.hud.panel.has_meta("pause")); m.toggle_pause()
	m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(3); await tap(btn("Tapşırıqlar")); await tap(btn("Bağla")); chk("oyun sonuna qayıdır", m.state == m.S.OVER and m.hud.panel.has_meta("over") and btn("Yenidən başla") != null)
	for z in [Vector2i(720, 1280), Vector2i(720, 1560), Vector2i(1280, 800)]:
		root.size = z; await w(4)
		for k in 3:
			if k == 0: m.hud.show_over(99999, 99999, 9999, true)
			elif k == 1: sv.q_list = [["item", 5, 40, 5.0, 0], ["slide", 6, 80, 6.0, 0], ["clean", 1000, 150, 1000.0, 0]]; m.hud.show_quests()
			else: m.hud.close_panel(); m.to_menu()
			await w(4); var R := Rect2(Vector2.ZERO, m.hud.root.size); var fit := true
			for b in m.hud.find_children("*", "Button", true, false): if b.is_visible_in_tree() and not b.is_queued_for_deletion() and not R.encloses(b.get_global_rect()): fit = false; print(b.text, b.get_global_rect())
			chk("ekrana sığır %s %d" % [z, k], fit)
	m.start_game(1); m.hearts = 0; m.state = m.S.DOWN; m._game_over(); await w(2); m.notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST); await w(2); chk("oyun sonunda geri düyməsi menyuya aparır", m.state == m.S.MENU and m.hud.menu != null)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
