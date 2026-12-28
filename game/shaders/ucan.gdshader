shader_type spatial;
render_mode unshaded, world_vertex_coords, cull_disabled, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Küləkdə uçan ləçəklər və kəpənəklər: yerləri dünyaya bağlıdır, oyunçunun qabağında təkrarlanır
uniform float k = 1.0;
varying vec3 col; varying float kind;
float h1(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void vertex() {
	float i = float(INSTANCE_ID), a = h1(i), b = h1(i + 3.1), c = h1(i + 5.7), t = TIME; kind = step(0.72, c); float L = 34.0;
	vec3 p = vec3((a - 0.5) * 15.0 + sin(t * 0.7 + b * 20.0) * 0.9, 0.0, 0.0); float z = mod(b * L + t * (0.5 + c) * (1.0 - kind) - player_z, L); p.z = player_z + 1.0 - z;
	p.y = mix(0.25 + 4.2 * fract(c * 9.0 - t * (0.05 + 0.05 * a)), 0.7 + 0.8 * a + 0.35 * sin(t * 2.6 + a * 30.0), kind); p.x += kind * sign(p.x + 0.01) * 2.6;
	float an = t * (1.3 + 2.0 * a) * (1.0 - 0.7 * kind) + b * 30.0, fl = kind * abs(sin(t * 13.0 + a * 30.0)) * 1.1; vec2 q = VERTEX.xz * mix(0.055, 0.075, kind) * k * smoothstep(L, L - 6.0, z);
	vec3 r = vec3(cos(an), 0.0, sin(an)), f = normalize(vec3(-sin(an), mix(sin(an * 1.7), 0.3, kind), cos(an))), n = vec3(0.0, 1.0, 0.0);
	VERTEX = bent(p + r * q.x * cos(fl) + f * q.y + n * abs(q.x) * sin(fl)); col = kind > 0.5 ? mix(vec3(1.0, 0.86, 0.35), vec3(0.95, 0.96, 1.0), step(0.5, b)) : mix(vec3(0.98, 0.55, 0.68), vec3(1.0, 0.90, 0.92), a);
}
void fragment() {
	vec2 q = UV * 2.0 - 1.0; float s = mix(length(q * vec2(1.35, 1.0)), length(vec2(abs(q.x) - 0.52, q.y * 0.62)) * 2.0, kind); if (s > 1.0) discard;
	ALBEDO = col * (1.0 - 0.25 * s) * (amb_sky.rgb * 0.7 + 0.42 * (1.0 - night));
}
