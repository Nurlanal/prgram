extends SceneTree
## Başsız tam reys testi: işə salma → qalxma → marşrut → ILS → eniş. İstifadə:
##   godot --headless -s tests/test_flight.gd -- a320 UBBB 16 UBBG 30
var AP: Dictionary
func rwy(ic: String, nm: String) -> Dictionary:
	for r in AP[ic].runways:
		for k in 2:
			if (r.na if k == 0 else r.nb) == nm:
				var a: Array = r.a if k == 0 else r.b; var b: Array = r.b if k == 0 else r.a; var pl: Array = AP[ic].plane; var c: Array = AP[ic].c
				return {x=a[0], z=-a[1], h=pl[0]+pl[1]*(a[0]-c[0])+pl[2]*(a[1]-c[1]), crs=fposmod(rad_to_deg(atan2(b[0]-a[0], b[1]-a[1])), 360.0), len=r.len}
	return {}
func _init() -> void:
	var ar := OS.get_cmdline_user_args(); var id := ar[0] if ar.size() > 0 else "a320"; var o := ar[1] if ar.size() > 1 else "UBBB"; var on := ar[2] if ar.size() > 2 else "16"; var d := ar[3] if ar.size() > 3 else "UBBG"; var dn := ar[4] if ar.size() > 4 else "30"
	AP = JSON.parse_string(FileAccess.get_file_as_string("res://data/airports.json"))
	var R := rwy(o, on); var T := rwy(d, dn); var pa: Array = AP[o].plane; var ca: Array = AP[o].c; var pd: Array = AP[d].plane; var cd: Array = AP[d].c
	var fm := FlightModel.new(); fm.setup(id, JSON.parse_string(FileAccess.get_file_as_string("res://assets/aircraft/%s.json" % id)))
	fm.ground_fn = func(x: float, z: float) -> float:
		if absf(x-ca[0])+absf(-z-ca[1]) < 12000: return pa[0]+pa[1]*(x-ca[0])+pa[2]*(-z-ca[1])
		if absf(x-cd[0])+absf(-z-cd[1]) > 15000: return -28.0
		return pd[0]+pd[1]*(x-cd[0])+pd[2]*(-z-cd[1])
	var td := [0.0]; fm.touchdown.connect(func(v, _g): if td[0] == 0.0: td[0] = v)
	var cr := [""]; fm.crashed.connect(func(r): cr[0] = r)
	var ap := Autopilot.new(); ap.fm = fm
	fm.place(R.x+sin(deg_to_rad(R.crs))*60, R.z-cos(deg_to_rad(R.crs))*60, R.crs, R.h); fm.wind = Vector3(3, 0, 2); fm.turb_level = 0.6
	var dt := 1.0/60.0; for i in 120: fm.step(dt)
	var settle := fm.pitch_deg(); fm.start_engine(0); fm.start_engine(1); var t0 := fm.time
	while not fm.engines_running() and fm.time < 200: fm.step(dt)
	print("eng start %.0fs  static pitch %.2f  vr %.0f v2 %.0f vref %.0f m %.0ft" % [fm.time-t0, settle, fm.vr_kt(), fm.v2_kt(), fm.vref_kt(), fm.mass()/1000])
	fm.set_flaps(fm.s.to_flap); fm.flap_pos = fm.flap_idx; fm.parking = false; fm.throttle = 0.93; var x0 := fm.px; var z0 := fm.pz
	ap.set_ils(R.x, R.z, R.h, R.crs)
	while fm.on_ground and fm.time < 300 and not fm.broken:
		var dv := ap.ils_dev(); fm.in_yaw = clampf(-dv[1]*0.03+Autopilot.adiff(R.crs, fm.hdg_grid())*0.11, -0.8, 0.8); fm.in_pitch = 0.8 if fm.cas/0.5144 > fm.vr_kt() else 0.0; fm.step(dt)
	print("liftoff cas %.0f dist %.0f m  pitch %.1f lateral %.1f" % [fm.cas/0.5144, Vector2(fm.px-x0, fm.pz-z0).length(), fm.pitch_deg(), ap.ils_dev()[1]])
	fm.in_yaw = 0; var tm := fm.time
	while fm.time < tm+7 and not fm.broken: fm.in_pitch = 0.4 if fm.pitch_deg() < 13 else 0.0; fm.step(dt)
	print("initial climb: agl %.0f pitch %.1f vs %.0f crash=%s" % [fm.agl, fm.pitch_deg(), fm.vs_fpm(), cr[0]])
	if fm.broken: quit(1); return
	fm.toggle_gear(); ap.engage(true); ap.athr = true; ap._thr_i = 0.9
	var tl := Vector2(T.x-R.x, T.z-R.z).length(); var cs := deg_to_rad(T.crs); var h_if: float = T.h/0.3048+3000
	ap.set_ils(T.x, T.z, T.h, T.crs)
	var IF := [T.x-sin(cs)*27000, T.z+cos(cs)*27000]; var side := 1.0 if (R.x-T.x)*cos(cs)+(R.z-T.z)*sin(cs) > 0 else -1.0
	var pre := [T.x-sin(cs)*34000+cos(cs)*12000*side, T.z+cos(cs)*34000+sin(cs)*12000*side]
	var rc := deg_to_rad(R.crs); var dep := [R.x+sin(rc)*12000, R.z-cos(rc)*12000]
	ap.route = [[R.x, R.z], dep, pre, IF]; ap.leg = 1; ap.lat = "NAV"; ap.vert = "ALT"; var crz := clampf(tl/1000*120, 9000, 35000); ap.sel_alt = crz; ap.sel_spd = 250
	var nl := 0.0; var phase := "climb"; var mxb := 0.0; var worst_alt := 0.0; var fuel0 := fm.fuel; var gsdev := 0.0; var locdev := 0.0
	while fm.time < 4000 and not fm.broken:
		ap.update(dt); fm.step(dt); mxb = maxf(mxb, absf(fm.roll_deg()))
		var dd := Vector2(T.x-fm.px, T.z-fm.pz).length(); var cas := fm.cas/0.5144
		if phase == "climb":
			if fm.alt_ft() > 3000 and fm.flap_idx > 0 and cas > fm.v2_kt()+15*(fm.s.to_flap-fm.flap_idx+1): fm.set_flaps(fm.flap_idx-1)
			if fm.alt_ft() > 10000: ap.sel_spd = 290
			if dd < (fm.alt_ft()-h_if)*3.6*0.3048*5.3+50000: phase = "descent"; ap.sel_alt = h_if; print("TOD t=%.0f alt %.0f mach %.2f cas %.0f pitch %.1f n1 %.2f" % [fm.time, fm.alt_ft(), fm.mach, cas, fm.pitch_deg(), fm.n1[0]])
		elif phase == "descent":
			if dd < 60000: ap.sel_spd = 220; fm.spoiler = 0.6 if cas > 240 and fm.alt_ft() > h_if+1500 else 0.0
			if dd < 36000 and cas < 232: fm.spoiler = 0; fm.set_flaps(maxi(fm.flap_idx, 1)); ap.sel_spd = 185; ap.appr_armed = true
			if fm.flap_idx >= 1 and cas < 195: fm.set_flaps(2); ap.sel_spd = 170
			if ap.vert == "GS":
				phase = "final"; print("GS capture d=%.1fkm loc %.0f alt %.0f cas %.0f" % [ap.ils_dev()[0]/1000, ap.ils_dev()[1], fm.alt_ft(), cas])
				fm.toggle_gear() if not fm.gear_down else null; fm.set_flaps(3); fm.spoiler_armed = true; fm.autobrake = true
		elif phase == "final":
			if cas < 180: fm.set_flaps(4)
			ap.sel_spd = fm.vref_kt()+5
			if fm.agl < 150 and fm.agl > 20: gsdev = maxf(gsdev, absf(ap.ils_dev()[2])); locdev = maxf(locdev, absf(ap.ils_dev()[1]))
			if fm.on_ground: phase = "roll"; print("TOUCHDOWN %.0f fpm past thr %.0f m  lat %.1f m pitch %.1f cas %.0f" % [td[0], -ap.ils_dev()[0], ap.ils_dev()[1], fm.pitch_deg(), cas])
		elif phase == "roll":
			fm.reverse = fm.gs > 35; 
			if fm.gs < 1.0: break
		if fm.time > nl: nl = fm.time+240; print("  t%5.0f %-8s alt %6.0f cas %3.0f vs %5.0f hdg %3.0f thr %.2f n1 %.2f aoa %.1f d %.0fkm %s/%s" % [fm.time, phase, fm.alt_ft(), cas, fm.vs_fpm(), fm.hdg_grid(), fm.throttle, fm.n1[0], rad_to_deg(fm.alpha), dd/1000, ap.lat, ap.vert])
	var dv := ap.ils_dev(); var ok: bool = not fm.broken and phase == "roll" and fm.gs < 1.0 and absf(dv[1]) < 20 and -dv[0] < T.len and td[0] < 600
	print("STOP at %.0f m, lateral %.1f; maxbank %.0f gsdev %.1f locdev %.1f fuel %.0f kg time %.0f min crash '%s'" % [-dv[0], dv[1], mxb, gsdev, locdev, fuel0-fm.fuel, fm.time/60, cr[0]])
	print(("PASS " if ok else "FAIL ")+id+" "+o+"-"+d); quit(0 if ok else 1)
