extends Node
## Səs meneceri: effekt hovuzu, musiqi, kənd fonu və yağış.
var streams := {}
var pool: Array[AudioStreamPlayer] = []
var idx := 0
var music: AudioStreamPlayer
var day: AudioStreamPlayer
var nightp: AudioStreamPlayer
var rain: AudioStreamPlayer
var engine: AudioStreamPlayer
var motor := 0.0 # traktorun yaxınlığı: >0 qarşıda, <0 arxada
var night := 0.0
var wet := 0.0
var duck := 1.0
const NAMES := ["m_ay", "m_vay", "m_hop", "m_uf", "m_laugh", "m_hehe", "m_ey", "m_angry", "m_oy", "m_wow", "m_salam", "m_allah", "a_xeyir", "qoyun", "quzu", "inek", "dana", "at", "essek", "keci", "toyuq", "toyuq2", "xoruz", "it", "inek_b", "keci_b", "keci_c", "xoruz_b", "qoyun_r", "quzu_r", "quzu_r2", "quzu_r3", "essek_r", "it_r", "it_r2", "it_r3", "toyuq_r", "toyuq_r2", "toyuq2_r",
	"coin", "power", "jump", "slide", "step0", "step1", "crash", "bonk", "click", "over", "record", "stars", "siqnal", "zeng", "goy"]

const VAR := {"inek": ["inek", "inek_b"], "keci": ["keci", "keci_b", "keci_c"], "xoruz": ["xoruz", "xoruz_b"],
	"qoyun": ["qoyun_r"], "quzu": ["quzu_r", "quzu_r2", "quzu_r3"], "essek": ["essek_r"], "it": ["it_r", "it_r2", "it_r3"], "toyuq": ["toyuq_r", "toyuq_r2"], "toyuq2": ["toyuq2_r"]} # real səslərin variantları
# sahib istəmədi: Mirişin sintez nidaları və ulduz cingiltisi. Real yazı gələndə ad buradan silinir.
const OFF := ["m_ay", "m_vay", "m_hop", "m_uf", "m_laugh", "m_hehe", "m_ey", "m_angry", "m_oy", "m_wow", "stars"]
var last := {}

static func gain(level: int) -> float: return pow(level / 7.0, 1.9)

static func group(n: String) -> String: # hər səsin hansı səviyyə ilə idarə olunduğu
	if n.begins_with("m_") or n.begins_with("a_"): return "v_voice"
	if n in ["siqnal", "zeng"]: return "v_road"
	if n == "goy": return "v_nature"
	if n in ["coin", "power", "jump", "slide", "step0", "step1", "crash", "bonk", "click", "over", "record", "stars"]: return "v_fx"
	return "v_animal"

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var lim := AudioEffectHardLimiter.new(); lim.ceiling_db = -0.5; AudioServer.add_bus_effect(0, lim) # səslər artırılanda xırıltı olmasın
	for n in NAMES:
		var f := "res://audio/%s.ogg" % n; streams[n] = load(f) if ResourceLoader.exists(f) and not n in OFF else null
	for i in 14:
		var p := AudioStreamPlayer.new(); add_child(p); pool.append(p)
	music = _loop("music"); day = _loop("amb_day"); nightp = _loop("amb_night"); rain = _loop("rain"); engine = _loop("traktor")

func _loop(n: String) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://audio/%s.ogg" % n)
	s.loop = true; p.stream = s; p.volume_db = -80.0; add_child(p); return p

func start_beds() -> void:
	for p in [music, day, nightp, rain, engine]:
		if not p.playing: p.play()

func play(n: String, vol := 0.0, pitch := 1.0) -> void:
	var g := gain(Save.get(group(n)))
	if not Save.sound or g <= 0.0: return
	if VAR.has(n): # eyni səs dalbadal təkrarlanmasın
		var o: Array = VAR[n].filter(func(q: String) -> bool: return streams.get(q) != null)
		if o.size() > 1: o.erase(last.get(n, ""))
		if o.size() > 0: var c: String = o.pick_random(); last[n] = c; n = c
	if streams.get(n) == null: return
	var p := pool[idx]; idx = (idx + 1) % pool.size()
	p.stream = streams[n]; p.volume_db = vol + linear_to_db(g); p.pitch_scale = pitch; p.play()

func _process(dt: float) -> void:
	var on := 1.0 if Save.sound else 0.0; var nat := on * gain(Save.v_nature)
	_fade(music, (0.30 * gain(Save.v_music) if Save.music else 0.0) * duck, dt); _fade(day, 0.50 * (1.0 - night) * (1.0 - wet * 0.8) * nat, dt)
	_fade(nightp, 0.45 * night * (1.0 - wet * 0.7) * nat, dt); _fade(rain, 0.55 * wet * nat, dt); _motor(dt, on * gain(Save.v_road))

func _motor(dt: float, on: float) -> void:
	_fade(engine, absf(motor) * absf(motor) * 0.9 * on * (0.0 if get_tree().paused else 1.0), dt * 2.0); engine.pitch_scale = lerpf(engine.pitch_scale, 1.06 if motor >= 0.0 else 0.92, minf(1.0, dt * 5.0))

func _fade(p: AudioStreamPlayer, target: float, dt: float) -> void:
	p.volume_db = linear_to_db(maxf(0.0001, lerpf(db_to_linear(p.volume_db), target, minf(1.0, dt * 3.0))))
