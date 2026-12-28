extends Node3D
## Oyunun idarəsi: menyu → qaçış → yıxılma → davam / oyun sonu.
enum S { MENU, INTRO, RUN, DOWN, OVER, MEET }
const CONT_COST := 100
const VILLAGE := 1500.0     # kənd səviyyəsinin uzunluğu: sonra yol Bakıya çıxır
const PRIZE := 500          # hər dəfə 28 Malla çatmağın mükafatı, ₼
var state := S.MENU
var stage := 1              # 1 kənd, 2 Bakıya qaçış, 3 Bulvar
var village_end := true     # sınaqlar üçün: false olsa kənd bitmir
var part := 0               # şəhərdə hansı hissədəyik
var cp_m := 0.0             # yoxlama nöqtəsi: axırıncı çatılan hissənin başı
var cp_score := 0.0
var player: Player
var world: World
var spawn: Spawner
var hud: Hud
var cam: Camera3D
var fill: OmniLight3D
var dist := 0.0
var score := 0.0
var coins := 0
var hearts := 3
var speed := 0.0
var t := 0.0
var magnet := 0.0
var tea := 0.0
var dbl := 0.0
var skate := 0.0          # minikdə (skeyt, skuter, velosiped) qalan vaxt
const SKATE := 12.0
var over_h := 0.0         # üstündən baxmaq üçün kameranın qalxdığı hündürlük
var rain_at := 420.0
var rain_end := 0.0
var touch0 := Vector2.ZERO
var touching := false
var swipe_i := -1          # hansı barmaq sürüşdürür; başqa barmaq Stunt düyməsində ola bilər
var stunt: Stunt           # velosipeddə tarazlıq, skuterdə fəndlər
var shake := 0.0
var combo := 0
var best_said := false
var level := 0 # hər 250 m-dən bir çətinlik pilləsi
var reply_t := 0.0 # ağsaqqalların cavabına qalan vaxt
var q_now := 1
var fps_t := 0.0
var fps_low := 0.0
var bot := false
var menu_t := 0.0
var rising := false
var cam_side := 1.0
var cam_front := false
var dressing := false
var turn := 0.0        # geyim ekranında barmaqla döndərmə
var bride: Bride
var blur_k := 0.0
var fx: Fx
var canli: Canli       # ot, gül, quşlar, gəzişənlər, işıq hüzmələri
var guard: Guard
var post: CanvasLayer  # görüntünü itiləşdirən son keçid

func _ready() -> void:
	randomize(); get_tree().auto_accept_quit = false
	if Boot.on(): set_process(false); var b := Boot.new(); b.main = self; add_child(b); b.run()
	else: build()

func build() -> void:
	Boot.mark("kənd"); world = World.new(); add_child(world); Boot.mark("Miriş"); player = Player.new(); add_child(player); Boot.mark("maneələr"); spawn = Spawner.new(); add_child(spawn); spawn.prewarm(); Boot.mark("kamera, gəlin")
	cam = Camera3D.new(); cam.far = 420.0; cam.near = 0.15; cam.fov = 66.0; add_child(cam); cam.current = true
	add_child(player.dress); bride = Bride.new(); add_child(bride); bride.setup(self)
	post = CanvasLayer.new(); post.layer = -1; add_child(post); var pr := ColorRect.new(); pr.set_anchors_preset(Control.PRESET_FULL_RECT); pr.mouse_filter = Control.MOUSE_FILTER_IGNORE; pr.material = Mats.sh("post"); post.add_child(pr); fx = Fx.new(); add_child(fx); fx.setup(world, cam, pr.material); canli = Canli.new(); add_child(canli); canli.setup(world, fx); guard = Guard.new(); guard.main = self; add_child(guard)
	Boot.mark("düymələr"); hud = Hud.new(); hud.main = self; add_child(hud); stunt = Stunt.new(); stunt.main = self; hud.game.add_child(stunt)
	contact = Contact.new(); add_child(contact); bot = "--bot" in OS.get_cmdline_user_args(); Boot.mark("keyfiyyət"); apply_quality(); Boot.mark("menyu qurulur"); to_menu()
	if Demo.on() and not bot: hud.show_spots()

func pick_quality() -> void: Save.safe = 0; Save.store(); apply_quality(); guard.watch() # əl ilə seçiləndə effektlər yenidən sınanır
func apply_quality() -> void:
	q_now = Save.quality if Save.quality >= 0 else (1 if OS.has_feature("mobile") or OS.has_feature("web") else 2)
	_set_q(q_now)
func _set_q(q: int) -> void:
	q_now = q; world.quality(q); fx.quality(q); canli.quality(q); var v := get_viewport(); v.scaling_3d_scale = [0.72, 1.0, 1.0, 1.25][q]; post.visible = q > 0; v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X, Viewport.MSAA_4X][q]; v.mesh_lod_threshold = [4.0, 2.0, 1.2, 0.7][q]; guard.apply()

func to_menu() -> void:
	get_tree().paused = false; state = S.MENU; stage = 1; player.visible = true; spawn.reset(); player.reset(); world.reset(); speed = 0.0; player.speed = 0.0; menu_t = 0.0; bride.begin(false)
	player.anim("Idle", 0.0); dress_room(false); hud.show_menu(); Sfx.duck = 1.0

func dress_room(on: bool) -> void: # geyim otağı: hava və vaxt müvəqqəti aydın gündüz olur
	dressing = on; player.dress.visible = on; turn = -0.35; menu_t = 0.0; player.dress.wear(Save.worn)
	if not on: apply_weather(); return
	world.tod = 0.1; world.set_weather(World.CLEAR, true); world.light(0.0, cam.position, true); player.anim("Idle", 0.2); player.face(0, 0.0)

var spot := -1            # demoda seçilmiş yer: “Yenidən başla” ora qaytarır
func jump(i: int) -> void:
	if Demo.SPOTS[i][1] < 0: Demo.quests(); hud.show_quests(); return
	if Demo.SPOTS[i][1] == 0: hud.show_dress(); player.anim("Laugh", 0.2); player.face(2, 5.0); return
	start_game(Demo.SPOTS[i][1], Demo.SPOTS[i][2]); spot = i
	if Demo.SPOTS[i].size() > 3 and Demo.SPOTS[i][3] == "skeyt": spawn.bag = ["beam", "low", "traktor", "wash", "cow", "low", "cart", "beam", "skeyt"]
	elif Demo.SPOTS[i].size() > 3 and Demo.SPOTS[i][3] == "fend": spawn.town = true; spawn.item_in = 700.0; spawn.bag = ["low2", "kafe", "samokat", "low", "kafe", "low", "skuter", "low2", "kafe2", "ped", "low2", "samokat", "kafe", "low", "minik_velo"]
	elif Demo.SPOTS[i].size() > 3 and Demo.SPOTS[i][3] == "minik": spawn.town = true; spawn.item_in = 420.0; spawn.bag = ["low2", "kafe", "low3", "kafe2", "minik_velo", "qatar", "kafe", "hang", "skeyt", "low2", "samokat", "hang", "skuter"]
	elif Demo.SPOTS[i].size() > 3: spawn.bag = [Demo.SPOTS[i][3], "low", Demo.SPOTS[i][3]]
var clean := 0.0          # axırıncı yıxılmadan bəri qaçılan yol, m
var qscore := 0.0         # yoxlama nöqtəsindən verilən xal tapşırığa sayılmır
func restart() -> void: jump(spot) if spot >= 0 else start_game()

func start_game(st := -1, from := 0.0, sc := 0.0) -> void: # st: səviyyə (-1 – indiki), from: şəhərdə başlanğıc metr
	spot = -1; clean = 0.0; qscore = sc; Quest.roll(); Boot.mark("qaçış"); Boot.settle(8.0)
	if st > 0: home = st
	stage = home; stunt.clear(); lap = 0; odo = 0.0; said = 0; Sfx.duck = 1.0
	Sfx.start_beds(); spawn.reset(); player.reset(); player.visible = true; world.reset(from if stage >= 2 else -1.0, stage == 3); ending = false; dist = from; score = sc; part = Route.part(from); cp_m = from; cp_score = sc
	if stage == 2: spawn.prewarm_town(true)
	elif stage == 3: spawn.prewarm_bulvar(true)
	coins = 0; hearts = 3; magnet = 0.0; tea = 0.0; dbl = 0.0; skate = 0.0; over_h = 0.0; combo = 0; best_said = false; level = int(dist / 250.0); reply_t = 0.0
	bride.begin(); bride.next = (floorf(dist / Bride.EVERY) + 1.0) * Bride.EVERY; guard.watch(); apply_weather(); state = S.INTRO; t = 0.0; player.anim("Walk", 0.2, 1.3); player.face(2, 1.3); Sfx.play("m_ey", -2.0); hud.show_game(); Save.runs += 1
	if stage >= 2: hud.pop(Route.names()[part], Color("ffe9b0"), true)

func resume_run() -> void:
	state = S.RUN; player.invul = 2.6; player.start_run()

func do_continue() -> void:
	if Save.coins < CONT_COST: return
	Save.coins -= CONT_COST; Save.store(); hearts = 2; hud.show_game(); state = S.DOWN; t = 2.3; rising = false; Sfx.duck = 1.0; _clear_near()

func _enter_city() -> void: # kənd bitdi: 2-ci səviyyə eyni qaçışın davamıdır
	Save.coins += coins + 100; coins = 0; _keep(); Save.store()
	Quest.add("city"); odo += dist; stage = 2; dist = world.route(player.position.z); odo -= dist; hearts = 3; part = 0; cp_m = 0.0; cp_score = score; level = 0; bride.next = Bride.EVERY
	rain_at = dist + randf_range(380.0, 620.0); rain_end = 160.0 if rain_end > 0.0 else 0.0; hud.show_route(true); hud.pop("Kənd arxada qaldı! +100 ₼", Color("ffd94a")); hud.pop("2-ci səviyyə: Bakı!", Color("8ad0ff"), true); Sfx.play("record", -5.0)

func _city_run() -> void: # hissələr, yoxlama nöqtəsi, sonda 28 Mall
	dist = maxf(dist, world.route(player.position.z)); var p := Route.part(dist)
	if p > part: part = p; cp_m = p * Route.PART; cp_score = score; hud.pop(Route.names()[p], Color("ffe9b0"), true); hud.pop("Sürət artır!", Color("ffb14a"))
	if Route.bul:
		if dist >= Route.BUL_LEN - 24.0 and not ending: _bulvar_end()
	elif dist >= Route.LEN - 10.0: _meet_begin()

## 3-cü səviyyə: 28 Malldakı görüşdən sonra Dənizkənarı Bulvar; sonunda yol yumşaq qaralıb kənddən təzədən başlayır.
const BUL_PRIZE := 300
var ending := false       # bulvarın sonu: ekran qaralır, heç nə toxunmur
func _to_bulvar() -> void: # ekran qaranlıqdadır
	if state != S.MEET: return
	_fresh_road(3); spawn.prewarm_bulvar(true)
	if Save.time_mode == 0: world.tod = Route.tod(0.0)
	hud.show_route(true); hud.pop("3-cü səviyyə: Bulvar!", Color("8ad0ff"), true)

func _bulvar_end() -> void:
	ending = true; stunt.stop(); player.invul = 9.0; Save.coins += coins + BUL_PRIZE; coins = 0; _keep(); Save.store(); hud.pop("+%d ₼" % BUL_PRIZE, Color("ffd94a")); Sfx.play("record", -5.0); hud.cover(_next_lap)

func _fresh_road(st: int) -> void: # yeni yol: xal, can və ümumi məsafə davam edir
	odo += dist; stage = st; dist = 0.0; part = 0; level = 0; cp_m = 0.0; cp_score = score; reply_t = 0.0; ending = false; Sfx.duck = 1.0; hud.end_talk()
	spawn.reset(); player.reset(); world.reset(0.0 if st == 3 else -1.0, st == 3); bride.begin(); tea = 0.0; skate = 0.0; over_h = 0.0; magnet = 0.0; dbl = 0.0; rain_end = 0.0; rain_at = randf_range(380.0, 620.0)
	state = S.INTRO; t = 0.0; player.anim("Walk", 0.0, 1.3); player.rotation.y = 0.0; cam_front = false; cam.position = Vector3(0, 2.8, 5.4); cam.look_at(Vector3(0, 1.45, -5.5))

## Finiş yoxdur: 28 Mall-ın qabağında Miriş ağsaqqalla üz-üzə görüşüb danışır, sonra yol kənddən yenidən başlayır.
const MALL := 3022.0 # 28 Mall fasadının yeri (Route.MARKS)
const STOP := 3011.4 # Mirişin dayandığı metr; ağsaqqal bundan 1,25 m qabaqda durur (World.HOST)
const LAP_M := 2200.0 # hər dövrə kəndin çətinliyini bu qədər metr irəli çəkir
var lap := 0             # neçə dövrə tamamlanıb
var odo := 0.0           # əvvəlki hissələrdə qaçılan yol, m
var home := 1            # qaçış hansı səviyyədən başlayıb: rekord ora yazılır
var said := 0            # söhbətin neçə sözü deyilib
const LAPSE := 7.4       # söhbətin uzunluğu, san
## vaxt, səs, danışan, yazı, hərəkət, səsin uzunluğu (sahibin göndərdiyi yazı: a_* ağsaqqal, m_* Miriş)
const TALK := [[0.9, "m_dede", "Miriş", "Mənəm e, ay dədə, Miriş!", "Mine", 2.3], [3.45, "a_boyuk", "Ağsaqqal", "Nə böyük oğlan olmusan!", "Grown", 3.1], [6.55, "m_he", "", "", "Laugh", 0.5]]
func total() -> int: return int(odo + dist)

func _meet_begin() -> void:
	state = S.MEET; stunt.stop(); t = 0.0; tea = 0.0; skate = 0.0; player.skate(false); player.aura.visible = false; player.invul = 0.0; player.model.visible = true; player.lane = 1; said = 0; reply_t = 0.0

func _doors(dt: float, open: bool) -> void: # mağazanın sürüşən qapısı
	if not world.marks.has("y_mall"): return
	var a: Node3D = world.marks["y_mall"].get_node("qapi0"); var b: Node3D = world.marks["y_mall"].get_node("qapi1"); var x := move_toward(b.position.x, 3.05 if open else 1.0, dt * 3.2); b.position.x = x; a.position.x = -x

func _meet(dt: float) -> void:
	var rest := STOP - world.route(player.position.z); _doors(dt, true)
	if rest > 0.05: # ağsaqqala yaxınlaşır
		speed = minf(speed, sqrt(24.0 * rest) + 0.4); player.speed = speed; player.position.z -= minf(speed * dt, rest); player.tick(dt); spawn.tick(dt, player, false); t = 0.0
	elif speed > 0.0: speed = 0.0; player.invul = 0.0; player.model.visible = true; player.speed = 0.0; t = 0.0; player.anim("Idle", 0.25); player.position.y = 0.0; _reward(); _look()
	else: _talk()
	if world.route(bride.position.z) < STOP - 6.4 and rest > 0.05: bride.tick(dt, true)
	else: bride.left(dt)

func _look() -> void: # ağsaqqal əlini gözünün üstünə qoyub gələnə baxır
	if world.host: world.host.act("Ask")

func _talk() -> void:
	if said > TALK.size(): return
	if said < TALK.size() and t >= TALK[said][0]:
		var q: Array = TALK[said]; said += 1; Sfx.duck = 0.45; Sfx.play(q[1], 3.0); hud.talk(q[2], q[3])
		if q[1].begins_with("m_"): player.anim(q[4], 0.2, 1.0 if q[4] == "Mine" else 0.8)
		elif world.host: world.host.act(q[4])
	var now: Array = TALK[maxi(said - 1, 0)] # Miriş danışanda ağzı tərpənir
	if said > 0 and now[1].begins_with("m_") and t < now[0] + now[5]: player.face(2 if int(t * 7.0) % 2 == 0 else 0, 0.3)
	if t > LAPSE: end_talk()

func end_talk() -> void: # söhbət bitdi və ya “Keç” basıldı
	if state != S.MEET or speed > 0.0 or said > TALK.size(): return
	said = TALK.size() + 1; hud.cover(_to_bulvar)

func _reward() -> void: # hər çatanda: pul; birinci dəfə həm də şəhər geyimi
	Quest.add("mall"); Save.coins += coins + PRIZE; coins = 0; _keep(); hud.pop("+%d ₼" % PRIZE, Color("ffd94a")); var fresh := Save.give(Dress.JACKET, 5); fresh = Save.give(Dress.HAT, 5) or fresh
	if fresh: hud.pop("Hədiyyə: şəhər geyimi!", Color("9be67a"))
	Save.store(); hud.refresh(total(), Save.coins, hearts, int(score), 0.0, 0.0, 0.0)

func _keep() -> void: # rekordu yaddaşa yaz
	if home == 3: Save.record3 = maxi(Save.record3, int(score)); Save.record3_m = maxi(Save.record3_m, total())
	elif home == 2: Save.record2 = maxi(Save.record2, int(score)); Save.record2_m = maxi(Save.record2_m, total())
	else: Save.record = maxi(Save.record, int(score)); Save.record_m = maxi(Save.record_m, total())

func _next_lap() -> void: # ekran qaranlıqdadır: yol kənddən yenidən başlayır, xal, can və yol davam edir
	if not ending: return
	lap += 1; _fresh_road(1)
	if Save.time_mode == 0: world.tod = 0.92 # səhər açılır
	hud.show_route(false); hud.pop("%d-ci dövrə!" % (lap + 1) if not (lap + 1) % 10 in [3, 4, 6, 9, 0] else "Dövrə %d!" % (lap + 1), Color("8ad0ff"), true)

func from_checkpoint() -> void:
	var h := home; var l := lap; var o := odo; start_game(stage, cp_m, cp_score); home = h; lap = l; odo = o

const SALAM_GAP := [15.0, 34.0] # iki salam arası, san; növbəti ağsaqqallara çatmaqla birlikdə 15–40
var salam_t := 0.0 # yeni oyun başlayanda sıfırlanmır: tez-tez yıxılanda da söz təkrarlanmasın
func _salam() -> void: # ağsaqqalların yanına çatanda Miriş salam verir, onlar da əl eləyir
	for e in world.elders:
		if not e.is_inside_tree(): continue
		var d := player.position.z - e.global_position.z
		if e.visible and not e.said and d > 1.0 and d < speed * 2.1 + 3.0:
			e.said = true; e.salute(0.1) # əl həmişə eləyirlər, söz isə fasilə ilə deyilir
			if salam_t > 0.0: continue
			salam_t = randf_range(SALAM_GAP[0], SALAM_GAP[1]); Quest.add("salam"); reply_t = 1.05; Sfx.play("m_salam", 3.0); player.face(2, 1.4); hud.pop("Salam! Sağ ol!", Color("ffe9b0"))

func _reply(dt: float) -> void: # salamdan sonra ağsaqqallar cavab verir
	if reply_t <= 0.0: return
	if state in [S.MENU, S.OVER]: reply_t = 0.0; return
	reply_t -= dt
	if reply_t <= 0.0: Sfx.play("a_xeyir", 3.0); hud.pop("Xeyir ola, ay Miriş?", Color("bfe8ff"))

func _clear_near() -> void:
	for o in spawn.live.duplicate():
		if o.group in ["solid", "animal"] and player.position.z - o.pos.z < 24.0: spawn.remove(o)

func toggle_pause() -> void:
	if state in [S.RUN, S.DOWN, S.INTRO, S.MEET]: stunt.release(stunt.finger); stunt.hold = false; get_tree().paused = not get_tree().paused; hud.show_pause(get_tree().paused); Sfx.duck = 0.4 if get_tree().paused else 1.0

func _notification(w: int) -> void:
	if w == NOTIFICATION_APPLICATION_PAUSED or w == NOTIFICATION_APPLICATION_FOCUS_OUT:
		if hud and not get_tree().paused and state in [S.RUN, S.DOWN, S.INTRO, S.MEET] and not bot: toggle_pause()
		Save.store(); Boot.clear() # arxa planda bağlanmaq qəza sayılmır
	elif w == NOTIFICATION_WM_GO_BACK_REQUEST:
		if hud == null: return
		if state == S.OVER and is_instance_valid(hud.panel) and hud.panel.has_meta("over"): to_menu(); return
		if hud.close_panel(): return
		if state == S.MENU: Save.store(); get_tree().quit()
		elif state == S.OVER: to_menu()
		else: toggle_pause()
	elif w == NOTIFICATION_WM_CLOSE_REQUEST: Save.store(); get_tree().quit()

func _unhandled_input(e: InputEvent) -> void:
	if hud == null: return
	if e is InputEventScreenTouch and not e.pressed:
		stunt.release(e.index)
		if e.index == swipe_i: touching = false; swipe_i = -1
	elif e is InputEventKey and e.keycode == KEY_E and not e.pressed: stunt.hold = false
	if state != S.RUN and state != S.INTRO: return
	if e is InputEventScreenTouch and e.pressed:
		if not stunt.press(e.index, e.position): swipe_i = e.index; touching = true; touch0 = e.position
	elif e is InputEventScreenDrag and touching and e.index == swipe_i:
		var d: Vector2 = e.position - touch0
		if d.length() > 42.0: touching = false; _swipe(d)
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_LEFT, KEY_A: player.shift(-1)
			KEY_RIGHT, KEY_D: player.shift(1)
			KEY_UP, KEY_W, KEY_SPACE: player.jump()
			KEY_DOWN, KEY_S: player.slide()
			KEY_1, KEY_2, KEY_3: stunt.trick(e.keycode - KEY_1)
			KEY_E: if stunt.mode() == 2: stunt.lift()
			KEY_ESCAPE, KEY_P: toggle_pause()

func _swipe(d: Vector2) -> void:
	if state != S.RUN: return
	if absf(d.x) > absf(d.y): player.shift(1 if d.x > 0.0 else -1)
	elif d.y < 0.0: player.jump()
	else: player.slide()

func _process(dt: float) -> void:
	dt = minf(dt, 0.05); t += dt
	match state:
		S.MENU:
			menu_t += dt
			if menu_t > 6.0: menu_t = 0.0; var laugh := randf() < 0.6; player.anim("Laugh" if laugh else "Angry", 0.3); player.face(2 if laugh else 1, 3.2); get_tree().create_timer(3.4).timeout.connect(func() -> void: if state == S.MENU: player.anim("Idle", 0.4))
			player.position.y = 0.0
		S.INTRO:
			speed = 1.8; player.position.z -= speed * dt; player.speed = speed
			if t > 1.0: state = S.RUN; speed = 8.0; player.speed = speed; player.start_run(); hud.hint(); hud.pop("Gəlin qovur! Qaç, Miriş!", Color("ffd0dc"))
		S.RUN: _run(dt)
		S.DOWN:
			speed = move_toward(speed, 0.0, dt * 26.0); player.position.z -= speed * dt; player.speed = speed; player.tick(dt); spawn.tick(dt, player, false)
			if t > 2.3 and hearts > 0:
				if not rising: rising = true; player.get_up(); Sfx.play("m_angry", -1.0)
				if t > 3.15: resume_run()
		S.OVER: spawn.tick(dt, player, false)
		S.MEET: _meet(dt)
	if state != S.MENU and state != S.MEET: bride.tick(dt, state in [S.RUN, S.INTRO])
	salam_t = maxf(0.0, salam_t - dt)
	if state == S.RUN: _salam()
	_reply(dt); Sfx.motor = spawn.engine(player.position.z) if state in [S.RUN, S.DOWN] else 0.0; Sfx.roll = clampf(speed / 20.0, 0.3, 1.0) if player.skating and not player.air and state == S.RUN else 0.0
	player.asphalt = world.city(player.position.z); _glance(dt); contact.tick(self)
	world.tick(dt, player.position.z, maxf(speed, 0.0)); _camera(dt); _blur(); _weather(dt); world.light(dt, cam.position, state == S.MENU); fx.tick(dt, dressing); canli.tick(dt, player.position.z, dressing); _perf(dt)
	if dressing: world.sun.light_energy *= 0.80

static func cruise(m: float) -> float: return 9.0 + 14.0 * (1.0 - exp(-m / 1100.0)) # getdikcə sürətlənir: 9 -> 23 m/s

func _run(dt: float) -> void:
	var target := (Route.cruise(dist) if stage >= 2 else cruise(dist + lap * LAP_M)) + minf(lap, 5.0) * 0.6 + (4.0 if tea > 0.0 else 0.0) + (2.5 if scooter() else 0.0); speed = move_toward(speed, target, dt * 4.0); player.speed = speed
	var dz := speed * dt; player.position.z -= dz; dist += dz; score += dz * (2.0 if dbl > 0.0 else 1.0) * (2.0 if scooter() else 1.0); clean += dz
	Quest.add("dist", dz); Quest.add("clean", clean); Quest.add("score", score - qscore)
	magnet = maxf(0.0, magnet - dt); dbl = maxf(0.0, dbl - dt)
	if tea > 0.0:
		tea = maxf(0.0, tea - dt); player.invul = maxf(player.invul, 0.6 if tea > 0.0 else 1.5)
	player.aura.visible = tea > 0.0
	if bot: _bot()
	_skate(dt)
	player.tick(dt); spawn.generate(player.position.z, speed, dist + lap * LAP_M); spawn.tick(dt, player, magnet > 0.0); _collide()
	if state == S.RUN: stunt.tick(dt)
	else: stunt.stop()
	if stage >= 2 and state == S.RUN: _city_run()
	elif stage == 1 and village_end:
		if dist > VILLAGE - 400.0: spawn.prewarm_town()
		if dist > VILLAGE - 160.0: world.turn()
		if player.position.z < world.gate: _enter_city()
	hud.refresh(total(), Save.coins + coins, hearts, int(score), magnet, tea, dbl, skate); _quest_done()
	if int(dist / 250.0) > level:
		level = int(dist / 250.0)
		if level % 2 == 1 and stage == 1: hud.pop(["Sürət artır!", "Daha sürətli!", "Qaç, Miriş, qaç!"][level % 3], Color("ffb14a"), true)
	if not best_said and record() > 0 and int(score) > record(): best_said = true; hud.pop("YENİ REKORD!", Color("ffd94a"), true); Sfx.play("record", -3.0); Sfx.play("m_wow"); player.face(2, 2.0)

func record() -> int: return Save.record3 if home == 3 else Save.record2 if home == 2 else Save.record
func scooter() -> bool: return skate > 0.0 and player.ride == Ride.SKUTER
func lies() -> bool: return skate > 0.0 and player.ride == Ride.SKEYT # yalnız skeytdə uzanıb altından keçir

func _collide() -> void:
	var p := player.position; var y1 := p.y + player.height()
	for o in spawn.live.duplicate():
		if o.done: continue
		var dz: float = p.z - o.pos.z; var ay: float = o.pos.y
		if o.group == "coin" or o.group == "item":
			if absf(dz) < o.hz + 0.35 and absf(p.x - o.pos.x) < o.hx + 0.2 and (o.pull or (y1 > ay + o.y0 and p.y < ay + o.y1)): _collect(o)
			continue
		if o.has_meta("under"): # skeytdə uzanıb altından keçir
			if dz < -o.hz - 0.4:
				o.done = true; o.remove_meta("under"); score += 25.0; hud.pop("Altından keçdi! +25", Color("8ad0ff"))
				if o.hx > 2.0: Quest.add("slide")
			continue
		var ex := absf(p.x - o.pos.x); var ez: float = o.hz + 0.22 + speed * 0.012
		if absf(dz) < ez and ex < o.hx + 0.24 and y1 > ay + o.y0 and p.y + 0.12 < ay + o.y1: _hit(o, dz)
		elif dz < -0.2 and dz > -1.4 and not o.near and o.group in ["animal", "vehicle"] and ex < 1.5 and not (o.kind in ["toyuq", "xoruz", "it"]):
			o.near = true; Quest.add("near"); combo += 1; score += 15.0; hud.pop(["Az qaldı! +15", "Ucuz qurtardı! +15", "Afərin, Miriş! +15"].pick_random(), Color("9be86a"))
			if combo % 3 == 0: Sfx.play("m_hehe", -3.0); player.face(2, 1.2)
		elif dz < -0.2 and dz > -1.6 and not o.near and o.group == "solid" and ex < o.hx and player.invul <= 0.0 and (o.hx > 2.0 or o.y1 < 1.1): o.near = true; Quest.add("slide" if o.hx > 2.0 else "jump") # maneə keçildi

func _hit(o: Spawner.Obj, dz: float) -> void:
	if o.kind in ["toyuq", "xoruz"]:
		o.done = true; (o.node as Animal).struck(player.position.x); (o.node as Animal).vel.y = 3.0; Sfx.play("toyuq2"); hud.pop("Qa-qa-qa!", Color("ffe9b0")); shake = 0.15
		if not player.air and player.slide_t <= 0.0: player.anim("Hit", 0.05); player.ap.queue("Run")
		return
	if tea > 0.0 and o.group == "vehicle": o.done = true; (o.node as Vehicle).shove(player.position.x); shake = 0.2; score += 20.0; hud.pop("Çay gücü! +20", Color("ffb45a")); return
	if tea > 0.0: o.done = true; Sfx.play("bonk"); shake = 0.25; score += 20.0; hud.pop("Çay gücü! +20", Color("ffb45a")); _knock(o); return
	if player.invul > 0.0: return
	o.done = true; combo = 0
	var side: bool = player.lane != player.prev_lane and absf(player.position.x - (player.lane - 1) * Player.LANE) > 0.55 and absf(dz) < o.hz and o.hx < 2.0
	if side and not player.air:
		o.done = false; player.bounce_back(); player.invul = 0.9; Sfx.play("bonk"); Sfx.play("m_uf"); player.face(3, 1.0); shake = 0.3; score = maxf(0.0, score - 10.0); hud.pop("Ehtiyatlı ol!", Color("ffd0a0")); return
	if skate > 0.0: skate = 0.0; player.skate(false); hud.pop("Skeyt getdi! Aşağı sürüşdür – uzan" if under(o) and player.ride == Ride.SKEYT else Ride.NAME[player.ride] + " getdi!", Color("ffd0a0")) # miniklə birgə can da gedir
	_tumble()
	if o.group == "animal": (o.node as Animal).struck(player.position.x)
	elif o.group == "vehicle": (o.node as Vehicle).struck(player.position.x)
	else: _knock(o)

func _tumble() -> void: # yıxıldı: can gedir
	hearts -= 1; clean = 0.0; shake = 0.6; Sfx.play("crash", -4.0); get_tree().create_timer(0.18, false).timeout.connect(_cry); Sfx.play("stars", -9.0); player.fall(); speed = -3.0; state = S.DOWN; t = 0.0; rising = false; cam_side = 1.0; stunt.stop()
	hud.refresh(total(), Save.coins + coins, hearts, int(score), magnet, 0.0, dbl); hud.pop("Ay Allah!", Color("ff8a6a"), true)
	if hearts <= 0: get_tree().create_timer(2.4, false).timeout.connect(_game_over)

## Skeyt: oyunçu aşağı sürüşdürəndə Miriş taxtaya uzanır və hündür şeylərin altından keçir. Özü heç nə etmir: vaxtında uzanmasa yıxılır, skeyt də, can da gedir.
const TALL := ["o_cart", "inek", "dana", "at", "essek", "v_kafe", "v_dondurma"]
static func under(o: Spawner.Obj) -> bool: # uzananda altından keçmək olur
	if o.group == "vehicle": return not (o.node as Vehicle).light()
	return o.group == "solid" and o.y0 > 0.5 or o.kind in TALL

func _skate(dt: float) -> void:
	var high := 0.0; player.pinned = false
	if skate > 0.0:
		var p := player.position; var lying: bool = not player.air and player.slide_t > 0.08
		for o in spawn.live:
			if o.done or not under(o) or not lies(): continue
			var vz := 0.0
			if o.group == "animal": vz = (o.node as Animal).vel.z
			elif o.group == "vehicle": vz = (o.node as Vehicle).vel.z
			var d := p.z - o.pos.z; var tt := (d - o.hz) / maxf(1.0, speed + vz) # neçə saniyəyə çatır; mənfi: altındadır
			if d < -o.hz - 0.45 or absf(p.x - o.pos.x) > o.hx + 0.35: continue
			if o.y1 > 1.5 and o.hx < 2.0 and tt < 0.75: high = maxf(high, o.y1 + 0.75) # kamera maşının içindən keçməsin
			if lying and tt < 0.10: o.set_meta("under", true)
			if o.has_meta("under"): player.pinned = true; player.slide_t = maxf(player.slide_t, 0.22) # altından çıxana qədər qalxmır
		skate = maxf(0.05 if player.air or player.slide_t > 0.0 else 0.0, skate - (0.0 if stunt.on else dt))
		if skate <= 0.0: player.skate(false); player.invul = maxf(player.invul, 1.5); hud.pop(Ride.NAME[player.ride] + " getdi!", Color("ffe9b0"))
	over_h = move_toward(over_h, maxf(0.0, high - 2.75), dt * (4.5 if high > 2.75 else 2.5))

func flip() -> void: # önü çox qaldırdı: arxası üstə yıxılır; velosiped də, can da gedir
	skate = 0.0; player.skate(false); hud.pop("Çox qaldırdın! Velosiped getdi", Color("ffd0a0")); _tumble()

func gift(n: int, txt: String, big: bool) -> void: # fəndin mükafatı
	coins += n; score += n * 0.5; hud.pop(txt, Color("ffd94a"), big); Sfx.play("record" if big else "power", -4.0); player.face(2, 2.0)
	if big: Sfx.play("m_wow")

func bouquet_hit() -> void: # gül buketi dəydi: can getmir, Miriş büdrəyir, gəlin yaxınlaşır
	if state != S.RUN: return
	if tea > 0.0: score += 20.0; hud.pop("Çay gücü! +20", Color("ffb45a")); return
	if skate > 0.0: score += 20.0; hud.pop(Ride.NAME[player.ride] + "! Buket çatmadı +20", Color("8ad0ff")); return
	speed *= 0.5; player.invul = maxf(player.invul, 1.3); combo = 0; shake = 0.3; Sfx.play("bonk", -5.0); player.face(3, 1.3); bride.near_t = 6.0; hud.pop("Gül buketi dəydi!", Color("ff9db4"))
	if not player.air and player.slide_t <= 0.0: player.anim("Hit", 0.05); player.ap.queue("Run")

func _quest_done() -> void: # tapşırıq bitən an xəbər verir; mükafat “Tapşırıqlar”da alınır
	while not Quest.fresh.is_empty(): Quest.fresh.pop_front(); hud.pop("Tapşırıq tamam!", Color("9be67a"), true); Sfx.play("record", -6.0)

func bouquet_dodged() -> void: Quest.add("bouquet"); score += 50.0; hud.pop("Buketdən yayındın! +50", Color("9be86a"))

func _cry() -> void: # yıxılanda "Ay Allah"; sahibin səsi
	Sfx.play("m_allah", 3.0)

func _knock(o: Spawner.Obj) -> void:
	if o.hx > 2.0: return
	var tw := create_tween().set_parallel(); tw.tween_property(o.node, "position", o.node.position + Vector3([-2.5, 2.5].pick_random(), 2.2, -3.0), 0.5); tw.tween_property(o.node, "rotation", Vector3(2.0, 1.0, 1.5), 0.5); tw.chain().tween_callback(func() -> void: o.node.visible = false)

func _collect(o: Spawner.Obj) -> void:
	o.done = true; var m := 2 if dbl > 0.0 else 1; var c0 := coins
	match o.kind:
		"i_coin": coins += m; score += 10.0 * m; Sfx.play("coin", -9.0, 1.0 + 0.03 * (coins % 8))
		"i_nar": coins += 25 * m; score += 100.0; hud.pop("Nar! +%d ₼" % (25 * m), Color("ff7a7a")); Sfx.play("power", -4.0)
		"i_magnet": magnet = 10.0; hud.pop("Maqnit!", Color("8ad0ff")); Sfx.play("power", -4.0)
		"i_tea": tea = 6.0; hud.pop("Armudu çay! Güc gəldi!", Color("ffb45a"), true); Sfx.play("power", -2.0); Sfx.play("m_wow"); player.face(2, 2.0)
		"i_skeyt", "i_skuter", "i_velo": var rk := Ride.ITEM.find(o.kind); skate = SKATE; player.skate(true, rk); stunt.mount(); hud.pop(Ride.TIP[rk], Color("8ad0ff")); Sfx.play("power", -2.0); player.face(2, 2.0)
		"i_double": dbl = 12.0; hud.pop("2× xal və pul!", Color("ffd94a")); Sfx.play("power", -4.0)
		"i_heart":
			if hearts < 3: hearts += 1; hud.pop("+1 can", Color("ff7a8a"))
			else: coins += 10; hud.pop("+10 ₼", Color("ffd94a"))
			Sfx.play("power", -4.0); Sfx.play("m_hehe", -3.0); player.face(2, 1.5)
	if coins > c0: Quest.add("coin", coins - c0)
	if o.group == "item": Quest.add("item")
	spawn.remove(o)

func _game_over() -> void:
	if state != S.DOWN or hearts > 0: return
	state = S.OVER; speed = 0.0; player.speed = 0.0; var nr := int(score) > record(); Save.coins += coins; var got := coins; coins = 0
	_keep(); Save.store(); Sfx.duck = 0.5; Sfx.play("record" if nr else "over", -4.0); hud.show_over(int(score), total(), got, nr)
	if bot: get_tree().create_timer(3.0).timeout.connect(start_game)

var contact: Contact
var look_t := 6.0
func _glance(dt: float) -> void: # Miriş qaçanda hərdən çiyni üstündən gəlinə baxır, menyuda ətrafa göz gəzdirir
	look_t -= dt; var h := player.look
	if state == S.RUN and not player.air and player.slide_t <= 0.0:
		if look_t <= 0.0: look_t = randf_range(6.0, 11.0) if h.yaw != 0.0 else 0.75; h.yaw = 0.0 if h.yaw != 0.0 else (-1.15 if bride.position.x > player.position.x else 1.15)
	elif state == S.MENU and not dressing:
		if look_t <= 0.0: look_t = randf_range(1.6, 3.8); h.yaw = [0.0, 0.0, 0.45, -0.45, 0.25].pick_random(); h.pitch = randf_range(-0.06, 0.10)
	else: h.yaw = 0.0; h.pitch = 0.0

func _blur() -> void: # hərəkət bulanıqlığı: yalnız qaçanda, sürətə görə
	if not post.visible: return
	var m: ShaderMaterial = (post.get_child(0) as ColorRect).material; var k := clampf((speed - 7.0) / 13.0, 0.0, 1.0) * 0.75 + (0.25 if tea > 0.0 else 0.0) if Save.blur and state == S.RUN and not cam_front else 0.0
	blur_k = move_toward(blur_k, k, get_process_delta_time() * 2.0) if k > 0.0 else 0.0; m.set_shader_parameter("blur", blur_k)
	if blur_k <= 0.0: return
	m.set_shader_parameter("ctr", _uv(cam.position + Vector3(0, -1.0, -60.0))); m.set_shader_parameter("hero", _oval(player.position)); m.set_shader_parameter("bride", _oval(bride.position) if bride.visible and bride.position.z < cam.position.z - 0.8 else Vector4(-9, 0, 0.1, 0.1))
func _uv(p: Vector3) -> Vector2: return cam.unproject_position(p) / get_viewport().get_visible_rect().size
func _oval(p: Vector3) -> Vector4:
	var a := _uv(p + Vector3(0, 0.9, 0)); return Vector4(a.x, a.y, absf(_uv(p + Vector3(0.75, 0.9, 0)).x - a.x), absf(_uv(p + Vector3(0, 2.0, 0)).y - a.y))

func _camera(dt: float) -> void:
	var p := player.position
	if dressing: # Miriş yuxarı başlıqla aşağı panelin arasında tam görünür
		var H: float = hud.root.size.y; var top := 150.0 / H; var low := 1.0 - 505.0 / H; var hh := 2.02 / (low - top); cam.fov = 26.0; cam.position = Vector3(0, hh * (low - 0.5) - 0.03, -hh * 0.5 / tan(deg_to_rad(13.0))); cam.rotation = Vector3(0, PI, 0); player.rotation.y = turn; return
	if state == S.MENU:
		var a := sin(Time.get_ticks_msec() * 0.00035) * 0.22; cam.position = p + Vector3(sin(a) * 3.3 + 0.1, 1.55, -cos(a) * 3.3); cam.look_at(p + Vector3(0, 1.22, 0)); cam.fov = 50.0; player.rotation.y = -a + 0.12; return
	if state == S.MEET: # əvvəl dalınca gedir, sonra Mirişlə ağsaqqalın yanında yanına keçir: ikisi üz-üzə görünür
		var zs := world.base - STOP; var near := clampf((14.0 - (p.z - zs)) / 12.0, 0.0, 1.0); near = near * near * (3.0 - 2.0 * near); var to := Vector3(0.0, 2.75, p.z + 4.5).lerp(Vector3(0.0, 2.2, p.z + 4.2), near); var aim := Vector3(0, 1.45, p.z - 5.5).lerp(Vector3(0, 1.35, zs - 1.0), near)
		if speed <= 0.0: # kamera yana keçir ki, hər ikisinin üzü görünsün
			var k := smoothstep(0.0, 1.3, t) if said == 0 or t < 1.3 else 1.0; to = Vector3(0.0, 2.2, p.z + 4.2).lerp(Vector3(2.75, 1.5, zs + 1.05), k) + Vector3(0.5 * sin(k * PI), 0, 0); aim = Vector3(0, 1.35, zs - 1.0).lerp(Vector3(0, 1.12, zs - 0.62), k); cam.position = to; cam.look_at(aim); cam.fov = lerpf(62.0, 56.0, k); player.rotation.y = lerp_angle(player.rotation.y, 0.0, minf(1.0, dt * 8.0)); return
		cam.position = Vector3(lerpf(cam.position.x, to.x, minf(1.0, dt * 6.0)), lerpf(cam.position.y, to.y, minf(1.0, dt * 6.0)), minf(to.z, lerpf(cam.position.z - speed * dt, to.z, minf(1.0, dt * 6.0))) if near < 1.0 else lerpf(cam.position.z, to.z, minf(1.0, dt * 4.0))); cam.look_at(aim); cam.fov = lerpf(cam.fov, 62.0, minf(1.0, dt * 2.0))
		player.rotation.y = lerp_angle(player.rotation.y, 0.0, minf(1.0, dt * 5.0)); return
	player.rotation.y = lerpf(player.rotation.y, 0.0, minf(1.0, dt * 6.0)); var back := 4.5 if state != S.OVER and state != S.DOWN else 4.4; var goal := Vector3(p.x * 0.74, 2.75 + p.y * 0.25, p.z + back + 1.5 * bride.near_k); goal.y += 0.30 * bride.near_k + over_h; goal.x += 0.9 * clampf(player.tilt / 0.7, 0.0, 1.0) # yandan baxanda qalxmış ön görünür
	if state == S.DOWN or state == S.OVER: goal = Vector3(p.x + 2.5 * cam_side, 1.7, p.z - 2.3) if t > 0.45 or state == S.OVER else goal
	var front := (state == S.DOWN and t > 0.45) or state == S.OVER
	if front != cam_front: # kino kəsimi: kamera Mirişin içindən keçməsin
		cam_front = front; cam.position = goal; cam.look_at(p + Vector3(0, 0.7, 0) if front else Vector3(p.x * 0.58, 1.45, p.z - 5.5))
	var k := minf(1.0, dt * 5.0)
	if state == S.INTRO: k = minf(1.0, dt * 4.5); 
	cam.position.x = lerpf(cam.position.x, goal.x, minf(1.0, dt * 8.0) if state == S.RUN else k); cam.position.y = lerpf(cam.position.y, goal.y, k)
	cam.position.z = goal.z if state == S.RUN and absf(cam.position.z - goal.z) < 0.4 else lerpf(cam.position.z, goal.z, minf(1.0, dt * (9.0 if state == S.RUN else 5.0))) - (speed * dt if state == S.RUN else 0.0)
	cam.fov = lerpf(cam.fov, 66.0 + (6.0 if tea > 0.0 else 0.0) + speed * 0.25, minf(1.0, dt * 3.0)); shake = maxf(0.0, shake - dt * 1.6); var sh := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * shake * 0.14
	var look := Vector3(p.x * 0.58, 1.45, p.z - 5.5) if state in [S.RUN, S.INTRO] else p + Vector3(0, 0.7, 0)
	if state in [S.RUN, S.INTRO]: cam.look_at(look + sh)
	else: var tr := cam.global_transform.looking_at(look + sh); cam.global_transform.basis = Basis(cam.global_transform.basis.get_rotation_quaternion().slerp(tr.basis.get_rotation_quaternion(), minf(1.0, dt * 9.0)))

const TOD := [0.05, 0.1, 0.66, 0.45] # Save.time_mode üzrə günün vaxtı
func _weather(dt: float) -> void:
	if Save.time_mode > 0: world.tod = move_toward(world.tod, TOD[Save.time_mode], dt * 0.3)
	elif stage >= 2 and state != S.MENU:
		if world.tod > 0.75: world.tod = fmod(world.tod + dt * 0.06, 1.0) # kənddən səhər çağı çıxıb
		else: world.tod = move_toward(world.tod, Route.tod(dist), dt * 0.03)
	elif state == S.RUN: world.tod = fmod(world.tod + speed * dt / 1700.0, 1.0)
	if Save.weather > 0: world.set_weather(Save.weather)
	elif state == S.RUN:
		if rain_end <= 0.0 and dist > rain_at:
			var k: int = [World.RAIN, World.RAIN, World.STORM, World.FOG, World.CLOUD].pick_random(); world.set_weather(k); rain_end = dist + randf_range(220.0, 380.0); hud.pop({World.RAIN: "Yağış başladı!", World.STORM: "Tufan gəlir!", World.FOG: "Duman çökdü!", World.CLOUD: "Hava tutuldu!"}[k], Color("a8d4ff"))
		elif rain_end > 0.0 and dist > rain_end: world.set_weather(World.CLEAR); rain_end = 0.0; rain_at = dist + randf_range(500.0, 900.0)

func apply_weather() -> void: # menyudan seçim dərhal görünür
	world.tod = TOD[Save.time_mode] if Save.time_mode > 0 or stage == 1 else Route.tod(dist); world.set_weather(maxi(Save.weather, World.CLEAR), true); rain_end = 0.0; rain_at = dist + randf_range(380.0, 620.0); world.light(0.0, cam.position, state == S.MENU)

func _perf(dt: float) -> void:
	if Save.quality >= 0 or state != S.RUN: return
	fps_t += dt
	if fps_t > 2.0:
		fps_t = 0.0; fps_low = fps_low + 1.0 if Engine.get_frames_per_second() < (40.0 if q_now > 0 and get_viewport().scaling_3d_scale > 0.9 else 27.0) else 0.0
		if fps_low >= 2.0 and q_now > 0: # əvvəl yalnız itilik bir az azalır, sonra keyfiyyət pilləsi
			fps_low = 0.0
			if get_viewport().scaling_3d_scale > 0.9: get_viewport().scaling_3d_scale = 0.82
			else: _set_q(q_now - 1)

## Sınaq botu (yalnız --bot arqumenti ilə): oyunun keçilə bildiyini yoxlayır.
func _bot() -> void:
	var cost := [0.0, 0.0, 0.0]; var act := 0; var p := player.position
	for l in 3: cost[l] = absf(l - player.lane) * 1.5 + absf(l - 1) * 0.3
	for o in spawn.live:
		var d: float = p.z - o.pos.z - (o.hz if o.group == "vehicle" else 0.0)
		if d < -0.5 - (2.0 * o.hz if o.group == "vehicle" else 0.0) or d > speed * 1.5: continue
		var v: Vector3 = (o.node as Animal).vel if o.group == "animal" else (o.node as Vehicle).vel if o.group == "vehicle" else Vector3.ZERO; var tt := maxf(d, 0.0) / maxf(1.0, speed + v.z); var x: float = o.pos.x + v.x * tt
		for l in 3:
			if absf((l - 1) * Player.LANE - x) < o.hx + 0.45:
				if o.group == "coin": cost[l] -= 0.35
				elif o.group == "item": cost[l] -= 6.0
				elif o.kind in ["toyuq", "xoruz"]: cost[l] += 0.5
				else:
					cost[l] += (60.0 if o.y1 > 1.1 and o.y0 < 0.5 and not (lies() and under(o)) else 5.0) * (1.6 - tt)
					if l == player.lane and tt < 0.30: act = 2 if o.y0 > 0.5 or lies() and under(o) else (1 if o.y1 < 1.1 else 0)
	if bride.fly_t >= 0.0: cost[clampi(roundi(bride.tx / Player.LANE) + 1, 0, 2)] += 4.0
	var best := player.lane
	for l in 3:
		if cost[l] < cost[best] - 0.4: best = l
	if act == 1 and not player.air: player.jump()
	elif act == 2 and player.slide_t <= 0.0 and not player.air: player.slide()
	elif best != player.lane and absf(p.x - (player.lane - 1) * Player.LANE) < 0.35: player.shift(signi(best - player.lane))
