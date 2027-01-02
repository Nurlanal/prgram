extends Node
## Yalnız tərtibat üçün: ekran şəkilləri və avtomatik oynayan bot. APK-ya daxil edilmir.
var main: Node
var g: Game
var out := "/tmp"
var errs := 0
func arg(k: String, d := "") -> String:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--" + k + "="): return a.substr(k.length() + 3)
	return d
func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS; g = main.game; out = arg("out", "/tmp"); Cfg.d.quality = int(arg("q", "2")); Cfg.apply(); await get_tree().process_frame
	match arg("do"):
		"shots": await shots()
		"bot": add_child(load("res://scripts/dev/bot.gd").new())
		"perf": await perf()
		"brk": add_child(load("res://scripts/dev/brk.gd").new())
		"ui": add_child(load("res://scripts/dev/uitest.gd").new())
		"unit": add_child(load("res://scripts/dev/unit.gd").new())
## Çəkiliş arası kadrlar göstərilmir (bu mühitdə GPU yoxdur); yalnız --fixed-fps ilə düzgündür.
func wait(s: float) -> void:
	RenderingServer.render_loop_enabled = false; var n := int(s * 60)
	for i in n:
		if i == maxi(0, n - 5): RenderingServer.render_loop_enabled = true
		await get_tree().process_frame
	RenderingServer.render_loop_enabled = true
func snap(n: String) -> void:
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg("%s/%s.jpg" % [out, n], .9); print("şəkil ", n)
func want(n: String) -> bool: var o := arg("only"); return o == "" or n in o.split(",")
func put(x: float, z: float, yaw: float, pitch := 0.0) -> void:
	var P := g.player; P.spawn(g.ground(g.at(x, z)), deg_to_rad(yaw)); P.pitch = deg_to_rad(pitch); P.cpitch = P.pitch
func shots() -> void:
	#var sk: Skeleton3D = main.hero.find_children("*", "Skeleton3D", true, false)[0]; print("BOT silah sümüyü ", sk.find_bone("weapon"), sk.get_bone_global_pose(sk.find_bone("weapon")), sk.global_transform)
	if want("menu"): main.to_menu(); await wait(3); await snap("menu")
	for p in [["missions", main.menu.missions], ["weapons", main.menu.weapons], ["gfx", main.menu.settings.bind("Qrafika")], ["ctl", main.menu.settings.bind("İdarəetmə")], ["about", main.menu.about]]:
		if want(p[0]): main.to_menu(); p[1].call(); await wait(1.2); await snap(p[0])
	if want("screens"):
		main.start(0); await wait(2.5); main.pause(); get_tree().paused = false; await wait(.6); await snap("pause"); main.menu.fail(); await wait(.6); await snap("fail"); main.menu.done(1, g); await wait(.6); await snap("done"); main.menu.hide_all(); main.edit_hud(); await wait(.6); await snap("edit"); main.menu.visible = true
		main.memorial(); await wait(7.5); await snap("memo"); g.ending = true
	var need := false
	for n in ["m1", "ads", "torch", "down", "aban", "foe", "camp", "last", "dawn", "trench", "pistol", "shotgun", "reload", "run", "crouch", "fire"]: need = need or want(n)
	if not need: get_tree().quit(); return
	Cfg.d.mission = 0; Cfg.d.step = 0; main.start(3); var P := g.player; P.god = true; g.ending = true
	for e in g.foes: e.retire()
	P.own.shotgun = true
	await wait(1.5)
	if want("m1"): put(0, 139, 0); await wait(2); await snap("m1")
	if want("run"): put(-4, 122, 20); P.mv = Vector2(0, -1); main.hud.joy = P.mv; main.hud.sprint_on = true; P.want_sprint = true; await wait(1.3); await snap("run"); main.hud.joy = Vector2.ZERO; main.hud.sprint_on = false
	if want("ads"): put(-10, 104, 0); P.aim = true; await wait(1.8); await snap("ads"); P.aim = false
	if want("fire"): put(-10, 104, 0); await wait(1.0); P.fire = true; P.fire_p = true; await wait(.42); await snap("fire"); P.fire = false
	if want("torch"): put(-50, 20, 20); P.toggle_torch(); await wait(1.8); await snap("torch")
	if want("down"): put(-3, 136, 0, -76); P.vm.visible = false; await wait(1.5); await snap("down2"); P.vm.visible = true; P.pitch = -1.1; await snap("down")
	if want("crouch"): put(-10, 104, 0, -20); P.set_stance(1); await wait(1.5); await snap("crouch")
	if want("aban"): put(-49, 18, 38); await wait(1.5); await snap("aban")
	if want("foe"):
		put(-10, -20, 20); var a := g.enemy(g.at(-12, -26), [], {yaw = 0.3}); var b := g.enemy(g.at(-15.5, -29), [], {yaw = .6}); var c := g.enemy(g.at(-9.5, -31), [], {yaw = 0.0}); P.torch_on = true; P.torch.visible = true; await wait(1.3); await snap("foe"); a.hurt(500, 1, Vector3(0, 0, -1)); b.hurt(500, 2, Vector3(1, 0, 0)); await wait(1.2); P.pitch = -.25; await wait(.8); await snap("foe2"); print(c.st)
		for e in g.foes: e.retire()
	if want("trench"): put(-7, 108.3, 0); await wait(1.5); await snap("trench"); put(-4, -131, 0); await wait(1.5); await snap("trench3")
	if want("camp"): put(20, -46, -50); await wait(1.5); await snap("camp")
	if want("last"): put(0, -115, 0); await wait(1.5); await snap("last")
	if want("dawn"): P.torch_on = false; P.torch.visible = false; put(9, -113, -60); g.world.set_dawn(1); await wait(2.5); await snap("dawn"); g.world.set_dawn(.5); await wait(1); await snap("dawn5"); g.world.set_dawn(0)
	if want("pistol"): put(-10, 104, 0); P.switch_to("pistol"); await wait(1.8); await snap("pistol"); P.aim = true; await wait(1); await snap("pistol_ads"); P.aim = false
	if want("shotgun"): put(-10, 104, 0); P.switch_to("shotgun"); await wait(1.8); await snap("shotgun")
	if want("reload"): P.switch_to("rifle"); put(-10, 104, 0); await wait(1.5); P.ammo.rifle = [3, 90]; P.reload(); await wait(1.0); await snap("reload"); await wait(.6); await snap("reload2")
	get_tree().quit()

## Hər səviyyədə çəkiliş sayı, üçbucaq, yaddaş və oyun məntiqinin CPU vaxtı
func perf() -> void:
	main.start(4); main.menu.hide_all(); g.ending = true; var P := g.player; P.god = true
	for e in g.foes: e.retire()
	for i in 10: g.enemy(g.at(-20 + i * 4, -140 - i % 3 * 3), [], {hunt = true})
	for q in 4:
		Cfg.d.quality = q; Cfg.apply()
		for v in [[0, 139, 0, "məntəqə"], [14, -40, -40, "düşərgə"], [0, -126, 0, "son mövqe"]]:
			put(v[0], v[1], v[2]); await wait(.8); var a := 0; var b := 0; var R := RenderingServer
			for i in 4: await R.frame_post_draw; a = maxi(a, R.get_rendering_info(R.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)); b = maxi(b, R.get_rendering_info(R.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
			print("BOT %s %s: çəkiliş %d, üçbucaq %dk, tekstura %d MB, bufer %d MB" % [Cfg.Q[q], v[3], a, b / 1000, R.get_rendering_info(R.RENDERING_INFO_TEXTURE_MEM_USED) >> 20, R.get_rendering_info(R.RENDERING_INFO_BUFFER_MEM_USED) >> 20])
	var t := 0.0; var t2 := 0.0
	for i in 200: await get_tree().physics_frame; t += Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS); t2 += Performance.get_monitor(Performance.TIME_PROCESS)
	print("BOT fizika+Sİ %.2f ms, kadr məntiqi %.2f ms (10 rəqib, bu server CPU-su)" % [t * 5, t2 * 5]); get_tree().quit()
