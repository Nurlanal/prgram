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
var time_mode := 0     # 0 avto, 1 gündüz, 2 gecə
var rain_mode := 0     # 0 avto, 1 yağış, 2 yağışsız
const KEYS := ["record", "record_m", "coins", "runs", "music", "sound", "quality", "time_mode", "rain_mode"]

func _ready() -> void:
	var c := ConfigFile.new()
	if c.load(PATH) == OK:
		for k in KEYS: set(k, c.get_value("miris", k, get(k)))

func store() -> void:
	var c := ConfigFile.new()
	for k in KEYS: c.set_value("miris", k, get(k))
	c.save(PATH)
