class_name RadioCom
extends RefCounted
## VHF radio. Tezliklər OurAirports kataloqundandır (data/frequencies.json); kataloqda olmayan limana tezlik uydurulmur.
## ATIS simulyasiyanın həmin andakı havasını oxuyur, qüllə küləyə və mövqeyə görə icazə verir.
var sim: Sim
var com := 121.5                     # beynəlxalq qəza tezliyi — başlanğıc
var stations := {}                   # icao → [[növ, MHz], …]
var last := ""; var cleared := ""    # son mesaj; "to"/"ld"/""
func _init(s: Sim) -> void:
	sim = s; stations = JSON.parse_string(FileAccess.get_file_as_string("res://data/frequencies.json"))
func _p(az: String, en: String, ru: String) -> String: return [az, en, ru][Tr.i]
## Radio üfüqü: 1,23·(√h1+√h2) dəniz mili (ft)
func range_nm(ic: String) -> float:
	var h0: float = Game.airports[ic].plane[0]/.3048; return 1.23*(sqrt(maxf(sim.fm.alt_ft()-h0, 6.0))+sqrt(80.0))
func dist_nm(ic: String) -> float:
	var c: Array = Game.airports[ic].c; return Vector2(sim.fm.px-c[0], sim.fm.pz+c[1]).length()/1852.0
func heard(ic: String) -> bool: return dist_nm(ic) <= range_nm(ic)
func current() -> Array:             # [icao, növ] və ya []
	var b := []; var m := 1e9
	for ic in stations:
		for s in stations[ic]:
			if absf(s[1]-com) < .004 and heard(ic) and (dist_nm(ic) < m or (b[0] == ic and s[1] is float and s[0] == "TWR")): m = dist_nm(ic); b = [ic, s[0]]
	return b
func tune(f: float) -> void:
	com = f; cleared = ""; var c := current()
	if c.is_empty(): last = _p("%.3f MHz: siqnal yoxdur", "%.3f MHz: no signal", "%.3f МГц: нет сигнала") % f
	elif c[1] == "ATIS": last = atis(c[0])
	else: last = _p("%s %s ilə əlaqə var, %.3f MHz", "%s %s contact on %.3f MHz", "%s %s на связи, %.3f МГц") % [c[0], c[1], f]
func wind_txt() -> String: return "%03d°/%d kt" % [int(round(sim.to_mag(sim.wx.wind_dir)/10.0)*10) % 360, int(float(sim.wx.cur.wind)/.5144)]
func active_rwy(ic: String) -> Dictionary: var E := Airport.ends(Game.airports[ic]); return E[Game.best_rwy(ic, sim.wx.wind_dir)]
func atis(ic: String) -> String:
	var v: float = sim.wx.cur.vis; var vs := "10+ km" if v >= 10000 else ("%.1f km" % (v/1000) if v >= 1000 else "%d m" % (int(v/50)*50)); var cb := ""
	if float(sim.wx.cur.cov) > .3: cb = _p(", bulud altı %d ft", ", cloud base %d ft", ", НГО %d футов") % (int(float(sim.wx.cur.base)/.3048/100)*100)
	return _p("%s ATIS: zolaq %s, külək %s, görünüş %s%s, %s", "%s ATIS: runway %s, wind %s, visibility %s%s, %s", "%s ATIS: полоса %s, ветер %s, видимость %s%s, %s") % [ic, active_rwy(ic).n, wind_txt(), vs, cb, Tr.t(sim.wx.id)]
## Qüllədən qalxma/eniş icazəsi istəyi
func request() -> void:
	var c := current(); cleared = ""
	if c.is_empty(): last = _p("Cavab yoxdur: əvvəlcə tezlik seç", "No reply: tune a station first", "Нет ответа: выберите частоту"); return
	if c[1] == "ATIS": last = atis(c[0]); return
	var ic: String = c[0]; var fm := sim.fm; var r := active_rwy(ic); var tail := false
	if c[1] != "TWR": last = _p("%s: icazə üçün qülləyə (TWR) keç", "%s: contact tower (TWR) for clearance", "%s: за разрешением — вышка (TWR)") % ic; return
	if fm.on_ground:
		if dist_nm(ic) > 4: last = _p("%s qülləsi: siz bu limanda deyilsiniz", "%s tower: you are not at this airport", "%s вышка: вы не на этом аэродроме") % ic; return
		var o: Dictionary = Airport.ends(Game.airports[ic])[int(sim.plan.rwy)] if sim.plan.from == ic else r      # oyunçunun seçdiyi zolaq
		var near := 40.0         # paralel zolaqlar: oxa ən yaxın olan
		for e in Airport.ends(Game.airports[ic]):
			var c2 := deg_to_rad(e.crs); var off := absf((fm.px-e.x)*cos(c2)+(fm.pz-e.z)*sin(c2))
			if absf(Autopilot.adiff(e.crs, fm.hdg_grid())) < 25 and off < near: near = off; o = e
		tail = float(sim.wx.cur.wind)*cos(deg_to_rad(Autopilot.adiff(o.crs, sim.wx.wind_dir))) < -5.2
		if tail: last = _p("%s qülləsi: arxadan külək, zolaq %s istifadə edin, külək %s", "%s tower: tailwind, use runway %s, wind %s", "%s вышка: попутный ветер, полоса %s, ветер %s") % [ic, r.n, wind_txt()]
		else: cleared = "to"; last = _p("%s qülləsi: zolaq %s, qalxmaya icazə verilir, külək %s", "%s tower: runway %s cleared for takeoff, wind %s", "%s вышка: полоса %s, взлёт разрешён, ветер %s") % [ic, o.n, wind_txt()]
	elif dist_nm(ic) > 20: last = _p("%s qülləsi: 20 NM-də yenidən çağırın (indi %d NM)", "%s tower: call again at 20 NM (now %d NM)", "%s вышка: вызовите на удалении 20 миль (сейчас %d)") % [ic, int(dist_nm(ic))]
	else:
		if not sim.ap.ils.is_empty() and sim.plan.to == ic:       # seçilmiş ILS zolağı
			for e in Airport.ends(Game.airports[ic]): if absf(Autopilot.adiff(e.crs, sim.ap.ils.crs)) < 5 and Vector2(e.x-sim.ap.ils.x, e.z-sim.ap.ils.z).length() < 100: r = e
		cleared = "ld"; last = _p("%s qülləsi: zolaq %s, enişə icazə verilir, külək %s", "%s tower: runway %s cleared to land, wind %s", "%s вышка: полоса %s, посадка разрешена, ветер %s") % [ic, r.n, wind_txt()]
