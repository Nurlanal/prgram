shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform vec3 tint : source_color = vec3(1.0);
uniform float rough = 0.85;
uniform float spec = 0.15;
uniform float glow = 0.0;
uniform float coat = 0.0;   // lak qatı
void vertex() { VERTEX = bent(VERTEX); }
void fragment() {
	vec3 c = pow(COLOR.rgb, vec3(2.2)) * tint;
	vec3 wn = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz; if (snow > 0.01 && glow < 0.01) c = mix(c, SNOW, 0.85 * smoothstep(0.55, 0.90, wn.y + (snow - 1.0) * 0.8));
	ALBEDO = c; ROUGHNESS = rough - 0.3 * wet * rough; SPECULAR = spec + 0.2 * wet;
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = c * hemi(wn) + c * glow * (0.45 + fr) + sky_refl.rgb * fr * (1.0 - rough) * 0.8;
	if (coat > 0.0) { // rezin, oturacaq kimi boz-qara yerlər mat qalır
		float k = coat * smoothstep(0.03, 0.20, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); CLEARCOAT = k; CLEARCOAT_ROUGHNESS = 0.12;
		EMISSION += k * coat_refl(wn, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz);
	}
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
