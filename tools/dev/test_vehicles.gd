extends SceneTree
# Traktor, velosipedlilər və getdikcə çətinləşmə sınağı.
var m: Node; var ok := 0; var bad := 0
func chk(n: String, c: bool) -> void:
	if c: ok += 1
	else: bad += 1; print("  SƏHV: ", n)
func w(n: int) -> void:
	for i in n: await process_frame
func clear() -> void: m.spawn.reset(); m.spawn.cursor = -1e9
func _init() -> void:
	await process_frame; m = (load("res://main.tscn") as PackedScene).instantiate(); root.add_child(m); m.village_end = false; await w(3); var sv := root.get_node("Save"); var p = m.player
	# --- traktor, velosipedlilər, getdikcə çətinləşmə ---
	sv.sound = false; m.start_game(); await w(3); m.set_process(false); m.state = m.S.RUN
	for k in ["traktor", "qosqu", "velo1", "velo2", "velo3"]:
		clear(); m.hearts = 3; m.tea = 0.0; p.invul = 0.0; m.speed = 12.0; p.position.x = 0.0; m.spawn.vehicle(k, 0, p.position.z - 40.0); var o = m.spawn.live[0]; var z0: float = o.pos.z
		for q in 60: m.spawn.tick(1.0 / 60.0, p, false)
		chk(k + " Mirişə tərəf gəlir", o.pos.z > z0 + 2.0 and absf(o.pos.z - o.node.position.z) < 0.01)
		o.pos.z = p.position.z; o.node.position.z = o.pos.z; p.position.y = 1.3; m._collide(); p.position.y = 0.0; chk(k + " üstündən tullanmaq olmur / can gedir", m.hearts == 2)
		var h: int = m.hearts; p.invul = 0.0; m.state = m.S.RUN; m._collide(); chk(k + " eyni maneə iki dəfə vurmur", m.hearts == h)
		if k.begins_with("velo"):
			for q in 60: m.spawn.tick(1.0 / 60.0, p, false)
			chk(k + " yıxılmır, yana keçir", absf(o.node.position.x) > 0.6 and o.node.visible)
		clear(); m.hearts = 3; p.invul = 0.0; m.state = m.S.RUN; m.tea = 3.0; m.spawn.vehicle(k, 1, p.position.z); p.position.x = 2.1; m._collide(); p.position.x = 0.0; m.tea = 0.0; chk(k + " çay gücü ilə can getmir", m.hearts == 3)
	var sx := root.get_node("Sfx"); var said := func() -> int: return sx.pool.filter(func(x: AudioStreamPlayer) -> bool: return x.stream == sx.streams["m_allah"]).size()
	await w(20); sv.sound = true; clear(); m.hearts = 3; p.invul = 0.0; m.tea = 0.0; m.state = m.S.RUN; m.spawn.solid("o_cart", 0, p.position.z); p.position = Vector3(0, 0, p.position.z); m._collide(); chk("yıxıldı", m.hearts == 2); await w(20)
	chk("yıxılanda Ay Allah, bir dəfə (%d)" % said.call(), sx.streams["m_allah"] != null and said.call() == 1); sv.sound = false; m.state = m.S.RUN
	clear(); m.spawn.vehicle("traktor", 0, p.position.z - 10.0); chk("traktor səsi yaxında eşidilir", m.spawn.engine(p.position.z) > 0.5); clear(); chk("traktor yoxdursa susur", m.spawn.engine(p.position.z) == 0.0)
	for k in ["traktor", "siqnal", "zeng"]: chk("səs faylı " + k, ResourceLoader.exists("res://audio/%s.ogg" % k))
	var mono := true
	for q in 40: mono = mono and m.cruise(q * 100.0 + 100.0) > m.cruise(q * 100.0) and m.spawn.tempo(q * 100.0 + 100.0) <= m.spawn.tempo(q * 100.0)
	chk("sürət hey artır, ara daralır", mono and m.cruise(0.0) == 9.0 and m.cruise(3000.0) > 21.0 and m.spawn.tempo(3000.0) < 0.9)
	var share := func(dist: float) -> float: # çətin düzülüşlərin payı
		m.spawn.bag.clear(); m.spawn._pick(dist); var n := 0
		for q in m.spawn.bag: n += int(q in ["traktor", "qosqu", "traktor2", "traktor_low", "velo_traktor", "velo2", "low3", "beam_low", "mix"])
		return n / float(m.spawn.bag.size())
	chk("çətin düzülüşlər çoxalır", share.call(0.0) < share.call(500.0) and share.call(500.0) < share.call(1000.0) and share.call(1000.0) < share.call(2000.0))
	var blocked := 0; var mixup := 0; var seen := {} # uzun yol: hər traktorun yanında açıq zolaq var, heç nə bir-birinin içindən keçmir
	for sd in 6:
		seed(sd); clear(); var pz: float = p.position.z; m.spawn.cursor = pz - 30.0; var sp: float = m.cruise(sd * 500.0)
		for q in 1500:
			pz -= sp / 60.0; p.position.z = pz; p.speed = sp; m.spawn.generate(pz, sp, sd * 500.0); m.spawn.tick(1.0 / 60.0, p, false)
			if q % 5: continue
			var near: Array = m.spawn.live.filter(func(o) -> bool: return o.group in ["solid", "vehicle", "animal"] and pz - o.pos.z < 60.0 and pz - o.pos.z > -2.0)
			for o in near:
				if o.group != "vehicle": continue
				seen[o.kind] = 1; var lanes := {}
				for r in near:
					if r == o or r.group == "animal" or absf(r.pos.z - o.pos.z) > 40.0: continue
					if absf(r.pos.x - o.pos.x) < o.hx + r.hx - 0.1 and absf(r.pos.z - o.pos.z) < o.hz + r.hz - 0.1: mixup += 1
				if absf(pz - o.pos.z) < 1.0:
					for r in near:
						if absf(r.pos.z - o.pos.z) < o.hz + r.hz + 1.0 and r.y1 > 1.3:
							for l in 3: if absf(r.pos.x - (l - 1) * 2.1) < r.hx + 0.25: lanes[l] = 1
					if lanes.size() > 2: blocked += 1
	chk("həmişə açıq zolaq var (%d)" % blocked, blocked == 0); chk("traktor maneələrin içindən keçmir (%d)" % mixup, mixup == 0); chk("bütün növlər yola çıxır " + str(seen.keys()), seen.size() == 5)
	m.set_process(true); m.to_menu(); await w(3)
	print("TEST keçdi:%d səhv:%d" % [ok, bad]); quit()
