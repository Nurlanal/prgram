extends Node
## Səs: avtobuslar (açıq/qapalı əks-səda), hovuz, 3D mənbələr və maneə ilə boğulma.
const DIR := "res://audio/"
var _s := {}
var _p3: Array[AudioStreamPlayer3D] = []
var _p2: Array[AudioStreamPlayer] = []
var _i3 := 0
var _i2 := 0
var loops := {}
var mus: AudioStreamPlayer
var mus2: AudioStreamPlayer
var mus_name := ""
var space: PhysicsDirectSpaceState3D
var ear: Node3D
var indoor := 0.0
var _rv: AudioEffectReverb

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for b in ["Fx", "Mus", "Amb", "Ui"]:
		AudioServer.add_bus(); var i := AudioServer.bus_count - 1; AudioServer.set_bus_name(i, b); AudioServer.set_bus_send(i, "Master")
	_rv = AudioEffectReverb.new(); _rv.room_size = .75; _rv.damping = .6; _rv.wet = .10; _rv.dry = 1.0; _rv.hipass = .1; _rv.predelay_msec = 90
	AudioServer.add_bus_effect(AudioServer.get_bus_index("Fx"), _rv)
	var li := AudioEffectHardLimiter.new(); li.ceiling_db = -.5; AudioServer.add_bus_effect(0, li)
	for i in 24:
		var p := AudioStreamPlayer3D.new(); p.bus = "Fx"; p.max_distance = 220; p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE; add_child(p); _p3.append(p)
	for i in 10: var p := AudioStreamPlayer.new(); p.bus = "Fx"; add_child(p); _p2.append(p)
	mus = AudioStreamPlayer.new(); mus.bus = "Mus"; add_child(mus); mus2 = AudioStreamPlayer.new(); mus2.bus = "Mus"; add_child(mus2)
	Cfg.changed.connect(volumes); volumes()

func volumes() -> void:
	for k in {Master = "vol", Fx = "vol_fx", Mus = "vol_mus", Amb = "vol_amb"}:
		var v: float = Cfg.d[{Master = "vol", Fx = "vol_fx", Mus = "vol_mus", Amb = "vol_amb"}[k]]; var i := AudioServer.get_bus_index(k); AudioServer.set_bus_volume_db(i, linear_to_db(maxf(v, .0001))); AudioServer.set_bus_mute(i, v < .01)

func st(n: String) -> AudioStream:
	if not _s.has(n):
		var v: Array = []
		if ResourceLoader.exists(DIR + n + ".ogg"): v.append(load(DIR + n + ".ogg"))
		else:
			for i in range(1, 9):
				if ResourceLoader.exists(DIR + "%s_%d.ogg" % [n, i]): v.append(load(DIR + "%s_%d.ogg" % [n, i]))
		if v.is_empty(): push_warning("səs: " + n)
		_s[n] = v
	return _s[n].pick_random() if not _s[n].is_empty() else null

func play(n: String, vol := 1.0, pitch := 1.0, bus := "Fx") -> void:
	var s := st(n); if s == null: return
	var p := _p2[_i2]; _i2 = (_i2 + 1) % _p2.size(); p.stream = s; p.volume_db = linear_to_db(maxf(vol, .001)); p.pitch_scale = pitch * randf_range(.97, 1.03); p.bus = bus; p.play()

## ref – tam səs eşidilən məsafə. Maneə arxasındakı mənbə boğulur.
func at(n: String, pos: Vector3, vol := 1.0, ref := 4.0, pitch := 1.0, occl := true) -> void:
	var s := st(n); if s == null: return
	var p := _p3[_i3]; _i3 = (_i3 + 1) % _p3.size(); var cut := 20500.0; var v := vol
	if ear and is_instance_valid(ear) and ear.is_inside_tree():
		var D := ear.global_position.distance_to(pos); cut = clampf(20000.0 - D * 130.0, 2500.0, 20500.0)
		if occl and space and D > 1.5 and D < 150.0:
			var q := PhysicsRayQueryParameters3D.create(pos + Vector3.UP * .4, ear.global_position, 1)
			if not space.intersect_ray(q).is_empty(): cut = minf(cut, 1500.0); v *= .55
	p.stream = s; p.global_position = pos; p.unit_size = ref; p.volume_db = linear_to_db(maxf(v, .001)); p.attenuation_filter_cutoff_hz = cut; p.attenuation_filter_db = -30.0 if cut < 6000 else -18.0; p.pitch_scale = pitch * randf_range(.96, 1.04); p.play()

func loop(n: String, vol: float, bus := "Amb", pitch := 1.0) -> void:
	if not loops.has(n):
		var s := st(n); if s == null: return
		if s is AudioStreamOggVorbis: s.loop = true
		var p := AudioStreamPlayer.new(); p.stream = s; p.bus = bus; add_child(p); loops[n] = {p = p, v = 0.0, t = 0.0}
	loops[n].t = vol; loops[n].p.pitch_scale = pitch
	if vol > 0.0 and not loops[n].p.playing: loops[n].p.play()

func music(n: String, fade := 2.5) -> void:
	if n == mus_name: return
	mus_name = n; var o := mus; mus = mus2; mus2 = o
	create_tween().tween_property(o, "volume_db", -60.0, fade).finished.connect(func(): if mus2 == o: o.stop())
	if n != "": var s := st(n); s.loop = true; mus.stream = s; mus.volume_db = -50; mus.play(); create_tween().tween_property(mus, "volume_db", 0.0, fade)

func _process(dt: float) -> void:
	for k in loops:
		var l: Dictionary = loops[k]; l.v = lerpf(l.v, l.t, minf(1, dt * 3)); l.p.volume_db = linear_to_db(maxf(l.v, .0001))
		if l.v < .002 and l.t <= 0.0 and l.p.playing: l.p.stop()
	_rv.room_size = lerpf(.78, .28, indoor); _rv.wet = lerpf(.09, .24, indoor); _rv.predelay_msec = lerpf(90, 12, indoor)

func stop_all() -> void:
	for k in loops: loops[k].t = 0.0
