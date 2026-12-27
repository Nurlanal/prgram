extends Node
## Tam səhnədə (real relyef, üzən başlanğıc, xana axını) avtomatik reys. Başsız:
##   godot --headless --fixed-fps 20 res://tests/scene_flight.tscn -- ac=a320 from=UBBB to=UBBQ wx=cloudy
var A := {ac="a320", from="UBBB", to="UBBQ", wx="cloudy", rwy="0"}; var s: Sim; var res := {}; var ph := "roll_to"; var min_agl := 1e9; var min_at := ""; var nl := 0.0; var h_if := 0.0; var t_lift := 0.0; var worst := 0.0; var jumps := 0; var last_h := 0.0
func _ready() -> void:
	for a in OS.get_cmdline_user_args(): var kv: PackedStringArray = a.split("=", true, 1); A[kv[0]] = kv[1]
	Cfg.d.quality = "low"; Cfg.d.adaptive = false; Cfg.d.log = []; Cfg.compose(); Cfg.g.trees = 0; Cfg.g.cells = 100.0; Game.plan.merge({ac=A.ac, from=A.from, to=A.to, pos="rwy", wx=A.wx, hour=13.0, rwy=int(A.rwy), rwy_to=-1}, true)
	s = Sim.new(); add_child(s); s.event.connect(func(k, d): res = {k=k, d=d}); s.set_cam(6)
func _process(dt: float) -> void:
	if Time.get_ticks_msec() > 108000: _end("VAXT"); return
	if s.loading or res.has("k") and res.k == "crash": 
		if res.has("k"): _end("CRASH "+str(res.d.reason))
		return
	var fm := s.fm; var ap := s.ap; var cas := fm.cas/.5144; var T := ap.ils; var dd := Vector2(T.x-fm.px, T.z-fm.pz).length(); worst = maxf(worst, Performance.get_monitor(Performance.TIME_PROCESS))
	if not fm.on_ground and ph != "roll" and fm.agl < min_agl and dd > 12000 and fm.time-t_lift > 90: min_agl = fm.agl; min_at = "%s d=%.0fkm alt %d ft" % [ph, dd/1000, int(fm.alt_ft())]
	match ph:
		"roll_to":
			fm.parking = false; fm.throttle = .93; var c := deg_to_rad(Airport.ends(s.airports[A.from])[int(A.rwy)].crs); var r: Dictionary = Airport.ends(s.airports[A.from])[int(A.rwy)]; var lt: float = (fm.px-r.x)*cos(c)+(fm.pz-r.z)*sin(c)
			s.rud_in = clampf(-lt*.03+Autopilot.adiff(r.crs, fm.hdg_grid())*.11, -.8, .8); s.stick = Vector2(0, .9 if cas > fm.vr_kt() else 0.0)
			if not fm.on_ground: ph = "rot"; t_lift = fm.time; s.rud_in = 0; print("liftoff cas %d lat %.1f m" % [int(cas), lt])
		"rot":
			s.stick = Vector2(0, .5 if fm.pitch_deg() < 13 else 0.0)
			if fm.time > t_lift+8: s.stick = Vector2.ZERO; fm.toggle_gear(); ap.engage(true); ap.athr = true; ap._thr_i = .9; ap.lat = "NAV"; ap.sel_spd = 250; h_if = T.h/.3048+3000; ph = "climb"
		"climb":
			if fm.alt_ft() > 3000 and fm.flap_idx > 0 and cas > fm.v2_kt()+15*(fm.s.to_flap-fm.flap_idx+1): fm.set_flaps(fm.flap_idx-1)
			if fm.alt_ft() > 10000: ap.sel_spd = 290
			if dd < (fm.alt_ft()-h_if)*5.8+50000: ph = "descent"; ap.sel_alt = h_if
		"descent":
			if dd < 60000: ap.sel_spd = 220; fm.spoiler = .6 if cas > 240 and fm.alt_ft() > h_if+1500 else 0.0
			if dd < 36000 and cas < 232: fm.spoiler = 0; fm.set_flaps(maxi(fm.flap_idx, 1)); ap.sel_spd = 185; ap.appr_armed = true
			if fm.flap_idx >= 1 and cas < 195: fm.set_flaps(2); ap.sel_spd = 170
			if ap.vert == "GS": ph = "final"; fm.set_flaps(3); fm.spoiler_armed = true; fm.autobrake = true; if not fm.gear_down: fm.toggle_gear()
		"final":
			if cas < 180: fm.set_flaps(4)
			ap.sel_spd = fm.vref_kt()+5
			if fm.on_ground: ph = "roll"
		"roll": fm.reverse = fm.gs > 35
	if fm.time > nl: nl = fm.time+400; print("  t%5.0f %-7s alt %6.0f agl %5.0f cas %3.0f d %.0fkm tiles %d mem %dMB %s/%s" % [fm.time, ph, fm.alt_ft(), fm.agl, cas, dd/1000, s.terr._live, OS.get_static_memory_usage()/1048576, ap.lat, ap.vert])
	if res.has("k"): _end("")
func _end(e: String) -> void:
	var d: Dictionary = res.get("d", {}); var ok: bool = e == "" and d.get("icao", "") == A.to and absf(d.get("lt", 99)) < 15 and d.v < 600
	print("%s %s %s→%s %s  toxunuş %d ft/dəq, astanadan %d m, yana %.1f m, bal %d, min AGL %d m (%s), %s" % ["PASS" if ok else "FAIL", A.ac, A.from, A.to, A.wx, int(d.get("v", -1)), int(d.get("al", -1)), d.get("lt", -1.0), int(d.get("score", -1)), int(min_agl), min_at, e]); set_process(false); get_tree().quit(0 if ok else 1)
