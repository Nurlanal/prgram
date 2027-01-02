class_name Look
## Ortaq görünüş: rənglər, şriftlər, düymə və sürgü üslubu.
const BONE := Color(.91, .89, .83)
const DIM := Color(.62, .61, .56)
const SAND := Color(.80, .66, .42)
const RED := Color(.80, .22, .16)
const INK := Color(.035, .042, .045)
static var f5: Font
static var f7: Font
static var _t: Theme

static func fonts() -> void:
	if f5: return
	f5 = load("res://fonts/barlow-500.ttf"); f7 = load("res://fonts/barlow-700.ttf")

static func box(bg: Color, l := 0, lc := SAND, pad := 14) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = bg; s.border_width_left = l; s.border_color = lc; s.content_margin_left = pad; s.content_margin_right = pad; s.content_margin_top = 8; s.content_margin_bottom = 8; s.corner_radius_bottom_right = 2; s.corner_radius_top_right = 2; return s

static func theme() -> Theme:
	if _t: return _t
	fonts(); var t := Theme.new(); _t = t; t.default_font = f5; t.default_font_size = 23
	var n := box(Color(0, 0, 0, 0), 2, Color(BONE, .16)); var h := box(Color(SAND, .13), 4); var p := box(Color(SAND, .26), 4)
	for c in ["Button", "OptionButton"]:
		t.set_stylebox("normal", c, n); t.set_stylebox("hover", c, h); t.set_stylebox("pressed", c, p); t.set_stylebox("focus", c, StyleBoxEmpty.new()); t.set_stylebox("disabled", c, box(Color(0, 0, 0, 0), 2, Color(BONE, .06))); t.set_stylebox("hover_pressed", c, p)
		t.set_color("font_color", c, BONE); t.set_color("font_hover_color", c, Color.WHITE); t.set_color("font_pressed_color", c, Color.WHITE); t.set_color("font_disabled_color", c, Color(DIM, .5)); t.set_color("font_focus_color", c, BONE); t.set_color("font_hover_pressed_color", c, Color.WHITE)
	t.set_color("font_color", "Label", BONE)
	var tr := StyleBoxFlat.new(); tr.bg_color = Color(BONE, .16); tr.content_margin_top = 3; tr.content_margin_bottom = 3; var fl: StyleBoxFlat = tr.duplicate(); fl.bg_color = SAND
	t.set_stylebox("slider", "HSlider", tr); t.set_stylebox("grabber_area", "HSlider", fl); t.set_stylebox("grabber_area_highlight", "HSlider", fl); var k := knob(); t.set_icon("grabber", "HSlider", k); t.set_icon("grabber_highlight", "HSlider", k); t.set_icon("grabber_disabled", "HSlider", k)
	var sb := StyleBoxFlat.new(); sb.bg_color = Color(BONE, .22); sb.content_margin_left = 3; sb.content_margin_right = 3; var sg := StyleBoxFlat.new(); sg.bg_color = Color(BONE, .05); sg.content_margin_left = 3; sg.content_margin_right = 3
	t.set_stylebox("scroll", "VScrollBar", sg)
	for g in ["grabber", "grabber_highlight", "grabber_pressed"]: t.set_stylebox(g, "VScrollBar", sb)
	return t

static func knob() -> ImageTexture:
	var i := Image.create(30, 38, false, Image.FORMAT_RGBA8); i.fill(Color(0, 0, 0, 0)); i.fill_rect(Rect2i(8, 2, 14, 34), BONE); i.fill_rect(Rect2i(14, 10, 2, 18), Color(.3, .28, .24)); return ImageTexture.create_from_image(i)

static func label(t: String, s := 23, c := BONE, bold := false) -> Label:
	var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", s); l.add_theme_color_override("font_color", c); if bold: l.add_theme_font_override("font", f7)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE; return l

static func btn(t: String, f: Callable, s := 24) -> Button:
	var b := Button.new(); b.text = t; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.add_theme_font_size_override("font_size", s); b.custom_minimum_size.y = 52; b.focus_mode = Control.FOCUS_NONE; b.pressed.connect(func(): Sfx.play("ui", .5, 1, "Ui"); f.call()); return b
