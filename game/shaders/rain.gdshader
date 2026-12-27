shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, blend_mix;
uniform float amount = 0.0; uniform vec2 cells = vec2(90.0, 5.0); uniform float speed = 3.6; uniform float flakes = 0.0; uniform vec2 fcells = vec2(90.0, 72.0);
void fragment() {
	vec2 u = UV * cells; float col = floor(u.x); float r = fract(sin(col * 91.7) * 4758.5);
	float y = u.y - TIME * speed * (0.8 + 0.5 * r) + r * 13.0; float r2 = fract(sin((col + floor(y) * 37.0) * 12.989) * 43758.5);
	float w = smoothstep(0.10, 0.0, abs(fract(u.x) - 0.3 - 0.4 * r2)); float l = smoothstep(0.0, 0.15, fract(y)) * smoothstep(0.42, 0.18, fract(y));
	ALBEDO = vec3(0.80, 0.87, 0.95); ALPHA = w * l * step(0.35, r2) * 0.42 * amount;
	if (flakes > 0.01) { // qar dənələri: yavaş, yırğalanaraq düşür
		vec2 q = UV * fcells + vec2(sin(TIME * 0.9 + UV.y * 9.0) * 0.55, -TIME * 5.0); vec2 id = floor(q); id.x = mod(id.x, fcells.x); float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5);
		vec2 c = vec2(0.28 + 0.44 * fract(h * 17.0), 0.28 + 0.44 * fract(h * 31.0)); float s = smoothstep(0.17, 0.05, length(fract(q) - c)) * step(0.52, h);
		ALBEDO = mix(ALBEDO, vec3(0.96, 0.98, 1.0), flakes); ALPHA = max(ALPHA, s * 0.85 * flakes);
	}
}
