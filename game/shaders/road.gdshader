shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
uniform sampler2D asphalt : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
global uniform float g_wet; global uniform float g_snow; global uniform float g_night;
varying float w;
void vertex(){ w = COLOR.r*40.0; vec3 v = (MODELVIEW_MATRIX*vec4(VERTEX,1.0)).xyz; float d = length(v); v *= 1.0-min(0.004+0.6/max(d,1.0), 0.02); POSITION = PROJECTION_MATRIX*vec4(v,1.0); }
void fragment(){
	vec3 a = texture(asphalt, vec2(UV.x*w, UV.y)/6.0).rgb*mix(vec3(1.25,1.2,1.1), vec3(1.0), COLOR.g); float e = abs(UV.x-0.5)*2.0; float px = fwidth(UV.x)*w;
	float mk = 0.0; if (COLOR.g > 0.5) { mk = step(0.93,e)*step(e,0.96); mk = max(mk, step(abs(UV.x-0.5)*w, 0.12)*step(fract(UV.y/12.0),0.5)); mk *= clamp(1.2-px*2.0,0.0,1.0); }
	a = mix(a, vec3(0.75), mk); a = mix(a, vec3(0.7,0.73,0.77), g_snow*0.5); ALBEDO = a*(1.0-0.45*g_wet); ROUGHNESS = mix(0.9,0.22,g_wet); SPECULAR = 0.5; NORMAL = normalize((VIEW_MATRIX*vec4(0.0,1.0,0.0,0.0)).xyz);
}
