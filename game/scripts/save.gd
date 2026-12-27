extends Node
## Rekord, pul və ayarlar – yalnız cihazın yaddaşında (user://) saxlanır.
const PATH := "user://miris.cfg"
var record := 0
var record_m := 0
var coins := 0
var runs := 0
var music := true
var sound := true
var quality := -1      # -1 avto, 0 aşağı, 1 orta, 2 yüksək
var time_mode := 0     # 0 avto, 1 gündüz, 2 gecə, 3 axşam
var weather := 0       # 0 avto, 1 günəşli, 2 buludlu, 3 dumanlı, 4 yağışlı, 5 tufan, 6 qarlı (World.WX)
# səs səviyyələri 0..10; 7 = adi, 10 = iki dəfə güclü (Sfx.gain)
var v_music := 7
var v_voice := 7   # Miriş və ağsaqqallar
var v_animal := 7
var v_road := 7    # traktor, velosiped
var v_nature := 7  # quşlar, gecə, yağış, göy gurultusu
var v_fx := 7      # pul, addım, tullanma, zərbə, düymə
const LEVELS := ["v_music", "v_voice", "v_animal", "v_road", "v_nature", "v_fx"]
const KEYS := ["record", "record_m", "coins", "runs", "music", "sound", "quality", "time_mode", "weather", "v_music", "v_voice", "v_animal", "v_road", "v_nature", "v_fx"]

func _ready() -> void:
	var c := ConfigFile.new()
	if c.load(PATH) == OK:
		for k in KEYS: set(k, c.get_value("miris", k, get(k)))
		if not c.has_section_key("miris", "weather"): weather = [0, 4, 1][clampi(c.get_value("miris", "rain_mode", 0), 0, 2)] # köhnə ayar
		weather = clampi(weather, 0, 6); time_mode = clampi(time_mode, 0, 3)
		for k in LEVELS: set(k, clampi(int(get(k)), 0, 10))

func store() -> void:
	var c := ConfigFile.new()
	for k in KEYS: c.set_value("miris", k, get(k))
	c.save(PATH)
