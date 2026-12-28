extends Node
## Ekran görüntüsü: godot -s tests/shot.gd -- ac=a320 from=UBBB pos=rwy wx=sunny hour=13 out=/tmp/a cams=0,5 [air=lon,lat,alt_m,hdg,kt] [run=saniyə] [thr=0..1] [q=medium] [hud=1]
var A := {ac="a320", from="UBBB", to="UBBG", pos="rwy", wx="sunny", hour="13", out="/tmp/shot", cams="0", q="high", run="0", thr="0", air="", hud="0", look="", orbit="", rwy="0", lat="", zoom="1", fr="5", aa="1"}
var sim: Sim; var fr := 0; var st := 0; var ci := 0; var t0 := 0
func _ready() -> void:
	for a in OS.get_cmdline_user_args(): var kv := a.split("=", true, 1); if kv.size() == 2: A[kv[0]] = kv[1]
	_go.call_deferred()
func _go() -> void:
	Cfg.d.quality = A.q; Cfg.d.adaptive = false; Cfg.d.gfx = {scale=1.0}; Cfg.compose()
	Game.plan.merge({ac=A.ac, from=A.from, to=A.to, pos=A.pos, wx=A.wx, hour=float(A.hour), rwy=int(A.rwy)}, true); t0 = Time.get_ticks_msec()
	sim = Sim.new(); get_tree().root.add_child(sim)
	if A.air != "":
		var v: PackedStringArray = A.air.split(","); var p := Geo.fwd(float(v[1]), float(v[0])); var fm := sim.fm
		for i in 2: fm.eng_state[i] = 2; fm.n1[i] = .8; fm.n2[i] = .9
		fm.place_air(p[0], -p[1], float(v[2]), float(v[3]), float(v[4])); fm.gear_down = false; fm.gear_pos = 0; fm.flap_idx = 0; fm.flap_pos = 0; fm.throttle = .7; sim.ap.engage(true); sim.ap.athr = true; sim.ap.sel_spd = float(v[4]); sim.ap.lat = "HDG"; sim.ap.sel_hdg = float(v[3]); sim.ap.vert = "ALT"; sim.ap.sel_alt = float(v[2])/.3048; sim.wx.update(0, sim.cam, Vector3.ZERO, true); sim._shift(true)
	sim.set_cam(int(A.cams.split(",")[0]))
	# yükləmədə kadr çəkilmir: proqram renderi (GPU-suz maşın) üçün sürətləndirmə
	RenderingServer.render_loop_enabled = false
	while sim.loading:
		await get_tree().process_frame; fr += 1
		if fr % 200 == 0 or fr < 4: print("load f=%d t=%d tiles=%d cells=%d" % [fr, Time.get_ticks_msec()-t0, sim.terr._live, sim.cells.live.size()])
	RenderingServer.render_loop_enabled = true
	print("LOADED frames=", fr, " ms=", Time.get_ticks_msec()-t0, " tiles=", sim.terr._live, " cells=", sim.cells.live.size())
	if A.hud == "1": var cl := CanvasLayer.new(); get_tree().root.add_child(cl); var h: Control = load("res://src/ui/hud.gd").new(); h.sim = sim; cl.add_child(h)
	if A.thr != "0": sim.fm.throttle = float(A.thr); sim.fm.parking = false
	var tt := 0.0; while tt < float(A.run): await get_tree().process_frame; tt += .1; 
	for sc in (A.sc if A.has("sc") else A.wx+"@"+A.hour).split(","):
		var w: PackedStringArray = sc.split("@"); sim.wx.hour = float(w[1]); sim.wx.set_weather(w[0], true)
		for c in A.cams.split(","):
			sim.set_cam(int(c)); sim.zoom = float(A.zoom)
			if A.look != "": var l: PackedStringArray = A.look.split(","); sim.look = Vector2(float(l[0]), float(l[1]))
			if A.orbit != "": var l: PackedStringArray = A.orbit.split(","); sim.orbit = Vector2(float(l[0]), float(l[1]))
			var tf := Time.get_ticks_msec()
			for i in int(A.fr): await get_tree().process_frame
			await RenderingServer.frame_post_draw
			get_tree().root.get_texture().get_image().save_webp("%s_%s_%s.webp" % [A.out, sc, c], true, .85); var fm := sim.fm
			print("SHOT ", sc, " ", c, " ms/f=", (Time.get_ticks_msec()-tf)/int(A.fr), " draw=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " prim=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " cpu_ms=%.1f" % (Performance.get_monitor(Performance.TIME_PROCESS)*1000), " vram=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)/1048576, " alt=", int(fm.alt_ft()), " kt=", int(fm.cas/.5144), " ms=", Time.get_ticks_msec()-t0)
	if A.has("eye"):       # eye=ad:lon,lat,hündürlük,hədəf_lon,hədəf_lat,hədəf_h;…  — sərbəst kamera (metr, dəniz səviyyəsindən)
		sim.set_process(false); sim.view.visible = false; sim.cock.visible = false
		for q in A.eye.split(";"):
			var n: PackedStringArray = q.split(":"); var v: PackedStringArray = n[1].split(","); var a := Geo.fwd(float(v[1]), float(v[0])); var b := Geo.fwd(float(v[4]), float(v[3]))
			sim.cam.look_at_from_position(Vector3(a[0]-sim.ox, float(v[2]), -a[1]-sim.oz), Vector3(b[0]-sim.ox, float(v[5]), -b[1]-sim.oz)); sim.cam.fov = 50; sim.wx.update(0, sim.cam, Vector3.ZERO, false); sim.cells.update(sim.cam.position)
			for i in 3: await get_tree().process_frame
			await RenderingServer.frame_post_draw; get_tree().root.get_texture().get_image().save_webp("%s_%s.webp" % [A.out, n[0]], true, .85); print("EYE ", n[0])
	sim.queue_free(); await get_tree().process_frame; await get_tree().process_frame; get_tree().quit()
