// Yolun əyilməsi: bütün obyektlər eyni əyri üzrə yerdəyişir
global uniform vec2 bend;
global uniform float player_z;
global uniform float wet;
global uniform float night;
global uniform vec4 sky_refl : source_color;
vec3 bent(vec3 w) {
	float d = max(0.0, player_z - w.z);
	w.xy += bend * d * d;
	return w;
}
