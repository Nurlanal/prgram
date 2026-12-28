class_name Hud extends CanvasLayer
const CREDITS := "Andrei Dimofte, Xavi, Enrique López-Tamayo Biosca, Kevin Coles, Christopher John SSF, mrkskolz, 8Uhr, Marixa Namir Andrade, Lucky Lynda, David Flores, Robert J Heath, claire rowland, jean-louis Zimmermann, Rich Young, Stephane Mignon, Bunny Paffenroth"
## Azərbaycan dilində interfeys: menyu, göstəricilər, pauza, ayarlar, oyun sonu.
var main: Node
var root: Control
var game: Control
var menu: Control
var panel: Control
var l_coin: Label
var l_dist: Label
var l_score: Label
var hearts: Array[Icon] = []
var pops: VBoxContainer
var bars: VBoxContainer
var bar := {}
var hint_l: Control
var route: RouteBar
var title_f: Font
const DARK := Color(0.11, 0.09, 0.07, 0.80)
const CREAM := Color("fff3da")

class Icon extends Control:
	var kind := ""
	var on := true
	func _init(k: String, s: float) -> void: kind = k; custom_minimum_size = Vector2(s, s); mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _draw() -> void:
		var s := size; var c := s * 0.5; var r := minf(s.x, s.y)
		match kind:
			"heart":
				var p := PackedVector2Array(); var q := PackedVector2Array()
				for i in 40:
					var a := TAU * i / 40.0; var v := Vector2(16.0 * pow(sin(a), 3), -(13.0 * cos(a) - 5.0 * cos(2 * a) - 2.0 * cos(3 * a) - cos(4 * a))) / 36.0; p.append(c + v * r * 1.02); q.append(c + v * r * 0.82)
				draw_colored_polygon(p, Color(0.10, 0.06, 0.06)); draw_colored_polygon(q, Color("ee2338") if on else Color("3c3a42"))
				if on: draw_circle(c + Vector2(-0.17, -0.14) * r, r * 0.07, Color(1, 1, 1, 0.75))
			"pause":
				for x in [-0.17, 0.17]: draw_rect(Rect2(c.x + x * r - r * 0.09, c.y - r * 0.27, r * 0.18, r * 0.54), Color.WHITE)
			"coin": draw_texture_rect(Mats.t("coin"), Rect2(Vector2.ZERO, s), false)

class RouteBar extends Control: # Lökbatan ●────○ 28 Mall
	var k := 0.0
	func _init() -> void: mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _draw() -> void:
		var x0 := 14.0; var x1 := size.x - 14.0; var y := 14.0; var f := get_theme_default_font()
		draw_line(Vector2(x0, y), Vector2(x1, y), Color(0.08, 0.06, 0.05, 0.75), 14.0); draw_line(Vector2(x0, y), Vector2(x1, y), Color(1, 1, 1, 0.45), 6.0); draw_line(Vector2(x0, y), Vector2(lerpf(x0, x1, k), y), Color("ffcf45"), 6.0)
		var np := Route.length() / Route.PART
		for i in int(np) + 1: var on := k >= i / np - 0.001; draw_circle(Vector2(lerpf(x0, x1, i / np), y), 7.0, Color(0.08, 0.06, 0.05, 0.9)); draw_circle(Vector2(lerpf(x0, x1, i / np), y), 4.5, Color("ffcf45") if on else Color(1, 1, 1, 0.75))
		draw_circle(Vector2(lerpf(x0, x1, k), y), 13.0, Color("2a160c")); draw_circle(Vector2(lerpf(x0, x1, k), y), 9.5, Color("e2404a"))
		for q in [["Bulvar" if Route.bul else "Lökbatan", 0.0, HORIZONTAL_ALIGNMENT_LEFT], ["Şeytan çarxı" if Route.bul else "28 Mall", 0.0, HORIZONTAL_ALIGNMENT_RIGHT]]:
			draw_string_outline(f, Vector2(2, 48), q[0], q[2], size.x - 4, 22, 8, Color("2a160c")); draw_string(f, Vector2(2, 48), q[0], q[2], size.x - 4, 22, CREAM)

class CoinIcon extends Control:
	func _init(s: float) -> void: custom_minimum_size = Vector2(s, s); mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _draw() -> void:
		var c := size * 0.5; var r := size.x * 0.5; draw_circle(c, r, Color("a86a10")); draw_circle(c, r * 0.88, Color("ffcf45")); draw_arc(c + Vector2(0, r * 0.18), r * 0.42, PI, TAU, 16, Color("a86a10"), r * 0.16)
		for x in [-0.42, 0.0, 0.42]: draw_line(c + Vector2(x * r, -0.55 * r if x == 0.0 else 0.15 * r), c + Vector2(x * r, 0.5 * r), Color("a86a10"), r * 0.16)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS; title_f = load("res://fonts/Baloo2-ExtraBold.ttf")
	root = Control.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(root)
	_safe(); get_viewport().size_changed.connect(_safe); _build_game()

func _safe() -> void:
	if not OS.has_feature("mobile"): return
	var w := Vector2(DisplayServer.window_get_size()); var r := DisplayServer.get_display_safe_area(); var k := root.get_viewport().get_visible_rect().size.y / maxf(1.0, w.y)
	root.offset_top = maxf(0.0, r.position.y * k); root.offset_bottom = -maxf(0.0, (w.y - r.end.y) * k)

func box(c: Color, rad := 26, border := 0, bc := Color.WHITE) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(rad); s.set_border_width_all(border); s.border_color = bc; s.content_margin_left = 22; s.content_margin_right = 22; s.content_margin_top = 8; s.content_margin_bottom = 8; s.anti_aliasing = true; return s
func label(txt: String, size: int, c := CREAM, outline := 0, f: Font = null) -> Label:
	var l := Label.new(); l.text = txt; l.add_theme_font_size_override("font_size", size); l.add_theme_color_override("font_color", c); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if f: l.add_theme_font_override("font", f)
	if outline: l.add_theme_constant_override("outline_size", outline); l.add_theme_color_override("font_outline_color", Color("2a160c"))
	return l
func button(txt: String, cb: Callable, c := Color("3f9a34"), size := 40, h := 92.0) -> Button:
	var b := Button.new(); b.text = txt; b.custom_minimum_size = Vector2(0, h); b.add_theme_font_override("font", title_f); b.add_theme_font_size_override("font_size", size); b.focus_mode = Control.FOCUS_NONE
	for q in [["normal", c], ["hover", c.lightened(0.08)], ["pressed", c.darkened(0.2)], ["disabled", Color(0.35, 0.33, 0.30, 0.9)]]:
		var s := box(q[1], 28, 0); s.border_width_bottom = 9 if q[0] != "pressed" else 3; s.border_color = (q[1] as Color).darkened(0.38); s.border_blend = false; b.add_theme_stylebox_override(q[0], s)
	for q in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(q, Color.WHITE)
	b.add_theme_color_override("font_outline_color", c.darkened(0.55)); b.add_theme_constant_override("outline_size", 8); b.add_theme_color_override("font_disabled_color", Color(1, 1, 1, 0.55))
	b.pressed.connect(func() -> void: Sfx.start_beds(); Sfx.play("click", -4.0); cb.call()); return b

func _build_game() -> void:
	game = Control.new(); game.set_anchors_preset(Control.PRESET_FULL_RECT); game.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(game); game.visible = false
	var pb := Button.new(); pb.focus_mode = Control.FOCUS_NONE; pb.position = Vector2(26, 34); pb.size = Vector2(92, 92); game.add_child(pb)
	for q in ["normal", "hover", "pressed"]: pb.add_theme_stylebox_override(q, box(DARK if q != "pressed" else Color(0, 0, 0, 0.9), 26, 3, Color(1, 1, 1, 0.25)))
	var ic := Icon.new("pause", 92); pb.add_child(ic); pb.pressed.connect(func() -> void: Sfx.play("click"); main.toggle_pause())
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 10); v.anchor_left = 1; v.anchor_right = 1; v.offset_left = -290; v.offset_right = -26; v.offset_top = 34; v.mouse_filter = Control.MOUSE_FILTER_IGNORE; game.add_child(v)
	l_coin = label("0", 40); l_dist = label("0 m", 34)
	for q in [[l_coin, 264.0, true], [l_dist, 200.0, false]]:
		var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(DARK, 32, 3, Color(1, 1, 1, 0.16))); p.custom_minimum_size = Vector2(q[1], 0); p.size_flags_horizontal = Control.SIZE_SHRINK_END; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; var h := HBoxContainer.new(); p.add_child(h)
		if q[2]: h.add_child(CoinIcon.new(46))
		q[0].size_flags_horizontal = Control.SIZE_EXPAND_FILL; q[0].horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; h.add_child(q[0]); v.add_child(p)
	var hh := HBoxContainer.new(); hh.alignment = BoxContainer.ALIGNMENT_END; v.add_child(hh)
	for i in 3: var hi := Icon.new("heart", 60); hearts.append(hi); hh.add_child(hi)
	l_score = label("0", 54, Color.WHITE, 14, title_f); l_score.set_anchors_preset(Control.PRESET_TOP_WIDE); l_score.offset_top = 36; l_score.offset_bottom = 104; l_score.offset_left = 130; l_score.offset_right = -300; game.add_child(l_score)
	route = RouteBar.new(); route.set_anchors_preset(Control.PRESET_TOP_WIDE); route.offset_top = 118; route.offset_bottom = 176; route.offset_left = 236; route.offset_right = -250; game.add_child(route); route.visible = false
	pops = VBoxContainer.new(); pops.set_anchors_preset(Control.PRESET_TOP_WIDE); pops.offset_top = 268; pops.mouse_filter = Control.MOUSE_FILTER_IGNORE; game.add_child(pops)
	bars = VBoxContainer.new(); bars.position = Vector2(26, 146); bars.mouse_filter = Control.MOUSE_FILTER_IGNORE; game.add_child(bars)
	for q in [["magnet", "Maqnit", Color("e2404a"), 10.0], ["tea", "Çay gücü", Color("f0912c"), 6.0], ["dbl", "2×", Color("ffcf45"), 12.0], ["skate", "Skeyt", Color("3f9fd8"), 12.0]]:
		var p := ProgressBar.new(); p.custom_minimum_size = Vector2(190, 36); p.max_value = q[3]; p.show_percentage = false; p.add_theme_stylebox_override("background", box(DARK, 18)); p.add_theme_stylebox_override("fill", box(q[2], 18)); p.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var l := label(q[1], 23, Color.WHITE, 6); l.set_anchors_preset(Control.PRESET_FULL_RECT); p.add_child(l); bars.add_child(p); p.visible = false; bar[q[0]] = p

func refresh(m: int, c: int, h: int, s: int, mg: float, te: float, db: float, sk := 0.0) -> void:
	if route.visible: route.k = clampf(main.dist / Route.length(), 0.0, 1.0); route.queue_redraw()
	l_coin.text = _fmt(c); l_dist.text = "%s m" % _fmt(m); l_score.text = _fmt(s)
	for i in 3:
		if hearts[i].on != (i < h): hearts[i].on = i < h; hearts[i].queue_redraw()
	for q in [["magnet", mg], ["tea", te], ["dbl", db], ["skate", sk]]: bar[q[0]].visible = q[1] > 0.0; bar[q[0]].value = q[1]
	if sk > 0.0: (bar["skate"].get_child(0) as Label).text = Ride.NAME[main.player.ride]
func show_route(on: bool) -> void: route.visible = on
func _fmt(n: int) -> String: return str(n) if n < 1000 else "%d.%03d" % [n / 1000, n % 1000]

func pop(txt: String, c := CREAM, big := false) -> void:
	if pops.get_child_count() > 2: pops.get_child(0).queue_free()
	var l := label(txt, 62 if big else 44, c, 16, title_f); pops.add_child(l); l.pivot_offset = Vector2(root.size.x * 0.5, 40); l.scale = Vector2.ONE * 0.4
	var tw := l.create_tween(); tw.tween_property(l, "scale", Vector2.ONE, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); tw.tween_interval(1.1 if big else 0.8); tw.tween_property(l, "modulate:a", 0.0, 0.3); tw.tween_callback(l.queue_free)

func hint() -> void:
	if Save.runs > 3 and not main.bot: return
	if is_instance_valid(hint_l): hint_l.queue_free()
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(DARK, 26)); p.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); p.offset_left = 50; p.offset_right = -50; p.offset_top = -190; p.offset_bottom = -90; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.grow_vertical = Control.GROW_DIRECTION_BEGIN
	p.add_child(label("Sola / sağa sürüşdür: zolağı dəyiş\nYuxarı: tullan      Aşağı: sürüş", 30)); game.add_child(p); hint_l = p
	var tw := p.create_tween(); tw.tween_interval(5.0); tw.tween_property(p, "modulate:a", 0.0, 0.5); tw.tween_callback(p.queue_free)

var line: Control
var veil: ColorRect
func talk(who: String, txt: String) -> void: # söhbətin yazısı aşağıda, “Keç” düyməsi sağda
	if is_instance_valid(hint_l): hint_l.visible = false
	end_talk(); route.visible = false; line = Control.new(); line.set_anchors_preset(Control.PRESET_FULL_RECT); line.mouse_filter = Control.MOUSE_FILTER_IGNORE; line.process_mode = Node.PROCESS_MODE_PAUSABLE; game.add_child(line)
	var b := button("Keç", func() -> void: main.end_talk(), Color("3a3f48"), 30, 70); b.process_mode = Node.PROCESS_MODE_PAUSABLE; b.custom_minimum_size.x = 150; b.anchor_left = 1; b.anchor_right = 1; b.anchor_top = 1; b.anchor_bottom = 1; b.offset_left = -176; b.offset_right = -26; b.offset_top = -104; b.offset_bottom = -34; line.add_child(b)
	if txt == "": return
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(DARK, 28, 3, Color(1, 1, 1, 0.18))); p.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); p.offset_left = 40; p.offset_right = -40; p.offset_top = -290; p.offset_bottom = -130; p.grow_vertical = Control.GROW_DIRECTION_BEGIN; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; line.add_child(p)
	var v := VBoxContainer.new(); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.add_child(v); v.add_child(label(who, 30, Color("ffc23c") if who == "Miriş" else Color("8ad0ff"), 8, title_f)); v.add_child(label(txt, 44, Color.WHITE, 10, title_f))
func end_talk() -> void:
	if is_instance_valid(line): line.queue_free()
	line = null
func cover(cb: Callable) -> void: # qaralır, qaranlıqda cb işləyir, sonra açılır; fasilədə dayanır
	if is_instance_valid(veil): veil.queue_free()
	veil = ColorRect.new(); veil.color = Color(0.02, 0.02, 0.03, 0.0); veil.set_anchors_preset(Control.PRESET_FULL_RECT); veil.mouse_filter = Control.MOUSE_FILTER_IGNORE; veil.process_mode = Node.PROCESS_MODE_PAUSABLE; game.add_child(veil); var v := veil
	var tw := v.create_tween(); tw.tween_property(v, "color:a", 1.0, 0.3); tw.tween_interval(0.05); tw.tween_callback(cb); tw.tween_interval(0.15); tw.tween_property(v, "color:a", 0.0, 0.45); tw.tween_callback(v.queue_free)
func _wipe() -> void:
	end_talk()
	if is_instance_valid(veil): veil.queue_free()
	if is_instance_valid(menu): menu.queue_free()
	menu = null; close_panel()
func show_menu() -> void:
	Quest.roll(); _wipe(); game.visible = false; menu = Control.new(); menu.set_anchors_preset(Control.PRESET_FULL_RECT); menu.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(menu)
	var art := ResourceLoader.exists("res://ui/giris.jpg")
	if art: _menu_art()
	var g := TextureRect.new(); var gt := GradientTexture2D.new(); gt.fill_from = Vector2(0, 0); gt.fill_to = Vector2(0, 1); gt.gradient = Gradient.new(); gt.gradient.offsets = PackedFloat32Array([0.0, 0.55, 1.0]); gt.gradient.colors = PackedColorArray([Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.0), Color(0.06, 0.04, 0.02, 0.78)]); g.texture = gt; g.set_anchors_preset(Control.PRESET_FULL_RECT); g.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(g)
	if not art: # şəkil olmayanda: 3D səhnə üstündə loqo
		var lg := TextureRect.new(); lg.texture = load("res://ui/logo.png"); lg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; lg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; lg.set_anchors_preset(Control.PRESET_TOP_WIDE); lg.offset_top = 26; lg.offset_bottom = 350; lg.offset_left = 50; lg.offset_right = -50; lg.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(lg)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 16); v.anchor_left = 0.5; v.anchor_right = 0.5; v.anchor_top = 1; v.anchor_bottom = 1; v.offset_left = -270; v.offset_right = 270; v.offset_top = -420; v.offset_bottom = -40; v.grow_vertical = Control.GROW_DIRECTION_BEGIN; menu.add_child(v)
	v.add_child(label("Rekord: %s xal   |   %s ₼" % [_fmt(Save.record), _fmt(Save.coins)], 32, CREAM, 10)); v.add_child(button("OYNA", show_levels, Color("3f9a34"), 62, 126)); v.add_child(_quest_btn())
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 16); v.add_child(h)
	var h0 := HBoxContainer.new(); h0.add_theme_constant_override("separation", 16); v.add_child(h0); v.move_child(h0, h.get_index())
	for q in [["Geyim", show_dress, Color("8a4fa0")], ["Hava: " + WNAME[Save.weather], show_weather, Color("2f6f9f")]]: var b := button(q[0], q[1], q[2], 34 if q[0] == "Geyim" else 28, 80); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.size_flags_stretch_ratio = 1.0; b.custom_minimum_size.x = 262; h0.add_child(b)
	for q in [["Ayarlar", show_settings], ["Necə oynanır", show_help]]: var b := button(q[0], q[1], Color("96602c"), 34, 88); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(b)
	if Demo.on(): v.add_child(button("Demo: yer seç", show_spots, Color("5a4a8a"), 30, 72))
	if not OS.has_feature("web"): v.add_child(button("Çıxış", func() -> void: Save.store(); get_tree().quit(), Color("7a3b2c"), 30, 72))

func _menu_art() -> void: # sahibin verdiyi giriş şəkli: loqo və üz həmişə görünür, altı düymələrin arxasında qalır
	var tx: Texture2D = load("res://ui/giris.jpg"); var ar := float(tx.get_height()) / tx.get_width(); var r: Array[TextureRect] = []
	for i in 2: var q := TextureRect.new(); q.texture = tx; q.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; q.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(q); r.append(q)
	r[0].modulate = Color(0.35, 0.35, 0.35); menu.clip_contents = true
	var fit := func() -> void:
		var z := menu.size; var w := minf(z.x, z.y * 0.68) # enli ekranda (planşet, kompüter) ortada, yanlar tünd
		w = maxf(w, z.y / ar); var h := w * ar; r[1].size = Vector2(w, h); r[1].position = Vector2((z.x - w) * 0.5, -minf((h - z.y) * 0.75, h * 0.15))
		r[0].visible = z.x > w + 1.0; r[0].size = Vector2(z.x, z.x * ar); r[0].position = Vector2(0, -z.x * ar * 0.35)
	menu.resized.connect(fit); fit.call()

func show_game() -> void: _wipe(); game.visible = true; show_route(main.stage >= 2)

func show_spots() -> void: # demo: birbaşa istənilən hissədən başla; birincisi ən yenisidir
	var v := _panel("Demo"); v.add_child(label("Yenilik:", 32)); var q: Array = Demo.SPOTS
	v.add_child(button(q[0][0], func() -> void: main.jump(0), Color("3f9a34"), 38, 124)); v.add_child(label("Başqa yerdən başla:", 28))
	for i in range(1, q.size()): v.add_child(button(q[i][0], func() -> void: main.jump(i), Color("2f6f9f"), 32, 78))
	v.add_child(button("Oyunun menyusu", func() -> void: close_panel(), Color("7a3b2c"), 32, 78))

func show_levels() -> void: # səviyyə seçimi
	var v := _panel("Səviyyə seç")
	for q in [["1. Kənd", 1, Color("3f9a34"), "Kənd yolu, heyvanlar, traktorlar", "Rekord: %s xal, %s m" % [_fmt(Save.record), _fmt(Save.record_m)]], ["2. Bakı", 2, Color("2f6f9f"), "Lökbatan dairəsindən 28 Malladək", "Rekord: %s xal, %s m" % [_fmt(Save.record2), _fmt(Save.record2_m)]], ["3. Bulvar", 3, Color("c8791e"), "Dəniz kənarı: skuter, skeyt, velosiped", "Rekord: %s xal, %s m" % [_fmt(Save.record3), _fmt(Save.record3_m)]]]:
		v.add_child(button(q[0], func() -> void: main.start_game(q[1]), q[2], 52, 100)); v.add_child(label(q[3], 28)); v.add_child(label(q[4], 25, Color("e8c98a")))
		if q[1] < 3: var gap := Control.new(); gap.custom_minimum_size.y = 10; v.add_child(gap)
	v.add_child(button("Geri", func() -> void: close_panel(), Color("7a3b2c"), 32, 76))

func _panel(title: String) -> VBoxContainer:
	close_panel(); panel = Control.new(); panel.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(panel); var dim := ColorRect.new(); dim.color = Color(0, 0, 0, 0.5); dim.set_anchors_preset(Control.PRESET_FULL_RECT); panel.add_child(dim)
	var cc := CenterContainer.new(); cc.set_anchors_preset(Control.PRESET_FULL_RECT); panel.add_child(cc); var p := PanelContainer.new(); var s := box(Color("3a2616"), 36, 7, Color("c08a4a")); s.content_margin_left = 34; s.content_margin_right = 34; s.content_margin_top = 24; s.content_margin_bottom = 34; s.shadow_size = 24; s.shadow_color = Color(0, 0, 0, 0.5); p.add_theme_stylebox_override("panel", s); p.custom_minimum_size = Vector2(610, 0); cc.add_child(p)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 16); p.add_child(v); v.add_child(label(title, 60, Color("ffc23c"), 14, title_f)); return v
func close_panel() -> bool:
	if is_instance_valid(panel) and not panel.is_queued_for_deletion():
		if panel.has_meta("wx"): _weather_done(); return true
		if panel.has_meta("snd"): _sound_done(); return true
		if panel.has_meta("dress"): _dress_done(); return true
		if panel.has_meta("qst"): _quests_done(); return true
		if main and main.get_tree().paused and panel.has_meta("pause"): main.toggle_pause(); return true
		panel.queue_free(); panel = null; return true
	return false

func show_pause(on: bool) -> void:
	if is_instance_valid(panel): panel.queue_free(); panel = null
	if not on: return
	var v := _panel("Fasilə"); panel.set_meta("pause", true); v.add_child(button("Davam et", func() -> void: main.toggle_pause())); v.add_child(button("Yenidən başla", func() -> void: main.toggle_pause(); main.restart(), Color("c8791e")))
	_toggle(v, "Musiqi", "music"); _toggle(v, "Səslər", "sound"); v.add_child(button("Səs səviyyəsi", show_sound, Color("2f6f9f"), 34, 80)); v.add_child(button("Hava və vaxt", show_weather, Color("2f6f9f"), 34, 80)); v.add_child(_quest_btn()); v.add_child(button("Baş menyu", func() -> void: main.toggle_pause(); main.to_menu(), Color("7a3b2c")))

func _toggle(v: VBoxContainer, txt: String, key: String) -> void:
	var b: Button = button("", func() -> void: pass, Color("6b4a2a"), 34, 80); var upd := func() -> void: b.text = "%s: %s" % [txt, "açıq" if Save.get(key) else "bağlı"]
	b.pressed.connect(func() -> void: Save.set(key, not Save.get(key)); Save.store(); upd.call()); upd.call(); v.add_child(b)
func _cycle(v: VBoxContainer, txt: String, key: String, names: Array, from: int, cb := Callable()) -> void:
	var b: Button = button("", func() -> void: pass, Color("6b4a2a"), 34, 80); var upd := func() -> void: b.text = "%s: %s" % [txt, names[Save.get(key) - from]]
	b.pressed.connect(func() -> void:
		Save.set(key, (Save.get(key) - from + 1) % names.size() + from); Save.store(); upd.call()
		if cb.is_valid(): cb.call())
	upd.call(); v.add_child(b)

var over: Array = []
func _quest_btn() -> Button: # mükafat gözləyirsə qızılı, yoxsa sakit rəngdə
	var n := Quest.waiting(); return button("Tapşırıqlar: mükafatın hazırdır!" if n > 0 else "Tapşırıqlar  %d/3" % Quest.finished(), show_quests, Color("d08a12") if n > 0 else Color("2f7f78"), 30 if n > 0 else 34, 80)

func show_quests() -> void:
	var from := "menu"
	if is_instance_valid(panel):
		for k in ["pause", "over"]: if panel.has_meta(k): from = k
		if panel.has_meta("qst"): from = panel.get_meta("qst")
		for k in ["pause", "over", "qst"]: panel.remove_meta(k) # pauza davam edir
	var v := _panel("Tapşırıqlar"); panel.set_meta("qst", from); v.add_child(label("Yeni tapşırıqlara: %s" % Quest.left(), 26, Color("e8c98a")))
	for i in Save.q_list.size(): _quest_card(v, i)
	var paid: bool = Save.q_last == Save.q_day; var t := "Bu günlük hamısı bitdi! Sabah yenisi gələcək." if paid else "Üçünü də bitir: əlavə +%d ₼" % Quest.bonus()
	if Save.q_streak > 0: t += "\nArdıcıl gün: %d" % Save.q_streak
	v.add_child(label(t, 28, Color("9be67a") if paid else CREAM)); v.add_child(button("Bağla", func() -> void: close_panel(), Color("7a3b2c"), 34, 80))

func _quest_card(v: VBoxContainer, i: int) -> void:
	var q: Array = Save.q_list[i]; var done: bool = q[3] >= q[1]; var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(Color("54391f") if not done else Color("3f5a26"), 24, 3, Color("8ec45a") if done else Color("7d5a35"))); v.add_child(p)
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 14); p.add_child(h); var c := VBoxContainer.new(); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; c.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_theme_constant_override("separation", 8); h.add_child(c)
	var l := label(Quest.text(q), 28); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = 340; c.add_child(l)
	var b := ProgressBar.new(); b.custom_minimum_size.y = 34; b.max_value = q[1]; b.value = q[3]; b.show_percentage = false; b.add_theme_stylebox_override("background", box(Color(0, 0, 0, 0.45), 17)); b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if q[3] > 0.0: var f := box(Color("8ec45a") if done else Color("ffb52e"), 17); f.content_margin_left = 17; f.content_margin_right = 17; b.add_theme_stylebox_override("fill", f)
	else: b.add_theme_stylebox_override("fill", StyleBoxEmpty.new())
	var n := label("%s / %s" % [Quest.num(int(q[3])), Quest.num(int(q[1]))], 22, Color.WHITE, 6); n.set_anchors_preset(Control.PRESET_FULL_RECT); b.add_child(n); c.add_child(b)
	if done and q[4] == 0:
		var a := button("Al\n+%d ₼" % int(q[2]), func() -> void: _quest_take(i), Color("d08a12"), 28, 96); a.custom_minimum_size.x = 140; a.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(a)
	else: var s := label("Alındı" if done else "+%d ₼" % int(q[2]), 28, Color("9be67a") if done else Color("ffd94a"), 6, title_f); s.custom_minimum_size.x = 140; h.add_child(s)

func _quest_take(i: int) -> void:
	var got := Quest.claim(i)
	if got == 0: return
	Sfx.play("power", -3.0); show_quests()
	var l := label("+%d ₼" % got, 84, Color("ffd94a"), 20, title_f); l.set_anchors_preset(Control.PRESET_CENTER_TOP); l.offset_left = -300; l.offset_right = 300; l.offset_top = 90; l.offset_bottom = 200; panel.add_child(l)
	var tw := l.create_tween(); tw.tween_interval(0.6); tw.tween_property(l, "position:y", 10.0, 0.7); tw.parallel().tween_property(l, "modulate:a", 0.0, 0.7); tw.tween_callback(l.queue_free)

func _quests_done() -> void:
	var from: String = panel.get_meta("qst"); panel.queue_free(); panel = null
	if from == "pause": show_pause(true)
	elif from == "over": show_over(over[0], over[1], over[2], over[3])
	elif main.state == main.S.MENU: show_menu()

func show_settings() -> void:
	var v := _panel("Ayarlar"); _toggle(v, "Musiqi", "music"); _toggle(v, "Səslər", "sound"); v.add_child(button("Səs səviyyəsi", show_sound, Color("2f6f9f"), 34, 80)); _cycle(v, "Qrafika", "quality", ["Avto", "Aşağı", "Orta", "Yüksək", "Ultra"], -1, main.pick_quality); _toggle(v, "Sürət bulanıqlığı", "blur")
	v.add_child(button("Hava və vaxt", show_weather, Color("2f6f9f"), 34, 80)); v.add_child(label("Ekran: %s · rejim %d" % [Guard.gpu(), Save.safe], 20)); v.add_child(button("Foto müəllifləri", show_credits, Color("96602c"), 30, 76)); v.add_child(button("Bağla", func() -> void: close_panel()))
const WNAME := ["Avto", "Günəşli", "Buludlu", "Dumanlı", "Yağışlı", "Tufan", "Qarlı"]
func show_weather() -> void: # aşağıda panel, yuxarıda kənd: seçilən hava dərhal görünür
	if is_instance_valid(panel) and panel.has_meta("pause"): panel.remove_meta("pause") # pauza davam edir
	var v := _panel("Hava"); panel.set_meta("wx", true); (panel.get_child(0) as ColorRect).color = Color(0, 0, 0, 0.0); var cc: CenterContainer = panel.get_child(1); cc.anchor_top = 0.42
	if is_instance_valid(menu): menu.visible = false
	_choice(v, "weather", 4, [[WNAME[0], 0], [WNAME[1], 1], [WNAME[2], 2], [WNAME[3], 3], [WNAME[4], 4], [WNAME[5], 5], [WNAME[6], 6]])
	v.add_child(label("Günün vaxtı", 34)); _choice(v, "time_mode", 4, [["Avto", 0], ["Gündüz", 1], ["Axşam", 3], ["Gecə", 2]]); v.add_child(button("Hazırdır", func() -> void: close_panel(), Color("3f9a34"), 38, 84))

func _choice(v: VBoxContainer, key: String, cols: int, opts: Array) -> void:
	var g := GridContainer.new(); g.columns = cols; g.add_theme_constant_override("h_separation", 10); g.add_theme_constant_override("v_separation", 12); v.add_child(g); var bs: Array[Button] = []
	var upd := func() -> void:
		for i in bs.size(): bs[i].self_modulate = Color.WHITE if Save.get(key) == opts[i][1] else Color(0.42, 0.40, 0.42); bs[i].add_theme_color_override("font_color", Color.WHITE if Save.get(key) == opts[i][1] else Color(2.0, 1.9, 1.7))
	for o in opts:
		var b := button(o[0], func() -> void: Save.set(key, o[1]); Save.store(); main.apply_weather(); upd.call(), Color("c8791e"), 28, 74); b.custom_minimum_size.x = 142; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; bs.append(b); g.add_child(b)
	upd.call()

func _weather_done() -> void:
	panel.queue_free(); panel = null
	if main.get_tree().paused: show_pause(true)
	elif main.state == main.S.MENU: show_menu()

func show_dress() -> void: # ortada canlı Miriş, yanlarda dörd yer, aşağıda seçilmiş yerin geyimləri
	close_panel(); main.dress_room(true)
	if is_instance_valid(menu): menu.visible = false
	panel = DressPanel.new(); panel.hud = self; panel.set_meta("dress", true); panel.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(panel)
func _dress_done() -> void:
	panel.queue_free(); panel = null; main.dress_room(false); show_menu()

const SOUNDS := [["Musiqi", "v_music", ""], ["Danışıq", "v_voice", "m_salam"], ["Heyvanlar", "v_animal", "qoyun"], ["Traktor, velosiped", "v_road", "siqnal"], ["Təbiət", "v_nature", ""], ["Oyun effektləri", "v_fx", "coin"]]
func show_sound() -> void: # hər səs qrupu: azalt, çoxalt və ya zolağa toxun
	var from := "pause" if is_instance_valid(panel) and panel.has_meta("pause") else "settings"
	if from == "pause": panel.remove_meta("pause") # pauza davam edir
	var v := _panel("Səs səviyyəsi"); panel.set_meta("snd", from); v.add_theme_constant_override("separation", 8); var all: Array[Callable] = []
	for q in SOUNDS: all.append(_level(v, q[0], q[1], q[2]))
	v.add_child(button("Adi səviyyə", func() -> void:
		for k in Save.LEVELS: Save.set(k, 7)
		Save.store()
		for c in all: c.call(), Color("96602c"), 30, 72))
	v.add_child(button("Hazırdır", func() -> void: close_panel(), Color("3f9a34"), 38, 84))

func _level(v: VBoxContainer, txt: String, key: String, sample: String) -> Callable:
	var l := label("", 28); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT; v.add_child(l); var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 14); v.add_child(h)
	var bar_ := HBoxContainer.new(); bar_.add_theme_constant_override("separation", 5); bar_.size_flags_horizontal = Control.SIZE_EXPAND_FILL; bar_.mouse_filter = Control.MOUSE_FILTER_STOP
	var upd := func() -> void:
		var n: int = Save.get(key); l.text = "%s: %s" % [txt, "səssiz" if n == 0 else "%d%%" % (n * 10)]
		for i in 10: (bar_.get_child(i) as Panel).self_modulate = Color("ffb52e") if i < n else Color(0.40, 0.32, 0.26)
	var put := func(n: int) -> void:
		n = clampi(n, 0, 10)
		if n == Save.get(key): return
		Save.set(key, n); Save.set("music" if key == "v_music" else "sound", true); Save.store(); upd.call(); Sfx.start_beds()
		if sample != "": Sfx.play(sample, -4.0)
	for i in 10:
		var p := Panel.new(); p.add_theme_stylebox_override("panel", box(Color.WHITE, 8)); p.size_flags_horizontal = Control.SIZE_EXPAND_FILL; p.mouse_filter = Control.MOUSE_FILTER_IGNORE; p.custom_minimum_size.y = 40; p.size_flags_vertical = Control.SIZE_SHRINK_CENTER; bar_.add_child(p)
	bar_.gui_input.connect(func(e: InputEvent) -> void:
		if (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT) or (e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT): put.call(ceili(e.position.x / maxf(1.0, bar_.size.x) * 10.0)))
	for d in [-1, 1]:
		var b := button("–" if d < 0 else "+", func() -> void: put.call(int(Save.get(key)) + d), Color("c8791e"), 44, 66); b.custom_minimum_size.x = 84; b.set_meta("lv", key + ("-" if d < 0 else "+")); h.add_child(b)
		if d < 0: h.add_child(bar_)
	upd.call(); return upd

func _sound_done() -> void:
	var from: String = panel.get_meta("snd"); panel.queue_free(); panel = null
	if from == "pause": show_pause(true)
	else: show_settings()

func show_credits() -> void:
	var v := _panel("Foto müəllifləri"); var l := label("Dağ, ev, daş, kirəmit, qapı və pəncərə fotoları:\n\n" + CREDITS + "\n\nGoogle Open Images / Flickr. Lisenziya: CC BY 2.0\ncreativecommons.org/licenses/by/2.0\nFotolar oyun üçün kəsilib və dəyişdirilib.\n\nBitki toxumaları: ez-tree, Daniel Greenheck (MIT)", 24); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = 560; v.add_child(l); v.add_child(button("Geri", show_settings))
func show_help() -> void:
	var v := _panel("Necə oynanır"); var l := label("Barmağını ekranda sürüşdür:\n\nSola / sağa – zolağı dəyiş\nYuxarı – tullan\nAşağı – sürüş\n\nTirin, paltar ipinin, şlaqbaumun altından sürüş,\nsamanın, qoyunun, yol konusunun üstündən tullan.\nİnək, at, araba və maşın hündürdür – yan keç!\n\nKənd → Bakı → 28 Mall → Bulvar. Yolun sonu yoxdur!\n\nNar: +25 ₼    Maqnit: pulları çəkir\nArmudu çay: toxunulmazlıq və sürət\nSkeyt: aşağı sürüşdür – uzanıb altından keç\nSkuter: xal 2×, hər fənd +100 ₼\nVelosiped: önünü qaldır, 5 saniyə saxla: +1000 ₼\nÜrək: +1 can    2×: ikiqat xal", 29); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size = Vector2(540, 0); v.add_child(l); v.add_child(button("Aydındır", func() -> void: close_panel()))
func show_over(s: int, m: int, c: int, nr: bool) -> void:
	over = [s, m, c, nr]; game.visible = false; var v := _panel("YENİ REKORD!" if nr else "Oyun bitdi"); v.add_child(label(_fmt(s), 104, Color.WHITE, 18, title_f)); v.add_child(label("Məsafə: %s m     Yığılan: %s ₼\nRekord: %s xal" % [_fmt(m), _fmt(c), _fmt(main.record())], 32))
	if main.lap > 0: v.add_child(label("Tam dövrə: %d" % main.lap, 30, Color("8ad0ff")))
	var b := button("Davam et (%d ₼)" % main.CONT_COST, func() -> void: main.do_continue(), Color("c8791e")); b.disabled = Save.coins < main.CONT_COST; v.add_child(b)
	if main.stage >= 2 and main.cp_m > 0.0: v.add_child(button("%s – oradan başla" % Route.names()[Route.part(main.cp_m)], func() -> void: main.from_checkpoint(), Color("2f6f9f"), 28, 84))
	v.add_child(button("Yenidən başla", func() -> void: main.restart())); v.add_child(_quest_btn()); v.add_child(button("Baş menyu", func() -> void: main.to_menu(), Color("7a3b2c"))); panel.set_meta("over", true)
