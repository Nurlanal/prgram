extends Node
## Parametrlər: keyfiyyət profilləri, dil, səs, idarə. user://settings.json-da saxlanılır.
signal changed
const Q := {
	"low": {tex=0, shadow=0, refl=0, fog=0, bloom=false, mblur=false, aa=0, view=1.05, cloud=9, rain=1, scale=0.70, cells=3500.0, bld=900, trees=350, roads=1, dof=false, rays=false, maxl=7},
	"medium": {tex=1, shadow=1, refl=1, fog=1, bloom=true, mblur=false, aa=1, view=1.35, cloud=16, rain=2, scale=0.75, cells=5200.0, bld=2500, trees=1100, roads=1, dof=false, rays=false, maxl=8},
	"high": {tex=2, shadow=2, refl=2, fog=2, bloom=true, mblur=true, aa=2, view=1.7, cloud=26, rain=3, scale=0.88, cells=7600.0, bld=5000, trees=2400, roads=1, dof=false, rays=true, maxl=8},
	"ultra": {tex=3, shadow=3, refl=3, fog=3, bloom=true, mblur=true, aa=2, view=2.2, cloud=42, rain=3, scale=1.0, cells=11000.0, bld=9000, trees=4200, roads=1, dof=true, rays=true, maxl=8},
}
var d := {quality="medium", gfx={}, adaptive=true, renderer="mobile", lang="az", vol=0.8, vol_eng=0.8, vol_env=0.8, vol_alert=0.9, tilt=false, sens=1.0, assist=true, turb=true, fail=true, units="ft", hud=true, tut=false, guard={}, log=[], last={}}
var g := {}
func _ready() -> void:
	if OS.has_feature("web"): d.quality = "medium"; d.gfx = {bld=1800, cloud=13, scale=0.85}
	if FileAccess.file_exists("user://settings.json"):
		var j: Variant = JSON.parse_string(FileAccess.get_file_as_string("user://settings.json"))
		if j is Dictionary: d.merge(j, true)
	compose()
func compose() -> void:
	g = Q[d.quality].duplicate(); for k in d.gfx: if g.has(k): g[k] = d.gfx[k]
func save() -> void:
	var f := FileAccess.open("user://settings.json", FileAccess.WRITE); if f: f.store_string(JSON.stringify(d))
func set_quality(q: String) -> void: d.quality = q; d.gfx = {}; compose(); save(); changed.emit()
func set_g(k: String, v: Variant) -> void: d.gfx[k] = v; compose(); save(); changed.emit()
func put(k: String, v: Variant) -> void: d[k] = v; save(); changed.emit()
## Forward+ (SSR, SSAO, həcmli duman) yalnız yenidən başladıqda aktiv olur
func set_renderer(r: String) -> void:
	d.renderer = r; save(); var f := FileAccess.open("user://override.cfg", FileAccess.WRITE); f.store_string("[rendering]\nrenderer/rendering_method=\"%s\"\nrenderer/rendering_method.mobile=\"%s\"\n" % [r, r])
func add_log(e: Dictionary) -> void: d.log.push_front(e); d.log = d.log.slice(0, 40); save()
