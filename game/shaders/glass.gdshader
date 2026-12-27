shader_type spatial;
render_mode world_vertex_coords, blend_mix, shadows_disabled;
#include "res://shaders/common.gdshaderinc"
void vertex() { VERTEX = bent(VERTEX); }
void fragment() { float r = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0); ALBEDO = vec3(0.95); ALPHA = 0.12 + 0.6 * r; ROUGHNESS = 0.05; SPECULAR = 0.9; ALPHA *= 1.0 - VFOG.a;
#ifdef TEK
	ALBEDO = sky_refl.rgb;
#endif
}
