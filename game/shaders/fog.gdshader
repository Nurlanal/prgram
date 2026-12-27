shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, depth_test_disabled, cull_disabled, shadows_disabled, fog_disabled;
#include "res://shaders/common.gdshaderinc"
// Həcmli duman: baxış şüası boyu addım-addım yığılan, küləklə axan, yerə yaxın sıxlaşan duman; günəşə tərəf işıqlanır
uniform sampler2D depth_t : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float density = 0.0;
uniform float fall_h = 0.35;      // hündürlük artdıqca seyrəlmə
uniform float patchy = 0.7;       // topa-topa olması
uniform vec3 col = vec3(0.6);     // xətti rəng
uniform vec3 sun_c = vec3(0.0);
uniform vec3 sun_d = vec3(0.0, 1.0, 0.0);
uniform int steps = 6;
void vertex() { POSITION = vec4(VERTEX.xy, 1.0, 1.0); }
void fragment() {
	float z = textureLod(depth_t, SCREEN_UV, 0.0).r;
	#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
	vec3 ndc = vec3(SCREEN_UV, z) * 2.0 - 1.0;
	#else
	vec3 ndc = vec3(SCREEN_UV * 2.0 - 1.0, z);
	#endif
	vec4 v = INV_PROJECTION_MATRIX * vec4(ndc, 1.0); v.xyz /= v.w; float far = min(length(v.xyz), 90.0);
	vec3 o = CAMERA_POSITION_WORLD, d = (INV_VIEW_MATRIX * vec4(normalize(v.xyz), 0.0)).xyz;
	float j = fract(52.9829 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.00584)))), T = 1.0, prev = 1.5; float n = float(steps);
	for (int i = 0; i < steps; i++) { // addımlar yaxında sıx, uzaqda seyrək
		float f = (float(i) + j) / n; float s = 1.5 + (far - 1.5) * f * f; float e = 1.5 + (far - 1.5) * pow((float(i) + 1.0) / n, 2.0); float ds = max(0.0, e - prev); prev = e;
		vec3 p = o + d * s; float dz = max(0.0, player_z - p.z); float y = max(0.0, p.y - bend.y * dz * dz);
		float q = textureLod(noise, p.xz * 0.021 + vec2(TIME * 0.012, TIME * 0.020) + y * 0.03, 0.0).r * 0.65 + textureLod(noise, p.xz * 0.063 - vec2(TIME * 0.02, 0.0) + y * 0.07, 0.0).r * 0.35;
		T *= exp(-density * exp(-y * fall_h) * mix(1.0, smoothstep(0.32, 0.68, q) * 2.0, patchy) * ds);
	}
	float ph = pow(clamp(dot(d, sun_d) * 0.5 + 0.5, 0.0, 1.0), 6.0); ALBEDO = col + sun_c * ph; ALPHA = clamp(1.0 - T, 0.0, 0.96);
}
