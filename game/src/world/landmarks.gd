class_name Landmarks
extends Node3D
## Bakının tanınan tikililəri: real koordinat və ölçülər (xəritə konturu + açıq mənbələrdəki hündürlüklər), forma prosedur həndəsə ilə sadələşdirilib.
## [ad, x, y(şimal), bucaq, təmizləmə radiusu, görünmə məsafəsi]
const P := [["flame", 172175.8, 19645.7, 1.92, 34.0, 45000.0], ["flame", 172085.4, 19728.5, 3.10, 34.0, 45000.0], ["flame", 172149.3, 19807.7, 1.49, 34.0, 45000.0], ["podium", 172152.0, 19699.0, 2.31, 0.0, 9000.0],
	["ham", 175541.0, 23824.0, 0.86, 92.0, 22000.0], ["tv", 0.0, 0.0, 0.0, 26.0, 60000.0], ["stadium", 179862.0, 27696.0, 1.72, 120.0, 25000.0], ["maiden", 0.0, 0.0, 0.0, 14.0, 7000.0]]
const FH := [182.0, 165.0, 161.0]      # Alov qüllələri (m)
var store: TileStore; var ox := 0.0; var oz := 0.0; var items: Array = []; static var spots: Array = []
static func pos(k: Array) -> Vector2:
	if k[0] == "tv": var q := Geo.fwd(40.35161, 49.82331); return Vector2(q[0], q[1])
	if k[0] == "maiden": var q := Geo.fwd(40.36611, 49.83722); return Vector2(q[0], q[1])
	return Vector2(k[1], k[2])
## ümumi qutu-binalar bu dairələrin içində çəkilmir
static func blocked(x: float, y: float) -> bool:
	if spots.is_empty(): for k in P: spots.append([pos(k), k[4]])
	for s in spots: if absf(x-s[0].x) < s[1] and absf(y-s[0].y) < s[1] and s[0].distance_to(Vector2(x, y)) < s[1]: return true
	return false
func _mat(c: Color, rough: float, metal := 0.0) -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal; m.cull_mode = BaseMaterial3D.CULL_DISABLED; return m
func setup(st: TileStore) -> void:
	store = st; var n := 0; var glass := ShaderMaterial.new(); glass.shader = load("res://shaders/flame.gdshader")
	for k in P:
		var p := pos(k); var h := store.height(p.x, p.y); var node := Node3D.new(); node.rotation.y = k[3]; add_child(node); var ms: Array = []
		match k[0]:
			"flame": ms = [[_flame(FH[n]), glass]]; n += 1
			"podium": var b := BoxMesh.new(); b.size = Vector3(180, 16, 80); ms = [[b, _mat(Color(.62, .64, .66), .5)]]
			"ham": ms = _ham()
			"tv": ms = _tv()
			"stadium": ms = _stadium()
			"maiden": ms = _maiden()
		for m in ms: var mi := MeshInstance3D.new(); mi.mesh = m[0]; mi.material_override = m[1]; mi.visibility_range_end = k[5]; node.add_child(mi)
		items.append([node, p, h])
	set_origin(ox, oz)
func set_origin(x: float, z: float) -> void: ox = x; oz = z; for q in items: q[0].position = Vector3(q[1].x-ox, q[2], -q[1].y-oz)
## (u,v) şəbəkəsindən səth; UV = (u, v)
func _grid(nu: int, nv: int, f: Callable) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in nv+1: for i in nu+1: var u := float(i)/nu; var v := float(j)/nv; st.set_uv(Vector2(u, v)); st.set_smooth_group(0); st.add_vertex(f.call(u, v))
	for j in nv: for i in nu: var a := j*(nu+1)+i; for q in [a, a+nu+1, a+1, a+1, a+nu+1, a+nu+2]: st.add_index(q)
	st.generate_normals(); return st.commit()
## alov dili: badamvarı en kəsik, ortada şişir, ucda yana əyilib itilənir
func _flame(H: float) -> ArrayMesh:
	return _grid(32, 40, func(u: float, v: float) -> Vector3:
		var a := u*TAU; var w := (.80+.62*sin(PI*pow(v, .72)*.62))*pow(maxf(1.0-pow(v, 2.6), 0.0), .62); var c := cos(a); var s := sin(a); var lean := 11.0*pow(v, 2.2)-5.0*sin(v*PI)
		return Vector3(c*absf(c)**.25*25.0*w+lean, v*H-6.0*(1.0-v), s*17.0*w*(1.0-.30*c*signf(c))))
## Heydər Əliyev Mərkəzi: arxadan yerdən qalxan, iki dalğada qatlanan ağ örtük (ən yüksək nöqtə 74 m); ön kənar açıqdır, altında əyri şüşə divar
func _ham_c(u: float) -> float:      # ön kənarın silueti
	var a := exp(-pow((u-.64)/(.17 if u < .64 else .115), 2)); var b := exp(-pow((u-.24)/.105, 2)); var c := exp(-pow((u-.92)/.06, 2)); return (74.0*a+37.0*b+13.0*c+7.0*smoothstep(.0, .12, u)*smoothstep(1.0, .9, u))*smoothstep(0.0, .07, u)*smoothstep(1.0, .95, u)
func _ham_p(u: float, v: float) -> Vector3:
	var s := sin(v*PI*.5); var sh := .13*(1.0-v)*sin(u*PI); var h := _ham_c(clampf(u+sh*.6, 0, 1))*pow(s, 1.25)*(1.0-.10*smoothstep(.80, 1.0, v)); var bow := 16.0*sin(u*PI*2.0)
	return Vector3((u-.5)*206.0+26.0*(1.0-v)*sin(u*PI), h-1.0, lerpf(-78.0, 62.0, v)+bow*v+h*.16*v)
func _ham() -> Array:
	var white := _mat(Color(.84, .85, .85), .42); var gl := _mat(Color(.10, .16, .20), .08, .55)
	var wall := func(u: float, v: float) -> Vector3: var p := _ham_p(lerpf(.03, .97, u), .90); return Vector3(p.x, lerpf(-2.0, p.y-.6, v), p.z-3.0*(1.0-v))
	var rib := func(u: float, v: float) -> Vector3: var p := _ham_p(u, 1.0); var q := _ham_p(u, .955); return p.lerp(q+Vector3(0, -2.4, 0), v)      # örtüyün qalın kənarı
	var plaza := BoxMesh.new(); plaza.size = Vector3(236, 3, 190); return [[_grid(96, 40, _ham_p), white], [_grid(96, 2, rib), white], [_grid(96, 8, wall), gl], [plaza, _mat(Color(.58, .58, .55), .8)]]
func _rev(pr: Array, nu := 24) -> ArrayMesh:      # [[r, y], …] fırlanma cismi
	return _grid(nu, pr.size()-1, func(u: float, v: float) -> Vector3: var q: Array = pr[int(round(v*(pr.size()-1)))]; return Vector3(cos(u*TAU)*q[0], q[1], sin(u*TAU)*q[0]))
## teleqüllə: 310 m, restoran 175 m-də
func _tv() -> Array:
	var con := _mat(Color(.66, .65, .62), .85); var red := _mat(Color(.62, .10, .08), .6); var wh := _mat(Color(.85, .85, .84), .6); var gl := _mat(Color(.10, .15, .19), .15, .5)
	var o := [[_rev([[14.0, -8], [13.0, 0], [10.0, 14], [7.6, 40], [6.0, 90], [4.9, 165], [4.6, 200]]), con], [_rev([[4.8, 163], [10.5, 169], [13.0, 173], [13.0, 179], [11.5, 182], [7.5, 187], [4.7, 189]], 32), gl], [_rev([[4.7, 189], [8.2, 191], [8.2, 194], [4.7, 196]], 32), con]]
	for i in 6: var y0 := 200.0+i*18.4; var r: float = lerpf(3.2, .7, i/5.0); o.append([_rev([[r, y0], [r*.88, y0+18.4]], 10), red if i % 2 == 0 else wh])
	return o
## stadion: ellips kasa, ~60 m
func _stadium() -> Array:
	var a := 125.0; var b := 98.0; var ring := func(pr: Array) -> ArrayMesh: return _grid(72, pr.size()-1, func(u: float, v: float) -> Vector3: var q: Array = pr[int(round(v*(pr.size()-1)))]; var t := u*TAU; var w: float = q[1]+(5.0*cos(t*2.0) if q[1] > 40 else 0.0); return Vector3(cos(t)*(a-q[0]), w, sin(t)*(b-q[0])))
	var pitch := PlaneMesh.new(); pitch.size = Vector2(150, 92); pitch.center_offset = Vector3(0, 1.5, 0); var o := [[ring.call([[10.0, -4], [4.0, 14], [0.0, 34], [1.0, 52], [6.0, 60]]), _mat(Color(.78, .83, .87), .32, .35)], [ring.call([[6.0, 60], [22.0, 57], [42.0, 53]]), _mat(Color(.88, .89, .90), .45)], [ring.call([[10.0, 50], [30.0, 26], [50.0, 6], [52.0, 1]]), _mat(Color(.20, .33, .55), .8)], [pitch, _mat(Color(.13, .30, .09), .95)]]; return o
## Qız qalası: silindr 16.5 m, 29.5 m, şərqə uzanan dayaq çıxıntısı
func _maiden() -> Array:
	var stone := _mat(Color(.98, .84, .64), .95); stone.albedo_texture = load("res://assets/tex/concrete.webp"); stone.uv1_scale = Vector3(5, 4, 1); var bt := BoxMesh.new(); bt.size = Vector3(13, 30, 6.5); var am := ArrayMesh.new(); var ar := bt.get_mesh_arrays(); var vs: PackedVector3Array = ar[0]
	for i in vs.size(): vs[i] += Vector3(11.0, 13.0, 0)
	ar[0] = vs; am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); return [[_rev([[8.6, -4], [8.25, 0], [8.25, 9], [8.35, 9.2], [8.25, 9.4], [8.25, 18], [8.35, 18.2], [8.25, 18.4], [8.25, 29.5], [7.2, 29.5], [7.2, 28.3], [0.05, 28.3]], 40), stone], [am, stone]]
