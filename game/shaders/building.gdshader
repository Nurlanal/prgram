shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
uniform sampler2D facade : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D facade_e : source_color, filter_linear_mipmap, repeat_enable;
global uniform float g_night; global uniform float g_wet; global uniform float g_snow;
varying vec3 sc; varying vec4 cu; varying vec3 op; varying vec3 on;
void vertex(){ sc = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz)); cu = INSTANCE_CUSTOM; op = VERTEX*sc; on = NORMAL; }
void fragment(){
	float ao = 0.55+0.45*smoothstep(-0.5,7.0,op.y); float edge = min(sc.x*0.5-abs(op.x), sc.z*0.5-abs(op.z)); float hv = fract(cu.x*7.3+cu.y*3.1);
	vec3 roofc = mix(mix(vec3(0.42,0.22,0.17), vec3(0.45,0.45,0.44), step(0.38,cu.x)), vec3(0.24,0.33,0.40), step(0.80,cu.x))*(0.75+0.5*cu.y);
	vec3 wall = mix(vec3(0.92,0.86,0.74), mix(vec3(0.80,0.79,0.77), vec3(0.93,0.90,0.86), cu.y), cu.x);
	if (on.y > 0.25) { roofc *= (0.72+0.28*smoothstep(0.25,0.9,edge))*(on.y > 0.9 ? 0.86+0.22*fract(sin(dot(floor(op.xz/vec2(11.0,7.0)+cu.xy*9.0),vec2(12.99,78.23)))*43758.5) : 0.9+0.2*step(0.5,fract(op.z*0.9))); ALBEDO = mix(roofc, vec3(0.82,0.85,0.9), g_snow*0.9); ROUGHNESS = mix(0.85,0.4,g_wet); }
	else {
		vec2 uv = vec2((abs(on.x) > abs(on.z) ? op.z : op.x)+cu.x*64.0, -op.y-0.6)/27.2; uv += floor(cu.yx*8.0)/8.0;
		vec3 f = texture(facade, uv).rgb; wall *= mix(vec3(1.0), mix(vec3(0.95,0.80,0.66), vec3(0.72,0.77,0.82), step(0.5,hv)), step(0.55,fract(hv*5.0))); ALBEDO = f*wall*0.74*ao; ROUGHNESS = f.r < 0.3 ? 0.12 : 0.88; METALLIC = f.r < 0.3 ? 0.35 : 0.0;
		float tall = smoothstep(4.0, 12.0, sc.y); vec3 e = texture(facade_e, uv).rgb; EMISSION = e*g_night*mix(0.45,1.0,tall)*1.5 + f*wall*vec3(1.0,0.7,0.42)*g_night*0.05*exp(-max(op.y,0.0)*0.18);
	}
	SPECULAR = 0.4;
}
