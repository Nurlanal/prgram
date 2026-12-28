class_name Spawner extends Node3D
## Maneə, heyvan və bonusların təsadüfi, amma həmişə keçilə bilən düzülüşü (object pooling ilə).
class Obj:
	var node: Node3D
	var kind: String
	var group: String      # solid, animal, vehicle, coin, item
	var hx := 0.9
	var hz := 0.4
	var y0 := 0.0
	var y1 := 1.0
	var done := false
	var near := false
	var pull := false
	var base_y := 0.0
	var pos: Vector3
const OBST := {
	"o_haybale": [0.95, 0.42, 0.0, 0.84], "o_logs": [0.95, 0.5, 0.0, 0.88], "o_hurdle": [0.95, 0.15, 0.0, 0.84], "o_melons": [0.88, 0.42, 0.0, 0.76], "o_barrel": [0.78, 0.38, 0.0, 0.93],
	"o_rocks": [0.92, 0.5, 0.0, 0.72], "o_cart": [0.92, 1.2, 0.0, 1.95], "o_beam": [3.6, 0.2, 1.02, 1.75], "o_washline": [3.6, 0.1, 1.12, 2.3],
	# şəhər
	"b_konus": [0.88, 0.22, 0.0, 0.74], "b_blok": [0.95, 0.30, 0.0, 0.80], "b_cuxur": [1.00, 0.68, 0.0, 0.62], "b_yesik": [0.92, 0.32, 0.0, 0.84], "b_makara": [0.78, 0.85, 0.0, 1.70],
	"b_slaqbaum": [3.6, 0.12, 1.10, 1.5], "b_temir": [3.6, 0.14, 1.07, 2.4], "b_banner": [3.6, 0.10, 1.14, 2.5],
	# bulvar: asılanların altı 1.28 m-dir ki, skuter və velosiped də əyilib keçsin
	"v_skamya": [0.95, 0.34, 0.0, 0.84], "v_gul": [0.90, 0.45, 0.0, 0.78], "v_kafe": [0.92, 0.85, 0.0, 2.3], "v_dondurma": [0.80, 0.50, 0.0, 2.1], "v_lent": [3.6, 0.10, 1.28, 2.5], "v_isiqlar": [3.6, 0.12, 1.30, 2.4]}
const LOWV := ["v_skamya", "v_gul", "b_konus", "v_skamya", "v_gul"]
const BULV := ["v_skamya", "v_gul", "b_konus", "v_skamya", "v_gul", "v_kafe", "v_dondurma", "v_lent", "v_isiqlar", "v_samokat", "v_samokat2", "v_qatar", "velo1", "velo2", "velo3", "piyada1", "piyada2", "pisik", "i_skuter", "i_velo"]
const LOWC := ["b_konus", "b_blok", "b_cuxur", "b_yesik"]
const HANG := ["b_slaqbaum", "b_temir", "b_banner"]
const CARS := ["c_sari", "c_taksi", "c_marsrut"]
const TOWN := ["b_konus", "b_blok", "b_cuxur", "b_yesik", "b_konus", "b_blok", "b_cuxur", "b_yesik", "b_makara", "b_slaqbaum", "b_temir", "b_banner", "c_sari", "c_taksi", "c_marsrut", "c_avtobus", "c_yuk", "c_moped", "c_sari", "c_taksi", "piyada1", "piyada2", "pisik"]
var warm: Array = []       # şəhər obyektləri: kadr-kadr hazırlanır
var town := false          # düzülüşlər artıq şəhərinkidir
const LOW := ["o_haybale", "o_logs", "o_hurdle", "o_melons", "o_barrel", "o_rocks"]
var pool := {}
var live: Array[Obj] = []
var cursor := -40.0
var item_in := 90.0
var bag: Array = []
const L := Player.LANE

func reset() -> void:
	for o in live: _free(o)
	town = false; easy_z = 1.0e9; live.clear(); cursor = -34.0; item_in = 70.0; bag = ["goat", "traktor", "cart", "hens", "velo", "beam", "sheep", "low"] # hər oyunun başlanğıcı (sondan oxunur)

func prewarm() -> void:
	for k in OBST:
		if k[0] in ["b", "v"]: continue
		_back(k, _new(k))
		if not k in ["o_beam", "o_washline"]: _back(k, _new(k))
	for k in Animal.DEF:
		if k in TOWN: continue
		for i in (4 if k in ["qoyun", "toyuq"] else 2): _back(k, _new(k))
	for k in Vehicle.DEF:
		if k[1] != "_": _back(k, _new(k))
	_back("traktor", _new("traktor"))
	for i in 40: _back("i_coin", _new("i_coin"))
	for k in ["i_heart", "i_magnet", "i_tea", "i_nar", "i_double", "i_skeyt"]: _back(k, _new(k))

func prewarm_town(now := false) -> void: # şəhərin maneə və maşınları yalnız lazım olanda yaddaşa alınır
	if warm.is_empty() and not pool.has("b_konus"): warm = TOWN.duplicate()
	while not warm.is_empty():
		var k: String = warm.pop_back(); _back(k, _new(k))
		if not now: return

func prewarm_bulvar(now := false) -> void:
	if not pool.has("v_skamya") and not "v_skamya" in warm: warm = BULV + warm
	while not warm.is_empty():
		var k: String = warm.pop_back(); _back(k, _new(k))
		if not now: return

func _new(k: String) -> Node3D:
	var n: Node3D
	if Animal.DEF.has(k): n = Animal.new(); n.setup(k)
	elif Vehicle.DEF.has(k): n = Vehicle.new(); n.setup(k)
	elif k in Ride.ITEM: n = Ride.make(Ride.ITEM.find(k))
	else: n = Mats.make(k, k[0] in ["o", "b", "v"])
	add_child(n); return n
func _back(k: String, n: Node3D) -> void:
	n.visible = false; n.process_mode = Node.PROCESS_MODE_DISABLED
	if not pool.has(k): pool[k] = []
	pool[k].append(n)
func _take(k: String) -> Node3D:
	var n: Node3D = pool[k].pop_back() if pool.has(k) and not pool[k].is_empty() else _new(k)
	n.visible = true; n.process_mode = Node.PROCESS_MODE_INHERIT; n.scale = Vector3.ONE; n.rotation = Vector3.ZERO; return n
func _free(o: Obj) -> void: _back(o.kind, o.node)

func _add(k: String, group: String, p: Vector3) -> Obj:
	var o := Obj.new(); o.kind = k; o.group = group; o.node = _take(k); o.pos = p; o.node.position = p; o.base_y = p.y; live.append(o); return o
func solid(k: String, lane: float, z: float) -> void:
	var o := _add(k, "solid", Vector3(lane * L, 0, z)); var d: Array = OBST[k]; o.hx = d[0]; o.hz = d[1]; o.y0 = d[2]; o.y1 = d[3]
	if k in ["o_rocks", "o_melons", "o_haybale"]: o.node.rotation.y = randf_range(-0.12, 0.12)
func animal(k: String, x: float, z: float, tx := 0.0, along := false) -> void:
	var es: float = get_parent().world.seat_side(z) if not town else 0.0 # ağsaqqallar oturan tərəf: heyvan oradan çıxmır, ora keçmir
	if es != 0.0 and absf(x) > 2.5:
		var same := signf(x) == signf(tx); x = -es * absf(x)
		if absf(tx) > 2.5: tx = -es * absf(tx) if same else es * L
	var o := _add(k, "animal", Vector3(x, 0, z)); var a := o.node as Animal; a.begin(o.pos, tx); a.flag = along
	o.hx = a.d.hx; o.hz = a.d.hz; o.y0 = 0.0; o.y1 = a.d.h
func vehicle(k: String, lane: float, z: float, zig := false) -> void:
	var o := _add(k, "vehicle", Vector3(lane * L, 0, z)); var v := o.node as Vehicle; v.begin(o.pos, zig); o.hx = v.d.hx; o.hz = v.d.hz; o.y0 = 0.0; o.y1 = v.d.h
func coin(lane: float, z: float, y := 0.75) -> void:
	var o := _add("i_coin", "coin", Vector3(lane * L, y, z)); o.hx = 0.55; o.hz = 0.45; o.y0 = -0.5; o.y1 = 0.5
func line(lane: int, z: float, n := 6, arc := false) -> void:
	for i in n: coin(lane, z - i * 1.7, 0.75 + (sin(float(i) / (n - 1) * PI) * 1.35 if arc else 0.0))
func item(k: String, lane: int, z: float) -> void:
	if k == "i_velo": easy_z = z - 290.0
	var o := _add(k, "item", Vector3(lane * L, 1.0, z)); o.hx = 0.75; o.hz = 0.5; o.y0 = -0.9; o.y1 = 0.7

func meet(k: String, lane: float, z: float, zig := false) -> void: # şəhər maşını: oyunçu ilə z civarında görüşür
	vehicle(k, lane, z - Vehicle.DEF[k].v * 3.6 - Vehicle.DEF[k].hz, zig)

var hang_i := 0
var easy_z := 1.0e9 # velosipeddən sonra yolu tam kəsən maneə çıxmır ki, tarazlıq saxlamaq mümkün olsun
var ride_i := 1 # bulvarda növbəti minik
func _hang() -> String: hang_i += 1; return HANG[hang_i % 3] # üç növ növbə ilə çıxır

func _pick_town(m: float) -> String: # hissə artdıqca maşın çoxalır
	if bag.is_empty():
		var p := Route.part(m); bag = ["low", "low2", "hang", "tall", "car", "car", "car_low", "ped", "cat", "moped", "velo"]
		if p >= 1: bag.append_array(["truck", "car2", "hang_low"])
		if p >= 2: bag.append_array(["bus", "car_low", "low3", "moped_car"]); bag.erase("low")
		if p >= 3: bag.append_array(["ped2", "bus_car", "car2", "hang_low"]); bag.erase("cat")
		if p >= 4: bag.append_array(["bus_car", "ped_car", "low3", "truck_low"]); bag.erase("velo")
		if p >= 5: bag.append_array(["car2", "ped_car", "hang_low", "bus_car"]); bag.erase("tall")
		bag.shuffle()
	return bag.pop_back()

func _town(m: float, z: float, a: int, b: int, c: int, side: float, speed: float) -> float: # əlavə ara qaytarır; ən azı bir zolaq həmişə keçilir
	var lo := func() -> String: return LOWC.pick_random()
	var car: String = CARS.pick_random(); var ped: String = ["piyada1", "piyada2"].pick_random()
	match _pick_town(m):
		"low": solid(lo.call(), a, z); line(a, z + 4.2, 6, true)
		"low2": solid(lo.call(), a, z); solid(lo.call(), b, z); line(c, z + 5.0, 7)
		"hang": solid(_hang(), 0, z); line(a, z + 4.0, 5)
		"tall": solid("b_makara", a, z); solid(lo.call(), b, z - 1.0); line(c, z + 4.0, 6)
		"car": meet(car, a, z, m > 700.0 and randf() < 0.35); line(b, z + 3.0, 7); return 13.0
		"truck": meet("c_yuk", a, z); line(c, z + 3.0, 8); return 14.0
		"bus": meet("c_avtobus", a, z); line(c, z + 3.0, 8); return 15.0
		"car_low": meet(car, a, z); solid(lo.call(), b, z); line(c, z + 3.0, 6); return 13.0
		"truck_low": meet("c_yuk", a, z); solid(lo.call(), b, z); line(c, z + 3.0, 6); return 14.0
		"car2": meet(car, a, z); meet(CARS.pick_random(), b, z - 3.0); line(c, z + 3.0, 8); return 16.0
		"bus_car": meet("c_avtobus", a, z); meet(car, b, z - 2.0); line(c, z + 3.0, 9); return 17.0
		"moped": meet("c_moped", a, z, m > 300.0 and randf() < 0.6); line(b, z + 2.0, 6); return 11.0
		"moped_car": meet(car, a, z); meet("c_moped", b, z - 2.0); line(c, z + 3.0, 7); return 14.0
		"velo": vehicle(["velo1", "velo2", "velo3"].pick_random(), a, z - 9.0, randf() < 0.4); line(b, z + 2.0, 6); return 9.0
		"ped": animal(ped, side * 4.6, z, -side * 5.4); line([-1, 1].pick_random(), z - 7.0, 5); return 5.0
		"ped2": animal("piyada1", side * 4.6, z, -side * 5.4); animal("piyada2", -side * 5.6, z - 7.0, side * 5.4); return 11.0
		"ped_car": animal(ped, side * 4.6, z, -side * 5.4); meet(car, side, z - 12.0); line(int(-side), z - 12.0, 5); return 22.0
		"cat": animal("pisik", side * 4.4, z, -side * 5.0); line(a, z - 5.0, 6)
		"low3":
			for l in 3: solid(LOWC[(l + a + 1) % 4], l - 1, z)
			line(a, z + 4.2, 6, true)
		"hang_low": solid(_hang(), 0, z); solid(lo.call(), a, z - speed * 0.95); solid(lo.call(), b, z - speed * 0.95); line(c, z - speed * 0.5, 6); return speed * 0.9
	return 0.0

func _pick_bulvar(m: float) -> String:
	if bag.is_empty():
		bag = ["low", "low2", "hang", "hang", "kafe", "samokat", "samokat", "velo", "ped", "cat", "qatar"]
		if m > 500.0: bag.append_array(["samokat2", "hang_low", "kafe2", "qatar_low"]); bag.erase("cat")
		if m > 1000.0: bag.append_array(["low3", "samokat_velo", "ped2", "kafe2"]); bag.erase("low")
		if m > 1500.0: bag.append_array(["samokat2", "hang_low", "qatar_low", "samokat_velo"]); bag.erase("velo")
		bag.shuffle()
	return bag.pop_back()

func _bulvar(m: float, z: float, a: int, b: int, c: int, side: float, speed: float) -> float: # ən azı bir zolaq həmişə keçilir
	var lo := func() -> String: return LOWV.pick_random()
	var tall: String = ["v_kafe", "v_dondurma"].pick_random(); var sam: String = ["v_samokat", "v_samokat2"].pick_random(); var ped: String = ["piyada1", "piyada2"].pick_random(); var hng: String = ["v_lent", "v_isiqlar"][hang_i % 2]
	var pat := _pick_bulvar(m)
	if z > easy_z and easy_z < 1.0e8: pat = {"hang": "low2", "low3": "kafe2", "hang_low": "samokat"}.get(pat, pat)
	if pat in ["hang", "hang_low"]: hang_i += 1
	match pat:
		"low": solid(lo.call(), a, z); line(a, z + 4.2, 6, true)
		"low2": solid(lo.call(), a, z); solid(lo.call(), b, z); line(c, z + 5.0, 7)
		"hang": solid(hng, 0, z); line(a, z + 4.0, 5)
		"kafe": solid(tall, a, z); line(a, z + 5.5, 7, true); solid(lo.call(), b, z - 1.0)
		"kafe2": solid("v_kafe", a, z); solid("v_dondurma", b, z - 1.5); line(c, z + 4.0, 7)
		"samokat": meet(sam, a, z, m > 200.0 and randf() < 0.5); line(b, z + 2.0, 6); return 9.0
		"samokat2": meet("v_samokat", a, z); meet("v_samokat2", b, z - 4.0); line(c, z + 2.0, 7); return 12.0
		"velo": vehicle(["velo1", "velo2", "velo3"].pick_random(), a, z - 9.0, randf() < 0.5); line(b, z + 2.0, 6); return 9.0
		"samokat_velo": meet(sam, a, z); vehicle(["velo1", "velo2", "velo3"].pick_random(), b, z - 11.0); line(c, z + 2.0, 7); return 12.0
		"qatar": meet("v_qatar", a, z); line(c, z + 3.0, 8); return 14.0
		"qatar_low": meet("v_qatar", a, z); solid(lo.call(), b, z); line(c, z + 3.0, 7); return 14.0
		"ped": animal(ped, side * 4.6, z, -side * 5.4); line([-1, 1].pick_random(), z - 7.0, 5); return 5.0
		"ped2": animal("piyada1", side * 4.6, z, -side * 5.4); animal("piyada2", -side * 5.6, z - 7.0, side * 5.4); return 11.0
		"cat": animal("pisik", side * 4.4, z, -side * 5.0); line(a, z - 5.0, 6)
		"low3":
			for l in 3: solid(LOWV[(l + a + 1) % 3], l - 1, z)
			line(a, z + 4.2, 6, true)
		"hang_low": solid(hng, 0, z); solid(lo.call(), a, z - speed * 0.95); solid(lo.call(), b, z - speed * 0.95); line(c, z - speed * 0.5, 6); return speed * 0.9
		# demo: üç minik dalbadal
		"skuter": item("i_skuter", 0, z + 4.0); line(0, z, 5)
		"skeyt": item("i_skeyt", 0, z + 4.0); line(0, z, 5)
		"minik_velo": item("i_velo", 0, z + 4.0); line(0, z, 5)
	return 0.0

func _pick(dist: float) -> String: # məsafə artdıqca çətin düzülüşlər çoxalır
	if bag.is_empty():
		bag = ["low", "low2", "beam", "cart", "sheep", "lamb", "cow", "calf", "horse", "donkey", "goat", "hens", "rooster", "dog", "wash", "velo", "velo", "traktor", "traktor"]
		if dist > 350.0: bag.append_array(["mix", "sheep2", "velo2", "qosqu", "traktor", "traktor_low"])
		if dist > 800.0: bag.append_array(["traktor2", "velo_traktor", "low3", "velo2", "beam_low", "traktor_low"]); bag.erase("hens"); bag.erase("low")
		if dist > 1500.0: bag.append_array(["traktor2", "velo_traktor", "low3", "beam_low", "mix"]); bag.erase("rooster"); bag.erase("sheep"); bag.erase("lamb")
		bag.shuffle()
	return bag.pop_back()

static func tempo(dist: float) -> float: return lerpf(1.2, 0.86, clampf(dist / 2200.0, 0.0, 1.0)) # düzülüşlər arası vaxt, san

func generate(pz: float, speed: float, dist: float) -> void:
	var w: World = get_parent().world
	while cursor > pz - 125.0:
		if w.city(cursor - 14.0) and not town: # kənd bitdi: keçiddə yol bir az boşdur
			town = true; bag = ["low", "samokat", "hang", "ped", "low2", "kafe", "samokat", "low"] if Route.bul else ["car", "cat", "ped", "low", "car", "low2", "hang", "low"]; cursor = minf(cursor, w.gate - 22.0) if w.gate < 1.0e8 else cursor
		var z := cursor; var ls := [-1, 0, 1]; ls.shuffle(); var a: int = ls[0]; var b: int = ls[1]; var c: int = ls[2]; var gap := speed * tempo(dist) + 6.0; var side: float = [-1.0, 1.0].pick_random()
		if town:
			var m := w.route(cursor)
			if Route.bul:
				if m > Route.BUL_LEN - 70.0: return
				gap = speed * lerpf(1.15, 0.95, m / Route.BUL_LEN) + 7.0; gap += _bulvar(m, z, a, b, c, side, speed); _bonus(gap, z); cursor -= gap + randf_range(0.0, 5.0); continue
			if m > Route.LEN - 55.0: return # 28 Mall-ın qabağında yol açıqdır
			gap = speed * lerpf(1.18, 0.92, clampf(m / Route.LEN, 0.0, 1.0)) + 7.0; gap += _town(m, z, a, b, c, side, speed); _bonus(gap, z); cursor -= gap + randf_range(0.0, 5.0); continue
		match _pick(dist) if dist > 25.0 or cursor < -60.0 else "low":
			"low": solid(LOW.pick_random(), a, z); line(a, z + 4.2, 6, true)
			"low2": solid(LOW.pick_random(), a, z); solid(LOW.pick_random(), b, z); line(c, z + 5.0, 7)
			"skeyt": item("i_skeyt", 0, z + 6.0); line(0, z + 2.0, 5) # demo
			"beam": solid("o_beam", 0, z); line(a, z + 4.0, 5)
			"wash": solid("o_washline", 0, z); line(b, z + 4.0, 5)
			"cart": solid("o_cart", a, z); solid(LOW.pick_random(), b, z - 1.0); line(c, z + 4.0, 6)
			"sheep":
				for i in 2: animal("qoyun", a * L + randf_range(-0.25, 0.25), z - i * 1.7)
				animal("qoyun", b * L + randf_range(-0.3, 0.3), z - 1.2); line(c, z + 3.0, 6)
			"sheep2": animal("qoyun", a * L, z); animal("quzu", a * L + 0.5, z - 1.4); animal("qoyun", b * L, z - speed * 1.1); line(c, z, 5); gap += speed * 0.9
			"lamb":
				for i in 3: animal("quzu", side * (4.0 + i * 0.7), z - i * 1.3, -side * 5.0)
				line(a, z + 2.0, 6)
			"cow": animal("inek", side * 3.9, z, [0.0, side * L, -side * L].pick_random()); gap += 5.0; line(a, z - 7.0, 5)
			"calf": animal("dana", side * 3.9, z, a * L); animal("inek", side * 5.6, z - 3.0, side * 4.6); gap += 3.0
			"horse": animal("at", side * 4.1, z, -side * 5.2 if randf() < 0.6 else a * L, randf() < 0.4); line(b, z + 8.0, 6); gap += 7.0
			"donkey":
				animal("essek", a * L, z)
				if randf() < 0.6: solid(LOW.pick_random(), b, z)
				line(c, z + 4.0, 6)
			"goat":
				animal("keci", a * L, z)
				if dist > 500.0: animal("keci", b * L, z - 6.0)
				gap += 4.0; line(c, z - 4.0, 5)
			"hens":
				for i in randi_range(3, 5): animal("toyuq", randf_range(-2.4, 2.4), z - randf_range(0.0, 4.0))
				line(b, z - 6.0, 5); gap -= 3.0
			"rooster":
				animal("xoruz", a * L, z)
				for i in 2: animal("toyuq", b * L + randf_range(-0.5, 0.5), z - i)
				line(c, z, 5); gap -= 3.0
			"dog": animal("it", side * 3.9, z, a * L); line(b, z - 6.0, 5); gap += speed * 0.8
			# qarşıdan gələnlər: maneə yoxdur deyə z-dən uzaqda başlayır, z civarında görüşürlər; ən azı bir zolaq həmişə açıqdır
			"velo": vehicle(["velo1", "velo2", "velo3"].pick_random(), a, z - 9.0, dist > 300.0 and randf() < 0.45); line(b, z + 2.0, 6); gap += 10.0
			"velo2": vehicle("velo1", a, z - 8.0); vehicle("velo2", b, z - 11.0); line(c, z + 2.0, 6); gap += 12.0
			"traktor": vehicle("traktor", a, z - 14.0); line(b, z + 3.0, 7); gap += 14.0
			"qosqu": vehicle("qosqu", a, z - 16.0); line(c, z + 3.0, 8); gap += 18.0
			"traktor_low": vehicle("traktor", a, z - 14.0); solid(LOW.pick_random(), b, z); line(c, z + 3.0, 6); gap += 13.0
			"traktor2": vehicle("traktor", a, z - 14.0); vehicle("qosqu", b, z - 17.0); line(c, z + 3.0, 9); gap += 18.0
			"velo_traktor": vehicle("traktor", a, z - 14.0); vehicle(["velo1", "velo2", "velo3"].pick_random(), b, z - 11.0); line(c, z + 3.0, 7); gap += 14.0
			"low3": # üç zolaq da bağlıdır: tullanmaq lazımdır
				for l in 3: solid(["o_haybale", "o_hurdle", "o_logs"][l], l - 1, z)
				line(a, z + 4.2, 6, true)
			"beam_low": solid("o_beam", 0, z); solid(LOW.pick_random(), a, z - speed * 0.95); solid(LOW.pick_random(), b, z - speed * 0.95); line(c, z - speed * 0.5, 6); gap += speed * 0.9
			"mix": solid("o_cart", a, z); animal("essek" if randf() < 0.5 else "qoyun", b * L, z - 1.0); line(c, z + 4.0, 6)
		_bonus(gap, z); cursor -= gap + randf_range(0.0, 5.0)

func _bonus(gap: float, z: float) -> void:
	item_in -= gap
	if item_in <= 0.0 and Route.bul: # bulvarda miniklər növbə ilə, tez-tez çıxır
		var k: String = Ride.ITEM[ride_i % 3] if randf() < 0.62 else ["i_nar", "i_magnet", "i_tea", "i_double", "i_heart"].pick_random()
		if k in Ride.ITEM: ride_i += 1
		item(k, [-1, 0, 1].pick_random(), z - gap * 0.5); item_in = randf_range(80.0, 125.0)
	elif item_in <= 0.0: item(["i_nar", "i_nar", "i_skeyt", "i_skeyt", "i_magnet", "i_tea", "i_double", "i_heart"].pick_random(), [-1, 0, 1].pick_random(), z - gap * 0.5); item_in = randf_range(95.0, 150.0)

func tick(dt: float, p: Player, magnet: bool) -> void:
	var pz := p.position.z; var tm := Time.get_ticks_msec() * 0.001; var i := live.size() - 1
	while i >= 0:
		var o := live[i]
		if o.group == "animal": (o.node as Animal).tick(dt, pz, p.position.x, p.speed); o.pos = o.node.position
		elif o.group == "vehicle": (o.node as Vehicle).tick(dt, pz, p.speed); o.pos = o.node.position
		elif o.group == "coin" or o.group == "item":
			if magnet and o.group == "coin" and pz - o.pos.z < 13.0 and pz - o.pos.z > -2.0: o.pull = true
			if o.pull: o.pos = o.pos.move_toward(p.position + Vector3(0, 1.0, 0), dt * (p.speed + 14.0))
			o.node.position = o.pos if o.group == "coin" else o.pos + Vector3(0, sin(tm * 3.0) * 0.12, 0); o.node.rotation.y = tm * 3.2 + o.base_y + o.pos.z * 0.2
			if o.kind == "i_skeyt": o.node.scale = Vector3.ONE * 1.45; o.node.rotation.x = -0.55
			elif o.kind in Ride.ITEM: o.node.position.y -= 0.72; o.node.scale = Vector3.ONE * 1.1; o.node.rotation.y = tm * 1.8 + o.pos.z
		if o.pos.z > pz + (16.0 if o.kind == "it" else 8.0) or o.node.position.z < pz - 170.0: _free(o); live.remove_at(i)
		i -= 1

func engine(pz: float) -> float: # ən yaxın traktorun səs gücü (mənfi: artıq arxadadır)
	var g := 0.0
	for o in live:
		if o.group == "vehicle" and o.kind in ["traktor", "qosqu"]:
			var d := pz - o.pos.z; var v := clampf(1.0 - absf(d) / (48.0 if d > 0.0 else 14.0), 0.0, 1.0)
			if v > absf(g): g = v if d > 0.0 else -v
	return g

func remove(o: Obj) -> void: _free(o); live.erase(o)
