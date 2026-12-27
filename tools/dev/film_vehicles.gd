extends SceneTree
# Traktor/velosiped videosu: --write-movie ilə. -- --bot <məsafə> <kadr> <toxum> <düzülüşlər>
var m: Node; var f := 0; var a: PackedStringArray; var rdy := false
func _init() -> void:
	a = OS.get_cmdline_user_args(); await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var sv := root.get_node("Save"); sv.quality = 1; sv.sound = true; sv.music = true; sv.record = 99999; m.apply_quality(); root.get_node("Sfx").start_beds()
	seed(int(a[3])); m.start_game(); m.bot = true; m.rain_at = 1e9; m.dist = float(a[1]); m.level = int(m.dist / 250.0); m.speed = m.cruise(m.dist); m.world.tod = 0.1 if m.dist < 500.0 else 0.3
	m.spawn.bag = Array(a[4].split(",")); rdy = true
func _process(_d: float) -> bool: f += 1; return rdy and f > int(a[2])
