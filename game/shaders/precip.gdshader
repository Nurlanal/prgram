shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// Yağış/qar: kamera ətrafında iç-içə silindrlər, zolaqlar nisbi sürət istiqamətində
uniform float amount = 0.0; uniform float snow = 0.0; uniform float layer = 1.0; uniform vec3 tint : source_color = vec3(0.75,0.8,0.86); global uniform float g_time;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void fragment(){
	vec2 uv = UV*vec2(mix(150.0,70.0,snow)*layer, mix(5.0,26.0,snow)*layer); float id = floor(uv.x); uv.y -= g_time*mix(7.0,2.2,snow)*(1.0+0.35*h21(vec2(id,3.0)))+h21(vec2(id,1.0))*17.0; if (snow > 0.5) uv.x += sin(uv.y*0.7+id)*0.3;
	vec2 c = floor(uv); vec2 f = fract(uv); float r = h21(c); float on = step(1.0-amount*0.55, r); float a = snow > 0.5 ? smoothstep(0.28,0.05,length((f-0.5)*vec2(1.0,1.0))) : smoothstep(0.10,0.0,abs(f.x-0.5))*smoothstep(0.0,0.5,f.y)*smoothstep(1.0,0.7,f.y);
	ALBEDO = tint; ALPHA = a*on*mix(0.10,0.75,snow)*smoothstep(0.0,0.2,UV.y)*smoothstep(1.0,0.8,UV.y);
}
