shader_type canvas_item;
// Son keçid: itiləşdirmə (yalnız kənarlarda, həddi var ki, haşiyə yaranmasın), bir az dərin rəng, yumşaq kənar qaraltısı
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable;
uniform float sharp = 0.55;
// hərəkət bulanıqlığı: üfüq nöqtəsindən kənarlara, sürətə görə; Miriş və gəlin kamera ilə getdiyi üçün aydın qalır
uniform float blur = 0.0;
uniform vec2 ctr = vec2(0.5, 0.4);
uniform vec4 hero = vec4(0.5, 0.6, 0.1, 0.1);
uniform vec4 bride = vec4(-9.0, 0.0, 0.1, 0.1);
float away(vec2 u, vec4 e) { return smoothstep(0.85, 1.5, length((u - e.xy) / max(e.zw, vec2(0.001)))); }
void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE; vec3 c = textureLod(scr, SCREEN_UV, 0.0).rgb;
	vec3 a = textureLod(scr, SCREEN_UV + vec2(px.x, 0.0), 0.0).rgb, b = textureLod(scr, SCREEN_UV - vec2(px.x, 0.0), 0.0).rgb, d = textureLod(scr, SCREEN_UV + vec2(0.0, px.y), 0.0).rgb, e = textureLod(scr, SCREEN_UV - vec2(0.0, px.y), 0.0).rgb;
	vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
	c = clamp(c + (c - (a + b + d + e) * 0.25) * sharp, lo - 0.03, hi + 0.03);
	if (blur > 0.001) {
		vec2 d = SCREEN_UV - ctr; float asp = SCREEN_PIXEL_SIZE.x / SCREEN_PIXEL_SIZE.y; float w = blur * smoothstep(0.10, 0.55, length(d * vec2(1.0, 1.0 / max(asp, 0.4)) * vec2(1.0, asp))) * away(SCREEN_UV, hero) * away(SCREEN_UV, bride);
		if (w > 0.01) {
			vec2 st = d * w * 0.013; float j = fract(52.9829 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.00584)))) - 0.5; vec3 m = vec3(0.0);
			for (int i = 0; i < 6; i++) m += textureLod(scr, SCREEN_UV - st * (float(i) - 2.5 + j), 0.0).rgb;
			c = mix(c, m / 6.0, smoothstep(0.01, 0.12, w));
		}
	}
	float l = dot(c, vec3(0.3, 0.59, 0.11)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
	c = mix(vec3(l), c, 1.0 + 0.16 * (1.0 - s)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.24);
	vec2 q = (SCREEN_UV - 0.5) * vec2(0.9, 1.0); c *= 1.0 - 0.26 * smoothstep(0.36, 0.85, length(q));
	COLOR = vec4(c, 1.0);
}
