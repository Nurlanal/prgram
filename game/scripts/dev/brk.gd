extends Node
## çəkiliş yükünün bölgüsü
func _ready() -> void:
	var D := get_parent(); var g: Game = D.g; var m: Node = D.main; m.start(4); m.menu.hide_all(); g.ending = true
	for e in g.foes: e.retire()
	Cfg.d.quality = int(D.arg("q", "0")); Cfg.apply(); D.put(0, 139, 0); await D.wait(.6); var R := RenderingServer
	var grp := {terr = get_tree().get_nodes_in_group("terr"), mount = get_tree().get_nodes_in_group("mount"), prop = get_tree().get_nodes_in_group("prop"), grass = g.world.grass.map(func(x): return x[0]), smoke = g.world.smokes, player = [g.player.body, g.player.vm], hud = [m.hud]}
	var base := await cnt()
	print("BOT cəmi ", base)
	for k in grp:
		for n in grp[k]: n.visible = false
		var c := await cnt(); print("BOT ", k, " çəkiliş ", base.x - c.x, " üçbucaq ", base.y - c.y)
		for n in grp[k]: n.visible = true
	var by := {}
	for n in grp.prop: n.visible = false
	var b0 := await cnt(); var seen := {}
	for n in grp.prop: by.get_or_add(n.multimesh.mesh, []).append(n)
	for me in by:
		for n in by[me]: n.visible = true
		var c := await cnt(); var nm := ""; for k in g.world.props: if g.world.props[k] == me: nm = k
		if c.y - b0.y > 3000 or c.x - b0.x > 12: print("BOT   ", nm, " ", c - b0, " nüsxə ", by[me].map(func(q): return q.multimesh.instance_count).reduce(func(a, b): return a + b))
		for n in by[me]: n.visible = false
	get_tree().quit()
func cnt() -> Vector2i:
	await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw; return Vector2i(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
