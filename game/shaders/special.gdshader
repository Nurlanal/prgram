shader_type spatial;
render_mode world_vertex_coords, cull_disabled;
#include "res://shaders/common.gdshaderinc"
// 0 pəncərə işığı, 1 bayraq, 2 parça, 3 su, 4 lövhə/sikkə
uniform int kind = 0;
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
		ALBEDO = mix(vec3(0.10, 0.14, 0.18), vec3(0.32, 0.42, 0.5), clamp(wp.y * 0.3 - 0.2, 0.0, 1.0)) * 1.2;
		EMISSION = vec3(1.0, 0.62, 0.22) * night * on * 1.5; ROUGHNESS = 0.2; SPECULAR = 0.6;
	} else if (kind == 1) { ALBEDO = texture(tex, UV).rgb; }
	else if (kind == 2) { ALBEDO = pow(COLOR.rgb, vec3(2.2)); BACKLIGHT = ALBEDO * 0.4; }
	else if (kind == 3) { ALBEDO = vec3(0.08, 0.20, 0.25); ROUGHNESS = 0.08; SPECULAR = 0.8; EMISSION = sky_refl.rgb * (0.22 + 0.10 * sin(TIME * 6.0 + wp.x * 9.0 + wp.y * 14.0)); }
	else { ALBEDO = texture(tex, UV).rgb; EMISSION = ALBEDO * 0.25; }
}
