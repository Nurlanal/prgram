class_name Elders extends Node3D
## Yol kənarında skamyada oturan üç ağsaqqal: söhbət edir, çay içir, Miriş yaxınlaşanda əl eləyir.
var el: Array[Dictionary] = []
var greeted := false
var said := false # Miriş bu qrupa salam verib

func setup() -> void:
	add_child(Mats.make("skamya")); var i := 0
	for k in [2, 1, 3]:
		var n: Node3D = (load("res://models/agsaqqal%d.glb" % k) as PackedScene).instantiate(); add_child(n); n.position = Vector3(-0.86 + 0.86 * i, 0, 0)
		for mi in Mats.meshes(n): mi.material_override = Mats.skin("agsaqqal%d" % k); mi.extra_cull_margin = 14.0
		var ap: AnimationPlayer = n.find_child("AnimationPlayer", true, false)
		for a in ap.get_animation_list(): ap.get_animation(a).loop_mode = Animation.LOOP_NONE
		el.append({ap = ap, node = n, wait = 0.0}); i += 1

func begin() -> void:
	greeted = false; said = false; visible = true
	for e in el: e.ap.play("Sit"); e.ap.seek(randf() * 5.0, true); e.wait = 0.0; e.node.rotation.y = randf_range(-0.12, 0.12)

func salute(delay := 0.05) -> void: # növbə ilə əl eləyirlər
	greeted = true
	for i in el.size(): el[i].wait = delay + 0.16 * i + randf() * 0.1

func tick(dt: float, pz: float) -> void:
	var d := pz - global_position.z # müsbət: hələ qabaqdadırlar
	var near := d < 55.0
	for e in el:
		if e.ap.active != near: e.ap.active = near
	if not near: return
	if not greeted and d < 14.0: salute()
	for e in el:
		if e.wait > 0.0:
			e.wait -= dt
			if e.wait <= 0.0: e.ap.play("Greet", 0.15, 1.3)
		elif not e.ap.is_playing(): e.ap.play("Talk" if e.ap.assigned_animation != "Talk" and randf() < 0.65 else "Sit", 0.4)
