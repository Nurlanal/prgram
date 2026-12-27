class_name SimAudio
extends Node
## Mühərrik səsi N1-dən asılı üç qatla qarışdırılır; mühit, külək və xəbərdarlıqlar ayrıca.
var P := {}; var V := AudioStreamPlayer.new(); var _said := {}; var _ra := 9999.0; var _cool := 0.0; var _q: Array = []
func _loop(n: String) -> void: var a := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://assets/audio/%s.ogg" % n).duplicate(); s.loop = true; a.stream = s; a.volume_db = -80; add_child(a); a.play(randf()*3); P[n] = a
func _ready() -> void:
	for n in ["eng_rumble", "eng_fan", "eng_buzz", "wind", "rain", "cabin", "roll", "turb", "airport"]: _loop(n)
	add_child(V)
func one(n: String, db := 0.0, pitch := 1.0) -> void: var a := AudioStreamPlayer.new(); a.stream = load("res://assets/audio/%s.ogg" % n); a.volume_db = db+linear_to_db(maxf(Cfg.d.vol*Cfg.d.vol_env, .001)); a.pitch_scale = pitch; add_child(a); a.play(); a.finished.connect(a.queue_free)
func say(n: String, gap := 4.0) -> void:
	var t := Time.get_ticks_msec()/1000.0
	if _said.get(n, -99.0)+gap > t: return
	_said[n] = t; if _q.size() < 3: _q.append(n)
func _mix(n: String, v: float, pitch := 1.0) -> void: P[n].volume_db = linear_to_db(clampf(v*Cfg.d.vol, .00001, 1.5)); P[n].pitch_scale = clampf(pitch, .2, 3.0)
func stop_all() -> void: for n in P: P[n].stop()
func tick(dt: float, fm: FlightModel, inside: bool, wx: Weather, near_apt: float) -> void:
	var n: float = maxf(fm.n1[0], fm.n1[1]); var n2: float = maxf(fm.n2[0], fm.n2[1]); var o := .42 if inside else 1.0; var e: float = Cfg.d.vol_eng; var m: float = Cfg.d.vol_env; var rv := 1.35 if fm.reverse and fm.on_ground and n > .3 else 1.0
	_mix("eng_rumble", o*e*rv*(.10*smoothstep(.02, .2, n)+.85*pow(n, 1.6)), .55+.75*n); _mix("eng_fan", o*e*(.16*smoothstep(.05, .5, n2)+.34*pow(n, 1.3))*(.6 if inside else 1.0), .32+.55*n2+.55*n); _mix("eng_buzz", o*e*.75*smoothstep(.72, .97, n), .5+.55*n)
	var q := clampf(fm.cas/170.0, 0, 1.2); _mix("wind", m*(.75*q*q*(.8 if inside else .55)+.15*fm.gear_pos*q+.18*fm.flap_pos/4*q+.25*fm.spoiler_pos*q), .7+.5*q); _mix("rain", m*wx.cur.rain*(.55+.35*q), 1.0+.2*q); _mix("cabin", m*(.20 if inside else 0.0)*(1.0 if n2 > .2 or not fm.on_ground else .5)); _mix("roll", m*(clampf(fm.gs/65, 0, 1)*.8 if fm.on_ground else 0.0), .6+fm.gs/90); _mix("turb", m*clampf(fm.turb_level*.12*q+fm.buffet*.8, 0, .9)); _mix("airport", m*near_apt*(.12 if inside else .4))
	_cool -= dt; _alerts(fm)
	if not V.playing and not _q.is_empty(): V.stream = load("res://assets/audio/v_%s.ogg" % _q.pop_front()); V.volume_db = linear_to_db(maxf(Cfg.d.vol*Cfg.d.vol_alert, .001)); V.play()
func _alerts(fm: FlightModel) -> void:
	var ra := fm.agl/.3048; var vs := fm.vs_fpm(); if fm.broken: return
	if not fm.on_ground and fm._air_t > 8.0:
		if vs < -100: for a in [1000, 500, 100, 50, 40, 30, 20, 10]: if _ra > a and ra <= a: say(str(a), 12)
		if _ra > 20 and ra <= 18 and fm.throttle > .06: say("retard", 8)
		if fm.stall: say("stall", 2.0)
		elif ra < 2300 and ra > 20 and vs < -(1450+ra*1.5): say("pullup", 2.2)
		elif ra < 2300 and ra > 30 and vs < -(1050+ra*.9): say("sink", 3)
		if ra < 700 and vs < -200 and fm.cas/.5144 < 190: if fm.gear_pos < .5: say("gear", 5) 
		elif ra < 240 and ra > 60 and vs < -200 and fm.flap_idx < 3 and fm.gear_pos > .5: say("flaps", 6)
		if fm.cas/.5144 > fm.s.vmo+6 or (fm.cas/.5144 > fm.s.flaps[fm.flap_idx][4]+6): say("over", 4)
	_ra = ra
