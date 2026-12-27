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
const KEYS := ["record", "record_m", "coins", "runs", "music", "sound", "quality", "time_mode", "weather"]

func _ready() -> void:
	var c := ConfigFile.new()
	if c.load(PATH) == OK:
		for k in KEYS: set(k, c.get_value("miris", k, get(k)))
		if not c.has_section_key("miris", "weather"): weather = [0, 4, 1][clampi(c.get_value("miris", "rain_mode", 0), 0, 2)] # köhnə ayar
		weather = clampi(weather, 0, 6); time_mode = clampi(time_mode, 0, 3)

func store() -> void:
	var c := ConfigFile.new()
	for k in KEYS: c.set_value("miris", k, get(k))
	c.save(PATH)
