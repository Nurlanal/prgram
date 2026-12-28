class_name GfxGuard
extends Node
## Qara ekran mühafizəsi. Bəzi telefon GPU-larında ayrı-ayrı effektlər bütün 3D səhnəni qaraldır; bunu kompüterdə təkrarlamaq olmur.
## Ona görə cihazın özündə yoxlanılır: sadə görüntüdən başlanır, effektlər bir-bir qoşulur, kadr oxunur, qaraldan effekt söndürülür.
## Nəticə Cfg.d.guard-da saxlanılır, növbəti uçuşda yoxlama təkrarlanmır.
const VER := 1
const RAMP := ["scale", "shadow", "cloud", "glow", "post"]      # qoşulma sırası
const LAST := ["sky", "fog"]                                   # yalnız sadə görüntü də qaradırsa söndürülür
static var off := {}
static var status := ""
var sim: Sim
static func boot() -> void:
	off = {}; status = ""; var s: Dictionary = Cfg.d.guard
	if int(s.get("v", 0)) == VER: for k in s.off: off[k] = true
	elif OS.has_feature("web"): for k in RAMP: off[k] = true
static func known() -> bool: return int(Cfg.d.guard.get("v", 0)) == VER
static func is_on(k: String) -> bool: return not off.has(k)
static func scale(s: float) -> float: return s if is_on("scale") else 1.0
func _init(s: Sim) -> void: sim = s
func _ready() -> void:
	if DisplayServer.get_name() == "headless": queue_free(); return
	_run()
func _apply() -> void: sim.apply_quality(); sim.wx.guard()
## Kokpit və zolaq olan orta sahədə parlaqlıq fərqi. HUD düymələri və təlim kartı bu sahədə deyil.
func _black() -> bool:
	for i in 4: await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image(); if im == null or im.is_empty(): return false
	var hi := 0.0; var lo := 9.0
	for y in 24: for x in 32: var c := im.get_pixel(int(im.get_width()*(.42+.36*x/31.0)), int(im.get_height()*(.42+.40*y/23.0))); var l := c.r+c.g+c.b; hi = maxf(hi, l); lo = minf(lo, l)
	print("GUARD ölçü %.3f–%.3f" % [lo, hi]); return hi-lo < .10      # normal kokpitdə tünd panel və parlaq ekran birlikdədir; düz bir rəng = səhnə çəkilmir
func _ok() -> bool: return is_inside_tree() and is_instance_valid(sim) and not sim.is_queued_for_deletion()
func _run() -> void:
	var ramp := not known(); _apply()
	if known() or not OS.has_feature("web"):      # əvvəlki nəticə hələ də doğrudurmu; APK tam görüntü ilə başlayır
		if not await _black():
			if _ok() and not known(): _save()
			queue_free(); return
		if not _ok(): return
		ramp = true; for k in RAMP: off[k] = true
		_apply()
	if ramp:
		if await _black():
			for k in LAST:
				if not _ok(): return
				off[k] = true; _apply(); if not await _black(): break
		if not _ok(): return
		if await _black(): status = "base"; _report(); queue_free(); return      # nəticə yadda saxlanmır: növbəti dəfə yenidən yoxlanılsın
		for k in RAMP:
			if not _ok(): return
			while sim.cam_mode != 0 or sim.paused:      # yoxlama yalnız kokpit görüntüsündə etibarlıdır
				await get_tree().process_frame
				if not _ok(): return
			off.erase(k); _apply(); var b: bool = await _black()
			if not _ok(): return
			if b: off[k] = true; _apply(); print("GUARD qara: ", k)
		_save()
	_report(); queue_free()
func _save() -> void: Cfg.d.guard = {v=VER, off=off.keys()}; Cfg.save()
## Veb: nəticə səhifəyə ötürülür ki, istifadəçi ekran şəkli ilə göndərə bilsin
func _report() -> void:
	status = "3D qara" if status == "base" else ("söndürüldü: "+", ".join(off.keys()) if not off.is_empty() else "ok"); print("GUARD ", status)
	if OS.has_feature("web"): JavaScriptBridge.eval("window.semaReport && window.semaReport(%s)" % JSON.stringify(status), true)
