shader_type canvas_item;
render_mode unshaded;
// ekran teksturasını oxumayan ucuz variant (aşağı səviyyə): yalnız kənar qaralması, zədə və keçid
uniform float hurt = 0.0;
uniform float fade = 0.0;
void fragment() {
	vec2 p = (UV * 2.0 - 1.0) * vec2(1.0, 0.56); float r = length(p); float v = smoothstep(0.45, 1.25, r) * 0.6;
	float h = hurt * smoothstep(0.3, 1.1, r); COLOR = vec4(0.35 * h, 0.0, 0.0, max(max(v, h * 0.8), fade));
	COLOR.rgb *= 1.0 - fade;
}
