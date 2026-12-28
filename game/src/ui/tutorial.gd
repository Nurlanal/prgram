class_name Tutorial
extends RefCounted
## Canlı təlim: hər addım bir düyməni göstərir, oyunçu onu ETDİKDƏ (uçuş modelinin öz vəziyyətinə görə) növbəti addıma keçir.
## «Göstər» düyməsi addımı oyunçunun əvəzinə real idarə orqanları ilə yerinə yetirir.
var hud: Hud; var sim: Sim; var steps: Array = []; var i := -1; var auto := false; var ok_t := 0.0; var active := false; var kind := ""; var roll0 := 0.0; var cam0 := 0; var card := Rect2(); var lines: PackedStringArray = []; var warn := ""; var held := 0.0
static func tr3(a: Array) -> String: return a[Tr.i]
func _init(h: Hud, k: String) -> void:
	hud = h; sim = h.sim; kind = k; active = true; sim.fm.assist = true; steps = _take() if k == "take" else _land()
	if k == "land": sim.fm.gear_down = false; sim.fm.gear_pos = 0.0
	steps = steps.filter(func(s): return not (s.skip.is_valid() and s.skip.call())); _next()
func _s(id: String, ti: Array, tx: Array, w := "", g := "", done := Callable(), help := Callable(), skip := Callable()) -> Dictionary: return {id=id, ti=ti, tx=tx, w=w, g=g, done=done, help=help, skip=skip}
func kt() -> float: return sim.fm.cas/.5144
func _take() -> Array:
	var fm := sim.fm; var ap := sim.ap; var vr := int(fm.vr_kt())
	return [
		_s("hi", ["Xoş gəldin, kapitan!", "Welcome, captain!", "Добро пожаловать, капитан!"], ["Səni addım-addım havaya qaldıracağam. Parlayan yerə bax və yazılanı et. Çətin olsa, «Göstər» düyməsini bas.", "I will guide you into the air step by step. Look at the glowing spot and do what it says. If it is hard, press “Show me”.", "Я помогу взлететь шаг за шагом. Смотрите на светящееся место и делайте, что написано. Если трудно, нажмите «Покажи»."]),
		_s("read", ["Əsas göstəricilər", "Main readouts", "Главные приборы"], ["SÜRƏT (kt) və HÜNDÜRLÜK (ft) həmişə buradadır. Qalxmaq üçün bizə %d kt sürət lazımdır." % vr, "SPEED (kt) and ALTITUDE (ft) are always here. We need %d kt to take off." % vr, "СКОРОСТЬ (kt) и ВЫСОТА (ft) всегда здесь. Для взлёта нужно %d kt." % vr], "@read"),
		_s("eng", ["Mühərriki işə sal", "Start the engines", "Запустите двигатели"], ["MÜHƏRRİK düyməsinə bas və fırlanma 62%-ə çatana qədər gözlə.", "Press ENGINE and wait until it spins up to 62%.", "Нажмите ДВИГАТЕЛЬ и подождите раскрутки до 62%."], "eng", "tap", func(): return fm.engines_running(), func(_d): if fm.eng_state[0] in [0, 3]: hud._act("eng"), func(): return fm.engines_running()),
		_s("flap", ["Flapları burax", "Extend the flaps", "Выпустите закрылки"], ["FLAP + düyməsinə bas. Flaplar qanada əlavə qaldırma qüvvəsi verir.", "Press FLAPS +. Flaps give the wing extra lift.", "Нажмите ЗАКРЫЛКИ +. Они добавляют подъёмную силу."], "fl_dn", "tap", func(): return fm.flap_idx >= fm.s.to_flap, func(_d): fm.set_flaps(fm.s.to_flap), func(): return fm.flap_idx >= fm.s.to_flap),
		_s("park", ["Əyləci burax", "Release the brake", "Отпустите тормоз"], ["PARK düyməsinə bas. Qırmızı çərçivə sönməlidir.", "Press PARK. The red frame must go out.", "Нажмите ПАРК. Красная рамка должна погаснуть."], "park", "tap", func(): return not fm.parking, func(_d): fm.parking = false),
		_s("thr", ["Tam qaz ver", "Full throttle", "Полный газ"], ["Soldakı qaz qolunu barmağınla ən yuxarıya çək: 100.", "Drag the throttle on the left all the way up: 100.", "Потяните рычаг газа слева до самого верха: 100."], "throttle", "up", func(): return fm.throttle > .9, func(d): fm.throttle = minf(fm.throttle+d*.6, 1)),
		_s("roll", ["Zolağın ortasında qal", "Stay on the centreline", "Держитесь по центру полосы"], ["Kənara çəksə, SÜKAN-ı azca o biri tərəfə çək. Gözlə: sürət %d kt olsun.", "If you drift, slide RUDDER slightly the other way. Wait for %d kt.", "Если уводит, чуть сдвиньте РУЛЬ в другую сторону. Ждите %d kt."], "rudder", "side", func(): return kt() >= vr-1, _steer),
		_s("rot", ["İndi qalx!", "Take off now!", "Взлетаем!"], ["Sağdakı çubuğu yavaşca AŞAĞI çək və saxla. Burun qalxacaq.", "Pull the stick on the right gently DOWN and hold. The nose will rise.", "Плавно потяните ручку справа ВНИЗ и держите. Нос поднимется."], "joy", "down", func(): return not fm.on_ground and fm.agl > 25 and fm.vs_fpm() > 300, _climb),
		_s("gear", ["Şassini yığ", "Retract the gear", "Уберите шасси"], ["Uçursan! ŞASSİ düyməsinə bas, təkərlər yığılsın.", "You are flying! Press GEAR to retract the wheels.", "Вы летите! Нажмите ШАССИ, чтобы убрать колёса."], "gear", "tap", func(): return not fm.gear_down, func(_d): if fm.gear_down: hud._act("gear")),
		_s("climb", ["Hündürlük yığ", "Climb", "Набирайте высоту"], ["1000 ft hündürlüyə qədər sakitcə qalx.", "Climb calmly to 1000 ft.", "Спокойно наберите 1000 ft."], "", "", func(): return fm.agl > 305, _climb),
		_s("flup", ["Flapları yığ", "Retract the flaps", "Уберите закрылки"], ["FLAP − düyməsinə 0 olana qədər bas. Sürət artacaq.", "Press FLAPS − until it shows 0. Speed will increase.", "Нажимайте ЗАКРЫЛКИ − до 0. Скорость вырастет."], "fl_up", "tap", func(): return fm.flap_idx == 0, func(_d): if held > .8: held = 0.0; hud._act("fl_up")),
		_s("turn", ["Dönməyi yoxla", "Try a turn", "Попробуйте поворот"], ["Çubuğu yana çək, təyyarə əyilsin və dönsün.", "Move the stick sideways: the plane banks and turns.", "Отклоните ручку вбок: самолёт накренится и повернёт."], "joy", "side", func(): return absf(fm.roll_deg()) > 15, func(_d): sim.stick = Vector2(.8, 0)),
		_s("level", ["Düzəlt", "Level the wings", "Выровняйте"], ["İndi çubuğu əks tərəfə çək, üfüq düz olanda burax.", "Now move the stick the other way and let go when the horizon is level.", "Теперь отклоните ручку в другую сторону и отпустите, когда горизонт ровный."], "joy", "side", func(): return absf(fm.roll_deg()) < 5, func(_d): sim.stick = Vector2(-signf(fm.roll_deg())*clampf(absf(fm.roll_deg())/12, .35, .9), 0)),
		_s("ap", ["Avtopilotu aç", "Open the autopilot", "Откройте автопилот"], ["Yuxarıdakı AP düyməsinə bas.", "Press AP at the top.", "Нажмите AP вверху."], "ap", "tap", func(): return hud.show_ap or ap.on, func(_d): if not hud.show_ap: hud._act("ap")),
		_s("apon", ["Avtopilotu qoş", "Engage the autopilot", "Включите автопилот"], ["Paneldə AP-yə bas. Təyyarə özü marşrutla uçacaq. Çubuğa toxunsan, idarə sənə qayıdır.", "Press AP on the panel. The plane follows the route itself. Touch the stick to take over.", "Нажмите AP на панели. Самолёт полетит по маршруту сам. Тронете ручку — управление вернётся."], "ap_on", "tap", func(): return ap.on, func(_d): if not ap.on and held > .6: held = 0.0; hud._act("ap_on")),
		_s("cam", ["Ətrafa bax", "Look around", "Осмотритесь"], ["KAMERA düyməsi görünüşü dəyişir. Ekranı barmağınla sürüşdür: baxış fırlanır.", "VIEW changes the camera. Swipe the screen to look around.", "КАМЕРА меняет вид. Проведите по экрану, чтобы осмотреться."], "cam", "tap", func(): return sim.cam_mode != cam0, func(_d): if sim.cam_mode == cam0: sim.set_cam(6); hud.layout()),
		_s("end", ["Qalxmağı bacardın!", "You can take off!", "Вы умеете взлетать!"], ["Avtopilot %s istiqamətinə aparır. İndi eniş təlimini keç, ya da uçuşa davam et." % _city(0), "The autopilot is flying towards %s. Now learn to land, or keep flying." % _city(1), "Автопилот ведёт в %s. Пройдите урок посадки или продолжайте полёт." % _city(2)])]
func _city(_l: int) -> String: var D := sim.dest(); return Game.airports[D.icao].city if not D.is_empty() and Game.airports.has(D.icao) else "—"
func _land() -> Array:
	var fm := sim.fm; var ap := sim.ap
	return [
		_s("l_hi", ["Eniş təlimi", "Landing lesson", "Урок посадки"], ["Zolaq qarşıda, 15 km-dədir. Avtopilot ILS siqnalı ilə düz zolağa aparır. Sən təyyarəni enişə hazırla.", "The runway is 15 km ahead. The autopilot follows the ILS signal to it. You prepare the plane.", "Полоса в 15 км впереди. Автопилот ведёт по сигналу ILS. Вы готовите самолёт."]),
		_s("l_gear", ["Şassini burax", "Gear down", "Выпустите шасси"], ["ŞASSİ düyməsinə bas. Üç yaşıl ▼ görünməlidir.", "Press GEAR. Three ▼ must appear.", "Нажмите ШАССИ. Должны появиться три ▼."], "gear", "tap", func(): return fm.gear_down, func(_d): if not fm.gear_down: hud._act("gear")),
		_s("l_flap", ["Flapları tam aç", "Full flaps", "Закрылки полностью"], ["FLAP + düyməsinə axıra qədər bas. Sürət çoxdursa, bir az gözləyib yenə bas.", "Press FLAPS + until full. If too fast, wait a little and press again.", "Нажимайте ЗАКРЫЛКИ + до конца. Если скорость велика, подождите и нажмите снова."], "fl_dn", "tap", func(): return fm.flap_idx >= 4, func(_d): if held > 1.5 and fm.flap_idx < 4: held = 0.0; hud._act("fl_dn")),
		_s("l_watch", ["Yaxınlaşma", "Approach", "Заход"], ["Zolağın ortası düz qarşıda olmalıdır. Avtopilot özü yerə oturdacaq. Çubuğa toxunma.", "The centreline must stay dead ahead. The autopilot touches down itself. Do not touch the stick.", "Ось полосы должна быть прямо впереди. Автопилот сядет сам. Не трогайте ручку."], "@read", "", func(): return fm.on_ground, func(_d): pass),
		_s("l_rev", ["Revers", "Reverse thrust", "Реверс"], ["Yerdəsən! REVERS düyməsinə bas, mühərrik təyyarəni saxlasın.", "Touchdown! Press REVERSE so the engines slow you down.", "Касание! Нажмите РЕВЕРС, двигатели помогут затормозить."], "reverse", "tap", func(): return fm.reverse or fm.gs < 25, func(_d): if not fm.reverse: hud._act("reverse")),
		_s("l_brk", ["Əylə", "Brake", "Тормозите"], ["ƏYLƏC düyməsini basıb saxla, təyyarə dayanana qədər.", "Press and hold BRAKE until the plane stops.", "Нажмите и держите ТОРМОЗ до остановки."], "brake", "hold", func(): return fm.gs < 3, func(_d): sim.brake_in = 1.0),
		_s("l_end", ["Afərin, endin!", "Well done, you landed!", "Отлично, вы сели!"], ["İndi istədiyin marşrutu seç. Təlim həmişə menyuda, UÇUŞ səhifəsindədir.", "Now pick any route. The lessons are always in the menu, on the first page.", "Выберите любой маршрут. Уроки всегда в меню, на первой странице."])]
func cur() -> Dictionary: return steps[i] if active and i >= 0 and i < steps.size() else {}
func _next() -> void:
	if auto: sim.stick = Vector2.ZERO; sim.rud_in = 0; sim.brake_in = 0
	auto = false; held = 0.0; i += 1
	cam0 = sim.cam_mode
	if i >= steps.size(): finish(); return
	if cur().id in ["end", "l_end"]: _mark()
	_build(); hud.layout()
func _mark() -> void: Cfg.d.tut = true; Cfg.save()
func finish() -> void:
	if auto: sim.stick = Vector2.ZERO; sim.rud_in = 0; sim.brake_in = 0
	auto = false; active = false; Game.tut = ""; sim.fm.assist = Cfg.d.assist; _mark(); hud.layout()
## toxunuş: true — təlim kartının düyməsi idi
func press(id: String) -> void:
	match id:
		"tut_next": _next()
		"tut_do": auto = not auto; if not auto: sim.stick = Vector2.ZERO; sim.rud_in = 0; sim.brake_in = 0
		"tut_x": finish()
		"tut_land": finish(); hud.train_land.emit()
func tick(dt: float) -> void:
	if not active or sim.paused: return
	held += dt; var s := cur(); var fm := sim.fm
	if ok_t > 0: ok_t -= dt; if ok_t <= 0: _next(); return
	if ok_t > 0: return
	if auto and s.help.is_valid(): s.help.call(dt)
	if s.done.is_valid() and s.done.call(): ok_t = .7; sim.au.one("chime", -14); if auto: sim.stick = Vector2.ZERO; return
	# yeni başlayanın ən çox etdiyi səhvlər: aydın, bir cümləlik xəbərdarlıq
	warn = ""; if not fm.on_ground and not sim.ap.on:
		if fm.stall or kt() < fm.vr_kt()-12: warn = tr3(["Sürət azdır! Çubuğu burax, qazı 100 et.", "Too slow! Release the stick, throttle to 100.", "Мало скорости! Отпустите ручку, газ 100."])
		elif fm.vs_fpm() < -400: warn = tr3(["Enirsən! Çubuğu yavaşca AŞAĞI çək.", "You are sinking! Pull the stick gently DOWN.", "Вы снижаетесь! Плавно ручку ВНИЗ."])
		elif fm.pitch_deg() > 19: warn = tr3(["Burun çox yuxarıdır. Çubuğu burax və ya azca YUXARI it.", "Nose too high. Release the stick or push it slightly UP.", "Нос слишком высоко. Отпустите ручку или чуть ВВЕРХ."])
		elif absf(fm.roll_deg()) > 38: warn = tr3(["Çox əyilmisən. Çubuğu əks tərəfə çək.", "Too much bank. Move the stick the other way.", "Большой крен. Ручку в другую сторону."])
	elif fm.on_ground and s.id in ["roll", "thr"] and fm.gs > 12 and absf(_off()) > 9: warn = tr3(["Sağa çıxırsan, sükanı SOLA çək.", "Drifting right: rudder LEFT.", "Уводит вправо: руль ВЛЕВО."] if _off() > 0 else ["Sola çıxırsan, sükanı SAĞA çək.", "Drifting left: rudder RIGHT.", "Уводит влево: руль ВПРАВО."])
	_build()
func _rwy() -> Dictionary: var E := Airport.ends(sim.airports[sim.plan.from]); return E[clampi(int(sim.plan.rwy), 0, E.size()-1)]
func _off() -> float: var r := _rwy(); var c := deg_to_rad(r.crs); return (sim.fm.px-r.x)*cos(c)+(sim.fm.pz-r.z)*sin(c)
func _steer(_d: float) -> void: sim.fm.throttle = 1.0; sim.rud_in = clampf(-_off()*.03+Autopilot.adiff(_rwy().crs, sim.fm.hdg_grid())*.11, -.8, .8)
func _climb(_d: float) -> void:
	var fm := sim.fm
	if fm.on_ground: _steer(_d); sim.stick = Vector2(0, .85)
	else: sim.rud_in = 0; sim.stick = Vector2(0, clampf((11.0-fm.pitch_deg())*.16, -.5, .6) if absf(11.0-fm.pitch_deg()) > 1.5 else 0.0)
# ---------- kart
func _build() -> void:
	var s := cur(); if s.is_empty(): return
	var w := 540.0; var tx: String = tr3(s.tx); if s.id == "roll": tx = tx % int(sim.fm.vr_kt())
	if warn != "": tx = warn
	lines = _wrap(tx, w-40, 20); var h := 50.0+maxi(lines.size(), 3)*26+60; card = Rect2(hud.size.x/2-w/2, 100, w, h)
func _wrap(t: String, w: float, z: int) -> PackedStringArray:
	var o: PackedStringArray = []; var l := ""
	for q in t.split(" "):
		var n := q if l == "" else l+" "+q
		if hud.F.get_string_size(n, 0, -1, z).x > w: o.append(l); l = q
		else: l = n
	o.append(l); return o
func buttons() -> Array:      # [id, düzbucaq]; yer sabitdir ki, mətn dəyişəndə düymə barmağın altından qaçmasın
	var y := card.position.y; var s := cur(); if s.is_empty(): return []
	var yb := y+card.size.y-56; var o := [["tut_x", Rect2(card.position.x+12, yb, 170, 46)]]
	if s.id == "end": o.append(["tut_land", Rect2(card.end.x-352, yb, 170, 46)]); o.append(["tut_next", Rect2(card.end.x-172, yb, 160, 46)])
	elif s.done.is_valid(): o.append(["tut_do", Rect2(card.end.x-172, yb, 160, 46)])
	else: o.append(["tut_next", Rect2(card.end.x-172, yb, 160, 46)])
	if s.id == "end": o.pop_front()
	return o
func label(id: String) -> String: return tr3({"tut_x": ["Təlimi bağla", "Close lesson", "Закрыть урок"], "tut_next": ["Davam", "Next", "Далее"] if cur().get("id", "") != "l_end" else ["Bitir", "Finish", "Готово"], "tut_do": ["Göstər", "Show me", "Покажи"] if not auto else ["Özüm edim", "Let me try", "Я сам"], "tut_land": ["Eniş təlimi", "Landing lesson", "Урок посадки"]}[id])
func draw() -> void:
	var s := cur(); if s.is_empty(): return
	var t := hud.t; var p := .5+.5*sin(t*5.0); var good := ok_t > 0
	hud._bx(card, Color(.016, .055, .10, .90), UI.GREEN if good else (UI.RED if warn != "" else UI.GOLD), 16); hud._tx(card.position+Vector2(20, 28), tr3(s.ti), 25, UI.GREEN if good else UI.TXT, hud.FB, 2); hud._tx(Vector2(card.end.x-20, card.position.y+28), "✓" if good else "%d / %d" % [i+1, steps.size()], 24 if good else 16, UI.GREEN if good else UI.DIM, hud.FB, 1)
	for k in lines.size(): hud._tx(card.position+Vector2(20, 62+k*26), lines[k], 20, UI.RED.lightened(.35) if warn != "" else UI.TXT, hud.F, 2)
	if good or s.w == "": return
	var r := Rect2(hud.safe().grow(-14).position, Vector2(254, 58)) if s.w == "@read" else Rect2()
	if s.w != "@read": var q := hud.w(s.w); if q.is_empty(): return
	if s.w != "@read": r = hud.w(s.w).r
	for k in 3: hud.draw_rect(r.grow(4+k*3+p*5), Color(UI.GOLD, (.95-.3*k)*(.45+.55*p)), false, 3)
	var c := r.get_center(); var up := r.position.y < 130; var by := (r.end.y+16+p*12) if up else (r.position.y-16-p*12); var sg := 1.0 if up else -1.0
	hud.draw_colored_polygon(PackedVector2Array([Vector2(c.x, by), Vector2(c.x-17, by+sg*26), Vector2(c.x+17, by+sg*26)]), UI.GOLD)
	# hərəkəti göstərən «barmaq»
	var u := fposmod(t*.7, 1.0); var e := smoothstep(0.0, .75, u); var f := Vector2.INF
	match s.g:
		"up": f = Vector2(c.x, lerpf(r.end.y-30, r.position.y+26, e))
		"down": f = Vector2(c.x, lerpf(c.y, r.end.y-34, e))
		"side": f = c+Vector2(sin(t*2.4)*r.size.x*.32, 0)
	if f != Vector2.INF: hud.draw_circle(f, 21, Color(1, 1, 1, .30*(1.0-smoothstep(.85, 1.0, u)) if s.g != "side" else .30)); hud.draw_arc(f, 21, 0, TAU, 28, Color(1, 1, 1, .85), 3, true)
