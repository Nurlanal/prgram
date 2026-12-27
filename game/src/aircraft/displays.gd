class_name Displays
extends Node
## Kabinə ekranları: hər biri SubViewport + real vaxt çəkilən cihaz (PFD, ND, EWD, SD, STBY, FCU, kompas).
class Scr extends Control:
	var kind := ""; var sim: Node; var f: Font = load("res://assets/fonts/B612Mono-Bold.ttf")
	const GR := Color(.15, 1, .35); const CY := Color(.25, .9, 1); const MG := Color(1, .35, 1); const AM := Color(1, .65, .1); const WH := Color(.95, .96, .97); const RD := Color(1, .18, .12)
	func tx(p: Vector2, s: String, z: int, c := WH, al := 0) -> void:
		var w := f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, z).x; draw_string(f, Vector2(p.x-(w*.5 if al == 0 else (w if al == 1 else 0.0)), p.y+z*.36), s, HORIZONTAL_ALIGNMENT_LEFT, -1, z, c)
	func _draw() -> void:
		draw_rect(Rect2(Vector2.ZERO, size), Color(.004, .006, .008))
		if sim == null or sim.fm == null: return
		if not sim.power and kind != "comp": return
		call("_"+kind)
	func _horizon(c: Vector2, R: Vector2, pp: float) -> void:
		var fm: FlightModel = sim.fm; var pit := fm.pitch_deg(); var rl := deg_to_rad(fm.roll_deg()); var rc := Rect2(c-R, R*2)
		# üfüq çoxbucaqlısı kəsilir
		var up := Vector2(-sin(-rl), -cos(-rl)); up = Vector2(sin(-rl)*-1.0, -cos(rl)); up = Vector2(0, -1).rotated(-rl); var o := c-up*pit*pp; var rt := up.rotated(PI/2)
		var box := PackedVector2Array([c-R, c+Vector2(R.x, -R.y), c+R, c+Vector2(-R.x, R.y)]); draw_colored_polygon(box, Color(.04, .36, .72))
		var gnd := PackedVector2Array([o-rt*2000, o+rt*2000, o+rt*2000-up*4000, o-rt*2000-up*4000]); for p in Geometry2D.intersect_polygons(box, gnd): draw_colored_polygon(p, Color(.40, .24, .10))
		var a := o-rt*2000; var b := o+rt*2000; var hl := Geometry2D.intersect_polyline_with_polygon(PackedVector2Array([a, b]), box); for l in hl: draw_polyline(l, WH, 3)
		for d in range(-60, 65, 5):
			if d == 0: continue
			var q := o+up*d*pp; if q.distance_to(c) > R.y*.80: continue
			var w := R.x*(.26 if d % 10 == 0 else .13); draw_line(q-rt*w, q+rt*w, WH, 2)
			if d % 10 == 0: tx(q-rt*(w+20), str(absi(d)), 18); tx(q+rt*(w+20), str(absi(d)), 18)
		for d in [-45, -30, -20, -10, 0, 10, 20, 30, 45]: var v := Vector2(0, -1).rotated(deg_to_rad(d)); draw_line(c+v*R.y*.88, c+v*R.y*(.96 if d % 30 == 0 else .93), WH, 2)
		var v2 := up; draw_colored_polygon(PackedVector2Array([c+v2*R.y*.87, c+v2*R.y*.79+v2.rotated(PI/2)*9, c+v2*R.y*.79-v2.rotated(PI/2)*9]), Color.YELLOW)
	func _pfd() -> void:
		var fm: FlightModel = sim.fm; var ap: Autopilot = sim.ap; var c := Vector2(238, 262); var R := Vector2(132, 152); var pp := 7.6; _horizon(c, R, pp)
		# uçuş direktoru
		if ap.on or ap.appr_armed: var by := c.y-clampf(fm.in_pitch*70, -60, 60); var bx := c.x+clampf(fm.in_roll*70, -60, 60); draw_line(Vector2(c.x-62, by), Vector2(c.x+62, by), GR, 3); draw_line(Vector2(bx, c.y-62), Vector2(bx, c.y+62), GR, 3)
		for s in [-1, 1]: draw_polyline(PackedVector2Array([c+Vector2(s*95, 0), c+Vector2(s*45, 0), c+Vector2(s*45, 14)]), Color.BLACK, 11); draw_polyline(PackedVector2Array([c+Vector2(s*95, 0), c+Vector2(s*45, 0), c+Vector2(s*45, 14)]), Color.YELLOW, 6)
		draw_rect(Rect2(c-Vector2(5, 5), Vector2(10, 10)), Color.YELLOW)
		# sürət lenti
		var k: float = fm.cas/.514444; var x := 14.0; draw_rect(Rect2(x, c.y-170, 70, 340), Color(.17, .18, .2)); var px := 3.4
		var vs: float = fm.vstall_kt(); var vm: float = minf(fm.s.vmo, fm.s.flaps[fm.flap_idx][4]); 
		for v in range(int(maxf(30, k-50)/10)*10, int(k)+51, 10): var y := c.y-(v-k)*px; if absf(y-c.y) < 168: draw_line(Vector2(x+58, y), Vector2(x+70, y), WH, 2); if v % 20 == 0: tx(Vector2(x+52, y), "%03d" % v, 21, WH, 1)
		if not fm.on_ground: var y1 := clampf(c.y+(k-vs)*px, c.y-170, c.y+170); draw_rect(Rect2(x+72, y1, 8, c.y+170-y1), RD); var y2 := clampf(c.y-(vm-k)*px, c.y-170, c.y+170); draw_rect(Rect2(x+72, c.y-170, 8, y2-c.y+170), RD)
		if ap.athr or ap.on: var y := clampf(c.y-(ap.sel_spd-k)*px, c.y-168, c.y+168); draw_colored_polygon(PackedVector2Array([Vector2(x+70, y), Vector2(x+88, y-9), Vector2(x+88, y+9)]), CY)
		if fm.on_ground and fm.gs > 1: var y := c.y-(fm.vr_kt()-k)*px; if absf(y-c.y) < 168: tx(Vector2(x+84, y), "R", 20, CY, 2)
		draw_rect(Rect2(x, c.y-20, 66, 40), Color.BLACK); draw_rect(Rect2(x, c.y-20, 66, 40), Color.YELLOW, false, 2); tx(Vector2(x+60, c.y), "%03d" % int(maxf(k, 0)), 27, GR, 1)
		tx(Vector2(x+34, c.y+190), ".%02d" % int(fm.mach*100) if fm.mach > .5 else "%d" % int(ap.sel_spd), 20, GR if fm.mach > .5 else CY)
		# hündürlük lenti
		var al := fm.alt_ft(); x = 392; draw_rect(Rect2(x, c.y-170, 76, 340), Color(.17, .18, .2)); px = .34
		for v in range(int((al-500)/100)*100, int(al)+501, 100): var y := c.y-(v-al)*px; if absf(y-c.y) < 168: draw_line(Vector2(x, y), Vector2(x+10, y), WH, 2); if v % 500 == 0: tx(Vector2(x+70, y), "%d" % (v/100), 21, WH, 1)
		var ya := clampf(c.y-(ap.sel_alt-al)*px, c.y-168, c.y+168); draw_polyline(PackedVector2Array([Vector2(x+18, ya-14), Vector2(x, ya-14), Vector2(x, ya+14), Vector2(x+18, ya+14)]), CY, 3); tx(Vector2(x+38, c.y-188), "%d" % int(ap.sel_alt), 21, CY)
		draw_rect(Rect2(x-4, c.y-21, 88, 42), Color.BLACK); draw_rect(Rect2(x-4, c.y-21, 88, 42), Color.YELLOW, false, 2); tx(Vector2(x+80, c.y), "%05d" % int(al) if al >= 0 else "-%04d" % int(-al), 24, GR, 1); tx(Vector2(x+38, c.y+190), "STD" if al > 10000 else "QNH 1013", 15, CY)
		# variometr
		var vsf := fm.vs_fpm(); var yv := c.y-clampf(signf(vsf)*sqrt(absf(vsf)/6000)*150, -150, 150); draw_line(Vector2(511, c.y), Vector2(486, yv), GR, 4); for m in [500, 1000, 2000]: for s in [-1, 1]: draw_line(Vector2(482, c.y-s*sqrt(m/6000.0)*150), Vector2(490, c.y-s*sqrt(m/6000.0)*150), WH, 2)
		if absf(vsf) > 200: tx(Vector2(497, yv-15*signf(vsf)), "%02d" % int(absf(vsf)/100), 15, GR)
		if fm.agl < 760: tx(Vector2(c.x, c.y+R.y-22), "%d" % int(maxf(fm.agl/.3048, 0)), 28, GR if fm.agl > 60 else AM)
		# kurs
		var h: float = sim.hdg_mag(); draw_rect(Rect2(c.x-132, 462, 264, 38), Color(.17, .18, .2)); for v in range(int((h-24)/5)*5, int(h)+25, 5): var hx := c.x+(v-h)*5.4; if absf(hx-c.x) < 128: draw_line(Vector2(hx, 462), Vector2(hx, 470 if v % 10 else 474), WH, 2); if v % 10 == 0: tx(Vector2(hx, 486), "%02d" % int(fposmod(v, 360)/10), 17)
		draw_line(Vector2(c.x, 450), Vector2(c.x, 472), Color.YELLOW, 4); tx(Vector2(c.x, 440), "%03d" % (int(round(h)) % 360), 18, Color.YELLOW)
		# ILS
		if not ap.ils.is_empty() and ap.appr_armed:
			var dv := ap.ils_dev(); var lx := clampf(-dv[1]/maxf(dv[0]+3000, 500)/.044, -1, 1)*2; var gy := clampf(dv[2]/maxf(dv[0]+300, 300)/.0122, -1, 1)*2
			for i in [-2, -1, 1, 2]: draw_arc(c+Vector2(i*42, R.y+14), 5, 0, TAU, 12, WH, 2); draw_arc(c+Vector2(R.x+12, i*34), 5, 0, TAU, 12, WH, 2)
			var q := c+Vector2(lx*42, R.y+14); draw_colored_polygon(PackedVector2Array([q-Vector2(13, 0), q-Vector2(0, 8), q+Vector2(13, 0), q+Vector2(0, 8)]), MG); q = c+Vector2(R.x+12, gy*34); draw_colored_polygon(PackedVector2Array([q-Vector2(8, 0), q-Vector2(0, 13), q+Vector2(8, 0), q+Vector2(0, 13)]), MG); tx(Vector2(16, 476), "ILS %.1fNM" % (maxf(dv[0], 0)/1852), 16, MG, 2)
		# FMA
		draw_line(Vector2(0, 66), Vector2(512, 66), Color(.4, .4, .4), 1); for i in [1, 2, 3]: draw_line(Vector2(i*128, 4), Vector2(i*128, 62), Color(.4, .4, .4), 1)
		tx(Vector2(64, 18), ("THR IDLE" if fm.throttle < .05 else "SPEED") if ap.athr else "MAN THR", 20, GR if ap.athr else WH); tx(Vector2(192, 18), {"ALT": "ALT", "VS": "V/S %+d" % int(ap.sel_vs), "GS": "G/S", "FLARE": "FLARE", "ROLL": "ROLLOUT"}[ap.vert] if ap.on else "", 20, GR); tx(Vector2(320, 18), ap.lat if ap.on else "", 20, GR); tx(Vector2(256, 46), "LOC G/S" if ap.appr_armed and ap.vert != "GS" else "", 18, CY); tx(Vector2(448, 18), "AP1" if ap.on else "", 20, WH); tx(Vector2(448, 46), "A/THR" if ap.athr else "", 18, WH)
		if fm.stall and fmod(Time.get_ticks_msec()/1000.0, .5) < .3: tx(c+Vector2(0, -50), "STALL", 44, RD)
	## Yaxın məntəqələr 40 çəkilişdən bir seçilir (hər kadrda bütün siyahını gəzməmək üçün)
	var _near: Array = []; var _near_t := 0
	func _refresh_places(fm: FlightModel, rng: float) -> void:
		_near.clear(); var m := rng*1852.0*1.4
		for p in sim.places:
			if p[4] > (1 if rng <= 40 else 0) or _near.size() >= 14: break
			if absf(p[1]-fm.px) < m and absf(-p[2]-fm.pz) < m: _near.append([p[1], -p[2], sim.ascii(p[0])])
	func _nd() -> void:
		var fm: FlightModel = sim.fm; var c := Vector2(256, 400); var R := 320.0; var rng: float = sim.nd_range; var h := fm.hdg_grid(); var hm: float = sim.hdg_mag(); var sc := R/(rng*1852.0)
		for i in [.5, 1.0]: draw_arc(c, R*i, -PI*.86, -PI*.14, 60, Color(.6, .6, .62) if i == 1.0 else Color(.35, .35, .37), 2)
		for d in range(0, 360, 5): var a := deg_to_rad(d-hm-90); if absf(Autopilot.adiff(d, hm)) < 62: var v := Vector2(cos(a), sin(a)); draw_line(c+v*R, c+v*(R+(14 if d % 10 == 0 else 7)), WH, 2); if d % 30 == 0: tx(c+v*(R+28), "%d" % (d/10), 20)
		var P := func(x: float, z: float) -> Vector2: var v := Vector2(x-fm.px, z-fm.pz)*sc; return c+v.rotated(-deg_to_rad(h))
		var lim := func(q: Vector2) -> bool: return q.distance_to(c) < R*1.02 and q.y < 500
		for k in sim.airports: var A: Dictionary = sim.airports[k]; var q: Vector2 = P.call(A.c[0], -A.c[1]); if lim.call(q): draw_arc(q, 8, 0, TAU, 16, MG, 2); tx(q+Vector2(12, -10), k, 16, MG, 2); for r in A.runways: draw_line(P.call(r.a[0], -r.a[1]), P.call(r.b[0], -r.b[1]), WH, 3)
		if _near_t <= 0: _near_t = 40; _refresh_places(fm, rng)
		_near_t -= 1
		for p in _near: var q: Vector2 = P.call(p[0], p[1]); if lim.call(q): draw_rect(Rect2(q-Vector2(2, 2), Vector2(4, 4)), CY); tx(q+Vector2(8, 0), p[2], 13, Color(.4, .75, .85), 2)
		var rt: Array = sim.ap.route; for i in range(1, rt.size()): var a: Vector2 = P.call(rt[i-1][0], rt[i-1][1]); var b: Vector2 = P.call(rt[i][0], rt[i][1]); var cl := Geometry2D.intersect_polyline_with_polygon(PackedVector2Array([a, b]), PackedVector2Array([Vector2(8, 70), Vector2(504, 70), Vector2(504, 500), Vector2(8, 500)])); for l in cl: draw_polyline(l, GR if i >= sim.ap.leg else Color(.1, .4, .2), 3)
		draw_line(c, c+Vector2(0, -R).rotated(deg_to_rad(Autopilot.adiff(fm.track_grid(), h))), Color(.2, .8, .35, .6), 2)
		draw_line(c+Vector2(0, -26), c+Vector2(0, 26), Color.YELLOW, 5); draw_line(c+Vector2(-26, -4), c+Vector2(26, -4), Color.YELLOW, 5); draw_line(c+Vector2(-11, 20), c+Vector2(11, 20), Color.YELLOW, 4)
		tx(Vector2(8, 18), "GS", 17, WH, 2); tx(Vector2(38, 18), "%d" % int(fm.gs/.5144), 19, GR, 2); tx(Vector2(92, 18), "TAS", 17, WH, 2); tx(Vector2(134, 18), "%d" % int(fm.tas/.5144), 19, GR, 2)
		var w: Vector3 = fm.wind; tx(Vector2(8, 44), "%03d/%d" % [int(fposmod(rad_to_deg(atan2(-w.x, w.z))-Geo.MAGVAR, 360)), int(w.length()/.5144)], 19, GR, 2)
		var D: Dictionary = sim.dest(); if not D.is_empty(): var ds := Vector2(D.x-fm.px, D.z-fm.pz).length()/1852; tx(Vector2(504, 18), D.icao, 19, WH, 1); tx(Vector2(504, 42), "%.1f NM" % ds, 19, GR, 1); tx(Vector2(504, 66), "%d MIN" % int(ds/maxf(fm.gs/.5144, 60)*60), 17, GR, 1)
		tx(Vector2(8, 488), "%d NM" % int(rng), 17, CY, 2); draw_colored_polygon(PackedVector2Array([Vector2(256, 78), Vector2(249, 66), Vector2(263, 66)]), Color.YELLOW)
	func _dial(c: Vector2, r: float, v: float, col: Color, t: String, big := true) -> void:
		draw_arc(c, r, PI*.80, PI*2.05, 36, WH, 3); draw_arc(c, r, PI*1.95, PI*2.05, 8, RD, 5); var a := lerpf(PI*.80, PI*2.0, clampf(v, 0, 1.05)); draw_line(c+Vector2(cos(a), sin(a))*r*.2, c+Vector2(cos(a), sin(a))*r*1.05, col, 5); draw_rect(Rect2(c+Vector2(-8, 6), Vector2(88, 30)), Color(.1, .1, .11)); tx(c+Vector2(76, 21), t, 23 if big else 20, col, 1)
	func _ewd() -> void:
		var fm: FlightModel = sim.fm; for i in 2:
			var x := 118.0+i*230; var run: bool = fm.eng_state[i] == 2; var cl := GR if run else (AM if fm.eng_state[i] == 0 else CY); _dial(Vector2(x, 82), 62, fm.n1[i], cl, "%.1f" % (fm.n1[i]*100)); _dial(Vector2(x, 208), 46, fm.egt[i]/1000, cl, "%d" % int(fm.egt[i]), false); tx(Vector2(x, 278), "%.1f" % (fm.n2[i]*100), 22, cl); tx(Vector2(x, 308), "%d" % int(fm.ff[i]*3600), 22, cl)
			if fm.reverse and fm.on_ground: tx(Vector2(x, 50), "REV", 22, GR)
			if fm.eng_state[i] == 1: tx(Vector2(x, 148), "START", 17, CY)
		for q in [["N1 %", 90], ["EGT °C".replace("°", " "), 212], ["N2 %", 278], ["FF KG/H", 308]]: tx(Vector2(233, q[1]), q[0], 15, WH)
		draw_line(Vector2(10, 332), Vector2(502, 332), Color(.4, .4, .4), 1); var fi: int = fm.flap_idx; tx(Vector2(420, 40), "FLAPS", 16); tx(Vector2(465, 70), fm.s.fname[fi], 28, GR if absf(fm.flap_pos-fi) < .02 else CY)
		draw_line(Vector2(430, 100), Vector2(500, 100), Color(.4, .4, .4), 6); draw_line(Vector2(430, 100), Vector2(430+70*fm.flap_pos/4, 100), GR, 6); tx(Vector2(465, 140), "FOB", 16); tx(Vector2(465, 165), "%d" % int(fm.fuel), 21, GR); tx(Vector2(465, 187), "KG", 14, CY)
		var y := 352.0; for m in sim.alerts().slice(0, 7): tx(Vector2(14, y), m[0], 21, [GR, AM, RD, CY][m[1]], 2); y += 25
	func _sd() -> void:
		var fm: FlightModel = sim.fm; draw_set_transform(Vector2.ZERO, 0, Vector2(1, size.y/366.0)); tx(Vector2(256, 22), "WHEEL / F-CTL", 19, WH)
		for i in 3: var x: float = [256, 90, 422][i]; var y: float = [90, 150, 150][i]; var dn := fm.gear_pos > .98; var tr := fm.gear_pos > .02 and not dn; var cl := GR if dn else (RD if tr else Color(.3, .3, .3)); draw_colored_polygon(PackedVector2Array([Vector2(x-24, y), Vector2(x+24, y), Vector2(x, y+34)]), cl); tx(Vector2(x, y-16), ["N", "L", "R"][i], 18)
		tx(Vector2(256, 160), "GEAR "+("DOWN" if fm.gear_pos > .98 else ("UP" if fm.gear_pos < .02 else "TRANSIT")), 19, GR if fm.gear_pos > .98 or fm.gear_pos < .02 else AM); tx(Vector2(256, 190), "SPD BRK %d%%" % int(fm.spoiler_pos*100), 18, GR if fm.spoiler_pos < .02 else CY); tx(Vector2(256, 220), "PARK BRK ON" if fm.parking else ("BRAKE %d%%" % int(fm.brake*100)), 18, AM if fm.parking else GR)
		var g := Geo.inv(fm.px, -fm.pz); tx(Vector2(256, 262), "N%07.4f  E%08.4f" % g, 21, GR); tx(Vector2(256, 294), "GW %d KG   DIST %.1f NM" % [int(fm.mass()), fm.dist/1852], 18, WH); tx(Vector2(256, 326), "%02d:%02d LT   SAT %+d C" % [int(sim.wx.hour), int(fposmod(sim.wx.hour, 1)*60), int(fm.atm.t-273)], 18, CY)
	func _stby() -> void:
		_horizon(Vector2(128, 128), Vector2(100, 110), 5.0); var fm: FlightModel = sim.fm; draw_line(Vector2(70, 128), Vector2(110, 128), Color.YELLOW, 5); draw_line(Vector2(146, 128), Vector2(186, 128), Color.YELLOW, 5); draw_rect(Rect2(0, 110, 58, 36), Color.BLACK); tx(Vector2(54, 128), "%d" % int(fm.cas/.5144), 26, WH, 1); draw_rect(Rect2(186, 110, 70, 36), Color.BLACK); tx(Vector2(252, 128), "%d" % int(fm.alt_ft()), 22, WH, 1)
	func _fcu() -> void:
		var a: Autopilot = sim.ap; var s := [["%03d" % int(a.sel_spd), .10], ["%03d" % (int(round(sim.to_mag(a.sel_hdg))) % 360), .37], ["%05d" % int(a.sel_alt), .645], ["%+05d" % int(a.sel_vs) if a.vert == "VS" else "-----", .90]]
		for q in s: tx(Vector2(size.x*q[1], size.y*.5), q[0], int(size.y*.78), Color(1, .72, .30))
	## Pedestal: FMS marşrutu, radio və köklənmə pəncərələri (hamısı canlı qiymətlər)
	func _fms() -> void:
		var a: Autopilot = sim.ap; tx(Vector2(8, 16), "FMS  %s-%s" % [sim.plan.from, sim.plan.to if sim.plan.to != "" else "----"], 18, WH, 2)
		if a.route.size() < 2: tx(Vector2(8, 50), "NO ROUTE", 18, AM, 2); return
		var y := 46.0; var fm: FlightModel = sim.fm; var px := fm.px; var pz := fm.pz; var tot := 0.0
		for i in range(clampi(a.leg, 1, a.route.size()-1), a.route.size()):
			var w: Array = a.route[i]; var d := Vector2(w[0]-px, w[1]-pz); tot += d.length()/1852; px = w[0]; pz = w[1]
			if y < 170: tx(Vector2(8, y), "%s %03d° %5.1fNM" % ["RWY " if i == a.route.size()-1 else "WP%d " % i, int(round(sim.to_mag(rad_to_deg(atan2(d.x, -d.y))))) % 360, d.length()/1852], 18, MG if i == a.leg else GR, 2); y += 26
		tx(Vector2(8, 184), "TOTAL %.0f NM" % tot, 18, CY, 2)
	func _radio() -> void:
		var r: RadioCom = sim.radio; var c := r.current(); tx(Vector2(8, 16), "RADIO", 18, WH, 2); tx(Vector2(8, 52), "COM1 %07.3f" % r.com, 24, AM, 2)
		tx(Vector2(8, 88), "%s %s" % c if not c.is_empty() else "NO SIGNAL", 22, GR if not c.is_empty() else RD, 2); tx(Vector2(8, 122), "WIND "+r.wind_txt().replace("°", ""), 18, CY, 2); tx(Vector2(8, 154), {"to": "CLEARED TAKEOFF", "ld": "CLEARED LAND"}.get(r.cleared, "-"), 20, GR, 2)
	func _rmp() -> void:
		tx(Vector2(6, 16), "%07.3f" % sim.radio.com, 24, AM, 2); var a: Autopilot = sim.ap; tx(Vector2(6, 48), "ILS "+(sim.plan.to if not a.ils.is_empty() else "--"), 20, GR if a.lat == "LOC" else AM, 2); tx(Vector2(6, 80), "2000", 24, AM, 2)
	func _comp() -> void:
		draw_rect(Rect2(Vector2.ZERO, size), Color(.02, .02, .02)); var h: float = sim.hdg_mag(); for v in range(int((h-40)/10)*10, int(h)+41, 10): var x := size.x/2+(v-h)*3.0; draw_line(Vector2(x, 60), Vector2(x, 80), WH, 3); if v % 30 == 0: var q := int(fposmod(v, 360)); tx(Vector2(x, 38), {0: "N", 90: "E", 180: "S", 270: "W"}.get(q, str(q/10)), 34)
		draw_line(Vector2(size.x/2, 0), Vector2(size.x/2, 80), AM, 3)
const SZ := {"pfd": Vector2i(512, 512), "nd": Vector2i(512, 512), "ewd": Vector2i(512, 512), "sd": Vector2i(512, 366), "stby": Vector2i(256, 256), "fcu": Vector2i(512, 40), "comp": Vector2i(256, 128), "fms": Vector2i(256, 200), "radio": Vector2i(256, 200), "rmp": Vector2i(122, 96)}
var vp := {}; var mats := {}; var order: Array = []; var _i := 0; var _acc := 0.0; var rate := 30.0
func setup(sim: Node) -> void:
	for k in SZ:
		var v := SubViewport.new(); v.size = SZ[k]; v.disable_3d = true; v.render_target_update_mode = SubViewport.UPDATE_ONCE; v.transparent_bg = false; var s := Scr.new(); s.kind = k; s.sim = sim; s.size = SZ[k]; v.add_child(s); add_child(v); vp[k] = [v, s]
		var m := StandardMaterial3D.new(); m.albedo_color = Color(.01, .01, .012); m.roughness = .12; m.emission_enabled = true; m.emission_texture = v.get_texture(); m.emission = Color.BLACK; m.emission_operator = BaseMaterial3D.EMISSION_OP_ADD; m.emission_energy_multiplier = 1.0; mats["scr_"+k] = m; order.append(k)
	order = ["pfd", "nd", "pfd", "ewd", "pfd", "sd", "pfd", "stby", "pfd", "fcu", "pfd", "comp", "nd", "fms", "pfd", "radio", "pfd", "rmp"]
## Hər kadr yalnız bir ekran yenilənir → GPU yükü sabit qalır
func tick(dt: float, active: bool, bright: float) -> void:
	for k in mats: mats[k].emission_energy_multiplier = bright
	if not active: return
	_acc = minf(_acc+dt*rate, 1.5)
	if _acc >= 1.0:
		_acc -= 1.0
		var k: String = order[_i]; _i = (_i+1) % order.size(); vp[k][1].queue_redraw(); vp[k][0].render_target_update_mode = SubViewport.UPDATE_ONCE
