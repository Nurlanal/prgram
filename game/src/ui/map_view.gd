class_name MapView
extends Control
## Real koordinatlı xəritə: peyk əsaslı icmal, sərhəd, yaşayış məntəqələri, marşrut, taksi yolları.
var tex: Texture2D = load("res://data/map.webp"); var c := Vector2(0, 0); var ppm := .0014; var sim: Sim; var follow := false; var pick: Callable; var _touch := {}; var sel_from := ""; var sel_to := ""; var _mv := 0.0
func w2s(x: float, z: float) -> Vector2: return size/2+Vector2(x-c.x, z-c.y)*ppm
func fit(a: Vector2, b: Vector2) -> void: c = (a+b)/2; ppm = minf(size.x/maxf(absf(a.x-b.x)*1.5, 9e4), size.y/maxf(absf(a.y-b.y)*1.6, 9e4))
func _ready() -> void: clip_contents = true
func _process(_d: float) -> void:
	if follow and sim: c = Vector2(sim.fm.px, sim.fm.pz)
	if is_visible_in_tree(): queue_redraw()
func zoom(f: float) -> void: ppm = clampf(ppm*f, .0008, .35)
func _gui_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed: _touch[e.index] = e.position; _mv = 0
		else:
			if _touch.size() == 1 and _mv < 14 and pick.is_valid(): for k in Game.airports: var A: Dictionary = Game.airports[k]; if w2s(A.c[0], -A.c[1]).distance_to(e.position) < 34: pick.call(k); break
			_touch.erase(e.index)
	elif e is InputEventScreenDrag:
		_mv += e.relative.length()
		if _touch.size() == 2: var o: Vector2 = _touch[_touch.keys()[1 if _touch.keys()[0] == e.index else 0]]; var a: float = _touch[e.index].distance_to(o); zoom(e.position.distance_to(o)/maxf(a, 1)); _touch[e.index] = e.position
		else: follow = false; c -= e.relative/ppm; _touch[e.index] = e.position
	elif e is InputEventMouseButton and e.pressed: if e.button_index == MOUSE_BUTTON_WHEEL_UP: zoom(1.2) 
	elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_WHEEL_DOWN: zoom(.83)
func _t(p: Vector2, s: String, z: int, col: Color) -> void: draw_string_outline(UI.font(600), p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, z, 5, Color(0, .03, .06, .85)); draw_string(UI.font(600), p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, z, col)
func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(.05, .16, .24)); var o := w2s(-Geo.HALF, -Geo.HALF); draw_texture_rect(tex, Rect2(o, Vector2.ONE*Geo.ROOT*ppm), false, Color(.92, .96, 1)); var full := Rect2(Vector2(-60, -60), size+Vector2(120, 120))
	for p in Game.border:
		var l := PackedVector2Array(); for i in range(0, p.size(), 2): l.append(w2s(p[i], -p[i+1]))
		draw_polyline(l, Color(UI.GOLD, .9), 2.0, true)
	var n := 0; var mr := 0 if ppm < .0022 else (1 if ppm < .009 else (2 if ppm < .04 else 3)); var used: Array[Rect2] = []
	for k in Game.airports: var A: Dictionary = Game.airports[k]; used.append(Rect2(w2s(A.c[0], -A.c[1])-Vector2(14, 14), Vector2(110, 30)))
	for p in Game.places:
		if p[4] > mr or n > 90: break
		var q := w2s(p[1], -p[2]); if not full.has_point(q): continue
		var r := Rect2(q+Vector2(6, -12), Vector2(p[0].length()*9.0, 20)); var hit := false
		for u in used: if u.intersects(r): hit = true; break
		if hit: continue
		used.append(r); n += 1; draw_circle(q, 3.2 if p[4] == 0 else 2.2, Color.WHITE); _t(q+Vector2(7, 5), p[0], 16 if p[4] == 0 else 14, Color(.92, .96, 1))
	if ppm > .02 and sim:
		for k in Game.airports:
			var A: Dictionary = Game.airports[k]; if not full.grow(4000*ppm).has_point(w2s(A.c[0], -A.c[1])): continue
			for a in A.apron:
				var pv := PackedVector2Array(); var gc := Color(.45, .48, .5); var cs := PackedColorArray([gc, gc, gc])
				for v in a.v: pv.append(w2s(v[0], -v[1]))
				for i in range(0, a.i.size(), 3): draw_primitive(PackedVector2Array([pv[int(a.i[i])], pv[int(a.i[i+1])], pv[int(a.i[i+2])]]), cs, PackedVector2Array())
			for t in A.taxi:
				var l := PackedVector2Array()
				for v in t.p: l.append(w2s(v[0], -v[1]))
				if l.size() > 1: draw_polyline(l, Color(.85, .72, .2), maxf(t.w*ppm*.8, 1.5))
			for r in A.runways: draw_line(w2s(r.a[0], -r.a[1]), w2s(r.b[0], -r.b[1]), Color(.12, .13, .15), maxf(r.w*ppm*1.4, 4)); _t(w2s(r.a[0], -r.a[1]), r.na, 17, Color.WHITE); _t(w2s(r.b[0], -r.b[1]), r.nb, 17, Color.WHITE)
	if sim and sim.ap.route.size() > 1: _route()
	elif sel_from != "" and sel_to != "" and sel_from != sel_to: var A: Array = Game.airports[sel_from].c; var B: Array = Game.airports[sel_to].c; draw_line(w2s(A[0], -A[1]), w2s(B[0], -B[1]), Color(.2, 1, .75), 3, true)
	for k in Game.airports:
		var A: Dictionary = Game.airports[k]; var q := w2s(A.c[0], -A.c[1]); var col := UI.TEAL if k != sel_from and k != sel_to else UI.GOLD
		if ppm < .02 or not sim: draw_circle(q, 11, Color(0, .05, .09, .9)); draw_arc(q, 11, 0, TAU, 24, col, 3, true); var u := Vector2(A.runways[0].b[0]-A.runways[0].a[0], -(A.runways[0].b[1]-A.runways[0].a[1])).normalized()*6; draw_line(q-u, q+u, Color.WHITE, 3); _t(q+Vector2(15, 6), A.iata+" "+A.city, 17, col.lightened(.4))
	if sim: var q := w2s(sim.fm.px, sim.fm.pz); var f := Vector2(0, -1).rotated(deg_to_rad(sim.fm.hdg_grid())); var s := f.orthogonal(); draw_colored_polygon(PackedVector2Array([q+f*17, q+s*11-f*11, q-f*5, q-s*11-f*11]), Color.WHITE); draw_polyline(PackedVector2Array([q+f*17, q+s*11-f*11, q-f*5, q-s*11-f*11, q+f*17]), UI.RED, 2.5, true)
func _route() -> void:
	var l := PackedVector2Array()
	for q in sim.ap.route: l.append(w2s(q[0], q[1]))
	draw_polyline(l, Color(.2, 1, .55), 3, true)
