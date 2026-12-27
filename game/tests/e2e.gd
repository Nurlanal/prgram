extends Node
## Tam axın testi (başsız): menyu → uçuş → hər HUD düyməsi real toxunuş hadisəsi ilə → fasilə → menyu.
## godot --headless --fixed-fps 30 res://tests/e2e.tscn
var main: Node; var n_ok := 0; var bad: Array = []
func ck(name: String, c: bool) -> void:
	if c: n_ok += 1
	else: bad.append(name); print("  FAIL ", name)
func fr(n := 2) -> void: for i in n: await get_tree().process_frame
func touch(p: Vector2, down: bool, idx := 0) -> void: var e := InputEventScreenTouch.new(); e.index = idx; e.position = p; e.pressed = down; get_viewport().push_input(e, true)
func move(p: Vector2, rel: Vector2, idx := 0) -> void: var e := InputEventScreenDrag.new(); e.index = idx; e.position = p; e.relative = rel; get_viewport().push_input(e, true)
func tap(id: String) -> void:
	var h: Hud = main.hud; var q := h.w(id); if q.is_empty(): ck("düymə yoxdur: "+id, false); return
	touch(q.r.get_center(), true); await fr(1); touch(q.r.get_center(), false); await fr(1)
func click(t: String, root: Node) -> bool:       # menyu düyməsi: mətnə görə tapılır, real siçan klikləri
	for b in root.find_children("*", "Button", true, false):
		if b.text == t and b.is_visible_in_tree():
			var sc: Node = b.get_parent(); while sc and not sc is ScrollContainer: sc = sc.get_parent()
			if sc: sc.ensure_control_visible(b); await fr(2)
			var p: Vector2 = b.get_global_rect().get_center(); for d in [true, false]: var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = d; e.position = p; e.global_position = p; get_viewport().push_input(e, true); await fr(1)
			return true
	return false
func _process(_d: float) -> void:
	if Time.get_ticks_msec() > 85000: print("VAXT BİTDİ"); bad.append("vaxt"); _end()
func _ready() -> void:
	get_window().size = Vector2i(1600, 720); Cfg.d.quality = "low"; Cfg.d.adaptive = false; Cfg.d.turb = false; Cfg.compose(); Game.plan.merge({ac="a320", from="UBBB", to="UBBG", pos="stand", wx="sunny", hour=13.0, rwy=0}, true)
	main = load("res://main.tscn").instantiate(); add_child(main); await fr(3)
	for p in Menu.PAGES: var c: bool = await click(Tr.t(p), main.menu.nav); ck("menyu "+p, c and main.menu.page == p)
	main.menu.show_page("play"); await fr(); ck("hava seçimi", await click(Tr.t("rain"), main.menu.body) and Game.plan.wx == "rain"); await fr(); await click(Tr.t("sunny"), main.menu.body)
	main.menu.show_page("graphics"); await fr(); for q in ["high", "ultra", "medium", "low"]: Cfg.set_quality(q); await fr(1); ck("profil "+q, Cfg.d.quality == q)
	ck("start düyməsi", await click(Tr.t("start"), main.menu)); var g := 0
	while not is_instance_valid(main.hud) and g < 3000: await fr(1); g += 1
	ck("səhnə yükləndi", is_instance_valid(main.hud)); if not is_instance_valid(main.hud): return _end()
	var s: Sim = main.sim; var fm := s.fm; var h: Hud = main.hud; await fr(10); print("yükləmə kadrı: ", g)
	ck("soyuq start", fm.eng_state[0] == 0); await tap("eng"); await fr(5); ck("mühərrik start", fm.eng_state[0] == 1 and fm.eng_state[1] == 1); await fr(30*45); ck("mühərrik işləyir N2=%.2f" % fm.n2[0], fm.engines_running())
	for i in 2: await tap("fl_dn"); 
	ck("flap +", fm.flap_idx == 2); await tap("fl_up"); ck("flap -", fm.flap_idx == 1)
	await tap("gear"); ck("yerdə şassi bloklu", fm.gear_down)
	await tap("park"); ck("park", not fm.parking); await tap("park")
	await tap("spoiler"); ck("spoyler FULL", fm.spoiler > .5); await tap("spoiler"); ck("spoyler ARM", fm.spoiler_armed); await tap("spoiler"); ck("spoyler 0", not fm.spoiler_armed and fm.spoiler < .1)
	await tap("reverse"); ck("revers", fm.reverse); await tap("reverse"); ck("revers bağlı", not fm.reverse)
	var q := h.w("brake"); touch(q.r.get_center(), true); await fr(3); ck("əyləc basılı", fm.brake > .9); touch(q.r.get_center(), false); await fr(2); ck("əyləc buraxılıb", fm.brake < .1)
	for i in 3: var o := s.wiper; await tap("wiper"); ck("təmizləyən", s.wiper == (o+1) % 4)
	await tap("lights"); for l in [["nav_l", "nav"], ["beacon", "beacon"], ["strobe", "strobe"], ["land", "land"], ["dome", "dome"]]: var o: bool = s.L[l[1]]; await tap(l[0]); ck("işıq "+l[1], s.L[l[1]] != o)
	await tap("lights"); var nr := s.nd_range; await tap("nd_r"); ck("ND diapazon", s.nd_range != nr)
	for i in 8: var o := s.cam_mode; await tap("cam"); await fr(2); ck("kamera %d" % s.cam_mode, s.cam_mode == (o+1) % 8 and s.cam.global_position.is_finite())
	# kabin kamerası həqiqətən kabinin içindədir
	s.set_cam(0); await fr(3); var e: Vector3 = s.view.global_transform.affine_inverse()*s.cam.global_position; var ck_ := Vector3(s.info.cockpit[0], s.info.cockpit[1], s.info.cockpit[2]); ck("kamera kabin içində (%.2f m)" % e.distance_to(ck_), e.distance_to(ck_) < 1.2 and s.cock.visible)
	# çoxtoxunuş: qaz + çubuq + kamera eyni vaxtda
	var th: Rect2 = h.w("throttle").r; var jr: Rect2 = h.w("joy").r; touch(Vector2(th.get_center().x, th.end.y-26), true, 0); touch(jr.get_center(), true, 1); touch(Vector2(800, 300), true, 2); move(Vector2(th.get_center().x, th.position.y+26), Vector2(0, -200), 0); move(jr.get_center()+Vector2(60, 40), Vector2(60, 40), 1); move(Vector2(840, 310), Vector2(40, 10), 2); await fr(3)
	ck("qaz 100%%", fm.throttle > .97); ck("çubuq", fm.in_roll > .1 and fm.in_pitch > .05); ck("baxış", s.look.length() > .02); for i in 3: touch(Vector2.ZERO, false, i)
	await fr(20); ck("çubuq mərkəzə qayıtdı", absf(fm.in_roll) < .02); fm.throttle = 0
	var rr: Rect2 = h.w("rudder").r; touch(rr.get_center()+Vector2(80, 0), true); await fr(15); ck("sükan", fm.in_yaw > .2); touch(Vector2.ZERO, false)
	await tap("map"); ck("xəritə", h.map.visible); var pm := h.map.ppm; await tap("map+"); ck("xəritə zoom", h.map.ppm > pm); await tap("mapx"); ck("xəritə bağlandı", not h.map.visible)
	await tap("radio"); await fr(3); ck("radio pəncərəsi", is_instance_valid(main.over) and s.paused); await click("TWR 119.200", main.over); await fr(3); ck("Bakı qülləsi tutuldu", s.radio.current() == ["UBBB", "TWR"]); await click(Tr.t("req"), main.over); await fr(3); ck("qüllə cavabı", s.radio.last.contains("UBBB") and s.radio.last.contains(Airport.ends(s.airports["UBBB"])[int(s.plan.rwy)].n)); print("  ", s.radio.last)
	await click("ATIS 126.800", main.over); await fr(3); ck("ATIS", s.radio.last.contains("ATIS")); print("  ", s.radio.last); await click(Tr.t("resume"), main.over); await fr(3); ck("radio bağlandı", not s.paused)
	await tap("wx"); await fr(3); ck("hava pəncərəsi", is_instance_valid(main.over)); ck("yağış seçildi", await click(Tr.t("rain"), main.over) and s.wx.id == "rain"); await fr(3); await click(Tr.t("resume"), main.over); await fr(3); ck("davam", not s.paused)
	# havada: AP paneli
	fm.place_air(fm.px-30000, fm.pz, 2500, 270, 230); fm.throttle = .6; await fr(5); await tap("ap"); await tap("ap_on"); await fr(3); ck("AP qoşuldu", s.ap.on and s.ap.athr)
	for k in ["spd", "alt", "hdg", "vs"]: var b := [s.ap.sel_spd, s.ap.sel_alt, s.ap.sel_hdg, s.ap.sel_vs]; await tap(k+"+"); ck("AP "+k+"+", b != [s.ap.sel_spd, s.ap.sel_alt, s.ap.sel_hdg, s.ap.sel_vs]); b = [s.ap.sel_spd, s.ap.sel_alt, s.ap.sel_hdg, s.ap.sel_vs]; await tap(k+"-"); ck("AP "+k+"-", b != [s.ap.sel_spd, s.ap.sel_alt, s.ap.sel_hdg, s.ap.sel_vs])
	await tap("nav"); ck("NAV", s.ap.lat == "NAV"); await tap("m_hdg"); ck("HDG", s.ap.lat == "HDG"); await tap("appr"); ck("APPR", s.ap.appr_armed); await tap("athr"); ck("A/THR", not s.ap.athr); await tap("ap_on"); ck("AP ayrıldı", not s.ap.on)
	var gd := fm.gear_down; await tap("gear"); ck("şassi hərəkəti", fm.gear_down != gd)
	await tap("pause"); await fr(3); ck("fasilə", s.paused and is_instance_valid(main.over)); var a0 := fm.px; await fr(20); ck("fasilədə donur", fm.px == a0); main._back(); await fr(3); ck("geri düyməsi", not s.paused)
	fm._crash("reason_hard"); await fr(60); ck("qəza pəncərəsi", is_instance_valid(main.over)); ck("menyuya qayıdış", await click(Tr.t("menu"), main.over)); await fr(5); ck("menyu", is_instance_valid(main.menu)); _end()
func _end() -> void: print("E2E ok=%d fail=%d %s" % [n_ok, bad.size(), bad]); get_tree().quit(1 if bad.size() else 0)
