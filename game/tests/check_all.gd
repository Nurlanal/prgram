extends SceneTree
## Bütün skript və şeyderləri yükləyib sintaksis xətalarını üzə çıxarır.
func _initialize() -> void:
	var bad := 0
	for d in ["core", "flight", "world", "weather", "aircraft", "audio", "ui"]:
		for f in DirAccess.get_files_at("res://src/"+d):
			if f.ends_with(".gd"):
				var s: Script = load("res://src/%s/%s" % [d, f])
				if s == null or s.get_instance_base_type() == "": bad += 1; print("BAD ", f)
	for f in DirAccess.get_files_at("res://tests"):
		if f.ends_with(".gd"):
			var s: Script = load("res://tests/"+f)
			if s == null or s.get_instance_base_type() == "": bad += 1; print("BAD ", f)
	if (load("res://src/main.gd") as Script).get_instance_base_type() == "": bad += 1; print("BAD main.gd")
	print("CHECK bad=", bad); quit(1 if bad else 0)
