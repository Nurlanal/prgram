shader_type spatial;
render_mode unshaded, cull_front, depth_draw_never, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
uniform vec3 top : source_color; uniform vec3 hor : source_color; uniform vec3 sun_col : source_color;
uniform vec3 sun_dir = vec3(0.0, 1.0, 0.0);
uniform float nightk = 0.0; uniform float cover = 0.35;
uniform sampler2D day_t : source_color, filter_linear_mipmap, repeat_disable; uniform sampler2D dusk_t : source_color, filter_linear_mipmap, repeat_disable;
uniform float duskk = 0.0;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 d;
void vertex() { d = VERTEX; }
void fragment() {
	vec3 v = normalize(d);
	float h = clamp(v.y, 0.0, 1.0);
	vec3 c = mix(hor, top, pow(h, 0.55)); float az = atan(v.x, -v.z); float el = asin(clamp(v.y, -1.0, 1.0));
	// real səma fotoları (130°, güzgülü təkrar)
	float u = abs(mod(az / 1.5708 + 0.5, 2.0) - 1.0); vec2 duv = vec2(1.0 - u, 1.0 - clamp(el / 1.40, 0.004, 0.996));
	vec3 pd = textureLod(day_t, duv, 0.0).rgb; vec3 ps = textureLod(dusk_t, duv, 0.0).rgb;
	vec3 ph = mix(pow(pd, vec3(1.7)) * vec3(0.92, 1.08, 1.32), ps * 1.05, duskk); float clear = 1.0 - smoothstep(0.35, 0.9, cover);
	c = mix(c, mix(ph, hor, smoothstep(0.10, 0.0, v.y) * 0.45), clear * (1.0 - nightk));
	float s = max(dot(v, sun_dir), 0.0); c += sun_col * pow(s, 8.0) * 0.10 * (1.0 - nightk);
	c = mix(c, vec3(0.93, 0.95, 1.0), smoothstep(0.9988, 0.9992, s) * smoothstep(0.55, 0.95, nightk) * (1.0 - cover * 0.8));
	if (nightk > 0.05) {
		vec2 g = vec2(atan(v.x, v.z) * 42.0, v.y * 60.0); vec2 id = floor(g); float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5);
		float st = smoothstep(0.11, 0.0, length(fract(g) - vec2(0.3 + 0.4 * fract(r * 17.0), 0.3 + 0.4 * fract(r * 31.0)))) * step(0.90, r);
		c += st * nightk * smoothstep(0.05, 0.3, h) * (0.6 + 0.4 * sin(TIME * 2.0 + r * 60.0));
	}
	if (v.y > 0.01 && (cover > 0.3 || nightk > 0.02)) {
		vec2 p = v.xz / (v.y + 0.12);
		float n = texture(noise, p * 0.085 + vec2(TIME * 0.0022, 0.0)).r * 0.65 + texture(noise, p * 0.24 + vec2(TIME * 0.004, 0.3)).r * 0.35;
		float k = smoothstep(0.72 - cover * 0.55, 0.92 - cover * 0.45, n) * smoothstep(0.02, 0.20, v.y);
		float n2 = texture(noise, p * 0.085 + vec2(TIME * 0.0022, 0.0) + sun_dir.xz * 0.02).r;
		vec3 cc = mix(hor * 0.95 + sun_col * 0.28, hor * 0.72 + top * 0.25, clamp((n2 - 0.45) * 2.2 + cover * 0.45, 0.0, 1.0));
		c = mix(c, mix(cc, cc * 0.35, nightk * 0.6), k * 0.92 * max(smoothstep(0.3, 0.8, cover), nightk));
	}
	ALBEDO = c;
	vec4 vf = VFOG; ALBEDO = mix(ALBEDO, vf.rgb, vf.a);
}
