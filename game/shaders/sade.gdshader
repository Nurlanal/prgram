shader_type spatial;
render_mode world_vertex_coords, unshaded, cull_disabled;
// Ən sadə örtük: telefonun drayveri əsl şeyderdə çökürsə, onun yerinə işlənir (Mats.src). İşıq təpə nöqtələrində hesablanır.
global uniform vec2 bend;
global uniform float player_z;
global uniform vec3 sun_l;
global uniform vec3 sun_e;
global uniform vec4 amb_sky;
uniform sampler2D tex : source_color, filter_linear_mipmap, repeat_enable;
varying vec3 li;
void vertex() { float d = max(0.0, player_z - VERTEX.z); VERTEX.xy += bend * d * d; li = amb_sky.rgb + sun_e * max(dot(normalize(NORMAL), sun_l) * 0.85 + 0.15, 0.0); }
void fragment() { vec4 c = texture(tex, UV); if (c.a < 0.36) discard; ALBEDO = c.rgb * pow(COLOR.rgb, vec3(2.2)) * li; }
