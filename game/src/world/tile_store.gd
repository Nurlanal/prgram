class_name TileStore
extends RefCounted
## Region paketlərinin (r_*.bin) oxuyucusu. Yalnız indeks yaddaşda; bloklar tələb olunduqda oxunur.
## user://regions/ qovluğuna atılan paketlər APK-dakıları əvəz edir (regionlar üzrə paketləmə).
var index := {}                 # açar → [fayl_id, ofset, ölçü]
var files: PackedStringArray = []
var _hc := {}; var _hc_order: Array[int] = []; var _mx := Mutex.new(); var _fh := {}
static func key(kind: int, l: int, c: int, r: int) -> int: return (kind << 24 | l << 20) << 32 | c << 16 | r

## Paketlərin uzantısı ".jet"-dir: Godot-un Android ixracı bu uzantını APK-da SIXMADAN saxlayır,
## beləliklə f.seek() ani olur (".bin" sıxılardı və hər xana oxunuşunda bütün paket açılardı).
func open_all() -> void:
	for d in ["res://data/world/", "user://regions/"]:
		if not DirAccess.dir_exists_absolute(d): continue
		for f in DirAccess.get_files_at(d):
			if f.ends_with(".jet") or f.ends_with(".bin"): _index(d+f)

func _index(p: String) -> void:
	var f := FileAccess.open(p, FileAccess.READ)
	if f == null or f.get_buffer(4).get_string_from_ascii() != "AZW1": push_warning("paket oxunmadı: "+p); return
	var n := f.get_32(); var b := f.get_buffer(n*14); var id := files.size(); files.append(p)
	for i in n:
		var o := i*14; index[key(b[o], b[o+1], b.decode_u16(o+2), b.decode_u16(o+4))] = [id, b.decode_u32(o+6), b.decode_u32(o+10)]

func has(kind: int, l: int, c: int, r: int) -> bool: return index.has(key(kind, l, c, r))
func read(kind: int, l: int, c: int, r: int) -> PackedByteArray:
	var e: Array = index.get(key(kind, l, c, r), [])
	if e.is_empty(): return PackedByteArray()
	var f := FileAccess.open(files[e[0]], FileAccess.READ); f.seek(e[1]); return f.get_buffer(e[2])

func image(kind: int, l: int, c: int, r: int) -> Image:
	var b := read(kind, l, c, r)
	if b.is_empty(): return null
	var im := Image.new(); return im if im.load_webp_from_buffer(b) == OK else null

func unzip(b: PackedByteArray) -> PackedByteArray:
	return PackedByteArray() if b.size() < 5 else b.slice(4).decompress(b.decode_u32(0), FileAccess.COMPRESSION_ZSTD)

func _hdata(l: int, c: int, r: int) -> PackedByteArray:
	var k := key(0, l, c, r); _mx.lock(); var v: Variant = _hc.get(k); _mx.unlock()
	if v != null: return v
	var im := image(0, l, c, r)
	if im == null: return PackedByteArray()
	im.convert(Image.FORMAT_RGB8); var d := im.get_data(); _mx.lock(); _hc[k] = d; _hc_order.append(k)
	if _hc_order.size() > 420: _hc.erase(_hc_order.pop_front())
	_mx.unlock(); return d

## Relyef hündürlüyü: ən dərin mövcud səviyyədən, mesh ilə eyni üçbucaq interpolyasiyası
func height(x: float, y: float, maxl := 8) -> float:
	for l in range(maxl, 2, -1):
		var s := Geo.ROOT/float(1 << l); var fc := (x+Geo.HALF)/s; var fr := (Geo.HALF-y)/s; var c := int(floor(fc)); var r := int(floor(fr))
		if index.has(key(0, l, c, r)):
			var d := _hdata(l, c, r); var u := (fc-c)*64.0; var v := (fr-r)*64.0; var i := mini(int(u), 63); var j := mini(int(v), 63); u -= i; v -= j
			var o := ((j+1)*67+i+1)*3; var h00 := (d[o]*256+d[o+1])*0.1; var h10 := (d[o+3]*256+d[o+4])*0.1; o += 201; var h01 := (d[o]*256+d[o+1])*0.1; var h11 := (d[o+3]*256+d[o+4])*0.1
			var h := h00+(h10-h00)*u+(h01-h00)*v if u+v < 1.0 else h11+(h01-h11)*(1.0-u)+(h10-h11)*(1.0-v)
			return h-100.0
		if index.has(key(5, l, c, r)): return -28.0
	return -28.0
