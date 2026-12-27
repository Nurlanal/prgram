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
	var m := start(); await w(1); chk("əvvəl yükləmə şəkli, kənd hələ qurulmayıb", m.hud == null and m.get_child(0).get_script() == Bo); var n: int = await booted(m); chk("hissə-hissə açılır %d" % n, n > 15 and n < 300)
	var hid := 0; for q in m.find_children("*", "GeometryInstance3D", true, false): hid += int(q.layers == 0)
	chk("heç nə gizli qalmır %d" % hid, hid == 0); chk("3D açıqdır, menyu görünür", not root.disable_3d and is_instance_valid(m.hud.menu) and m.hud.panel == null); chk("Avto: MSAA yoxdur", root.msaa_3d == Viewport.MSAA_DISABLED)
	chk("nişan qalır, sonra silinir", FileAccess.file_exists(Bo.MARK)); await create_timer(3.4).timeout; chk("nişan silindi", not FileAccess.file_exists(Bo.MARK))
	m.start_game(1); await w(30); chk("qaçış nişanı", FileAccess.get_file_as_string(Bo.MARK).begins_with("qaçış")); m.notification(Node.NOTIFICATION_APPLICATION_PAUSED); chk("arxa plan nişanı silir", not FileAccess.file_exists(Bo.MARK)); paused = false
	Bo.mark("qaçış"); Bo.begin(); m.queue_free(); await w(3); m = start(); await booted(m); chk("qəzadan sonra sadə rejim", sv.safe == 4 and sv.quality == 0); chk("səbəb yazılır", is_instance_valid(m.hud.panel)); m.hud.close_panel()
	sv.quality = 1; m.pick_quality(); chk("əl ilə tam görüntü qayıdır", sv.safe == 0 and root.msaa_3d == Viewport.MSAA_2X); m.start_game(1); await w(200); chk("qaçış işləyir", m.dist > 0.0); Bo.clear(); m.queue_free(); await w(2)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit(1 if bad else 0)
