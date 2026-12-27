class_name Autopilot
extends RefCounted
## Avtopilot: HDG / NAV / LOC, ALT / VS / GS, avtomatik itələmə və avtomatik eniş (flare).
var fm: FlightModel
var on := false; var athr := false
var lat := "HDG"; var vert := "ALT"        # HDG|NAV|LOC, ALT|VS|GS|FLARE|ROLL
var sel_hdg := 0.0; var sel_alt := 5000.0; var sel_spd := 220.0; var sel_vs := 0.0   # hdg şəbəkə°, ft, kt, ft/dəq
var appr_armed := false
var floor_ft := -1000.0                    # relyefdən hesablanan minimum təhlükəsiz hündürlük (Sim._floor)
var route: Array = []; var leg := 0        # [[x,z],...]
var ils := {}                              # {x,z,h,crs} astana
var _thr_i := 0.0; var _pit_i := 0.0; var _vs_f := 0.0; var _was := false; var _loc_i := 0.0
signal missed
signal disengaged(reason: String)

static func adiff(a: float, b: float) -> float: return fposmod(a-b+180.0, 360.0)-180.0

func engage(v: bool) -> void:
	if v and (fm.on_ground or fm.broken): return
	if v and not on: _pit_i = deg_to_rad(fm.pitch_deg()); sel_hdg = fm.track_grid() if lat == "HDG" else sel_hdg
	on = v; appr_armed = appr_armed and v
	if not v: fm.in_pitch = 0; fm.in_roll = 0

func set_ils(x: float, z: float, h: float, crs: float) -> void: ils = {x=x, z=z, h=h, crs=crs}
## ILS sapmaları: [məsafə m (astanaya), yan m (sağ +), qlissada hündürlük fərqi m]
func ils_dev() -> Array:
	if ils.is_empty(): return [0.0, 0.0, 0.0]
	var c := deg_to_rad(ils.crs); var dx: float = fm.px-ils.x; var dz: float = fm.pz-ils.z
	var d := -(dx*sin(c)-dz*cos(c)); var l := dx*cos(c)+dz*sin(c)
	return [d, l, (fm.py+fm.gear_pts[1].y) - (ils.h + 15.0 + d*tan(deg_to_rad(3.0)))]

func update(dt: float) -> void:
	if athr: _speed(dt)
	if not on: return
	if fm.broken: engage(false); return
	if absf(fm.roll_deg()) > 50.0 or fm.stall: engage(false); disengaged.emit("AP OFF"); return
	var dv := ils_dev(); var hdg := fm.track_grid(); var V := maxf(fm.gs, 40.0)
	if appr_armed and not ils.is_empty():
		if lat != "LOC" and dv[0] > 500.0 and dv[0] < 45000.0 and absf(dv[1]) < 1800.0+dv[0]*0.02 and absf(adiff(hdg, ils.crs)) < 95.0: lat = "LOC"; _loc_i = 0.0
		if lat == "LOC" and vert in ["ALT", "VS"] and absf(dv[1]) < 700.0 and dv[2] > -25.0 and dv[2] < (450.0 if dv[0] > 12000.0 else 180.0) and dv[0] > 1500.0: vert = "GS"
	if lat == "LOC" and dv[0] < -600.0 and not fm.on_ground and vert in ["ALT", "VS"]:       # zolaq ötürülüb → yenidən yaxınlaşma
		appr_armed = false; lat = "HDG"; sel_hdg = ils.crs; missed.emit()
	# --- yan kanal
	var bank_t := 0.0
	match lat:
		"HDG": bank_t = clampf(adiff(sel_hdg, hdg)*1.1, -25, 25)
		"NAV":
			if leg < route.size():
				var w: Array = route[leg]; var dx: float = w[0]-fm.px; var dz: float = w[1]-fm.pz; var ds := Vector2(dx, dz).length(); var br := rad_to_deg(atan2(dx, -dz))
				if leg > 0:   # marşrut xəttini izləmə
					var o: Array = route[leg-1]; var u := Vector2(w[0]-o[0], w[1]-o[1]).normalized(); var xt: float = (fm.px-o[0])*(-u.y)+(fm.pz-o[1])*u.x; br = rad_to_deg(atan2(u.x, -u.y)) - clampf(xt/60.0, -40, 40)
				sel_hdg = fposmod(br, 360.0); bank_t = clampf(adiff(br, hdg)*1.2, -25, 25)
				if ds < V*22.0 and leg < route.size()-1: leg += 1
				elif ds < V*8.0: lat = "HDG"; sel_hdg = hdg
			else: lat = "HDG"
		"LOC":
			var it := clampf(-dv[1]/(maxf(dv[0], 2500.0)*0.05+130.0)*28.0, -40, 40)
			if absf(dv[1]) < 60: _loc_i = clampf(_loc_i-dv[1]*dt*0.004, -3, 3)
			bank_t = clampf(adiff(ils.crs+it+_loc_i, hdg)*1.5, -25, 25)
			if vert == "FLARE": bank_t = clampf(bank_t, -4, 4)
	if vert != "ROLL": fm.in_roll = clampf((bank_t-fm.roll_deg())*0.09 - fm.omega.z*-0.6*0.0, -0.9, 0.9)
	# --- şaquli kanal
	var vs_t := 0.0; var gh: float = fm.agl
	match vert:
		"ALT":
			var e := maxf(sel_alt, floor_ft)-fm.alt_ft(); var mx := 2600.0 if e > 0 else 2200.0
			vs_t = clampf(e*6.0, -mx, mx)
		"VS":
			vs_t = sel_vs
			if sel_vs < 0 and fm.alt_ft() < floor_ft+maxf(absf(fm.vs_fpm())*0.22, 60.0): vert = "ALT"
			if absf(sel_alt-fm.alt_ft()) < maxf(absf(fm.vs_fpm())*0.22, 60.0) and signf(sel_alt-fm.alt_ft()) == signf(sel_vs): vert = "ALT"
		"GS":
			vs_t = -V*tan(deg_to_rad(3.0))*196.85 - clampf(dv[2]*28.0, -900, 900)
			if gh < 19.0: vert = "FLARE"
		"FLARE": vs_t = -clampf(gh*36.0, 120.0, 680.0)
	if fm.on_ground and vert in ["FLARE", "GS"]: vert = "ROLL"
	if vert == "ROLL":
		fm.in_pitch = -0.05; fm.in_roll = 0.0; fm.in_yaw = clampf(-dv[1]*0.03+adiff(ils.crs, fm.hdg_grid())*0.11-rad_to_deg(-fm.omega.y)*0.05, -0.8, 0.8); return
	# sürət müdafiəsi: qalxanda sürət düşərsə burun aşağı
	if fm.cas/FlightModel.KT < sel_spd-12.0 and vs_t > 0: vs_t *= clampf(1.0-(sel_spd-12.0-fm.cas/FlightModel.KT)/15.0, 0.0, 1.0)
	_vs_f = lerpf(_vs_f, vs_t, clampf(dt*(1.2 if vert != "FLARE" else 4.0), 0, 1)) if _was else fm.vs_fpm(); _was = true
	var gp := rad_to_deg(asin(clampf((_vs_f-fm.vs_fpm())/196.85/V, -0.3, 0.3)))
	var qc := clampf(gp*(0.62 if vert != "FLARE" else 1.25) - rad_to_deg(fm.omega.x)*0.25, -2.2, 2.4 if vert != "FLARE" else 3.5); fm.in_pitch = clampf(qc/4.5, -0.6, 0.8)
	if absf(fm.in_pitch) < 0.031: fm.in_pitch = 0.031*signf(gp) if absf(gp) > 0.05 else 0.0

func _speed(dt: float) -> void:
	if not fm.engines_running(): return
	if vert == "FLARE" or vert == "ROLL" or (fm.on_ground and fm._td_t > 0.0): fm.throttle = move_toward(fm.throttle, 0.0, dt*0.35); return
	if fm.on_ground: return
	var lim: float = minf(sel_spd, fm.s.vmo-8.0); var tgt := lim*FlightModel.KT; var err := tgt-fm.cas
	if fm.mach > fm.s.crz: err = minf(err, (fm.s.crz-fm.mach)*300.0)
	var a := -fm.acc.z*0.0 + (fm.vel.normalized().dot(fm.basis*fm.acc+Vector3(0, -9.81, 0)) if fm.tas > 20 else 0.0)
	_thr_i = clampf(_thr_i+(err*0.10-a*0.55)*dt*0.10, 0.0, 1.0); fm.throttle = move_toward(fm.throttle, clampf(_thr_i+err*0.022-a*0.10, 0, 1), dt*0.35)
