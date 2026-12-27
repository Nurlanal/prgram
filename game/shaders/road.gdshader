shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
void fragment() {
	vec2 uv = UV * vec2(1.0, 5.0);
	float n = texture(noise, wp.xz * 0.045).r; float n2 = texture(noise, wp.xz * 0.019 + 0.37).r;
	// təkrarı gizlətmək üçün yolun güzgü nüsxəsi ilə hamar qarışdırılır
	vec2 uv2 = vec2(1.0 - uv.x, uv.y * 0.83 + 0.41); float k = smoothstep(0.42, 0.58, n2);
	vec3 c = mix(texture(tex, uv).rgb, texture(tex, uv2).rgb, k); vec3 nm = mix(texture(nrm, uv).rgb, texture(nrm, uv2).rgb * vec3(-1.0, 1.0, 1.0) + vec3(1.0, 0.0, 0.0), k);
	c *= (0.80 + 0.42 * n) * vec3(0.90, 0.905, 0.93);
	float side = smoothstep(2.6, 3.8, abs(wp.x)); float ao = 1.0 - 0.30 * side;
	float pud = smoothstep(0.60, 0.68, n * 0.7 + n2 * 0.3) * wet;
	float fr = pow(1.0 - clamp(dot(normalize(VIEW), vec3(0.0, 1.0, 0.0) * mat3(INV_VIEW_MATRIX)), 0.0, 1.0), 3.0);
	float rp = texture(noise, wp.xz * 0.9 + vec2(0.0, TIME * 1.7)).r - 0.5;
	c *= 1.0 - 0.45 * wet; c = mix(c, c * 0.5, pud);
	float tr = smoothstep(0.42, 0.20, abs(abs(wp.x) - 1.15) + (n - 0.5) * 0.5); // təkər izləri
	float sn = snow * clamp(0.94 - 0.55 * tr - 0.35 * smoothstep(0.55, 0.70, n2) * (1.0 - side), 0.0, 0.94); c = mix(c, SNOW * (0.90 + 0.12 * n), sn);
	vec3 nn = unpack_n(nm, 0.65 - 0.5 * pud, TANGENT, BINORMAL, NORMAL);
	NORMAL = nn; ALBEDO = c;
	EMISSION = c * hemi((INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz) * ao + sky_refl.rgb * wet * (0.08 + 0.75 * pud) * clamp(fr + 0.16 * pud + 0.05 + rp * 0.16 * pud, 0.0, 1.0);
	ROUGHNESS = mix(0.90, 0.20, max(wet * 0.45, pud)); SPECULAR = 0.25 + 0.5 * wet;
}
