extends Node
## Təlim testi: hər addım real toxunuşlarla («Davam»/«Göstər» və ya addımın öz düyməsi) keçilir. godot --headless --fixed-fps 30 res://tests/tut.tscn -- land|take [shot]
var main: Node; var seen := []; var t0 := 0.0
func touch(p: Vector2, d: bool) -> void: var e := InputEventScreenTouch.new(); e.position = p; e.pressed = d; get_viewport().push_input(e, true)
func tap(id: String) -> void:
	var q: Dictionary = main.hud.w(id); if q.is_empty(): print("  YOXDUR ", id); return
	touch(q.r.get_center(), true); await get_tree().process_frame; touch(q.r.get_center(), false); await get_tree().process_frame
func _shot(id: String) -> void:
	var only := ""; for a in OS.get_cmdline_user_args(): if a.begins_with("only="): only = a.substr(5)
	if only != "" and not id in only.split(","): return
	if not id in ["hi", "park", "thr", "roll", "rot", "climb", "apon", "end", "l_gear", "l_watch"]: return
	for n in 4: await get_tree().process_frame
	RenderingServer.render_loop_enabled = true; for n in 3: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_tree().root.get_texture().get_image().save_webp("/tmp/t_%s.webp" % id, true, .85); RenderingServer.render_loop_enabled = false
func _ready() -> void:
	var k := OS.get_cmdline_user_args(); if "late" in k: pass
	elif "shot" in k: RenderingServer.render_loop_enabled = false      # kadr yalnız çəkiliş anında çəkilir (--fixed-fps tələb edir)
	var mode: String = "land" if "land" in k else "take"; get_window().size = Vector2i(1600, 720); Cfg.d.quality = "low"; Cfg.d.adaptive = false; Cfg.d.tut = false; Cfg.compose(); Game.plan.merge({ac="a320", from="UBBB", to="UBBQ", pos="rwy" if mode == "take" else "final", wx="sunny", hour=13.0, rwy=0, rwy_to=-1}, true)
	main = load("res://main.tscn").instantiate(); add_child(main); await get_tree().process_frame; if mode == "land": Game.tut = "land"
	main.menu._start()
	while not is_instance_valid(main.hud): await get_tree().process_frame
	var h: Hud = main.hud; if h.tut == null: print("TUT FAIL başlamadı"); get_tree().quit(1); return
	if "notut" in k: h.tut.active = false; h.layout(); await _shot("hi"); print("NOTUT ok"); get_tree().quit(); return
	if "cards" in k:      # görünüş yoxlaması: hər addımın kartı uçuşu gözləmədən açılır (məntiq testi deyil)
		for n in h.tut.steps.size():
			h.tut.i = n; h.tut.auto = false; h.tut.ok_t = 0.0; main.sim.set_process(false); main.sim.set_physics_process(false); h.tut._build(); await _shot(h.tut.steps[n].id)
		print("CARDS ok"); get_tree().quit(); return
	var s: Sim = main.sim; var T: Tutorial = h.tut; var last := ""; var mine := ["park", "gear", "l_gear", "ap", "apon", "cam", "l_rev"]; var ground := 0
	while T.active and Time.get_ticks_msec() < (45000 if mode == "land" else 90000):
		if is_instance_valid(main.over): await get_tree().create_timer(.1).timeout; main.close()
		var c := T.cur(); if c.id != last: last = c.id; seen.append(c.id); print("  %-8s cas %3d agl %4d vs %5d roll %3d" % [c.id, int(s.fm.cas/.5144), int(s.fm.agl), int(s.fm.vs_fpm()), int(s.fm.roll_deg())], " t=", Time.get_ticks_msec()/1000, " sim=", int(s.fm.time)); if "shot" in k: await _shot(c.id)
		if T.cur().id != last or T.ok_t > 0: await get_tree().process_frame; continue
		if s.fm.on_ground and mode == "land" and Engine.get_process_frames() % 100 < 2: print("    gs %.1f thr %.2f brk %.1f rev %s auto %s ap %s t=%d" % [s.fm.gs, s.fm.throttle, s.fm.brake, s.fm.reverse, T.auto, s.ap.on, Time.get_ticks_msec()/1000])
		if s.fm.broken: print("QƏZA"); break
		if not c.done.is_valid(): await tap("tut_next")
		elif c.id in mine: await tap(c.w); for n in 20: await get_tree().process_frame
		elif not T.auto: await tap("tut_do")
		await get_tree().process_frame
	print("  son: %s gs %.2f paused %s over %s auto %s ok_t %.2f" % [T.cur().get("id", "-"), s.fm.gs, s.paused, is_instance_valid(main.over), T.auto, T.ok_t])
	var ok: bool = not T.active and Cfg.d.tut and not s.fm.broken and seen.size() == T.steps.size(); print("TUT %s %s %d addım" % ["PASS" if ok else "FAIL", mode, seen.size()]); get_tree().quit(0 if ok else 1)
