extends SceneTree
# Telefon açılışı (-- --boot): hissə-hissə yüklənmə, qəza nişanı, bərpa.
var ok := 0; var bad := 0; var Bo: GDScript
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func start() -> Node:
	var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST); return m
func booted(m: Node) -> int:
	var n := 0
	while (not m.is_processing() or m.hud == null) and n < 400: n += 1; await process_frame
	await w(2); return n
func _init() -> void:
	await process_frame; Bo = load("res://scripts/boot.gd"); var sv := root.get_node("Save"); sv.safe = 0; sv.quality = -1; DirAccess.remove_absolute(Bo.MARK); chk("açılış rejimi", Bo.on())
	# qəza qeydinin oxunması (tombstone protobuf nümunəsi)
	var R: GDScript = load("res://scripts/report.gd"); var pb := func(f: int, b: PackedByteArray) -> PackedByteArray: return PackedByteArray([(f << 3 | 2) & 127 | (128 if f > 15 else 0)] + ([f >> 4] if f > 15 else []) + [b.size() & 127 | (128 if b.size() > 127 else 0)] + ([b.size() >> 7] if b.size() > 127 else [])) + b
	var fr: PackedByteArray = PackedByteArray([8, 0xAC, 2]) + pb.call(4, "glLinkProgram".to_utf8_buffer()) + pb.call(6, "/vendor/lib64/libGLES.so".to_utf8_buffer()); var th: PackedByteArray = pb.call(2, "GLThread".to_utf8_buffer()) + pb.call(4, fr)
	var tb: PackedByteArray = PackedByteArray([48, 7]) + pb.call(10, pb.call(2, "SIGSEGV".to_utf8_buffer())) + pb.call(16, PackedByteArray([8, 7]) + pb.call(2, th)); var tx: String = R.trace(tb); chk("yığın izi oxunur " + tx, tx.contains("SIGSEGV") and tx.contains("axın GLThread") and tx.contains("12c libGLES.so glLinkProgram"))
	var m := start(); await w(1); chk("əvvəl yükləmə şəkli, kənd hələ qurulmayıb", m.hud == null and m.get_child(0).get_script() == Bo); var n: int = await booted(m); chk("hissə-hissə açılır %d" % n, n > 15 and n < 300)
	var hid := 0; for q in m.find_children("*", "GeometryInstance3D", true, false): hid += int(q.layers == 0)
	chk("heç nə gizli qalmır %d" % hid, hid == 0); chk("3D açıqdır, menyu görünür", not root.disable_3d and is_instance_valid(m.hud.menu) and m.hud.panel == null); chk("Avto: MSAA yoxdur", root.msaa_3d == Viewport.MSAA_DISABLED)
	chk("nişan qalır, sonra silinir", FileAccess.file_exists(Bo.MARK)); await create_timer(3.4).timeout; chk("nişan silindi", not FileAccess.file_exists(Bo.MARK))
	m.start_game(1); await w(30); chk("qaçış nişanı", FileAccess.get_file_as_string(Bo.MARK).begins_with("qaçış")); m.notification(Node.NOTIFICATION_APPLICATION_PAUSED); chk("arxa plan nişanı silir", not FileAccess.file_exists(Bo.MARK)); paused = false
	Bo.mark("şeyder skin.gdshader<null>"); Bo.begin(); m.queue_free(); await w(3); load("res://scripts/mats.gd").cache.clear(); m = start(); await w(12); var bt := m.find_child("davam", true, false) as Button; chk("qəza ekranı", bt != null and (m.find_child("qeyd", true, false) as Label).text.contains("skin.gdshader")); if bt: bt.pressed.emit()
	await booted(m); chk("çökəndən sonra yüngül səviyyə", sv.lvl == 2 and sv.bad.is_empty() and m.player.mat.shader.code.contains("#define TEK") and m.player.mat.shader.code.contains("render_mode unshaded") and not m.world.sun.shadow_enabled)
	var M: GDScript = load("res://scripts/mats.gd"); var lit_ok := true
	for q in M.LIT:
		var c: String = M.src(q, 5 if q == "special" else -1).code
		if not c.contains("unshaded") or (q not in ["glass", "dust"] and not c.contains("SON")): lit_ok = false; print("işıq qalıb: ", q)
	chk("2-ci səviyyədə mühərrikin işıq kodu yoxdur", lit_ok); sv.lvl = 3; chk("3-cü səviyyə sadə örtükdür", M.src("road").resource_path.ends_with("sade.gdshader")); sv.bad = ["dust"]; chk("çökən toz çəkilmir", M.src("dust").code.contains("discard")); sv.bad = []
	chk("Adreno 8xx yüngül başlayır", Bo.start_lvl("Adreno (TM) 830") == 2 and Bo.start_lvl("Adreno (TM) 660") == 1 and Bo.start_lvl("Mali-G78") == 1)
	sv.app = "1.0.2"; sv.bad = ["road"]; sv.safe = 4; sv.quality = 0; Bo.last = "şeyder road.gdshader"; Bo.fresh(); chk("yeni versiya köhnə qəzanı silir", sv.bad.is_empty() and sv.lvl == 1 and sv.quality == -1 and Bo.last == ""); sv.safe = 4; sv.quality = 0
	M.cache.clear(); chk("qəzadan sonra sadə rejim", sv.safe == 4 and sv.quality == 0)
	sv.quality = 1; m.pick_quality(); chk("əl ilə tam görüntü qayıdır", sv.safe == 0 and root.msaa_3d == Viewport.MSAA_2X); m.start_game(1); await w(200); chk("qaçış işləyir", m.dist > 0.0); Bo.clear(); m.queue_free(); await w(2)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
