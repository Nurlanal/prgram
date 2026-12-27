shader_type canvas_item;
// Son keçid: itiləşdirmə (yalnız kənarlarda, həddi var ki, haşiyə yaranmasın), bir az dərin rəng, yumşaq kənar qaraltısı
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable;
uniform float sharp = 0.55;
void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE; vec3 c = textureLod(scr, SCREEN_UV, 0.0).rgb;
	vec3 a = textureLod(scr, SCREEN_UV + vec2(px.x, 0.0), 0.0).rgb, b = textureLod(scr, SCREEN_UV - vec2(px.x, 0.0), 0.0).rgb, d = textureLod(scr, SCREEN_UV + vec2(0.0, px.y), 0.0).rgb, e = textureLod(scr, SCREEN_UV - vec2(0.0, px.y), 0.0).rgb;
	vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
	c = clamp(c + (c - (a + b + d + e) * 0.25) * sharp, lo - 0.03, hi + 0.03);
	float l = dot(c, vec3(0.3, 0.59, 0.11)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
	c = mix(vec3(l), c, 1.0 + 0.16 * (1.0 - s)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.24);
	vec2 q = (SCREEN_UV - 0.5) * vec2(0.9, 1.0); c *= 1.0 - 0.26 * smoothstep(0.36, 0.85, length(q));
	COLOR = vec4(c, 1.0);
}
