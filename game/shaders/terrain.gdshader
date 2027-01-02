shader_type spatial;
render_mode diffuse_lambert, specular_disabled;
uniform sampler2D t_grass : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D t_dirt : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D t_rock : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D t_grav : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D n_dirt : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D n_rock : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform bool use_normals = true;
uniform vec3 grass_tint : source_color = vec3(0.62, 0.60, 0.42);
varying vec3 wp;
varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec4 w = COLOR; // r torpaq, g qaya, b çınqıl, a AO
	vec2 uv = wp.xz * 0.38;
	float big = texture(noise, wp.xz * 0.011).r;
	vec2 rx = vec2(wp.x * 0.0261 - wp.z * 0.0173, wp.x * 0.0173 + wp.z * 0.0261);
	float det = mix(texture(noise, wp.xz * 0.09).g, texture(noise, rx).g, smoothstep(5.0, 40.0, length(VERTEX)));
	float far = smoothstep(5.0, 32.0, length(VERTEX)); vec2 uf = vec2(uv.x * 0.139 - uv.y * 0.118, uv.x * 0.118 + uv.y * 0.139); // uzaqda döşəmə təkrarı görünməsin
	vec3 gr = mix(texture(t_grass, uv).rgb, texture(t_grass, uf).rgb, far) * mix(vec3(0.72, 0.60, 0.42), grass_tint, big) * (0.62 + 0.5 * det);
	vec3 gv = texture(t_grav, mix(uv * 0.8, uf, step(0.999, far))).rgb * 0.8;
	vec3 di = mix(texture(t_dirt, uv * 1.15).rgb, texture(t_dirt, uf * 1.3).rgb, far) * 0.95;
	float f = smoothstep(0.35, 0.65, w.b + (det - 0.5) * 0.8);
	vec3 c = mix(gr, gv, f * 0.85);
	float d = smoothstep(0.3, 0.7, w.r + (dot(di, vec3(0.5)) - 0.35) * 0.5 + (det - 0.5) * 0.35);
	c = mix(c, di, d);
	vec3 nm = vec3(0.5, 0.5, 1.0);
	if (use_normals) nm = mix(vec3(0.5, 0.5, 1.0), texture(n_dirt, uv * 1.15).rgb, max(d, 0.45) * (1.0 - far));
	if (w.g > 0.02) {
		vec3 an = abs(wn); vec2 ruv = an.x > an.z ? wp.zy : wp.xy; ruv = mix(ruv, wp.xz, step(0.8, an.y)) * 0.17;
		vec3 ro = mix(texture(t_rock, ruv).rgb, texture(t_rock, ruv.yx * 0.23).rgb, far * 0.75); ro *= mix(0.55, 1.05, texture(noise, ruv * 0.37).r); ro = mix(ro, vec3(dot(ro, vec3(0.33))), 0.45);
		float r = smoothstep(0.25, 0.6, w.g + (ro.g - 0.3) * 0.5);
		c = mix(c, ro, r);
		if (use_normals) nm = mix(nm, texture(n_rock, ruv).rgb, r);
	}
	ALBEDO = c * mix(0.35, 1.0, w.a);
	AO = w.a; ROUGHNESS = 0.95;
	if (use_normals) {
		vec3 t = normalize(cross(vec3(0.0, 0.0, 1.0), wn)); vec3 b = cross(wn, t);
		vec2 q = nm.xy * 2.0 - 1.0;
		NORMAL = normalize((VIEW_MATRIX * vec4(normalize(wn + t * q.x * 0.9 - b * q.y * 0.9), 0.0)).xyz);
	}
}
