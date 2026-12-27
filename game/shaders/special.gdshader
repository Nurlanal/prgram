shader_type spatial;
render_mode world_vertex_coords, cull_disabled, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
// 0 pəncərə işığı, 1 bayraq, 2 parça, 3 su, 4 lövhə, 5 sikkə (laklı)
uniform int kind = 0;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() {
	wp = VERTEX;
	if (kind == 1) { float k = UV.x; VERTEX.x += sin(TIME * 5.0 + k * 7.0) * 0.16 * k; VERTEX.y += sin(TIME * 4.0 + k * 5.0) * 0.06 * k; }
	if (kind == 2) { VERTEX.z += sin(TIME * 3.0 + wp.x * 2.0) * 0.12 * clamp(2.1 - wp.y, 0.0, 1.0); }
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
	else if (kind == 2) { ALBEDO = pow(COLOR.rgb, vec3(2.2)); BACKLIGHT = ALBEDO * 0.4; EMISSION = ALBEDO * amb_sky.rgb * 0.8; }
	else if (kind == 3) { ALBEDO = vec3(0.08, 0.20, 0.25); ROUGHNESS = 0.08; SPECULAR = 0.8; EMISSION = sky_refl.rgb * (0.22 + 0.10 * sin(TIME * 6.0 + wp.x * 9.0 + wp.y * 14.0)); }
	else if (kind == 6) { // traktorun farası: gecə-gündüz işıqlı, bloom ilə parlayır
		float f = pow(clamp(dot(NORMAL, VIEW), 0.0, 1.0), 1.5); ALBEDO = vec3(0.9); ROUGHNESS = 0.1; EMISSION = vec3(1.0, 0.86, 0.58) * (0.35 + f) * mix(1.1, 3.2, night); }
	else { ALBEDO = texture(tex, UV).rgb; ALBEDO *= vec3(0.80, 0.66, 0.42); EMISSION = ALBEDO * (0.12 + amb_sky.rgb * 0.8) + sky_refl.rgb * vec3(1.0, 0.8, 0.4) * 0.35 * pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 2.0); ROUGHNESS = 0.3; SPECULAR = 0.7;
		if (kind == 5) { CLEARCOAT = 1.0; CLEARCOAT_ROUGHNESS = 0.10; EMISSION += vec3(1.0, 0.86, 0.55) * coat_refl((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); } }
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
