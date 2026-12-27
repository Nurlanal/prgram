shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Real dağ fotoları: arxada qarlı zirvələr, öndə yaşıl dərə. Güzgülü təkrar, tikiş görünmür.
uniform vec3 hor : source_color; uniform vec3 light : source_color; uniform vec3 sun_dir = vec3(0.0, 1.0, 0.0);
uniform sampler2D far_t : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D near_t : source_color, filter_linear_mipmap, repeat_disable;
uniform float haze = 0.0; uniform float snowk = 0.0;
varying vec3 p;
void vertex() { p = VERTEX; }
float tri(float x) { return abs(mod(x + 1.0, 2.0) - 1.0); }
void fragment() {
	float az = atan(p.x, -p.z); float el = p.y / 300.0;
	vec2 g = vec2(dFdx(p.x) + dFdy(p.x), 0.0); float lodd = 0.0;
	// uzaq silsilə: 90°, ön istiqamət fotonun 0.60 nöqtəsinə düşür
	vec4 a = textureLod(far_t, vec2(tri(az / 1.5708 + 0.60), clamp(1.0 - (el + 0.02) / 0.372, 0.002, 0.998)), lodd);
	vec4 b = textureLod(near_t, vec2(tri(az / 1.0472 + 0.42), clamp(1.0 - (el + 0.30) / 0.415, 0.002, 0.998)), lodd);
	vec3 lt = light * 0.80;
	vec3 fc = mix(a.rgb * lt, hor, clamp(0.20 + haze * 1.3 + 0.35 * smoothstep(0.14, 0.0, el), 0.0, 0.97));
	vec3 nc = mix(b.rgb * lt, hor, clamp(0.10 + haze + 0.18 * smoothstep(0.06, -0.02, el), 0.0, 0.95));
	nc = mix(nc, mix(vec3(0.80, 0.85, 0.93) * lt * 1.5 * (0.45 + 0.9 * b.g), hor, 0.25 + haze), snowk * 0.8);
	float m = b.a;
	ALBEDO = mix(fc, nc, m); ALPHA = max(a.a, m);
	vec4 vf = VFOG; ALBEDO = mix(ALBEDO, vf.rgb, vf.a);
}
