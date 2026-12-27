shader_type spatial;
render_mode world_vertex_coords;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
void fragment() {
	float n = texture(noise, wp.xz * 0.045).r;
	vec3 c = texture(tex, UV * vec2(1.0, 5.0)).rgb * (0.82 + 0.36 * n);
	float pud = smoothstep(0.50, 0.62, n) * wet;
	float fr = pow(1.0 - clamp(dot(normalize(VIEW), vec3(0.0, 1.0, 0.0) * mat3(INV_VIEW_MATRIX)), 0.0, 1.0), 3.0);
	float rp = texture(noise, wp.xz * 0.9 + vec2(0.0, TIME * 1.7)).r - 0.5;
	c *= 1.0 - 0.45 * wet;
	ALBEDO = mix(c, c * 0.35, pud);
	EMISSION = sky_refl.rgb * wet * (0.10 + 0.95 * pud) * clamp(fr + 0.10 + rp * 0.35 * pud, 0.0, 1.0);
	NORMAL_MAP = texture(nrm, UV * vec2(1.0, 5.0)).rgb;
	NORMAL_MAP_DEPTH = 0.9 - 0.7 * pud;
	ROUGHNESS = mix(0.95, 0.22, max(wet * 0.45, pud));
	SPECULAR = 0.12 + 0.6 * wet;
}
