class_name FlightModel
extends RefCounted
## 6 sərbəstlik dərəcəli uçuş dinamikası (RK yox, 240 Hz yarım-implisit Eyler).
## Gövdə oxları Godot kimidir: +X sağ, +Y yuxarı, -Z irəli. Mövqe double: px=şərq, py=hündürlük, pz=-şimal.
signal touchdown(vs_fpm: float, g: float)
signal crashed(reason: String)
signal gear_moved(down: bool)
signal flaps_moved(idx: int)

const KT := 0.514444
const FT := 0.3048
const G := 9.80665

var id := "a320"; var s: Dictionary; var geom: Dictionary
var px := 0.0; var py := 0.0; var pz := 0.0
var vel := Vector3.ZERO           # dünya, m/s
var basis := Basis.IDENTITY
var omega := Vector3.ZERO         # gövdə, rad/s
var fuel := 8000.0; var payload := 12000.0
# idarə girişləri
var in_pitch := 0.0; var in_roll := 0.0; var in_yaw := 0.0   # -1..1 (pitch + = burun yuxarı)
var throttle := 0.0               # 0..1; reverse ayrıca
var reverse := false
var brake := 0.0; var parking := true
var flap_idx := 0; var flap_pos := 0.0
var gear_down := true; var gear_pos := 1.0
var spoiler := 0.0; var spoiler_pos := 0.0; var spoiler_armed := false
var autobrake := false
var steer_gain := 1.0
# mühərriklər: vəziyyət 0 sönük, 1 işə salınır, 2 işləyir, 3 dayanır
var eng_state := [0, 0]; var n1 := [0.0, 0.0]; var n2 := [0.0, 0.0]; var egt := [15.0, 15.0]; var ff := [0.0, 0.0]
# səthlər (vizual)
var elev := 0.0; var ail := 0.0; var rud := 0.0; var trim := 0.0
# vəziyyət
var on_ground := true; var gear_comp := [0.0, 0.0, 0.0]; var gear_contact := [false, false, false]
var alpha := 0.0; var beta := 0.0; var tas := 0.0; var cas := 0.0; var mach := 0.0; var gs := 0.0; var nz := 1.0; var qbar := 0.0
var stall := false; var buffet := 0.0; var agl := 0.0; var broken := false; var dist := 0.0; var time := 0.0
var wind := Vector3.ZERO; var turb := Vector3.ZERO; var turb_level := 0.0; var gust := Vector3.ZERO; var gust_w := Vector3.ZERO
var wet := 0.0                    # 0 quru .. 1 yaş, 1.5 qar
var assist := true                # uçuş kompüteri (stabilizasiya + limitlər)
var ground_fn: Callable           # (px,pz)->hündürlük
var atm := Atmos.at(0.0)
var _int_q := 0.0; var _roll_hold := 0.0; var _pitch_hold := 0.0; var _pitch_active := false; var _air_t := 0.0; var _rng := RandomNumberGenerator.new(); var _was_ground := true; var acc := Vector3.ZERO
var max_g := 1.0; var last_td := 0.0; var gear_pts: Array[Vector3] = []; var gear_static := []; var _kspr := []; var _cdmp := []

func setup(aid: String, g: Dictionary) -> void:
	id = aid; s = Specs.D[aid]; geom = g; _rng.seed = 42
	var n: Array = g.gear.nose; var m: Array = g.gear.main
	gear_pts = [Vector3(0, n[1], n[2]), Vector3(-m[0], m[1], m[2]), Vector3(m[0], m[1], m[2])]
	fuel = s.fuel * 0.45; payload = (s.mtow - s.oew - s.fuel*0.45) * 0.55
	# statik yük bölgüsü
	var base: float = absf(gear_pts[1].z - gear_pts[0].z); var nf: float = gear_pts[1].z / base
	for i in 3:
		var share: float = nf if i == 0 else (1.0-nf)*0.5
		var w: float = s.mtow*0.85*G*share; var travel := 0.22
		_kspr.append(w/travel); _cdmp.append(2.0*0.42*sqrt((w/travel)*(w/G)))
		gear_static.append(travel)

func mass() -> float: return s.oew + payload + fuel

func place(x: float, z: float, hdg_grid: float, h_ground: float) -> void:
	px = x; pz = z; basis = Basis(Vector3.UP, -deg_to_rad(hdg_grid)); vel = Vector3.ZERO; omega = Vector3.ZERO
	py = h_ground - gear_pts[1].y - 0.16*mass()/(s.mtow*0.85); on_ground = true; broken = false; dist = 0.0; time = 0.0; _was_ground = true; _air_t = 0.0

func place_air(x: float, z: float, h: float, hdg_grid: float, cas_kt: float) -> void:
	px = x; pz = z; py = h; basis = Basis(Vector3.UP, -deg_to_rad(hdg_grid)) * Basis(Vector3.RIGHT, deg_to_rad(3.0))
	atm = Atmos.at(h); var v := cas_kt*KT/sqrt(atm.sigma); vel = -Basis(Vector3.UP, -deg_to_rad(hdg_grid)).z*v; omega = Vector3.ZERO
	on_ground = false; _was_ground = false; _air_t = 99.0; gear_down = false; gear_pos = 0.0; parking = false; broken = false
	for i in 2: eng_state[i] = 2; n1[i] = 0.6; n2[i] = 0.85

func start_engine(i: int) -> void:
	if eng_state[i] == 0 or eng_state[i] == 3: eng_state[i] = 1
func stop_engine(i: int) -> void:
	if eng_state[i] != 0: eng_state[i] = 3
func engines_running() -> bool: return eng_state[0] == 2 and eng_state[1] == 2

func set_flaps(i: int) -> void:
	i = clampi(i, 0, 4)
	if i != flap_idx: flap_idx = i; flaps_moved.emit(i)
func toggle_gear() -> void:
	if on_ground: return
	gear_down = not gear_down; gear_moved.emit(gear_down)

func flap_val(k: int) -> float:
	var i := clampi(int(flap_pos), 0, 3); return lerpf(s.flaps[i][k], s.flaps[i+1][k], flap_pos-i)
func pitch_deg() -> float: return rad_to_deg(asin(clampf(-basis.z.y, -1, 1)))
func roll_deg() -> float: return rad_to_deg(atan2(-basis.x.y, basis.y.y))
func hdg_grid() -> float: return fposmod(rad_to_deg(atan2(-basis.z.x, basis.z.z)), 360.0)
func track_grid() -> float: return hdg_grid() if gs < 2.0 else fposmod(rad_to_deg(atan2(vel.x, -vel.z)), 360.0)
func vs_fpm() -> float: return vel.y/FT*60.0
func alt_ft() -> float: return py/FT
func vstall_kt(fi := -1) -> float:
	var cl: float = flap_val(3) if fi < 0 else s.flaps[fi][3]
	return sqrt(2.0*mass()*G/(1.225*s.area*cl))/KT
func vref_kt() -> float: return vstall_kt(4)*1.23 + 5.0
func v2_kt() -> float: return maxf(vstall_kt(s.to_flap)*1.2, 120.0)
func vr_kt() -> float: return v2_kt() - 6.0

func step(dt: float) -> void:
	if broken: return
	var n := 4; var h := dt/n
	_systems(dt); _turbulence(dt)
	for i in n: _integrate(h)
	time += dt; dist += gs*dt
	if on_ground: _air_t = 0.0
	else: _air_t += dt

func _systems(dt: float) -> void:
	flap_pos = move_toward(flap_pos, flap_idx, dt*0.16); gear_pos = move_toward(gear_pos, 1.0 if gear_down else 0.0, dt/9.0)
	var sp := spoiler
	if spoiler_armed and on_ground and gs > 15.0 and throttle < 0.1: sp = 1.0
	spoiler_pos = move_toward(spoiler_pos, sp, dt*1.2)
	if autobrake and on_ground and _was_ground and throttle < 0.1 and gs > 10.0 and _td_t > 0.0: brake = maxf(brake, 0.45)
	if _td_t > 0.0: _td_t += dt
	var sg: float = sqrt(atm.sigma)
	for i in 2:
		match eng_state[i]:
			0: n1[i] = move_toward(n1[i], 0, dt*0.03); n2[i] = move_toward(n2[i], 0, dt*0.04)
			1:
				n2[i] = move_toward(n2[i], 0.62, dt*0.030); 
				if n2[i] > 0.24: n1[i] = move_toward(n1[i], 0.21, dt*0.014)
				if n2[i] >= 0.615 and n1[i] >= 0.205: eng_state[i] = 2
			2:
				var idle := 0.21 + 0.10*clampf(py/11000.0, 0, 1); var tgt := idle + (1.0-idle)*throttle
				if reverse: tgt = 0.30 + 0.45*throttle if on_ground else idle
				var rate := 0.05 + 0.32*smoothstep(0.25, 0.65, n1[i]) if tgt > n1[i] else 0.22
				n1[i] = move_toward(n1[i], tgt, dt*rate); n2[i] = lerpf(n2[i], 0.62+0.38*pow(maxf((n1[i]-0.21)/0.79, 0.0), 0.6), clampf(dt*1.5, 0, 1))
			3:
				n1[i] = move_toward(n1[i], 0, dt*0.03); n2[i] = move_toward(n2[i], 0, dt*0.05)
				if n2[i] < 0.01: eng_state[i] = 0
		var lit: bool = eng_state[i] == 2 or (eng_state[i] == 1 and n2[i] > 0.24)
		var et: float = (430.0 + 470.0*n1[i]*n1[i] + (90.0 if eng_state[i] == 1 else 0.0)) if lit else 15.0
		egt[i] = lerpf(egt[i], et, clampf(dt*0.35, 0, 1))
		var th := absf(engine_thrust(i))
		ff[i] = (th*s.tsfc*(1.0+0.25*mach) + s.thrust*1.0e-6*0.9) if lit else 0.0   # kq/s
		fuel = maxf(fuel - ff[i]*dt, 0.0)
		if fuel <= 0.0 and eng_state[i] == 2: eng_state[i] = 3

func engine_thrust(i: int) -> float:
	if eng_state[i] != 2: return 0.0
	var x := clampf((n1[i]-0.18)/0.82, 0, 1); var lapse: float = pow(atm.sigma, 0.72)*(1.0 - 0.95*mach + 0.55*mach*mach)
	var t: float = s.thrust*(0.02+0.98*pow(x, 1.75))*lapse
	return -t*0.42 if reverse and on_ground else t

func _turbulence(dt: float) -> void:
	# birinci tərtib rəngli küy (sadələşdirilmiş Dryden)
	var L := clampf(agl*1.2+120.0, 120.0, 530.0); var V := maxf(tas, 30.0); var a := exp(-V*dt/L)
	var sig := turb_level*(0.5+0.5*clampf(tas/80.0, 0, 1))
	for k in 3: gust[k] = gust[k]*a + sig*sqrt(1.0-a*a)*_rng.randfn()
	for k in 3: gust_w[k] = gust_w[k]*exp(-V*dt/90.0) + sig*0.006*sqrt(1.0-exp(-2.0*V*dt/90.0))*_rng.randfn()
	turb = gust

func _integrate(dt: float) -> void:
	atm = Atmos.at(py); var m := mass(); var gh: float = ground_fn.call(px, pz) if ground_fn.is_valid() else 0.0
	agl = py - gh + gear_pts[1].y
	# sərhəd qatında külək azalır
	var wf := clampf(0.35 + 0.65*pow(clampf(agl/300.0, 0, 1), 0.3), 0, 1)
	var va := vel - wind*wf - turb*clampf(agl/30.0, 0.15, 1.0)
	var vb := basis.transposed()*va
	tas = va.length(); var u := maxf(-vb.z, 0.01); mach = tas/atm.a; cas = Atmos.cas(tas, atm); gs = Vector2(vel.x, vel.z).length()
	qbar = 0.5*atm.rho*tas*tas
	alpha = atan2(-vb.y, u) if tas > 3.0 else 0.0; beta = asin(clampf(vb.x/maxf(tas, 1.0), -1, 1)) if tas > 3.0 else 0.0
	var S: float = s.area; var b: float = s.span; var c: float = s.mac; var V := maxf(tas, 20.0)
	# --- qaldırma
	var comp := 1.0/sqrt(maxf(1.0-minf(mach, 0.80)**2*0.75, 0.3)); var cl0: float = 0.20 + flap_val(1); var clmax: float = flap_val(3)*(1.0-0.25*clampf(mach-0.3, 0, 1)); var a_s: float = (clmax-cl0)/(s.cla)+0.045
	var lin: float = cl0 + s.cla*comp*alpha; var post := smoothstep(a_s, a_s+0.10, alpha); var cl := lerpf(minf(lin, clmax*1.01), clmax*0.62*cos(alpha), post)
	if alpha < -0.22: cl = lerpf(cl, -0.7, smoothstep(-0.22, -0.4, alpha))
	stall = alpha > a_s and not on_ground and tas > 20.0; buffet = smoothstep(a_s-0.035, a_s+0.04, alpha) if tas > 30.0 else 0.0
	var ge := clampf((agl+4.0)/b, 0.05, 1.0); var kge := (16.0*ge)**2/(1.0+(16.0*ge)**2)
	cl *= 1.0-0.42*spoiler_pos*(1.0 if on_ground else 0.55)
	var md: float = s.mmo+0.015-0.10*maxf(cl-0.5, 0); var wave := 20.0*pow(maxf(mach-md+0.09, 0.0), 4.0)*3.0 + 0.9*maxf(mach-md, 0.0)
	var cd: float = s.cd0 + s.k*(cl-0.1)**2*kge + flap_val(2) + 0.018*gear_pos + 0.050*spoiler_pos + 0.25*post + wave
	var cy := -0.85*beta + 0.17*rud
	# --- idarəetmə qanunu
	_control(dt, a_s, V)
	var p := -omega.z; var q := omega.x; var r := -omega.y      # sağa meyl +, burun yuxarı +, burun sağa +
	var pw := p + gust_w.z; var qw := q + gust_w.x; var rw := r + gust_w.y
	# --- momentlər
	var tail := 1.0 - 0.5*post
	var cm := 0.045 - 1.05*(alpha) - 22.0*qw*c/(2*V) + 1.5*(elev+trim)*tail - 0.35*post - 0.02*flap_val(1) + 0.012*gear_pos*0.0
	var crl := -0.10*beta - 0.48*pw*b/(2*V)*(1.0-0.7*post) + 0.12*rw*b/(2*V) + 0.115*ail*(1.0-0.55*post)*(1.0-0.4*clampf(mach-0.5, 0, 0.4)/0.4) + 0.012*rud + 0.03*post*sin(time*2.3)
	var cn := 0.145*beta - 0.24*rw*b/(2*V) - 0.03*pw*b/(2*V) + 0.095*rud - 0.006*ail
	var qS := qbar*S
	var F := Vector3.ZERO; var M := Vector3.ZERO
	if tas > 1.0:
		var dir := vb/tas; var lift_dir := Vector3.RIGHT.cross(dir).normalized()*1.0
		if lift_dir.y < 0: lift_dir = -lift_dir
		F += -dir*(cd*qS) + lift_dir*(cl*qS) + Vector3(cy*qS, 0, 0)
		M += Vector3(cm*qS*c, -cn*qS*b, -crl*qS*b)
	# --- itələmə
	var e: Array = geom.engine
	for i in 2:
		var t := engine_thrust(i); var pt := Vector3(e[0]*(-1 if i == 0 else 1), e[1], e[2]); var f := Vector3(0, 0, -t); F += f; M += pt.cross(f)*Vector3(0.35, 1, 1)
	# --- şassi
	var any := false; var bt := basis.transposed()
	if agl < 12.0:
		for i in 3:
			var ap := gear_pts[i]; var ext := gear_pos
			if ext < 0.98: ap.y = lerpf(-geom.dims.fh*0.5, ap.y, ext*0.0)
			var wp := basis*ap; var wh: float = ground_fn.call(px+wp.x, pz+wp.z) if ground_fn.is_valid() else 0.0
			var pen := wh - (py + wp.y); gear_contact[i] = pen > 0.0 and gear_pos > 0.98; gear_comp[i] = clampf(pen, 0.0, 0.5)
			if pen <= 0.0: continue
			any = true
			var pv := vel + basis*(omega.cross(ap)); var cv := -pv.y
			var fn: float = maxf(_kspr[i]*pen + _cdmp[i]*cv, 0.0)
			if pen > 0.42: fn += _kspr[i]*8.0*(pen-0.42)
			var fwd := (-basis.z*Vector3(1, 0, 1)).normalized()
			if i == 0: fwd = fwd.rotated(Vector3.UP, -_steer())
			var side := fwd.cross(Vector3.UP); var vf := pv.dot(fwd); var vs := pv.dot(side)
			var mu_s := 0.75/(1.0+wet*0.65)*clampf(1.0-gs*wet*0.002, 0.5, 1.0); var mu_b := (0.52/(1.0+wet*0.85)) if i > 0 else 0.0
			var bk := 1.0 if parking else brake; var ld := 0.016 + mu_b*bk
			if gear_pos < 0.98: ld = 0.45; mu_s = 0.5
			var ffw := -clampf(vf/0.12, -1, 1)*ld*fn; var fsd := -clampf(vs/(0.10*maxf(absf(vf), 1.6)+0.05), -1, 1)*mu_s*fn
			var wf3 := Vector3.UP*fn + fwd*ffw + side*fsd; var lf := bt*wf3
			F += lf; M += ap.cross(lf)
			if not on_ground and _air_t > 1.5 and i > 0 and not _was_ground: _land(cv)
	on_ground = any
	if any: _was_ground = true
	elif _air_t > 1.5: _was_ground = false; _td_t = 0.0
	# --- gövdə toxunuşu
	if agl < 25.0: _hull(gh)
	# --- inteqrasiya
	acc = basis*F/m; nz = (F/m).y/G; max_g = maxf(max_g, nz)
	vel += (acc + Vector3(0, -G, 0))*dt
	px += vel.x*dt; py += vel.y*dt; pz += vel.z*dt
	var I: Vector3 = Vector3(s.inertia[1], s.inertia[2], s.inertia[0])*(0.6+0.4*m/s.mtow); var w2 := omega
	omega += ((M - w2.cross(I*w2))/I)*dt
	if on_ground and gs < 0.4 and (parking or brake > 0.5): vel.x *= 0.96; vel.z *= 0.96; omega.y *= 0.9
	if omega.length() > 3.0: omega = omega.normalized()*3.0
	var ang := omega.length()*dt
	if ang > 1e-9: basis = (basis*Basis(omega.normalized(), ang)).orthonormalized()

var _td_t := 0.0; var crash_on := true       # parametr: "Qəza aktiv"
func _land(cv: float) -> void:
	_was_ground = true; last_td = cv/FT*60.0; _td_t = 0.01; touchdown.emit(last_td, nz)
	if cv > 6.1 and crash_on: _crash("reason_hard")

func _steer() -> float:
	return deg_to_rad(lerpf(68.0, 5.0, clampf(gs/35.0, 0, 1)))*in_yaw*steer_gain

func _hull(gh: float) -> void:
	var d: Dictionary = geom.dims
	var pts := [Vector3(0, -d.fh*0.45, d.nose+2.0), Vector3(0, -d.fh*0.5, 0), Vector3(0, 0.05*d.fh, d.tail-1.0), Vector3(geom.wingtip[0], geom.wingtip[1], geom.wingtip[2]), Vector3(-geom.wingtip[0], geom.wingtip[1], geom.wingtip[2])]
	for i in pts.size():
		var w: Vector3 = basis*pts[i]; var h: float = ground_fn.call(px+w.x, pz+w.z)
		if py+w.y < h:
			if gear_pos < 0.98 and i == 1 and absf(vel.y) < 4.5 and gs > 5.0:
				continue
			if crash_on: _crash(["r_nose", "r_belly", "r_tail", "r_wing", "r_wing"][i]); return
			# qəza söndürülübsə: gövdə yerin üstünə qaytarılır və tədricən düzəldilir
			py += h-py-w.y; vel.y = maxf(vel.y, 0.0); vel *= 0.998; var fl := Basis(Vector3.UP, -deg_to_rad(hdg_grid())); basis = basis.slerp(fl, 0.02).orthonormalized(); omega *= 0.95

func _crash(r: String) -> void:
	if broken: return
	broken = true; vel = Vector3.ZERO; omega = Vector3.ZERO; crashed.emit(r)

func _control(dt: float, a_s: float, V: float) -> void:
	var p := -omega.z; var q := omega.x; var r := -omega.y; var qs := clampf(9500.0/maxf(qbar, 900.0), 0.18, 2.2)
	var e_c: float; var a_c: float; var r_c: float
	var air := not on_ground and _air_t > 0.6
	if assist and air:
		var bank := deg_to_rad(roll_deg()); var pit := deg_to_rad(pitch_deg())
		# tanqaj: mərkəzdə — trayektoriya saxlanır; hərəkətdə — sürət əmri
		var qcmd := in_pitch*deg_to_rad(4.5)
		if absf(in_pitch) < 0.03 and absf(bank) < 0.6:
			if not _pitch_active: _pitch_hold = pit + q*0.35; _pitch_active = true
			qcmd = clampf((_pitch_hold-pit)*1.1, -0.05, 0.05)
		else: _pitch_active = false
		qcmd += G/V*(1.0/maxf(cos(bank), 0.5)-cos(bank))*0.95                       # döngüdə kompensasiya
		if alpha > a_s-0.045: qcmd = minf(qcmd, (a_s-0.045-alpha)*1.6)               # alfa müdafiəsi
		if cas > (s.vmo+8.0)*KT: qcmd = maxf(qcmd, 0.02)                             # sürət müdafiəsi
		if pit > deg_to_rad(28): qcmd = minf(qcmd, (deg_to_rad(28)-pit)*1.5)
		if pit < deg_to_rad(-15): qcmd = maxf(qcmd, (deg_to_rad(-15)-pit)*1.5)
		var err := qcmd-q; _int_q = clampf(_int_q+err*dt*3.2*qs, -0.7, 0.7); e_c = clampf(_int_q + err*1.9*qs, -1, 1)
		# krenləmə: əmr dərəcə/s, 33°-dən sonra avtomatik geri
		var pcmd := in_roll*deg_to_rad(15.0)
		if absf(in_roll) < 0.03:
			if absf(bank) < deg_to_rad(2.0): pcmd = -bank*0.6
			elif absf(bank) > deg_to_rad(33): pcmd = -signf(bank)*(absf(bank)-deg_to_rad(33))*0.8
		if absf(bank) > deg_to_rad(60) and signf(in_roll) == signf(bank): pcmd = 0.0
		a_c = clampf((pcmd-p)*3.4*qs, -1, 1)
		r_c = clampf(in_yaw*0.55 + (G/V*sin(bank)-r)*1.4 + beta*1.1, -1, 1)
	else:
		_pitch_active = false; _int_q = lerpf(_int_q, 0.0, dt*2) if on_ground else _int_q
		var k := clampf(qs*1.2, 0.3, 1.0); e_c = clampf(in_pitch*k + _int_q - q*0.9*k*(1.0 if assist else 0.0), -1, 1); a_c = clampf(in_roll*k - (p*1.4 if assist else 0.0), -1, 1); r_c = clampf(in_yaw*0.75 - (r*1.2 if assist else 0.0), -1, 1)
	if assist and agl < 14.0 and vel.y < 6.0:                                        # quyruq zərbəsindən qorunma
		var pd := pitch_deg()+rad_to_deg(q)*1.1; if pd > 6.0: e_c = minf(e_c, clampf((9.0-pd)*0.30, -1.0, 1.0)); _int_q = clampf(_int_q, -0.2, 0.1)
	var lim := 0.42; elev = move_toward(elev, e_c*lim, dt*1.1); ail = move_toward(ail, a_c, dt*3.0); rud = move_toward(rud, r_c*0.75, dt*1.4)
