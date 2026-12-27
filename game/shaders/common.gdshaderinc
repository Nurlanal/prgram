// Yolun əyilməsi: bütün obyektlər eyni əyri üzrə yerdəyişir
global uniform vec2 bend;
global uniform float player_z;
global uniform float wet;
global uniform float night;
global uniform float snow;
const vec3 SNOW = vec3(0.80, 0.85, 0.93);
global uniform vec4 sky_refl : source_color;
// güzgü kamerası (y < 0) üçün yolun şaquli əyilməsi tərsinədir ki, gölməçədəki əks yerinə düşsün
#define bent(v) bent_at(v, CAMERA_POSITION_WORLD.y)
vec3 bent_at(vec3 w, float cy) {
	float d = max(0.0, player_z - w.z);
	w.xy += vec2(bend.x, cy < 0.0 ? -bend.y : bend.y) * d * d;
	return w;
}

// Yarımkürə işığı: yuxarıdan səma, aşağıdan yerdən qayıdan isti işıq
global uniform vec4 amb_sky;
global uniform vec4 amb_gnd;
vec3 hemi(vec3 wn) { return mix(amb_gnd.rgb, amb_sky.rgb, smoothstep(-1.0, 1.0, wn.y)); }
vec3 unpack_n(vec3 t, float k, vec3 T, vec3 B, vec3 N) { vec2 q = (t.xy * 2.0 - 1.0) * k; return normalize(T * q.x + B * q.y + N * sqrt(max(0.05, 1.0 - dot(q, q)))); }

// Lak qatı (clearcoat): üstdəki şəffaf parlaq qatda səma, üfüq və yerin əksi. wn, wv – dünya koordinatlarında normal və baxış
vec3 coat_refl(vec3 wn, vec3 wv) {
	vec3 r = reflect(-wv, wn); vec3 e = mix(amb_gnd.rgb * 0.5, sky_refl.rgb * 1.5, smoothstep(-0.05, 0.10, r.y)); e *= 1.0 - 0.55 * smoothstep(0.02, 0.10, r.y) * smoothstep(0.34, 0.20, r.y); // üfüqdə ağac və evlərin kölgəsi
	return e * (0.05 + 0.95 * pow(1.0 - clamp(dot(wn, wv), 0.0, 1.0), 4.0));
}
