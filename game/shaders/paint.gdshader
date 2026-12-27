shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform vec3 tint : source_color = vec3(1.0);
uniform float rough = 0.85;
uniform float spec = 0.15;
uniform float glow = 0.0;
uniform float coat = 0.0;   // lak qatı
uniform float wear = 0.0;   // köhnəlmə: ləkə, toz, solma
uniform float rust = 0.0;   // pas
uniform float steel = 0.0;  // metal əksi
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 lp; varying vec3 ln;
void vertex() {
	if (wear > 0.0) { mat4 inv = inverse(MODEL_MATRIX); lp = (inv * vec4(VERTEX, 1.0)).xyz; ln = abs(normalize((inv * vec4(NORMAL, 0.0)).xyz)); } // naxış obyektlə birgə hərəkət edir
	VERTEX = bent(VERTEX);
}
void fragment() {
	vec3 c = pow(COLOR.rgb, vec3(2.2)) * tint;
	float rg = rough;
	if (wear > 0.0) {
		vec2 uv = ln.y > 0.7 ? lp.xz : (ln.x > ln.z ? lp.zy : lp.xy);
		float a = texture(noise, uv * 0.42).r, b = texture(noise, uv * 2.3 + 0.37).r, r1 = texture(noise, vec2(uv.x * 1.9, uv.y * 0.22) + 0.61).r;
		c = max(c, vec3(0.034)); c *= 1.0 + wear * ((a - 0.5) * 0.75 + (b - 0.5) * 0.45);
		c *= 1.0 - wear * 0.42 * smoothstep(0.52, 0.72, r1) * (1.0 - ln.y); // axıntı izləri
		c = mix(c, vec3(0.30, 0.255, 0.20), wear * 0.30 * smoothstep(0.75, 0.0, lp.y) * (0.4 + b)); // aşağıda yol tozu
		float ru = rust * smoothstep(0.56, 0.70, a * 0.6 + b * 0.4); c = mix(c, mix(vec3(0.20, 0.075, 0.030), vec3(0.36, 0.15, 0.055), b), ru); rg = clamp(rough + wear * (b - 0.4) * 0.35 + ru * 0.4, 0.08, 1.0);
	}
	vec3 wn = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz; if (snow > 0.01 && glow < 0.01) c = mix(c, SNOW, 0.85 * smoothstep(0.55, 0.90, wn.y + (snow - 1.0) * 0.8));
	ALBEDO = c; ROUGHNESS = rg - 0.3 * wet * rg; SPECULAR = spec + 0.2 * wet;
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = c * hemi(wn) + c * glow * (0.45 + fr) + sky_refl.rgb * fr * (1.0 - rg) * 0.8;
	if (steel > 0.0) { vec3 r = reflect(-(INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz, wn); EMISSION += c * steel * mix(amb_gnd.rgb * 0.8, sky_refl.rgb * 1.6, smoothstep(-0.25, 0.45, r.y)) * (1.0 - rg * 0.6); }
	if (coat > 0.0) { // rezin, oturacaq kimi boz-qara yerlər mat qalır
		float k = coat * smoothstep(0.03, 0.20, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); CLEARCOAT = k; CLEARCOAT_ROUGHNESS = 0.12;
		EMISSION += k * coat_refl(wn, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz);
	}
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
