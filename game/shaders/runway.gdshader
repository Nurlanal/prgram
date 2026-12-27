shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
// Zolaq səthi + nişanlama. UV = metr (x: oxdan, y: a ucundan)
uniform sampler2D asphalt : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform sampler2D detail : filter_linear_mipmap, repeat_enable; uniform float len = 3000.0; uniform float wid = 45.0; uniform float pull = 0.006; uniform int kind = 0; // 0 zolaq 1 taksi 2 perron
global uniform float g_wet; global uniform float g_snow; global uniform float g_night;
void vertex(){ vec3 v = (MODELVIEW_MATRIX*vec4(VERTEX,1.0)).xyz; float d = length(v); v *= 1.0-min(pull+0.5*pull*100.0/max(d,1.0), 0.03); POSITION = PROJECTION_MATRIX*vec4(v,1.0); }
float bx(float x, float a, float b, float w){ return smoothstep(a-w,a+w,x)*(1.0-smoothstep(b-w,b+w,x)); }
void fragment(){
	vec2 p = UV; vec3 a = texture(asphalt, p/(kind==2?9.0:7.0)).rgb*(kind==2?0.82:1.0); float n = texture(detail,p/83.0).g; float n2 = texture(detail,p/vec2(9.0,190.0)).r; a *= (kind==2?0.62:1.0)*(0.90+0.2*n);
	if (kind != 2) { float jx = abs(fract(p.x/7.5+0.5)-0.5)*7.5; float jw = max(fwidth(p.x),0.03); a *= 1.0-0.38*(1.0-smoothstep(0.03,0.03+jw,jx))*clamp(0.06/jw,0.0,1.0); float lane = fract(sin(floor(p.x/7.5+0.5)*12.99+floor(p.y/140.0)*4.7)*437.6); a *= 0.90+0.20*lane; a *= 1.0-0.22*smoothstep(0.62,0.80,n2)*smoothstep(0.5,0.7,n); }      /* döşəmə zolaqları, tikiş və yamaqlar */
	 vec2 fw = fwidth(p); float wx = max(fw.x,0.02), wy = max(fw.y,0.02); float mk = 0.0; vec3 mc = vec3(0.86);
	if (kind == 0) {
		float ax = abs(p.x); float y = min(p.y,len-p.y); float h = wid*0.5;
		a *= 1.0-0.35*exp(-ax*ax/60.0)*smoothstep(60.0,350.0,y)*(1.0-smoothstep(500.0,1100.0,y))*(0.6+0.8*n2);   // təkər izi
		mk = max(mk, bx(ax,h-1.9,h-1.0,wx)); mk = max(mk, bx(ax,-1.0,0.45,wx)*bx(mod(y-70.0,50.0),0.0,30.0,wy)*step(90.0,y));
		float s = mod(ax-1.0,3.6); mk = max(mk, bx(s,0.0,1.8,wx)*step(ax,h-3.0)*step(1.0,ax)*bx(y,6.0,36.0,wy));
		mk = max(mk, bx(ax,wid*0.16,wid*0.16+8.0,wx)*bx(y,400.0,450.0,wy)); 
		for (int i = 1; i < 6; i++) { if (i == 3) continue; float t = 150.0*float(i); float k = i < 3 ? 3.0 : (i < 5 ? 2.0 : 1.0); float q = ax-wid*0.18; mk = max(mk, bx(mod(q,3.0),0.0,1.8,wx)*step(0.0,q)*step(q,k*3.0)*bx(y,t,t+22.5,wy)); }
	} else if (kind == 1) { mc = vec3(0.82,0.62,0.05); mk = bx(abs(p.x),-1.0,0.10,wx); mk = max(mk, bx(abs(p.x),wid*0.5-1.2,wid*0.5-0.95,wx)); mk *= clamp(1.4-wx*1.5,0.0,1.0); }
	a = mix(a, mc*(0.75+0.25*n), mk*0.92); a = mix(a, vec3(0.78,0.81,0.85), g_snow*0.55*smoothstep(0.35,0.7,n+n2*0.3));
	float pud = smoothstep(0.45,0.62, texture(detail,p/47.0).b); float w = g_wet*(0.45+0.55*pud); ALBEDO = a*(1.0-0.5*w); ROUGHNESS = mix(0.88-0.2*mk, mix(0.22,0.045,pud), g_wet); SPECULAR = mix(0.4,0.7,w); METALLIC = 0.0; if (kind == 2) EMISSION = a*vec3(1.0,0.84,0.58)*g_night*(0.10+0.10*texture(detail,p/310.0).g);   // perron projektorları (təxmini)
	NORMAL = normalize((VIEW_MATRIX*vec4(0.0,1.0,0.0,0.0)).xyz);
}
