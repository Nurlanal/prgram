extends Node
## Toxunma, çoxlu barmaq, menyu, fasilə, geri düyməsi, parametrlər, düymə redaktoru, nəticə və xatirə axını.
var g: Game
var m: Node
var bad := 0
func ok(c: bool, n: String, x := "") -> void:
	print(("OK " if c else "XƏTA ") + n + " " + x)
	if not c: bad += 1
func fr(n := 3) -> void:
	for i in n: await get_tree().process_frame
func touch(i: int, p: Vector2, d: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = d; m.hud._input(e)
func drag(i: int, p: Vector2, r: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = p; e.relative = r; m.hud._input(e)
func btn(t: String) -> bool:
	for b in m.menu.find_children("*", "Button", true, false):
		if b.text.begins_with(t) and not b.disabled and not b.is_queued_for_deletion() and m.menu.root.is_ancestor_of(b): b.pressed.emit(); return true
	ok(false, "düymə tapılmadı", t); return false
func _ready() -> void:
	m = get_parent().main; g = m.game; var H: Hud = m.hud; var M: Menu = m.menu; var P := g.player
	m.to_menu(); await fr(); ok(M.page == "main", "ana menyu")
	var names := []
	for b in M.find_children("*", "Button", true, false): names.append(b.text.get_slice(":", 0))
	for n in ["Oyuna başla", "Davam et", "Missiyalar", "Silahlar", "Qrafika", "İdarəetmə", "Səs", "Haqqında", "Çıxış"]: ok(n in names, "menyu: " + n)
	for n in ["Missiyalar", "Silahlar", "Qrafika", "İdarəetmə", "Səs", "Haqqında"]: btn(n); await fr(8); ok(M.page != "main", "səhifə " + n, M.page); m._back(); await fr(); ok(M.page == "main", "geri " + n)
	for q in 4: Cfg.d.quality = q; Cfg.apply(); await fr(4)
	ok(true, "4 qrafika səviyyəsi dəyişdi"); btn("Oyuna başla"); await fr(6); ok(m.state == "play" and g.playing, "oyun başladı")
	if M.page == "cards": M.hide_all()
	g.start(3); g.ending = true; for e in g.foes: e.retire()
	P.god = true; await fr(60)
	# coystik + baxış + atəş eyni anda
	var j := H.at("joy"); touch(0, j, true); drag(0, j + Vector2(0, -90), Vector2.ZERO); await fr(5); ok(P.mv.y < -.8, "coystik irəli", str(P.mv)); ok(P.want_sprint, "sona qədər itələyəndə qaçış")
	var y := P.yaw; touch(1, Vector2(800, 300), true); drag(1, Vector2(860, 300), Vector2(60, 0)); await fr(5); ok(P.yaw < y - .1, "sağa baxış", "%.2f" % (P.yaw - y)); touch(2, H.at("fire"), true); drag(0, j + Vector2(0, -40), Vector2.ZERO); await fr(2); ok(P.fire and P.mv.y < 0, "3 barmaq eyni anda"); await fr(20); ok(P.ammo.rifle[0] < 30, "atəş düyməsi", str(P.ammo.rifle[0])); touch(2, H.at("fire"), false); ok(not P.fire, "atəş dayandı"); touch(0, j, false); touch(1, Vector2.ZERO, false); await fr(3); ok(P.mv == Vector2.ZERO, "coystik buraxıldı")
	for q in [["aim", func(): return P.aim], ["torch", func(): return P.torch_on], ["crouch", func(): return P.stance == 1], ["prone", func(): return P.stance == 2], ["leanl", func(): return P.lean_to < 0], ["leanr", func(): return P.lean_to > 0], ["reload", func(): return P.rl >= 0]]: touch(3, H.at(q[0]), true); await fr(2); ok(q[1].call(), "düymə " + q[0]); touch(3, H.at(q[0]), false)
	P.set_stance(2) if P.stance == 2 else null; P.rl = -1; var w := P.w; await fr(60); touch(3, H.at("weapon"), true); touch(3, H.at("weapon"), false); await fr(4); ok(P.w != w, "düymə silah", P.w); await fr(40); P.set_stance(P.stance); await fr(40); touch(3, H.at("jump"), true); touch(3, H.at("jump"), false); await fr(6); ok(P.velocity.y > 1 or P.vault_t >= 0, "düymə tullanma")
	# solaxay və redaktor
	Cfg.d.left = true; ok(H.at("fire").x < 400 and H.at("joy").x > 800, "solaxay düzülüş"); Cfg.d.left = false
	H.edit = true; H.visible = true; touch(0, H.at("reload"), true); drag(0, Vector2(700, 400), Vector2.ZERO); touch(0, Vector2.ZERO, false); H.edit = false; ok(H.at("reload").distance_to(Vector2(700, 400)) < 3, "düymə yeri dəyişdi"); Cfg.d.hud = {}
	# düymələr üst-üstə düşmür (16:9, 20:9, 4:3)
	for sz in [Vector2(1280, 720), Vector2(1600, 720), Vector2(960, 720)]:
		H.set_anchors_preset(Control.PRESET_TOP_LEFT); H.size = sz; var c := ""
		for a in Hud.B: for b in Hud.B: if a < b and H.at(a).distance_to(H.at(b)) < H.rad(a) + H.rad(b) - 1: c += a + "×" + b + " "
		ok(c == "", "düymə toqquşması %d:%d" % [sz.x, sz.y], c)
	H.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	m._back(); await fr(); ok(M.page == "pause" and get_tree().paused, "geri = fasilə"); var t := g.time; await fr(10); ok(g.time == t, "fasilədə vaxt dayanır"); btn("Səs"); await fr(); m._back(); await fr(); ok(M.page == "pause", "parametrdən fasiləyə"); m._back(); await fr(); ok(not get_tree().paused and M.page == "", "davam")
	P.god = false; P.damage(500, P.global_position + Vector3(3, 0, 0)); await fr(200); ok(M.page == "fail", "ölüm ekranı", M.page); btn("Nəzarət"); await fr(6); M.hide_all(); ok(not P.dead and P.hp > 50 and g.playing, "nəzarət nöqtəsindən davam")
	g.step = g.M.steps.size() - 1; g._next(); await fr(160); ok(M.page == "done", "nəticə ekranı", M.page); btn("Növbəti"); await fr(4); M.hide_all(); ok(g.mi == 4, "növbəti missiya"); g.step = g.M.steps.size() - 1; g._next(); await fr(160); ok(m.state == "memorial", "sonuncudan sonra xatirə"); await fr(60 * 34); ok(M.page == "main", "xatirədən menyuya", M.page)
	# yadda saxlama
	Cfg.d.sens = 1.35; Cfg.save(); var js = JSON.parse_string(FileAccess.get_file_as_string(Cfg.PATH)); ok(absf(js.sens - 1.35) < .001 and js.unlocked == 5, "yadda saxlama")
	print("BOT ui ", "TAM" if bad == 0 else "%d səhv" % bad); get_tree().quit(1 if bad else 0)
