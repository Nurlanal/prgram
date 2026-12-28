class_name Quest
## Gündəlik tapşırıqlar: hər gün üç yeni (asan, orta, çətin). Hamısı cihazda hesablanır, internet lazım deyil.
## Tapşırıq: [növ, hədəf, mükafat ₼, gedişat, 0 davam edir / 1 mükafat alınıb]. Yaddaşı Save.q_* saxlayır.
const TXT := {"coin": "%s pul yığ", "dist": "Cəmi %s m qaç", "clean": "Bir dəfə də yıxılmadan %s m qaç", "near": "%s dəfə təhlükədən ucuz qurtar", "jump": "%s maneənin üstündən tullan", "slide": "%s dəfə tir, ip və ya lövhənin altından sürüş", "item": "%s hədiyyə götür: nar, çay, skeyt, maqnit", "salam": "%s dəfə ağsaqqallara salam ver", "bouquet": "Gəlinin buketindən %s dəfə yayın", "score": "Bir qaçışda %s xal topla", "city": "Kənddən qaçıb Bakıya çat", "mall": "28 Malla çat, ağsaqqalla görüş"}
const POOL := [
	[["coin", 80], ["coin", 120], ["dist", 600], ["dist", 900], ["jump", 8], ["salam", 2], ["item", 2], ["slide", 2]],
	[["coin", 300], ["dist", 2000], ["near", 8], ["slide", 6], ["bouquet", 2], ["clean", 500], ["jump", 20], ["item", 5], ["salam", 4], ["score", 1500]],
	[["city", 1], ["clean", 1000], ["score", 4000], ["near", 20], ["dist", 4000], ["bouquet", 5], ["coin", 700], ["mall", 1]]]
const PAY := [40, 80, 150]
const BEST := ["clean", "score"] # cəm yox, ən yaxşı nəticə sayılır
const ALL := 100                 # üçü də bitəndə əlavə mükafat; hər ardıcıl gün üçün +20 (7 günədək)
static var fresh: Array = []     # bu an tamamlananlar (ekranda yazılsın deyə)

static func today() -> String: return Time.get_date_string_from_system()
static func _days(d: String) -> int: return int(Time.get_unix_time_from_datetime_string(d + "T00:00:00") / 86400) if d.length() == 10 else -1

static func roll(day := today()) -> bool: # gün dəyişibsə yeni tapşırıqlar; saat bir gün geri çəkilibsə köhnələr qalır
	var gap := _days(day) - _days(Save.q_day)
	if valid(Save.q_list) and Save.q_day.length() == 10 and (gap == 0 or gap == -1): return false
	for i in Save.q_list.size() if valid(Save.q_list) else 0: claim(i, false) # alınması unudulan mükafat itmir
	if _days(day) - _days(Save.q_last) != 1: Save.q_streak = 0
	Save.q_day = day; Save.q_list = make(day); fresh.clear(); Save.store(); return true

static func make(day: String) -> Array:
	var r := RandomNumberGenerator.new(); r.seed = hash("miris" + day); var o := []; var used := []
	for k in 3:
		var p: Array = POOL[k].filter(func(q: Array) -> bool: return not q[0] in used); var q: Array = p[r.randi() % p.size()]
		used.append(q[0]); o.append([q[0], q[1], PAY[k], 0.0, 0])
	return o

static func valid(l: Variant) -> bool: # zədəli yaddaş oyunu pozmasın
	if not l is Array or l.size() != 3: return false
	for q in l:
		if not q is Array or q.size() != 5 or not q[0] is String or not TXT.has(q[0]): return false
		for i in range(1, 5): if not (q[i] is int or q[i] is float) or q[i] < 0: return false
		if q[1] < 1 or q[2] > 1000: return false
	return true

static func add(kind: String, n := 1.0) -> void: # oyundakı hadisə; clean və score üçün n – indiki nəticə
	for q in Save.q_list:
		if q[0] != kind or q[3] >= q[1]: continue
		q[3] = minf(maxf(q[3], n) if kind in BEST else q[3] + n, q[1])
		if q[3] >= q[1]: fresh.append(q)

static func ready_(i: int) -> bool: return Save.q_list[i][3] >= Save.q_list[i][1] and Save.q_list[i][4] == 0
static func waiting() -> int: # alınmamış mükafatların sayı
	var n := 0
	for i in Save.q_list.size(): if ready_(i): n += 1
	return n
static func finished() -> int: return Save.q_list.filter(func(q: Array) -> bool: return q[3] >= q[1]).size()
static func bonus() -> int: return ALL + 20 * clampi((Save.q_streak if Save.q_last == Save.q_day else Save.q_streak + 1) - 1, 0, 6)

static func claim(i: int, save := true) -> int: # mükafatı verir; sonuncudursa günün əlavə mükafatı da
	if not ready_(i): return 0
	var got := int(Save.q_list[i][2]); Save.q_list[i][4] = 1
	if Save.q_last != Save.q_day and Save.q_list.all(func(q: Array) -> bool: return q[4] == 1): got += bonus(); Save.q_streak += 1; Save.q_last = Save.q_day
	Save.coins += got
	if save: Save.store()
	return got

static func text(q: Array) -> String: return TXT[q[0]] % num(int(q[1])) if TXT[q[0]].contains("%s") else TXT[q[0]]
static func num(n: int) -> String: return str(n) if n < 1000 else "%d.%03d" % [n / 1000, n % 1000]
static func left() -> String: # yeni tapşırıqlara qalan vaxt
	var t := Time.get_time_dict_from_system(); var m: int = 1440 - int(t.hour) * 60 - int(t.minute); return "%d saat %d dəq" % [m / 60, m % 60] if m >= 60 else "%d dəq" % m
