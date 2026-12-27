class_name Airport
extends Node3D
## Bir hava limanı: zolaq, taksi yolu, perron, terminal, qüllə, işıqlar, yerüstü texnika — airports.json-dan.
var d: Dictionary; var cx := 0.0; var cz := 0.0; var pl: Array; var movers: Array = []; var lights: Array[MultiMeshInstance3D] = []; var built := false
func h(x: float, y: float) -> float: return pl[0]+pl[1]*(x-d.c[0])+pl[2]*(y-d.c[1])
func v3(p: Array, up := 0.0) -> Vector3: return Vector3(p[0]-cx, h(p[0], p[1])+up, -p[1]-cz)
static func ends(D: Dictionary) -> Array:
	var o := []; var p: Array = D.plane
	for r in D.runways:
		for k in 2:
			var a: Array = r.a if k == 0 else r.b; var b: Array = r.b if k == 0 else r.a
			o.append({n=(r.na if k == 0 else r.nb), x=a[0], z=-a[1], h=p[0]+p[1]*(a[0]-D.c[0])+p[2]*(a[1]-D.c[1]), crs=fposmod(rad_to_deg(atan2(b[0]-a[0], b[1]-a[1])), 360.0), len=float(r.len), w=float(r.w)})
	return o
func _smat(kind: int, len: float, w: float, pull: float) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/runway.gdshader"); m.set_shader_parameter("asphalt", load("res://assets/tex/%s.webp" % ("concrete" if kind == 2 else "asphalt"))); m.set_shader_parameter("detail", load("res://assets/tex/detail.webp"))
	m.set_shader_parameter("kind", kind); m.set_shader_parameter("len", len); m.set_shader_parameter("wid", w); m.set_shader_parameter("pull", pull); return m
func _mesh(v: PackedVector3Array, uv: PackedVector2Array, ix: PackedInt32Array, mat: Material, n := PackedVector3Array()) -> MeshInstance3D:
	var a := []; a.resize(Mesh.ARRAY_MAX); a[0] = v; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_INDEX] = ix
	if n.is_empty(): n.resize(v.size()); n.fill(Vector3.UP)
	a[1] = n; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); m.surface_set_material(0, mat); var i := MeshInstance3D.new(); i.mesh = m; add_child(i); return i
func _ribbon(P: Array, w: float, mat: Material, up: float) -> void:
	var v := PackedVector3Array(); var uv := PackedVector2Array(); var ix := PackedInt32Array(); var L := 0.0
	for j in P.size():
		var a: Array = P[maxi(j-1, 0)]; var b: Array = P[mini(j+1, P.size()-1)]; var t := Vector2(b[0]-a[0], b[1]-a[1]).normalized(); var s := Vector2(t.y, -t.x)*w/2; var p: Array = P[j]
		if j > 0: L += Vector2(p[0]-P[j-1][0], p[1]-P[j-1][1]).length()
		v.append(v3([p[0]+s.x, p[1]+s.y], up)); v.append(v3([p[0]-s.x, p[1]-s.y], up)); uv.append(Vector2(w/2, L)); uv.append(Vector2(-w/2, L))
		if j > 0: var q := j*2; ix.append_array([q-2, q, q-1, q-1, q, q+1])
	_mesh(v, uv, ix, mat).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func build(D: Dictionary, tex_light: ShaderMaterial, static_ac: Array) -> void:
	d = D; pl = D.plane; cx = D.c[0]; cz = -D.c[1]; built = true
	for a in d.apron:
		var v := PackedVector3Array(); var uv := PackedVector2Array()
		for p in a.v: v.append(v3(p, 0.05)); uv.append(Vector2(p[0]-cx, p[1]+cz))
		_mesh(v, uv, PackedInt32Array(a.i), _smat(2, 0, 0, 0.0025)).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var L := PackedFloat32Array(); var P4 := PackedFloat32Array()
	for t in d.taxi: _ribbon(t.p, t.w, _smat(1, 0, t.w, 0.0032), 0.06); _taxi_lights(t, L)
	for r in d.runways:
		var a := Vector2(r.a[0], r.a[1]); var b := Vector2(r.b[0], r.b[1]); var u := (b-a).normalized(); var pts := []; var n := int(r.len/120.0)
		for i in n+1: var q := a.lerp(b, float(i)/n); pts.append([q.x, q.y])
		_ribbon([[a.x-u.x*60, a.y-u.y*60]]+pts+[[b.x+u.x*60, b.y+u.y*60]], r.w+15.0, _smat(1, 0, 900, 0.0036), 0.06); _ribbon(pts, r.w, _smat(0, r.len, r.w, 0.0042), 0.07); _rwy_lights(r, L, P4)
		for k in 2:
			var e := a if k == 0 else b; var dr := u if k == 0 else -u; var lb := Label3D.new(); lb.text = _spaced(r.na if k == 0 else r.nb); lb.font = load("res://assets/fonts/Exo2.ttf"); lb.font_size = 200; lb.pixel_size = 0.075; lb.modulate = Color(0.8, 0.8, 0.8); lb.outline_size = 0; lb.shaded = true; lb.double_sided = false; lb.line_spacing = -40; lb.visibility_range_end = 2500
			var c := e+dr*54.0; lb.position = v3([c.x, c.y], 0.45); lb.basis = Basis(Vector3.UP, -atan2(dr.x, dr.y))*Basis(Vector3.RIGHT, -PI/2); add_child(lb)
	_lights(L, tex_light, false); _lights(P4, tex_light, true)
	_buildings(); _tower(); _vehicles(); _parked(static_ac)
func _spaced(s: String) -> String: return s.substr(0, 2)+("\n"+s.substr(2) if s.length() > 2 else "")
func _pt(L: PackedFloat32Array, p: Vector3, c: Color, dir := Vector2.ZERO, sz := 0.45, fl := 0.0) -> void:
	L.append_array([1, 0, 0, p.x, 0, 1, 0, p.y, 0, 0, 1, p.z, c.r, c.g, c.b, 1, dir.x, dir.y, sz, fl])
func _rwy_lights(r: Dictionary, L: PackedFloat32Array, P4: PackedFloat32Array) -> void:
	var a := Vector2(r.a[0], r.a[1]); var b := Vector2(r.b[0], r.b[1]); var u := (b-a).normalized(); var s := Vector2(u.y, -u.x); var h2: float = r.w/2+1.5; var W := Color(1, .93, .78); var len: float = a.distance_to(b)
	var i := 0.0
	while i <= len:
		for q in [-1, 1]: var p = a+u*i+s*h2*q; _pt(L, v3([p.x, p.y], .5), W)
		i += 60.0
	i = 15.0
	while i < len: var p := a+u*i; var c := W if absf(len/2-i) < len/2-300 else Color(1, .25, .15); _pt(L, v3([p.x, p.y], .15), W if c == W else c, Vector2.ZERO, .28); i += 30.0
	for k in 2:
		var e := a if k == 0 else b; var t := u if k == 0 else -u; var g := Vector2(-t.x, t.y)       # yaxınlaşma tərəfinə (x, z)
		for j in range(-8, 9):
			var p = e+s*(r.w/2/8.0*j); _pt(L, v3([p.x, p.y], .3), Color(.1, 1, .35), g, .5); _pt(L, v3([p.x, p.y], .3), Color(1, .08, .05), -g, .45)
		for j in range(1, 31):       # yaxınlaşma işıqları 900 m
			var c := e-t*30.0*j; var y := h(e.x, e.y)+0.8+0.012*30*j
			for q in range(-2, 3): var p := c+s*q*1.0; _pt(L, Vector3(p.x-cx, y, -p.y-cz), W*1.2, g, .55)
			if j == 10: for q in range(-7, 8): var p := c+s*q*2.0; _pt(L, Vector3(p.x-cx, y, -p.y-cz), W*1.2, g, .55)
			if j > 10: _pt(L, Vector3(c.x-cx, y+.3, -c.y-cz), Color(.85, .92, 1)*2.0, g, 1.0, 0.01+j/33.0)
		for j in 4: var p = e+t*300.0-Vector2(t.y, -t.x)*(r.w/2+15+j*9.0); _pt(P4, v3([p.x, p.y], .9), Color.WHITE, g, 3.5-j*0.3333)
func _taxi_lights(t: Dictionary, L: PackedFloat32Array) -> void:
	if t.w < 18: return
	for j in range(1, t.p.size()):
		var a := Vector2(t.p[j-1][0], t.p[j-1][1]); var b := Vector2(t.p[j][0], t.p[j][1]); var l := a.distance_to(b); var u := (b-a)/maxf(l, .1); var s := Vector2(u.y, -u.x); var i := 12.0
		while i < l:
			_pt(L, v3([a.x+u.x*i, a.y+u.y*i], .1), Color(.1, .9, .35)*.6, Vector2.ZERO, .22)
			if int(i/12.0) % 3 == 1: for q in [-1, 1]: var p: Vector2 = a+u*i+s*(t.w/2+1)*q; _pt(L, v3([p.x, p.y], .35), Color(.12, .28, 1), Vector2.ZERO, .3)
			i += 14.0
func _lights(buf: PackedFloat32Array, base: ShaderMaterial, papi: bool) -> void:
	if buf.is_empty(): return
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_colors = true; m.use_custom_data = true; var q := Cells.Quad.make(); var mt: ShaderMaterial = base.duplicate(); mt.set_shader_parameter("papi", papi); mt.set_shader_parameter("gain", 3.0 if papi else 2.2); q.surface_set_material(0, mt); m.mesh = q; m.instance_count = buf.size()/20; m.buffer = buf
	var i := MultiMeshInstance3D.new(); i.multimesh = m; i.custom_aabb = AABB(Vector3(-7000, pl[0]-300, -7000), Vector3(14000, 900, 14000)); i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(i); lights.append(i)

static func pbr(c: Color, r := .6, mt := 0.0, tex := "", scale := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = r; m.metallic = mt
	if tex != "": m.albedo_texture = load("res://assets/tex/%s.webp" % tex); m.uv1_scale = Vector3.ONE*scale; m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m
func _buildings() -> void:
	var glass := pbr(Color(.72, .85, .92), .06, .55, "curtain"); glass.emission_enabled = true; glass.emission = Color(1, .82, .55); glass.emission_texture = load("res://assets/tex/curtain.webp"); glass.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY; glass.emission_energy_multiplier = 0.0; glass_mats.append(glass)
	var wall := pbr(Color(.86, .85, .82), .8); var roof := pbr(Color(.62, .64, .66), .7); var groups := {glass: [PackedVector3Array(), PackedVector3Array(), PackedVector2Array(), PackedInt32Array()], wall: [PackedVector3Array(), PackedVector3Array(), PackedVector2Array(), PackedInt32Array()], roof: [PackedVector3Array(), PackedVector3Array(), PackedVector2Array(), PackedInt32Array()]}
	for b in d.buildings:
		var P: Array = b.p; var g0 := 1e9
		for p in P: g0 = minf(g0, h(p[0], p[1]))
		var top: float = g0+b.h; var G: Array = groups[glass if b.t else wall]; var ar := 0.0
		for i in P.size(): var a: Array = P[i]; var e: Array = P[(i+1) % P.size()]; ar += a[0]*e[1]-e[0]*a[1]
		for i in P.size():
			var a: Array = P[i]; var e: Array = P[(i+1) % P.size()]; var l := Vector2(e[0]-a[0], e[1]-a[1]).length(); if l < .05: continue
			var n := Vector3((e[1]-a[1])/l, 0, (e[0]-a[0])/l)*(1.0 if ar > 0 else -1.0); var o: int = G[0].size(); var ov := 1.2 if b.t else 0.0
			for q in [[a, g0-1.5, 0.0, 1.0], [e, g0-1.5, l, 1.0], [e, top, l, 0.0], [a, top, 0.0, 0.0]]: G[0].append(Vector3(q[0][0]-cx, q[1], -q[0][1]-cz)+n*ov*(1.0-q[3])); G[1].append(n); G[2].append(Vector2(q[2]/14.0, (top-q[1])/14.0))
			G[3].append_array([o, o+2, o+1, o, o+3, o+2] if ar > 0 else [o, o+1, o+2, o, o+2, o+3])
		var R: Array = groups[roof]; var o2: int = R[0].size()
		for p in b.v: R[0].append(Vector3(p[0]-cx, top, -p[1]-cz)); R[1].append(Vector3.UP); R[2].append(Vector2.ZERO)
		for i in b.i: R[3].append(o2+int(i))
	roof.cull_mode = BaseMaterial3D.CULL_DISABLED
	for m in groups: var G: Array = groups[m]; if G[0].size() > 0: _mesh(G[0], G[2], G[3], m, G[1])
var glass_mats: Array = []
func _cyl(p: Vector3, r1: float, r2: float, ht: float, m: Material, seg := 20) -> MeshInstance3D:
	var c := CylinderMesh.new(); c.bottom_radius = r1; c.top_radius = r2; c.height = ht; c.radial_segments = seg; c.rings = 1; c.material = m; var i := MeshInstance3D.new(); i.mesh = c; i.position = p+Vector3(0, ht/2, 0); add_child(i); return i
func _tower() -> void:
	var p := v3(d.tower); var c := pbr(Color(.85, .84, .80), .7); var H := 34.0 if d.icao == "UBBB" else 22.0; _cyl(p, 3.6, 2.8, H, c); _cyl(p+Vector3(0, H, 0), 3.0, 6.2, 2.4, c); var g := pbr(Color(.10, .16, .20), .05, .6); g.emission_enabled = true; g.emission = Color(.5, .75, .7); g.emission_energy_multiplier = 0.0; glass_mats.append(g); _cyl(p+Vector3(0, H+2.4, 0), 5.4, 6.4, 3.2, g); _cyl(p+Vector3(0, H+5.6, 0), 6.9, 6.5, .6, c); _cyl(p+Vector3(0, H+6.2, 0), .12, .05, 7.0, c, 6)
func _box(par: Node3D, s: Vector3, p: Vector3, m: Material) -> void: var b := BoxMesh.new(); b.size = s; b.material = m; var i := MeshInstance3D.new(); i.mesh = b; i.position = p; i.visibility_range_end = 1800; par.add_child(i)
## xidmət maşınları: 0 avtobus, 1 yanacaq, 2 yedəkçi, 3 yük arabaları
func _truck(k: int) -> Node3D:
	var n := Node3D.new(); var w := pbr(Color(.93, .94, .95), .35); var y := pbr(Color(.95, .70, .08), .4); var b := pbr(Color(.03, .035, .04), .5); var gl := pbr(Color(.05, .08, .1), .05, .5); var t := pbr(Color(.0, .42, .48), .4)
	var L: float = [11.5, 9.0, 5.0, 4.0][k]
	match k:
		0: _box(n, Vector3(2.9, 2.5, L), Vector3(0, 1.65, 0), w); _box(n, Vector3(2.94, 1.1, L*.94), Vector3(0, 2.05, 0), gl); _box(n, Vector3(2.95, .25, L), Vector3(0, .9, 0), t)
		1: _box(n, Vector3(2.4, 2.2, 2.0), Vector3(0, 1.6, -L/2+1), w); _box(n, Vector3(2.44, .8, 1.2), Vector3(0, 2.1, -L/2+.9), gl); _box(n, Vector3(2.2, 1.9, L-2.6), Vector3(0, 1.75, 1.1), y); _box(n, Vector3(2.3, .3, L), Vector3(0, .65, 0), b)
		2: _box(n, Vector3(2.6, 1.0, L), Vector3(0, .85, 0), y); _box(n, Vector3(1.7, 1.0, 1.5), Vector3(0, 1.8, .7), gl); _box(n, Vector3(1.8, .1, 1.7), Vector3(0, 2.35, .7), y)
		3:
			_box(n, Vector3(1.3, .9, 2.2), Vector3(0, .75, -2), y)
			for i in 3: _box(n, Vector3(1.5, .15, 2.4), Vector3(0, .5, .8+i*2.8), b); _box(n, Vector3(1.4, .8, 2.1), Vector3(0, 1.0, .8+i*2.8), pbr([Color(.25, .2, .3), Color(.35, .12, .1), Color(.1, .2, .35)][i], .9))
	for s in [-1, 1]:
		for z in [-L*.32, L*.32]: var c := CylinderMesh.new(); c.top_radius = .48; c.bottom_radius = .48; c.height = .3; c.radial_segments = 14; c.rings = 1; c.material = b; var i := MeshInstance3D.new(); i.mesh = c; i.position = Vector3(s*(1.15 if k != 3 else .6), .48, z); i.rotation.z = PI/2; i.visibility_range_end = 900; n.add_child(i)
	return n
func _vehicles() -> void:
	for i in mini(d.stands.size(), 6):
		var s: Array = d.stands[i]; var a := deg_to_rad(s[2]); var f := Vector2(sin(a), cos(a)); var r := Vector2(f.y, -f.x)
		for k in 2:
			var t := _truck([1, 3, 2, 0][(i+k*2) % 4]); var o := f*(8.0-k*14)+r*(24.0 if k == 0 else -24.0); t.position = v3([s[0]+o.x, s[1]+o.y], .05); t.rotation.y = -a+k*.5; add_child(t)
	if d.stands.size() > 2:       # perronda hərəkət edən texnika
		for k in 3: var t := _truck([0, 2, 3][k]); add_child(t); movers.append({n=t, t=k*31.0, v=6.0+k})
func _parked(ac: Array) -> void:
	for i in range(1, mini(d.stands.size(), ac.size()+1)):
		var s: Array = d.stands[i]; var n: Node3D = ac[i-1].call(); n.position = v3([s[0], s[1]], -n.get_meta("ground")); n.rotation.y = -deg_to_rad(s[2]); add_child(n)
func tick(dt: float, night: float) -> void:
	for m in glass_mats: m.emission_energy_multiplier = night*0.38
	var S: Array = d.stands; var n := S.size()
	for m in movers:
		m.t += dt*m.v; var tot := 0.0; var pts: Array[Vector2] = []
		for i in n: var a := deg_to_rad(S[i][2]); pts.append(Vector2(S[i][0], S[i][1])-Vector2(sin(a), cos(a))*34.0)
		for i in range(1, n): tot += pts[i].distance_to(pts[i-1])
		if tot < 5: continue
		var x := fposmod(m.t, tot*2); var back := x > tot; if back: x = 2*tot-x
		for i in range(1, n):
			var l := pts[i].distance_to(pts[i-1]); if x <= l: var p := pts[i-1].lerp(pts[i], x/l); var u := (pts[i]-pts[i-1]).normalized()*(-1.0 if back else 1.0); m.n.position = v3([p.x, p.y], .05); m.n.rotation.y = lerp_angle(m.n.rotation.y, -atan2(u.x, u.y), dt*2); break
			x -= l
