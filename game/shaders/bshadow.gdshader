shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, shadows_disabled, skip_vertex_transform;
// Binanın öz həndəsəsi günəş istiqamətində yerə proyeksiya olunur. Qabarıq cisimdə günəşə baxan üzlər kölgəni düz bir dəfə örtür.
global uniform vec3 g_sun; global uniform float g_shade; varying float fade;
void vertex(){
	vec3 w = (MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; float b = MODEL_MATRIX[3].y; float h = max(w.y-b,0.0);
	w.xz -= g_sun.xz/max(g_sun.y,0.16)*h; w.y = b+0.2; vec3 v = (VIEW_MATRIX*vec4(w,1.0)).xyz; float d = length(v); fade = 1.0-smoothstep(3500.0,9000.0,d);
	VERTEX = v*(1.0-min(0.003+0.5/max(d,1.0),0.02));
}
void fragment(){ ALBEDO = vec3(0.012,0.016,0.026); ALPHA = g_shade*fade; }
