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
	if (cy < 0.0) w.y = max(w.y, -0.02); // güzgüdə yerin altındakı hissə (sahil divarı, bordür) əksin qabağını kəsməsin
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

// Həcmli duman: baxış şüası boyu addım-addım yığılan, küləklə axan, yerə yaxın sıxlaşan duman; günəşə tərəf işıqlanır.
// Hər səth öz dumanını özü hesablayır: dərinlik teksturası lazım deyil (bəzi telefonlarda onu oxumaq səhnəni qaraldır).
global uniform vec4 fog_p;    // sıxlıq, hündürlüklə seyrəlmə, topalıq, addım sayı
global uniform vec4 fog_c;    // xətti rəng
global uniform vec4 fog_sun;  // günəşin istiqaməti, w – gücü
global uniform vec4 fog_sc;   // günəşin xətti rəngi
#ifdef YUNGUL
// Telefon: eyni duman, döngüsüz – şüa boyu sıxlığın inteqralı düsturla
vec4 vfog(vec3 o, vec3 w, vec2 px, float tm) {
	vec3 v = w - o; float len = max(length(v), 0.01); vec3 d = v / len; float dz = max(0.0, player_z - w.z);
	float y0 = abs(o.y) * fog_p.y, y1 = max(0.0, abs(w.y) - bend.y * dz * dz * sign(o.y)) * fog_p.y, k = y1 - y0; k = abs(k) < 0.02 ? 0.02 : k;
	float q = 0.5 + 0.25 * sin(w.x * 0.21 + tm * 0.13) + 0.25 * sin(w.z * 0.17 + tm * 0.15);
	float T = fog_p.x * min(len, 170.0) * (exp(-y0) - exp(-y0 - k)) / k * mix(1.0, 0.4 + 1.2 * q, fog_p.z);
	float ph = clamp(dot(d, fog_sun.xyz) * 0.5 + 0.5, 0.0, 1.0); ph *= ph; ph *= ph * ph;
	return vec4(fog_c.rgb + fog_sc.rgb * fog_sun.w * ph, clamp(1.0 - exp(-T), 0.0, 0.96));
}
#else
vec4 vfog(vec3 o, vec3 w, vec2 px, float tm) {
	if (fog_p.x < 0.0005) return vec4(0.0);
	vec3 v = w - o; float len = max(length(v), 0.01); vec3 d = v / len; float far = min(len, 170.0), n = max(fog_p.w, 1.0), T = 0.0, prev = 0.0;
	float j = fract(52.9829 * fract(dot(px, vec2(0.06711, 0.00584))));
	for (int i = 0; i < 6; i++) { // addımlar yaxında sıx, uzaqda seyrək
		if (float(i) >= n) break;
		float f = (float(i) + j) / n, e = (float(i) + 1.0) / n; vec3 p = o + d * far * f * f; e = far * e * e;
		float dz = max(0.0, player_z - p.z), y = max(0.0, abs(p.y) - bend.y * dz * dz * sign(o.y)); vec2 u = p.xz + vec2(tm * 0.6, tm * 0.9);
		float q = 0.5 + 0.22 * sin(u.x * 0.21 + 1.3 * sin(u.y * 0.13)) + 0.18 * sin(u.y * 0.17 + 1.7 * sin(u.x * 0.09 + y * 0.4)) + 0.10 * sin((u.x + u.y) * 0.47 + y);
		T += fog_p.x * exp(-y * fog_p.y) * mix(1.0, smoothstep(0.15, 0.85, q) * 2.0, fog_p.z) * (e - prev); prev = e;
	}
	float ph = clamp(dot(d, fog_sun.xyz) * 0.5 + 0.5, 0.0, 1.0); ph *= ph; ph *= ph * ph;
	return vec4(fog_c.rgb + fog_sc.rgb * fog_sun.w * ph, clamp(1.0 - exp(-T), 0.0, 0.96));
}
#endif
#define VFOG vfog(CAMERA_POSITION_WORLD, (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz, FRAGCOORD.xy, TIME)

// 2-ci səviyyə (Mats.fit): günəş işığını şeyder özü hesablayır, mühərrikin işıq kodu proqrama düşmür
global uniform vec3 sun_l; // günəşə tərəf
global uniform vec3 sun_e; // xətti rəng * güc
vec3 isiq(vec3 alb, vec3 n, vec3 v, float r, float s) {
	float a = max(r * r, 0.02), e = 2.0 / (a * a); float h = max(dot(n, normalize(sun_l + v)), 0.0), l = max((dot(n, sun_l) + 0.12) / 1.12, 0.0);
	return sun_e * l * (alb + vec3(0.08 * s * min((e + 2.0) * 0.125, 24.0) * pow(h, min(e, 400.0))));
}
#define SON vec4 vf = VFOG; ALBEDO = (isiq(ALBEDO, (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz, (INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz, ROUGHNESS, SPECULAR) + EMISSION) * (1.0 - vf.a) + vf.rgb * vf.a;
