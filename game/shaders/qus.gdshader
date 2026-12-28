shader_type spatial;
render_mode unshaded, world_vertex_coords, cull_disabled, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Qağayılar və kənd quşları: uçuş dairəsi, qanad çalmaq və süzmək burada, nümunənin nömrəsinə görə hesablanır (skript işləmir)
uniform vec4 yer = vec4(0.0, 12.0, -45.0, 14.0); // mərkəz x, hündürlük, z (oyunçuya görə), dairənin radiusu
uniform vec3 rng = vec3(0.95);
uniform float boy = 1.0;
varying float sh;
float h1(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void vertex() {
	float i = float(INSTANCE_ID), a = h1(i), b = h1(i + 7.3), dr = a > 0.5 ? 1.0 : -1.0, an = TIME * (0.28 + 0.22 * b) * dr + a * 40.0, r = yer.w * (0.45 + 0.75 * b);
	vec3 c = vec3(yer.x + cos(an) * r, yer.y + (a - 0.5) * 6.0 + sin(TIME * 0.5 + b * 9.0) * 1.2, player_z + yer.z - b * 18.0 + sin(an) * r * 0.8), f = normalize(vec3(-sin(an), 0.0, cos(an) * 0.8)) * dr, s = vec3(f.z, 0.0, -f.x);
	float gl = smoothstep(-0.2, 0.5, sin(TIME * 0.9 + a * 20.0)), w = (sin(TIME * (9.0 + 3.0 * b) + a * 30.0) * 0.75 * gl + 0.12) * abs(VERTEX.x); // bir çalır, bir süzür
	vec3 u = normalize(vec3(-s.x * 0.45 * dr, 1.0, -s.z * 0.45 * dr)); sh = 0.80 + 0.20 * smoothstep(0.1, -0.1, w) - 0.35 * smoothstep(0.62, 0.80, abs(VERTEX.x));
	VERTEX = bent(c + (s * VERTEX.x + u * (VERTEX.y + w) + f * VERTEX.z) * boy);
}
void fragment() { vec3 c = rng * sh * (amb_sky.rgb * 0.55 + 0.42 * (1.0 - night)); vec4 vf = VFOG; ALBEDO = c * (1.0 - vf.a) + vf.rgb * vf.a; }
