shader_type spatial;
render_mode world_vertex_coords, unshaded, blend_add, depth_draw_never, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
void vertex() { VERTEX = bent(VERTEX); }
void fragment() { float r = length(UV - 0.5) * 2.0; ALBEDO = vec3(1.0, 0.62, 0.26) * pow(clamp(1.0 - r, 0.0, 1.0), 2.0) * night * 0.55 * (1.0 - VFOG.a); }
