shader_type spatial;
render_mode unshaded, shadows_disabled, fog_disabled;
uniform vec3 hor : source_color; uniform vec3 light : source_color; uniform vec3 sun_dir = vec3(0.0, 1.0, 0.0);
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D rock : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D wood : source_color, filter_linear_mipmap, repeat_enable;
uniform float haze = 0.0;
varying vec3 p; varying vec3 n;
void vertex() { p = VERTEX; n = NORMAL; }
void fragment() {
	float t = texture(noise, p.xz * 0.012).r; float t2 = texture(noise, p.xz * 0.05 + p.yy * 0.03).r;
	vec3 gr = mix(vec3(0.16, 0.20, 0.06), vec3(0.34, 0.33, 0.14), t2); vec2 sp = vec2(atan(p.x, -p.z) / 6.28319, p.y * 1.3 + length(p.xz) * 0.5);
	vec3 fw = texture(wood, sp * vec2(44.0, 0.045)).rgb; vec3 rk = texture(rock, sp * vec2(20.0, 0.018)).rgb * 1.15; float rl = dot(rk, vec3(0.33));
	float trees = smoothstep(0.40, 0.56, t * 0.6 + t2 * 0.45 + 0.02);
	vec3 green = mix(gr * (0.7 + 0.6 * t2), fw, trees); vec3 rock_c = rk;
	vec3 nn = normalize(n + vec3(t2 - 0.5, (rl - 0.35) * 0.8, t - 0.5) * 0.8);
	float hgt = p.y + (t - 0.5) * 26.0 + (t2 - 0.5) * 14.0 + (rl - 0.3) * 22.0;
	vec3 c = mix(green, rock_c, smoothstep(20.0, 40.0, hgt + (1.0 - nn.y) * 14.0));
	c = mix(c, vec3(0.86, 0.90, 0.96), smoothstep(44.0, 49.0, hgt) * smoothstep(0.25, 0.55, nn.y));
	c *= light * (0.42 + 0.95 * max(dot(nn, sun_dir), 0.0));
	float dist = length(p.xz);
	ALBEDO = mix(c, hor, clamp((dist - 110.0) / 420.0 + 0.10 + haze - p.y * 0.0012, 0.0, 0.97));
}
