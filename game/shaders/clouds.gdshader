shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, shadows_disabled, blend_premul_alpha, fog_disabled;
// Həcmli buludlar + hündürlük dumanı: dərinlik buferinə qədər raymarch
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler3D cnoise : filter_linear, repeat_enable;
uniform int steps = 24; uniform float maxd = 45000.0; uniform vec3 sun_col : source_color = vec3(1.0,0.95,0.88); uniform vec3 amb_top : source_color = vec3(0.5,0.62,0.8); uniform vec3 amb_bot : source_color = vec3(0.35,0.4,0.48); uniform vec3 fog_col : source_color = vec3(0.7,0.75,0.8);
uniform float density = 1.0; uniform float fog_den = 0.0; uniform float fog_top = 300.0; uniform float fog_base = 0.0; uniform float flash = 0.0; uniform float sun_e = 1.0;
global uniform float g_cloud_cov; global uniform float g_cloud_base; global uniform float g_cloud_top; global uniform vec3 g_cloud_off; global uniform vec3 g_sun; global uniform float g_time;
void vertex(){ POSITION = vec4(VERTEX.xy, 1.0, 1.0); }
float dens(vec3 p, float lod){
	float h = (p.y-g_cloud_base)/(g_cloud_top-g_cloud_base); if (h <= 0.0 || h >= 1.0) return 0.0;
	vec3 q = p+vec3(g_cloud_off.x,0.0,g_cloud_off.z);
	float b = textureLod(cnoise, vec3(q.x,p.y+900.0-g_cloud_base-350.0,q.z)/vec3(11000.0,5200.0,11000.0), 0.0).r;
	float prof = smoothstep(0.0,0.12,h)*(1.0-smoothstep(0.35,1.0,h)); float th = 1.0-g_cloud_cov;
	float d = smoothstep(th, min(th+0.34,1.02), b*mix(1.0,prof,0.55)+0.02); if (d <= 0.01) return 0.0;
	if (lod < 0.5) { vec3 e = vec3(g_time*3.0,-g_time*1.2,0.0); float w = textureLod(cnoise, (q+e)/vec3(1900.0,1500.0,1900.0), 0.0).g*0.65+textureLod(cnoise, (q-e)/vec3(520.0,430.0,520.0), 0.0).g*0.35; if (lod < 0.2) w = w*0.72+textureLod(cnoise, (q+e*0.5)/vec3(170.0,140.0,170.0), 0.0).g*0.28; d = clamp((d-w*0.86*(1.0-d*0.55))/(1.0-0.55*w), 0.0, 1.0); }
	return d*prof*1.25;
}
void fragment(){
	float z = textureLod(depth_tex, SCREEN_UV, 0.0).r; 
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
	vec4 v = INV_PROJECTION_MATRIX*vec4(SCREEN_UV*2.0-1.0, z*2.0-1.0, 1.0);
#else
	vec4 v = INV_PROJECTION_MATRIX*vec4(SCREEN_UV*2.0-1.0, z, 1.0);
#endif
	v.xyz /= v.w;
	float sd = z <= 0.0000001 ? 1e7 : length(v.xyz); vec4 f = INV_PROJECTION_MATRIX*vec4(SCREEN_UV*2.0-1.0, 1.0, 1.0); vec3 rd = normalize((INV_VIEW_MATRIX*vec4(f.xyz/f.w,0.0)).xyz); vec3 ro = CAMERA_POSITION_WORLD;
	vec3 col = vec3(0.0); float T = 1.0;
	if (sd > 6.0) {
		if (g_cloud_cov > 0.01) {
			float a = (g_cloud_base-ro.y)/rd.y, b = (g_cloud_top-ro.y)/rd.y; float t0 = max(min(a,b),0.0), t1 = max(a,b); if (abs(rd.y) < 1e-4) { bool in_ = ro.y > g_cloud_base && ro.y < g_cloud_top; t0 = 0.0; t1 = in_ ? maxd : 0.0; }
			t1 = min(min(t1,sd),maxd);
			if (t1 > t0) {
				float jit = fract(52.9829189*fract(dot(FRAGCOORD.xy, vec2(0.06711056,0.00583715)))); float cs = dot(rd,g_sun); float ph = mix(0.75, 1.0, 0.0)+1.1*pow(max(cs,0.0),10.0)+0.25*cs*cs; float n = float(steps); float len = t1-t0; float ex = mix(1.0, 2.2, smoothstep(6000.0,30000.0,len));
				float dT = -1.0;
				for (int i = 0; i < steps; i++) {
					float tA = t0+len*pow(float(i)/n,ex); float tB = t0+len*pow(float(i+1)/n,ex); if (dens(ro+rd*mix(tA,tB,jit*0.5),1.0)+dens(ro+rd*mix(tA,tB,0.5+jit*0.5),1.0) <= 0.0) continue;      // boş hava: bir ucuz nümunə
					int sub = steps < 12 ? 2 : 3; float ds = (tB-tA)/float(sub);
					for (int j = 0; j < sub; j++) {      // bulud: sıx addım
						float t = tA+ds*(float(j)+jit); vec3 p = ro+rd*t; float d = dens(p, t > 30000.0 ? 1.0 : (t > 14000.0 ? 0.3 : 0.0)); if (d <= 0.005) continue;
						if (dT < 0.0) dT = t;
						float l = dens(p+g_sun*180.0,1.0)*220.0+dens(p+g_sun*520.0,1.0)*420.0; float ext = 0.0050*density; float beer = exp(-l*ext*1.5)*0.74+exp(-l*ext*0.25)*0.26; float h = clamp((p.y-g_cloud_base)/(g_cloud_top-g_cloud_base),0.0,1.0);
						vec3 L = sun_col*beer*ph*sun_e*(1.0-0.35*exp(-d*6.0)) + mix(amb_bot,amb_top,h)*(0.38+0.52*h) + vec3(0.8,0.85,1.0)*flash*exp(-0.0004*t);
						float a1 = 1.0-exp(-d*ext*ds*1.35); float hz = 1.0-exp(-t/55000.0); L = mix(L, fog_col, hz); col += T*a1*L; T *= 1.0-a1; if (T < 0.02) break;
					}
					if (T < 0.02) break;
				}
				float fd = smoothstep(maxd, maxd*0.6, dT < 0.0 ? 0.0 : dT); col *= fd; T = mix(1.0,T,fd);
			}
		}
		if (fog_den > 1e-6) {      // eksponensial hündürlük dumanı (analitik) + səs-küy
			float hh = max(fog_top,20.0); float s2 = min(sd, 120000.0); float y0 = (ro.y-fog_base)/hh; float dy = rd.y/hh; float I = abs(dy*s2) < 1e-3 ? exp(-max(y0,-1.0))*s2 : (exp(-max(y0,-1.0))-exp(-clamp(y0+dy*s2,-1.0,60.0)))/dy; float nz = 0.75+0.5*textureLod(cnoise, (ro+rd*min(s2,1500.0)+vec3(g_time*4.0,0.0,0.0))/vec3(2600.0,900.0,2600.0),0.0).r;
			float fa = 1.0-exp(-max(I,0.0)*fog_den*nz); vec3 fc = fog_col*(1.0+0.6*pow(max(dot(rd,g_sun),0.0),8.0)*sun_e); col = mix(col, fc, fa); T *= 1.0-fa;
		}
	}
	ALBEDO = col; ALPHA = 1.0-T;
}
