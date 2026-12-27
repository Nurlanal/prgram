shader_type spatial;
render_mode world_vertex_coords;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap;
uniform sampler2D nrm : hint_normal, filter_linear_mipmap;
uniform sampler2D faces : source_color, filter_linear_mipmap;
uniform vec4 face_rect = vec4(0.0);
uniform float expr = 0.0;      // 0 sakit, 1 əsəbi, 2 gülən, 3 təəccüblü
uniform float rim = 0.25;
void vertex() { VERTEX = bent(VERTEX); }
void fragment() {
	vec3 c = texture(tex, UV).rgb;
	vec2 f = (UV - face_rect.xy) / max(face_rect.zw, vec2(0.0001));
	if (face_rect.z > 0.0 && f.x > 0.0 && f.y > 0.0 && f.x < 1.0 && f.y < 1.0) {
		vec2 q = vec2((clamp(f.x, 0.004, 0.996) + expr) * 0.25, f.y);
		c = textureGrad(faces, q, dFdx(f) * vec2(0.25, 1.0), dFdy(f) * vec2(0.25, 1.0)).rgb;
	}
	ALBEDO = c * (1.0 - 0.15 * wet);
	NORMAL_MAP = texture(nrm, UV).rgb;
	ROUGHNESS = 0.8 - 0.3 * wet; SPECULAR = 0.15 + 0.25 * wet;
	EMISSION = c * rim * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0) * (1.0 - 0.6 * night);
}
