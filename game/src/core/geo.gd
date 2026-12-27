class_name Geo
## Transverse Mercator (WGS84) — tools/geo.py ilə eyni parametrlər. Dünya: x=şərq, y=şimal (metr, double).
const LAT0 := 40.2
const LON0 := 47.8
const A := 6378137.0
const F := 1.0 / 298.257223563
const ROOT := 655360.0
const HALF := 327680.0
const MAGVAR := 6.3

static func _m(phi: float) -> float:
	var e := F * (2.0 - F)
	return A * ((1 - e/4 - 3*e*e/64 - 5*e*e*e/256)*phi - (3*e/8 + 3*e*e/32 + 45*e*e*e/1024)*sin(2*phi) + (15*e*e/256 + 45*e*e*e/1024)*sin(4*phi) - (35*e*e*e/3072)*sin(6*phi))

## → [x, y]
static func fwd(lat: float, lon: float) -> Array[float]:
	var e := F * (2.0 - F); var ep := e / (1.0 - e)
	var p := deg_to_rad(lat); var s := sin(p); var c := cos(p); var t := tan(p)
	var n := A / sqrt(1.0 - e*s*s); var T := t*t; var C := ep*c*c; var a := deg_to_rad(lon - LON0) * c
	var x := n * (a + (1-T+C)*a*a*a/6 + (5-18*T+T*T+72*C-58*ep)*pow(a, 5)/120)
	var y := _m(p) - _m(deg_to_rad(LAT0)) + n*t*(a*a/2 + (5-T+9*C+4*C*C)*pow(a, 4)/24 + (61-58*T+T*T+600*C-330*ep)*pow(a, 6)/720)
	return [x, y]

## → [lat, lon]
static func inv(x: float, y: float) -> Array[float]:
	var e := F * (2.0 - F); var ep := e / (1.0 - e)
	var mu := (_m(deg_to_rad(LAT0)) + y) / (A*(1 - e/4 - 3*e*e/64 - 5*e*e*e/256)); var e1 := (1 - sqrt(1-e)) / (1 + sqrt(1-e))
	var p := mu + (3*e1/2 - 27*e1*e1*e1/32)*sin(2*mu) + (21*e1*e1/16 - 55*pow(e1, 4)/32)*sin(4*mu) + (151*e1*e1*e1/96)*sin(6*mu)
	var s := sin(p); var c := cos(p); var t := tan(p); var C := ep*c*c; var T := t*t
	var n := A / sqrt(1 - e*s*s); var r := A*(1-e) / pow(1 - e*s*s, 1.5); var d := x / n
	var lat := p - (n*t/r)*(d*d/2 - (5+3*T+10*C-4*C*C-9*ep)*pow(d, 4)/24 + (61+90*T+298*C+45*T*T-252*ep-3*C*C)*pow(d, 6)/720)
	var lon := (d - (1+2*T+C)*d*d*d/6 + (5-2*C+28*T-3*C*C+8*ep+24*T*T)*pow(d, 5)/120) / c
	return [rad_to_deg(lat), LON0 + rad_to_deg(lon)]

## şəbəkə şimalı ilə həqiqi şimal arasındakı bucaq (dərəcə)
static func convergence(x: float, y: float) -> float:
	var g := inv(x, y); return (g[1] - LON0) * sin(deg_to_rad(g[0]))
