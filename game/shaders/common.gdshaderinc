// Yolun əyilməsi: bütün obyektlər eyni əyri üzrə yerdəyişir
global uniform vec2 bend;
global uniform float player_z;
global uniform float wet;
global uniform float night;
global uniform float snow;
const vec3 SNOW = vec3(0.80, 0.85, 0.93);
global uniform vec4 sky_refl : source_color;
vec3 bent(vec3 w) {
	float d = max(0.0, player_z - w.z);
	w.xy += bend * d * d;
	return w;
}

// Yarımkürə işığı: yuxarıdan səma, aşağıdan yerdən qayıdan isti işıq
global uniform vec4 amb_sky;
global uniform vec4 amb_gnd;
vec3 hemi(vec3 wn) { return mix(amb_gnd.rgb, amb_sky.rgb, smoothstep(-1.0, 1.0, wn.y)); }
vec3 unpack_n(vec3 t, float k, vec3 T, vec3 B, vec3 N) { vec2 q = (t.xy * 2.0 - 1.0) * k; return normalize(T * q.x + B * q.y + N * sqrt(max(0.05, 1.0 - dot(q, q)))); }
