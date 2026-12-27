shader_type spatial;
render_mode world_vertex_coords, cull_disabled, ambient_light_disabled, diffuse_lambert_wrap;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() {
	vec3 w = VERTEX; wp = w;
	float gust = 0.55 + 1.5 * smoothstep(0.35, 0.75, textureLod(noise, w.xz * 0.012 + vec2(TIME * 0.045, TIME * 0.02), 0.0).r);
	float s = (sin(TIME * 1.6 + w.x * 0.7 + w.z * 0.9) * (0.018 + 0.03 * wet) * clamp(w.y, 0.0, 3.0) + sin(TIME * 5.1 + w.x * 3.0 + w.y * 4.0) * 0.008 * clamp(w.y, 0.0, 2.0)) * gust;
	w.x += s; w.z += s * 0.6;
	VERTEX = bent(w);
}
void fragment() {
	vec4 t = texture(tex, UV);
	float v = texture(noise, wp.xz * 0.06).r;
	vec3 c = t.rgb * COLOR.rgb * mix(vec3(0.86, 0.98, 0.84), vec3(1.22, 1.10, 0.92), v) * (1.0 - 0.2 * wet);
	if (snow > 0.01) c = mix(c, SNOW * (0.70 + 0.30 * COLOR.g), snow * smoothstep(0.38, 0.62, v * 0.55 + t.g * 0.5 + 0.10) * 0.88);
	ALBEDO = c;
	ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = 0.36;
	vec3 wn = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	if (!FRONT_FACING) { NORMAL = NORMAL; }
	EMISSION = c * hemi(wn) * COLOR.g;
	ROUGHNESS = 0.55 - 0.2 * wet; SPECULAR = 0.22;
	BACKLIGHT = c * vec3(0.55, 0.60, 0.25);
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
