shader_type spatial;
render_mode shadows_disabled, depth_draw_never, cull_disabled, specular_disabled;
global uniform float wet;
#ifdef TEK
global uniform vec3 sun_e;
global uniform vec4 amb_sky;
#endif
void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0].xyz), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1].xyz), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
	NORMAL = vec3(0.0, 1.0, 0.0);
}
void fragment() {
	ALBEDO = mix(COLOR.rgb, vec3(0.75, 0.82, 0.90), wet);
#ifdef TEK
	ALBEDO *= sun_e * 0.8 + amb_sky.rgb;
#endif
	ALPHA = COLOR.a * smoothstep(0.5, 0.05, length(UV - 0.5)) * (1.0 - 0.82 * wet); // yaş yolda toz qalxmır
}
