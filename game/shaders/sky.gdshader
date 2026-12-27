shader_type sky;
// Atmosfer səpilməsinin analitik yaxınlaşdırması, günəş, ay, ulduz, yüksək sirruslar
uniform vec3 zenith : source_color; uniform vec3 horizon : source_color; uniform vec3 sunset : source_color; uniform vec3 sun_col : source_color; uniform vec3 ground : source_color; uniform float night = 0.0; uniform float haze = 0.0; uniform vec3 haze_col : source_color; uniform float cirrus = 0.3; uniform vec3 sun_dir; uniform vec3 moon_dir; uniform sampler2D noise : repeat_enable, filter_linear_mipmap; uniform float t = 0.0; uniform float flash = 0.0; uniform vec3 bounce : source_color = vec3(0.3,0.27,0.22);
float h31(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
void sky(){
	vec3 d = EYEDIR; float y = d.y; float m = max(y,0.0); float cs = dot(d,sun_dir);
	vec3 c = mix(horizon, zenith, 1.0-exp(-m*4.2)); float low = exp(-abs(y)*7.0);
	c += sunset*low*pow(0.5+0.5*cs, 3.0); c += (1.0-night)*sun_col*(0.22*pow(max(cs,0.0),8.0)*low+0.16*pow(max(cs,0.0),64.0)+0.5*pow(max(cs,0.0),900.0))*(1.0-haze*0.8);
	if (cirrus > 0.0 && y > 0.02) { vec2 uv = d.xz/(y+0.10); float n = texture(noise,uv*0.09+vec2(t*0.0004,0.0)).b*0.6+texture(noise,uv*vec2(0.22,0.6)+vec2(t*0.0007,0.1)).g*0.4; float a = smoothstep(0.52,0.85,n)*cirrus*smoothstep(0.02,0.25,y); c = mix(c, mix(horizon,sun_col,0.45)*(1.0-night)+sunset*0.3, a*0.6); }
	if (y < 0.0) c = mix(c, ground, smoothstep(0.0,-0.12,y)); if (AT_CUBEMAP_PASS) c = mix(c, bounce, smoothstep(0.02,-0.10,y));      // yerdən əks olunan işıq
	if (night > 0.01 && y > 0.0) {
		vec3 q = floor(d*220.0); float s = h31(q); float st = step(0.9972,s)*smoothstep(0.0,0.25,y); vec3 f = fract(d*220.0)-0.5; c += vec3(0.9,0.95,1.0)*st*smoothstep(0.5,0.05,length(f))*night*(1.0-haze)*(0.35+1.2*fract(s*917.0));
		float md = dot(d,moon_dir); float dsk = smoothstep(0.99985,0.99992,md); c += vec3(0.85,0.88,0.92)*dsk*(0.65+0.5*texture(noise,d.xz*22.0).g)*night*2.0*(1.0-haze)+vec3(0.10,0.12,0.16)*pow(max(md,0.0),400.0)*night;
	}
	if (!AT_CUBEMAP_PASS) c += sun_col*smoothstep(0.99988,0.99994,cs)*14.0*(1.0-night)*(1.0-haze)*step(-0.02,y);
	c = mix(c, haze_col, haze*(0.55+0.45*exp(-m*3.0))); COLOR = c+vec3(0.6,0.7,1.0)*flash*0.25;
}
