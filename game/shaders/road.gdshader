shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D nrm : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D pbr : filter_linear_mipmap, repeat_enable;   // R kələ-kötürlük, G AO, B hündürlük
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D refl : filter_linear, repeat_disable;        // güzgü kamerasının şəkli (planar əks)
uniform float refl_on = 0.0;
uniform float rain = 0.0;
uniform float line = 0.0;   // asfalt: zolaq xətləri
uniform float cila = 0.0;   // cilalı daş: quru halda da zəif güzgü əksi (yalnız tam variantda)
uniform float zebra = 0.0;  // piyada keçidi
varying vec3 wp;
void vertex() { wp = VERTEX; VERTEX = bent(VERTEX); }
#ifdef YUNGUL
// Telefon variantı: relyef sürüşməsi, halqalar və güzgü şəkli yoxdur; gölməçədə səma əks olunur, səthi küy teksturası tərpədir
void fragment() {
	vec2 uv = UV * vec2(1.0, 5.0); float n = texture(noise, wp.xz * 0.045).r, n2 = texture(noise, wp.xz * 0.019 + 0.37).r;
	vec3 c = texture(tex, uv).rgb * (0.80 + 0.42 * n) * (0.85 + 0.30 * n2) * vec3(0.90, 0.905, 0.93); vec3 pb = texture(pbr, uv).rgb; vec3 nm = texture(nrm, uv).rgb;
	float ax = abs(wp.x), side = smoothstep(2.6, 3.8, ax), ao = (1.0 - 0.30 * side) * mix(1.0, pb.g, 0.75), tr = smoothstep(0.42, 0.20, abs(ax - 1.15) + (n - 0.5) * 0.5) * (1.0 - line * 0.5);
	float pud = smoothstep(0.54, 0.60, n * 0.7 + n2 * 0.3 + 0.05 * tr + (0.5 - pb.b) * 0.07 - 0.06 * side) * wet;
	float z = UV.y * 40.0, w = 0.008 + 0.0012 * length(VERTEX), m = smoothstep(0.055 + w, 0.055, abs(ax - 3.42)) + smoothstep(0.055 + w, 0.055, abs(ax - 1.05)) * step(fract(z / 5.0), 0.56);
	float zb = smoothstep(0.24 + w, 0.24, abs(fract(wp.x / 0.95) - 0.5) * 0.95) * step(ax, 3.3); m = mix(m, zb, zebra * step(abs(z - 20.0), 1.6)) * line;
	c = mix(c, vec3(0.66, 0.65, 0.61), clamp(m, 0.0, 1.0) * (0.55 + 0.42 * smoothstep(0.35, 0.6, n * 0.5 + pb.b * 0.5)) * (1.0 - 0.6 * snow));
	c *= (1.0 - 0.34 * wet) * (1.0 - 0.55 * pud) * (1.0 - 0.52 * cila); float sn = snow * clamp(0.94 - 0.55 * tr - 0.35 * smoothstep(0.55, 0.70, n2) * (1.0 - side), 0.0, 0.94); c = mix(c, SNOW * (0.90 + 0.12 * n), sn);
	vec3 nn = unpack_n(nm, 0.62 - 0.59 * pud, TANGENT, BINORMAL, NORMAL); vec2 rp = (texture(noise, wp.xz * 0.35 + vec2(TIME * 0.05, TIME * 0.09)).rg - 0.5) * (0.12 + 0.5 * min(rain, 1.0)) * pud;
	nn = normalize(nn + (VIEW_MATRIX * vec4(rp.x, 0.0, rp.y, 0.0)).xyz * 0.45); NORMAL = nn; ALBEDO = c;
	vec3 wn = (INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz; float up = 1.0 - clamp(dot(nn, VIEW), 0.0, 1.0), fr = 0.04 + 0.96 * up * up * up * up;
	float wetk = max(pud, wet * 0.22 * (1.0 - pb.r * 0.6)) * (1.0 - sn);
	EMISSION = c * hemi(wn) * ao * (1.0 - 0.5 * pud) + sky_refl.rgb * wetk * clamp(fr * 1.2 + 0.46 * pud, 0.0, 0.95);
	ROUGHNESS = mix(mix(pb.r, 0.50, wet * 0.6), 0.40, pud); SPECULAR = (0.25 + 0.35 * wet) * (1.0 - pud) * (1.0 - 0.6 * min(rain, 1.0));
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
#else
// yağış damcılarının gölməçədə açdığı halqalar: normalın meyli
vec2 ripple(vec2 p, float tm) {
	vec2 id = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5); float a = tm * 1.15 + h * 7.0, t = fract(a), h2 = fract(h * 57.3 + floor(a) * 0.37);
	vec2 d = f - (vec2(h2, fract(h2 * 13.7)) - 0.5) * 0.40; float r = length(d), q = r - t * 0.40; return d / (r + 0.01) * sin(q * 70.0) * smoothstep(0.10, 0.0, abs(q)) * (1.0 - t) * smoothstep(0.5, 0.40, r) * step(h2, 0.75);
}
void fragment() {
	vec2 uv = UV * vec2(1.0, 5.0); vec3 wv = (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz; float near = smoothstep(26.0, 6.0, length(VERTEX));
	uv += vec2(-wv.x, -wv.z) / max(wv.y, 0.6) * (texture(pbr, uv).b - 0.5) * 0.006 * near; // relyef: daşlar baxışa görə azca yerdəyişir
	float n = texture(noise, wp.xz * 0.045).r; float n2 = texture(noise, wp.xz * 0.019 + 0.37).r;
	// təkrarı gizlətmək üçün yolun güzgü nüsxəsi ilə hamar qarışdırılır
	vec2 uv2 = vec2(1.0 - uv.x, uv.y * 0.83 + 0.41); float k = smoothstep(0.42, 0.58, n2);
	vec3 c = mix(texture(tex, uv).rgb, texture(tex, uv2).rgb, k); vec3 nm = mix(texture(nrm, uv).rgb, texture(nrm, uv2).rgb * vec3(-1.0, 1.0, 1.0) + vec3(1.0, 0.0, 0.0), k); vec3 pb = mix(texture(pbr, uv).rgb, texture(pbr, uv2).rgb, k);
	c *= (0.80 + 0.42 * n) * vec3(0.90, 0.905, 0.93);
	float side = smoothstep(2.6, 3.8, abs(wp.x)); float ao = (1.0 - 0.30 * side) * mix(1.0, pb.g, 0.75);
	float tr = smoothstep(0.42, 0.20, abs(abs(wp.x) - 1.15) + (n - 0.5) * 0.5) * (1.0 - line * 0.5); // təkər izləri
	float pud = smoothstep(0.54, 0.60, n * 0.7 + n2 * 0.3 + 0.05 * tr + (0.5 - pb.b) * 0.07 - 0.06 * side) * wet; // su əvvəl çuxurlara və izlərə dolur
	if (line > 0.5) { // ağ xətlər: kənarlar bütöv, zolaq araları qırıq; şinlər sürtüb
		float ax = abs(wp.x), w = fwidth(wp.x) + 0.006, z = UV.y * 40.0; float m = smoothstep(0.055 + w, 0.055, abs(ax - 3.42)) + smoothstep(0.055 + w, 0.055, abs(ax - 1.05)) * step(fract(z / 5.0), 0.56);
		if (zebra > 0.5 && abs(z - 20.0) < 1.6) m = smoothstep(0.24 + w, 0.24, abs(fract(wp.x / 0.95) - 0.5) * 0.95) * step(ax, 3.3);
		c = mix(c, vec3(0.66, 0.65, 0.61), clamp(m, 0.0, 1.0) * (0.55 + 0.42 * smoothstep(0.35, 0.6, n * 0.5 + pb.b * 0.5)) * (1.0 - 0.6 * snow)); }
	c *= (1.0 - 0.34 * wet) * (1.0 - 0.52 * cila); c = mix(c, c * 0.45, pud);
	float sn = snow * clamp(0.94 - 0.55 * tr - 0.35 * smoothstep(0.55, 0.70, n2) * (1.0 - side), 0.0, 0.94); c = mix(c, SNOW * (0.90 + 0.12 * n), sn);
	vec3 nn = unpack_n(nm, 0.62 - 0.59 * pud, TANGENT, BINORMAL, NORMAL);
	vec2 rp = vec2(0.0); if (rain > 0.01 && near > 0.01) rp = (ripple(wp.xz * 2.6, TIME) + ripple(wp.xz * 3.7 + 5.3, TIME * 1.13 + 3.0)) * near * min(rain, 1.2);
	rp += (texture(noise, wp.xz * 0.35 + vec2(TIME * 0.05, TIME * 0.09)).rg - 0.5) * 0.10 * wet;
	nn = normalize(nn + (VIEW_MATRIX * vec4(rp.x, 0.0, rp.y, 0.0)).xyz * 0.45 * pud); NORMAL = nn; ALBEDO = c;
	vec3 wn = (INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz; float fr = 0.04 + 0.96 * pow(1.0 - clamp(wv.y, 0.0, 1.0), 4.0);
	// əks: güzgü kamerası varsa kənd özü, yoxdursa səmanın rəngi; şəkil 0..1 olsun deyə iki dəfə tünd çəkilib
	vec3 r = sky_refl.rgb; if (refl_on > 0.5) { vec2 s = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y) + (wn.xz + rp * 0.45) * vec2(0.10, 0.16) * (0.35 + 0.65 * near); vec3 q = texture(refl, clamp(s, 0.002, 0.998)).rgb; r = max(pow(q, vec3(2.2)) * 2.5, sky_refl.rgb * 0.45); }
	float wetk = max(pud, wet * 0.22 * (1.0 - pb.r * 0.6)) * (1.0 - sn);
	if (refl_on > 0.5) wetk = max(wetk, cila * (1.0 - sn) * (1.0 - 0.55 * pb.r) * (0.75 + 0.5 * n));
	EMISSION = c * hemi(wn) * ao * (1.0 - 0.5 * pud) + r * wetk * clamp(fr * 1.2 + 0.46 * pud + 0.05 * length(rp) * pud, 0.0, 0.95) * 1.15;
	ROUGHNESS = mix(mix(pb.r, 0.50, wet * 0.6), 0.40, pud); SPECULAR = (0.25 + 0.35 * wet) * (1.0 - pud) * (1.0 - 0.6 * min(rain, 1.0));
	vec4 vf = VFOG; ALBEDO *= 1.0 - vf.a; SPECULAR *= 1.0 - vf.a; EMISSION = EMISSION * (1.0 - vf.a) + vf.rgb * vf.a;
}
#endif
