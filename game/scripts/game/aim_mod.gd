class_name AimMod extends SkeletonModifier3D
## Əsgərin gövdəsini nişan bucağına əyir və güllə dəyəndə silkələyir.
var pitch := 0.0
var twist := 0.0
var flinch := Vector2.ZERO
var b0 := -1
var b1 := -1
var bh := -1
func _process_modification() -> void:
	var s := get_skeleton(); if s == null: return
	if b0 < 0: b0 = s.find_bone("spine03"); b1 = s.find_bone("spine"); bh = s.find_bone("neck")
	var q := Quaternion.from_euler(Vector3(-pitch * .5 - flinch.y * .5, twist * .5, flinch.x * .5))
	for b in [b0, b1]: s.set_bone_pose_rotation(b, q * s.get_bone_pose_rotation(b))
	if flinch.length_squared() > .0001: s.set_bone_pose_rotation(bh, Quaternion.from_euler(Vector3(-flinch.y * .7, 0, flinch.x * .6)) * s.get_bone_pose_rotation(bh))
