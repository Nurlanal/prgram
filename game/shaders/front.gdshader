shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D nrm : filter_linear_mipmap, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float depth = 1.0;
uniform float rough = 0.82;
uniform float spec = 0.30;
uniform float macro = 0.35;

varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
void fragment() {
	float m = texture(noise, wp.xz * 0.043 + wp.yy * 0.07).r;
	vec3 t = texture(tex, UV).rgb; float ao = mix(0.62, 1.0, dot(COLOR.rgb, vec3(0.333)));
	vec3 c = t * 1.3 * mix(vec3(1.0), COLOR.rgb, 0.30) * (1.0 + (m - 0.5) * macro) * (1.0 - 0.32 * wet);
	vec3 nt = texture(nrm, UV).rgb; float gl = nt.b; vec3 n = unpack_n(nt, depth, TANGENT, BINORMAL, NORMAL);
	if (!FRONT_FACING) n = -n;
	float sn = snow > 0.01 ? smoothstep(0.45, 0.80, (INV_VIEW_MATRIX * vec4(n, 0.0)).y + (snow - 1.0) * 0.8) : 0.0; c = mix(c, SNOW, sn * 0.9);
	NORMAL = n; ALBEDO = c;
	float on = step(0.30, fract(sin(dot(floor(wp.xz * 0.45), vec2(12.98, 78.23))) * 43758.5)); // gecə işıqlı evlər
	float fr = 0.10 + 0.6 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
	EMISSION = c * hemi((INV_VIEW_MATRIX * vec4(n, 0.0)).xyz) * ao + gl * (sky_refl.rgb * fr * (1.0 - 0.6 * night) + vec3(1.0, 0.55, 0.19) * night * on * (1.8 + 1.1 * texture(noise, wp.xy * 0.7 + wp.zz).r));
	ROUGHNESS = clamp(rough + 0.12 - t.g * 0.25 - 0.45 * wet, 0.12, 1.0); SPECULAR = (spec + 0.35 * wet) * ao;
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
