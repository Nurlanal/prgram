extends Node
## Menyu səhifələrinin görüntüsü: res://tests/uishot.tscn -- pages=play,free lang=az out=/tmp/u
func _ready() -> void:
	var A := {pages="play", lang="az", out="/tmp/u", ac="a320"}; for a in OS.get_cmdline_user_args(): var kv := a.split("=", true, 1); A[kv[0]] = kv[1]
	Tr.i = ["az", "en", "ru"].find(A.lang); Game.plan.ac = A.ac; var l := CanvasLayer.new(); add_child(l); var m := Menu.new(); l.add_child(m)
	for p in A.pages.split(","):
		m.show_page(p); for i in 4: await get_tree().process_frame
		await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_webp("%s_%s.webp" % [A.out, p], true, .85); print("UI ", p)
	get_tree().quit()
