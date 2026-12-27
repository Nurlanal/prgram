extends SceneTree
# Demo videosu: --write-movie ilə. Bot oynayır, vaxt sürətlə dəyişir, yağış və bir yıxılma səhnələşdirilir.
var m: Node; var f := 0; var ready_ := false
func _init() -> void:
	await process_frame; seed(21); m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	var sv := root.get_node("Save"); sv.quality = 2; sv.sound = true; sv.music = true; sv.record = 900; m.apply_quality(); root.get_node("Sfx").start_beds(); ready_ = true
func _process(_d: float) -> bool:
	if not ready_: return false
	f += 1
	if f == 60: m.player.anim("Laugh", 0.3); m.player.face(2, 1.4); root.get_node("Sfx").play("m_laugh")
	if f == 105: seed(4); m.start_game(); m.bot = true; m.rain_at = 1e9; m.world.tod = 0.08
	if f in [150, 215, 280, 345]: # real heyvan səsləri
		var k: String = {150: "xoruz", 215: "inek", 280: "keci", 345: "at"}[f]; m.spawn.animal(k, 2.1 if f != 280 else -2.1, m.player.position.z - 24.0)
	if f == 420: m.bot = false; m.spawn.reset(); m.spawn.cursor = m.player.position.z - 40.0; m.player.invul = 0.0; m.spawn.animal("essek", m.player.position.x, m.player.position.z - 9.0)
	if f > 420 and f < 560 and m.state == m.S.RUN and m.hearts < 3: m.bot = true
	if f == 575: m.bot = true
	if f > 575 and m.state == m.S.RUN: m.world.tod = minf(m.world.tod + 0.0016, 0.62)
	if f == 760: m.rain_at = 0.0; m.rain_end = 1e9
	return f > 1020
