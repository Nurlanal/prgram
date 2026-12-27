shader_type spatial;
render_mode world_vertex_coords, cull_disabled, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
// 0 pəncərə işığı, 1 bayraq, 2 parça, 3 su, 4 lövhə, 5 sikkə (laklı), 6 fara, 7 şəhər şüşəsi, 8 Alov qülləsi, 9 böyük bayraq, 10 fənər, 11 daim işıqlı, 12 lövhə atlası
uniform int kind = 0;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() {
	wp = VERTEX;
	if (kind == 1) { float k = UV.x; VERTEX.x += sin(TIME * 5.0 + k * 7.0) * 0.16 * k; VERTEX.y += sin(TIME * 4.0 + k * 5.0) * 0.06 * k; }
	if (kind == 2) { VERTEX.z += sin(TIME * 3.0 + wp.x * 2.0) * 0.12 * clamp(2.1 - wp.y, 0.0, 1.0); }
	if (kind == 9) { float k = UV.x; VERTEX.z += sin(TIME * 1.5 + k * 6.0) * 1.8 * k; VERTEX.y += (sin(TIME * 1.2 + k * 4.0) * 0.7 - 1.6 * k) * k; }
	VERTEX = bent(VERTEX);
}
void fragment() {
	ROUGHNESS = 0.9; SPECULAR = 0.1;
	if (kind == 0) {
		float on = step(0.30, fract(sin(dot(floor(wp.xz * 0.45), vec2(12.98, 78.23))) * 43758.5));
		// şüşə: pərdə + səmanın əksi
		vec3 r = (INV_VIEW_MATRIX * vec4(reflect(-VIEW, NORMAL), 0.0)).xyz; float cl = texture(noise, r.xz / (abs(r.y) + 0.35) * 0.22 + wp.xz * 0.01).r;
		float fold = 0.75 + 0.25 * sin((wp.x + wp.z) * 46.0); float cur = smoothstep(0.30, 0.24, abs(fract((wp.x + wp.z) * 0.61) - 0.5));
		ALBEDO = mix(vec3(0.42, 0.38, 0.30) * fold, vec3(0.03, 0.035, 0.04), cur) * (1.0 - 0.5 * night);
		vec3 refl = mix(sky_refl.rgb * 0.45, sky_refl.rgb * 1.25, smoothstep(0.35, 0.75, cl));
		float fr = 0.22 + 0.7 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
		EMISSION = refl * fr * (1.0 - 0.55 * night) + ALBEDO * amb_sky.rgb * 0.6 + vec3(1.0, 0.56, 0.20) * night * on * (2.4 + 0.8 * fold) * mix(1.0, 0.75, cur);
		ROUGHNESS = 0.12; SPECULAR = 0.6;
	} else if (kind == 1) { ALBEDO = texture(tex, UV).rgb; EMISSION = ALBEDO * amb_sky.rgb; }
	else if (kind == 2) { // parça; köynəkdə UV.x = naxış * 2 + metr: 1 enli zolaq, 2 dama, 3 nazik zolaq
		vec3 c0 = COLOR.rgb; float pt = floor(UV.x * 0.5); vec2 q = UV * vec2(1.0, 1.0); vec2 fw2 = fwidth(q); vec3 wt = vec3(0.90, 0.88, 0.82) * max(c0.r, max(c0.g, c0.b));
		if (pt > 0.5) {
			float per = pt > 2.5 ? 0.020 : (pt > 1.5 ? 0.075 : 0.052); vec2 a = abs(fract(q / per) - 0.5); vec2 aa = fw2 / per + 0.02; vec2 ln = clamp((0.25 - a) / aa + 0.5, 0.0, 1.0); ln = mix(ln, vec2(0.5), clamp(aa * 1.2 - 0.6, 0.0, 1.0));
			if (pt > 1.5 && pt < 2.5) { c0 = mix(c0, c0 * 0.42, 0.55 * ln.x + 0.45 * ln.y); vec2 th = clamp((0.035 - abs(a - 0.46)) / aa + 0.5, 0.0, 1.0); c0 = mix(c0, wt, 0.45 * max(th.x, th.y) * clamp(1.4 - aa.x * 2.0, 0.0, 1.0)); }
			else if (pt < 1.5) { c0 = mix(c0, c0 * vec3(0.30, 0.42, 0.62), ln.x); }
			else { c0 = mix(c0, wt.r > 0.86 && c0.b > 0.8 ? c0 * vec3(0.55, 0.66, 0.82) : wt, 0.65 * ln.x); }
		}
		ALBEDO = pow(c0, vec3(2.2)); BACKLIGHT = ALBEDO * 0.4; EMISSION = ALBEDO * amb_sky.rgb * 0.8; }
	else if (kind == 3) { ALBEDO = vec3(0.08, 0.20, 0.25); ROUGHNESS = 0.08; SPECULAR = 0.8; EMISSION = sky_refl.rgb * (0.22 + 0.10 * sin(TIME * 6.0 + wp.x * 9.0 + wp.y * 14.0)); }
	else if (kind == 7) { // şəhər şüşəsi. COLOR: r işıq təsadüfi, g pərdə, b növ (1 köhnə pəncərə, .5 vitrin, .25 maşın, 0 göydələn)
		float ty = COLOR.b; vec2 e = min(UV, 1.0 - UV); float fw = fwidth(UV.x) + 0.001; vec3 fc = ty > 0.9 ? vec3(0.62, 0.58, 0.50) : vec3(0.10, 0.11, 0.12);
		float fr_ = ty > 0.9 ? max(smoothstep(0.075 + fw, 0.075, min(e.x, e.y * 1.5)), max(smoothstep(0.028 + fw, 0.028, abs(UV.x - 0.5)), smoothstep(0.02 + fw, 0.02, abs(UV.y - 0.30)))) : (ty > 0.35 || ty < 0.1 ? smoothstep(0.03 + fw, 0.03, min(e.x, e.y)) : 0.0);
		vec3 wn = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz; vec3 r = (INV_VIEW_MATRIX * vec4(reflect(-VIEW, NORMAL), 0.0)).xyz; float cl = texture(noise, r.xz / (abs(r.y) + 0.35) * 0.22 + wp.zy * 0.015).r;
		float fold = 0.78 + 0.22 * sin(UV.x * 44.0 + COLOR.g * 9.0); float cur = ty > 0.9 ? smoothstep(0.02, 0.0, min(UV.x, 1.0 - UV.x) - 0.10 - 0.36 * COLOR.g) : 0.0;
		vec3 room = ty > 0.35 && ty < 0.9 ? mix(vec3(0.10, 0.08, 0.06), vec3(0.34, 0.28, 0.20), UV.y) * (0.7 + 0.5 * texture(noise, vec2(wp.z + wp.x, wp.y) * 0.35).r) : vec3(0.025, 0.030, 0.036);
		vec3 a = mix(room, vec3(0.46, 0.42, 0.34) * fold, cur); float on = ty > 0.1 && ty < 0.35 ? 0.0 : smoothstep(0.32, 0.34, COLOR.r) * night;
		vec3 warm = mix(vec3(1.0, 0.58, 0.24), vec3(0.95, 0.82, 0.62), step(0.62, COLOR.g)); vec3 lit = warm * (0.55 + 0.75 * UV.y) * (ty > 0.35 && ty < 0.9 ? 1.6 : 1.55) * mix(1.0, 0.72 * fold, cur) * (0.65 + 0.6 * texture(noise, vec2(wp.z + wp.x, wp.y) * 0.5).r);
		vec3 refl = mix(amb_gnd.rgb * 0.5, sky_refl.rgb * mix(0.55, 1.30, smoothstep(0.35, 0.75, cl)), smoothstep(-0.12, 0.10, r.y)); float f2 = (ty < 0.1 ? 0.45 : 0.20) + 0.6 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
		ALBEDO = mix(a, fc, fr_) * (1.0 - 0.5 * on); EMISSION = mix(refl * f2 * (1.0 - 0.7 * on) + a * amb_sky.rgb * 0.5 + lit * on, fc * hemi(wn), fr_); ROUGHNESS = mix(0.12, 0.7, fr_); SPECULAR = mix(0.6, 0.2, fr_);
	} else if (kind == 8) { // Alov qüllələri: gündüz mavi şüşə, gecə aşağıdan yuxarı axan alov işıqları
		vec2 g = fract(UV); float fr_ = max(smoothstep(0.90, 0.96, g.x), smoothstep(0.86, 0.94, g.y)); float h = clamp((UV.y) / 23.8, 0.0, 1.0); vec3 r = (INV_VIEW_MATRIX * vec4(reflect(-VIEW, NORMAL), 0.0)).xyz;
		vec3 refl = mix(vec3(0.10, 0.16, 0.22), sky_refl.rgb * 1.1, smoothstep(-0.3, 0.5, r.y)); float n1 = texture(noise, vec2(UV.x * 0.030, UV.y * 0.018 - TIME * 0.12)).r, n2 = texture(noise, vec2(UV.x * 0.071 + 0.3, UV.y * 0.035 - TIME * 0.21)).r;
		float fl = smoothstep(0.12, 0.62, (n1 * 0.65 + n2 * 0.55) * (1.35 - h * 0.85)); vec3 fire = mix(vec3(0.9, 0.07, 0.01), vec3(1.0, 0.62, 0.10), smoothstep(0.3, 0.95, fl)) * fl;
		ALBEDO = mix(vec3(0.05, 0.09, 0.13), vec3(0.42, 0.46, 0.50), fr_); EMISSION = refl * (0.55 - 0.25 * fr_) * (1.0 - 0.85 * night) + fire * smoothstep(0.35, 0.9, night) * 1.3 * (1.0 - 0.45 * fr_) + ALBEDO * amb_sky.rgb * 0.5; ROUGHNESS = 0.2; SPECULAR = 0.6;
	} else if (kind == 9) { ALBEDO = texture(tex, UV).rgb; BACKLIGHT = ALBEDO * 0.5; EMISSION = ALBEDO * (amb_sky.rgb * 1.1 + 0.30 * night); }
	else if (kind == 10) { ALBEDO = vec3(0.75); EMISSION = vec3(1.0, 0.80, 0.52) * (0.10 + 3.6 * night); } // küçə fənəri
	else if (kind == 11) { ALBEDO = vec3(0.8); EMISSION = vec3(1.0, 0.95, 0.85) * 1.8; }
	else if (kind == 13) { float pn = step(UV.x, 0.5) * step(UV.y, 0.55); ALBEDO = texture(tex, UV).rgb * mix(0.55, 0.62 - 0.22 * night, pn); ROUGHNESS = 0.35; EMISSION = texture(tex, UV).rgb * (amb_sky.rgb * mix(0.7, 0.45, pn) + mix(0.30, 0.0, pn) + mix(0.42, 0.10, pn) * night); } // 28 Mall: lövhə və işıqlı ekranlar
	else if (kind == 12) { ALBEDO = texture(tex, UV).rgb * 0.92; ROUGHNESS = 0.5; EMISSION = ALBEDO * (amb_sky.rgb * 0.9 + 0.55 * night); } // lövhə, mağaza adı
	else if (kind == 6) { // traktorun farası: gecə-gündüz işıqlı, bloom ilə parlayır
		float f = pow(clamp(dot(NORMAL, VIEW), 0.0, 1.0), 1.5); ALBEDO = vec3(0.9); ROUGHNESS = 0.1; EMISSION = vec3(1.0, 0.86, 0.58) * (0.35 + f) * mix(1.1, 3.2, night); }
	else { ALBEDO = texture(tex, UV).rgb; ALBEDO *= vec3(0.80, 0.66, 0.42); EMISSION = ALBEDO * (0.12 + amb_sky.rgb * 0.8) + sky_refl.rgb * vec3(1.0, 0.8, 0.4) * 0.35 * pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 2.0); ROUGHNESS = 0.3; SPECULAR = 0.7;
		if (kind == 5) { CLEARCOAT = 1.0; CLEARCOAT_ROUGHNESS = 0.10; EMISSION += vec3(1.0, 0.86, 0.55) * coat_refl((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); } }
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
