extends Node
## Parametrlər, irəliləyiş və cihazın gücünə görə qrafika səviyyəsi.
signal changed
const PATH := "user://son_movqe.json"
const Q := ["Aşağı", "Orta", "Yüksək", "Ultra"]
## hər səviyyənin dəyərləri. fps – hədəf kadr həddi (zəmanət deyil)
const PRESET := [
	{scale = .60, shadow = 0, sdist = 0.0, spot = false, post = 0, grass = .30, gfar = 24.0, view = 170.0, fps = 30, lod = 4.0, normals = false, parts = .4, msaa = 0, ai = 8},
	{scale = .75, shadow = 1024, sdist = 26.0, spot = false, post = 1, grass = .6, gfar = 32.0, view = 260.0, fps = 45, lod = 2.5, normals = true, parts = .7, msaa = 0, ai = 10},
	{scale = .90, shadow = 2048, sdist = 42.0, spot = true, post = 2, grass = .85, gfar = 42.0, view = 420.0, fps = 60, lod = 1.5, normals = true, parts = 1.0, msaa = 0, ai = 12},
	{scale = 1.0, shadow = 4096, sdist = 60.0, spot = true, post = 3, grass = 1.0, gfar = 52.0, view = 700.0, fps = 60, lod = 1.0, normals = true, parts = 1.0, msaa = 2, ai = 12}]
var d := {quality = -1, dyn_res = true, fov = 98.0, grain = true, rec = true, dirt = true, fish = .16, stab = .5, bright = 1.0,
	sens = 1.0, ads_sens = .6, gyro = false, gyro_sens = 1.0, invert = false, left = false, hud_size = 1.0, hud_alpha = .55, hud = {}, aim_assist = true,
	vol = 1.0, vol_fx = 1.0, vol_mus = .7, vol_amb = .9, subs = true, diff = 1, fps_show = false,
	mission = 0, step = 0, wave = 0, unlocked = 0, hp = 100.0, ammo = {}, seen_intro = false, post_off = false}
var auto_q := 1
var device := ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if FileAccess.file_exists(PATH):
		var j = JSON.parse_string(FileAccess.get_file_as_string(PATH))
		if j is Dictionary:
			for k in j:
				if d.has(k) and (typeof(j[k]) == typeof(d[k]) or (j[k] is float and d[k] is int)): d[k] = int(j[k]) if d[k] is int else j[k]
	auto_q = detect()
	apply.call_deferred()

func save() -> void:
	var t := PATH + ".tmp"; var f := FileAccess.open(t, FileAccess.WRITE)
	if f == null: return
	f.store_string(JSON.stringify(d)); f.close()
	DirAccess.rename_absolute(t, PATH)

func q() -> int: return auto_q if int(d.quality) < 0 else clampi(int(d.quality), 0, 3)
func p() -> Dictionary: return PRESET[q()]

## GPU adı, nüvə sayı və yaddaşa görə ilkin səviyyə. Sonra dinamik ayırdetmə real kadr vaxtına uyğunlaşır.
func detect() -> int:
	var g := RenderingServer.get_video_adapter_name().to_lower(); var mem: float = OS.get_memory_info().get("physical", 0) / 1073741824.0
	device = "%s · %d nüvə · %.1f GB" % [RenderingServer.get_video_adapter_name(), OS.get_processor_count(), mem]
	return rate(g, mem, OS.get_processor_count())

static func rate(g: String, mem: float, cores: int) -> int:
	var r := RegEx.new(); var s := 1
	r.compile("adreno.*?(\\d{3})"); var m := r.search(g)
	if m:
		var n := int(m.get_string(1))
		s = 3 if n >= 740 and n < 800 or n >= 830 else 2 if n >= 640 and n < 700 or n >= 720 else 1 if n >= 612 else 0
	r.compile("(immortalis|mali).*?([gt])(\\d{2,3})(?:.*?mc(\\d+))?"); m = r.search(g)
	if m:
		var n := int(m.get_string(3)); var mc := int(m.get_string(4)) if m.get_string(4) != "" else 4
		if m.get_string(2) == "t": s = 0
		elif n in [715, 720, 725, 925]: s = 3 if mc >= 7 else 2
		elif n in [710, 610, 615, 77, 78]: s = 2 if mc >= 6 else 1
		elif n in [57, 68, 76, 310]: s = 1
		else: s = 0
	if g.contains("xclipse"): s = 2
	if g.contains("powervr"): s = 0
	if g.contains("geforce") or g.contains("radeon"): s = 3
	if mem > 0.0 and mem < 3.3: s = 0
	elif mem > 0.0 and mem < 5.2: s = mini(s, 1)
	if cores < 6: s = mini(s, 1)
	return s

func apply() -> void:
	var v := p(); var vp := get_viewport()
	vp.scaling_3d_scale = v.scale; vp.msaa_3d = v.msaa; vp.mesh_lod_threshold = v.lod
	Engine.max_fps = v.fps if OS.has_feature("mobile") else 0
	RenderingServer.directional_shadow_atlas_set_size(maxi(256, v.shadow), true)
	Mats.set_quality(v.normals)
	changed.emit()
