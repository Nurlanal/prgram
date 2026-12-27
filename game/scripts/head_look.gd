class_name HeadLook extends SkeletonModifier3D
## Animasiyanın üstünə başın və boynun yumşaq dönməsi əlavə olunur (yarısı boyun, yarısı baş).
var yaw := 0.0     # hədəf, radian; müsbət – sağ çiyin
var pitch := 0.0
var a := 0.0
var b := 0.0
var ids: Array[int] = []

func _process_modification_with_delta(dt: float) -> void:
	var sk := get_skeleton()
	if ids.is_empty(): ids = [sk.find_bone("chest"), sk.find_bone("neck"), sk.find_bone("head")]
	var k := 1.0 - exp(-dt * 7.0); a = lerpf(a, yaw, k); b = lerpf(b, pitch, k)
	if absf(a) + absf(b) < 0.004: return
	for i in 3:
		var w: float = [0.16, 0.36, 0.48][i]; var g := sk.get_bone_global_pose(ids[i]); g.basis = Basis(Vector3.UP, a * w) * Basis(Vector3.RIGHT, b * w) * g.basis; sk.set_bone_global_pose(ids[i], g)
