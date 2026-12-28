shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// İşıq nöqtələri: rəng COLOR, CUSTOM = (istiqamət x,z; a: ölçü; yanıb-sönmə fazası)
uniform sampler2D glow : filter_linear; uniform float gain = 1.0; uniform bool papi = false; uniform bool street = false; global uniform float g_night; uniform float mirror = 0.0;
global uniform float g_lights; global uniform float g_vis; global uniform float g_time; global uniform float g_wet;
varying vec3 col;
void vertex(){
	vec3 c = MODEL_MATRIX[3].xyz; float d = distance(c, CAMERA_POSITION_WORLD); vec3 to = (CAMERA_POSITION_WORLD-c)/max(d,0.1);
	float k = 1.0; vec2 dir = INSTANCE_CUSTOM.xy; if (dot(dir,dir) > 0.1) k = smoothstep(-0.05, 0.35, dot(normalize(to.xz+vec2(1e-4)), dir));
	col = COLOR.rgb;
	if (papi) { float el = degrees(asin(clamp(to.y,-1.0,1.0))); col = mix(vec3(1.0,0.05,0.03), vec3(1.0,0.97,0.9), smoothstep(-0.04,0.04, el-INSTANCE_CUSTOM.z)); }
	else if (INSTANCE_CUSTOM.w > 0.0) k *= pow(max(0.0, 1.0-fract(g_time*2.0-INSTANCE_CUSTOM.w)*6.0), 1.0)*3.0;
	float sz = max(papi ? 0.8 : INSTANCE_CUSTOM.z, d*0.0021); vec3 v = (VIEW_MATRIX*vec4(c,1.0)).xyz; v *= 1.0-min(1.2/max(d,2.0),0.2); v.xy += VERTEX.xy*sz;
	float fade = exp(-d*4.5/g_vis); if (!papi) fade *= mix(1.0-smoothstep(4000.0, 12000.0, d), 1.0, smoothstep(0.35, 0.75, g_lights));      // gündüz uzaq işıqlar ağ zolağa birləşməsin (duman/gecədə g_lights yüksəkdir)
	 if (street) fade *= smoothstep(0.12, 0.4, g_night); col *= k*g_lights*gain*fade*(d < 25.0 ? d/25.0 : 1.0); POSITION = PROJECTION_MATRIX*vec4(v,1.0);
}
void fragment(){ ALBEDO = col*texture(glow, UV).r; }
