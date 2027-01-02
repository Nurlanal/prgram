extends Node
## Başlanğıc nöqtəsi: giriş mətnləri, dünyanın yüklənməsi, menyu, oyun və kamera effekti.
var world: World
var game: Game
var hud: Hud
var menu: Menu
var fxl: CanvasLayer
var post: ColorRect
var pm: ShaderMaterial
var tint: ColorRect
var tm: ShaderMaterial
var fade := 1.0
var fade_to := 0.0
var mcam: Camera3D
var key: OmniLight3D
var hero: Node3D
var hero_ap: AnimationPlayer
var mt := 0.0
var ready_ := false
var intro_done := false
var state := "boot"
var _ft := 0.0
var _fn := 0
var _cool := 3.0
var bar := Callable()
const MPOS := Vector3(-1.9, 0, 131.6)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS; get_tree().auto_accept_quit = true; randomize()
	fxl = CanvasLayer.new(); fxl.layer = 1; add_child(fxl); post = _rect("res://shaders/bodycam.gdshader"); pm = post.material; pm.set_shader_parameter("dirt", load("res://textures/lens_dirt.png")); pm.set_shader_parameter("noise", load("res://textures/noise.png"))
	tint = ColorRect.new(); tint.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); tint.mouse_filter = Control.MOUSE_FILTER_IGNORE; tm = ShaderMaterial.new(); tm.shader = load("res://shaders/tint.gdshader"); tint.material = tm; fxl.add_child(tint)
	var l := CanvasLayer.new(); l.layer = 5; add_child(l); hud = Hud.new(); l.add_child(hud); hud.visible = false; hud.pause.connect(pause)
	var l2 := CanvasLayer.new(); l2.layer = 10; add_child(l2); menu = Menu.new(); l2.add_child(menu); menu.play.connect(start); menu.resume.connect(resume); menu.retry.connect(retry); menu.to_menu.connect(to_menu); menu.edit_hud.connect(edit_hud)
	Cfg.changed.connect(_cfg); _cfg(); var dev := "--dev" in OS.get_cmdline_user_args()
	if dev: intro_done = true
	else: menu.intro(func(): intro_done = true; _enter())
	await get_tree().process_frame; world = World.new(); world.process_mode = Node.PROCESS_MODE_PAUSABLE; add_child(world); world.progress.connect(_progress)
	await world.build(); game = Game.new(); game.process_mode = Node.PROCESS_MODE_PAUSABLE; add_child(game); game.setup(world); hud.bind(game); game.finished.connect(_finished); game.failed.connect(func(): state = "fail"; hud.visible = false; menu.fail()); _hero()
	while NavigationServer3D.map_get_iteration_id(world.nav_map) == 0 or NavigationServer3D.map_get_closest_point(world.nav_map, hero.global_position).distance_to(hero.global_position) > 6.0: await get_tree().physics_frame
	ready_ = true
	if dev and ResourceLoader.exists("res://scripts/dev/dev.gd"): var n: Node = load("res://scripts/dev/dev.gd").new(); n.main = self; add_child(n)
	else: _enter()

func _rect(p: String) -> ColorRect: var r := ColorRect.new(); r.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); r.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load(p); r.material = m; fxl.add_child(r); return r

func _cfg() -> void:
	var q: int = Cfg.p().post if not Cfg.d.post_off else 0; post.visible = q > 0; tint.visible = q == 0; pm.set_shader_parameter("fish", Cfg.d.fish); pm.set_shader_parameter("grain", (.075 if q >= 2 else .05) if Cfg.d.grain else 0.0); pm.set_shader_parameter("dirt_k", 1.0 if Cfg.d.dirt and q >= 2 else 0.0); pm.set_shader_parameter("ca", .0035 if q >= 2 else 0.0)

func _progress(f: float, t: String) -> void:
	if not intro_done or "--dev" in OS.get_cmdline_user_args(): return
	if not bar.is_valid(): bar = menu.loading(t)
	bar.call(f, t)

func _enter() -> void:
	if ready_ and intro_done and state == "boot":
		to_menu(); _guard()

## Bəzi sürücülərdə ekran teksturası qara qalır: bir dəfə yoxla, lazım gəlsə effekti söndür.
func _guard() -> void:
	if not post.visible: return
	await get_tree().create_timer(1.5).timeout; if state != "menu" or menu.page != "main": return
	await RenderingServer.frame_post_draw; var i := get_viewport().get_texture().get_image(); if i == null or i.is_empty(): return
	var m := 0.0
	for x in 24:
		for y in 14:
			var c := i.get_pixel(int(i.get_width() * (.66 + x * .012)), int(i.get_height() * (.15 + y * .05))); m = maxf(m, maxf(c.r, maxf(c.g, c.b)))
	if m < .03: push_warning("ekran effekti söndürüldü"); Cfg.d.post_off = true; Cfg.save(); Cfg.changed.emit()

func _hero() -> void:
	hero = load("res://models/murad.glb").instantiate(); world.add_child(hero); Mats.dress(hero); hero_ap = hero.find_children("*", "AnimationPlayer", true, false)[0]; Player.loop_all(hero_ap); hero_ap.play("idle_low"); hero.global_position = game.ground(MPOS); hero.rotation.y = .02
	var sk: Skeleton3D = hero.find_children("*", "Skeleton3D", true, false)[0]; var b := BoneAttachment3D.new(); b.bone_name = "weapon"; sk.add_child(b); var w: Node3D = load("res://models/w_rifle.glb").instantiate(); b.add_child(w); Mats.dress(w)
	key = OmniLight3D.new(); key.light_color = Color(1, .78, .55); key.light_energy = 1.1; key.omni_range = 4.5; world.add_child(key); key.global_position = hero.global_position + Vector3(-.5, 1.9, 1.7)
	mcam = Camera3D.new(); mcam.fov = 38; mcam.keep_aspect = Camera3D.KEEP_HEIGHT; mcam.far = 1800; mcam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; world.add_child(mcam)

func to_menu() -> void:
	get_tree().paused = false; state = "menu"; game.playing = false; for e in game.foes: e.retire()
	game.visible = false; hud.visible = false; hud.release_all(); world.set_dawn(0); hero.visible = true; key.visible = true; mcam.current = true; world.focus = mcam; Sfx.ear = mcam; Sfx.stop_all(); Sfx.loop("wind", .5); Sfx.loop("crickets", .25); Sfx.music("mus_menu"); fade = 1; menu.main_menu(); _mouse(false)

func _mouse(c: bool) -> void:
	if not hud.touch:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if c else Input.MOUSE_MODE_VISIBLE

func start(m: int, s := 0) -> void:
	get_tree().paused = false
	if Missions.M[m].has("memorial"): memorial(); return
	state = "play"; menu.hide_all(); hero.visible = false; key.visible = false; game.visible = true; game.player.cam.current = true; world.focus = game.player; Sfx.ear = game.player.cam; fade = 1; game.start(m, s); hud.release_all(); hud.sub[2] = 0; hud.visible = true; _mouse(true)
	menu.cards([{t = [["%02d" % (m + 1), 30], [Missions.M[m].n, 64]], s = 2.6}], func(): menu.hide_all(); fade = 1) if not "--dev" in OS.get_cmdline_user_args() else menu.hide_all()

func memorial() -> void: state = "memorial"; game.playing = false; hud.visible = false; Sfx.stop_all(); Sfx.loop("wind", .25); Sfx.music("mus_memory"); menu.memorial(to_menu); _mouse(false)
func _finished(m: int) -> void:
	hud.visible = false
	hud.release_all(); _mouse(false)
	if m == 4:
		memorial()
	else:
		state = "done"; menu.done(m, game)
func pause() -> void:
	if state != "play" or menu.page != "" or not game.playing: return
	get_tree().paused = true; hud.release_all(); hud.visible = false; menu.pause_menu(); _mouse(false)
func resume() -> void: menu.hide_all(); hud.visible = true; get_tree().paused = false; _mouse(true)
func retry() -> void: start(game.mi, Cfg.d.step if Cfg.d.mission == game.mi else 0)

func edit_hud() -> void:
	var was := menu.in_game; menu.visible = false; hud.visible = true; hud.edit = true; hud.redraw(); var b := Look.btn("Hazırdır", func(): pass); b.theme = Look.theme(); b.alignment = HORIZONTAL_ALIGNMENT_CENTER; hud.add_child(b); b.set_anchors_preset(Control.PRESET_CENTER_TOP); b.offset_left = -80; b.offset_right = 80; b.offset_top = 30; b.offset_bottom = 82; var l := Look.label("Düymələri barmaqla sürüşdür", 22); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; hud.add_child(l); l.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE); l.offset_top = 92; l.offset_bottom = 124; var bg := ColorRect.new(); bg.color = Color(0, 0, 0, .6); bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); bg.show_behind_parent = true; bg.mouse_filter = Control.MOUSE_FILTER_IGNORE; hud.add_child(bg)
	b.pressed.connect(func(): hud.edit = false; hud.drag = ""; hud.visible = false; hud.redraw(); b.queue_free(); l.queue_free(); bg.queue_free(); Cfg.save(); menu.visible = true; menu.in_game = was; menu.settings("İdarəetmə"))

func _notification(n: int) -> void:
	if n == NOTIFICATION_WM_GO_BACK_REQUEST: _back()
	elif n == NOTIFICATION_APPLICATION_PAUSED and game: pause(); Cfg.save()
func _unhandled_key_input(e: InputEvent) -> void:
	if e.is_pressed() and not e.is_echo() and e.keycode == KEY_ESCAPE:
		_back()
func _back() -> void:
	if hud == null or hud.edit: return
	if menu.page == "": pause()
	elif menu.back.is_valid(): menu.back.call()

func _process(dt: float) -> void:
	fade = move_toward(fade, 0, dt * 1.1); var ex := 1.0; var hurt := 0.0; var gl := 0.0; if not ready_: return
	if state == "menu": mt += dt; _menu_cam(); ex = 1.35
	elif game.player:
		ex = game.player.expo; hurt = game.player.hurt_v; gl = .7 if game.player.torch_on else .25
		if game.player.dead:
			fade = minf(1, game.player.dcam * 1.1)
	world.env.tonemap_exposure = ex * float(Cfg.d.bright) * 1.5
	var s := get_viewport().get_visible_rect().size; var m := pm if post.visible else tm; m.set_shader_parameter("hurt", hurt); m.set_shader_parameter("fade", fade); if post.visible: pm.set_shader_parameter("glare", gl); pm.set_shader_parameter("hf", s.y / s.x)
	_dyn(dt)

func _menu_cam() -> void:
	var h := hero.global_position; var p := h + Vector3(1.75 + sin(mt * .13) * .12, 1.34 + sin(mt * .21) * .03, 2.05 + cos(mt * .11) * .1); mcam.global_position = p; mcam.look_at(h + Vector3(-1.05, 1.30, -.55)); mcam.rotation.z += sin(mt * .17) * .006

## Dinamik ayırdetmə: orta kadr vaxtı hədəfdən uzundursa 3D ölçüsünü azaldır.
func _dyn(dt: float) -> void:
	_ft += dt; _fn += 1; _cool -= dt; if _ft < .75: return
	var f := _fn / _ft; _ft = 0; _fn = 0; if _cool > 0 or not Cfg.d.dyn_res or not OS.has_feature("mobile") or get_tree().paused: return
	var v := Cfg.p(); var vp := get_viewport(); var s := vp.scaling_3d_scale
	if f < v.fps * .86: s = maxf(v.scale * .62, s - .07); _cool = 1.5
	elif f > v.fps * .96 and s < v.scale: s = minf(v.scale, s + .04); _cool = 4.0
	if s != vp.scaling_3d_scale: vp.scaling_3d_scale = s
