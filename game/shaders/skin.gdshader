shader_type spatial;
render_mode world_vertex_coords, ambient_light_disabled;
#include "res://shaders/common.gdshaderinc"
uniform sampler2D tex : source_color, filter_linear_mipmap;
uniform sampler2D nrm : filter_linear_mipmap;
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
	c *= 0.84; ALBEDO = c * (1.0 - 0.15 * wet);
	vec3 nn = unpack_n(texture(nrm, UV).rgb, 1.0, TANGENT, BINORMAL, NORMAL); NORMAL = nn;
	ROUGHNESS = 0.72 - 0.3 * wet; SPECULAR = 0.22 + 0.25 * wet;
	float fr = pow(1.0 - clamp(dot(nn, VIEW), 0.0, 1.0), 3.0);
	EMISSION = ALBEDO * hemi((INV_VIEW_MATRIX * vec4(nn, 0.0)).xyz) + (c * rim + sky_refl.rgb * 0.10 * rim * 4.0 * c.g) * fr * (1.0 - 0.6 * night);
}
