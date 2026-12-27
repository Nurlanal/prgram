shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, blend_mix, fog_disabled;
// Şüşədə real damcılar: ekran teksturasını sındırır, axır, təmizləyici ilə silinir
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable; uniform float rain = 0.0; uniform float speed = 0.0; uniform float wipe_a = 0.0; uniform float wipe_t = 99.0; uniform bool wiper = false; uniform vec2 dim = vec2(0.94,0.75); uniform vec2 pivot = vec2(0.12,0.02); uniform float wlen = 0.60; uniform float side = 1.0; uniform float snow = 0.0; global uniform float g_time; global uniform vec3 g_sun; global uniform float g_night;
vec3 h23(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973)); q += dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
vec3 drops(vec2 uv, float n, float dens, float t){      // sabit damcılar: normal.xy, maska
	vec2 g = uv*n; vec2 id = floor(g); vec2 f = fract(g)-0.5; vec3 r = h23(id); float ph = fract(t*0.13*(0.6+r.z)+r.x*7.0); vec2 o = f-(r.xy-0.5)*0.55; float s = (0.08+0.26*r.z)*smoothstep(0.0,0.08,ph)*smoothstep(1.0,0.75,ph); float d = length(o*vec2(1.0,0.85)); float m = step(1.0-dens,r.y)*smoothstep(s,s*0.72,d); return vec3(o/max(s,0.01)*m, m);
}
vec3 runs(vec2 uv, float n, float dens, float t, float sp){   // axan damcı + iz
	vec2 g = vec2(uv.x*n, uv.y*n*0.32); float col = floor(g.x); float r0 = h23(vec2(col,7.0)).x; float dir = mix(-1.0,1.0,smoothstep(0.15,0.4,sp)); float y = g.y-dir*t*(0.35+0.9*r0)*(0.5+2.2*sp)+r0*9.0; vec2 id = vec2(col,floor(y)); vec3 r = h23(id); vec2 f = vec2(fract(g.x)-0.5, fract(y)-0.5); f.x -= (r.x-0.5)*0.5+sin(y*5.0+r.z*6.0)*0.07; float on = step(1.0-dens,r.y); vec2 q = f*vec2(1.0,3.0); q.y -= dir*0.9; float h = smoothstep(0.20,0.13,length(q)); float tr = smoothstep(0.10,0.02,abs(f.x))*smoothstep(0.45,-0.3,f.y*dir*-1.0+0.1)*step(f.y*dir,0.3)*0.45; return vec3(q/0.2*h+vec2(f.x*6.0*tr,0.0), max(h,tr))*on;
}
void fragment(){
	vec2 p = vec2(UV.x,1.0-UV.y)*dim; float wet = rain; 
	if (wiper) { vec2 w = p-pivot; float R = length(w); float a = degrees(atan(w.y,w.x)); if (R > 0.10 && R < wlen && a > -1.0 && a < 82.0) { float since = wipe_t; wet *= clamp((since+max(0.0,(wipe_a-a))*0.004)*0.55,0.06,1.0); } }
	vec3 n = drops(p,30.0,wet*0.85,g_time*1.6)+drops(p+3.7,62.0,wet*0.9,g_time*2.3)*0.8+runs(p,13.0,wet*0.55,g_time,speed)+runs(p+1.3,21.0,wet*0.45,g_time*1.2,speed);
	float m = clamp(n.z,0.0,1.0); vec2 off = n.xy*0.055*vec2(1.0,-1.0); vec3 bg = textureLod(scr, clamp(SCREEN_UV-off,vec2(0.002),vec2(0.998)), 0.0).rgb; float rim = smoothstep(0.55,1.0,length(n.xy)); 
	vec3 c = bg*(1.0-0.30*rim*m)+vec3(0.10)*pow(max(-n.y,0.0),3.0)*m*(1.0-g_night*0.8); c = mix(c, vec3(0.82,0.86,0.9)*(1.0-0.85*g_night), snow*m*0.8);
	float film = wet*0.10; ALBEDO = mix(c, bg*0.92+0.03*(1.0-g_night), (1.0-m)*0.6); ALPHA = max(m*0.96, film);
}
