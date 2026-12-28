shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap, specular_disabled;
uniform sampler2D tex : source_color, filter_linear_mipmap;
global uniform float g_snow; global uniform vec3 g_sun;
varying float hs; varying float hs2; varying float top;
// atlas: 0–3 tək ağac (yuxarı sıra), 4–5 meşə topası (aşağı sıra)
void vertex(){
	float k = INSTANCE_CUSTOM.x; top = 1.0-UV.y; UV = k < 3.5 ? vec2((UV.x*0.96+0.02+k)*0.25, 0.255+UV.y*0.243) : vec2((UV.x*0.98+0.01+k-4.0)*0.5, 0.682+UV.y*0.314); hs = INSTANCE_CUSTOM.y; hs2 = k; NORMAL = normalize(mix(NORMAL, vec3(0,1,0), 0.75));
}
void fragment(){
	vec4 t = texture(tex, UV); vec3 tint = mix(vec3(1.05,1.0,0.80), vec3(0.82,1.0,0.85), hs); ALBEDO = mix((hs2 > 3.5 ? 0.92 : 1.0)*t.rgb*(0.80+0.35*fract(hs*7.3))*tint*(0.62+0.38*top), vec3(0.8), g_snow*0.6*top);
	float lod = max(fwidth(UV.x),fwidth(UV.y))*1024.0; ALPHA = clamp(t.a*(1.0+0.25*clamp(log2(max(lod,1.0)),0.0,4.0)),0.0,1.0); ALPHA_SCISSOR_THRESHOLD = 0.42;      // uzaqda tac seyrəlməsin
	ROUGHNESS = 1.0; BACKLIGHT = t.rgb*0.35; NORMAL = normalize((VIEW_MATRIX*vec4(0.0,1.0,0.0,0.0)).xyz*0.8+NORMAL*0.2*(FRONT_FACING ? 1.0 : -1.0));
}
