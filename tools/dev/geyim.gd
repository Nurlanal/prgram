extends SceneTree
# Geyim ekranının şəkilləri: -- <ön ad> papaq,pencək,şalvar,ayaqqabı [yer] ...  (bir neçə dəst ardıcıl; --fixed-fps 60 ilə)
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); var a := OS.get_cmdline_user_args(); var sv := root.get_node("Save"); sv.coins = 640; var i := 1
	for k in 3: await process_frame
	m.hud.show_dress()
	while i + 1 < a.size():
		var w := Array(a[i].split(",")).map(func(x: String) -> int: return int(x)); sv.worn = w; sv.owned = [[0, w[0]], [0, w[1]], [0, w[2]], [0, w[3]]]; m.hud.panel._open(int(a[i + 1])); m.turn = -0.35 if i % 4 == 1 else 2.6
		for k in 5: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s_%d.png" % [a[0], i / 2]); i += 2
	quit()
