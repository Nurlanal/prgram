shader_type canvas_item;
render_mode unshaded;
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable;
uniform sampler2D dirt : filter_linear;
uniform sampler2D noise : filter_nearest, repeat_enable;
uniform float fish = 0.16;
uniform float grain = 0.05;
uniform float dirt_k = 0.5;
uniform float vign = 0.55;
uniform float ca = 0.0012;
uniform float expo = 1.0;
uniform float hurt = 0.0;
uniform float fade = 0.0;
uniform float glare = 0.0;
uniform float hf = 0.5625;
void fragment() {
	vec2 p = UV * 2.0 - 1.0; vec2 q = vec2(p.x, p.y * hf); float r2 = dot(q, q); float rm = 1.0 + hf * hf;
	float k = (1.0 + fish * r2) / (1.0 + fish * rm);   // künclər kadrın içində qalır
	vec2 u = p * k * 0.5 + 0.5;
	vec3 c;
	if (ca > 0.0) { vec2 o = p * r2 * ca; c = vec3(textureLod(scr, u + o, 0.0).r, textureLod(scr, u, 0.0).g, textureLod(scr, u - o, 0.0).b); }
	else c = textureLod(scr, u, 0.0).rgb;
	c *= expo;
	float l = dot(c, vec3(0.3, 0.59, 0.11));
	c = mix(vec3(l), c, 0.86);                         // ucuz sensor: az doyma
	c += vec3(-0.006, 0.0, 0.010) * (1.0 - l);
	if (dirt_k > 0.0) c += texture(dirt, UV).r * (glare * 0.22 + l * l * 0.16) * dirt_k * vec3(1.0, 0.93, 0.82);
	if (grain > 0.0) { vec2 g = FRAGCOORD.xy / 512.0 + vec2(fract(TIME * 13.17), fract(TIME * 7.73)); c += (texture(noise, g).b - 0.5) * grain * (1.15 - l); }
	float v = smoothstep(1.35, 0.35, sqrt(r2)); c *= mix(1.0, v, vign);
	c = mix(c, vec3(c.r * 0.9 + 0.08, c.g * 0.25, c.b * 0.22), hurt * smoothstep(0.35, 1.1, sqrt(r2)));
	COLOR = vec4(c * (1.0 - fade), 1.0);
}
