shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
// Xəzər: axan dalğa normalları, səmanın əksi (Frenel), günəş parıltısı, sahildə köpük. UV.x – sahildən məsafə / 40
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
#ifndef YUNGUL
uniform sampler2D refl : filter_linear, repeat_disable; // güzgü kamerası: qüllə, çarx, binalar suda görünür (yalnız Canli.sea)
uniform float refl_on = 0.0;
#endif
varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
void fragment() {
	vec2 p = wp.xz; float t = TIME; float d = UV.x * 40.0; float near = smoothstep(90.0, 8.0, length(VERTEX));
	float a = texture(noise, p * 0.045 + vec2(t * 0.012, t * 0.021)).r, b = texture(noise, p * 0.11 - vec2(t * 0.030, -t * 0.013)).r, a2 = texture(noise, (p + vec2(0.6, 0.0)) * 0.045 + vec2(t * 0.012, t * 0.021)).r, b2 = texture(noise, (p + vec2(0.0, 0.4)) * 0.11 - vec2(t * 0.030, -t * 0.013)).r;
	vec3 wn = normalize(vec3((a - a2) * 5.0 * near, 1.0, (b - b2) * 5.0 * near)); vec3 wv = (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz; vec3 r = reflect(-wv, wn);
	float fr = 0.03 + 0.72 * pow(1.0 - clamp(dot(wn, wv), 0.0, 1.0), 4.0); vec3 deep = mix(vec3(0.045, 0.17, 0.19), vec3(0.018, 0.075, 0.115), smoothstep(0.0, 14.0, d));
	float w = d + 1.2 * sin(t * 0.7 + p.y * 0.22) + 2.2 * (a - 0.5); float foam = (smoothstep(1.3, 0.2, w) + 0.6 * smoothstep(0.35, 0.0, abs(w - 3.2))) * smoothstep(0.38, 0.62, b) + 0.5 * smoothstep(0.72, 0.80, a * 0.5 + b * 0.5) * near;
	vec3 sk = mix(sky_refl.rgb * 0.75, sky_refl.rgb * 1.15, smoothstep(0.0, 0.5, r.y)); float gl = pow(clamp(dot(r, normalize(fog_sun.xyz + vec3(0.0, 0.08, 0.0))), 0.0, 1.0), 90.0);
#ifndef YUNGUL
	if (refl_on > 0.5) { vec2 s = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y) + wn.xz * vec2(0.05, 0.13); vec3 q = texture(refl, clamp(s, 0.002, 0.998)).rgb; sk = mix(sk, pow(q, vec3(2.2)) * 2.6, 0.9); fr = clamp(fr * 1.25 + 0.14, 0.0, 0.85); }
#endif
	ALBEDO = deep; NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz); ROUGHNESS = 0.25; SPECULAR = 0.35;
	EMISSION = deep * amb_sky.rgb * 1.4 * (0.8 + 0.5 * a) + sk * fr + vec3(1.0, 0.85, 0.62) * gl * 0.7 + vec3(0.75, 0.80, 0.82) * clamp(foam, 0.0, 1.0) * (amb_sky.rgb + 0.12) * 0.8;
	EMISSION += vec3(1.0, 0.62, 0.28) * night * smoothstep(0.52, 0.62, b) * smoothstep(0.55, 0.62, a) * 0.5 * smoothstep(60.0, 6.0, d); // sahil işıqlarının əksi
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
