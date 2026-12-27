class_name Dust extends MultiMeshInstance3D
## Bir draw call ilə çəkilən yüngül toz buludları (hovuz ölçüsü sabitdir).
const N := 26
var pos := PackedVector3Array()
var vel := PackedVector3Array()
var age := PackedFloat32Array()
var emitting := false
const EARTH := Color(0.72, 0.60, 0.44)
var tint := EARTH           # asfaltda boz və seyrək
var i := 0
var acc := 0.0

func _ready() -> void:
	top_level = true; pos.resize(N); vel.resize(N); age.resize(N); age.fill(9.0)
	var q := QuadMesh.new(); q.size = Vector2.ONE; multimesh = MultiMesh.new(); multimesh.transform_format = MultiMesh.TRANSFORM_3D; multimesh.use_colors = true; multimesh.mesh = q; multimesh.instance_count = N
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/dust.gdshader"); material_override = m; cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; custom_aabb = AABB(Vector3(-9, -9, -1e6), Vector3(18, 18, 2e6))

func burst(at: Vector3, n: int, spread := 0.3) -> void:
	for k in n:
		pos[i] = at + Vector3(randf_range(-spread, spread), 0.1, randf_range(-0.2, 0.2)); vel[i] = Vector3(randf_range(-0.9, 0.9), randf_range(0.4, 1.3), randf_range(-1.5, 0.3)); age[i] = randf() * 0.1; i = (i + 1) % N

func tick(dt: float, at: Vector3) -> void:
	if emitting:
		acc += dt * 26.0
		while acc > 1.0: acc -= 1.0; burst(at, 1)
	for k in N:
		age[k] += dt; var a := age[k] / 0.7
		if a >= 1.0: multimesh.set_instance_transform(k, Transform3D(Basis.from_scale(Vector3.ONE * 0.001), at - Vector3(0, 5, 0))); continue
		pos[k] += vel[k] * dt; vel[k] *= 1.0 - dt * 2.0
		multimesh.set_instance_transform(k, Transform3D(Basis.from_scale(Vector3.ONE * (0.3 + a * 0.9)), pos[k])); multimesh.set_instance_color(k, Color(tint, (1.0 - a) * (0.42 if tint == EARTH else 0.16)))
