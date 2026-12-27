shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm : filter_linear_mipmap, repeat_enable;
uniform sampler2D pbr : filter_linear_mipmap, repeat_enable; // R kələ-kötürlük, G AO, B hündürlük
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float depth = 1.0;
uniform float metal = 0.0;
uniform float spec = 0.30;
uniform float macro = 0.35;
uniform float uvk = 1.0;
varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
void fragment() {
	float m = texture(noise, wp.xz * 0.043 + wp.yy * 0.07).r;
	vec3 t = texture(tex, UV * uvk).rgb; vec3 pb = texture(pbr, UV * uvk).rgb; float ao = mix(0.35, 1.0, dot(COLOR.rgb, vec3(0.333))) * mix(1.0, pb.g, 0.85);
	vec3 c = t * mix(vec3(1.0), COLOR.rgb, 0.72) * (1.0 + (m - 0.5) * macro) * (1.0 - 0.32 * wet);
	vec3 n = unpack_n(texture(nrm, UV * uvk).rgb, depth, TANGENT, BINORMAL, NORMAL);
	if (!FRONT_FACING) n = -n;
	vec3 wn = (INV_VIEW_MATRIX * vec4(n, 0.0)).xyz; float sn = snow > 0.01 ? smoothstep(0.30, 0.70, wn.y + (m - 0.5) * 0.7 + (snow - 1.0) * 0.8) : 0.0; c = mix(c, SNOW, sn * 0.94);
	NORMAL = n; ALBEDO = c;
	float rg = mix(clamp(pb.r - wet * (0.28 + 0.30 * (1.0 - pb.b)), 0.10, 1.0), 0.75, sn); // yaşda su çuxurlara yığılır, ora daha parlaq olur
	float gl = 1.0 - rg; vec3 wv = (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz;
	EMISSION = c * hemi(wn) * mix(ao, 1.0, sn * 0.6) + coat_refl(wn, wv) * gl * gl * ao * mix(vec3(1.0), c * 6.0, metal) * (1.0 + 2.0 * metal);
	ROUGHNESS = rg; METALLIC = metal * (1.0 - sn); SPECULAR = (spec + 0.35 * wet) * ao;
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
