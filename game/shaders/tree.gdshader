shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
uniform sampler2D tex : source_color, filter_linear_mipmap;
global uniform float g_snow;
varying float hs;
void vertex(){ UV.x = UV.x*0.5+0.5*step(0.55, INSTANCE_CUSTOM.x); hs = INSTANCE_CUSTOM.y; NORMAL = normalize(mix(NORMAL, vec3(0,1,0), 0.8)); }
void fragment(){ vec4 t = texture(tex, UV); ALBEDO = mix(t.rgb*(0.55+0.5*hs)*vec3(0.95,1.0,0.85), vec3(0.8), g_snow*0.6*(1.0-UV.y)); ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = 0.4; ROUGHNESS = 1.0; if (!FRONT_FACING) NORMAL = -NORMAL; }
