class_name Player extends Node3D
## Miriş: zolaqlar, tullanma, sürüşmə, yıxılma və üz ifadələri.
signal landed
const LANE := 2.1
const GRAV := 25.0
const JUMP_V := 8.6
var model: Node3D
var ap: AnimationPlayer
var mat: ShaderMaterial
var lane := 1
var prev_lane := 1
var vy := 0.0
var air := false
var slide_t := 0.0
var invul := 0.0
var speed := 0.0
var face_t := 0.0
var step_i := 0
var locked := false
var stars: Node3D
var dust: Dust
var aura: MeshInstance3D
var queued := 0
var dress: Dress
var asphalt := false
var look: HeadLook

func _ready() -> void:
	model = (load("res://models/miris.glb") as PackedScene).instantiate(); add_child(model); model.rotation.y = PI
	mat = Mats.skin("miris"); mat.set_shader_parameter("faces", Mats.t("miris_faces"))
	var r: Array = JSON.parse_string(FileAccess.get_file_as_string("res://models/miris_face.json")).rect
	mat.set_shader_parameter("face_rect", Vector4(r[0], r[1], r[2], r[3]))
	for mi in Mats.meshes(model): mi.material_override = mat; mi.extra_cull_margin = 4.0
	ap = model.find_child("AnimationPlayer", true, false)
	for a in ["Run", "Walk", "Idle", "Laugh", "Angry"]: ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	look = HeadLook.new(); (model.find_child("Skeleton3D", true, false) as Skeleton3D).add_child(look)
	stars = Node3D.new(); add_child(stars); stars.visible = false
	for i in 5:
		var s := Mats.make("i_star", false); stars.add_child(s); s.position = Vector3(cos(i * TAU / 5), 0, sin(i * TAU / 5)) * 0.42; s.scale = Vector3.ONE * 0.8
	dust = Dust.new(); add_child(dust)
	dress = Dress.new(); dress.setup(model, mat)
	aura = MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 1.0; sm.height = 2.1; aura.mesh = sm; var am := ShaderMaterial.new(); am.shader = Shader.new()
	am.shader.code = "shader_type spatial; render_mode unshaded, blend_add, depth_draw_never, shadows_disabled; void fragment(){ float r = pow(1.0 - abs(dot(NORMAL, VIEW)), 2.5); ALBEDO = vec3(1.0, 0.62, 0.15) * r * (0.7 + 0.3 * sin(TIME * 9.0 + UV.y * 20.0)); }"
	aura.material_override = am; aura.position.y = 0.95; aura.visible = false; add_child(aura)

func face(e: int, t := 1.2) -> void:
	mat.set_shader_parameter("expr", float(e)); face_t = t

func anim(n: String, blend := 0.12, sp := 1.0) -> void: ap.play(n, blend, sp)

func reset() -> void:
	lane = 1; prev_lane = 1; position = Vector3.ZERO; vy = 0.0; air = false; slide_t = 0.0; invul = 0.0; locked = false; stars.visible = false; model.visible = true; model.rotation = Vector3(0, PI, 0); queued = 0; face(0, 0.0); aura.visible = false

func start_run() -> void: locked = false; anim("Run", 0.25, run_rate())
func run_rate() -> float: return clampf(speed / 10.5, 0.85, 1.55)

func shift(d: int) -> void:
	if locked: return
	var n := clampi(lane + d, 0, 2)
	if n != lane: prev_lane = lane; lane = n

func jump() -> void:
	if locked: return
	if air: queued = 1; return
	air = true; vy = JUMP_V; slide_t = 0.0; anim("Jump", 0.06, 1.05); Sfx.play("jump", -6.0)
	if randf() < 0.45: Sfx.play("m_hop", -5.0, randf_range(0.95, 1.1))

func slide() -> void:
	if locked: return
	if air: vy = minf(vy, -14.0); queued = 2; return
	slide_t = 0.75; anim("Slide", 0.07); Sfx.play("slide", -5.0); dust.emitting = true

func bounce_back() -> void: lane = prev_lane; anim("Hit", 0.05); slide_t = 0.0
func height() -> float: return 0.92 if slide_t > 0.08 else 1.6

func fall() -> void:
	locked = true; air = false; vy = 0.0; slide_t = 0.0; anim("Fall", 0.06); face(3, 9.0); dust.emitting = true
	get_tree().create_timer(1.0).timeout.connect(func() -> void: if locked: stars.visible = true)

func get_up() -> void: stars.visible = false; anim("GetUp", 0.1); face(1, 2.4)

func tick(dt: float) -> void:
	var tx := (lane - 1) * LANE; var dx := tx - position.x; position.x += dx * minf(1.0, dt * 11.0)
	model.rotation.y = PI - clampf(dx, -1.2, 1.2) * 0.34; model.rotation.z = lerpf(model.rotation.z, clampf(dx, -1.0, 1.0) * 0.14, minf(1.0, dt * 10.0))
	if air or position.y > 0.0:
		vy -= GRAV * dt; position.y += vy * dt
		if position.y <= 0.0:
			position.y = 0.0; air = false; vy = 0.0; dust.burst(position, 5)
			if not locked:
				Sfx.play("step0", -3.0, 0.8); landed.emit()
				var q := queued; queued = 0
				if q == 1: jump()
				elif q == 2: slide()
				else: anim("Run", 0.1, run_rate())
	if slide_t > 0.0:
		slide_t -= dt
		if slide_t <= 0.0 and not locked and not air: anim("Run", 0.12, run_rate())
	if not locked and not air and slide_t <= 0.0:
		if ap.current_animation == "" or (ap.current_animation == "Run"): 
			if ap.current_animation == "": anim("Run", 0.1, run_rate())
			ap.speed_scale = 1.0
		var ph := ap.current_animation_position / 0.6 if ap.current_animation == "Run" else 0.0; var st := 1 if ph > 0.40 and ph < 0.90 else 0 # ayaq yerə dəyən an
		if st != step_i:
			step_i = st
			if not asphalt: dust.burst(position, 1, 0.12)
			Sfx.play("step%d" % step_i, -13.0, randf_range(0.93, 1.07) * (1.12 if asphalt else 0.98))
	dust.emitting = speed > 6.0 and not air and (slide_t > 0.0 or locked)
	dust.tint = Color(0.50, 0.49, 0.48) if asphalt else Dust.EARTH; dust.tick(dt, position); invul = maxf(0.0, invul - dt)

func _process(dt: float) -> void:
	if face_t > 0.0:
		face_t -= dt
		if face_t <= 0.0: mat.set_shader_parameter("expr", 0.0)
	if stars.visible:
		stars.rotate_y(dt * 4.0); var hb := model.find_child("Skeleton3D", true, false) as Skeleton3D
		var b := hb.find_bone("head"); stars.global_position = (hb.global_transform * hb.get_bone_global_pose(b)).origin + Vector3(0, 0.38, 0)
	model.visible = not (invul > 0.0 and not aura.visible and not locked and int(invul * 11.0) % 2 == 1)
