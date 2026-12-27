shader_type spatial;
render_mode unshaded, world_vertex_coords, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
#include "res://shaders/common.gdshaderinc"
// Yerə dəyən damcıların sıçrantısı: hər nümunə TIME-a görə təsadüfi yerdə qısa tac açır
uniform float rain = 0.0;
varying float t; varying float seed;
float h1(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void vertex() {
	float i = float(INSTANCE_ID), a = TIME * 2.6 + h1(i) * 9.0; t = fract(a); seed = h1(i * 1.7 + floor(a) * 0.31); float s2 = h1(seed * 91.0 + i);
	vec3 c = vec3((s2 - 0.5) * 9.0, 0.02, floor(player_z / 32.0) * 32.0 + h1(seed * 37.0 + i * 0.3) * 32.0); if (c.z > player_z + 2.2) c.z -= 32.0; // dünyaya bağlı yerlər
	vec3 r = normalize((INV_VIEW_MATRIX * vec4(1.0, 0.0, 0.0, 0.0)).xyz); float k = (0.07 + 0.08 * seed) * (0.5 + t) * step(seed, rain * 0.85);
	VERTEX = bent(c + (r * (UV.x - 0.5) * 2.0 + vec3(0.0, 1.0 - UV.y, 0.0) * 1.5) * k);
}
void fragment() {
	vec2 q = vec2(UV.x * 2.0 - 1.0, 1.0 - UV.y); float a = 0.0;
	for (int i = 0; i < 5; i++) { float f = float(i) * 0.4 - 0.8; vec2 p = vec2(f * (0.3 + 0.7 * t), (1.0 - f * f * 0.4) * 3.2 * t * (1.0 - t)); a = max(a, smoothstep(0.15, 0.05, length(q - p))); }
	a = max(a, smoothstep(0.10, 0.02, abs(length(q * vec2(1.0, 3.0)) - t)) * 0.6); ALBEDO = sky_refl.rgb * 0.9 + 0.22; ALPHA = a * (1.0 - t) * 0.95;
}
