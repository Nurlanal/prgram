class_name ViewModel extends Node3D
## Birinci şəxs qolları və silah. Hərəkətlər Dirənişdən köçürülüb; təpmə, yellənmə və ləngimə burada hesablanır.
var guns := {}
var cur := ""
var g: Dictionary
var ads := 0.0
var sprint := 0.0
var relax := 0.0
var act := 0.0            # hərəkət klipinin çəkisi
var act_to := 0.0
var clip := ""
var ct := 0.0
var kick := 0.0
var kick_r := 0.0
var slide := 0.0
var trig := 0.0
var sway := Vector2.ZERO
var sway_v := Vector2.ZERO
var wall := 0.0
var bob := Vector3.ZERO
var t := 0.0
var low := 0.0             # sürünmə, aşma zamanı silah enir
var flash: MeshInstance3D
var flash2: MeshInstance3D
var flash_t := 0.0
var light: OmniLight3D

func setup() -> void:
	for w in WeaponDB.ORDER:
		var n: Node3D = load("res://models/vm_%s.glb" % w).instantiate(); add_child(n); n.visible = false; Mats.dress(n, true)
		var ap: AnimationPlayer = n.find_children("*", "AnimationPlayer", true, false)[0]; var sk: Skeleton3D = n.find_children("*", "Skeleton3D", true, false)[0]
		for m in n.find_children("*", "MeshInstance3D", true, false): m.extra_cull_margin = 4.0; m.layers = 2; m.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		var tr := _tree(ap, sk); n.add_child(tr); tr.anim_player = tr.get_path_to(ap); tr.active = true
		var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/vm_%s.json" % w))
		guns[w] = {n = n, ap = ap, tr = tr, d = d, gun = n.find_child("Gun", true, false), slide = n.find_child("Slide", true, false), root = ap.get_node(ap.root_node)}
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	var fm := StandardMaterial3D.new(); fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; fm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; fm.albedo_texture = load("res://textures/fx_flash.png"); fm.albedo_color = Color(2.2, 1.9, 1.5); fm.cull_mode = BaseMaterial3D.CULL_DISABLED; fm.disable_fog = true; fm.use_z_clip_scale = true; fm.z_clip_scale = .35
	var q := QuadMesh.new(); q.size = Vector2.ONE; flash = MeshInstance3D.new(); flash.mesh = q; flash.material_override = fm; flash.visible = false; add_child(flash)
	flash2 = MeshInstance3D.new(); flash2.mesh = q; flash2.material_override = fm; flash2.visible = false; add_child(flash2)
	for f in [flash, flash2]: f.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; f.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	light = OmniLight3D.new(); light.light_color = Color(1, .72, .38); light.omni_range = 11; light.light_energy = 0; light.visible = false; light.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(light)

func _tree(ap: AnimationPlayer, _sk: Skeleton3D) -> AnimationTree:
	var bt := AnimationNodeBlendTree.new()
	var an := func(nm: String, a: String): var x := AnimationNodeAnimation.new(); x.animation = a; bt.add_node(nm, x)
	an.call("idle", "idle"); an.call("relaxed", "relaxed"); an.call("ads", "ads"); an.call("sprint", "sprint"); an.call("act", "draw"); an.call("trg", "trigger")
	for b in ["b_rel", "b_ads", "b_spr", "b_act", "b_trg"]: bt.add_node(b, AnimationNodeBlend2.new())
	bt.add_node("seek", AnimationNodeTimeSeek.new())
	var chain := [["b_rel", "idle", "relaxed"], ["b_ads", "b_rel", "ads"], ["b_spr", "b_ads", "sprint"], ["b_act", "b_spr", "seek"], ["b_trg", "b_act", "trg"]]
	bt.connect_node("seek", 0, "act")
	for c in chain: bt.connect_node(c[0], 0, c[1]); bt.connect_node(c[0], 1, c[2])
	var bl: AnimationNodeBlend2 = bt.get_node("b_trg"); bl.filter_enabled = true; var a := ap.get_animation("trigger")
	for i in a.get_track_count():
		var p := String(a.track_get_path(i))
		if p.contains("Finger_2_") and p.ends_with("R") or p.ends_with("Trigger"):
			bl.set_filter_path(a.track_get_path(i), true)
	bt.connect_node("output", 0, "b_trg")
	var tr := AnimationTree.new(); tr.tree_root = bt; tr.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL; tr.deterministic = false; return tr

func equip(w: String) -> void:
	if cur != "": guns[cur].n.visible = false
	cur = w; g = guns[w]; g.n.visible = true; play("draw", 1.0); act = 1.0; slide = 0.0

func play(c: String, w := 1.0) -> void:
	clip = c; ct = 0.0; act_to = w; (g.tr.tree_root.get_node("act") as AnimationNodeAnimation).animation = c
func stop() -> void: act_to = 0.0
func clip_len(c: String) -> float: return g.d.clips.get(c, 1.0)
func seek(f: float) -> void: ct = f * clip_len(clip)

func fire(k: float) -> void:
	kick = minf(kick + k, 2.6); kick_r = randf_range(-1, 1) * k; slide = 1.0; trig = 1.0; flash_t = .045
	var m := muzzle_local(); flash.position = m; flash.rotation = Vector3(0, 0, randf() * TAU); flash.scale = Vector3.ONE * randf_range(.16, .26) * (1.5 if cur == "shotgun" else 1.0); flash2.position = m + Vector3(0, 0, -.08); flash2.rotation = Vector3(0, PI / 2, 0); flash2.scale = Vector3(randf_range(.22, .36), .12, 1); light.position = m + Vector3(0, .05, -.25)

func muzzle_local() -> Vector3: var v: Array = g.d.muzzle; return transform.basis.inverse() * (global_transform.basis.inverse() * (g.gun.global_transform * Vector3(v[0], v[1], v[2]) - global_position)) if false else global_transform.affine_inverse() * (g.gun.global_transform * Vector3(v[0], v[1], v[2]))
func muzzle() -> Vector3: var v: Array = g.d.muzzle; return g.gun.global_transform * Vector3(v[0], v[1], v[2])
func eject() -> Vector3: var v: Array = g.d.eject; return g.gun.global_transform * Vector3(v[0], v[1], v[2])

## lag – nişan istiqaməti ilə kamera arasındakı fərq (x: dönmə, y: əyilmə), stride – addım fazası
func update(dt: float, lag: Vector2, look: Vector2, stride: float, speed: float, lean: float, want_ads: bool, want_spr: bool, want_rel: bool) -> void:
	if cur == "": return
	t += dt; ads = lerpf(ads, 1.0 if want_ads else 0.0, 1 - exp(-dt * 11)); sprint = lerpf(sprint, 1.0 if want_spr else 0.0, 1 - exp(-dt * 8)); relax = lerpf(relax, 1.0 if want_rel else 0.0, 1 - exp(-dt * (1.5 if want_rel else 10.0)))
	act = move_toward(act, act_to, dt * (9.0 if act_to > act else 6.0)); ct += dt; trig = move_toward(trig, 0, dt * 9)
	var tr: AnimationTree = g.tr
	tr.set("parameters/b_rel/blend_amount", relax * (1 - ads)); tr.set("parameters/b_ads/blend_amount", ads); tr.set("parameters/b_spr/blend_amount", sprint * (1 - ads)); tr.set("parameters/b_act/blend_amount", act); tr.set("parameters/b_trg/blend_amount", trig)
	tr.set("parameters/seek/seek_request", clampf(ct, 0, clip_len(clip))); tr.advance(dt)
	# zatvor
	slide = move_toward(slide, 0, dt * 17)
	if slide > 0 and cur != "shotgun": g.slide.position.z += sin(slide * PI) * float(g.d.slideD)
	# yellənmə yayı: silah baxışdan asılı olmayan ağırlığı ilə gecikir
	var F := (look * -1.1).clamp(Vector2(-.09, -.07), Vector2(.09, .07)); sway_v += ((F - sway) * 95.0 - sway_v * 14.0) * dt; sway += sway_v * dt
	kick *= exp(-dt * 12.5); kick_r *= exp(-dt * 9)
	var h := 1 - ads * .82; var mv := clampf(speed / 4.5, 0, 1.3); var s := sin(stride); var c := absf(cos(stride))
	bob = Vector3(s * .011 * mv, -c * .013 * mv + sin(t * 1.55) * .0026, 0) * h
	var hr := 1 - ads * .93
	position = Vector3(sway.x * .28 * h + bob.x, sway.y * .25 * h + bob.y - low * .22, kick * lerpf(.042, .024, ads) + wall * .17)
	rotation = Vector3(lag.y + sway.y * .55 * hr + kick * lerpf(.055, .006, ads) + sin(t * 1.55 + .6) * .004 * h - low * .5 + wall * .30, lag.x + sway.x * .7 * hr + kick_r * .012 * hr + sin(t * .9) * .004 * h, -sway.x * .5 * h + s * .016 * mv * h + lean * .10 + kick_r * .02)
	flash_t -= dt; var f := flash_t > 0; flash.visible = f; flash2.visible = f and ads < .5; light.visible = f; light.light_energy = 3.2 if f else 0.0
