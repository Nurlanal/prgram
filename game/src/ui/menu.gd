class_name Menu
extends Control
## Əsas menyu: solda bölmələr, sağda məzmun, arxada fırlanan real 3D təyyarə.
signal start
const PAGES := ["play", "free", "airport", "aircraft", "weather", "graphics", "flight", "sound", "logbook", "help", "about"]
var page := "play"; var nav := VBoxContainer.new(); var body := VBoxContainer.new(); var scroll := ScrollContainer.new(); var side: PanelContainer; var main: PanelContainer; var foot: Label; var go: Button
var stage: SubViewport; var stage_box: SubViewportContainer; var pivot := Node3D.new(); var model: Node3D; var _t := 0.0; var pick_from := true; var apt := "UBBB"; var mv: MapView

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); _stage(); var m := MarginContainer.new(); m.set_anchors_and_offsets_preset(PRESET_FULL_RECT); add_child(m); var ins := _safe()
	for k in 4: m.add_theme_constant_override(["margin_left", "margin_top", "margin_right", "margin_bottom"][k], 18+ins[k])
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 14); m.add_child(h)
	side = UI.panel(14); side.custom_minimum_size.x = 300; h.add_child(side); var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 5); side.add_child(v)
	v.add_child(UI.label(Tr.t("title"), 44, UI.TXT, 800)); var sb := UI.label(Tr.t("sub"), 13, UI.GOLD, 600); v.add_child(sb)
	var ns := ScrollContainer.new(); ns.size_flags_vertical = SIZE_EXPAND_FILL; ns.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; v.add_child(ns); nav.size_flags_horizontal = SIZE_EXPAND_FILL; nav.add_theme_constant_override("separation", 4); ns.add_child(nav)
	foot = UI.label("", 15, UI.DIM, 500); foot.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(foot); go = UI.btn(Tr.t("start"), func(): _start(), 24, true); go.custom_minimum_size.y = 64; v.add_child(go)
	main = UI.panel(18); main.size_flags_horizontal = SIZE_EXPAND_FILL; h.add_child(main); main.add_child(scroll); scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; body.size_flags_horizontal = SIZE_EXPAND_FILL; body.size_flags_vertical = SIZE_EXPAND_FILL; body.add_theme_constant_override("separation", 10); scroll.add_child(body)
	var gap := Control.new(); gap.size_flags_horizontal = SIZE_EXPAND_FILL; main.size_flags_stretch_ratio = 2.1; h.add_child(gap); show_page(page)
func _safe() -> Array:
	if not OS.has_feature("mobile"): return [0, 0, 0, 0]
	var a := DisplayServer.get_display_safe_area(); var s := DisplayServer.window_get_size(); var k: float = get_viewport_rect().size.x/maxf(s.x, 1); return [int(a.position.x*k), int(a.position.y*k), int((s.x-a.end.x)*k), int((s.y-a.end.y)*k)]
func _start() -> void: Cfg.d.last = Game.plan.duplicate(); Cfg.save(); start.emit()

# ---------- arxa fon: angar meydançasında təyyarə
func _stage() -> void:
	stage_box = SubViewportContainer.new(); stage_box.set_anchors_and_offsets_preset(PRESET_FULL_RECT); stage_box.stretch = true; stage_box.mouse_filter = MOUSE_FILTER_IGNORE; add_child(stage_box); stage = SubViewport.new(); stage.own_world_3d = true; stage.msaa_3d = Viewport.MSAA_2X; stage_box.add_child(stage)
	var we := WorldEnvironment.new(); var e := Environment.new(); var sm := ProceduralSkyMaterial.new(); sm.sky_top_color = Color(.03, .09, .20); sm.sky_horizon_color = Color(.62, .50, .46); sm.ground_horizon_color = Color(.35, .22, .18); sm.ground_bottom_color = Color(.02, .03, .05); sm.sun_angle_max = 8; var sk := Sky.new(); sk.sky_material = sm; e.background_mode = Environment.BG_SKY; e.sky = sk; e.tonemap_mode = Environment.TONE_MAPPER_ACES; e.ambient_light_energy = .8; e.glow_enabled = true; e.glow_intensity = .4; e.fog_enabled = true; e.fog_light_color = Color(.42, .36, .36); e.fog_density = .0016; we.environment = e; stage.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-16, 62, 0); sun.light_color = Color(1, .70, .45); sun.light_energy = 1.3; sun.shadow_enabled = true; sun.directional_shadow_max_distance = 160; stage.add_child(sun); var fl := DirectionalLight3D.new(); fl.rotation_degrees = Vector3(-30, -35, 0); fl.light_color = Color(.5, .7, 1); fl.light_energy = .35; stage.add_child(fl)
	var g := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(900, 900); g.mesh = pm; var mt := StandardMaterial3D.new(); mt.albedo_texture = load("res://assets/tex/concrete.webp"); mt.uv1_scale = Vector3(60, 60, 60); mt.albedo_color = Color(.45, .47, .5); mt.roughness = .42; g.material_override = mt; stage.add_child(g); stage.add_child(pivot); var c := Camera3D.new(); c.position = Vector3(-6, 5.0, 46); c.fov = 40; c.look_at_from_position(c.position, Vector3(-16.5, 3.4, 0)); stage.add_child(c); _model()
func _model() -> void:
	if model: model.queue_free()
	model = AircraftView.make_static(Game.plan.ac); var i := AircraftView.info_of(Game.plan.ac); pivot.add_child(model); model.position.y = i.dims.ground if i.dims.ground > 0 else -i.dims.ground; var k: float = 27.0/i.dims.L; pivot.scale = Vector3.ONE*k
func _process(dt: float) -> void: _t += dt; pivot.rotation.y = 2.2+_t*.10

# ---------- səhifələr
func show_page(p: String) -> void:
	page = p; for c in nav.get_children(): nav.remove_child(c); c.queue_free()
	for k in PAGES: var b := UI.btn(Tr.t(k), show_page.bind(k), 18, k == page); b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.custom_minimum_size.y = 44; nav.add_child(b)
	mv = null; for c in body.get_children(): body.remove_child(c); c.queue_free()
	scroll.scroll_vertical = 0; body.add_child(UI.label(Tr.t(p), 30, UI.TXT, 750)); call("_p_"+p); _foot()
	main.self_modulate = Color(1, 1, 1, .55 if p == "aircraft" else 1.0)
func re() -> void: var s := scroll.scroll_vertical; show_page(page); await get_tree().process_frame; scroll.scroll_vertical = s
func city(k: String) -> String: return Game.airports[k].city if Game.airports.has(k) else Tr.t("none")
func _foot() -> void: var p: Dictionary = Game.plan; foot.text = "%s\n%s %s → %s\n%s, %02d:%02d" % [Specs.D[p.ac].name, city(p.from), Airport.ends(Game.airports[p.from])[mini(p.rwy, Airport.ends(Game.airports[p.from]).size()-1)].n, city(p.to), Tr.t(p.wx), int(p.hour), int(fposmod(p.hour, 1)*60)]
func row(t: String, c: Control) -> void: var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 12); var l := UI.label(t, 19, UI.DIM); l.custom_minimum_size.x = 250; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; h.add_child(l); c.size_flags_horizontal = SIZE_EXPAND_FILL; h.add_child(c); body.add_child(h)
func note(t: String, sz := 16, c := UI.DIM) -> Label: var l := UI.label(t, sz, c); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; body.add_child(l); return l
func grid(n: int) -> GridContainer: var g := GridContainer.new(); g.columns = n; g.size_flags_horizontal = SIZE_EXPAND_FILL; g.add_theme_constant_override("h_separation", 10); g.add_theme_constant_override("v_separation", 10); body.add_child(g); return g
func setp(k: String, v: Variant) -> void:
	Game.plan[k] = v
	if k == "from": Game.plan.rwy = 0
	if k == "to": Game.plan.rwy_to = -1
	if k == "ac": _model()
	re()

func _train(k: String) -> void: Game.plan.merge({ac="a320", from="UBBB", to="UBBQ", rwy=0, rwy_to=-1, wx="sunny", hour=13.0, pos="rwy" if k == "take" else "final"}, true); Game.tut = k; _start()
func _p_play() -> void:
	var th := HBoxContainer.new(); th.add_theme_constant_override("separation", 10); body.add_child(th)
	for q in [["take", Tr.t("tut_take")], ["land", Tr.t("tut_land")]]: var b := UI.btn(q[1], _train.bind(q[0]), 20, q[0] == "take" and not Cfg.d.tut); b.size_flags_horizontal = SIZE_EXPAND_FILL; b.custom_minimum_size.y = 58; th.add_child(b)
	note(Tr.t("routes"), 18); var g := grid(2); var P: Dictionary = Game.plan
	for r in Game.ROUTES:
		var km := Game.dist_km(r[0], r[1]); var b := UI.btn("%s  →  %s      %d km  ·  ~%d min" % [city(r[0]), city(r[1]), int(km), int(km/11.5+9)], func(): P.from = r[0]; P.to = r[1]; P.rwy = 0; P.rwy_to = -1; re(), 19, P.from == r[0] and P.to == r[1]); b.size_flags_horizontal = SIZE_EXPAND_FILL; b.custom_minimum_size.y = 58; g.add_child(b)
	row(Tr.t("position"), UI.seg([["rwy", Tr.t("pos_rwy")], ["stand", Tr.t("pos_stand")], ["final", Tr.t("pos_final")]], P.pos, func(v): setp("pos", v)))
	row(Tr.t("aircraft"), UI.seg(Specs.ORDER.map(func(k): return [k, Specs.D[k].name.split(" ")[1]]), P.ac, func(v): setp("ac", v)))
	row(Tr.t("weather"), UI.seg(Weather.ORDER.map(func(k): return [k, Tr.t(k)]), P.wx, func(v): setp("wx", v), 16)); _times()
func _times() -> void: row(Tr.t("time"), UI.seg(Weather.TIMES.keys().map(func(k): return [Weather.TIMES[k], Tr.t(k)]), Game.plan.hour, func(v): setp("hour", v), 16))
func _p_free() -> void:
	var P: Dictionary = Game.plan; note(Tr.t("map_hint")); mv = MapView.new(); mv.custom_minimum_size.y = 330; mv.sel_from = P.from; mv.sel_to = P.to; body.add_child(mv); mv.c = Vector2(-15000, -5000); mv.ppm = .00078*1.05
	mv.pick = func(k): pick_from = not pick_from; setp("to" if pick_from else "from", k)
	row(Tr.t("from"), UI.seg(Game.ORDER.map(func(k): return [k, city(k)]), P.from, func(v): setp("from", v), 16)); row(Tr.t("to"), UI.seg([["", Tr.t("none")]]+Game.ORDER.map(func(k): return [k, city(k)]), P.to, func(v): setp("to", v), 16)); _rwys()
	row(Tr.t("position"), UI.seg([["rwy", Tr.t("pos_rwy")], ["stand", Tr.t("pos_stand")], ["final", Tr.t("pos_final")]], P.pos, func(v): setp("pos", v)))
	row(Tr.t("fuel"), UI.slider(P.fuel*100, 10, 100, 5, func(v): P.fuel = v/100))
func _rwys() -> void:
	var P: Dictionary = Game.plan; var o := []; var E := Airport.ends(Game.airports[P.from]); for i in E.size(): o.append([i, E[i].n])
	row(Tr.t("runway"), UI.seg(o, P.rwy, func(v): setp("rwy", v)))
	if P.to == "": return
	var o2 := [[-1, Tr.t("auto_rwy")]]; var E2 := Airport.ends(Game.airports[P.to])
	for i in E2.size(): o2.append([i, E2[i].n])
	row(Tr.t("landing_rwy"), UI.seg(o2, P.rwy_to, func(v): setp("rwy_to", v)))
func _p_airport() -> void:
	body.add_child(UI.seg(Game.ORDER.map(func(k): return [k, "%s  %s" % [k, city(k)]]), apt, func(v): apt = v; re(), 16)); var A: Dictionary = Game.airports[apt]
	note(A.name, 24, UI.TXT); note(Tr.t("st_"+A.status), 18, UI.GREEN if A.status == "active" else UI.GOLD)
	note("%s: %.5f° N, %.5f° E     %s: %d m (%d ft)     ICAO %s  ·  IATA %s" % [Tr.t("coord"), A.lat, A.lon, Tr.t("elev"), int(A.plane[0]), int(A.plane[0]/.3048), A.icao, A.iata])
	for r in A.runways: note("%s %s/%s:  %d × %d m" % [Tr.t("runway"), r.na, r.nb, int(r.len), int(r.w)], 19, UI.TXT)
	if A.approx.size() > 0: note(Tr.t("approx")+": "+", ".join(A.approx.map(func(q): return Tr.t("o_"+q))))
	mv = MapView.new(); mv.custom_minimum_size.y = 250; mv.sim = null; mv.sel_from = apt; body.add_child(mv); mv.c = Vector2(A.c[0], -A.c[1]); mv.ppm = .0032
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 10); h.add_child(UI.btn(Tr.t("from")+": "+A.city, func(): setp("from", apt), 19, Game.plan.from == apt)); h.add_child(UI.btn(Tr.t("to")+": "+A.city, func(): setp("to", apt), 19, Game.plan.to == apt)); body.add_child(h)
func _p_aircraft() -> void:
	body.add_child(UI.seg(Specs.ORDER.map(func(k): return [k, Specs.D[k].name]), Game.plan.ac, func(v): setp("ac", v), 20)); var s: Dictionary = Specs.D[Game.plan.ac]; var g := grid(3)
	for q in [[Tr.t("span"), "%.1f m" % s.span], [Tr.t("mtow"), "%.1f t" % (s.mtow/1000)], [Tr.t("engine"), s.engine], [Tr.t("cruise"), "M %.2f" % s.crz], [Tr.t("ceil"), "%d ft" % int(s.ceil)], [Tr.t("fuel"), "%.1f t" % (s.fuel/1000)], ["VMO", "%d kt" % int(s.vmo)], [Tr.t("thrust"), "2 × %d kN" % int(s.thrust/1000)], [Tr.t("pax"), str(s.pax)]]:
		var p := UI.panel(10); p.size_flags_horizontal = SIZE_EXPAND_FILL; var v := VBoxContainer.new(); v.add_child(UI.label(q[0], 14, UI.DIM)); v.add_child(UI.label(q[1], 21, UI.TXT, 700)); p.add_child(v); g.add_child(p)
func _p_weather() -> void:
	var P: Dictionary = Game.plan; body.add_child(UI.seg(Weather.ORDER.map(func(k): return [k, Tr.t(k)]), P.wx, func(v): setp("wx", v), 19)); var w: Dictionary = Weather.PRE[P.wx]
	note("%s: %d kt     QNH 1013     VIS %.1f km     CLD %d ft" % [Tr.t("wind_w"), int(w.wind/.5144), w.vis/1000, int(w.base/.3048)], 18, UI.TXT); note(Tr.t("same_wind")); _times()
	row("%s  %02d:%02d" % [Tr.t("time"), int(P.hour), int(fposmod(P.hour, 1)*60)], UI.slider(P.hour, 0, 23.75, .25, func(v): P.hour = v; _foot())); row(Tr.t("intensity"), UI.slider(P.intensity, .2, 1.4, .1, func(v): P.intensity = v))
func tog(k: String, t: String) -> void: row(t, UI.seg([[true, Tr.t("on")], [false, Tr.t("off")]], Cfg.d[k], func(v): Cfg.put(k, v); re()))
func gset(k: String, opts: Array) -> void: row(Tr.t("g_"+k), UI.seg(opts, Cfg.g[k], func(v): Cfg.set_g(k, v); re(), 16))
func _p_graphics() -> void:
	var lv := func(a: Array) -> Array:
		var o := [];
		for i in a.size(): o.append([a[i], Tr.t(["low", "medium", "high", "ultra"][i])])
		return o
	row(Tr.t("quality"), UI.seg(["low", "medium", "high", "ultra"].map(func(q): return [q, Tr.t(q)]), Cfg.d.quality if Cfg.d.gfx.is_empty() else "", func(v): Cfg.set_quality(v); re())); tog("adaptive", Tr.t("adaptive")); gset("tex", lv.call([0, 1, 2, 3])); gset("shadow", [[0, Tr.t("off")], [1, Tr.t("medium")], [2, Tr.t("high")], [3, Tr.t("ultra")]]); gset("refl", lv.call([0, 1, 2, 3])); gset("fog", lv.call([0, 1, 2, 3])); gset("cloud", lv.call([9, 16, 26, 42])); gset("rain", lv.call([1, 2, 3])); gset("view", lv.call([1.05, 1.35, 1.7, 2.2])); gset("aa", [[0, Tr.t("off")], [1, "FXAA"], [2, "SMAA"]])
	for k in ["bloom", "mblur", "rays", "dof"]: gset(k, [[true, Tr.t("on")], [false, Tr.t("off")]])
	gset("scale", [[.5, "50%"], [.62, "62%"], [.75, "75%"], [.88, "88%"], [1.0, "100%"]])
	row(Tr.t("renderer"), UI.seg([["mobile", Tr.t("r_mobile")], ["forward_plus", Tr.t("r_plus")]], Cfg.d.renderer, func(v): Cfg.set_renderer(v); re(), 16)); note(Tr.t("restart"))
func _p_flight() -> void:
	tog("assist", Tr.t("assist")); tog("turb", Tr.t("turb")); tog("fail", Tr.t("fail")); note(Tr.t("fail_desc")); tog("tilt", Tr.t("tilt")); tog("hud", Tr.t("hud_hints")); row(Tr.t("sens"), UI.slider(Cfg.d.sens, .5, 1.3, .1, func(v): Cfg.put("sens", v)))
	row(Tr.t("lang"), UI.seg([["az", "Azərbaycan"], ["en", "English"], ["ru", "Русский"]], Cfg.d.lang, func(v): Tr.set_lang(v); get_tree().reload_current_scene()))
func _p_sound() -> void:
	for k in ["vol", "vol_eng", "vol_env", "vol_alert"]: row(Tr.t(k), UI.slider(Cfg.d[k]*100, 0, 100, 5, func(v): Cfg.put(k, v/100)))
func _p_logbook() -> void:
	if Cfg.d.log.is_empty(): note(Tr.t("empty"), 19); return
	for e in Cfg.d.log: note("%s   %s   %s → %s %s   %s %d ft/min   %s %d/100   %s" % [e.get("date", ""), Specs.D[e.ac].name, e.from, e.get("icao", "—"), e.get("rwy", ""), Tr.t("td_rate"), int(e.v), Tr.t("score"), int(e.score), Tr.t(e.wx)], 17, UI.TXT)
func _rich(t: String) -> void:
	var r := RichTextLabel.new(); r.bbcode_enabled = true; r.fit_content = true; r.scroll_active = false; r.mouse_filter = MOUSE_FILTER_PASS; r.add_theme_font_override("normal_font", UI.font(480)); r.add_theme_font_override("bold_font", UI.font(750)); r.add_theme_font_size_override("normal_font_size", 19); r.add_theme_font_size_override("bold_font_size", 19); r.add_theme_color_override("default_color", UI.TXT); r.add_theme_constant_override("line_separation", 6); r.text = t; r.size_flags_horizontal = SIZE_EXPAND_FILL; body.add_child(r)
func _p_help() -> void: _rich(Tr.t("help_text"))
func _p_about() -> void: _rich(Tr.t("about_text")+FileAccess.get_file_as_string("res://data/credits.txt"))
