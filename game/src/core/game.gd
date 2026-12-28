extends Node
## Uçuş planı və səhnə keçidi üçün qlobal vəziyyət
var airports := {}; var places: Array = []; var border: Array = []
var plan := {ac="a320", from="UBBB", rwy=0, to="UBBG", rwy_to=-1, pos="rwy", wx="sunny", hour=13.0, intensity=1.0, fuel=0.45}
var tut := ""      # təlim: "" | "take" | "land"
var ROUTES := [["UBBB", "UBBG"], ["UBBB", "UBBN"], ["UBBB", "UBBQ"], ["UBBB", "UBBL"], ["UBBB", "UBBY"], ["UBBB", "UBBF"], ["UBBB", "UBBZ"]]
var ORDER := ["UBBB", "UBBG", "UBBQ", "UBBL", "UBBN", "UBBY", "UBBF", "UBBZ", "UBLC"]
func _ready() -> void:
	airports = JSON.parse_string(FileAccess.get_file_as_string("res://data/airports.json")); places = JSON.parse_string(FileAccess.get_file_as_string("res://data/places.json")); border = JSON.parse_string(FileAccess.get_file_as_string("res://data/border.json"))
	if OS.has_feature("web"):       # brauzer demosu: yalnız Bakı–Qəbələ koridorunun datası var
		for k in airports.keys(): if not k in ["UBBB", "UBBQ"]: airports.erase(k)
		ROUTES = [["UBBB", "UBBQ"], ["UBBQ", "UBBB"]]; ORDER = ["UBBB", "UBBQ"]; plan.to = "UBBQ"
	if Cfg.d.last is Dictionary: for k in Cfg.d.last: if plan.has(k): plan[k] = Cfg.d.last[k]
func dist_km(a: String, b: String) -> float: var A: Array = airports[a].c; var B: Array = airports[b].c; return Vector2(A[0]-B[0], A[1]-B[1]).length()/1000.0
## küləyə qarşı ən uyğun zolaq
func best_rwy(ic: String, wind_from: float) -> int:
	var E := Airport.ends(airports[ic]); var b := 0; var m := 999.0
	for i in E.size(): var q: float = absf(Autopilot.adiff(E[i].crs, wind_from))-E[i].len*0.004; if q < m: m = q; b = i
	return b
## Statik keşlər render serverindən əvvəl boşaldılmalıdır, yoxsa bağlanışda çökmə olur
func _exit_tree() -> void: AircraftView._cache.clear(); AircraftView._sf = null; UI._f.clear()
