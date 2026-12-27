shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap;
uniform sampler2D nrm : filter_linear_mipmap;
uniform sampler2D faces : source_color, filter_linear_mipmap;
uniform vec4 face_rect = vec4(0.0);
uniform float expr = 0.0;      // 0 sakit, 1 əsəbi, 2 gülən, 3 təəccüblü
uniform float rim = 0.25;
// geyim (yalnız Miriş): _c rəng (a = 0 öz teksturası), _p (naxış, toxuma, parıltı), _s naxış rəngi
uniform bool dress = false;
uniform bool no_cap = false;
uniform float boots = 0.0;
uniform sampler2D mask : filter_linear;
uniform vec4 hat_c : source_color = vec4(0.0); uniform vec4 hat_p = vec4(0.0); uniform vec3 hat_s : source_color = vec3(0.0);
uniform vec4 jac_c : source_color = vec4(0.0); uniform vec4 jac_p = vec4(0.0); uniform vec3 jac_s : source_color = vec3(0.0);
uniform vec4 pan_c : source_color = vec4(0.0); uniform vec4 pan_p = vec4(0.0); uniform vec3 pan_s : source_color = vec3(0.0);
uniform vec4 sho_c : source_color = vec4(0.0); uniform vec4 sho_p = vec4(0.0); uniform vec3 sho_s : source_color = vec3(0.0);
bool cap(vec2 u) { return u.x > 0.3345 && u.x < 0.664 && u.y > 0.6655; }
float line(float x, float w) { float a = fwidth(x); return smoothstep(w + a, w, abs(fract(x) - 0.5)) * clamp(1.0 - (a - 0.25) * 2.0, 0.0, 1.0); }
// 0.42: işıqlandırmadan sonra ekranda _c rənginə yaxın çıxsın
vec3 cloth(vec3 c, float mean, vec4 col, vec4 p, vec3 s, vec2 u) {
	float l = 0.42 * min(pow(max(dot(c, vec3(0.3, 0.59, 0.11)) / mean, 0.004), p.y), 1.9); vec3 r = col.rgb;
	if (p.x > 2.5) { r *= 0.72 + 0.5 * line(u.x * 210.0, 0.24); } // velvet
	else if (p.x > 1.5) { r = mix(r, s, 0.34 * line(u.x * 34.0, 0.22) + 0.34 * line(u.y * 34.0, 0.22)); r = mix(r, vec3(0.30, 0.10, 0.06), 0.45 * max(line(u.x * 34.0 + 0.5, 0.03), line(u.y * 34.0 + 0.5, 0.03))); }
	else if (p.x > 0.5) { r = mix(r, s, 0.38 * line(u.x * 84.0, 0.05)); }
	return mix(c, r * l, col.a);
}
void vertex() { VERTEX = bent(VERTEX); if (no_cap && cap(UV)) VERTEX = vec3(0.0, -50.0, 0.0); }
void fragment() {
	vec3 c = texture(tex, UV, -0.6).rgb;
	vec2 f = (UV - face_rect.xy) / max(face_rect.zw, vec2(0.0001));
	if (face_rect.z > 0.0 && f.x > 0.0 && f.y > 0.0 && f.x < 1.0 && f.y < 1.0) {
		vec2 q = vec2((clamp(f.x, 0.004, 0.996) + expr) * 0.25, f.y);
		c = textureGrad(faces, q, dFdx(f) * vec2(0.25, 1.0), dFdy(f) * vec2(0.25, 1.0)).rgb;
	}
	float gloss = 0.0;
	if (dress) {
		vec3 k = texture(mask, UV).rgb;
		if (cap(UV)) { c = cloth(c, 0.0978, hat_c, hat_p, hat_s, UV); }
		else if (UV.x < 0.333 && UV.y > 0.666) { c = mix(c, cloth(c, 0.0138, sho_c, sho_p, sho_s, UV), k.b); gloss = sho_p.z * k.b; }
		else if (k.r + k.g > 0.02) {
			float b = boots * step(k.b, 0.50) * k.g; float cuff = b * step(0.455, k.b);
			vec3 pn = cloth(c, 0.0953, pan_c, pan_p, pan_s, UV);
			if (b > 0.5) { float l = 0.42 * pow(dot(c, vec3(0.3, 0.59, 0.11)) / 0.0953, 0.45); pn = sho_c.rgb * l * (0.95 + 0.35 * cuff); }
			c = mix(mix(c, cloth(c, 0.0939, jac_c, jac_p, jac_s, UV), k.r), pn, k.g); gloss = jac_p.z * k.r + mix(pan_p.z, sho_p.z, b) * k.g;
		}
	}
	c *= 0.84; ALBEDO = c * (1.0 - 0.15 * wet);
	vec3 nn = unpack_n(texture(nrm, UV, -0.4).rgb, 1.0, TANGENT, BINORMAL, NORMAL); NORMAL = nn;
	ROUGHNESS = 0.72 - 0.3 * wet - 0.45 * gloss; SPECULAR = 0.22 + 0.25 * wet + 0.5 * gloss;
	float fr = pow(1.0 - clamp(dot(nn, VIEW), 0.0, 1.0), 3.0);
	EMISSION = ALBEDO * hemi((INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz) + (c * rim + sky_refl.rgb * gloss * 0.22 + sky_refl.rgb * 0.10 * rim * 4.0 * c.g) * fr * (1.0 - 0.6 * night);
	CLEARCOAT = gloss; CLEARCOAT_ROUGHNESS = 0.15; EMISSION += gloss * 0.8 * coat_refl((INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); // laklı ayaqqabı, məxmər parıltısı
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
