class_name Dede extends Node3D
## 28 Mall-ın qabağında ayaq üstə dayanıb Mirişi gözləyən ağsaqqal (tools/agsaqqal.py, DURAN=1).
## Hərəkətlər: Idle, Ask (əlini gözünə tutub baxır), Grown (“nə böyük oğlan olmusan”: boyunu göstərir).
var ap: AnimationPlayer

func _init() -> void:
	var n: Node3D = (load("res://models/dede.glb") as PackedScene).instantiate(); add_child(n)
	for mi in Mats.meshes(n): mi.material_override = Mats.skin("dede"); mi.extra_cull_margin = 14.0
	ap = n.find_child("AnimationPlayer", true, false); ap.get_animation("Idle").loop_mode = Animation.LOOP_LINEAR; ap.play("Idle")

func act(a: String) -> void: ap.play(a, 0.2); ap.queue("Idle")
