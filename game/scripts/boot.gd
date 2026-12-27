class_name Boot extends CanvasLayer
## Telefonda açılış: şəkil və zolaq dərhal görünür, qrafika hissə-hissə hazırlanır (hamısı bir kadrda olsa, ekran uzun müddət donur).
## Açılış və ilk qaçış nişanlanır: oyun orada qəfil bağlansa, növbəti dəfə sadə görüntü ilə açılır və səbəb ekranda yazılır.
const MARK := "user://acilis.txt"
var main: Node
var bar: ColorRect
static var last := "" # keçən dəfə yarımçıq qalan mərhələ (Save açılanda oxuyur, səslərdən də əvvəl)

static func on() -> bool: return OS.has_feature("android") or "--boot" in OS.get_cmdline_user_args()
static func begin() -> void:
	if not on(): return
	last = FileAccess.get_file_as_string(MARK).left(120) if FileAccess.file_exists(MARK) else ""; mark("başlanğıc")
static func mark(s: String) -> void:
	if not on(): return
	var f := FileAccess.open(MARK, FileAccess.WRITE)
	if f: f.store_string(s + " · " + Guard.gpu()); f.close()
static func clear() -> void:
	if on() and FileAccess.file_exists(MARK): DirAccess.remove_absolute(MARK)

func _art() -> void:
	layer = 100; var bg := ColorRect.new(); bg.color = Color("2b1c10"); bg.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(bg)
	var p := "res://ui/giris.jpg" if ResourceLoader.exists("res://ui/giris.jpg") else "res://ui/logo.png"; var im := TextureRect.new(); im.texture = load(p); im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED if p.ends_with("jpg") else TextureRect.STRETCH_KEEP_ASPECT_CENTERED; im.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(im)
	var back := ColorRect.new(); back.color = Color(0.10, 0.06, 0.03, 0.85); _place(back, 0.12, 0.88, -150, -110); bar = ColorRect.new(); bar.color = Color("ffb52e"); _place(bar, 0.13, 0.13, -144, -116)
	var l := Label.new(); l.text = "Kənd hazırlanır…"; l.add_theme_font_size_override("font_size", 34); l.add_theme_constant_override("outline_size", 12); l.add_theme_color_override("font_outline_color", Color("2a160c")); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _place(l, 0.0, 1.0, -215, -160)
func _place(c: Control, a: float, b: float, t: float, d: float) -> void: c.anchor_left = a; c.anchor_right = b; c.anchor_top = 1; c.anchor_bottom = 1; c.offset_top = t; c.offset_bottom = d; add_child(c)
func _step(k: float) -> void: bar.anchor_right = 0.13 + 0.74 * k; await get_tree().process_frame; await get_tree().process_frame

func run() -> void:
	_art()
	mark("ilk ekran"); await _step(0.05)
	if last != "": _heal(); await _show()
	mark("səs"); if Sfx.pool.is_empty(): Sfx.setup()
	await _step(0.08); mark("quruluş")
	var v := get_viewport(); v.disable_3d = true; main.build(); await _step(0.3)
	# hər kadrda bir növ material görünür: şeyderlər bir-bir hazırlanır
	var g := {}; var old := {}
	for n in main.find_children("*", "GeometryInstance3D", true, false): old[n] = n.layers; var k := _kind(n); g[k] = g.get(k, []) + [n]; n.layers = 0
	v.disable_3d = false; mark("3D səhnə"); await _step(0.33); var i := 0
	# əvvəl hər material kiçik bir lövhədə: bir küçə parçasında 10-a yaxın material var, birdən hazırlansa ekran donur
	var mats := {}
	for n in old:
		var ms: Array = [n.material_override]
		if n is MeshInstance3D and n.mesh: for q in n.mesh.get_surface_count(): ms.append(n.get_active_material(q))
		for x in ms: if x is ShaderMaterial and x.shader: mats[Mats.fname(x.shader) + ("" if Mats.fname(x.shader) != "" else str(x.shader.get_rid().get_id()))] = x
	var pl := MeshInstance3D.new(); pl.mesh = QuadMesh.new(); pl.extra_cull_margin = 50.0; pl.position = Vector3(0, 0, -2); main.cam.add_child(pl)
	for k in mats: mark("şeyder %s səviyyə %d" % [k, Save.lvl]); pl.material_override = mats[k]; i += 1; await _step(0.33 + 0.37 * i / mats.size())
	pl.queue_free(); i = 0
	for k in g:
		mark("material " + k); var j := 0
		for n in g[k]: # bir növdə çox model olanda teksturalar da hissə-hissə yüklənir
			if is_instance_valid(n): n.layers = old[n]
			j += 1; i += 1
			if j % 5 == 0 or j == g[k].size(): bar.anchor_right = 0.13 + 0.74 * (0.70 + 0.30 * i / old.size()); await get_tree().process_frame
	mark("menyu"); main.set_process(true); await get_tree().process_frame; visible = false
	last = ""; settle(3.0); queue_free()

## Telefon üçün başlanğıc səviyyə; yeni versiya köhnə çökmələrin izini silir ki, düzəliş təzədən sınansın
static func fresh() -> void:
	if not on(): Save.lvl = 0; return
	var v := str(ProjectSettings.get_setting("application/config/version"))
	if Save.app != v:
		if Save.safe >= 4 and Save.quality == 0: Save.safe = 0; Save.quality = -1
		Save.app = v; Save.bad = []; Save.lvl = start_lvl(Guard.gpu()); last = ""; Save.store()
static func start_lvl(gpu: String) -> int: # Adreno 8xx: mühərrikin işıq kodu olan ilk şeyderdə (yol) yaddaş bitirdi
	return 2 if gpu.contains("Adreno") and RegEx.create_from_string("\\b8\\d\\d\\b").search(gpu) else 1

## Qəzanın yerinə görə: şeyderdirsə sadəsi, səsdirsə səssiz, qalan hallarda ən sadə görüntü
func _heal() -> void:
	Save.safe = 4; Save.quality = 0; var r := RegEx.create_from_string("([a-z]+)\\.gdshader").search(last)
	var x := r.get_string(1) if r else ("ses" if last.begins_with("səs ") else "")
	if x in Mats.LIT and Save.lvl < 3: Save.lvl += 1 # işıqlanan şeyderlər oxşardır: biri çöküb, hamısı bir pillə yüngülləşir
	elif x != "" and x != "sade" and not x in Save.bad: Save.bad.append(x)
	Save.store()

func _show() -> void: # telefonun qəza qeydi: istifadəçi şəklini çəkib göndərir
	mark("qəza qeydi (%s)" % last.get_slice(" · ", 0).left(60)); await _step(0.05); var c := ColorRect.new(); c.color = Color("1c120a"); c.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(c); var v := VBoxContainer.new(); v.set_anchors_preset(Control.PRESET_FULL_RECT); v.offset_left = 30; v.offset_right = -30; v.offset_top = 90; v.offset_bottom = -70; v.add_theme_constant_override("separation", 14); c.add_child(v)
	var h := Label.new(); h.text = "Oyun keçən dəfə qəfil bağlandı.\n“Qeydi kopyala” bas və mənə göndər (və ya ekranın şəklini çək), sonra “Davam et” bas."; h.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; h.add_theme_font_size_override("font_size", 32); h.add_theme_color_override("font_color", Color("ffc23c")); v.add_child(h)
	var l := Label.new(); l.name = "qeyd"; l.text = "yer: " + last + "\nsəviyyə: %d əvəz: %s" % [Save.lvl, ", ".join(Save.bad)]; l.autowrap_mode = TextServer.AUTOWRAP_ARBITRARY; l.add_theme_font_size_override("font_size", 20); l.size_flags_vertical = Control.SIZE_EXPAND_FILL; l.clip_text = true; v.add_child(l)
	var b := Button.new(); b.name = "davam"; b.text = "Davam et"; b.custom_minimum_size.y = 110; b.add_theme_font_size_override("font_size", 38); v.add_child(b)
	var k := Button.new(); k.text = "Qeydi kopyala"; k.custom_minimum_size.y = 90; k.add_theme_font_size_override("font_size", 32); v.add_child(k); v.move_child(k, b.get_index()); k.pressed.connect(func() -> void: DisplayServer.clipboard_set(l.text); k.text = "Kopyalandı")
	await _step(0.05); l.text += "\n" + Report.text(); print("QEZA ", l.text); await b.pressed; c.queue_free()

static func settle(sec: float) -> void: (Engine.get_main_loop() as SceneTree).create_timer(sec).timeout.connect(clear)
func _kind(n: GeometryInstance3D) -> String:
	var m: Material = n.material_override; var me: Mesh = n.mesh if n is MeshInstance3D else (n.multimesh.mesh if n is MultiMeshInstance3D and n.multimesh else null)
	if m == null and n is MeshInstance3D and me and me.get_surface_count() > 0: m = n.get_active_material(0)
	if m == null and me and me.get_surface_count() > 0: m = me.surface_get_material(0)
	return n.get_class().left(5) + " " + (Mats.fname(m.shader) if m is ShaderMaterial and m.shader else "adi")
