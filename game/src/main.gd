extends Node
## Səhnə idarəsi: menyu ↔ uçuş, fasilə, hesabat, ekran sonrası effektlər, Android "geri" düyməsi.
var menu: Menu; var sim: Sim; var hud: Hud; var ui := CanvasLayer.new(); var over: Control; var post_l := CanvasLayer.new(); var post := ColorRect.new(); var pm := ShaderMaterial.new(); var prev := Basis.IDENTITY; var load_l: Control; var bar: ProgressBar
func _ready() -> void:
	get_tree().quit_on_go_back = false; post_l.layer = 1; add_child(post_l); post.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); post.mouse_filter = Control.MOUSE_FILTER_IGNORE; pm.shader = load("res://shaders/post.gdshader"); post.material = pm; post_l.add_child(post); post.visible = false; ui.layer = 5; add_child(ui); to_menu()
func to_menu() -> void:
	if Game.tut == "land": Game.plan.pos = "rwy"
	Game.tut = ""; _clear(); menu = Menu.new(); ui.add_child(menu); menu.start.connect(fly)
func _clear() -> void:
	for n in [menu, hud, over, load_l]: if is_instance_valid(n): n.queue_free()
	if is_instance_valid(sim): sim.queue_free()
	menu = null; hud = null; over = null; load_l = null; sim = null; post.visible = false; get_viewport().scaling_3d_scale = 1.0
func fly() -> void:
	_clear(); GfxGuard.boot(); load_l = _loading(); ui.add_child(load_l); await get_tree().process_frame; await get_tree().process_frame
	sim = Sim.new(); add_child(sim); move_child(sim, 0); sim.event.connect(_event); sim.ready_to_fly.connect(_ready_fly)
func _ready_fly() -> void:
	if is_instance_valid(load_l): load_l.queue_free(); load_l = null
	sim.add_child(GfxGuard.new(sim)); hud = Hud.new(); hud.sim = sim; ui.add_child(hud); hud.pause_pressed.connect(pause); hud.menu_wx.connect(weather); hud.menu_radio.connect(radio); hud.train_land.connect(func(): Game.tut = "land"; Game.plan.pos = "final"; Game.plan.wx = "sunny"; fly())
	if Game.tut == "" and not Cfg.d.tut and Game.plan.pos == "rwy": Game.tut = "take"      # ilk uçuş
	if Game.tut != "" and Game.plan.pos == ("rwy" if Game.tut == "take" else "final"): hud.tut = Tutorial.new(hud, Game.tut); hud.layout()
func _loading() -> Control:
	var c := ColorRect.new(); c.color = UI.BG; c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); var cc := CenterContainer.new(); cc.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); c.add_child(cc); var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 14); cc.add_child(v); var p: Dictionary = Game.plan
	var t := UI.label("%s  →  %s" % [Game.airports[p.from].city, Game.airports[p.to].city if Game.airports.has(p.to) else "…"], 40, UI.TXT, 800); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t); var s := UI.label(Tr.t("loading"), 20, UI.DIM); s.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(s)
	bar = ProgressBar.new(); bar.custom_minimum_size = Vector2(520, 10); bar.show_percentage = false; bar.max_value = 1; bar.add_theme_stylebox_override("background", UI.box(Color(.1, .2, .28), 5)); bar.add_theme_stylebox_override("fill", UI.box(UI.TEAL, 5)); v.add_child(bar); return c
# ---------- üst pəncərələr
func _overlay(w := 560.0) -> VBoxContainer:
	if is_instance_valid(over): over.queue_free()
	var c := ColorRect.new(); c.color = Color(.01, .03, .06, .55); c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); var cc := CenterContainer.new(); cc.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); c.add_child(cc); var p := UI.panel(24); p.custom_minimum_size.x = w; cc.add_child(p); var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 10); p.add_child(v); over = c; ui.add_child(c); return v
func close() -> void:
	if is_instance_valid(over): over.queue_free()
	over = null; if sim: sim.paused = false
func pause() -> void:
	if not sim or sim.loading: return
	sim.paused = true; sim.au.stop_all(); var v := _overlay(); v.add_child(UI.label(Tr.t("paused"), 34, UI.TXT, 800)); v.add_child(UI.btn(Tr.t("resume"), close, 24, true)); v.add_child(UI.btn(Tr.t("restart_f"), fly))
	v.add_child(UI.label(Tr.t("quality"), 17, UI.DIM)); v.add_child(UI.seg(["low", "medium", "high", "ultra"].map(func(q): return [q, Tr.t(q)]), Cfg.d.quality, func(q): Cfg.set_quality(q); pause())); v.add_child(UI.label(Tr.t("vol"), 17, UI.DIM)); v.add_child(UI.slider(Cfg.d.vol*100, 0, 100, 5, func(x): Cfg.put("vol", x/100))); v.add_child(UI.btn(Tr.t("menu"), to_menu))
func weather() -> void:
	var v := _overlay(860); sim.paused = true; v.add_child(UI.label(Tr.t("weather_time"), 30, UI.TXT, 800)); v.add_child(UI.seg(Weather.ORDER.map(func(k): return [k, Tr.t(k)]), sim.wx.id, func(k): sim.change_weather(k); weather(), 19)); v.add_child(UI.label(Tr.t("time")+"  %02d:%02d" % [int(sim.wx.hour), int(fposmod(sim.wx.hour, 1)*60)], 17, UI.DIM)); v.add_child(UI.seg(Weather.TIMES.keys().map(func(k): return [k, Tr.t(k)]), "", func(k): sim.wx.hour = Weather.TIMES[k]; weather(), 18))
	v.add_child(UI.label(Tr.t("intensity"), 17, UI.DIM)); v.add_child(UI.slider(sim.wx.intensity, .2, 1.4, .1, func(x): sim.wx.intensity = x)); v.add_child(UI.btn(Tr.t("resume"), close, 24, true))
func radio() -> void:
	var v := _overlay(900); sim.paused = true; var r := sim.radio; v.add_child(UI.label("%s   COM1  %.3f MHz" % [Tr.t("radio"), r.com], 30, UI.TXT, 800)); var none := []
	for ic in Game.ORDER:
		if not r.stations.has(ic): none.append(Game.airports[ic].city); continue
		v.add_child(UI.label("%s  ·  %d NM  ·  %s" % [Game.airports[ic].city, int(r.dist_nm(ic)), Tr.t("in_range" if r.heard(ic) else "out_range")], 17, UI.GREEN if r.heard(ic) else UI.DIM))
		v.add_child(UI.seg(r.stations[ic].map(func(s): return ["%s/%s" % [s[1], s[0]], "%s %.3f" % [s[0], s[1]]]), "", func(k): r.tune(float(k.get_slice("/", 0))); radio(), 17))
	var n := UI.label(Tr.t("no_freq")+": "+", ".join(none), 15, UI.DIM); n.autowrap_mode = TextServer.AUTOWRAP_WORD; v.add_child(n)
	var m := UI.label(r.last if r.last != "" else Tr.t("radio_hint"), 21, UI.GOLD, 650); m.autowrap_mode = TextServer.AUTOWRAP_WORD; m.custom_minimum_size.y = 58; v.add_child(m)
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 10); v.add_child(h); for b in [UI.btn(Tr.t("req"), func(): r.request(); radio(), 21), UI.btn(Tr.t("resume"), close, 21, true)]: b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(b)
func _event(kind: String, d: Dictionary) -> void:
	await get_tree().create_timer(1.2 if kind == "crash" else .6).timeout
	if not is_instance_valid(sim): return
	sim.paused = true; sim.au.stop_all(); var v := _overlay(620)
	if kind == "crash": v.add_child(UI.label(Tr.t("crash"), 40, UI.RED, 800)); v.add_child(UI.label(Tr.t(d.reason)+"  ·  %d kt, %d ft/min" % [int(sim.last_kt), int(sim.last_vs)], 20, UI.DIM))
	else:
		v.add_child(UI.label("%s  %s %s" % [Tr.t("landed"), d.get("icao", "—"), d.get("rwy", "")], 34, UI.TXT, 800)); v.add_child(UI.label("%s: %d / 100" % [Tr.t("score"), int(d.score)], 30, UI.GREEN if d.score >= 70 else (UI.GOLD if d.score >= 40 else UI.RED), 750)); var rs := [[Tr.t("td_rate"), "%d ft/min" % int(d.v)], [Tr.t("spd"), "%d kt" % int(d.cas)]]
		if d.has("al"): rs += [[Tr.t("dist_thr"), "%d m" % int(d.al)], [Tr.t("off_c"), "%.1f m" % absf(d.lt)]]
		rs += [[Tr.t("distance"), "%.0f km" % (d.dist/1000)], [Tr.t("duration"), "%d:%02d" % [int(d.time)/60, int(d.time) % 60]]]
		for r in rs: var h := HBoxContainer.new(); var a := UI.label(r[0], 20, UI.DIM); a.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(a); h.add_child(UI.label(r[1], 21, UI.TXT, 700)); v.add_child(h)
		v.add_child(UI.btn(Tr.t("continue"), close, 22, true))
	v.add_child(UI.btn(Tr.t("restart_f"), fly)); v.add_child(UI.btn(Tr.t("menu"), to_menu))
# ---------- giriş
func _input(e: InputEvent) -> void:
	if not is_instance_valid(hud) or is_instance_valid(over): return
	if e is InputEventKey: hud.key(e)
	elif hud.handle(e): get_viewport().set_input_as_handled()
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_GO_BACK_REQUEST: _back()
	elif w == NOTIFICATION_APPLICATION_PAUSED and is_instance_valid(sim) and not is_instance_valid(over): pause()
func _back() -> void:
	if is_instance_valid(over): if sim and not sim.fm.broken: close()
	elif is_instance_valid(sim): pause()
	elif menu and menu.page != "play": menu.show_page("play")
	else: get_tree().quit()
# ---------- ekran sonrası
func _process(dt: float) -> void:
	if not is_instance_valid(sim): return
	if sim.loading: if is_instance_valid(bar): bar.value = maxf(bar.value, sim.load_p)
	var g: Dictionary = Cfg.g; var cam := sim.cam; var ext := sim.cam_mode >= 5; var mb: bool = g.mblur and ext and not sim.paused; var ry := 0.0; var sp := Vector2(.5, .5)
	if g.rays and sim.wx.sun_dir.y > .0 and not sim.loading:
		var f := -cam.global_basis.z; var dt_ := f.dot(sim.wx.sun_dir); if dt_ > .35: sp = cam.unproject_position(cam.global_position+sim.wx.sun_dir*1000)/get_viewport().get_visible_rect().size; ry = smoothstep(.35, .8, dt_)*clampf(1.0-sim.wx.cur.cov*1.1, 0, 1)*(.45+.55*clampf(1-sim.wx.sun_elev/25, 0, 1))
	var r := cam.global_basis.inverse()*prev; prev = cam.global_basis; var k := clampf(.012/maxf(dt, .001), 0, 1); var vel := Vector2(r.z.x, -r.z.y)*k*.9
	post.visible = not sim.loading and GfxGuard.is_on("post") and (g.bloom or mb or ry > .01); pm.set_shader_parameter("blur", mb and (vel.length() > .0015 or sim.fm.gs > 40)); pm.set_shader_parameter("vel", vel.limit_length(.035)); pm.set_shader_parameter("zoom", clampf(sim.fm.gs/250, 0, 1)*.02*clampf(1-sim.fm.agl/400, 0, 1) if sim.cam_mode == 6 else 0.0); pm.set_shader_parameter("sun", sp); pm.set_shader_parameter("rays", ry if ry > .01 else 0.0); pm.set_shader_parameter("ray_col", sim.wx.sun.light_color)
