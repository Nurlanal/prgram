extends SceneTree
# Canlılıq: prosedur ot və gül, quşlar, ləçəklər, gəzişənlər, işıq hüzmələri, dənizin əksi, günəş şüaları, bulvarın rəngi.
var ok := 0; var bad := 0; var m: Node; var sv: Node
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: m.player.invul = 9.0; await process_frame
func go(lv: int, d: float) -> void: m.start_game(lv, d); await w(8)
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await process_frame; sv = root.get_node("Save"); sv.sound = false; sv.quality = 2; sv.safe = 0; sv.weather = 1; sv.time_mode = 1; m.apply_quality(); m.guard.set_process(false); var c: Canli = m.canli; var f: Node3D = m.fx
	var n0 := c.find_children("*", "MultiMeshInstance3D", true, false).size(); chk("hamısı 5 çəkilişdir", n0 == 5)
	await go(1, 100.0); chk("kənddə ot, gül, quş, ləçək", c.tuft.visible and c.flower.visible and c.bird.visible and c.fly.visible); chk("kənddə hüzmə, dəniz, gəzişən yoxdur", not c.cone.visible and not c.sea.visible and c.people.is_empty())
	var K := {}; for k in c.had: K[k] = 1
	chk("hər xana bir dəfə doludur", K.size() == Canli.CELLS and not K.has("")); var h0: Array = c.had.duplicate(); await w(90); var same := 0
	for i in h0.size(): if h0[i] == c.had[i]: same += 1
	chk("qaçdıqca yalnız keçilən xanalar təzələnir", same < Canli.CELLS and same > 0); chk("günəşli kənddə güzgü sönülüdür", not f.mirrored())
	await go(3, 300.0); chk("bulvarda quru havada güzgü", f.mirrored() and c.sea.visible and Mats.named("road_bulvar").get_shader_parameter("refl_on") == 1.0); chk("dəniz güzgüdə çəkilmir", c.sea.layers == Fx.LAYER and f.mcam.cull_mask & Fx.LAYER == 0); chk("cilalı daş", Mats.named("road_bulvar").get_shader_parameter("cila") > 0.3 and Mats.named("road_dirt").get_shader_parameter("cila") == null)
	chk("dörd nəfər gəzişir", c.people.size() == 4); var z: Array = c.people.map(func(p): return p.position.z); await w(60)
	for i in 4: chk("gəzişən tərpənir, yolda deyil", absf(c.people[i].position.x) > 5.0 and absf(c.people[i].position.z - z[i]) > 0.8)
	chk("bulvarın rəngi daha canlı", f.grade[2] > Fx.DAY[2] + 0.05); await w(600)
	for p in c.people: chk("gəzişənlər oyunçudan geri qalmır", p.position.z < m.player.position.z + 8.0)
	sv.time_mode = 0; await go(3, 1300.0); var r := false
	for i in 200: await w(1); r = r or f.ray > 0.05
	chk("bulvarda günəş şüaları", r); var pr: Vector3 = f.post.get_shader_parameter("ray"); chk("şüa şeyderə çatır", absf(pr.z - f.ray) < 0.01)
	await go(3, 1940.0); chk("axşam fənərlərin hüzmələri", c.cone.visible and c.cone.multimesh.visible_instance_count > 20 and c.cone.multimesh.visible_instance_count <= Canli.CONES)
	await go(2, 2700.0); chk("Bakı gecəsi: hüzmələr var, dəniz və gəzişən yoxdur", c.cone.visible and not c.sea.visible and not c.people[0].visible); await w(3); chk("gecə günəş şüası yoxdur", f.ray < 0.02)
	sv.weather = 4; m.apply_weather(); await go(3, 300.0); await w(240); chk("yağışda quş və ləçək yoxdur", not c.bird.visible and not c.fly.visible and f.ray < 0.02); sv.weather = 1; m.apply_weather()
	sv.quality = 0; m.apply_quality(); await go(3, 300.0); chk("Aşağı keyfiyyətdə hamısı sönür", not c.tuft.visible and not c.bird.visible and not c.fly.visible and not c.cone.visible and not c.sea.visible and not c.people[0].visible and not f.mirrored())
	sv.quality = 2; m.apply_quality(); m.to_menu(); await w(3); m.dress_room(true); await w(3); chk("geyim otağında yoxdur", not c.visible); m.dress_room(false); await w(3); chk("sonra qayıdır", c.visible)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
