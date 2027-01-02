class_name Menu extends Control
## Ana menyu, missiyalar, silahlar, parametrlər, fasilə, nəticə və xatirə ekranları.
signal play(m: int, s: int)
signal resume
signal retry
signal to_menu
signal edit_hud
const MEMO := ["Azərbaycanın Milli Qəhrəmanı", "Mübariz İbrahimovun əziz xatirəsinə", "həsr olunur."]
const NOTE := "Bu oyun real hadisələrdən ilhamlanan bədii əsərdir. Hadisələr və personajlar bədii məqsədlə dəyişdirilmişdir."
var page := ""
var root: Control
var back := Callable()
var spin: Node3D
var in_game := false
var shade: ColorRect
var ins_l := 0.0

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); theme = Look.theme(); mouse_filter = MOUSE_FILTER_IGNORE

func clear() -> void:
	if root: root.queue_free()
	root = Control.new(); root.set_anchors_and_offsets_preset(PRESET_FULL_RECT); root.mouse_filter = MOUSE_FILTER_IGNORE; add_child(root); spin = null; back = Callable()
	var w := DisplayServer.window_get_size(); ins_l = clampf(DisplayServer.get_display_safe_area().position.x, 0, 160) * size.x / maxf(1, w.x) if OS.has_feature("mobile") else 0.0
func hide_all() -> void:
	page = ""
	if root:
		root.queue_free(); root = null

func grad(a: float, full := false) -> void:
	var r := TextureRect.new(); var t := GradientTexture2D.new(); var gr := Gradient.new(); gr.set_color(0, Color(0, 0, 0, a)); gr.set_color(1, Color(0, 0, 0, a if full else 0.0)); t.gradient = gr; t.width = 64; t.height = 4; r.texture = t; r.stretch_mode = TextureRect.STRETCH_SCALE; r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.set_anchors_and_offsets_preset(PRESET_FULL_RECT); if not full: r.anchor_right = .62
	r.mouse_filter = MOUSE_FILTER_STOP if full else MOUSE_FILTER_IGNORE; root.add_child(r)

func col(x: float, y: float, w: float, sep := 2) -> VBoxContainer:
	var v := VBoxContainer.new(); v.position = Vector2(x + ins_l, y); v.custom_minimum_size.x = w; v.size.x = w; v.add_theme_constant_override("separation", sep); root.add_child(v); return v

func main_menu() -> void:
	clear(); page = "main"; in_game = false; grad(.82)
	var h := Look.label("SON MÖVQE", 92, Look.BONE, true); h.position = Vector2(64 + ins_l, 34); root.add_child(h)
	var s := Look.label("Mübariz İbrahimovun əziz xatirəsinə", 22, Look.SAND); s.position = Vector2(68 + ins_l, 138); root.add_child(s)
	var v := col(64, 190, 340, 2); var can: bool = Cfg.d.mission > 0 or Cfg.d.step > 0
	v.add_child(Look.btn("Oyuna başla", func(): play.emit(0, 0))); var c := Look.btn("Davam et", func(): play.emit(Cfg.d.mission, Cfg.d.step)); c.disabled = not can; v.add_child(c)
	if can and Cfg.d.mission < 5: c.text = "Davam et: " + Missions.M[Cfg.d.mission].n
	v.add_child(Look.btn("Missiyalar", missions)); v.add_child(Look.btn("Silahlar", weapons)); v.add_child(Look.btn("Qrafika", settings.bind("Qrafika"))); v.add_child(Look.btn("İdarəetmə", settings.bind("İdarəetmə"))); v.add_child(Look.btn("Səs", settings.bind("Səs"))); v.add_child(Look.btn("Haqqında", about)); v.add_child(Look.btn("Çıxış", func(): get_tree().quit()))
	for b in v.get_children(): b.custom_minimum_size.y = 50
	back = Callable()

func head(t: String, f: Callable) -> void:
	back = f; var b := Look.btn("Geri", f, 22); b.position = Vector2(56 + ins_l, 30); b.custom_minimum_size = Vector2(110, 50); root.add_child(b); var h := Look.label(t, 44, Look.BONE, true); h.position = Vector2(192 + ins_l, 26); root.add_child(h)

func scroll(y := 104.0) -> VBoxContainer:
	var s := ScrollContainer.new(); s.set_anchors_and_offsets_preset(PRESET_FULL_RECT); s.offset_left = 56 + ins_l; s.offset_top = y; s.offset_right = -56; s.offset_bottom = -20; s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; s.scroll_deadzone = 12; root.add_child(s); var v := VBoxContainer.new(); v.size_flags_horizontal = SIZE_EXPAND_FILL; v.add_theme_constant_override("separation", 6); s.add_child(v); return v

func missions() -> void:
	clear(); page = "missions"; grad(.80, true); head("Missiyalar", main_menu); var v := scroll()
	for i in Missions.M.size():
		var m: Dictionary = Missions.M[i]; var ok: bool = i <= Cfg.d.unlocked or i == 5; var b := Look.btn("", func(): play.emit(i, 0)); b.custom_minimum_size.y = 86; b.disabled = not ok; v.add_child(b)
		var n := Look.label("%02d" % (i + 1), 40, Color(Look.SAND, 1.0 if ok else .3), true); n.position = Vector2(22, 16); b.add_child(n)
		var t := Look.label(m.n, 27, Color(Look.BONE, 1.0 if ok else .4), true); t.position = Vector2(94, 9); b.add_child(t); var d := Look.label(m.d if ok else "Əvvəlki missiyanı tamamla", 20, Color(Look.DIM, 1.0 if ok else .6)); d.position = Vector2(94, 44); b.add_child(d)

var wv := 0
func weapons() -> void:
	clear(); page = "weapons"; grad(.88, true); head("Silahlar", main_menu); var k: String = WeaponDB.ORDER[wv]; var W: Dictionary = WeaponDB.W[k]
	var v := col(56, 120, 300, 4)
	for i in 3:
		var b := Look.btn(WeaponDB.W[WeaponDB.ORDER[i]].n, func(): wv = i; weapons())
		if i == wv:
			b.add_theme_stylebox_override("normal", Look.box(Color(Look.SAND, .2), 4))
		v.add_child(b)
	var c := SubViewportContainer.new(); c.stretch = true; c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.offset_left = 380 + ins_l; c.offset_top = 90; c.offset_right = -30; c.offset_bottom = -250; c.mouse_filter = MOUSE_FILTER_STOP; root.add_child(c); var sv := SubViewport.new(); sv.own_world_3d = true; sv.transparent_bg = true; sv.msaa_3d = Viewport.MSAA_4X; c.add_child(sv)
	var cam := Camera3D.new(); cam.fov = 26; cam.position = Vector3(0, .05, 1.25 if k != "pistol" else .5); sv.add_child(cam); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0, 0, 0, 0); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.6, .68, .8); e.ambient_light_energy = .7; e.tonemap_mode = Environment.TONE_MAPPER_ACES; cam.environment = e
	for l in [[Vector3(-40, 40, 0), 2.6, Color(1, .93, .82)], [Vector3(-15, -130, 0), 1.6, Color(.6, .75, 1)]]: var d := DirectionalLight3D.new(); d.rotation_degrees = l[0]; d.light_energy = l[1]; d.light_color = l[2]; sv.add_child(d)
	var n: Node3D = load("res://models/w_%s.glb" % k).instantiate(); Mats.dress(n); var sp := Node3D.new(); sv.add_child(sp); sp.add_child(n); var bb := AABB(); for m in n.find_children("*", "MeshInstance3D", true, false): var a: AABB = m.transform * m.get_aabb(); bb = a if bb.size == Vector3.ZERO else bb.merge(a)
	n.position = -bb.get_center(); spin = sp; sp.rotation.y = PI / 2 - .35; c.gui_input.connect(func(ev): if ev is InputEventMouseMotion and ev.button_mask: sp.rotation.y += ev.relative.x * .01)
	var q := VBoxContainer.new(); q.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE); q.offset_left = 400 + ins_l; q.offset_right = -56; q.offset_top = -240; q.add_theme_constant_override("separation", 5); root.add_child(q); q.add_child(Look.label("%s – %s" % [W.n, W.tp], 30, Look.BONE, true)); var de := Look.label(W.d, 21, Look.DIM); de.autowrap_mode = TextServer.AUTOWRAP_WORD; q.add_child(de)
	for i in 4:
		var h := HBoxContainer.new(); q.add_child(h); var lb := Look.label(["Zədə", "Atış sürəti", "Dəqiqlik", "Yüngüllük"][i], 20); lb.custom_minimum_size.x = 150; h.add_child(lb); var bar := ProgressBar.new(); bar.show_percentage = false; bar.value = W.st[i]; bar.custom_minimum_size = Vector2(300, 8); bar.size_flags_vertical = SIZE_SHRINK_CENTER; var s1 := StyleBoxFlat.new(); s1.bg_color = Color(Look.BONE, .14); var s2 := StyleBoxFlat.new(); s2.bg_color = Look.SAND; bar.add_theme_stylebox_override("background", s1); bar.add_theme_stylebox_override("fill", s2); h.add_child(bar)

func _row(v: VBoxContainer, t: String, hint := "") -> HBoxContainer:
	var h := HBoxContainer.new(); h.custom_minimum_size.y = 54; v.add_child(h); var q := VBoxContainer.new(); q.size_flags_horizontal = SIZE_EXPAND_FILL; q.alignment = BoxContainer.ALIGNMENT_CENTER; q.add_theme_constant_override("separation", -4); h.add_child(q); q.add_child(Look.label(t, 23)); if hint != "": q.add_child(Look.label(hint, 17, Look.DIM))
	return h
func _toggle(v: VBoxContainer, t: String, k: String, hint := "") -> void:
	var h := _row(v, t, hint); var b := Look.btn("Açıq" if Cfg.d[k] else "Bağlı", func(): pass, 22); b.custom_minimum_size.x = 130; h.add_child(b); b.pressed.connect(func(): Cfg.d[k] = not Cfg.d[k]; b.text = "Açıq" if Cfg.d[k] else "Bağlı"; Cfg.apply(); Cfg.save())
func _slide(v: VBoxContainer, t: String, k: String, a: float, b: float, st: float, fmt: String, mul := 1.0) -> void:
	var h := _row(v, t); var s := HSlider.new(); s.min_value = a; s.max_value = b; s.step = st; s.value = Cfg.d[k]; s.custom_minimum_size = Vector2(340, 50); s.focus_mode = FOCUS_NONE; h.add_child(s); var l := Look.label(fmt % (float(Cfg.d[k]) * mul), 22, Look.SAND); l.custom_minimum_size.x = 84; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; h.add_child(l); s.value_changed.connect(func(x): Cfg.d[k] = x; l.text = fmt % (x * mul); Cfg.changed.emit()); s.drag_ended.connect(func(_c): Cfg.save())
func _choice(v: VBoxContainer, t: String, o: Array, cur: int, f: Callable, hint := "") -> void:
	var h := _row(v, t, hint); var bs: Array = []
	for i in o.size(): var b := Look.btn(o[i], func(): pass, 21); b.custom_minimum_size.x = 96; h.add_child(b); bs.append(b); b.pressed.connect(func(): f.call(i); _mark(bs, i))
	_mark(bs, cur)
func _mark(bs: Array, i: int) -> void:
	for k in bs.size():
		bs[k].add_theme_stylebox_override("normal", Look.box(Color(Look.SAND, .2), 4) if k == i else Look.box(Color(0, 0, 0, 0), 2, Color(Look.BONE, .16)))

var ret := Callable()
func settings(tab := "Qrafika") -> void:
	clear(); page = "settings"; grad(.84, true); head(tab, pause_menu if in_game else main_menu); var tabs := HBoxContainer.new(); tabs.position = Vector2(470 + ins_l, 30); root.add_child(tabs)
	for t in ["Qrafika", "İdarəetmə", "Səs"]:
		var b := Look.btn(t, settings.bind(t), 21)
		if t == tab:
			b.add_theme_stylebox_override("normal", Look.box(Color(Look.SAND, .2), 4))
		tabs.add_child(b)
	var v := scroll(); var D := Cfg.d
	match tab:
		"Qrafika":
			_choice(v, "Qrafika səviyyəsi", ["Avto"] + Cfg.Q, int(D.quality) + 1, func(i): D.quality = i - 1; Cfg.apply(); Cfg.save(), "Avto seçim: %s" % Cfg.Q[Cfg.auto_q]); _toggle(v, "Dinamik ayırdetmə", "dyn_res", "Kadr sürəti düşəndə görüntü ölçüsünü azaldır"); _slide(v, "Görüş bucağı", "fov", 90, 105, 1, "%d°"); _slide(v, "Balıqgözü təhrifi", "fish", 0, .3, .01, "%d%%", 333.4); _slide(v, "Kamera sabitləşdirməsi", "stab", 0, 1, .05, "%d%%", 100); _slide(v, "Parlaqlıq", "bright", .7, 1.6, .05, "%d%%", 100); _toggle(v, "Görüntü küyü", "grain"); _toggle(v, "Linza ləkəsi", "dirt"); _toggle(v, "REC göstəricisi və vaxt", "rec"); _toggle(v, "Kadr sayğacı", "fps_show"); v.add_child(Look.label(Cfg.device, 17, Look.DIM))
		"İdarəetmə":
			_choice(v, "Çətinlik", ["Asan", "Normal", "Çətin"], int(D.diff), func(i): D.diff = i; Cfg.save()); _slide(v, "Baxış həssaslığı", "sens", .3, 2.5, .05, "%d%%", 100); _slide(v, "Nişan həssaslığı", "ads_sens", .2, 1.5, .05, "%d%%", 100); _toggle(v, "Nişan köməyi", "aim_assist", "Rəqibin üstündə toxunma yavaşıyır"); _toggle(v, "Giroskopla nişan", "gyro"); _slide(v, "Giroskop həssaslığı", "gyro_sens", .3, 3, .1, "%d%%", 100); _toggle(v, "Şaquli oxu çevir", "invert"); _toggle(v, "Solaxay düzülüş", "left"); _slide(v, "Düymə ölçüsü", "hud_size", .75, 1.35, .05, "%d%%", 100); _slide(v, "Düymə şəffaflığı", "hud_alpha", .15, 1, .05, "%d%%", 100); var h := HBoxContainer.new(); v.add_child(h); h.add_child(Look.btn("Düymələrin yerini dəyiş", func(): edit_hud.emit())); h.add_child(Look.btn("Yerləri sıfırla", func(): Cfg.d.hud = {}; Cfg.apply(); Cfg.save()))
		"Səs": _slide(v, "Ümumi səs", "vol", 0, 1, .05, "%d%%", 100); _slide(v, "Silah və addımlar", "vol_fx", 0, 1, .05, "%d%%", 100); _slide(v, "Musiqi", "vol_mus", 0, 1, .05, "%d%%", 100); _slide(v, "Mühit", "vol_amb", 0, 1, .05, "%d%%", 100); _toggle(v, "Altyazılar", "subs")

func about() -> void:
	clear(); page = "about"; grad(.90, true); head("Haqqında", main_menu); var v := scroll()
	for p in [[NOTE, 23, Look.BONE], ["Oyundakı baş qəhrəman uydurma gizirdir və heç bir real şəxsi təsvir etmir. Real hərbi mövqe, koordinat və itki məlumatı yoxdur. Rəqiblər kimliyi göstərilməyən uydurma silahlı qrupdur.", 20, Look.DIM], ["Oyun internetsiz işləyir, heç bir məlumat toplamır.", 20, Look.DIM], ["İstifadə olunan işlər", 28, Look.SAND], [FileAccess.get_file_as_string("res://data/credits.txt"), 18, Look.DIM], ["SON MÖVQE %s · Godot Engine %s (MIT)" % [ProjectSettings.get_setting("application/config/version"), Engine.get_version_info().string], 18, Look.DIM]]: var l := Look.label(p[0], p[1], p[2]); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(l)

func pause_menu() -> void:
	clear(); page = "pause"; in_game = true; grad(.72, true); var h := Look.label("Fasilə", 60, Look.BONE, true); h.position = Vector2(64 + ins_l, 60); root.add_child(h); var v := col(64, 160, 400, 4); back = func(): resume.emit()
	v.add_child(Look.btn("Davam et", func(): resume.emit())); v.add_child(Look.btn("Nəzarət nöqtəsindən başla", func(): retry.emit())); v.add_child(Look.btn("Qrafika", settings.bind("Qrafika"))); v.add_child(Look.btn("İdarəetmə", settings.bind("İdarəetmə"))); v.add_child(Look.btn("Səs", settings.bind("Səs"))); v.add_child(Look.btn("Ana menyu", func(): to_menu.emit()))

func fail() -> void:
	clear(); page = "fail"; grad(.9, true); var v := col(64, 210, 560, 6); v.add_child(Look.label("Görüntü kəsildi", 60, Look.BONE, true)); v.add_child(Look.label("Kamera 07 cavab vermir.", 23, Look.DIM)); v.add_child(Look.btn("Nəzarət nöqtəsindən başla", func(): retry.emit())); v.add_child(Look.btn("Ana menyu", func(): to_menu.emit())); back = func(): to_menu.emit()

func done(m: int, g: Game) -> void:
	clear(); page = "done"; grad(.94, true); var v := col(64, 170, 620, 6); v.add_child(Look.label("%02d  %s" % [m + 1, Missions.M[m].n], 30, Look.SAND, true)); v.add_child(Look.label("Missiya tamamlandı", 56, Look.BONE, true)); var ac := 100.0 * g.player.hits / maxi(1, g.player.shots)
	v.add_child(Look.label("Vaxt %d:%02d" % [int(g.time) / 60, int(g.time) % 60] + ("    Dəqiqlik %d%%" % roundi(ac) if g.player.shots > 0 else ""), 23, Look.DIM)); v.add_child(Look.btn("Növbəti missiya: " + Missions.M[m + 1].n, func(): play.emit(m + 1, 0))); v.add_child(Look.btn("Ana menyu", func(): to_menu.emit())); back = func(): to_menu.emit()

## Qara ekranda ağ mətnlər; hər biri yumşaq görünüb itir. Toxunuş növbətiyə keçirir.
func cards(list: Array, end: Callable) -> void:
	clear(); page = "cards"; var bg := ColorRect.new(); bg.color = Color.BLACK; bg.set_anchors_and_offsets_preset(PRESET_FULL_RECT); root.add_child(bg); var me := root; var tap := [false]; bg.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed: tap[0] = true)
	for c in list:
		var v := VBoxContainer.new(); v.set_anchors_and_offsets_preset(PRESET_FULL_RECT); v.alignment = BoxContainer.ALIGNMENT_CENTER; v.offset_left = 140; v.offset_right = -140; v.modulate.a = 0; v.mouse_filter = MOUSE_FILTER_IGNORE; v.add_theme_constant_override("separation", 8); root.add_child(v)
		for l in c.t: var q := Look.label(l[0], l[1], Color.WHITE, l[1] > 40); q.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; q.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(q)
		tap[0] = false; var t := 0.0; var s: float = c.s
		while t < s:
			await get_tree().process_frame; if not is_instance_valid(me) or root != me: return
			t += get_process_delta_time(); if tap[0] and t > 1.0 and t < s - .8: t = s - .8
			v.modulate.a = clampf(minf(t / 1.1, (s - t) / .8), 0, 1)
		v.queue_free()
	end.call()

func intro(end: Callable) -> void: cards([{t = [[MEMO[0], 30], [MEMO[1], 46], [MEMO[2], 30]], s = 5.5}, {t = [[NOTE, 28]], s = 6.0}], end)
func memorial(end: Callable) -> void: cards([{t = [["Bu gecə bitdi.", 30]], s = 4.0}, {t = [["Azərbaycanın Milli Qəhrəmanı", 30], ["Mübariz İbrahimov", 64], ["1988 – 2010", 28]], s = 8.0}, {t = [["Xatirəsi əziz, ruhu şad olsun.", 36]], s = 6.0}, {t = [["Vətən uğrunda canından keçən bütün şəhidlərin xatirəsinə ehtiramla.", 28]], s = 6.5}, {t = [[NOTE, 22]], s = 6.0}], end)

func loading(t: String) -> Callable:
	clear(); page = "load"; var bg := ColorRect.new(); bg.color = Color.BLACK; bg.set_anchors_and_offsets_preset(PRESET_FULL_RECT); root.add_child(bg); var l := Look.label(t, 22, Look.DIM); l.position = Vector2(64, size.y - 84); root.add_child(l); var b := ColorRect.new(); b.color = Look.SAND; b.position = Vector2(64, size.y - 46); b.size = Vector2(0, 3)
	root.add_child(b)
	return func(f: float, s: String):
		if is_instance_valid(b):
			b.size.x = (size.x - 128) * f; l.text = s

func _process(dt: float) -> void:
	if spin and is_instance_valid(spin):
		spin.rotation.y += dt * .25
