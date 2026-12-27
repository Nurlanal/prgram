shader_type spatial;
render_mode world_vertex_coords, specular_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D nrm : hint_normal, filter_linear_mipmap, repeat_enable;
uniform float depth = 1.0;
void vertex() { VERTEX = bent(VERTEX); }
void fragment() {
	ALBEDO = texture(tex, UV).rgb * COLOR.rgb * (1.0 - 0.28 * wet);
	NORMAL_MAP = texture(nrm, UV).rgb;
	NORMAL_MAP_DEPTH = depth;
}
