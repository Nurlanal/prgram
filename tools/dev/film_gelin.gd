extends SceneTree
# Gəlinin qovması və buket atması oyunun içində: -- <ön ad> [yayın]   (--fixed-fps 60 ilə; lazımsız kadrlar çəkilmir)
func _init() -> void:
	await process_frame; var a := OS.get_cmdline_user_args(); var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var sv := root.get_node("Save"); sv.quality = 2; m.apply_quality(); m.start_game(); RenderingServer.render_loop_enabled = false; var n := 0; var b = m.bride; var fr := 0; var fell := 0
	while n < 8 and fr < 6000:
		await process_frame; fr += 1
		if m.state == m.S.RUN and b.throw_t < 0.0 and b.fly_t < 0.0: m.player.invul = 0.06 if n < 6 else 0.0; if m.dist < 470.0 and m.dist > 30.0 and n == 1: m.dist = 470.0; m.rain_at = 9e9
		if n > 1 and a.size() > 1 and b.fly_t > 0.35 and m.player.lane == 1: m.player.shift(1)
		var go := false
		match n:
			0: go = m.state == m.S.RUN and m.t > 3.4
			1: go = b.throw_t > 0.28
			2: go = b.fly_t > 0.35
			3: go = b.fly_t > 0.8
			4: go = b.seen.hits + b.seen.dodges > 0
			5: go = b.fly_t < 0.0 and b.throw_t < 0.0 and b.near_t < 0.01 and b.gap > 6.0
			6: if fell == 0: fell = 1; m.player.invul = 0.0; m.spawn.solid("o_cart", m.player.lane - 1, m.player.position.z - 1.0)
		if n == 6: go = m.state == m.S.DOWN and m.t > 1.9
		if n == 7: go = m.state == m.S.RUN and m.player.ap.current_animation == "Run"
		if n in [4, 6] and go: for q in 6: await process_frame
		if go:
			RenderingServer.render_loop_enabled = true; for q in 2: await process_frame
			await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [a[0], n]); RenderingServer.render_loop_enabled = false; n += 1
	print("şəkil: ", n, " ", b.seen); quit()
