shader_type spatial;
render_mode unshaded, world_vertex_coords, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Fənərin həcmli işığı: lampadan yerə açılan yumşaq hüzmə (MultiMesh, hamısı bir çəkilişdir). UV.y: 0 lampa, 1 yer
uniform float k = 0.0;
void vertex() { vec2 h = normalize(NORMAL.xz + vec2(0.0001)); NORMAL = normalize(vec3(h.x, 0.12, h.y)); VERTEX = bent(VERTEX); }
void fragment() {
	float d = length(VERTEX), y = clamp(UV.y * 2.0, 0.0, 1.0); float f = abs(dot(normalize(NORMAL), VIEW)); float a = smoothstep(0.02, 0.85, f) * 1.5 * pow(1.0 - y, 1.2) * smoothstep(0.0, 0.03, y) * smoothstep(1.5, 6.0, d) * (1.0 - smoothstep(45.0, 80.0, d));
	ALBEDO = vec3(1.0, 0.74, 0.42) * a * k;
}
