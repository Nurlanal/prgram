shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap, specular_disabled;
global uniform vec4 g_wind;
uniform vec3 tint_a : source_color = vec3(0.50, 0.42, 0.24);
uniform vec3 tint_b : source_color = vec3(0.36, 0.38, 0.19);
uniform float far = 42.0;
varying float mixk;
void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz; float k = COLOR.a;
	float ph = dot(o.xz, vec2(0.35, 0.22));
	float g = sin(TIME * 1.6 + ph) * 0.5 + sin(TIME * 3.7 + ph * 2.3) * 0.22 + 0.45;
	vec3 wv = vec3(g_wind.x, 0.0, g_wind.y) * g * g_wind.z * 0.28 * k;
	float d = distance(o, CAMERA_POSITION_WORLD);
	float s = 1.0 - smoothstep(far * 0.72, far, d);
	VERTEX = VERTEX * s + (inverse(mat3(MODEL_MATRIX)) * wv) * s;
	NORMAL = vec3(0.0, 1.0, 0.0);
	mixk = fract(o.x * 0.37 + o.z * 0.71);
}
void fragment() { ALBEDO = mix(tint_a, tint_b, mixk) * COLOR.rgb; NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz); ROUGHNESS = 1.0; }
