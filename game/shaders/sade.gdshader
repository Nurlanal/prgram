shader_type spatial;
render_mode world_vertex_coords, unshaded, cull_disabled;
// Ən sadə örtük: telefonun drayveri əsl şeyderdə çökürsə, onun yerinə işlənir (Boot).
global uniform vec2 bend;
global uniform float player_z;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_enable;
void vertex() { float d = max(0.0, player_z - VERTEX.z); VERTEX.xy += bend * d * d; }
void fragment() { vec4 c = texture(tex, UV); ALBEDO = c.rgb * COLOR.rgb * 0.8; }
