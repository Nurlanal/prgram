shader_type spatial;
render_mode world_vertex_coords, unshaded, depth_draw_never, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
varying flat vec4 d;
void vertex() { d = INSTANCE_CUSTOM; VERTEX = bent(VERTEX); }
void fragment() {
	vec2 h = d.xy + d.z; vec2 q = abs(UV * 2.0 - 1.0) * h - d.xy * 0.72; float l = length(max(q, 0.0)) / (d.z + 0.28 * min(d.x, d.y));
	float a = 1.0 - smoothstep(0.0, 1.0, l); ALBEDO = vec3(0.012, 0.012, 0.016); ALPHA = a * a * d.w * (1.0 - 0.35 * snow) * (1.0 - VFOG.a);
}
