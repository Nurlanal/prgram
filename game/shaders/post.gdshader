shader_type canvas_item;
// Ekran sonrası: xarici kameralarda hərəkət bulanıqlığı, günəş şüaları, vinyet, rəng dərəcəsi
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable; uniform vec2 vel = vec2(0.0); uniform float zoom = 0.0; uniform vec2 sun = vec2(0.5); uniform float rays = 0.0; uniform vec3 ray_col : source_color = vec3(1.0,0.85,0.6); uniform float grade = 1.0; uniform bool blur = false;
void fragment(){
	vec2 uv = SCREEN_UV; vec3 c = textureLod(scr,uv,0.0).rgb;
	if (blur) { vec2 v = vel+(uv-0.5)*zoom*smoothstep(0.12,0.6,length(uv-0.5)); for (int i = 1; i < 7; i++) c += textureLod(scr,uv+v*(float(i)/6.0-0.5),0.0).rgb; c /= 7.0; }
	if (rays > 0.005) { vec2 d = (sun-uv)/18.0*0.85; vec2 q = uv; float w = 1.0; vec3 s = vec3(0.0); float j = fract(52.98*fract(dot(FRAGCOORD.xy,vec2(0.0671,0.00584)))); q += d*j; for (int i = 0; i < 18; i++) { vec3 k = textureLod(scr,clamp(q,0.0,1.0),0.0).rgb; s += smoothstep(0.80,1.0,dot(k,vec3(0.34)))*w; w *= 0.93; q += d; } c += s*ray_col*rays*0.055; }
	c = mix(c, c*c*(3.0-2.0*c), 0.16*grade); float l = dot(c,vec3(0.2126,0.7152,0.0722)); c = mix(vec3(l),c,1.0+0.08*grade); c *= 1.0-0.22*grade*pow(length(uv-0.5)*1.25,3.0); COLOR = vec4(c,1.0);
}
