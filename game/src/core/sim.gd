class_name Sim
extends Node3D
## Uçuş səhnəsi: bütün sistemləri birləşdirir, üzən başlanğıc, kameralar, idarə girişləri.
signal ready_to_fly
signal event(kind: String, data: Dictionary)
var radio: RadioCom; var fm: FlightModel; var ap := Autopilot.new(); var wx: Weather; var store: TileStore; var terr: Terrain; var cells: Cells; var marks: Landmarks; var view: AircraftView; var disp: Displays; var au: SimAudio; var cam := Camera3D.new(); var cock: Node3D; var cabin: Node3D; var info: Dictionary; var cinfo: Dictionary
var airports: Dictionary; var places: Array; var plan: Dictionary; var apt_nodes := {}; var ox := 0.0; var oz := 0.0
var cam_mode := 0; var look := Vector2.ZERO; var orbit := Vector2(2.6, .16); var zoom := 1.0; var chase_q := Quaternion.IDENTITY; var shake := Vector3.ZERO
var L := {nav=true, strobe=false, beacon=false, land=false, dome=false}; var wiper := 0      # 0 bağlı 1 yavaş 2 sürətli 3 avto
var nd_range := 40.0; var power := true; var running := false; var paused := false; var loading := true; var stick := Vector2.ZERO; var rud_in := 0.0; var brake_in := 0.0; var hd := {pitch=0.0, roll=0.0, yaw=0.0}
var glass: Array = []; var wp_a := 0.0; var wp_dir := 0.0; var wp_wait := 0.0; var wp_t := 99.0; var light_base: ShaderMaterial; var cparts := {}; var crest := {}; var dome := OmniLight3D.new(); var _t := 0.0; var _slow := 0.0; var td := {}; var env_probe: ReflectionProbe; var shell_m := {}; var lod_t := 0.0; var min_load := 0; var bump_t := 0.0; var fps_acc := 0.0; var fps_n := 0; var auto_scale := 1.0

func _ready() -> void:
	airports = Game.airports; places = Game.places; plan = Game.plan
	store = TileStore.new(); store.open_all(); wx = Weather.new(); add_child(wx); wx.q = Cfg.g; wx.setup()
	terr = Terrain.new(); add_child(terr); terr.setup(store, {detail=load("res://assets/tex/detail.webp"), waves=load("res://assets/tex/waves_n.webp"), cnoise=wx.cloud3d})
	cells = Cells.new(); add_child(cells); cells.airport_zone = in_airport; cells.setup(store); marks = Landmarks.new(); add_child(marks); marks.setup(store); light_base = Cells._mat("light", {glow="glow"})
	view = AircraftView.new(); add_child(view); view.setup(plan.ac); info = view.info; fm = FlightModel.new(); fm.setup(plan.ac, info); fm.ground_fn = ground; fm.assist = Cfg.d.assist; ap.fm = fm; au = SimAudio.new(); add_child(au)
	fm.touchdown.connect(_on_td); fm.crashed.connect(_on_crash); fm.gear_moved.connect(func(_d): au.one("gear", -3)); fm.flaps_moved.connect(func(_i): au.one("flaps", -8)); ap.disengaged.connect(func(_r): au.one("apoff"); ap.athr = false); wx.thunder.connect(func(d): get_tree().create_timer(d).timeout.connect(func(): au.one("thunder", -2-d*2, randf_range(.8, 1.1))))
	add_child(cam); cam.near = .06; cam.far = 200000; cam.make_current(); radio = RadioCom.new(self); disp = Displays.new(); add_child(disp); disp.setup(self); _cockpit(); apply_quality(); Cfg.changed.connect(apply_quality); place_from_plan()
# ---------- köməkçi
func hdg_mag() -> float: return to_mag(fm.hdg_grid())
func to_mag(g: float) -> float: return fposmod(g+Geo.convergence(fm.px, -fm.pz)-Geo.MAGVAR, 360.0)
func from_mag(m: float) -> float: return fposmod(m-Geo.convergence(fm.px, -fm.pz)+Geo.MAGVAR, 360.0)
func ascii(s: String) -> String:
	for q in [["ə", "a"], ["Ə", "A"], ["ğ", "g"], ["Ğ", "G"], ["ş", "s"], ["Ş", "S"], ["ı", "i"], ["İ", "I"], ["ç", "c"], ["Ç", "C"], ["ö", "o"], ["Ö", "O"], ["ü", "u"], ["Ü", "U"]]: s = s.replace(q[0], q[1])
	return s
func dest() -> Dictionary:
	if plan.to == "" or not airports.has(plan.to): return {}
	return {icao=plan.to, x=airports[plan.to].c[0], z=-airports[plan.to].c[1]}
var _zones := {}
func in_airport(x: float, y: float) -> bool:
	for k in airports:
		var A: Dictionary = airports[k]
		if absf(x-A.c[0]) > 4500 or absf(y-A.c[1]) > 4500: continue
		for r in A.runways:
			var a := Vector2(r.a[0], r.a[1]); var b := Vector2(r.b[0], r.b[1]); if Geometry2D.get_closest_point_to_segment(Vector2(x, y), a, b).distance_to(Vector2(x, y)) < 260: return true
		for t in A.taxi: for i in range(1, t.p.size()): if Geometry2D.get_closest_point_to_segment(Vector2(x, y), Vector2(t.p[i-1][0], t.p[i-1][1]), Vector2(t.p[i][0], t.p[i][1])).distance_to(Vector2(x, y)) < 70: return true
		for s in A.stands: if Vector2(s[0]-x, s[1]-y).length() < 130: return true
	return false
## fizika üçün yer: zolaq/perron yaxınlığında dəqiq müstəvi, qalan yerdə relyef
var _ga := ""; var _gx := 1e12; var _gz := 1e12; var _on_apt := false
func ground(x: float, z: float) -> float:
	if absf(x-_gx)+absf(z-_gz) > 25.0: _gx = x; _gz = z; _on_apt = in_airport(x, -z); _ga = "" if not _on_apt else _near(x, -z)
	if _on_apt: var A: Dictionary = airports[_ga]; return A.plane[0]+A.plane[1]*(x-A.c[0])+A.plane[2]*(-z-A.c[1])
	return store.height(x, -z)
func _near(x: float, y: float) -> String:
	var b := ""; var m := 1e12
	for k in airports: var q := Vector2(airports[k].c[0]-x, airports[k].c[1]-y).length(); if q < m: m = q; b = k
	return b
# ---------- yerləşdirmə
func place_from_plan() -> void:
	td = {}; running = false; loading = true; min_load = 0; var A: Dictionary = airports[plan.from]; wx.elev_base = A.plane[0]; wx.hour = plan.hour; wx.intensity = plan.intensity; wx.set_weather(plan.wx, true); fm.fuel = fm.s.fuel*plan.fuel; fm.payload = minf(fm.payload, fm.s.mtow-fm.s.oew-fm.fuel)
	var E := Airport.ends(A); var r: Dictionary = E[clampi(plan.rwy, 0, E.size()-1)]
	if plan.wx == "crosswind": wx.wind_dir = r.crs+88.0
	else: wx.wind_dir = r.crs+randf_range(-22, 22)
	var c := deg_to_rad(r.crs); var cold: bool = plan.pos == "stand" and A.stands.size() > 0
	for i in 2: fm.eng_state[i] = 0 if cold else 2; fm.n1[i] = 0.0 if cold else .21; fm.n2[i] = 0.0 if cold else .62; fm.egt[i] = 15.0 if cold else 450.0
	fm.gear_down = true; fm.gear_pos = 1.0; fm.throttle = 0; fm.reverse = false; fm.spoiler = 0; fm.spoiler_armed = false; fm.parking = true; fm.flap_idx = 0 if cold else fm.s.to_flap; fm.flap_pos = fm.flap_idx; ap.on = false; ap.athr = false; ap.appr_armed = false; ap.lat = "NAV"; ap.vert = "ALT"; ap.sel_spd = 250; ap.sel_hdg = r.crs; ap.sel_alt = _cruise()
	if cold: var s: Array = A.stands[0]; fm.place(s[0], -s[1], s[2], ground(s[0], -s[1]))
	elif plan.pos == "final":
		var d := 15000.0; fm.place_air(r.x-sin(c)*d, r.z+cos(c)*d, r.h+15+d*tan(deg_to_rad(3.0))-60, r.crs, fm.vstall_kt(2)*1.45); fm.set_flaps(2); fm.flap_pos = 2; fm.throttle = .42; ap._thr_i = .4; ap.set_ils(r.x, r.z, r.h, r.crs); ap.appr_armed = true; ap.sel_alt = snappedf(fm.alt_ft(), 100); ap.sel_spd = 160; ap.lat = "HDG"; ap.athr = true; ap.engage(true); ap.sel_hdg = r.crs; fm.spoiler_armed = true; fm.autobrake = true
	else: fm.place(r.x+sin(c)*70, r.z-cos(c)*70, r.crs, ground(r.x+sin(c)*70, r.z-cos(c)*70))
	L.beacon = not cold; L.strobe = not cold; L.land = not cold; power = true; L.dome = false; wiper = 3; build_route(); _shift(true)
func _cruise() -> float: return snappedf(clampf(Game.dist_km(plan.from, plan.to)*110, 9000, 35000), 1000) if airports.has(plan.to) and plan.to != plan.from else 10000.0
## Yolun qarşısındakı ən hündür relyef + ehtiyat → avtopilot bundan aşağı enmir
func _floor() -> void:
	var near := ap.lat == "LOC"; var look := 9000.0 if near else 24000.0; var side := 800.0 if near else 2200.0; var margin := 230.0 if near else 480.0
	var p := Vector2(fm.px, fm.pz); var hd_ := deg_to_rad(fm.track_grid()); var u := Vector2(sin(hd_), -cos(hd_)); var i := ap.leg; var m := -100.0; var d := 0.0; var on_route: bool = ap.lat == "NAV" and i < ap.route.size()
	if on_route: u = (Vector2(ap.route[i][0], ap.route[i][1])-p).normalized()
	while d <= look:
		var n := Vector2(-u.y, u.x)
		for k in [-1.0, 0.0, 1.0]: var q: Vector2 = p+n*side*k; m = maxf(m, store.height(q.x, -q.y, 6))
		if on_route and i < ap.route.size() and p.distance_to(Vector2(ap.route[i][0], ap.route[i][1])) < 1300.0:
			i += 1; if i < ap.route.size(): u = (Vector2(ap.route[i][0], ap.route[i][1])-p).normalized()
		p += u*1000.0; d += 1000.0
	ap.floor_ft = (m+margin)/.3048 if fm.agl > 100 else -1000.0
## 3° qlissadanın relyefdən ən az hündürlüyü (m); mənfi — dağ kəsir
func gs_clear(T: Dictionary) -> float:
	var c := deg_to_rad(T.crs); var m := 1e9
	for d in range(1500, 27001, 500): m = minf(m, T.h+15+d*.0524-store.height(T.x-sin(c)*d, -(T.z+cos(c)*d)))
	return m
## ILS-ə giriş nöqtəsi ətrafında (9 km) təhlükəsiz hündürlük qlissadadan yuxarıdırsa, giriş çətindir
func _if_blocked(T: Dictionary) -> bool:
	var c := deg_to_rad(T.crs); var x: float = T.x-sin(c)*29000; var z: float = T.z+cos(c)*29000; var m := 0.0
	for i in range(-6, 7):
		for j in range(-6, 7): m = maxf(m, store.height(x+i*1500, -(z+j*1500), 6))
	return m+480 > T.h+27000*.0524+100
func _best_landing(E: Array) -> int:
	var b := 0; var v := 1e9
	for i in E.size():
		var q: float = absf(Autopilot.adiff(E[i].crs, wx.wind_dir))-E[i].len*.004+(500.0 if gs_clear(E[i]) < 50.0 else 0.0)+(300.0 if _if_blocked(E[i]) else 0.0)
		if q < v: v = q; b = i
	return b
func _route_max(a: Dictionary, b: Dictionary) -> float:
	var m := 0.0
	for i in 101: m = maxf(m, store.height(lerpf(a.x, b.x, i/100.0), -lerpf(a.z, b.z, i/100.0), 6))
	return m
func build_route() -> void:
	ap.route = []; ap.leg = 1; var O: Dictionary = Airport.ends(airports[plan.from])[plan.rwy]; var oc := deg_to_rad(O.crs); ap.set_ils(O.x, O.z, O.h, O.crs)
	if not airports.has(plan.to) or plan.pos == "final": return
	var E := Airport.ends(airports[plan.to]); var k: int = plan.rwy_to if plan.rwy_to >= 0 and plan.rwy_to < E.size() else _best_landing(E); var T: Dictionary = E[k]; plan["rwy_act"] = T.n
	ap.set_ils(T.x, T.z, T.h, T.crs); var c := deg_to_rad(T.crs); var sd := 1.0 if (O.x-T.x)*cos(c)+(O.z-T.z)*sin(c) > 0 else -1.0
	ap.sel_alt = maxf(ap.sel_alt, ceilf((_route_max(O, T)/.3048+2500)/1000)*1000)
	ap.route = [[O.x, O.z], [O.x+sin(oc)*12000, O.z-cos(oc)*12000], [T.x-sin(c)*34000+cos(c)*12000*sd, T.z+cos(c)*34000+sin(c)*12000*sd], [T.x-sin(c)*27000, T.z+cos(c)*27000], [T.x, T.z]]
# ---------- kabinə
func _cockpit() -> void:
	var k: String = fm.s.cockpit; cock = load("res://assets/cockpit/cockpit_%s.glb" % k).instantiate(); view.add_child(cock); cock.position = Vector3(info.cockpit[0], info.cockpit[1], info.cockpit[2]); cinfo = JSON.parse_string(FileAccess.get_file_as_string("res://assets/cockpit/cockpit_%s.json" % k))
	var p := Airport.pbr; var tone: Color = {"airbus": Color(.27, .31, .35), "boeing": Color(.34, .31, .27), "embraer": Color(.29, .30, .315)}[k]
	var pn := func(n: String) -> StandardMaterial3D:
		var m: StandardMaterial3D = p.call(Color.WHITE if k != "boeing" else Color(1.15, 1.04, .92), .62, 0.0, "p_"+n); m.emission_enabled = true; m.emission_texture = load("res://assets/tex/p_%s_e.webp" % n); m.emission = Color.BLACK; m.emission_operator = BaseMaterial3D.EMISSION_OP_ADD; m.emission_energy_multiplier = .3; shell_m[n] = m; return m
	var nm := func(m: StandardMaterial3D, s: float) -> StandardMaterial3D: m.normal_enabled = true; m.normal_texture = load("res://assets/tex/plastic_n.webp"); m.normal_scale = .13; m.uv1_triplanar = true; m.uv1_scale = Vector3.ONE*s; return m
	var fab: StandardMaterial3D = p.call(Color(1.1, 1.1, 1.15), .95, 0.0, "fabric"); fab.uv1_triplanar = true; fab.uv1_scale = Vector3.ONE*5
	var M := {shell=nm.call(p.call(tone.lightened(.28), .75), 4.0), side=nm.call(p.call(tone, .8), 4.0), shell_dark=nm.call(p.call(tone.darkened(.45), .7), 6.0), glare=nm.call(p.call(Color(.035, .037, .042), .97), 5.0), frame=nm.call(p.call(tone.lightened(.05), .7), 4.0), panel_main=pn.call("main"), panel_over=pn.call("overhead"), panel_ped=pn.call("pedestal"), panel_fcu=pn.call("fcu"), metal=p.call(Color(.62, .64, .66), .35, .8), black=p.call(Color(.03, .032, .035), .5), white=p.call(Color(.86, .87, .86), .4), seat=fab, seat_dark=p.call(Color(.07, .075, .085), .7), floor=p.call(Color(.10, .11, .13), .95)}
	M.merge(disp.mats); AircraftView.apply(cock, M)
	for c in cock.get_children():
		var n := String(c.name); cparts[n] = c; crest[n] = c.transform
		if n.begins_with("glass_"):
			var front := n.contains("wind"); var g := ShaderMaterial.new(); g.shader = load("res://shaders/windshield.gdshader"); g.render_priority = 20; var q: Dictionary = cinfo.wipe; g.set_shader_parameter("dim", Vector2(q.w, q.h) if front else Vector2(.7, .65)); g.set_shader_parameter("pivot", Vector2(q.pivot[0], q.pivot[1])); g.set_shader_parameter("wlen", q["len"]); g.set_shader_parameter("wiper", front); c.material_override = g; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; c.visible = false; glass.append(g); g.set_meta("node", c)
	for n in ["wheel_1", "wheel_2"]: var w := cock.find_child(n, true, false); if w: cparts[n] = w; crest[n] = w.transform
	dome.position = Vector3(0, .5, .5); dome.omni_range = 3.2; dome.light_color = Color(1, .86, .68); dome.light_energy = 0; cock.add_child(dome); var fl := OmniLight3D.new(); fl.name = "flood"; fl.position = Vector3(0, -.32, -.45); fl.omni_range = 1.3; fl.light_color = Color(.75, .85, 1); fl.light_energy = 0; cock.add_child(fl)
	cabin = load("res://assets/cockpit/cabin_%s.glb" % fm.s.cabin).instantiate(); view.add_child(cabin); cabin.position = Vector3(0, 0, info.cabin[2]); cabin.visible = false; var lt: StandardMaterial3D = p.call(Color(1, 1, 1), .5); lt.emission_enabled = true; lt.emission = Color(1, .93, .84); lt.emission_energy_multiplier = 1.3; AircraftView.apply(cabin, {cab_wall=p.call(Color(.66, .65, .62), .8), cab_bin=p.call(Color(.74, .74, .72), .5), cab_floor=p.call(Color(.12, .17, .24), .97), seat=p.call(Color(.05, .16, .29), .75), seat_dark=p.call(Color(.10, .11, .13), .6), cab_light=lt})
	AircraftView.set_layer(cock, 4); AircraftView.set_layer(cabin, 4); dome.light_cull_mask = 4; fl.light_cull_mask = 4
	for z in [-2.2, 0.0, 2.2]: var o := OmniLight3D.new(); o.light_cull_mask = 4; o.position = Vector3(0, .9, z); o.omni_range = 3.4; o.light_energy = .3; o.light_color = Color(1, .92, .82); cabin.add_child(o)
func _cock_anim(dt: float) -> void:
	var R := func(n: String, ax: Vector3, dg: float) -> void: if cparts.has(n): cparts[n].transform = crest[n]*Transform3D(Basis(ax, deg_to_rad(dg)), Vector3.ZERO)
	var th: float = -(fm.throttle*46.0-20.0); if fm.reverse: th = 24+fm.throttle*14
	R.call("thr_L", Vector3.RIGHT, th); R.call("thr_R", Vector3.RIGHT, th); R.call("lever_flaps", Vector3.RIGHT, -25+fm.flap_idx*13.0); R.call("lever_spoiler", Vector3.RIGHT, -25+fm.spoiler*50.0); R.call("lever_gear", Vector3.RIGHT, 22.0 if fm.gear_down else -26.0); R.call("trim_L", Vector3.RIGHT, fm._int_q*400); R.call("trim_R", Vector3.RIGHT, fm._int_q*400)
	for k in ["1", "2"]: R.call("stick_"+k, Vector3.RIGHT, fm.in_pitch*14); if cparts.has("stick_"+k): cparts["stick_"+k].rotate_object_local(Vector3(0, 0, 1), -fm.in_roll*.26)
	for k in ["1", "2"]: R.call("yoke_"+k, Vector3.RIGHT, fm.in_pitch*9); R.call("wheel_"+k, Vector3(0, 0, 1), -fm.in_roll*70)
	for k in ["1", "2"]: R.call("pedal_L_"+k, Vector3.RIGHT, -fm.in_yaw*12); R.call("pedal_R_"+k, Vector3.RIGHT, fm.in_yaw*12)
	# şüşə təmizləyən
	var sp := wiper; if wiper == 3: sp = 0 if wx.cur.rain < .05 else (1 if wx.cur.rain < .6 else 2)
	wp_t += dt; if sp > 0 and wp_dir == 0.0: wp_wait -= dt; if wp_wait <= 0.0: wp_dir = 1.0; if cam_mode < 2 and wx.cur.rain > .02: au.one("wiper", -14)
	if wp_dir != 0.0:
		wp_a += wp_dir*dt*(105.0 if sp < 2 else 175.0); if wp_dir > 0: wp_t = 0.0
		if wp_a > 76: wp_dir = -1.0
		if wp_a <= 0 and wp_dir < 0: wp_a = 0; wp_dir = 0; wp_wait = .9 if sp < 2 else .05
	for n in ["wiper_R", "wiper_L"]: var a: Array = cinfo[n].axis; var v := Vector3(a[0], a[1], a[2]); cparts[n].transform = Transform3D(Basis(v, deg_to_rad(wp_a*(-1.0 if n == "wiper_R" else 1.0)*wsign)), crest[n].origin)
	var rn: float = maxf(wx.cur.rain, wx.cur.snow*.5) if fm.py < wx.elev_base+wx.cur.base+400 else wx.in_cloud*.2; var in_c := cam_mode in [0, 1, 2, 3]
	for g in glass: g.get_meta("node").visible = in_c and rn > .02 and not loading; g.set_shader_parameter("rain", rn); g.set_shader_parameter("speed", clampf(fm.cas/90, 0, 1.3)); g.set_shader_parameter("wipe_a", wp_a); g.set_shader_parameter("wipe_t", wp_t+wp_a/140.0); g.set_shader_parameter("snow", clampf(wx.cur.snow*2, 0, 1))
	dome.light_energy = move_toward(dome.light_energy, 1.1 if L.dome else 0.0, dt*3); cock.get_node("flood").light_energy = .28*wx.night
	for m in shell_m: shell_m[m].emission_energy_multiplier = (.25+.75*wx.night) if power else 0.0
var wsign := 1.0
# ---------- keyfiyyət
func apply_quality() -> void:
	var g: Dictionary = Cfg.g; var vp := get_viewport(); var fp := RenderingServer.get_current_rendering_method() == "forward_plus"
	# Mobile renderdə MSAA dərinlik teksturasını boşaldır (buludlar kabinin üstünə çıxır) → orada FXAA/SMAA istifadə olunur
	vp.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][g.aa] if fp else Viewport.MSAA_DISABLED; vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED if fp or g.aa == 0 or RenderingServer.get_current_rendering_method() == "gl_compatibility" else (Viewport.SCREEN_SPACE_AA_FXAA if g.aa == 1 else Viewport.SCREEN_SPACE_AA_SMAA)
	vp.scaling_3d_scale = GfxGuard.scale(g.scale*auto_scale); vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	vp.texture_mipmap_bias = [1.0, .4, 0.0, -.3][g.tex]; vp.anisotropic_filtering_level = [Viewport.ANISOTROPY_2X, Viewport.ANISOTROPY_4X, Viewport.ANISOTROPY_8X, Viewport.ANISOTROPY_16X][g.tex]
	terr.detail = g.view; terr.maxl = g.maxl; cells.radius = g.cells; cells.bld_max = g.bld; cells.bshadow = Cfg.d.quality != "low"; cells.tree_n = g.trees; wx.q = g; wx.shadow_on = g.shadow > 0 and GfxGuard.is_on("shadow"); wx.sun.directional_shadow_max_distance = [0, 140, 240, 420][g.shadow]; RenderingServer.directional_shadow_atlas_set_size([256, 1024, 2048, 4096][g.shadow], true); RenderingServer.directional_soft_shadow_filter_set_quality([0, 1, 2, 3][g.shadow])
	wx.env.glow_enabled = g.bloom and GfxGuard.is_on("glow"); wx.cloud_m.set_shader_parameter("steps", int(g.cloud*(1.0 if g.fog > 0 else .7))); wx.cloud_m.set_shader_parameter("maxd", 26000.0+g.cloud*900.0); wx.env.sky.radiance_size = [Sky.RADIANCE_SIZE_32, Sky.RADIANCE_SIZE_64, Sky.RADIANCE_SIZE_128, Sky.RADIANCE_SIZE_256][g.refl]
	var plus := RenderingServer.get_current_rendering_method() == "forward_plus"; wx.env.ssr_enabled = plus and g.refl >= 2; wx.env.ssao_enabled = plus and g.shadow >= 2; wx.env.ssao_radius = 1.2; wx.env.ssao_intensity = 1.6; wx.env.volumetric_fog_enabled = plus and g.fog >= 3; wx.env.volumetric_fog_density = .0004; wx.env.volumetric_fog_length = 400
	var ca := CameraAttributesPractical.new(); ca.dof_blur_far_enabled = false; ca.dof_blur_near_enabled = g.dof and cam_mode >= 5; ca.dof_blur_near_distance = 6.0; ca.dof_blur_near_transition = 4.0; ca.dof_blur_amount = .06; cam.attributes = ca
	fm.assist = Cfg.d.assist; fm.crash_on = Cfg.d.fail; disp.rate = 30.0 if Cfg.d.quality != "low" else 18.0
# ---------- kadr
func _process(dt: float) -> void:
	dt = minf(dt, .1); _t += dt
	if loading: _loading(); 
	if running and not paused and not fm.broken: _input_axes(dt); _fly(dt)
	_shift(false); view.position = Vector3(fm.px-ox, fm.py, fm.pz-oz); view.basis = fm.basis
	if not paused: view.sync(fm, dt, L, wx.night, wx.wet); _cock_anim(dt)
	_camera(dt); wx.ox = ox; wx.oz = oz; var inside := cam_mode < 5; wx.sun.directional_shadow_max_distance = 45.0 if inside else float([0, 140, 240, 420][Cfg.g.shadow]); wx.update(dt if not paused else 0.0, cam, fm.vel, inside)
	_slow -= dt; if _slow <= 0.0: _slow = .12; terr.update(cam.position); cells.night = wx.night > .3 or wx.cur.haze > .7; cells.update(cam.position); _airports(); _incloud()
	for k in apt_nodes: apt_nodes[k].tick(dt if not paused else 0.0, wx.night)
	var na := 0.0; for k in apt_nodes: na = maxf(na, 1.0-Vector2(fm.px-apt_nodes[k].cx, fm.pz-apt_nodes[k].cz).length()/3500.0)
	if not paused: au.tick(dt, fm, inside, wx, clampf(na, 0, 1)*clampf(1-fm.agl/500, 0, 1))
	disp.tick(dt, not loading and cam_mode in [0, 1, 2, 3], (1.35 if wx.night < .5 else .75) if power else 0.0); _adapt(dt)
func _incloud() -> void:
	var p := cam.position.y; var b: float = wx.elev_base+wx.cur.base; var t: float = wx.elev_base+wx.cur.top; wx.in_cloud = clampf(wx.cur.cov*1.4-.3, 0, 1)*smoothstep(b, b+200, p)*(1-smoothstep(t-600, t, p))
func _fly(dt: float) -> void:
	fm.wind = wx.wind_vec(); fm.turb_level = (float(wx.cur.turb)*(1.0-smoothstep(3000, 9000, fm.py)*.7)+wx.in_cloud*1.2)*(1.0 if Cfg.d.turb else 0.0); fm.wet = wx.wet+wx.snowc*1.5
	last_kt = fm.cas/.5144; last_vs = fm.vs_fpm(); ap.update(dt); fm.brake = brake_in; fm.step(dt)
	if fm.on_ground and fm.gs > 8: bump_t -= dt*fm.gs; if bump_t < 0: bump_t = 58; if inside_cam(): au.one("bump", -20+fm.gs*.08, randf_range(.9, 1.1))
	if td.has("v") and fm.on_ground and fm.gs < 3.0 and not td.has("done"): td.done = true; _report()
func inside_cam() -> bool: return cam_mode < 5
func _input_axes(dt: float) -> void:
	var k := Vector2(Input.get_action_strength("ui_right")-Input.get_action_strength("ui_left"), Input.get_action_strength("ui_down")-Input.get_action_strength("ui_up")); var s := stick+k
	if Cfg.d.tilt and stick == Vector2.ZERO: var g := Input.get_gravity(); if g.length() > 1: s += Vector2(clampf(g.x/4.5, -1, 1), clampf((g.y+5.0)/-4.0, -1, 1)); s = Vector2(0 if absf(s.x) < .06 else s.x, 0 if absf(s.y) < .08 else s.y)
	s = s.clampf(-1, 1); var cv := func(v: float) -> float: return signf(v)*pow(absf(v), 1.5)*minf(Cfg.d.sens, 1.3)
	if ap.on and s.length() > .55: ap.engage(false); au.one("apoff")
	if not ap.on: hd.pitch = move_toward(hd.pitch, cv.call(s.y), dt*4); hd.roll = move_toward(hd.roll, cv.call(s.x), dt*4); fm.in_pitch = hd.pitch; fm.in_roll = hd.roll
	var y := rud_in+(Input.get_axis("rud_l", "rud_r") if InputMap.has_action("rud_l") else 0.0)
	if not (ap.on and ap.vert == "ROLL"): hd.yaw = move_toward(hd.yaw, clampf(y+(s.x*.55 if fm.on_ground and absf(rud_in) < .02 and fm.gs < 20 else 0.0), -1, 1), dt*3); fm.in_yaw = hd.yaw
func _shift(force: bool) -> void:
	if force or absf(fm.px-ox) > 4000 or absf(fm.pz-oz) > 4000:
		var dx := fm.px-ox; var dz := fm.pz-oz; ox = roundf(fm.px); oz = roundf(fm.pz); dx = ox-(fm.px-dx); dz = oz-(fm.pz-dz); cam.position -= Vector3(dx, 0, dz); terr.set_origin(ox, oz); cells.set_origin(ox, oz); marks.set_origin(ox, oz); for k in apt_nodes: apt_nodes[k].position = Vector3(apt_nodes[k].cx-ox, 0, apt_nodes[k].cz-oz)
		RenderingServer.global_shader_parameter_set("g_origin", Vector2(fposmod(ox, 46720), fposmod(oz, 46720)))
var _fl_n := 0
func _airports() -> void:
	_fl_n = (_fl_n+1) % 10
	if _fl_n == 0 and running and not paused and ap.on: _floor()
	for k in airports:
		var A: Dictionary = airports[k]; var d := Vector2(fm.px-A.c[0], fm.pz+A.c[1]).length()
		if d < 24000 and not apt_nodes.has(k):
			var n := Airport.new(); add_child(n); var ac: Array = []; var kinds: Array = ["a320", "e190", "a321", "b787", "a320", "e190"] if k == "UBBB" else (["a320", "e190"] if k in ["UBBG", "UBBN"] else ["e190"]); if Cfg.d.quality == "low": kinds = kinds.slice(0, 2)
			for q in kinds: ac.append(func(): return AircraftView.make_static(q))
			n.build(A, light_base, ac if A.status == "active" else []); apt_nodes[k] = n; n.position = Vector3(n.cx-ox, 0, n.cz-oz); return
		if d > 30000 and apt_nodes.has(k): apt_nodes[k].queue_free(); apt_nodes.erase(k); return
var load_p := 0.0; var _ld_t := 0
func _loading() -> void:
	if min_load == 0: _ld_t = Time.get_ticks_msec()
	min_load += 1; var ok := terr.update(cam.position); var c2 := cells.update(cam.position); _airports(); load_p = clampf(float(terr._live)/90.0*.6+float(cells.live.size())/maxf(PI*pow(cells.radius/2560+1, 2), 1)*.4, 0, .98)
	if ok and c2 and min_load > 12 or Time.get_ticks_msec()-_ld_t > 40000: loading = false; load_p = 1.0; running = true; ready_to_fly.emit()
# ---------- kameralar
func set_cam(m: int) -> void: cam_mode = posmod(m, 8); look = Vector2.ZERO; zoom = 1.0; chase_q = fm.basis.get_rotation_quaternion(); apply_quality()
func drag(d: Vector2) -> void:
	if cam_mode >= 5: orbit += Vector2(-d.x, d.y)*.006; orbit.y = clampf(orbit.y, -.35, 1.35)
	else: look += Vector2(-d.x, -d.y)*.0042*cam.fov/60.0; look.x = clampf(look.x, -2.3, 2.3); look.y = clampf(look.y, -1.1, .9)
func pinch(f: float) -> void: zoom = clampf(zoom*f, .35 if cam_mode < 5 else .4, 1.25 if cam_mode < 5 else 6.0)
func _camera(dt: float) -> void:
	var ck := Vector3(info.cockpit[0], info.cockpit[1], info.cockpit[2]); var e: Array = cinfo.eye; var eye := ck+Vector3(e[0], e[1], e[2]); var B := fm.basis; var inside := cam_mode < 5; var cabv := cam_mode == 4; var fov := 62.0
	cock.visible = inside and not cabv; cabin.visible = cabv; for n in ["fuselage", "a"]: pass
	_body_vis(not inside, cabv)
	# baş hərəkəti: yüklənmə və silkələnmə
	var a := fm.acc if running and not paused else Vector3(0, 9.81, 0); var tg := Vector3(-a.x*.0016, -(a.y-9.81)*.0028, -a.z*.0022).limit_length(.05); shake = shake.lerp(tg, clampf(dt*7, 0, 1)); var rb := (clampf(fm.gs/70, 0, 1)*.0016 if fm.on_ground else 0.0)+fm.buffet*.004+fm.turb_level*.00025; var jt := Vector3(randf()-.5, randf()-.5, 0)*rb if not paused else Vector3.ZERO
	var P := view.position
	match cam_mode:
		0, 1: cam.position = P+B*(eye+shake+jt); cam.basis = B*Basis(Vector3.UP, look.x)*Basis(Vector3.RIGHT, look.y-(.115 if cam_mode == 0 else .05)); fov = 64.0
		2: cam.position = P+B*(eye+Vector3(-.12, .0, -.12)+shake); cam.basis = B*Basis(Vector3.UP, 1.25+look.x)*Basis(Vector3.RIGHT, look.y-.10)
		3: cam.position = P+B*(ck+Vector3(.60, e[1], -.02)+shake); cam.basis = B*Basis(Vector3.UP, -1.25+look.x)*Basis(Vector3.RIGHT, look.y-.10)
		4: var c: Dictionary = _cabj(); cam.position = P+B*(Vector3(c.eye[0], c.eye[1], c.eye[2]+info.cabin[2])+Vector3(.40, .12, .30)+shake); cam.basis = B*Basis(Vector3.UP, .95+look.x)*Basis(Vector3.RIGHT, look.y-.20); fov = 66
		5: var r: float = info.dims.L*1.15*zoom; var d := Vector3(sin(orbit.x)*cos(orbit.y), sin(orbit.y), cos(orbit.x)*cos(orbit.y)); cam.position = P+Basis(Vector3.UP, -deg_to_rad(fm.hdg_grid()))*d*r; cam.look_at(P+Vector3(0, .5, 0)); fov = 48
		6: chase_q = chase_q.slerp(B.get_rotation_quaternion(), clampf(dt*2.2, 0, 1)); var Q := Basis(chase_q); var yaw := Basis(Vector3.UP, orbit.x-2.6)*Vector3(0, .20+(orbit.y-.16)*.6, 1.25); cam.position = P+Q*(yaw*info.dims.L*zoom); cam.look_at(P+Q*Vector3(0, info.dims.fh*.8, -info.dims.L*.3), (Q.y+Vector3.UP*.6).normalized()); fov = 52
		7: cam.position = P+B*(Vector3(info.fin_top[0], info.fin_top[1]+.55, info.fin_top[2]-.2)); cam.basis = B*Basis(Vector3.UP, look.x)*Basis(Vector3.RIGHT, look.y-.20); fov = 66
	if cam_mode >= 5: var gh := store.height(cam.position.x+ox, -(cam.position.z+oz)); cam.position.y = maxf(cam.position.y, gh+1.6)
	cam.near = .05 if cam_mode < 4 else (.08 if cam_mode == 4 else .5); cam.fov = lerpf(cam.fov, clampf(fov*(zoom if inside else 1.0), 18, 85), clampf(dt*8, 0, 1))
var _cj := {}
func _cabj() -> Dictionary:
	if _cj.is_empty(): _cj = JSON.parse_string(FileAccess.get_file_as_string("res://assets/cockpit/cabin_%s.json" % fm.s.cabin))
	return _cj
var _bv := -1
func _body_vis(ext: bool, cabv: bool) -> void:
	var s := 2 if ext else (1 if cabv else 0); if s == _bv: return
	_bv = s; var m: MeshInstance3D = view.parts[view.id]; var inv := StandardMaterial3D.new(); inv.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; inv.albedo_color = Color(1, 1, 1, 0); inv.shadow_to_opacity = false
	for i in m.mesh.get_surface_count(): var n := m.mesh.surface_get_material(i).resource_name; m.set_surface_override_material(i, view.mats.get(n) if ext or not n in ["fuselage", "fuselage_plain", "belly"] else inv)
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ext else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
# ---------- hadisələr
func _on_td(v: float, _g: float) -> void:
	au.one("touch", clampf(-14+v/60.0, -14, 4)); var b := {}; var bd := 1e9
	for k in airports: for r in Airport.ends(airports[k]): var c := deg_to_rad(r.crs); var dx: float = fm.px-r.x; var dz: float = fm.pz-r.z; var al := dx*sin(c)-dz*cos(c); var lt := dx*cos(c)+dz*sin(c); if al > -100 and al < r.len and absf(lt) < 120 and absf(Autopilot.adiff(fm.track_grid(), r.crs)) < 40 and absf(lt) < bd: bd = absf(lt); b = {icao=k, rwy=r.n, al=al, lt=lt}
	if not td.has("v") or fm._air_t > 8: td = {v=v, ac=fm.id, cas=fm.cas/.5144, pit=fm.pitch_deg(), from=plan.from, dist=fm.dist, time=fm.time, wx=wx.id}; td.merge(b)
func _report() -> void:
	var s := 100.0; s -= clampf((td.v-180)/7.0, 0, 60); if td.has("al"): s -= clampf(absf(td.lt)*1.6, 0, 25)+clampf(absf(td.al-420)/28.0-6, 0, 25)
	else: s -= 45
	td.score = int(clampf(s, 0, 100)); if td.dist > 3000: td.date = Time.get_datetime_string_from_system().left(16).replace("T", " "); Cfg.add_log(td); event.emit("landed", td)
var last_kt := 0.0; var last_vs := 0.0
func _on_crash(r: String) -> void: au.one("crash"); event.emit("crash", {reason=r})
func alerts() -> Array:       # [mətn, rəng 0 yaşıl 1 kəhrəba 2 qırmızı 3 mavi]
	var o := []; if fm.eng_state[0] != 2 or fm.eng_state[1] != 2: o.append(["ENG 1+2 OFF" if fm.eng_state == [0, 0] else "ENG START", 1 if fm.eng_state == [0, 0] else 3])
	if fm.stall: o.append(["STALL", 2])
	if fm.fuel < fm.s.fuel*.06: o.append(["FUEL LO LVL", 1])
	if fm.parking: o.append(["PARK BRK", 0])
	if fm.on_ground and fm.throttle > .7 and fm.flap_idx == 0: o.append(["CONFIG FLAPS NOT IN T.O.", 2])
	if fm.spoiler_pos > .05: o.append(["SPEED BRK", 0])
	elif fm.spoiler_armed: o.append(["GND SPLRS ARMED", 0])
	if fm.autobrake: o.append(["AUTO BRK MED", 0])
	if L.land: o.append(["LDG LT", 0])
	if L.strobe: o.append(["STROBE", 0])
	if wx.cur.snow > .1 or fm.atm.t < 268: o.append(["ANTI ICE", 0])
	return o
func _adapt(dt: float) -> void:
	fps_acc += dt; fps_n += 1
	if fps_acc >= 2.0:
		var f := fps_n/fps_acc; fps_acc = 0; fps_n = 0; if not Cfg.d.adaptive or loading or OS.has_feature("editor") and false: return
		if f < 20 and auto_scale <= .61 and OS.has_feature("web") and Cfg.d.quality == "medium": auto_scale = 1.0; Cfg.set_quality("low"); return      # zəif cihaz
		var o := auto_scale; if f < 27: auto_scale = maxf(auto_scale-.08, .6)
		elif f > 45: auto_scale = minf(auto_scale+.04, 1.0)
		if o != auto_scale: get_viewport().scaling_3d_scale = GfxGuard.scale(Cfg.g.scale*auto_scale); wx.cloud_m.set_shader_parameter("steps", maxi(7, int(Cfg.g.cloud*lerpf(.45, 1.0, (auto_scale-.6)/.4)))); cells.radius = Cfg.g.cells*lerpf(.6, 1.0, (auto_scale-.6)/.4)
func _near_rwy() -> bool:
	for r in airports[plan.from].runways: var a := Vector2(r.a[0], r.a[1]); var b := Vector2(r.b[0], r.b[1]); var p := Vector2(fm.px, -fm.pz); if Geometry2D.get_closest_point_to_segment(p, a, b).distance_to(p) < 35: return true
	return false
## Uçuş zamanı hava dəyişikliyi: keçid təxminən 20–40 s çəkir (Weather.update)
func change_weather(k: String) -> void:
	wx.set_weather(k); plan.wx = k; if k == "crosswind": wx.wind_dir = fm.hdg_grid()+88.0
