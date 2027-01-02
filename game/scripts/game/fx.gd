class_name Fx extends Node3D
## Effekt hovuzları: toz/qığılcım, güllə izi, iz dekalı, giliz, tüstü. Oyun zamanı yeni obyekt yaradılmır.
var parts := {}
var idx := {}
var decals: Array[MeshInstance3D] = []
var di := 0
var tracers: Array = []
var shells: Array = []
var si := 0
var world: World
var flashes: Array = []
var fi := 0

func _mat(tex: String, c: Color, add := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_texture = load("res://textures/%s.png" % tex); m.albedo_color = c; m.vertex_color_use_as_albedo = true; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.billboard_keep_scale = true
	if add: m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	else: m.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	return m

func _pool(n: String, count: int, amount: int, life: float, size: float, mat: Material, v0: float, v1: float, spread: float, grav: float, s0: float, s1: float, damp := 0.0) -> void:
	var a: Array = []; var k: float = Cfg.p().parts
	for i in count:
		var p := CPUParticles3D.new(); p.emitting = false; p.one_shot = true; p.explosiveness = .95; p.amount = maxi(3, int(amount * k)); p.lifetime = life; p.direction = Vector3(0, 0, -1); p.spread = spread; p.initial_velocity_min = v0; p.initial_velocity_max = v1; p.gravity = Vector3(0, -grav, 0); p.damping_min = damp; p.damping_max = damp; p.angle_max = 360; p.scale_amount_min = .6; p.scale_amount_max = 1.3
		var c := Curve.new(); c.max_value = maxf(s0, s1); c.add_point(Vector2(0, s0)); c.add_point(Vector2(1, s1)); p.scale_amount_curve = c; var g := Gradient.new(); g.set_color(0, Color.WHITE); g.set_color(1, Color(1, 1, 1, 0)); p.color_ramp = g
		var q := QuadMesh.new(); q.size = Vector2.ONE * size; q.material = mat; p.mesh = q; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(p); a.append(p)
	parts[n] = a; idx[n] = 0

func setup(w: World) -> void:
	world = w; physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_pool("dust", 8, 12, .9, .22, _mat("fx_smoke", Color(.62, .54, .42, .75)), .6, 3.2, 38, 1.6, .5, 2.2, 2.5); _pool("stone", 6, 12, .7, .16, _mat("fx_smoke", Color(.7, .7, .7, .75)), .6, 3.5, 40, 2, .5, 2.2, 2.5); _pool("spark", 6, 12, .32, .035, _mat("fx_glow", Color(3, 1.9, .8), true), 3, 9, 46, 9, 1, .2); _pool("chip", 5, 10, .6, .03, _mat("fx_glow", Color(.45, .32, .2)), 1.5, 4.5, 45, 9, 1, .6)
	_pool("blood", 6, 10, .5, .11, _mat("fx_smoke", Color(.30, .03, .02, .8)), .5, 2.6, 30, 4, .5, 1.6, 2); _pool("smoke", 5, 5, 1.3, .13, _mat("fx_smoke", Color(.75, .75, .78, .22)), .3, 1.3, 16, -.35, .6, 3.2, 1.6); _pool("step", 4, 5, .8, .2, _mat("fx_smoke", Color(.5, .44, .35, .22)), .2, .8, 80, .2, .5, 1.8, 1)
	var hm := StandardMaterial3D.new(); hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; hm.albedo_texture = load("res://textures/fx_hole.png"); hm.render_priority = 1; var q := QuadMesh.new(); q.size = Vector2.ONE * .11; q.material = hm
	for i in 48: var d := MeshInstance3D.new(); d.mesh = q; d.visible = false; d.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; d.visibility_range_end = 40; add_child(d); decals.append(d)
	var tm := StandardMaterial3D.new(); tm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; tm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; tm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; tm.albedo_color = Color(2.4, 1.5, .6, .8); tm.disable_fog = true; var bx := BoxMesh.new(); bx.size = Vector3(.018, .018, 1); bx.material = tm
	for i in 14: var b := MeshInstance3D.new(); b.mesh = bx; b.visible = false; b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(b); tracers.append({n = b, t = 0.0, a = Vector3.ZERO, d = Vector3.ZERO, l = 0.0})
	var cm := CylinderMesh.new(); cm.top_radius = .0042; cm.bottom_radius = .0048; cm.height = .042; cm.radial_segments = 7; cm.rings = 1; cm.material = Mats.mat("brass")
	for i in 16: var s := MeshInstance3D.new(); s.mesh = cm; s.visible = false; s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(s); shells.append({n = s, v = Vector3.ZERO, w = Vector3.ZERO, t = 9.0, h = false})
	var fm := StandardMaterial3D.new(); fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; fm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; fm.albedo_texture = load("res://textures/fx_flash.png"); fm.albedo_color = Color(2.4, 2.0, 1.5); fm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; fm.billboard_keep_scale = true; fm.disable_fog = true
	for i in 5:
		var f := MeshInstance3D.new(); var fq := QuadMesh.new(); fq.size = Vector2.ONE * .5; f.mesh = fq; f.material_override = fm; f.visible = false; f.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(f); var l := OmniLight3D.new(); l.light_color = Color(1, .7, .36); l.omni_range = 8; l.light_energy = 2.5; f.add_child(l); flashes.append({n = f, t = 0.0})

func burst(n: String, p: Vector3, d: Vector3) -> void:
	var a: Array = parts[n]; var q: CPUParticles3D = a[idx[n]]; idx[n] = (idx[n] + 1) % a.size(); q.global_position = p
	if d.length_squared() > .01: q.look_at(p + d, Vector3.UP if absf(d.normalized().y) < .98 else Vector3.RIGHT)
	q.restart()

func impact(p: Vector3, n: Vector3, s: String) -> void:
	match s:
		"metal":
			burst("spark", p, n); Sfx.at("clang", p, .6, 2.5)
			if randf() < .3:
				Sfx.at("ricochet", p, .45, 5)
		"wood": burst("chip", p, n); burst("dust", p, n); Sfx.at("hit", p, .5, 2)
		"stone":
			burst("stone", p, n)
			if randf() < .25:
				burst("spark", p, n)
		_: burst("dust", p, n)
	if s == "stone" or randf() < .5: Sfx.at("hit", p, .45, 2, 1.3)
	if s in ["grass", "dirt", "sand", "ground"] and s != "sand": return
	var d := decals[di]; di = (di + 1) % decals.size(); d.visible = true; d.global_position = p + n * .006; d.look_at(p - n, Vector3.UP if absf(n.y) < .98 else Vector3.RIGHT); d.rotate_object_local(Vector3.BACK, randf() * TAU); d.scale = Vector3.ONE * randf_range(.7, 1.3)

func tracer(a: Vector3, b: Vector3) -> void:
	for t in tracers:
		if t.t <= 0.0:
			var l := a.distance_to(b); if l < 4: return
			t.a = a; t.d = (b - a) / l; t.l = l; t.t = l / 260.0; t.x = 0.0; t.n.visible = true; t.n.scale = Vector3(1, 1, minf(5, l * .5)); t.n.global_position = a; t.n.look_at(b, Vector3.UP if absf(t.d.y) < .98 else Vector3.RIGHT); return

func shell(p: Vector3, v: Vector3, big := false) -> void:
	var s: Dictionary = shells[si]; si = (si + 1) % shells.size(); s.n.visible = true; s.n.global_position = p; s.n.scale = Vector3.ONE * (1.7 if big else 1.0); s.v = v; s.w = Vector3(randf_range(-25, 25), randf_range(-15, 15), randf_range(-25, 25)); s.t = 0.0; s.h = false

func muzzle(p: Vector3) -> void:
	var f: Dictionary = flashes[fi]; fi = (fi + 1) % flashes.size(); f.n.global_position = p; f.n.scale = Vector3.ONE * randf_range(.7, 1.25); f.n.visible = true; f.t = .05

func _process(dt: float) -> void:
	for t in tracers:
		if t.t > 0.0:
			t.t -= dt; t.x += dt * 260.0; t.n.global_position = t.a + t.d * minf(t.x, t.l)
			if t.t <= 0.0:
				t.n.visible = false
	for f in flashes:
		if f.t > 0.0:
			f.t -= dt
			if f.t <= 0.0:
				f.n.visible = false
	for s in shells:
		if s.t > 6.0: continue
		s.t += dt; if s.t > 6.0: s.n.visible = false; continue
		if s.h: continue
		s.v.y -= 9.8 * dt; var p: Vector3 = s.n.global_position + s.v * dt; var y := world.height(p.x, p.z) + .006
		if p.y < y:
			p.y = y; if s.v.length() > 1.2: Sfx.at("shell", p, .35, 1.2, 1.0, false)
			s.v = Vector3(s.v.x * .35, -s.v.y * .28, s.v.z * .35); s.w *= .4; if s.v.length() < .35: s.h = true; s.n.rotation = Vector3(PI / 2, randf() * TAU, 0)
		s.n.global_position = p; if not s.h: s.n.rotation += s.w * dt
