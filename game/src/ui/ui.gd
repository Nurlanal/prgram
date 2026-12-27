class_name UI
## Ortaq stil: rənglər, şrift, düymə/panel qurucuları
const BG := Color(.016, .055, .10); const PANEL := Color(.022, .075, .13, .86); const LINE := Color(.35, .62, .72, .28); const TEAL := Color(.05, .72, .78); const GOLD := Color(.90, .70, .36); const TXT := Color(.93, .96, .98); const DIM := Color(.62, .73, .80); const RED := Color(.92, .28, .27); const GREEN := Color(.32, .86, .52)
static var _f := {}
static func font(w := 500) -> Font:
	if not _f.has(w): var v := FontVariation.new(); v.base_font = load("res://assets/fonts/Exo2.ttf"); v.fallbacks = [load("res://assets/fonts/Symbols.ttf")]; v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): w}; _f[w] = v
	return _f[w]
static func box(c: Color, r := 10, bc := Color.TRANSPARENT, bw := 0, pad := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(r); s.border_color = bc; s.set_border_width_all(bw); s.set_content_margin_all(pad); return s
static func label(t: String, sz := 20, c := TXT, w := 500) -> Label: var l := Label.new(); l.text = t; l.add_theme_font_override("font", font(w)); l.add_theme_font_size_override("font_size", sz); l.add_theme_color_override("font_color", c); return l
static func btn(t: String, cb: Callable, sz := 22, primary := false) -> Button:
	var b := Button.new(); b.text = t; b.focus_mode = Control.FOCUS_NONE; b.mouse_filter = Control.MOUSE_FILTER_PASS; b.add_theme_font_override("font", font(650)); b.add_theme_font_size_override("font_size", sz); b.custom_minimum_size.y = 54
	var c := TEAL if primary else Color(.05, .13, .20, .85); b.add_theme_stylebox_override("normal", box(c, 10, LINE if not primary else TEAL, 1, 12)); b.add_theme_stylebox_override("hover", box(c.lightened(.08), 10, TEAL, 1, 12)); b.add_theme_stylebox_override("pressed", box(c.darkened(.25), 10, GOLD, 2, 12))
	for k in ["font_color", "font_hover_color", "font_pressed_color"]: b.add_theme_color_override(k, Color(.01, .06, .09) if primary else TXT)
	b.pressed.connect(cb); return b
static func panel(pad := 18) -> PanelContainer: var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(PANEL, 14, LINE, 1, pad)); return p
## seçim zolağı: [[dəyər, mətn], …]
static func seg(opts: Array, cur: Variant, cb: Callable, sz := 18) -> HFlowContainer:
	var h := HFlowContainer.new(); h.add_theme_constant_override("h_separation", 6); h.add_theme_constant_override("v_separation", 6); h.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for o in opts: var on := str(o[0]) == str(cur); var b := btn(o[1], func(): cb.call(o[0]), sz, on); b.custom_minimum_size = Vector2(64, 46); h.add_child(b)
	return h
static func slider(v: float, a: float, b: float, st: float, cb: Callable) -> HSlider:
	var s := HSlider.new(); s.min_value = a; s.max_value = b; s.step = st; s.value = v; s.custom_minimum_size = Vector2(260, 46); s.size_flags_horizontal = Control.SIZE_EXPAND_FILL; s.focus_mode = Control.FOCUS_NONE; var t := box(Color(.1, .2, .28), 5); t.content_margin_top = 5; t.content_margin_bottom = 5; s.add_theme_stylebox_override("slider", t); var f := box(TEAL, 5); f.content_margin_top = 5; f.content_margin_bottom = 5; s.add_theme_stylebox_override("grabber_area", f); s.add_theme_stylebox_override("grabber_area_highlight", f); s.value_changed.connect(cb); return s
