class_name Stunt
extends Control
## Velosipeddə önü qaldırıb tarazlıq saxlamaq (+1000 ₼) və skuterdə fəndlər (hər biri +100 ₼): düymələr, şkala, hesab.
## Tarazlıq tərs sarkaçdır: düyməni basanda ön qalxır, buraxanda enir, öz-özünə heç vaxt sakit durmur. Çətinlik rəqəmləri _balance-dədir, tools/dev/test_fend.gd onları süni oyunçularla ölçür.
const WIN := 1000
const TRICK := 100
const NEED := 5.0              # yaşıl zonada qalmaq lazım olan vaxt, san
const LO := 29.0               # yaşıl zona, dərəcə
const HI := 55.0
const MID := 42.0
const BACK := 76.0             # bundan artıq: Miriş arxası üstə yıxılır
const NAMES := ["360°", "Fırfıra", "Salto"]
const COL := [Color("3f9fd8"), Color("8a4fb0"), Color("c8791e")]
var main: Node
var on := false                # ön təkər qalxıb
var a := 0.0                   # bucaq, dərəcə
var v := 0.0
var got := 0.0                 # yaşıl zonada toplanan vaxt
var hold := false
var finger := -1
var won := false               # bu velosipedlə mükafat alınıb
var cool := 0.0
var tm := 0.0
var lane := 1
var ph := 0.0
var tricks := 0                # bu qaçışda neçə fənd edilib

func _init() -> void: mouse_filter = Control.MOUSE_FILTER_IGNORE; set_anchors_preset(Control.PRESET_FULL_RECT)
func mode() -> int: # 0 heç nə, 1 skuter, 2 velosiped
	if main.state != main.S.RUN or main.skate <= 0.0 or main.ending: return 0
	return [0, 1, 2][main.player.ride] if main.player.skating else 0
func mount() -> void: stop(); won = false; cool = 0.4 # yeni minik götürüldü
func stop() -> void: on = false; a = 0.0; v = 0.0; got = 0.0; hold = false; finger = -1
func clear() -> void: stop(); won = false; tricks = 0; cool = 0.0

func spot(i: int) -> Vector3: # düymənin mərkəzi və radiusu
	return Vector3(size.x - 128.0, size.y - 140.0, 100.0) if mode() == 2 else Vector3(size.x - 92.0 - 162.0 * (2 - i), size.y - 118.0, 72.0)

func press(idx: int, p: Vector2) -> bool: # true: barmaq düymədədir, sürüşdürmə sayılmır
	var md := mode()
	if md == 0 or md == 2 and won: return false
	for i in (3 if md == 1 else 1):
		var s := spot(i)
		if p.distance_to(Vector2(s.x, s.y)) > s.z + 14.0: continue
		if md == 1: trick(i)
		else: finger = idx; lift()
		return true
	return false
func release(idx: int) -> void:
	if idx == finger: finger = -1; hold = false

func lift() -> void:
	hold = true; var p: Player = main.player
	if on or won or cool > 0.0 or p.air or p.locked or p.slide_t > 0.0: return
	on = true; a = p.tilt * 57.3; v = 62.0; got = 0.0; ph = randf() * TAU; lane = p.lane; Sfx.play("jump", -8.0)

func trick(i: int) -> void:
	if cool <= 0.0 and mode() == 1 and main.player.trick_go(i): cool = 0.25

func tick(dt: float) -> void: # main._run çağırır, oyunçu yerini dəyişəndən sonra
	tm += dt; cool = maxf(0.0, cool - dt); var p: Player = main.player; var md := mode()
	if p.trick_out > 0:
		if p.trick_out == 1: tricks += 1; main.gift(TRICK, "%s! +%d ₼" % [NAMES[p.trick_last], TRICK], false)
		else: main.hud.pop("Fənd yarımçıq qaldı!", Color("ffd0a0"))
		p.trick_out = 0; cool = 0.25
	if on:
		if md != 2: stop()
		elif p.air or p.slide_t > 0.0 or main.tea > 0.0 and a > BACK: _drop("Ön təkər endi")
		else: _balance(dt, p)
	if on: p.tilt = deg_to_rad(a)
	queue_redraw()

func _balance(dt: float, p: Player) -> void:
	if p.lane != lane: lane = p.lane; v += 20.0 if randf() < 0.5 else -20.0 # zolaq dəyişəndə silkələnir
	var wob := (sin(tm * 2.3 + ph) + sin(tm * 3.7 + ph * 2.0)) * (20.0 + 3.0 * got)
	v += (1.5 * (a - MID) + (80.0 if hold else -80.0) + wob - 0.75 * v) * dt; a += v * dt
	if a <= 3.0 and v < 0.0: _drop("Ön təkər endi! Yenidən qaldır"); return
	if a >= BACK: stop(); main.flip(); return
	if a > LO and a < HI: got += dt
	else: got = maxf(0.0, got - dt * 0.7)
	if got >= NEED: won = true; on = false; hold = false; main.gift(WIN, "Tarazlıq! +%d ₼" % WIN, true)

func _drop(t: String) -> void: stop(); cool = 0.7; Sfx.play("step0", 0.0, 0.7); main.hud.pop(t, Color("ffd0a0"))

func _draw() -> void:
	var md := mode()
	if md == 0 or md == 2 and won: return
	var f := get_theme_default_font()
	for i in (3 if md == 1 else 1):
		var s := spot(i); var c := Vector2(s.x, s.y); var ready_: bool = cool <= 0.0 and not main.player.air or on; var col: Color = COL[i] if md == 1 else Color("d8452c") if hold else Color("3f9a34")
		draw_circle(c, s.z + 5.0, Color(0.10, 0.06, 0.04, 0.85)); draw_circle(c, s.z, col if ready_ else col.darkened(0.45)); draw_arc(c, s.z - 7.0, 0, TAU, 40, Color(1, 1, 1, 0.45), 3.0, true)
		if md == 1: _txt(f, c + Vector2(0, 2), NAMES[i], 30); _txt(f, c + Vector2(0, 36), "+100 ₼", 24, Color("ffd94a"))
		else: _txt(f, c + Vector2(0, -4), "SAXLA" if on else "ÖNÜ", 38); _txt(f, c + Vector2(0, 38), "BURAX" if on else "QALDIR", 32)
	if md != 2: return
	var x0 := 34.0; var x1 := size.x - 262.0; var y := size.y - 150.0; var w := x1 - x0; var at := func(d: float) -> float: return x0 + w * clampf(d / BACK, 0.0, 1.0)
	draw_rect(Rect2(x0 - 12, y - 62, w + 24, 150), Color(0.10, 0.06, 0.04, 0.80))
	_txt(f, Vector2((x0 + x1) * 0.5, y - 26), "Yaşılda %d saniyə saxla: +%d ₼" % [int(NEED), WIN] if not on else "%.1f / %d san" % [got, int(NEED)], 27 if not on else 34)
	draw_rect(Rect2(x0, y, w, 30), Color("d8a02c")); draw_rect(Rect2(x0, y, at.call(12.0) - x0, 30), Color("b8322a")); draw_rect(Rect2(at.call(66.0), y, x1 - at.call(66.0), 30), Color("b8322a")); draw_rect(Rect2(at.call(LO), y, at.call(HI) - at.call(LO), 30), Color("4fb83c"))
	draw_rect(Rect2(x0, y + 52, w, 18), Color(1, 1, 1, 0.18)); draw_rect(Rect2(x0, y + 52, w * got / NEED, 18), Color("ffcf45"))
	var x: float = at.call(a); draw_colored_polygon(PackedVector2Array([Vector2(x - 15, y - 14), Vector2(x + 15, y - 14), Vector2(x, y + 8)]), Color.WHITE); draw_rect(Rect2(x - 3, y, 6, 34), Color.WHITE)
func _txt(f: Font, c: Vector2, t: String, z: int, col := Color.WHITE) -> void:
	var p := c - Vector2(f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, z).x * 0.5, 0); draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, z, 8, Color("2a160c")); draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, z, col)
