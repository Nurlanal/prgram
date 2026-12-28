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
var board: Node3D          # altındakı minik (indiki)
var rides: Array[Node3D] = []
var ride := 0              # Ride.SKEYT, SKUTER, VELO
var skating := false
var pinned := false        # uzanıb nəyinsə altındadır: qalxmaq və tullanmaq olmaz
var tilt := 0.0            # velosipedin önü qalxıb, radian (Stunt)
var trick := -1            # skuterdə fənd: 0 tam dönmə, 1 göyərtə fırlanır, 2 salto
var trick_t := 0.0
var trick_last := 0
var trick_out := 0         # yerə düşəndə: 1 alındı, 2 yarımçıq (Stunt oxuyur)
const TRICK_T := 0.66
const DECK := 0.15         # taxtanın hündürlüyü

func _ready() -> void:
	model = (load("res://models/miris.glb") as PackedScene).instantiate(); add_child(model); model.rotation.y = PI
	mat = Mats.skin("miris"); mat.set_shader_parameter("faces", Mats.t("miris_faces"))
	var r: Array = JSON.parse_string(FileAccess.get_file_as_string("res://models/miris_face.json")).rect
	mat.set_shader_parameter("face_rect", Vector4(r[0], r[1], r[2], r[3]))
	for mi in Mats.meshes(model): mi.material_override = mat; mi.extra_cull_margin = 4.0
	ap = model.find_child("AnimationPlayer", true, false)
	for a in ["Run", "Walk", "Idle", "Laugh", "Angry", "Skate", "Lie", "Scoot", "ScootLow", "Bike", "BikeLow"]: ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	look = HeadLook.new(); (model.find_child("Skeleton3D", true, false) as Skeleton3D).add_child(look)
	stars = Node3D.new(); add_child(stars); stars.visible = false
	for i in 5:
		var s := Mats.make("i_star", false); stars.add_child(s); s.position = Vector3(cos(i * TAU / 5), 0, sin(i * TAU / 5)) * 0.42; s.scale = Vector3.ONE * 0.8
	dust = Dust.new(); add_child(dust)
	for k in 3: var rn := Ride.make(k); add_child(rn); rn.visible = false; rides.append(rn)
	board = rides[0]
	dress = Dress.new(); dress.setup(model, mat)
	aura = MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 1.0; sm.height = 2.1; aura.mesh = sm; var am := ShaderMaterial.new(); am.shader = Shader.new()
	am.shader.code = "shader_type spatial; render_mode unshaded, blend_add, depth_draw_never, shadows_disabled; void fragment(){ float r = pow(1.0 - abs(dot(NORMAL, VIEW)), 2.5); ALBEDO = vec3(1.0, 0.62, 0.15) * r * (0.7 + 0.3 * sin(TIME * 9.0 + UV.y * 20.0)); }"
	aura.material_override = am; aura.position.y = 0.95; aura.visible = false; add_child(aura)

func face(e: int, t := 1.2) -> void:
	mat.set_shader_parameter("expr", float(e)); face_t = t

func anim(n: String, blend := 0.12, sp := 1.0) -> void:
	if skating and n in ["Run", "Slide", "Jump"]: n = Ride.LOW[ride] if n == "Slide" else Ride.RUN[ride]; sp = 1.0; blend = maxf(blend, 0.14)
	ap.play(n, blend, sp)

func skate(on: bool, kind := 0) -> void: # miniyə minir və ya düşür; düşəndə minik qabağa diyirlənib gedir
	if on == skating and (not on or kind == ride): return
	_plain(); trick_out = 0
	if on: board.visible = false; ride = kind; board = rides[ride]; model.position.y = 0.0
	skating = on; pinned = false; board.visible = on; board.position = Vector3.ZERO; board.rotation = Vector3.ZERO
	if on: dust.burst(position, 6)
	else:
		model.position.y = 0.0; model.rotation.x = 0.0; var b := board.duplicate() as Node3D; get_parent().add_child(b); b.visible = true; b.global_position = global_position; b.rotation.y = PI * 0.04 + (PI if ride > 0 else 0.0)
		var tw := b.create_tween().set_parallel(); tw.tween_property(b, "position", position + Vector3(2.4 if position.x >= 0.0 else -2.4, 0, -speed * 1.5 - 4.0), 1.1).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD); tw.tween_property(b, "rotation:y", b.rotation.y + 1.2, 1.1); tw.tween_property(b, "rotation:z", 1.35 if ride > 0 else 0.0, 0.7); tw.chain().tween_property(b, "scale", Vector3.ONE * 0.01, 0.25); tw.chain().tween_callback(b.queue_free)
	if not locked and not air and slide_t <= 0.0: anim("Run", 0.18, run_rate())

func _plain() -> void: # fənd və qalxmış ön təkər ləğv olunur
	trick = -1; tilt = 0.0; model.position = Vector3.ZERO; model.rotation.x = 0.0; board.position = Vector3.ZERO; Ride.whip(rides[Ride.SKUTER], 0.0)

func trick_go(k: int) -> bool:
	if locked or air or not skating or ride != Ride.SKUTER: return false
	trick = k; trick_last = k; trick_t = 0.0; slide_t = 0.0; air = true; vy = 9.4; Sfx.play("jump", -5.0); Sfx.play("m_hop", -5.0)
	if k == 1: ap.play("Whip", 0.10)
	return true

func _stunt(dt: float) -> void: # tick-in qoyduğu dönmənin üstünə fəndi və ya qalxmış önü əlavə edir
	if trick >= 0:
		trick_t += dt; var k := smoothstep(0.0, 1.0, clampf(trick_t / TRICK_T, 0.0, 1.0)); model.rotation.x = 0.0
		match trick:
			0: model.rotation.y += TAU * k
			2: model.rotation.x = -TAU * k
		board.rotation = model.rotation
		if trick == 1: Ride.whip(board, TAU * k)
		_pivot(Vector3(0, 0.95, 0) if trick == 2 else Vector3.ZERO)
	elif tilt > 0.0:
		model.rotation.x = -tilt; board.rotation = model.rotation; _pivot(Vector3(0, 0, -0.50)); tilt = move_toward(tilt, 0.0, dt * 3.0) # Stunt hər kadrda təzələyir, buraxanda enir
		if tilt <= 0.0: _plain()
func _pivot(c: Vector3) -> void: # c nöqtəsi yerində qalır
	var o := Basis.from_euler(Vector3(0, model.rotation.y, model.rotation.z)) * c - model.basis * c; model.position = o; board.position = o

func reset() -> void:
	_plain(); trick_out = 0
	skating = false; pinned = false; board.visible = false; model.position.y = 0.0; lane = 1; prev_lane = 1; position = Vector3.ZERO; vy = 0.0; air = false; slide_t = 0.0; invul = 0.0; locked = false; stars.visible = false; model.visible = true; model.rotation = Vector3(0, PI, 0); queued = 0; face(0, 0.0); aura.visible = false

func start_run() -> void: locked = false; anim("Run", 0.25, run_rate())
func run_rate() -> float: return clampf(speed / 10.5, 0.85, 1.55)

func shift(d: int) -> void:
	if locked: return
	var n := clampi(lane + d, 0, 2)
	if n != lane: prev_lane = lane; lane = n

func jump() -> void:
	if locked or pinned: return
	if air: queued = 1; return
	air = true; vy = Ride.JUMP[ride] if skating else JUMP_V; slide_t = 0.0; anim("Jump", 0.06, 1.05); Sfx.play("jump", -6.0)
	if randf() < 0.45: Sfx.play("m_hop", -5.0, randf_range(0.95, 1.1))

func slide() -> void:
	if locked: return
	if air: vy = minf(vy, -14.0); queued = 2; return
	slide_t = 1.0 if skating else 0.75; anim("Slide", 0.07); Sfx.play("slide", -5.0); dust.emitting = true

func bounce_back() -> void: lane = prev_lane; anim("Hit", 0.05); slide_t = 0.0
func height() -> float: return (Ride.HIGH[ride] if skating else 0.92) if slide_t > 0.08 else 1.6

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
			if trick >= 0: trick_out = 1 if trick_t >= TRICK_T else 2; _plain()
			if not locked:
				Sfx.play("step0", -3.0, 0.8); landed.emit()
				var q := queued; queued = 0
				if q == 1: jump()
				elif q == 2: slide()
				else: anim("Run", 0.1, run_rate())
	if skating and ride != Ride.SKEYT: # skuter və velosiped Mirişlə bir yerdə dönür, əyilir; pedal ayağa uyğun fırlanır
		model.rotation.x = lerpf(model.rotation.x, -clampf(vy, -6.0, 9.0) * 0.035 if air else 0.0, minf(1.0, dt * 10.0)); board.rotation = model.rotation; var ca := ap.current_animation
		Ride.roll(board, speed * dt, TAU * ap.current_animation_position / 0.8 if ca == "Bike" else PI * 0.5 if ca == "BikeLow" else -1.0); _stunt(dt)
	elif skating: # taxta Mirişin altındadır: tullananda burnu qalxır, dönəndə yana əyilir
		model.position.y = lerpf(model.position.y, DECK, minf(1.0, dt * 14.0)); board.rotation = Vector3(lerpf(board.rotation.x, clampf(vy, -5.0, 8.0) * 0.05 if air else 0.0, minf(1.0, dt * 12.0)), clampf(dx, -1.2, 1.2) * -0.45, clampf(dx, -1.0, 1.0) * -0.16)
	if slide_t > 0.0:
		slide_t -= dt
		if slide_t <= 0.0 and not locked and not air: anim("Run", 0.12, run_rate())
	if not locked and not air and slide_t <= 0.0:
		if skating and ap.current_animation == "Run": anim("Run", 0.1) # Hit-dən sonra növbədə qalan qaçış
		if ap.current_animation == "" or (ap.current_animation == "Run"): 
			if ap.current_animation == "": anim("Run", 0.1, run_rate())
			ap.speed_scale = 1.0
		var ph := ap.current_animation_position / 0.6 if ap.current_animation == "Run" else 0.0; var st := 1 if ph > 0.40 and ph < 0.90 else 0 # ayaq yerə dəyən an
		if st != step_i and not skating:
			step_i = st
			if not asphalt: dust.burst(position, 1, 0.12)
			Sfx.play("step%d" % step_i, -13.0, randf_range(0.93, 1.07) * (1.12 if asphalt else 0.98))
	dust.emitting = speed > 6.0 and not air and (slide_t > 0.0 or locked or (skating and not asphalt))
	dust.tint = Color(0.50, 0.49, 0.48) if asphalt else Dust.EARTH; dust.tick(dt, position); invul = maxf(0.0, invul - dt)

func _process(dt: float) -> void:
	if face_t > 0.0:
		face_t -= dt
		if face_t <= 0.0: mat.set_shader_parameter("expr", 0.0)
	if stars.visible:
		stars.rotate_y(dt * 4.0); var hb := model.find_child("Skeleton3D", true, false) as Skeleton3D
		var b := hb.find_bone("head"); stars.global_position = (hb.global_transform * hb.get_bone_global_pose(b)).origin + Vector3(0, 0.38, 0)
	model.visible = not (invul > 0.0 and not aura.visible and not locked and int(invul * 11.0) % 2 == 1)
