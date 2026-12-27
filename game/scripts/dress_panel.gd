class_name DressPanel extends Control
## «Geyim» ekranı: toxunanda Mirişin üstündə yoxlanır, almaq və geymək ayrıca düymədir.
const GOLD := Color("ffc23c")
var hud: Hud
var slot := 0
var pick := 0              # aşağıda seçilən (hələ alınmamış ola bilər)
var tiles: Array[Button] = []
var cards: Array[Button] = []
var row: HBoxContainer
var act: Button
var name_l: Label
var coin_l: Label

## Geyimin kiçik şəkli (kodla çəkilir)
class Pic extends Control:
	var slot := 0; var it := {}
	func _init() -> void: mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _pts(a: Array, o: Vector2, k: float) -> PackedVector2Array:
		var r := PackedVector2Array()
		for i in range(0, a.size(), 2): r.append(o + Vector2(a[i], a[i + 1]) * k)
		return r
	func _shape(a: Array, c: Color, o: Vector2, k: float) -> void:
		var p := _pts(a, o, k); draw_colored_polygon(p, c); p.append(p[0]); draw_polyline(p, c.darkened(0.55), maxf(1.5, k * 2.2), true)
	func _draw() -> void:
		if it.is_empty(): return
		var k := minf(size.x, size.y) / 100.0; var o := (size - Vector2(100, 100) * k) * 0.5; var c := Color(it.c).lightened(0.10); var dk := c.darkened(0.28); var lt := c.lightened(0.18); var s := Color(it.get("s", "000000"))
		match slot:
			0:
				if it.get("m", "") == "h_papaq":
					_shape([18, 80, 14, 40, 20, 24, 36, 17, 64, 17, 80, 24, 86, 40, 82, 80, 66, 86, 34, 86], c, o, k)
					for i in 26: draw_arc(o + Vector2(24 + (i * 37) % 53, 27 + (i * 23) % 52) * k, 4.2 * k, i, i + 4.0, 7, lt if i % 2 else dk, 1.7 * k, true)
				elif it.get("m", "") == "h_hesir":
					_shape([4, 66, 18, 58, 82, 58, 96, 66, 84, 77, 50, 81, 16, 77], c, o, k); _shape([27, 64, 30, 34, 40, 27, 60, 27, 70, 34, 73, 64, 50, 68], lt, o, k); _shape([27, 64, 28, 53, 50, 57, 72, 53, 73, 64, 50, 68], Color("5a2418"), o, k)
				else:
					_shape([12, 60, 10, 46, 24, 32, 48, 26, 72, 31, 88, 46, 87, 62, 50, 58], c, o, k); _shape([14, 60, 50, 56, 87, 62, 78, 72, 50, 76, 22, 72], dk, o, k)
					for x in [26, 50, 74]: draw_line(o + Vector2(50, 27) * k, o + Vector2(x, 57) * k, dk, 1.6 * k, true)
					draw_circle(o + Vector2(50, 27) * k, 3.4 * k, dk)
			1:
				_shape([34, 12, 14, 22, 4, 78, 18, 82, 25, 50, 24, 90, 76, 90, 75, 50, 82, 82, 96, 78, 86, 22, 66, 12], c, o, k); _pat(o, k, Rect2(27, 24, 46, 62), s)
				_shape([38, 11, 50, 46, 62, 11], Color("ece4d3"), o, k); _shape([38, 11, 50, 46, 44, 52, 28, 22], lt, o, k); _shape([62, 11, 50, 46, 56, 52, 72, 22], lt, o, k)
				for y in [58, 70]: draw_circle(o + Vector2(50, y) * k, 2.6 * k, dk.darkened(0.4))
			2:
				_shape([26, 8, 74, 8, 82, 92, 58, 92, 50, 36, 42, 92, 18, 92], c, o, k); _pat(o, k, Rect2(24, 18, 20, 70), s); _pat(o, k, Rect2(57, 18, 20, 70), s); _shape([26, 8, 74, 8, 75, 16, 25, 16], dk, o, k)
			3:
				if it.get("b", false): _shape([30, 8, 62, 8, 60, 58, 88, 72, 92, 86, 30, 86], c, o, k); _shape([29, 8, 63, 8, 62, 18, 29, 18], lt, o, k); _shape([28, 86, 93, 86, 93, 92, 28, 92], Color("2a1c12"), o, k)
				else:
					_shape([14, 44, 40, 40, 56, 54, 86, 62, 92, 76, 12, 76], c, o, k); _shape([10, 76, 93, 76, 92, 84, 12, 84], Color("a8281e") if it.get("g", 0.0) > 0.4 else Color("2a1c12"), o, k)
					if it.get("g", 0.0) < 0.4: for i in 3: draw_line(o + Vector2(42 + i * 6, 42 + i * 5) * k, o + Vector2(38 + i * 6, 52 + i * 4) * k, lt.lightened(0.4), 1.8 * k, true)
	func _pat(o: Vector2, k: float, r: Rect2, s: Color) -> void:
		var n: int = it.get("k", 0)
		if n == 0: return
		var c := Color(s, 0.75) if n < 3 else Color(0, 0, 0, 0.28); var x := r.position.x + 3.0
		while x < r.end.x: draw_line(o + Vector2(x, r.position.y) * k, o + Vector2(x, r.end.y) * k, c, (1.2 if n != 2 else 2.2) * k); x += 7.0 if n != 3 else 4.0
		if n == 2:
			var y := r.position.y + 3.0
			while y < r.end.y: draw_line(o + Vector2(r.position.x, y) * k, o + Vector2(r.end.x, y) * k, c, 2.2 * k); y += 7.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP; slot = 0; pick = Save.worn[0]
	var ti := hud.label("Geyim", 64, GOLD, 14, hud.title_f); ti.position = Vector2(28, 18); add_child(ti)
	var chip := PanelContainer.new(); chip.add_theme_stylebox_override("panel", hud.box(Color(0.10, 0.07, 0.05, 0.88), 34, 3, Color("c08a4a"))); chip.anchor_left = 1; chip.anchor_right = 1; chip.offset_left = -216; chip.offset_right = -26; chip.offset_top = 28; chip.offset_bottom = 96; chip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var h := HBoxContainer.new(); h.add_child(Hud.CoinIcon.new(44)); coin_l = hud.label("", 36); coin_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL; coin_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; h.add_child(coin_l); chip.add_child(h); add_child(chip)
	for i in 4: # yanlardakı dörd yer
		var b := _tile(Vector2(158, 176)); var left := i < 2; b.anchor_left = 0.0 if left else 1.0; b.anchor_right = b.anchor_left; b.anchor_top = 0.5; b.anchor_bottom = 0.5; b.offset_left = 22 if left else -180; b.offset_right = b.offset_left + 158; b.offset_top = -430 + (i % 2) * 232; b.offset_bottom = b.offset_top + 176
		var l := hud.label(Dress.SLOTS[i], 26, Hud.CREAM, 8); l.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); l.offset_top = -42; l.offset_bottom = -6; b.add_child(l); add_child(b); tiles.append(b); b.pressed.connect(func() -> void: Sfx.play("click", -4.0); _open(i))
	var p := PanelContainer.new(); var s := hud.box(Color("3a2616"), 34, 6, Color("c08a4a")); s.content_margin_top = 16; s.content_margin_bottom = 18; s.content_margin_left = 18; s.content_margin_right = 18; s.shadow_size = 22; s.shadow_color = Color(0, 0, 0, 0.45); p.add_theme_stylebox_override("panel", s)
	p.anchor_left = 0.5; p.anchor_right = 0.5; p.anchor_top = 1; p.anchor_bottom = 1; p.offset_left = -350; p.offset_right = 350; p.offset_top = -442; p.offset_bottom = -20; p.grow_vertical = Control.GROW_DIRECTION_BEGIN; add_child(p)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 12); p.add_child(v); name_l = hud.label("", 36, GOLD, 8, hud.title_f); v.add_child(name_l)
	row = HBoxContainer.new(); row.add_theme_constant_override("separation", 9); v.add_child(row); act = hud.button("", _act, Color("c8791e"), 38, 88); v.add_child(act); v.add_child(hud.button("Hazırdır", func() -> void: hud.close_panel(), Color("3f9a34"), 34, 76)); _open(0)

func _tile(z: Vector2) -> Button:
	var b := Button.new(); b.custom_minimum_size = z; b.focus_mode = Control.FOCUS_NONE; var c := Pic.new(); c.name = "pic"; c.set_anchors_preset(Control.PRESET_FULL_RECT); c.offset_left = 14; c.offset_right = -14; c.offset_top = 10; c.offset_bottom = -44; b.add_child(c); return b
func _look(b: Button, on: bool, worn: bool) -> void:
	for q in ["normal", "hover", "pressed"]: b.add_theme_stylebox_override(q, hud.box(Color("8a5a22") if on else Color(0.17, 0.11, 0.07, 0.90), 24, 5 if on else 3, GOLD if on else (Color("6fbf4d") if worn else Color("7a5a36"))))

func _open(i: int) -> void:
	slot = i; pick = Save.worn[i]; cards.clear()
	for c in row.get_children(): row.remove_child(c); c.queue_free()
	for n in Dress.ITEMS[i].size():
		var b := _tile(Vector2(0, 150)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var pc: Pic = b.get_node("pic"); pc.slot = i; pc.it = Dress.ITEMS[i][n]; var l := hud.label("", 24, Hud.CREAM, 6); l.name = "tag"; l.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); l.offset_top = -40; l.offset_bottom = -6; b.add_child(l)
		row.add_child(b); cards.append(b); b.pressed.connect(func() -> void: Sfx.play("click", -4.0); pick = n; _show())
	_show()

func _show() -> void:
	var it := Dress.item(slot, pick); var mine: bool = pick in Save.owned[slot]; var w: Array = Save.worn.duplicate(); w[slot] = pick; hud.main.player.dress.wear(w)
	name_l.text = it.n; coin_l.text = hud._fmt(Save.coins)
	for i in 4: _look(tiles[i], i == slot, false); var p: Pic = tiles[i].get_node("pic"); p.slot = i; p.it = Dress.item(i, w[i]); p.queue_redraw()
	for n in cards.size():
		var own: bool = n in Save.owned[slot]; var on: bool = Save.worn[slot] == n; _look(cards[n], n == pick, on); var l: Label = cards[n].get_node("tag"); l.text = "əynində" if on else "səninki" if own else "Bakıda" if Dress.ITEMS[slot][n].p < 0 else "%d ₼" % Dress.ITEMS[slot][n].p; l.add_theme_color_override("font_color", Color("9be67a") if on else Hud.CREAM if own else GOLD)
	act.disabled = Save.worn[slot] == pick or (not mine and (Save.coins < it.p or it.p < 0))
	act.text = "Əynindədir" if Save.worn[slot] == pick else "Geyin" if mine else "Bakıya çatana hədiyyədir" if it.p < 0 else "Al və geyin: %d ₼" % it.p if Save.coins >= it.p else "%d ₼ çatmır" % (it.p - Save.coins)

func _act() -> void:
	var it := Dress.item(slot, pick)
	if not pick in Save.owned[slot]:
		if Save.coins < it.p or it.p < 0: return
		Save.coins -= it.p; Save.owned[slot].append(pick); Sfx.play("coin", -2.0)
	Save.worn[slot] = pick; Save.store(); _show(); hud.main.player.face(2, 1.6)

func _gui_input(e: InputEvent) -> void: # barmaqla Mirişi döndərmək
	if e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT: hud.main.turn += e.relative.x * 0.011
