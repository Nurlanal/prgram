shader_type spatial;
render_mode world_vertex_coords, specular_disabled, cull_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_disable;
void vertex() {
	vec3 w = VERTEX;
	float s = sin(TIME * 1.6 + w.x * 0.7 + w.z * 0.9) * (0.018 + 0.03 * wet) * clamp(w.y, 0.0, 3.0);
	w.x += s; w.z += s * 0.6;
	VERTEX = bent(w);
}
void fragment() {
	vec4 t = texture(tex, UV);
	ALBEDO = t.rgb * COLOR.rgb * (1.0 - 0.2 * wet);
	ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = 0.42;
	if (!FRONT_FACING) { NORMAL = -NORMAL; }
	BACKLIGHT = t.rgb * 0.28;
}
