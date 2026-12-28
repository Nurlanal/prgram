class_name Weather
extends Node3D
## Hava, günün vaxtı, səma, bulud, yağıntı, ildırım. Bütün parametrlər fizikaya da ötürülür (külək, turbulentlik, yaş zolaq).
## vis: görmə məsafəsi m; base/top AMSL-ə nisbətən hava limanı üstü m
const PRE := {
	"sunny": {cov=0.20, base=1500.0, top=3300.0, den=1.1, rain=0.0, snow=0.0, vis=60000.0, wind=3.0, turb=0.35, cirrus=0.35, haze=0.0, fog=0.0},
	"cloudy": {cov=0.50, base=1100.0, top=3000.0, den=1.0, rain=0.0, snow=0.0, vis=35000.0, wind=6.0, turb=0.8, cirrus=0.6, haze=0.08, fog=0.0},
	"rain": {cov=0.74, base=650.0, top=3600.0, den=1.3, rain=0.45, snow=0.0, vis=9000.0, wind=8.0, turb=1.3, cirrus=0.0, haze=0.55, fog=0.00004},
	"heavy_rain": {cov=0.90, base=420.0, top=4600.0, den=1.6, rain=1.0, snow=0.0, vis=3200.0, wind=12.0, turb=2.3, cirrus=0.0, haze=0.85, fog=0.00016},
	"fog": {cov=0.12, base=1600.0, top=2600.0, den=0.9, rain=0.0, snow=0.0, vis=900.0, wind=1.5, turb=0.1, cirrus=0.0, haze=0.85, fog=0.0062},
	"fog_rain": {cov=0.80, base=300.0, top=2600.0, den=1.3, rain=0.35, snow=0.0, vis=1500.0, wind=4.0, turb=0.6, cirrus=0.0, haze=0.85, fog=0.0016},
	"snow": {cov=0.80, base=550.0, top=2900.0, den=1.1, rain=0.0, snow=0.75, vis=3500.0, wind=5.0, turb=0.8, cirrus=0.0, haze=0.75, fog=0.00022},
	"storm": {cov=0.84, base=600.0, top=7500.0, den=1.9, rain=0.9, snow=0.0, vis=5000.0, wind=15.0, turb=3.6, cirrus=0.0, haze=0.75, fog=0.0001},
	"wind": {cov=0.32, base=1400.0, top=2500.0, den=0.9, rain=0.0, snow=0.0, vis=45000.0, wind=17.0, turb=2.6, cirrus=0.5, haze=0.05, fog=0.0},
	"crosswind": {cov=0.22, base=1500.0, top=2500.0, den=0.9, rain=0.0, snow=0.0, vis=45000.0, wind=11.0, turb=1.4, cirrus=0.4, haze=0.0, fog=0.0},
}
const ORDER := ["sunny", "cloudy", "rain", "heavy_rain", "fog", "fog_rain", "snow", "storm", "wind", "crosswind"]
const TIMES := {"sunrise": 6.35, "morning": 9.0, "noon": 13.0, "golden": 18.2, "sunset": 19.35, "blue": 19.95, "night": 23.0}
var cur: Dictionary = PRE.sunny.duplicate(); var target: Dictionary = PRE.sunny.duplicate(); var id := "sunny"; var hour := 13.0; var time_flow := true; var elev_base := 0.0; var wind_dir := 330.0; var intensity := 1.0
var sun := DirectionalLight3D.new(); var env := Environment.new(); var we := WorldEnvironment.new(); var sky_m := ShaderMaterial.new(); var cloud_m := ShaderMaterial.new(); var cloud_q := MeshInstance3D.new(); var precip: Array[MeshInstance3D] = []; var cloud3d: ImageTexture3D
var sun_dir := Vector3.UP; var sun_elev := 45.0; var night := 0.0; var wet := 0.0; var snowc := 0.0; var flash := 0.0; var off := Vector3.ZERO; var ox := 0.0; var oz := 0.0; var t := 0.0; var in_cloud := 0.0; var _sky_t := 0.0; var _fl_t := 6.0; var q: Dictionary; var shadow_on := true
signal thunder(delay: float)

func setup() -> void:
	var im: Image = (load("res://assets/tex/cloud3d.png") as Texture2D).get_image(); if im.is_compressed(): im.decompress()
	im.convert(Image.FORMAT_RGB8); var sl: Array[Image] = []
	for z in 64: sl.append(null)
	# atlas dilimləri y üzrədir → texture3D z=dərinlik; (x, z, y) sırası ilə yenidən qurulur
	var d := im.get_data(); var bufs := []
	for z in 64: var b := PackedByteArray(); b.resize(64*64*2); bufs.append(b)
	for y in 64:
		var ax := (y % 8)*64; var ay := (y/8)*64
		for z in 64:
			var b: PackedByteArray = bufs[z]; var o := ((ay+z)*512+ax)*3; var w := y*128
			for x in 64: b[w] = d[o]; b[w+1] = d[o+1]; w += 2; o += 3
			bufs[z] = b
	for z in 64: sl[z] = Image.create_from_data(64, 64, false, Image.FORMAT_RG8, bufs[z])
	cloud3d = ImageTexture3D.new(); cloud3d.create(Image.FORMAT_RG8, 64, 64, 64, false, sl)
	sky_m.shader = load("res://shaders/sky.gdshader"); sky_m.set_shader_parameter("noise", load("res://assets/tex/detail.webp")); var sk := Sky.new(); sk.sky_material = sky_m; sk.radiance_size = Sky.RADIANCE_SIZE_128; sk.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	env.background_mode = Environment.BG_SKY; env.sky = sk; env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_white = 6.0; env.fog_enabled = true; env.fog_mode = Environment.FOG_MODE_EXPONENTIAL; env.fog_aerial_perspective = 0.35; env.fog_sky_affect = 0.0
	env.glow_enabled = true; env.glow_intensity = 0.55; env.glow_bloom = 0.02; env.glow_hdr_threshold = 1.05; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE; we.environment = env; add_child(we)
	sun.shadow_enabled = true; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS; sun.directional_shadow_max_distance = 220.0; sun.shadow_bias = 0.06; sun.shadow_normal_bias = 1.2; add_child(sun)
	cloud_m.shader = load("res://shaders/clouds.gdshader"); cloud_m.set_shader_parameter("cnoise", cloud3d); cloud_m.render_priority = -10; var qm := QuadMesh.new(); qm.size = Vector2(2, 2); cloud_q.mesh = qm; cloud_q.material_override = cloud_m; cloud_q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; cloud_q.extra_cull_margin = 16384; cloud_q.custom_aabb = AABB(Vector3.ONE*-1e5, Vector3.ONE*2e5); cloud_q.ignore_occlusion_culling = true; add_child(cloud_q)
	for i in 3:
		var m := MeshInstance3D.new(); var c := CylinderMesh.new(); var r: float = [2.6, 5.5, 11.0][i]; c.top_radius = r; c.bottom_radius = r; c.height = r*5.0; c.cap_top = false; c.cap_bottom = false; c.radial_segments = 24; c.rings = 1; m.mesh = c; var sm := ShaderMaterial.new(); sm.shader = load("res://shaders/precip.gdshader"); sm.set_shader_parameter("layer", 1.0+i*0.5); sm.render_priority = 5; m.material_override = sm; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.visible = false; add_child(m); precip.append(m)

func set_weather(w: String, instant := false) -> void:
	id = w; target = PRE[w].duplicate()
	if instant: cur = target.duplicate(); wet = clampf(cur.rain*1.6, 0, 1); snowc = clampf(cur.snow*1.2, 0, 1)
func guard() -> void:      # GfxGuard: şübhəli mühit effektlərini söndür/yandır
	var s := GfxGuard.is_on("sky"); env.background_mode = Environment.BG_SKY if s else Environment.BG_COLOR; env.background_color = Color(.42, .60, .82); env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY if s else Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(.62, .70, .80); env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY if s else Environment.REFLECTION_SOURCE_DISABLED; env.fog_enabled = GfxGuard.is_on("fog")
func wind_vec() -> Vector3:   # küləyin ESDİYİ istiqamət (dünya)
	var a := deg_to_rad(wind_dir+180.0); return Vector3(sin(a), 0, -cos(a))*float(cur.wind)

func update(dt: float, cam: Camera3D, vel: Vector3, inside: bool) -> void:
	t += dt; if time_flow: hour = fposmod(hour+dt/3600.0, 24.0)
	for k in cur: cur[k] = lerpf(cur[k], target[k]*(intensity if k in ["rain", "snow"] else 1.0), clampf(dt*0.06, 0, 1))
	wet = move_toward(wet, clampf(cur.rain*1.6, 0, 1), dt*0.02); snowc = move_toward(snowc, clampf(cur.snow*1.2, 0, 1), dt*0.01)
	# günəş (yay ortası, 40.3°N; yerli vaxt UTC+4, 48°E → günorta ≈ 12:50)
	var ha := deg_to_rad((hour-12.85)*15.0); var dec := deg_to_rad(17.0); var la := deg_to_rad(40.3); var se := sin(la)*sin(dec)+cos(la)*cos(dec)*cos(ha); sun_elev = rad_to_deg(asin(se)); var az := atan2(-sin(ha)*cos(dec), cos(la)*sin(dec)-sin(la)*cos(dec)*cos(ha)); var ce := sqrt(maxf(1-se*se, 0)); sun_dir = Vector3(sin(az)*ce, se, -cos(az)*ce)
	var e := sun_elev; var day := smoothstep(-6.0, 10.0, e); night = 1.0-smoothstep(-8.0, 2.0, e); var gold := smoothstep(-7.0, 1.0, e)*(1.0-smoothstep(4.0, 22.0, e)); var hz: float = cur.haze
	var ovc: float = clampf(cur.cov*1.3-0.25, 0, 0.92); var suncol := Color(1.0, 0.96, 0.90).lerp(Color(1.0, 0.50, 0.20), 1.0-smoothstep(-1.0, 20.0, e))
	var camy := cam.global_position.y; var above := smoothstep(elev_base+cur.top*0.6, elev_base+cur.top, camy); var occ: float = ovc*(1.0-above); in_cloud = 0.0
	if night > 0.98: sun.light_energy = 0.045*(1.0-ovc*0.8); sun.light_color = Color(0.62, 0.72, 1.0)
	else: sun.light_energy = 1.55*smoothstep(-2.0, 14.0, e)*(1.0-occ*0.88)+0.02; sun.light_color = suncol
	var md := Vector3(-0.45, 0.72, -0.53).normalized(); var ld := md if night > 0.98 else (sun_dir if sun_dir.y > 0.01 else Vector3(sun_dir.x, 0.01, sun_dir.z).normalized()); sun.look_at_from_position(ld*10.0, Vector3.ZERO, Vector3.UP if absf(ld.y) < 0.99 else Vector3.RIGHT); sun.shadow_enabled = shadow_on and sun.light_energy > 0.1
	var alt := clampf(camy/12000.0, 0, 1); var zen := Color(0.008, 0.013, 0.032).lerp(Color(0.13, 0.31, 0.68), day).lerp(Color(0.05, 0.14, 0.42), alt*day*0.8); var hor := Color(0.022, 0.030, 0.058).lerp(Color(0.62, 0.76, 0.92), day); hor = hor.lerp(Color(0.80, 0.56, 0.44), gold*0.55); var grey := Color(0.045, 0.05, 0.062).lerp(Color(0.60, 0.64, 0.69), day)
	hor = hor.lerp(grey, occ*0.75); var hzz := hz*(1.0-above)
	sky_m.set_shader_parameter("zenith", zen.lerp(grey*0.8, occ*0.55)); sky_m.set_shader_parameter("horizon", hor); sky_m.set_shader_parameter("sunset", Color(0.95, 0.36, 0.10)*gold*(1.0-occ)); sky_m.set_shader_parameter("sun_col", suncol); sky_m.set_shader_parameter("ground", hor.darkened(0.35)); sky_m.set_shader_parameter("bounce", Color(0.012, 0.013, 0.018).lerp(Color(0.40, 0.36, 0.30), day*(1.0-occ*0.4))); RenderingServer.global_shader_parameter_set("g_shade", 0.74*(1.0-occ)*smoothstep(0.5, 6.0, e)*(1.0-hz*0.6)); sky_m.set_shader_parameter("night", night*(1.0-occ)); sky_m.set_shader_parameter("haze", hzz); sky_m.set_shader_parameter("haze_col", grey); sky_m.set_shader_parameter("cirrus", cur.cirrus); sky_m.set_shader_parameter("sun_dir", sun_dir); sky_m.set_shader_parameter("moon_dir", md); sky_m.set_shader_parameter("t", t); sky_m.set_shader_parameter("flash", flash)
	env.ambient_light_sky_contribution = lerpf(0.75, 0.70, day); env.ambient_light_color = Color(0.35, 0.42, 0.55).lerp(Color(0.80, 0.82, 0.86), day); env.ambient_light_energy = lerpf(0.17, 0.80, day)+flash*0.5
	var fogc := hor.lerp(grey, hzz); env.fog_light_color = fogc; env.fog_light_energy = 1.0; env.fog_sun_scatter = 0.12*gold; var vis: float = lerpf(cur.vis, 70000.0, above); env.fog_density = 1.9/maxf(vis, 200.0) if cur.fog < 0.001 else 1.9/maxf(vis*6.0, 9000.0)
	env.tonemap_exposure = lerpf(1.65, 0.84, day)*(1.0+occ*0.12)
	# bulud
	var wv := wind_vec(); off += -wv*dt*1.6
	var P := 11000.0*19.0*13.0; cloud_m.set_shader_parameter("sun_col", suncol.lerp(Color(.6, .7, 1), night)); cloud_m.set_shader_parameter("sun_e", 1.28*smoothstep(-5.0, 10.0, e)+0.025*night); cloud_m.set_shader_parameter("amb_top", hor.lerp(zen, 0.35)*(0.9*day+0.25)); cloud_m.set_shader_parameter("amb_bot", (Color(0.07, 0.065, 0.07).lerp(Color(0.40, 0.46, 0.54), day))*(1.0-0.35*ovc)); cloud_m.set_shader_parameter("fog_col", fogc); cloud_m.set_shader_parameter("density", cur.den); cloud_m.set_shader_parameter("fog_den", cur.fog); cloud_m.set_shader_parameter("fog_top", 170.0 if id == "fog" else 700.0); cloud_m.set_shader_parameter("fog_base", elev_base); cloud_m.set_shader_parameter("flash", flash)
	var g := RenderingServer; g.global_shader_parameter_set("g_night", clampf(night*1.15, 0, 1)); g.global_shader_parameter_set("g_lights", clampf(maxf(night, maxf(hz*0.8, 0.30)), 0, 1)); g.global_shader_parameter_set("g_vis", clampf(vis, 700.0, 42000.0)); g.global_shader_parameter_set("g_wet", wet); g.global_shader_parameter_set("g_snow", snowc); g.global_shader_parameter_set("g_time", fposmod(t, 3600.0)); g.global_shader_parameter_set("g_sun", ld); g.global_shader_parameter_set("g_cloud_cov", cur.cov); g.global_shader_parameter_set("g_cloud_base", elev_base+cur.base); g.global_shader_parameter_set("g_cloud_top", elev_base+cur.top); g.global_shader_parameter_set("g_cloud_off", Vector3(fposmod(off.x+ox, P), 0, fposmod(off.z+oz, P))); g.global_shader_parameter_set("g_cloud_shadow", (1.0-ovc)*day)
	cloud_q.visible = (cur.cov > 0.02 or cur.fog > 1e-6) and GfxGuard.is_on("cloud")
	# yağıntı
	var below: bool = camy < elev_base+cur.base+300.0; var am: float = maxf(cur.rain, cur.snow) if below else 0.0; var rel := Vector3(0, -9.0 if cur.snow < 0.1 else -1.6, 0)+wv*0.5-vel*(0.8 if cur.snow < 0.1 else 0.5)
	for i in 3:
		var m := precip[i]; m.visible = am > 0.02 and not inside and i < int(q.get("rain", 3))
		if m.visible: var up := -rel.normalized(); var x := up.cross(Vector3(0.1, 0.2, 1)).normalized(); m.global_transform = Transform3D(Basis(x, up, x.cross(up)), cam.global_position+vel*0.0); var sm: ShaderMaterial = m.material_override; sm.set_shader_parameter("amount", am); sm.set_shader_parameter("snow", 1.0 if cur.snow > cur.rain else 0.0); sm.set_shader_parameter("tint", grey.lightened(0.25))
	# ildırım
	flash = maxf(flash-dt*3.5, 0.0)
	if id == "storm":
		_fl_t -= dt
		if _fl_t <= 0.0: _fl_t = randf_range(4, 14); flash = randf_range(1.2, 2.6); thunder.emit(randf_range(0.8, 5.0))
