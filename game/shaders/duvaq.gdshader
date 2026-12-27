shader_type spatial;
render_mode world_vertex_coords, cull_disabled, ambient_light_disabled, depth_draw_never, shadows_disabled;
#include "res://shaders/common.gdshaderinc"
// Gəlinin duvağı: nazik tül, kənarında naxış, qaçanda yellənir
void vertex() { float k = UV.y * UV.y; VERTEX += vec3(sin(TIME * 7.0 + UV.y * 5.0) * 0.05, sin(TIME * 9.0 + UV.x * 6.0) * 0.03, 0.0) * k; VERTEX = bent(VERTEX); }
void fragment() {
	vec2 e = vec2(min(UV.x, 1.0 - UV.x) * 0.7, 1.0 - UV.y); float d = min(e.x, e.y); float w = 0.045 + 0.014 * sin((UV.x + UV.y) * 90.0);
	vec3 c = vec3(0.86, 0.84, 0.80); vec3 n = FRONT_FACING ? NORMAL : -NORMAL; NORMAL = n;
	ALBEDO = c * 0.5; ALPHA = mix(0.30, 0.72, smoothstep(w + 0.012, w - 0.012, d)) + 0.22 * pow(1.0 - abs(dot(n, VIEW)), 2.0); ROUGHNESS = 0.8; SPECULAR = 0.1;
	EMISSION = c * (amb_sky.rgb * 0.75 + amb_gnd.rgb * 0.35);
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
