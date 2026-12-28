extends Node
## Rekord, pul və ayarlar – yalnız cihazın yaddaşında (user://) saxlanır.
const PATH := "user://miris.cfg"
var record := 0
var record_m := 0
var coins := 0
# 2-ci səviyyə: ayrıca rekord, ən yaxşı ulduz və vaxt
var record2 := 0
var record2_m := 0
# 3-cü səviyyə: Bulvar
var record3 := 0
var record3_m := 0
var runs := 0
var music := true
var sound := true
var blur := true       # hərəkət bulanıqlığı
var quality := -1      # -1 avto, 0 aşağı, 1 orta, 2 yüksək, 3 ultra
var safe := 0          # qrafika uyğunluğu: 0 tam, 1..4 bu cihazda səhnəni qaraldan effektlər söndürülüb (Guard)
var bad: Array = []    # bu telefonda qəza verən hissələr: şeyder adları və "ses" (Boot)
var lvl := 0       # şeyder səviyyəsi (Mats.src)
var app := ""      # yaddaşı yazan versiya
var time_mode := 0     # 0 avto, 1 gündüz, 2 gecə, 3 axşam
var weather := 0       # 0 avto, 1 günəşli, 2 buludlu, 3 dumanlı, 4 yağışlı, 5 tufan, 6 qarlı (World.WX)
# səs səviyyələri 0..10; 7 = adi, 10 = iki dəfə güclü (Sfx.gain)
var v_music := 7
var v_voice := 7   # Miriş və ağsaqqallar
var v_animal := 7
var v_road := 7    # traktor, velosiped
var v_nature := 7  # quşlar, gecə, yağış, göy gurultusu
var v_fx := 7      # pul, addım, tullanma, zərbə, düymə
var worn: Array = [0, 0, 0, 0]          # geyilən: papaq, pencək, şalvar, ayaqqabı (Dress.ITEMS)
var owned: Array = [[0], [0], [0], [0]]  # alınanlar
# gündəlik tapşırıqlar (Quest)
var q_day := ""
var q_list: Array = []
var q_streak := 0      # ardıcıl neçə gün hamısı bitirilib
var q_last := ""       # hamısı bitirilən axırıncı gün
const LEVELS := ["v_music", "v_voice", "v_animal", "v_road", "v_nature", "v_fx"]
const KEYS := ["record", "record_m", "record2", "record2_m", "record3", "record3_m", "coins", "runs", "music", "sound", "quality", "blur", "safe", "bad", "lvl", "app", "time_mode", "weather", "v_music", "v_voice", "v_animal", "v_road", "v_nature", "v_fx", "worn", "owned", "q_day", "q_list", "q_streak", "q_last"]

func _ready() -> void:
	Boot.begin(); var c := ConfigFile.new()
	if c.load(PATH) == OK:
		for k in KEYS: set(k, c.get_value("miris", k, get(k)))
		if not c.has_section_key("miris", "weather"): weather = [0, 4, 1][clampi(c.get_value("miris", "rain_mode", 0), 0, 2)] # köhnə ayar
		weather = clampi(weather, 0, 6); time_mode = clampi(time_mode, 0, 3); safe = clampi(safe, 0, 4)
		if not bad is Array: bad = []
		for k in LEVELS: set(k, clampi(int(get(k)), 0, 10))
		lvl = clampi(int(lvl), 0, 3); _fix_dress()
		q_day = str(q_day); q_last = str(q_last); q_streak = maxi(int(q_streak), 0) if q_streak is int else 0
		if not Quest.valid(q_list): q_list = []
	Boot.fresh(); Quest.roll()

func _fix_dress() -> void: # köhnə və ya zədəli yaddaş oyunu poza bilməz
	if worn.size() != 4: worn = [0, 0, 0, 0]
	if owned.size() != 4: owned = [[0], [0], [0], [0]]
	for s in 4:
		var o: Array = owned[s] if owned[s] is Array else []; o = o.filter(func(i: Variant) -> bool: return i is int and i >= 0 and i < Dress.ITEMS[s].size())
		if not 0 in o: o.append(0)
		owned[s] = o; worn[s] = worn[s] if worn[s] is int and worn[s] in o else 0

func give(slot: int, i: int) -> bool: # hədiyyə geyim; təzədirsə true
	if i in owned[slot]: return false
	owned[slot].append(i); return true

func store() -> void:
	var c := ConfigFile.new()
	for k in KEYS: c.set_value("miris", k, get(k))
	c.save(PATH)
