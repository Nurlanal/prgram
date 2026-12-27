shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Bakının üfüqü: k = 0 quru təpələr və buruqlu dəniz, k = 1 şəhər silueti; gecə pəncərələr yanır
uniform vec3 hor : source_color; uniform vec3 light : source_color;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D lit : source_color, filter_linear_mipmap, repeat_disable;
uniform float k = 0.0; uniform float haze = 0.0; uniform float a = 0.0;
varying vec3 p;
void vertex() { p = VERTEX; }
void fragment() {
	float az = atan(p.x, -p.z) / PI + 0.5; float el = p.y / 300.0; float u = 1.0 - abs(fract(az * 0.5 + 0.0) * 2.0 - 1.0); u = az < 0.0 ? -az : (az > 1.0 ? 2.0 - az : az);
	float v = clamp(1.0 - (el + 0.012) / 0.20, 0.004, 0.996); vec4 h = textureLod(tex, vec2(u, v * 0.5), 0.0), c = textureLod(tex, vec2(u, 0.5 + v * 0.5), 0.0); if (el < -0.012) { h.a *= 1.0; }
	vec4 q = mix(h, c, k); vec3 col = mix(q.rgb * light * 0.80, hor, clamp(0.34 + haze + 0.25 * smoothstep(0.08, 0.0, el), 0.0, 0.97));
	col += textureLod(lit, vec2(u, 0.5 + v * 0.5), 0.0).rgb * night * k * 0.9 * (1.0 - haze); ALBEDO = col; ALPHA = q.a * a;
	vec4 vf = VFOG; ALBEDO = mix(ALBEDO, vf.rgb, vf.a);
}
