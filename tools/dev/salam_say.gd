extends SceneTree
# Bot qaçır: yanından keçilən hər ağsaqqal qrupuna salam verilibmi? Son sətir: keçilən / salamsız.
var m: Node; var f := 0; var ok := false; var pas := 0; var miss := 0
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); await process_frame
	m.start_game(); m.bot = true; ok = true
func _process(_d: float) -> bool:
	if not ok: return false
	f += 1
	for e in m.world.elders:
		var d: float = m.player.position.z - e.global_position.z
		if d > 5.0 or not e.visible: e.set_meta("p", false)
		elif d < 0.0 and d > -5.0 and not e.get_meta("p", true):
			e.set_meta("p", true); pas += 1
			if not e.said: miss += 1; print("salamsız: kadr ", f, " vəziyyət ", m.state, " məsafə ", m.dist)
			else: print("salam ", int(m.dist), " m, kadr ", f)
	if f > 6000 or m.state == m.S.OVER: print("keçilən ", pas, " salamsız ", miss, " yol ", int(m.dist)); return true
	return false
