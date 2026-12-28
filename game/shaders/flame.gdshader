shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;
// Alov qüllələri: şüşə panellər, gecə fasadda hərəkətli LED alov
global uniform float g_night; global uniform float g_time;
varying float y;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.55); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void vertex(){ y = VERTEX.y; }
void fragment(){
	float fl = fract(y/3.9); float w = fwidth(y/3.9); float band = smoothstep(0.80,0.80+max(w,0.05),fl)*clamp(1.3-w*1.4,0.0,1.0); vec2 c = floor(vec2(UV.x*64.0, y/3.9)); float r = h(c);
	float mu = fract(UV.x*64.0); float mw = fwidth(UV.x*64.0); float mull = smoothstep(0.90,0.90+max(mw,0.05),mu)*clamp(1.3-mw*1.6,0.0,1.0);
	vec3 g = mix(vec3(0.055,0.105,0.150), vec3(0.10,0.17,0.22), r*clamp(1.4-mw,0.0,1.0)); ALBEDO = mix(g, vec3(0.42,0.46,0.49), max(band,mull*0.7)); ROUGHNESS = mix(0.10,0.45,max(band,mull)); METALLIC = 0.55*(1.0-band); SPECULAR = 0.7;
	vec2 q = vec2(UV.x*9.0, UV.y*4.2-g_time*0.85); float f = n(q)*0.6+n(q*2.3+vec2(3.0,-g_time*0.6))*0.4; float a = smoothstep(0.18,0.62,f+0.35-UV.y*0.62); vec3 fire = mix(vec3(0.9,0.06,0.01), vec3(1.0,0.62,0.12), smoothstep(0.35,0.95,a*f*1.7)); EMISSION = fire*a*g_night*0.42;
}
