shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, blend_mix;
uniform float amount = 0.0; uniform vec2 cells = vec2(90.0, 5.0); uniform float speed = 3.6;
void fragment() {
	vec2 u = UV * cells; float col = floor(u.x); float r = fract(sin(col * 91.7) * 4758.5);
	float y = u.y - TIME * speed * (0.8 + 0.5 * r) + r * 13.0; float r2 = fract(sin((col + floor(y) * 37.0) * 12.989) * 43758.5);
	float w = smoothstep(0.10, 0.0, abs(fract(u.x) - 0.3 - 0.4 * r2)); float l = smoothstep(0.0, 0.15, fract(y)) * smoothstep(0.42, 0.18, fract(y));
	ALBEDO = vec3(0.80, 0.87, 0.95); ALPHA = w * l * step(0.35, r2) * 0.42 * amount;
}
