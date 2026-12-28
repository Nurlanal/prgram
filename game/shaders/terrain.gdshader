shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
uniform sampler2D ht : filter_nearest, repeat_disable;
uniform sampler2D alb : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D aux : filter_linear_mipmap, repeat_disable;
uniform sampler2D detail : filter_linear_mipmap, repeat_enable;
uniform sampler2D waves : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler3D cnoise : filter_linear, repeat_enable;
uniform float size;
uniform vec2 org;               // xananın dünya küncü mod 4096 (təkrarlanan detal üçün)
global uniform float g_night; global uniform float g_wet; global uniform float g_snow; global uniform float g_time;
global uniform float g_cloud_cov; global uniform vec3 g_cloud_off; global uniform float g_cloud_shadow; global uniform vec3 g_sun; global uniform float g_cloud_base;
varying vec2 wp; varying float dist; varying vec3 wn; varying vec3 wpos;
float H(ivec2 p){ vec2 c = texelFetch(ht, p, 0).rg*255.0; return (c.r*256.0+c.g)*0.1-100.0; }
void vertex(){
	ivec2 p = ivec2(round(UV*64.0))+1; float h = H(p); float st = size/64.0;
	vec3 n = normalize(vec3(H(p-ivec2(1,0))-H(p+ivec2(1,0)), 2.0*st, H(p-ivec2(0,1))-H(p+ivec2(0,1))));
	NORMAL = n; VERTEX = vec3(UV.x*size, h - UV2.x*st*2.5, UV.y*size); wp = UV*size+org; wn = n;
	wpos = (MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; dist = distance(wpos, CAMERA_POSITION_WORLD);
	TANGENT = vec3(1,0,0); BINORMAL = vec3(0,0,-1);
}
void fragment(){
	vec3 a = texture(alb, UV).rgb; vec3 x = texture(aux, UV).rgb;
	float w = smoothstep(0.42, 0.62, x.r); float nd = 1.0-smoothstep(0.004, 0.02, a.r+a.g+a.b); a = mix(a, vec3(0.17,0.16,0.09), nd);   // peyk örtüyündən kənar
	float near = 1.0-smoothstep(300.0, 4500.0, dist);
	vec3 d1 = texture(detail, wp/7.3).rgb; vec3 d2 = texture(detail, wp/61.0).rgb; vec3 d3 = texture(detail, wp/512.0).rgb;
	float green = clamp((a.g-max(a.r,a.b))*8.0, 0.0, 1.0);
	// peyk şəklini yaxında prosedur detal ilə zənginləşdir
	float m = mix(1.0, (0.62+0.76*d1.r)*(0.72+0.56*d2.g), near*0.85); m *= 0.86+0.28*d3.b;
	float nr = 1.0-smoothstep(25.0, 420.0, dist); vec3 d0 = vec3(0.5);
	if (nr > 0.0) { d0 = texture(detail, wp/2.0).rgb; vec3 dq = texture(detail, wp/16.0).rgb; m *= mix(1.0, (0.42+0.80*d0.r)*(0.62+0.56*d0.g), nr); a = mix(a, a*mix(vec3(1.02,0.95,0.84), vec3(0.80,0.90,0.66), smoothstep(0.42,0.60,dq.g)), nr*0.7); }      // ot topaları və çılpaq torpaq
	a = mix(a, vec3(0.235,0.222,0.190)*(0.75+0.5*d2.b), smoothstep(0.12,0.45,x.g)*(1.0-smoothstep(1500.0,7000.0,dist))*(1.0-w)*0.55);      // şəhər torpağı: peyk şəklinin yaxında bulanıq ləkələrini zəiflədir
	a *= m; a = mix(a, a*vec3(0.80,0.92,0.72), x.b*0.55);
	if (x.b > 0.3 && near > 0.0) { vec3 k1 = texture(detail, wp/64.0).rgb; vec3 k2 = texture(detail, wp/20.48).rgb; float cr = clamp((k1.r*0.55+k2.g*0.45-0.30)*2.4,0.0,1.0); a = mix(a, vec3(0.078,0.108,0.036)*(0.22+1.35*cr)*(0.85+0.3*d3.b), smoothstep(0.35,0.75,x.b)*near*0.8); }      // meşə çətiri
	float slope = 1.0-normalize(wn).y; a = mix(a, vec3(0.21,0.19,0.165)*(0.6+0.8*d2.r), smoothstep(0.30,0.55,slope)*near*0.7);
	float sn = g_snow*smoothstep(0.55,0.25,slope+0.25*(d3.g-0.5)); sn = max(sn, smoothstep(3300.0,3900.0,wpos.y+500.0*(d3.g-0.5)-900.0*slope)*0.9);
	a = mix(a, vec3(0.80,0.83,0.88), sn*(1.0-w));
	a = mix(vec3(dot(a,vec3(0.3,0.59,0.11))), a, 1.02)*0.50; a *= 1.0-0.35*g_wet*(1.0-w);
	float rough = mix(0.95, 0.62, g_wet); vec3 nm = normalize(NORMAL + (VIEW_MATRIX*vec4((d1.r-0.5)*0.5*near+(d0.r-0.5)*nr*0.9, 0.0, (d1.g-0.5)*0.5*near+(d0.g-0.5)*nr*0.9, 0.0)).xyz);
	// su
	if (w > 0.01) {
		vec2 t = vec2(g_time*0.011, g_time*0.007); float fl = 1.0-smoothstep(400.0, 9000.0, dist); float f1 = 1.0-smoothstep(150.0, 1400.0, dist); float f2 = 1.0-smoothstep(700.0, 5500.0, dist); float f3 = 1.0-smoothstep(5000.0, 40000.0, dist);
		vec3 n1 = texture(waves, wp/23.0+t).rgb*2.0-1.0; vec3 n2 = texture(waves, wp/97.0-t*0.6).rgb*2.0-1.0; vec3 n3 = texture(waves, wp/640.0+t*0.12).rgb*2.0-1.0;
		vec2 nn = (n1.xy*0.35*f1+n2.xy*0.45*f2+n3.xy*0.30*f3)*0.35;
		vec3 wnv = normalize((VIEW_MATRIX*vec4(nn.x, 1.0, nn.y, 0.0)).xyz);
		vec3 deep = mix(vec3(0.010,0.036,0.052), a*0.55, 0.28); a = mix(a, deep, w); nm = mix(nm, wnv, w); rough = mix(rough, mix(0.24, 0.09, fl), w);
	}
	// bulud kölgəsi
	float sh = 0.0;
	if (g_cloud_shadow > 0.01 && g_sun.y > 0.02) {
		vec2 q = wpos.xz + g_sun.xz/max(g_sun.y,0.12)*(g_cloud_base+350.0-wpos.y);
		vec4 c = textureLod(cnoise, vec3(q.x+g_cloud_off.x, 900.0, q.y+g_cloud_off.z)/vec3(11000.0,5200.0,11000.0), 0.0); sh = smoothstep(1.0-g_cloud_cov, 1.0-g_cloud_cov+0.22, c.r)*g_cloud_shadow;
	}
	ALBEDO = a*(1.0-0.62*sh); NORMAL = normalize(nm); ROUGHNESS = rough; SPECULAR = mix(0.25+0.25*g_wet, 0.55*(1.0-0.5*sh), w); METALLIC = 0.0;
	// gecə şəhər işıqları (real bina sıxlığından)
	float L = x.g*x.g*(1.0-w)*g_night; float sp = smoothstep(0.60,0.80, texture(detail, wp/180.0).r)*1.6+smoothstep(0.62,0.85,texture(detail, wp/900.0).g); float far = smoothstep(2500.0, 9000.0, dist);
	EMISSION = vec3(1.0,0.66,0.34)*L*(mix(0.10, 0.35, far)+sp*mix(0.25,1.9,far));
}
