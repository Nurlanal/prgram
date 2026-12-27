class_name Contact extends MultiMeshInstance3D
## Təmas kölgəsi: obyektlərin altında yumşaq qaraltı. Hamısı bir çəkilişdir, kölgəsiz “Aşağı” keyfiyyətdə də obyektləri yerə bağlayır.
const N := 40
var mm := MultiMesh.new()
var n := 0

func _ready() -> void:
	var q := QuadMesh.new(); q.orientation = PlaneMesh.FACE_Y; q.size = Vector2(2, 2); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = q; mm.instance_count = N; mm.visible_instance_count = 0; multimesh = mm
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/contact.gdshader"); material_override = m; cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; custom_aabb = AABB(Vector3(-20, -20, -1e6), Vector3(40, 40, 2e6)); ignore_occlusion_culling = true

func put(p: Vector3, hx: float, hz: float, yaw: float, k: float) -> void:
	if n >= N: return
	var r := 0.32; mm.set_instance_transform(n, Transform3D(Basis(Vector3.UP, yaw) * Basis.from_scale(Vector3(hx + r, 1, hz + r)), Vector3(p.x, 0.022, p.z))); mm.set_instance_custom_data(n, Color(hx, hz, r, k)); n += 1

func tick(main: Node) -> void:
	n = 0; var p: Player = main.player
	if p.visible and p.model.visible: put(p.position, 0.16, 0.20, 0.0, 0.62 / (1.0 + p.position.y * 1.6))
	if main.bride.visible: put(main.bride.position, 0.42, 0.42, 0.0, 0.6)
	if main.world.host: put(main.world.host.global_position, 0.17, 0.20, 0.0, 0.6)
	for o in main.spawn.live:
		if o.group in ["coin", "item"] or o.y0 > 0.4 or o.kind == "b_cuxur" or not o.node.visible: continue
		var d: float = p.position.z - o.node.position.z
		if d < 48.0 and d > -5.0: put(o.node.position, o.hx * 0.86, o.hz * 0.92, o.node.rotation.y, 0.58 * smoothstep(48.0, 36.0, d))
	mm.visible_instance_count = n
