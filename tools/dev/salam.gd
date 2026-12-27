extends SceneTree
# Ağsaqqallara salam səhnəsinin qısa videosu: --write-movie ilə.
var m: Node; var f := 0; var at := 0; var ready_ := false
func _init() -> void:
	await process_frame; seed(4); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var sv := root.get_node("Save"); sv.quality = 2; sv.sound = true; sv.music = true; m.apply_quality(); root.get_node("Sfx").start_beds(); m.start_game(); m.bot = true; m.rain_at = 1e9; ready_ = true
func _process(_d: float) -> bool:
	if not ready_: return false
	f += 1
	for e in m.world.elders: if e.visible and e.said and e.get_meta("p", 0) == 0: e.set_meta("p", 1); at = f if at == 0 else at; print("salam kadr ", f, " məsafə ", m.player.position.z - e.global_position.z)
	return (at > 0 and f > at + 110) or f > 900
