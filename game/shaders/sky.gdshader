shader_type spatial;
// Göy qübbəsi adi mesh kimi çəkilir: GL Compatibility-də mühit göyünün tünd tonları qaraya kəsilir.
render_mode unshaded, cull_disabled, depth_draw_never, fog_disabled, shadows_disabled, skip_vertex_transform;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float dawn = 0.0;        // 0 gecə, 1 günəş çıxıb
uniform float flash = 0.0;       // uzaq şimşək
uniform vec3 flash_dir = vec3(0.3, 0.1, -1.0);
uniform vec3 moon_dir = vec3(0.4, 0.6, 0.4);
uniform vec3 sun_dir = vec3(1.0, 0.05, -0.2);
uniform float cover = 0.5;
uniform vec3 haze : source_color = vec3(0.03, 0.04, 0.06);
varying vec3 dir;
void vertex() { dir = VERTEX; VERTEX = (VIEW_MATRIX * vec4(VERTEX * 1700.0 + CAMERA_POSITION_WORLD, 1.0)).xyz; NORMAL = vec3(0.0, 1.0, 0.0); }
float stars(vec3 d, float tm) {
	vec3 a = abs(d); vec2 p = a.y > a.x && a.y > a.z ? d.xz / a.y : (a.x > a.z ? d.zy / a.x : d.xy / a.z);
	p *= 70.0; vec2 c = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5);
	if (h < 0.93) return 0.0;
	vec2 o = vec2(fract(h * 91.7), fract(h * 373.1)) * 0.6 - 0.3; float b = (h - 0.93) / 0.07;
	return (1.0 - smoothstep(0.0, 0.10 + 0.06 * b, length(f - o))) * (0.25 + b * b * 1.1) * (0.8 + 0.2 * sin(tm * 3.0 + h * 900.0));
}
void fragment() {
	vec3 d = normalize(dir); float y = max(d.y, 0.0);
	vec3 n = mix(vec3(0.090, 0.115, 0.160), vec3(0.018, 0.030, 0.062), pow(y, 0.42));
	float sd = max(dot(d, normalize(sun_dir)), 0.0); float hz = exp(-y * 5.0);
	vec3 day = mix(vec3(0.20, 0.33, 0.55), vec3(0.95, 0.52, 0.24), hz * (0.35 + 0.65 * pow(sd, 2.0))) * 0.75 + vec3(1.0, 0.55, 0.25) * pow(sd, 24.0) * 0.8;
	vec3 twi = mix(vec3(0.03, 0.05, 0.11), vec3(0.42, 0.20, 0.13), hz * (0.15 + 0.85 * pow(sd, 1.5)));
	vec3 c = mix(mix(n, twi, smoothstep(0.0, 0.55, dawn)), day, smoothstep(0.5, 1.0, dawn));
	float night = 1.0 - smoothstep(0.15, 0.6, dawn);
	float md = dot(d, normalize(moon_dir));
	float cl = 0.0;
	if (d.y > 0.01) {
		vec2 p = d.xz / (d.y + 0.16); vec2 w = vec2(TIME * 0.0032, TIME * 0.0012);
		float a = texture(noise, p * 0.055 + w).r * 0.62 + texture(noise, p * 0.17 + w * 2.1).g * 0.28 + texture(noise, p * 0.46 - w).r * 0.10;
		cl = smoothstep(0.66 - cover * 0.34, 0.92 - cover * 0.22, a) * smoothstep(0.01, 0.12, d.y);
	}
	c += vec3(0.85, 0.9, 1.0) * stars(d, TIME) * night * (1.0 - cl) * smoothstep(0.02, 0.25, d.y);
	float disc = smoothstep(0.99955, 0.99975, md); float mt = texture(noise, d.xy * 9.0).r;
	c += vec3(0.95, 0.95, 0.88) * (disc * (0.75 + 0.5 * mt) * 1.6 + pow(max(md, 0.0), 900.0) * 0.25 + pow(max(md, 0.0), 40.0) * 0.045) * night * (1.0 - cl * 0.85);
	vec3 cc = mix(vec3(0.050, 0.060, 0.080) + vec3(0.34, 0.37, 0.42) * pow(max(md, 0.0), 10.0) + vec3(0.03, 0.035, 0.045) * max(md, 0.0), mix(vec3(0.55, 0.30, 0.24), vec3(1.0, 0.66, 0.42), pow(sd, 3.0)) * 0.8, smoothstep(0.2, 1.0, dawn));
	c = mix(c, cc, cl * 0.88);
	float fd = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(flash_dir.x, 0.0, flash_dir.z))), 0.0), 6.0);
	c += vec3(0.55, 0.62, 0.85) * flash * fd * exp(-y * 4.0) * (0.35 + cl * 1.3);
	c *= mix(2.3, 1.0, smoothstep(0.1, 0.7, dawn));
	c = mix(c, haze, (1.0 - smoothstep(-0.02, 0.10, d.y)) * 0.9);
	ALBEDO = c;
}
