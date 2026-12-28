class_name Hud
extends Control
## Uçuş HUD-u + çoxtoxunuşlu idarə. Bütün vidjetlər bir _draw-da çəkilir, toxunuşlar indekslə tutulur.
signal pause_pressed
signal menu_radio
signal menu_wx
signal train_land
var sim: Sim; var W: Array = []; var cap := {}; var cam_t := {}; var show_ap := false; var show_map := false; var show_lt := false; var thr := 0.0; var joy := Vector2.ZERO; var map: MapView; var rep := {}; var F: Font; var FB: Font; var t := 0.0; var toast := ""; var toast_t := 0.0; var fps := 0; var brake_on := false; var minimal := false; var tut: Tutorial
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = UI.font(500); FB = UI.font(700); map = MapView.new(); map.sim = sim; map.follow = true; map.ppm = .0035; map.visible = false; add_child(map); resized.connect(layout); layout()
	sim.fm.gear_moved.connect(func(d): note(Tr.t("gear")+(" ▼" if d else " ▲"))); sim.ap.missed.connect(func(): note(Tr.t("t_miss"))); sim.ap.disengaged.connect(func(_r): sim.au.say("apd", 1)); sim.ap.disengaged.connect(func(_r): note("AP "+Tr.t("off")))
func note(s: String) -> void: toast = s; toast_t = 2.2
func _add(id: String, r: Rect2, kind := "b", rpt := false) -> void: W.append({id=id, r=r, k=kind, rpt=rpt})
func safe() -> Rect2:
	var a := DisplayServer.get_display_safe_area(); var s := DisplayServer.window_get_size(); if s.x <= 0 or a.size.x <= 0 or not OS.has_feature("mobile"): return Rect2(Vector2.ZERO, size)
	var k := size.x/s.x; return Rect2(Vector2(a.position)*k, Vector2(a.size)*k).intersection(Rect2(Vector2.ZERO, size))
func layout() -> void:
	W.clear(); var s := safe().grow(-14); var x0 := s.position.x; var y0 := s.position.y; var x1 := s.end.x; var y1 := s.end.y; var b := 66.0
	_add("throttle", Rect2(x0, y1-330, 74, 330), "thr"); _add("joy", Rect2(x1-232, y1-232, 232, 232), "joy"); _add("rudder", Rect2(x0+92, y1-62, 270, 62), "rud")
	# sol sütun
	_add("eng", Rect2(x0+92, y1-330, 96, b)); _add("reverse", Rect2(x0+92, y1-256, 96, b)); _add("spoiler", Rect2(x0+92, y1-182, 96, b)); _add("brake", Rect2(x0+198, y1-182, 96, b), "hold"); _add("park", Rect2(x0+198, y1-256, 96, b))
	# sağ sütun
	_add("gear", Rect2(x1-96, y1-318, 96, 72)); _add("fl_up", Rect2(x1-232, y1-318, 62, 72)); _add("fl_dn", Rect2(x1-164, y1-318, 62, 72))
	# yuxarı sağ
	var i := 0
	for n in ["pause", "map", "cam", "lights", "wiper", "wx", "ap", "radio"]: _add(n, Rect2(x1-68-i*76, y0, 68, 56)); i += 1
	if show_ap:
		var ax := x1-7*76+2; var ay := y0+68; _add("panel", Rect2(ax-8, ay-6, 7*76, 188), "panel"); var cw := 128.0; var j := 0
		for n in ["spd", "alt", "hdg", "vs"]: _add(n+"-", Rect2(ax+j*cw, ay+30, 58, 54), "b", true); _add(n+"+", Rect2(ax+j*cw+62, ay+30, 58, 54), "b", true); j += 1
		j = 0; for n in ["ap_on", "athr", "nav", "m_hdg", "appr"]: _add(n, Rect2(ax+j*102.5, ay+96, 98, 58)); j += 1
	if show_lt: var lx := x1-68-3*76.0-90; var j := 0; for n in ["nav_l", "beacon", "strobe", "land", "dome"]: _add(n, Rect2(lx+j*82-80, y0+66, 78, 54)); j += 1
	if show_map: var r := Rect2(x0+310, y0+124, minf(size.x-760, 760), y1-y0-150); map.position = r.position; map.size = r.size; _add("mapx", Rect2(r.end.x-64, r.position.y+8, 56, 50)); _add("map+", Rect2(r.end.x-64, r.end.y-126, 56, 54)); _add("map-", Rect2(r.end.x-64, r.end.y-64, 56, 54))
	if sim.cam_mode in [0, 1]: _add("nd_r", Rect2(x0+198, y1-330, 96, b))
	if tut and tut.active: tut._build(); _add("tut_card", tut.card, "panel"); for q in tut.buttons(): _add(q[0], q[1])
	map.visible = show_map; queue_redraw()
func w(id: String) -> Dictionary:
	for q in W: if q.id == id: return q
	return {}
func _hit(p: Vector2) -> Dictionary:
	for i in range(W.size()-1, -1, -1): if W[i].r.has_point(p): return W[i]
	return {}
func handle(e: InputEvent) -> bool:
	if e is InputEventScreenTouch:
		if e.pressed:
			var q := _hit(e.position)
			if q.is_empty():
				if show_map and Rect2(map.position, map.size).has_point(e.position): return false
				cam_t[e.index] = e.position; return true
			cap[e.index] = q; _down(q, e.position, true); return true
		if cam_t.has(e.index): cam_t.erase(e.index); return true
		if cap.has(e.index): var q: Dictionary = cap[e.index]; cap.erase(e.index); _up(q); return true
	elif e is InputEventScreenDrag:
		if cap.has(e.index): _down(cap[e.index], e.position, false); return true
		if cam_t.has(e.index):
			if cam_t.size() >= 2: var ks := cam_t.keys(); var o: Vector2 = cam_t[ks[1] if ks[0] == e.index else ks[0]]; var a: float = cam_t[e.index].distance_to(o); sim.pinch(a/maxf(e.position.distance_to(o), 1)); 
			else: sim.drag(e.relative)
			cam_t[e.index] = e.position; return true
	elif e is InputEventMouseButton and e.pressed and not show_map: if e.button_index == MOUSE_BUTTON_WHEEL_UP: sim.pinch(.9) 
	elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN: sim.pinch(1.1)
	return false
func _up(q: Dictionary) -> void:
	match q.k:
		"joy": joy = Vector2.ZERO; sim.stick = joy
		"rud": sim.rud_in = 0
		"hold": brake_on = false; sim.brake_in = 0
	rep.erase(q.id)
func _down(q: Dictionary, p: Vector2, first: bool) -> void:
	var r: Rect2 = q.r; var fm := sim.fm; var ap := sim.ap
	match q.k:
		"thr":
			var v := clampf(1.0-(p.y-r.position.y-26)/(r.size.y-52), 0, 1); fm.throttle = 0.0 if v < .03 else (1.0 if v > .97 else v)
			if first == false and ap.athr: ap.athr = false; note("A/THR "+Tr.t("off"))
		"joy": joy = ((p-r.get_center())/(r.size.x*.40)).limit_length(1.0); sim.stick = joy
		"rud": sim.rud_in = clampf((p.x-r.get_center().x)/(r.size.x*.42), -1, 1)
		"hold": brake_on = true; sim.brake_in = 1.0
		"b":
			if not first: return
			Input.vibrate_handheld(12); sim.au.one("click", -12); _act(q.id); if q.rpt: rep[q.id] = .45
func _act(id: String) -> void:
	if id.begins_with("tut_"): tut.press(id); return
	var fm := sim.fm; var ap := sim.ap; var L := sim.L
	match id:
		"pause": pause_pressed.emit()
		"map": show_map = not show_map; map.follow = true; map.ppm = .06 if fm.on_ground else .0035; layout()
		"mapx": show_map = false; layout()
		"map+": map.zoom(1.6)
		"map-": map.zoom(.62)
		"cam": sim.set_cam(sim.cam_mode+1); note(Tr.t("cam%d" % sim.cam_mode)); layout()
		"lights": show_lt = not show_lt; show_ap = false; layout()
		"wx": menu_wx.emit()
		"radio": menu_radio.emit()
		"ap": show_ap = not show_ap; show_lt = false; layout()
		"wiper": sim.wiper = (sim.wiper+1) % 4; note(Tr.t("wiper")+": "+["0", "1", "2", Tr.t("auto")][sim.wiper])
		"nav_l": L.nav = not L.nav
		"beacon", "strobe", "land", "dome": L[id] = not L[id]
		"eng":
			if fm.eng_state[0] in [0, 3]: fm.start_engine(0); fm.start_engine(1); L.beacon = true; note(Tr.t("eng")+": "+Tr.t("eng_on"))
			elif fm.on_ground and fm.gs < 2 or fm.eng_state[0] == 1: fm.stop_engine(0); fm.stop_engine(1); note(Tr.t("eng")+": "+Tr.t("eng_off"))
			else: note(Tr.t("eng_off")+": GS < 2 kt")
		"reverse":
			if not fm.on_ground: return
			fm.reverse = not fm.reverse; ap.athr = ap.athr and not fm.reverse; note(Tr.t("reverse")+": "+Tr.t("on" if fm.reverse else "off"))
		"spoiler": 
			if fm.spoiler_armed: fm.spoiler_armed = false; fm.autobrake = false; fm.spoiler = 0.0; note(Tr.t("spoiler")+": 0")
			elif fm.spoiler > .5: fm.spoiler = 0.0; fm.spoiler_armed = true; fm.autobrake = true; note(Tr.t("spoiler")+": ARM + AUTO BRK")
			else: fm.spoiler = 1.0; note(Tr.t("spoiler")+": FULL")
		"park": fm.parking = not fm.parking; note(Tr.t("park")+": "+Tr.t("on" if fm.parking else "off"))
		"gear": fm.toggle_gear()
		"fl_up": fm.set_flaps(fm.flap_idx-1); note(Tr.t("flaps")+" "+fm.s.fname[fm.flap_idx])
		"fl_dn": 
			if fm.flap_idx < 4 and fm.cas/.5144 > fm.s.flaps[fm.flap_idx+1][4]: note("VFE %d kt" % int(fm.s.flaps[fm.flap_idx+1][4]))
			else: fm.set_flaps(fm.flap_idx+1); note(Tr.t("flaps")+" "+fm.s.fname[fm.flap_idx])
		"nd_r": sim.nd_range = {10.0: 20.0, 20.0: 40.0, 40.0: 80.0, 80.0: 160.0, 160.0: 10.0}[sim.nd_range]; note("ND %d NM" % int(sim.nd_range))
		"ap_on":
			if ap.on: ap.engage(false); sim.au.one("apoff"); sim.au.say("apd", 1)
			else: ap.engage(true); ap.athr = ap.on; ap._thr_i = fm.throttle; if not ap.on: note("AP: "+Tr.t("t_rotate"))
		"athr": ap.athr = not ap.athr; ap._thr_i = fm.throttle
		"nav":
			if ap.route.size() < 2: return
			# zolaq ötürülübsə yaxınlaşma başlanğıcına qayıdır
			if ap.leg >= ap.route.size()-1 or (ap.leg >= ap.route.size()-2 and ap.ils_dev()[0] < 5000): ap.leg = maxi(ap.route.size()-3, 1); ap.appr_armed = false
			ap.lat = "NAV"; ap.leg = clampi(ap.leg, 1, ap.route.size()-1); if ap.vert == "GS": ap.vert = "ALT"
		"m_hdg": ap.lat = "HDG"; ap.sel_hdg = fm.hdg_grid(); ap.appr_armed = false; if ap.vert == "GS": ap.vert = "ALT"; ap.sel_alt = snappedf(fm.alt_ft(), 100)
		"appr": ap.appr_armed = not ap.appr_armed; if not ap.appr_armed and ap.lat == "LOC": ap.lat = "HDG"; ap.sel_hdg = fm.track_grid(); ap.vert = "ALT"; ap.sel_alt = snappedf(fm.alt_ft(), 100)
		"spd-", "spd+": ap.sel_spd = clampf(ap.sel_spd+(5 if id.ends_with("+") else -5), 100, fm.s.vmo)
		"alt-", "alt+": ap.sel_alt = clampf(snappedf(ap.sel_alt, 500)+(500 if id.ends_with("+") else -500), 500, fm.s.ceil); ap.vert = "ALT" if ap.vert != "GS" else "GS"
		"hdg-", "hdg+": ap.lat = "HDG"; ap.sel_hdg = fposmod(ap.sel_hdg+(5 if id.ends_with("+") else -5), 360)
		"vs-", "vs+": 
			if ap.vert != "VS": ap.sel_vs = snappedf(fm.vs_fpm(), 100); ap.vert = "VS"
			ap.sel_vs = clampf(ap.sel_vs+(200 if id.ends_with("+") else -200), -4000, 4000)
func _process(dt: float) -> void:
	if not is_instance_valid(sim): return
	t += dt; toast_t -= dt; for k in rep.keys(): rep[k] -= dt; if rep[k] <= 0: rep[k] = .11; _act(k)
	if not sim.paused: _keys(dt)
	if tut and tut.active: tut.tick(dt)
	queue_redraw()
func _keys(dt: float) -> void:
	if Input.is_physical_key_pressed(KEY_PAGEUP): sim.fm.throttle = minf(sim.fm.throttle+dt*.4, 1)
	if Input.is_physical_key_pressed(KEY_PAGEDOWN): sim.fm.throttle = maxf(sim.fm.throttle-dt*.4, 0)
func key(e: InputEventKey) -> void:
	if not e.pressed or e.echo: return
	var m := {KEY_E: "eng", KEY_G: "gear", KEY_F: "fl_dn", KEY_R: "fl_up", KEY_C: "cam", KEY_M: "map", KEY_P: "park", KEY_Z: "ap_on", KEY_X: "appr", KEY_V: "wiper", KEY_L: "land", KEY_T: "reverse", KEY_Y: "spoiler", KEY_ESCAPE: "pause"}; if m.has(e.physical_keycode): _act(m[e.physical_keycode])
# ---------- çəkim
func _tx(p: Vector2, s: String, z: int, c := UI.TXT, f: Font = null, al := 0) -> void: f = FB if f == null else f; var wd := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, z).x; draw_string(f, Vector2(p.x-(wd/2 if al == 0 else (wd if al == 1 else 0.0)), p.y+z*.35), s, HORIZONTAL_ALIGNMENT_LEFT, -1, z, c)
var _sb := {}
func _bx(r: Rect2, c: Color, bc: Color, rd := 11) -> void:
	var k := c.to_rgba32()*31+bc.to_rgba32()+rd; if not _sb.has(k): _sb[k] = UI.box(c, rd, bc, 1)
	draw_style_box(_sb[k], r)
func _b(q: Dictionary, s: String, on := false, sub := "", warn := false) -> void:
	var r: Rect2 = q.r; var pr := cap.values().has(q); _bx(r, Color(.05, .55, .60, .55) if on else Color(.02, .07, .12, .62 if not pr else .9), UI.RED if warn else (UI.TEAL if on or pr else UI.LINE)); var z := 17; while FB.get_string_size(s, 0, -1, z).x > r.size.x-8 and z > 10: z -= 1
	_tx(r.get_center()-Vector2(0, 9 if sub != "" else 0), s, z); if sub != "": _tx(r.get_center()+Vector2(0, 13), sub, 15, UI.GOLD if not warn else UI.RED, F)
func _draw() -> void:
	if not is_instance_valid(sim): return
	var fm := sim.fm; var ap := sim.ap; var s := safe().grow(-14); _readouts(fm, s)
	for q in W:
		var r: Rect2 = q.r
		match q.id:
			"throttle":
				_bx(r, Color(.02, .07, .12, .62), UI.LINE); var h := r.size.y-52; for i in 5: draw_line(Vector2(r.position.x+8, r.position.y+26+h*i/4), Vector2(r.position.x+20, r.position.y+26+h*i/4), UI.DIM, 2)
				var y := r.position.y+26+h*(1-fm.throttle); draw_rect(Rect2(r.position.x+r.size.x/2-4, y, 8, r.end.y-26-y), UI.TEAL if not fm.reverse else UI.GOLD); _bx(Rect2(r.position.x+7, y-19, r.size.x-14, 38), Color(.86, .90, .92), UI.TEAL, 8); _tx(Vector2(r.get_center().x, y), "%d" % int(round(fm.throttle*100)), 19, UI.BG)
			"joy":
				var c := r.get_center(); draw_circle(c, r.size.x*.49, Color(.02, .07, .12, .42)); draw_arc(c, r.size.x*.49, 0, TAU, 60, UI.LINE, 2, true); draw_arc(c, r.size.x*.22, 0, TAU, 40, Color(UI.LINE, .18), 1, true); var k := c+(joy if joy != Vector2.ZERO else Vector2(fm.in_roll, fm.in_pitch)*.8)*r.size.x*.34; draw_circle(k, 38, Color(.05, .55, .60, .75) if joy != Vector2.ZERO else Color(.10, .22, .30, .85)); draw_arc(k, 38, 0, TAU, 36, UI.TEAL, 2, true)
			"rudder": _bx(r, Color(.02, .07, .12, .55), UI.LINE, 30); _tx(r.get_center(), Tr.t("rudder"), 15, Color(UI.DIM, .7)); draw_circle(Vector2(r.get_center().x+fm.in_yaw*r.size.x*.42, r.get_center().y), 25, Color(.05, .55, .60, .8))
			"panel": _bx(r, Color(.016, .055, .10, .90), UI.LINE, 14); var x := r.position.x+8; for a in [[Tr.t("spd"), "%d" % int(ap.sel_spd)], [Tr.t("alt"), "%d" % int(ap.sel_alt)], [Tr.t("hdg"), "%03d°" % (int(round(sim.to_mag(ap.sel_hdg))) % 360)], [Tr.t("vs"), "%+d" % int(ap.sel_vs) if ap.vert == "VS" else "—"]]: _tx(Vector2(x+2, r.position.y+20), a[0], 14, UI.DIM, F, 2); _tx(Vector2(x+118, r.position.y+20), a[1], 20, UI.GOLD, FB, 1); x += 128
			"eng": var st: int = fm.eng_state[0]; _b(q, Tr.t("eng"), st == 2, [Tr.t("eng_on"), "%d%%" % int(fm.n2[0]*100), Tr.t("on"), "…"][st], st == 0)
			"reverse": _b(q, Tr.t("reverse"), fm.reverse)
			"spoiler": _b(q, Tr.t("spoiler"), fm.spoiler > .1 or fm.spoiler_armed, "ARM" if fm.spoiler_armed else ("FULL" if fm.spoiler > .5 else "0"))
			"brake": _b(q, Tr.t("brake"), fm.brake > .1)
			"park": _b(q, Tr.t("park"), false, Tr.t("on" if fm.parking else "off"), fm.parking)
			"gear": var dn := fm.gear_pos > .98; var up := fm.gear_pos < .02; _b(q, Tr.t("gear"), dn, "▼▼▼" if dn else ("▲" if up else "···"), not dn and not up)
			"fl_up": _b(q, Tr.t("flaps"), false, "−")
			"fl_dn": _b(q, Tr.t("flaps"), false, "+  "+fm.s.fname[fm.flap_idx])
			"pause": _b(q, "II")
			"map": _b(q, Tr.t("map"), show_map)
			"cam": _b(q, Tr.t("view"), false, "%d/8" % (sim.cam_mode+1))
			"lights": _b(q, Tr.t("lights"), show_lt)
			"wiper": _b(q, Tr.t("wiper"), sim.wiper in [1, 2], ["0", "1", "2", Tr.t("auto")][sim.wiper])
			"wx": _b(q, Tr.t("wx"))
			"radio": _b(q, Tr.t("radio"), sim.radio.cleared != "", "%.3f" % sim.radio.com)
			"ap": _b(q, Tr.t("ap"), ap.on, (ap.lat+"/"+ap.vert) if ap.on else Tr.t("off"))
			"nav_l": _b(q, "NAV", sim.L.nav)
			"beacon", "strobe", "land", "dome": _b(q, {"beacon": "BEACON", "strobe": "STROBE", "land": "LAND", "dome": Tr.t("dome")}[q.id], sim.L[q.id])
			"ap_on": _b(q, "AP", ap.on); 
			"athr": _b(q, Tr.t("athr"), ap.athr)
			"nav": _b(q, Tr.t("nav"), ap.on and ap.lat == "NAV", "" if ap.route.size() > 1 else Tr.t("none"))
			"m_hdg": _b(q, Tr.t("hdg"), ap.on and ap.lat == "HDG")
			"appr": _b(q, Tr.t("appr"), ap.appr_armed, ap.vert if ap.vert in ["GS", "FLARE", "ROLL"] else ("LOC" if ap.lat == "LOC" else ""))
			"nd_r": _b(q, "ND", false, "%d NM" % int(sim.nd_range))
			"mapx": _b(q, "✕")
			"map+", "map-": _b(q, "+" if q.id == "map+" else "−")
			"tut_card": tut.draw()
			"tut_x", "tut_next", "tut_do", "tut_land": _b(q, tut.label(q.id), q.id in ["tut_next", "tut_land"] or tut.auto and q.id == "tut_do")
			_: if q.id.ends_with("+") or q.id.ends_with("-"): _b(q, "+" if q.id.ends_with("+") else "−")
	var ty := size.y*(.30 if not (tut and tut.active) else .52)
	if toast_t > 0 and toast != "": var a := clampf(toast_t*2, 0, 1); var tw := FB.get_string_size(toast, 0, -1, 24).x+48; _bx(Rect2(size.x/2-tw/2, ty, tw, 50), Color(.02, .07, .12, .8), UI.TEAL, 25); _tx(Vector2(size.x/2, ty+25), toast, 24, Color(UI.TXT, a))
	var h := _hint(); if h != "" and toast_t <= 0: var tw := F.get_string_size(h, 0, -1, 20).x+44; _bx(Rect2(size.x/2-tw/2-60, size.y-58-(size.y-s.end.y), tw, 44), Color(.02, .07, .12, .72), UI.GOLD, 22); _tx(Vector2(size.x/2-60, size.y-36-(size.y-s.end.y)), h, 20, UI.TXT, F)
	if sim.cam_mode >= 5 or sim.cam_mode == 4: _ils(fm, ap)
func _readouts(fm: FlightModel, s: Rect2) -> void:
	var g := Geo.inv(fm.px, -fm.pz); var d := sim.dest(); var x := s.position.x; var y := s.position.y; var over: bool = fm.cas/.5144 > fm.s.vmo
	var big := [[Tr.t("spd"), "%d" % int(fm.cas/.5144), "kt", over or fm.stall], [Tr.t("alt"), "%d" % int(fm.alt_ft()), "ft", false], [Tr.t("hdg"), "%03d°" % (int(round(sim.hdg_mag())) % 360), "", false], [Tr.t("vs"), "%+d" % int(snappedf(fm.vs_fpm(), 10)), "ft/m", fm.vs_fpm() < -2500 and fm.agl < 800]]
	for b in big: _bx(Rect2(x, y, 124, 58), Color(.02, .07, .12, .62), UI.RED if b[3] else UI.LINE); _tx(Vector2(x+10, y+14), b[0], 13, UI.DIM, F, 2); _tx(Vector2(x+116, y+14), b[2], 12, UI.DIM, F, 1); _tx(Vector2(x+62, y+39), b[1], 27, UI.RED if b[3] else UI.TXT); x += 130
	x = s.position.x; y += 64; _bx(Rect2(x, y, 514, 50), Color(.02, .07, .12, .55), UI.LINE); var c := [["N1", "%d|%d%%" % [int(fm.n1[0]*100), int(fm.n1[1]*100)]], [Tr.t("flaps"), fm.s.fname[fm.flap_idx]], [Tr.t("gear"), "▼" if fm.gear_pos > .98 else ("▲" if fm.gear_pos < .02 else "···")], [Tr.t("fuel"), "%.1f t" % (fm.fuel/1000)], [d.icao if not d.is_empty() else Tr.t("distance"), "%.0f km" % ((Vector2(d.x-fm.px, d.z-fm.pz).length() if not d.is_empty() else fm.dist)/1000)], ["GPS", "%.3f %.3f" % g]]; var ws := [84, 74, 62, 78, 86, 124]; var i := 0
	for q in c: _tx(Vector2(x+ws[i]/2.0+3, y+14), q[0], 11, UI.DIM, F); _tx(Vector2(x+ws[i]/2.0+3, y+34), q[1], 16 if i < 5 else 14, UI.TXT); x += ws[i]; i += 1
func _ils(fm: FlightModel, ap: Autopilot) -> void:
	if not ap.appr_armed or fm.on_ground or tut and tut.active: return
	var v := ap.ils_dev(); if v[0] < 0 or v[0] > 40000: return
	var c := Vector2(size.x/2, 150); _bx(Rect2(c-Vector2(110, 26), Vector2(220, 52)), Color(.02, .07, .12, .6), UI.LINE); var lx := clampf(-v[1]/maxf(v[0]+3000, 500)/.044, -1, 1); draw_line(c-Vector2(90, 0), c+Vector2(90, 0), UI.DIM, 1); draw_line(c-Vector2(0, 8), c+Vector2(0, 8), UI.DIM, 2); draw_circle(c+Vector2(lx*88, 0), 7, Color(1, .4, 1)); _tx(c+Vector2(0, 17), "ILS %.1f km   GS %+d m" % [v[0]/1000, int(v[2])], 13, UI.DIM, F)
func _hint() -> String:
	if not Cfg.d.hud or tut and tut.active: return ""
	var fm := sim.fm; var ap := sim.ap; if sim.td.has("v"): return ""
	if fm.on_ground:
		if fm.eng_state[0] == 0: return Tr.t("t_engine")
		if fm.eng_state[0] == 1: return "N2 %d%%  →  62%%" % int(fm.n2[0]*100)
		if fm.flap_idx == 0: return Tr.t("t_flaps") % fm.s.fname[fm.s.to_flap]
		if fm.parking: return Tr.t("t_park")
		if sim.plan.pos == "stand" and fm.gs < 20 and fm.dist < 6000 and not sim._near_rwy(): return Tr.t("t_taxi")
		if fm.cas/.5144 > fm.vr_kt(): return Tr.t("t_rotate")
		return Tr.t("t_thrust")+"  ·  VR %d" % int(fm.vr_kt())
	if fm.gear_down and fm.vs_fpm() > 300 and fm.agl > 30: return Tr.t("t_gear")
	if not ap.on and fm.agl > 150 and fm.time < 400 and fm.vs_fpm() > 0: return Tr.t("t_ap")
	var D := sim.dest()
	if ap.on and ap.vert == "ALT" and ap.floor_ft > ap.sel_alt+100: return Tr.t("t_msa") % int(ap.floor_ft)
	if ap.on and not D.is_empty() and not ap.ils.is_empty() and ap.vert != "GS":       # alçalma nöqtəsi (3 NM / 1000 ft qaydası)
		var tgt: float = snappedf(ap.ils.h/.3048+3000, 500); var dd := Vector2(D.x-fm.px, D.z-fm.pz).length()
		if ap.sel_alt > tgt+200 and dd < (fm.alt_ft()-tgt)*5.8+50000: return Tr.t("t_desc") % int(tgt)
	if ap.on and not ap.appr_armed and ap.route.size() > 3 and ap.leg >= ap.route.size()-2: return Tr.t("t_appr")
	var v := ap.ils_dev(); if ap.appr_armed and v[0] > 0 and v[0] < 18000 and (not fm.gear_down or fm.flap_idx < 4): return Tr.t("t_land") % int(fm.vref_kt())
	return ""
