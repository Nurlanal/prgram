shader_type spatial;
render_mode unshaded, shadows_disabled, fog_disabled;
uniform vec3 hor : source_color; uniform vec3 light : source_color; uniform vec3 sun_dir = vec3(0.0, 1.0, 0.0);
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float haze = 0.0;
varying vec3 p; varying vec3 n;
void vertex() { p = VERTEX; n = NORMAL; }
void fragment() {
	float t = texture(noise, p.xz * 0.012).r; float t2 = texture(noise, p.xz * 0.05 + p.yy * 0.03).r;
	vec3 green = mix(vec3(0.10, 0.17, 0.045), vec3(0.30, 0.32, 0.12), t * 0.8 + t2 * 0.4 - 0.1);
	vec3 rock = mix(vec3(0.17, 0.15, 0.14), vec3(0.34, 0.31, 0.29), t2);
	vec3 nn = normalize(n + vec3(t2 - 0.5, 0.0, t - 0.5) * 0.7);
	float hgt = p.y + (t - 0.5) * 26.0 + (t2 - 0.5) * 14.0;
	vec3 c = mix(green, rock, smoothstep(20.0, 40.0, hgt + (1.0 - nn.y) * 14.0));
	c = mix(c, vec3(0.86, 0.90, 0.96), smoothstep(44.0, 52.0, hgt) * smoothstep(0.25, 0.55, nn.y));
	c *= light * (0.38 + 0.85 * max(dot(nn, sun_dir), 0.0));
	float dist = length(p.xz);
	ALBEDO = mix(c, hor, clamp((dist - 110.0) / 420.0 + 0.10 + haze - p.y * 0.0012, 0.0, 0.97));
}
