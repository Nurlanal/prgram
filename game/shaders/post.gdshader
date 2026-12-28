shader_type canvas_item;
// Son keçid: itiləşdirmə (yalnız kənarlarda, həddi var ki, haşiyə yaranmasın), bir az dərin rəng, yumşaq kənar qaraltısı
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable;
uniform float sharp = 0.55;
// hərəkət bulanıqlığı: üfüq nöqtəsindən kənarlara, sürətə görə; Miriş və gəlin kamera ilə getdiyi üçün aydın qalır
uniform float blur = 0.0;
uniform vec2 ctr = vec2(0.5, 0.4);
uniform vec4 hero = vec4(0.5, 0.6, 0.1, 0.1);
uniform vec4 bride = vec4(-9.0, 0.0, 0.1, 0.1);
// rəng korreksiyası (color grading): kölgə və işıq ayrı-ayrı çalarlanır; dəyərlər vaxta və havaya görə World.grade-dən gəlir
uniform vec3 shadow_t = vec3(1.0);
uniform vec3 light_t = vec3(1.0);
uniform float satur = 1.0;
uniform float contr = 0.24;
uniform vec3 ray = vec3(0.5, -0.2, 0.0); // həcmli günəş işığı: günəşin ekrandakı yeri və güc
uniform vec3 ray_c : source_color = vec3(1.0);
uniform float drops = 0.0;        // yağışda obyektivin kənarındakı damcılar
float away(vec2 u, vec4 e) { return smoothstep(0.85, 1.5, length((u - e.xy) / max(e.zw, vec2(0.001)))); }
void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE, su = SCREEN_UV;
	if (drops > 0.01) { // seyrək damcılar yalnız kənarlarda: yolu örtmür
		vec2 g = vec2(SCREEN_UV.x * 7.0, SCREEN_UV.y * 7.0 * px.x / px.y), id = floor(g); float h = fract(sin(dot(id, vec2(41.3, 289.1))) * 43758.5), a = TIME * 0.22 + h * 5.0, t = fract(a), h2 = fract(h * 71.0 + floor(a) * 0.61);
		vec2 f = fract(g) - vec2(0.3 + 0.4 * h2, 0.35 + 0.3 * fract(h2 * 9.1) + 0.18 * t * t); float r = 0.05 + 0.08 * fract(h2 * 23.0), l = length(f * vec2(1.0, 0.85)); float m = smoothstep(r, r * 0.6, l) * step(h2, 0.38 * drops) * smoothstep(0.24, 0.46, abs(SCREEN_UV.x - 0.5)) * smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.7, t);
		su = clamp(su - f / r * m * vec2(0.045, 0.03), 0.001, 0.999);
	}
	vec3 c = textureLod(scr, su, 0.0).rgb;
	vec3 a = textureLod(scr, SCREEN_UV + vec2(px.x, 0.0), 0.0).rgb, b = textureLod(scr, SCREEN_UV - vec2(px.x, 0.0), 0.0).rgb, d = textureLod(scr, SCREEN_UV + vec2(0.0, px.y), 0.0).rgb, e = textureLod(scr, SCREEN_UV - vec2(0.0, px.y), 0.0).rgb;
	vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
	if (su == SCREEN_UV) c = clamp(c + (c - (a + b + d + e) * 0.25) * sharp, lo - 0.03, hi + 0.03);
	if (blur > 0.001) {
		vec2 d = SCREEN_UV - ctr; float asp = SCREEN_PIXEL_SIZE.x / SCREEN_PIXEL_SIZE.y; float w = blur * smoothstep(0.10, 0.55, length(d * vec2(1.0, 1.0 / max(asp, 0.4)) * vec2(1.0, asp))) * away(SCREEN_UV, hero) * away(SCREEN_UV, bride);
		if (w > 0.01) {
			vec2 st = d * w * 0.0058; float j = fract(52.9829 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.00584)))) - 0.5; vec3 m = vec3(0.0);
			for (int i = 0; i < 8; i++) m += textureLod(scr, SCREEN_UV - st * (float(i) - 3.5 + j), 0.0).rgb;
			c = mix(c, m / 8.0, smoothstep(0.01, 0.12, w));
		}
	}
	if (ray.z > 0.01) { // günəşə tərəf addımlar: parlaq səma şüa verir, qarşısındakı ağac, bina kəsir
		vec2 dv = ray.xy - SCREEN_UV; vec2 st = dv * min(1.0, 0.55 / max(length(dv), 0.001)) / 9.0; float j = fract(52.9829 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.00584)))), acc = 0.0, wt = 1.0, sm = 0.0;
		for (int i = 0; i < 9; i++) { vec2 p = SCREEN_UV + st * (float(i) + j); if (p.y > 0.0) { vec3 q = textureLod(scr, p, 0.0).rgb; acc += smoothstep(0.50, 0.95, dot(q, vec3(0.3, 0.59, 0.11))) * wt; } sm += wt; wt *= 0.90; }
		c += ray_c * (acc / sm) * ray.z * 0.42 * smoothstep(1.5, 0.15, length(dv)) * (1.0 - 0.6 * dot(c, vec3(0.3, 0.59, 0.11)));
	}
	float l = dot(c, vec3(0.3, 0.59, 0.11)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
	c = max(mix(vec3(l), c, (1.0 + 0.24 * (1.0 - s)) * satur), 0.0); c = mix(c, c * c * (3.0 - 2.0 * c), contr); c *= mix(shadow_t, light_t, smoothstep(0.05, 0.75, l));
	vec2 q = (SCREEN_UV - 0.5) * vec2(0.9, 1.0); c *= 1.0 - 0.26 * smoothstep(0.36, 0.85, length(q));
	COLOR = vec4(c, 1.0);
}
