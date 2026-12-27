extends SceneTree
func _init() -> void:
	var G: Script = load("res://src/core/geo.gd"); var m := 0.0; var mi := 0.0; var R: Array = JSON.parse_string(FileAccess.get_file_as_string("res://tests/geo_ref.json"))
	for p in R:
		var q: Variant = G.fwd(p[0], p[1]); m = maxf(m, Vector2(q[0]-p[2], q[1]-p[3]).length()); var b: Variant = G.inv(p[2], p[3]); mi = maxf(mi, maxf(absf(b[0]-p[0]), absf(b[1]-p[1]))*111000.0)
	print("%s geo: %d nöqtə, maks. xəta %.3f m (irəli), %.3f m (geri)" % ["PASS" if m < 1.0 and mi < 1.0 else "FAIL", R.size(), m, mi]); quit(0 if m < 1.0 and mi < 1.0 else 1)
