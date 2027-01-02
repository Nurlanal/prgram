class_name Hud extends Control
## Toxunma idarəsi və ekran göstəriciləri. Bütün işarələr vektorla çəkilir; düymələrin yeri, ölçüsü, şəffaflığı dəyişilə bilir.
signal pause
signal edited
## id: [tərəf (L/R), kənardan x, aşağıdan y, radius]
const B := {
	sprint = ["L", 300, 205, 36], crouch = ["L", 318, 104, 36], prone = ["L", 408, 62, 32],
	fire = ["R", 128, 196, 58], aim = ["R", 262, 246, 42], reload = ["R", 250, 138, 36], jump = ["R", 118, 74, 38], leanr = ["R", 330, 62, 30], leanl = ["R", 406, 62, 30],
	weapon = ["R", 62, 322, 32], torch = ["R", 142, 334, 30], kit = ["R", 222, 342, 30], use = ["R", 430, 236, 42], pause = ["T", 52, 44, 24]}
const JOY := ["L", 156, 178, 92]
var g: Game
var t := {}                 # barmaq indeksi → {k, p, s}
var joy := Vector2.ZERO
var joy_c := Vector2.ZERO
var joy_on := false
var sprint_on := false
var info: Control
var sv: SubViewport
var pad: Control
var tex: TextureRect
var edit := false
var drag := ""
var sub := ["", "", 0.0, 0.0]
var obj := ""
var obj_t := 0.0
var toast := ""
var toast_t := 0.0
var hits: Array = []
var ins := Vector4.ZERO
var touch := true
var _h := 0
var clock0 := 0.0
var hit_t := 0.0
var _hits0 := 0

func _ready() -> void:
	Look.fonts(); set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; info = Control.new(); info.set_anchors_and_offsets_preset(PRESET_FULL_RECT); info.mouse_filter = MOUSE_FILTER_IGNORE; add_child(info); info.draw.connect(_info); touch = OS.has_feature("mobile") or "--touch" in OS.get_cmdline_user_args()
	sv = SubViewport.new(); sv.transparent_bg = true; sv.disable_3d = true; sv.size_2d_override_stretch = true; sv.render_target_update_mode = SubViewport.UPDATE_DISABLED; add_child(sv); pad = Control.new(); sv.add_child(pad); pad.draw.connect(_pad); tex = TextureRect.new(); tex.texture = sv.get_texture(); tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tex.stretch_mode = TextureRect.STRETCH_SCALE; tex.mouse_filter = MOUSE_FILTER_IGNORE; var pm := CanvasItemMaterial.new(); pm.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA; tex.material = pm; add_child(tex); tex.set_anchors_and_offsets_preset(PRESET_FULL_RECT); move_child(tex, 0)
	resized.connect(_safe); Cfg.changed.connect(redraw); _safe()

func redraw() -> void:
	if sv == null or size.x < 1: return
	var k := clampf(DisplayServer.window_get_size().y / maxf(1, size.y), .5, 1.5); var z := Vector2i(size * k)
	if sv.size != z: sv.size = z; sv.size_2d_override = Vector2i(size); pad.size = size
	pad.queue_redraw(); sv.render_target_update_mode = SubViewport.UPDATE_ONCE

func bind(game: Game) -> void:
	g = game; g.say.connect(func(w, s, n): sub = [w, s, n, n]); g.objective.connect(func(s): obj = s; obj_t = 0); g.toast.connect(func(s): toast = s; toast_t = 2.6); g.player.hurt_sig.connect(func(p): hits.append([p, 1.0]))

func _safe() -> void:
	var w := DisplayServer.window_get_size(); var s := DisplayServer.get_display_safe_area(); var k := size.x / maxf(1, w.x)
	ins = Vector4(s.position.x, s.position.y, w.x - s.end.x, w.y - s.end.y).clamp(Vector4.ZERO, Vector4.ONE * 160) * k if OS.has_feature("mobile") else Vector4.ZERO
	redraw()

func at(id: String) -> Vector2:
	var b: Array = JOY if id == "joy" else B[id]; var x: float = b[1]; var y: float = b[2]; if Cfg.d.hud.has(id): x = Cfg.d.hud[id][0]; y = Cfg.d.hud[id][1]
	var z: float = Cfg.d.hud_size; var left: bool = (b[0] == "L") != (Cfg.d.left and b[0] != "T"); if b[0] == "T": return Vector2(size.x - x - ins.z, y + ins.y)
	return Vector2(x * z + ins.x if left else size.x - x * z - ins.z, size.y - y * z - ins.w)
func rad(id: String) -> float: return (JOY[3] if id == "joy" else B[id][3]) * (Cfg.d.hud_size if id != "pause" else 1.0)

func shown(id: String) -> bool:
	if edit or g == null: return true
	match id:
		"use": return g.near != null
		"kit": return g.player.kits > 0 and g.player.hp < 99
		"fire", "aim", "reload", "weapon": return g.player.can_shoot
	return true

func pick(p: Vector2) -> String:
	var best := ""; var bd := 1e9
	for id in B:
		if not shown(id): continue
		var q := p.distance_to(at(id)) / (rad(id) * 1.22); if q < 1 and q < bd: bd = q; best = id
	return best

func release_all() -> void:
	t.clear(); joy = Vector2.ZERO; joy_on = false; sprint_on = false
	if g: g.player.fire = false; g.player.mv = Vector2.ZERO; g.player.want_sprint = false; g.holding = false
	redraw()

func _input(e: InputEvent) -> void:
	if not is_visible_in_tree(): return
	if edit: _edit(e); return
	if e is InputEventScreenTouch:
		if e.pressed: _down(e.index, e.position)
		elif t.has(e.index): _up(e.index)
	elif e is InputEventScreenDrag and t.has(e.index):
		var k: Dictionary = t[e.index]
		if k.k == "joy":
			var v: Vector2 = e.position - joy_c; var R := rad("joy") * .8; if v.length() > R * 1.25: joy_c += v - v.normalized() * R * 1.25; v = e.position - joy_c
			joy = (v / R).limit_length(1)
		elif k.k in ["look", "fire", "aim"]: _look(e.relative)
	elif not touch: _desktop(e)

func _look(r: Vector2) -> void:
	var v := r * .0042 * 720.0 / maxf(480, size.y) * float(Cfg.d.sens); if g.player.vm.ads > .5: v *= float(Cfg.d.ads_sens)
	if Cfg.d.invert: v.y = -v.y
	if Cfg.d.aim_assist: v *= _friction()
	g.player.add_look(v)

## nişan yaxınlığında rəqib görünəndə toxunma bir az yavaşıyır (avtomatik nişan deyil)
func _friction() -> float:
	var f := -g.player.aim_basis().z; var o: Vector3 = g.player.eye()
	for e in g.foes:
		if not e.alive() or e.D > 90: continue
		var v: Vector3 = e.global_position + Vector3.UP * 1.1 - o; var a := f.angle_to(v); if a < .05 + .5 / maxf(4, v.length()) and g.los(o, o + v): return .58
	return 1.0

func _down(i: int, p: Vector2) -> void:
	var id := pick(p); var left := p.x < size.x * .42; if Cfg.d.left: left = p.x > size.x * .58
	if id == "": id = "joy" if left and not joy_on and p.y > size.y * .25 else "look"
	t[i] = {k = id}; var P := g.player
	match id:
		"joy": joy_on = true; joy_c = p; joy = Vector2.ZERO
		"fire": P.fire = true; P.fire_p = true
		"sprint": sprint_on = not sprint_on
		"use": g.holding = true
		"look": pass
		_: act(id)
	redraw()

func act(id: String) -> void:
	var P := g.player
	match id:
		"aim": P.aim = not P.aim
		"reload": P.reload()
		"jump": P.jump()
		"crouch": P.set_stance(1)
		"prone": P.set_stance(2)
		"weapon": P.next_weapon()
		"torch": P.toggle_torch()
		"kit": P.use_kit()
		"leanl": P.lean_cmd(-1)
		"leanr": P.lean_cmd(1)
		"pause": pause.emit()

func _up(i: int) -> void:
	var id: String = t[i].k; t.erase(i)
	match id:
		"joy": joy_on = false; joy = Vector2.ZERO; sprint_on = false
		"fire": g.player.fire = false
		"use": g.holding = false
	redraw()

func _edit(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed:
			drag = pick(e.position)
			if drag == "" and e.position.distance_to(at("joy")) < rad("joy"):
				drag = "joy"
		else: drag = ""; Cfg.save()
	elif e is InputEventScreenDrag and drag != "" and drag != "pause":
		var b: Array = JOY if drag == "joy" else B[drag]; var z: float = Cfg.d.hud_size; var left: bool = (b[0] == "L") != Cfg.d.left
		Cfg.d.hud[drag] = [clampf((e.position.x - ins.x if left else size.x - ins.z - e.position.x) / z, 30, size.x * .5), clampf((size.y - ins.w - e.position.y) / z, 30, size.y - 60)]; redraw()

func _desktop(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED: g.player.add_look(e.relative * .0018 * float(Cfg.d.sens) * (float(Cfg.d.ads_sens) if g.player.vm.ads > .5 else 1.0))
	elif e is InputEventMouseButton:
		if e.button_index == 1: g.player.fire = e.pressed; g.player.fire_p = e.pressed or g.player.fire_p
		elif e.button_index == 2: g.player.aim = e.pressed
	elif e is InputEventKey and not e.echo:
		if e.keycode == KEY_E: g.holding = e.pressed
		elif e.pressed:
			var m := {KEY_R: "reload", KEY_SPACE: "jump", KEY_C: "crouch", KEY_Z: "prone", KEY_1: "weapon", KEY_F: "torch", KEY_H: "kit", KEY_Q: "leanl", KEY_X: "leanr"}; if m.has(e.keycode): act(m[e.keycode])

func _process(dt: float) -> void:
	if not is_visible_in_tree() or g == null or edit: return
	var P := g.player
	if touch:
		P.mv = joy if joy.length() > .14 else Vector2.ZERO; P.want_sprint = (sprint_on or joy.y < -.96 and absf(joy.x) < .35) and joy.y < -.3
		if Cfg.d.gyro: var r := Input.get_gyroscope(); P.add_look(Vector2(-r.y, -r.x) * dt * float(Cfg.d.gyro_sens) * (.7 if P.vm.ads > .5 else 1.0))
	elif g.playing and not get_meta("bot", false): P.mv = Vector2(int(Input.is_key_pressed(KEY_D)) - int(Input.is_key_pressed(KEY_A)), int(Input.is_key_pressed(KEY_S)) - int(Input.is_key_pressed(KEY_W))); P.want_sprint = Input.is_key_pressed(KEY_SHIFT)
	sub[2] -= dt; obj_t += dt; toast_t -= dt; hit_t -= dt; if P.hits != _hits0: _hits0 = P.hits; hit_t = .16
	for h in hits: h[1] -= dt * .8
	hits = hits.filter(func(h): return h[1] > 0)
	var s := hash([P.stance, P.aim, P.torch_on, P.lean_to, P.kits, P.w, sprint_on, g.near != null, shown("kit"), P.can_shoot]); if s != _h: _h = s; redraw()
	if Engine.get_process_frames() % 2 == 0 or hit_t > 0: info.queue_redraw()

# ---------- çəkim
## Düymələr ayrıca şəkilə çəkilir, yalnız vəziyyət dəyişəndə yenilənir: hər kadrda 140 əvəzinə 1 çəkiliş.
func _pad() -> void:
	if not touch and not edit: return
	var a: float = Cfg.d.hud_alpha; var c := Color(Look.BONE, a); var P: Player = g.player if g else null
	var jc := joy_c if joy_on else at("joy"); var R := rad("joy"); pad.draw_arc(jc, R, 0, TAU, 56, Color(c, a * .5), 1.6, true)
	for i in 4: var d := Vector2.UP.rotated(i * PI / 2); pad.draw_line(jc + d * R * .86, jc + d * R * .95, Color(c, a * .7), 2, true)
	var down := {}; for k in t: down[t[k].k] = true
	for id in B:
		if not shown(id): continue
		var p := at(id); var r := rad(id); var on: bool = down.has(id) or P != null and ({aim = P.aim, torch = P.torch_on, crouch = P.stance == 1, prone = P.stance == 2, leanl = P.lean_to < 0, leanr = P.lean_to > 0, sprint = sprint_on}.get(id, false)); var k := Color(Look.SAND, minf(1, a * 1.5)) if on else c
		pad.draw_circle(p, r, Color(.02, .025, .03, a * .42)); pad.draw_arc(p, r, 0, TAU, 44, Color(k, k.a * .75), 1.6, true); _icon(id, p, r * .56, k)
		if id == "kit" and P: pad.draw_string(Look.f7, p + Vector2(r * .5, r * .95), str(P.kits), 0, -1, 17, c)

func _pl(p: Vector2, r: float, v: Array, c: Color, w := 2.4) -> void:
	var a := PackedVector2Array(); for i in range(0, v.size(), 2): a.append(p + Vector2(v[i], v[i + 1]) * r)
	pad.draw_polyline(a, c, w, true)
func _icon(id: String, p: Vector2, r: float, c: Color) -> void:
	match id:
		"fire":
			for x in [-.55, 0.0, .55]: pad.draw_colored_polygon(PackedVector2Array([p + Vector2(x - .17, .7) * r, p + Vector2(x - .17, -.2) * r, p + Vector2(x, -.75) * r, p + Vector2(x + .17, -.2) * r, p + Vector2(x + .17, .7) * r]), c)
		"aim":
			pad.draw_arc(p, r * .68, 0, TAU, 32, c, 2.2, true)
			for i in 4:
				var d := Vector2.UP.rotated(i * PI / 2); pad.draw_line(p + d * r * .4, p + d * r, c, 2.2, true)
		"reload": pad.draw_arc(p, r * .72, -PI * .35, PI * 1.25, 28, c, 2.6, true); var e := p + Vector2.from_angle(-PI * .35) * r * .72; pad.draw_colored_polygon(PackedVector2Array([e + Vector2(-.42, -.06) * r, e + Vector2(.22, -.30) * r, e + Vector2(.12, .36) * r]), c)
		"jump": _pl(p, r, [-.7, .15, 0, -.6, .7, .15], c, 3); _pl(p, r, [-.7, .7, 0, -.05, .7, .7], c, 3)
		"sprint":
			for x in [-.55, 0.0, .55]:
				_pl(p, r, [x - .3, -.6, x + .25, 0, x - .3, .6], c, 3)
		"crouch": pad.draw_circle(p + Vector2(.12, -.66) * r, r * .26, c); _pl(p, r, [0, -.28, -.42, .28, .34, .24, .18, .86, .58, .86], c, 5); _pl(p, r, [.0, -.2, .55, .02], c, 3.5)
		"prone": pad.draw_circle(p + Vector2(.62, -.22) * r, r * .25, c); _pl(p, r, [.36, .08, -.30, .28, -1, .34], c, 5.5); _pl(p, r, [.36, .1, .56, .42, 1, .42], c, 4)
		"weapon": _pl(p, r, [-.95, -.3, .9, -.3, .9, -.05, .25, -.05, .15, .15, -.25, .15, -.45, .65, -.8, .65, -.62, -.05, -.95, -.05, -.95, -.3], c, 2)
		"torch":
			_pl(p, r, [-.9, -.2, .05, -.2, .4, -.45, .4, .45, .05, .2, -.9, .2, -.9, -.2], c, 2.2)
			for y in [-.45, 0.0, .45]:
				_pl(p, r, [.62, y * .8, 1, y * 1.2], c, 2)
		"kit": _pl(p, r, [-.25, -.8, .25, -.8, .25, -.25, .8, -.25, .8, .25, .25, .25, .25, .8, -.25, .8, -.25, .25, -.8, .25, -.8, -.25, -.25, -.25, -.25, -.8], c, 2.2)
		"use": _pl(p, r, [-.45, .2, -.45, -.3, -.2, -.3, -.2, -.75, .05, -.75, .05, -.3, .3, -.25, .55, -.15, .55, .35, .3, .8, -.15, .8, -.45, .2], c, 2.4)
		"leanl": _pl(p, r, [-.1, .85, -.1, .2, -.5, -.35], c, 3.2); pad.draw_circle(p + Vector2(-.62, -.6) * r, r * .2, c); _pl(p, r, [.65, -.35, .25, 0, .65, .35], c, 2)
		"leanr": _pl(p, r, [.1, .85, .1, .2, .5, -.35], c, 3.2); pad.draw_circle(p + Vector2(.62, -.6) * r, r * .2, c); _pl(p, r, [-.65, -.35, -.25, 0, -.65, .35], c, 2)
		"pause":
			for x in [-.35, .35]:
				pad.draw_line(p + Vector2(x, -.6) * r, p + Vector2(x, .6) * r, c, 4)

func _tx(f: Font, p: Vector2, s: String, z: int, c: Color, al := 0, w := -1.0) -> void: info.draw_string_outline(f, p, s, al, w, z, 4, Color(0, 0, 0, c.a * .55)); info.draw_string(f, p, s, al, w, z, c)

func _info() -> void:
	if g == null or edit or not g.playing: return
	var P := g.player; var W := size.x; var H := size.y; var x0 := 34.0 + ins.x; var i := info; var bone := Look.BONE
	if touch: var a: float = Cfg.d.hud_alpha; var c := Color(bone, a); var jc := joy_c if joy_on else at("joy"); var R := rad("joy"); i.draw_circle(jc + joy * R * .8, R * .36, Color(c, a * .30)); i.draw_arc(jc + joy * R * .8, R * .36, 0, TAU, 32, Color(c, a * .8), 1.6, true)
	if Cfg.d.rec:
		var tm := clock(); if fmod(g.time, 1.2) < .75: i.draw_circle(Vector2(x0 + 6, 34), 6, Look.RED)
		_tx(Look.f7, Vector2(x0 + 20, 41), "REC", 19, Color(bone, .9)); _tx(Look.f5, Vector2(x0 + 62, 41), "KAMERA 07   %s" % tm, 19, Color(bone, .72))
	if obj != "":
		var k := clampf(1.6 - obj_t / 5.0, .72, 1)
		_tx(Look.f5, Vector2(x0, 74), obj, 22, Color(Look.SAND.lerp(bone, .4), k))
		if g.M.steps[g.step].has("waves"):
			i.draw_rect(Rect2(x0, 84, 190, 3), Color(bone, .18)); i.draw_rect(Rect2(x0, 84, 190 * clampf(g.prog, 0, 1), 3), Look.SAND)
	if g.mark != null and not P.dead: _mark(g.mark)
	if sub[2] > 0 and Cfg.d.subs:
		var s: String = sub[1]; var a := clampf(minf(sub[2], sub[3] - sub[2]) * 5, 0, 1); var z := 24; var who: String = sub[0]; var ww := Look.f7.get_string_size(who + "  ", 0, -1, z).x; var tw := Look.f5.get_string_size(s, 0, -1, z).x; var x := (W - ww - tw) * .5; i.draw_rect(Rect2(x - 12, H - 62, ww + tw + 24, 36), Color(0, 0, 0, .45 * a)); i.draw_string(Look.f7, Vector2(x, H - 36), who, 0, -1, z, Color(Look.SAND, a)); i.draw_string(Look.f5, Vector2(x + ww, H - 36), s, 0, -1, z, Color(bone, a))
	if toast_t > 0: _tx(Look.f5, Vector2(0, 108), toast, 22, Color(bone, clampf(toast_t * 2, 0, .95)), 1, W)
	# sursat və sağlamlıq
	var rx := W - ins.z - 98
	if P.can_shoot:
		var am: Array = P.ammo[P.w]; _tx(Look.f7, Vector2(rx - 190, 52), str(am[0]), 36, Look.RED if am[0] <= WeaponDB.W[P.w].mag / 5 else bone, 2, 120); _tx(Look.f5, Vector2(rx - 62, 52), "/ %d" % am[1], 22, Color(bone, .7)); _tx(Look.f5, Vector2(rx - 240, 76), WeaponDB.W[P.w].n, 17, Color(bone, .55), 2, 240)
	var hx := W * .5 - 90; i.draw_rect(Rect2(hx, H - 16, 180, 5), Color(0, 0, 0, .45)); i.draw_rect(Rect2(hx, H - 16, 1.8 * P.hp, 5), Look.RED if P.hp < 35 else Color(bone, .8))
	if g.near != null:
		var c := Vector2(W * .5, H * .66)
		_tx(Look.f5, c - Vector2(200, 0), g.near.t, 22, bone, 1, 400)
		if g.use_hold > 0 and g.near.hold > 0:
			i.draw_rect(Rect2(c.x - 70, c.y + 12, 140, 4), Color(0, 0, 0, .5)); i.draw_rect(Rect2(c.x - 70, c.y + 12, 140 * clampf(g.use_hold / g.near.hold, 0, 1), 4), Look.SAND)
	if P.heal_t >= 0: i.draw_rect(Rect2(W * .5 - 70, H * .6, 140 * P.heal_t / 2.2, 4), Look.SAND)
	# çarpaz nişan: kamera silahdan gec döndüyü üçün lülənin baxdığı yerə çəkilir
	if P.can_shoot and not P.dead and P.vm.ads < .5 and not P.sprinting:
		var c := screen(P.eye() - P.aim_basis().z * 30.0); var q := 7.0 + P.bloom * 9 + (5 if P.moving else 0); var col := Color(bone, .62 * (1 - P.vm.ads * 2)); for k in 4: var d := Vector2.UP.rotated(k * PI / 2); i.draw_line(c + d * q, c + d * (q + 7), col, 1.6)
	if hit_t > 0:
		var c := screen(P.eye() - P.aim_basis().z * 30.0)
		for k in 4:
			var d := Vector2.ONE.normalized().rotated(k * PI / 2); i.draw_line(c + d * 9, c + d * 17, Color(1, 1, 1, hit_t * 5), 2)
	for h in hits: var v: Vector3 = Basis(Vector3.UP, -P.cyaw) * (h[0] - P.global_position); var a := atan2(v.x, -v.z) - PI / 2; i.draw_arc(Vector2(W, H) * .5, 150, a - .3, a + .3, 14, Color(Look.RED, h[1] * .85), 7, true)
	if Cfg.d.fps_show: _tx(Look.f5, Vector2(x0, H - 20), "%d FPS · %.2f" % [Engine.get_frames_per_second(), get_viewport().scaling_3d_scale], 16, Color(bone, .6))

## balıqgözü təhrifini nəzərə alan ekran mövqeyi
func screen(p: Vector3) -> Vector2:
	var s := g.player.cam.unproject_position(p); if Cfg.p().post < 1: return s
	var hf := size.y / size.x; var u := s / size * 2 - Vector2.ONE; var f: float = Cfg.d.fish; var rm := 1 + hf * hf; var q := u
	for k in 4: var r2 := q.x * q.x + q.y * q.y * hf * hf; q = u * (1 + f * rm) / (1 + f * r2)
	return (q + Vector2.ONE) * .5 * size

func _mark(m: Vector3) -> void:
	var P := g.player; var p := m + Vector3.UP * 1.1; var D := P.global_position.distance_to(m); if D < 1.5: return
	var c := P.cam; var s: Vector2; var off := c.is_position_behind(p)
	if not off: s = screen(p); off = not Rect2(Vector2(50, 90), size - Vector2(100, 190)).has_point(s)
	if off: var l := c.global_basis.inverse() * (p - c.global_position); s = Vector2(size.x - 64 if l.x > 0 else 64.0, size.y * .42)
	var a := .85 if D > 6 else .5; info.draw_colored_polygon(PackedVector2Array([s + Vector2(0, -7), s + Vector2(7, 0), s + Vector2(0, 7), s + Vector2(-7, 0)]), Color(Look.SAND, a)); _tx(Look.f5, s + Vector2(-40, 26), "%d m" % roundi(D), 17, Color(Look.BONE, a), 1, 80)

func clock() -> String:
	var b: int = [84060, 88500, 91200, 94800, 97200, 0][g.mi]; var s := b + int(g.time)
	if g.M.steps[mini(g.step, g.M.steps.size() - 1)].has("waves"): s = b + int(g.prog * 9000)
	elif g.world.dawn > .9: s = b + 9000 + int(g.time) % 600
	s = s % 86400; return "%02d:%02d:%02d" % [s / 3600, s / 60 % 60, s % 60]
