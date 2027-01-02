shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
global uniform vec4 g_wind;
uniform sampler2D tex : source_color, filter_linear_mipmap;
void vertex() {
	float k = UV.x * 0.5; float t = TIME * 5.0;
	float a = sin(k * 7.0 - t) * 0.16 * k + sin(k * 13.0 - t * 1.6 + UV.y * 2.0) * 0.05 * k;
	VERTEX.z += a * 2.0; VERTEX.y -= k * k * 0.28;
	NORMAL = normalize(vec3(-cos(k * 7.0 - t) * 0.9 * k, 0.0, 1.0));
}
void fragment() { ALBEDO = texture(tex, vec2(UV.x * 0.5, UV.y)).rgb * 0.85; ROUGHNESS = 0.9; if (!FRONT_FACING) NORMAL = -NORMAL; }
