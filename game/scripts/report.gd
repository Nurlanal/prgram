class_name Report
## Telefonun öz qəza qeydi (Android 11+: ApplicationExitInfo; 12+ həm də yığın izi). İnternetə heç nə göndərilmir, yalnız ekranda göstərilir.
const WHY := {1: "özü çıxıb", 2: "siqnal", 3: "yaddaş çatmayıb", 4: "Java xətası", 5: "native xəta", 6: "cavab vermir (ANR)", 7: "açılış xətası", 10: "istifadəçi bağlayıb", 13: "digər"}

static func text() -> String:
	var r := PackedStringArray([ProjectSettings.get_setting("application/config/version"), OS.get_model_name() + " · Android " + OS.get_version(), RenderingServer.get_video_adapter_name() + " · " + RenderingServer.get_video_adapter_api_version()])
	if not Engine.has_singleton("AndroidRuntime"): return "\n".join(r)
	var act = Engine.get_singleton("AndroidRuntime").getActivity(); var am = act.getSystemService("activity") if act else null
	var l = am.getHistoricalProcessExitReasons(act.getPackageName(), 0, 5) if am else null
	if l == null: return "\n".join(r)
	for i in mini(int(l.size()), 6): # hamısı vaxtı ilə: köhnə qeyd yenisi kimi görünməsin
		var e = l.get(i); var why := int(e.getReason()); var ago := int((Time.get_unix_time_from_system() * 1000.0 - float(e.getTimestamp())) / 60000.0)
		r.append("%d dəq əvvəl: %s, status %s, yaddaş %d MB: %s" % [ago, WHY.get(why, str(why)), e.getStatus(), int(e.getPss()) / 1024, str(e.getDescription()).left(120)])
		if i < 3 and why in [5, 6]:
			var s = e.getTraceInputStream()
			if s:
				var b = s.readAllBytes(); s.close()
				if b is PackedByteArray and b.size() > 0: r.append(trace(b) if why == 5 else b.get_string_from_utf8().left(400))
	return "\n".join(r)

## protobuf: sahələrin siyahısı [nömrə, dəyər]; iç-içə mesajlar PackedByteArray qalır
static func fields(b: PackedByteArray) -> Array:
	var o := []; var p := 0; var n := b.size()
	while p < n:
		var k := _var(b, p); p = k[1]; var f: int = k[0] >> 3
		match k[0] & 7:
			0: var v := _var(b, p); p = v[1]; o.append([f, v[0]])
			1: p += 8
			2:
				var v := _var(b, p); p = v[1]; var z: int = v[0]
				if z < 0 or p + z > n: return o
				o.append([f, b.slice(p, p + z)]); p += z
			5: p += 4
			_: return o
	return o
static func _var(b: PackedByteArray, p: int) -> Array:
	var v := 0; var s := 0
	while p < b.size() and s < 64:
		v |= (b[p] & 127) << s; s += 7; p += 1
		if b[p - 1] < 128: break
	return [v, p]
static func _pick(a: Array, f: int, d: Variant) -> Variant:
	for q in a: if q[0] == f: return q[1]
	return d
static func _utf(v: Variant) -> String: return (v as PackedByteArray).get_string_from_utf8() if v is PackedByteArray else ""

static func trace(b: PackedByteArray) -> String: # tombstone.proto: 6 tid, 10 siqnal, 14 abort, 16 axınlar
	var t := fields(b); var tid = _pick(t, 6, 0); var g = _pick(t, 10, null); var r := PackedStringArray()
	if g: var s := fields(g); r.append("%s %s" % [_utf(_pick(s, 2, null)), _utf(_pick(s, 4, null))])
	var ab := _utf(_pick(t, 14, null)); if ab != "": r.append(ab.left(200))
	for q in t:
		if q[0] != 16: continue
		var m := fields(q[1]); if _pick(m, 1, -1) != tid: continue
		var th := fields(_pick(m, 2, PackedByteArray())); r.append("axın " + _utf(_pick(th, 2, null))); var n := 0
		for x in th:
			if x[0] != 4 or n >= 14: continue
			var c := fields(x[1]); n += 1; r.append("%x %s %s" % [int(_pick(c, 1, 0)), _utf(_pick(c, 6, null)).get_file(), _utf(_pick(c, 4, null)).left(46)])
	return "\n".join(r)
