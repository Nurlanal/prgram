extends SceneTree
# Giriş səhifəsinin şəkli: -- <fayl.png> [hud funksiyası, məs. show_sound]  (--resolution ilə ölçü verilir)
func _init() -> void:
	await process_frame; var m: Node = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m)
	for i in 12: await process_frame
	if OS.get_cmdline_user_args().size() > 1: m.hud.call(OS.get_cmdline_user_args()[1]); for i in 6: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png(OS.get_cmdline_user_args()[0]); quit()
