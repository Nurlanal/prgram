class_name Route
## bul = true: 3-cü səviyyə, Dənizkənarı Bulvar (2000 m). Rejimi World.reset() qoyur.
static var bul := false
const BUL_LEN := 2000.0
const BUL_NAMES := ["Dənizkənarı Bulvar", "Kiçik Venesiya", "Xalça Muzeyi", "Şeytan çarxı"]
static func length() -> float: return BUL_LEN if bul else LEN
static func names() -> Array: return BUL_NAMES if bul else NAMES
static func last_seg() -> int: return 57 if bul else LAST_SEG
static func marks() -> Array: return BUL_MARKS if bul else MARKS
## 2-ci səviyyənin marşrutu: Lökbatan dairəsi → 28 May küçəsi. Yol oyun üçün qısaldılıb (3000 m).
const LEN := 3000.0
const PART := 500.0
const T0 := 100              # World.segs içində şəhər növlərinin başlanğıc nömrəsi
const LAST_SEG := 77         # 28 Mall-ın qabağındakı meydan
const NAMES := ["Lökbatan dairəsi", "Salyan şosesi", "Şıx və Bibiheybət", "Bayıl və Bayraq meydanı", "Neftçilər prospekti", "28 May küçəsi"]
## seqment növü -> sol və sağ yarının modeli (models/b*.glb; tools/baku.py)
const HALF := [["0_l", "0_r"], ["1_l", "1_r"], ["2_l", "2_r"], ["3_l", "3_r"], ["4_l", "4_r"], ["5_l", "5_r"], ["6_l", "6_r"], ["7_l", "7_r"], ["8_l", "8_r"], ["9_l", "9_r"], ["10_l", "10_r"], ["11_l", "11_r"], ["12_l", "12_r"], ["13_l", "1_r"], ["14_l", "9_r"],
	["15_l", "15_r"], ["16_l", "16_r"], ["17_l", "17_r"], ["18_l", "18_r"], ["19_l", "19_r"], ["20_l", "20_r"], ["21_l", "21_r"], ["22_l", "22_r"]] # bulvar (tools/bulvar.py)
## tanınan yerlər: m marşrutda yeri, x yoldan məsafə (sol mənfi), see nə vaxt görünür, cl ən uzaq çəkilmə məsafəsi
const MARKS := [
	{n = "y_nisan", m = -6.0, x = 0.0, y = 0.0, yaw = 0.0, see = 150.0, cl = 150.0},
	{n = "y_daire", m = 100.0, x = -24.5, y = 0.0, yaw = 0.0, see = 150.0, cl = 150.0},
	{n = "y_vulkan", m = 420.0, x = -150.0, y = 4.0, yaw = 30.0, see = 900.0, cl = 135.0, back = 40.0},
	{n = "y_mescid", m = 1250.0, x = -25.0, y = 6.0, yaw = 90.0, see = 420.0, cl = 105.0},
	{n = "y_bayraq", m = 1860.0, x = 40.0, y = 0.0, yaw = 180.0, see = 720.0, cl = 95.0},
	{n = "y_alov", m = 2600.0, x = 0.0, y = 34.0, yaw = 20.0, see = 1190.0, cl = 105.0},
	{n = "y_qala", m = 2220.0, x = -21.0, y = 0.1, yaw = 60.0, see = 170.0, cl = 150.0},
	{n = "y_hokumet", m = 2420.0, x = -19.0, y = 0.1, yaw = 90.0, see = 200.0, cl = 150.0},
	{n = "y_mall", m = 3022.0, x = 0.0, y = 0.0, yaw = 0.0, see = 180.0, cl = 180.0}]

const BUL_MARKS := [
	{n = "y_tag", m = 14.0, x = 0.0, y = 0.0, yaw = 0.0, see = 180.0, cl = 180.0},
	{n = "y_parasut", m = 300.0, x = -34.0, y = -0.6, yaw = 12.0, see = 420.0, cl = 125.0},
	{n = "y_mirvari", m = 430.0, x = 20.5, y = 0.1, yaw = 0.0, see = 200.0, cl = 150.0},
	{n = "y_xalca", m = 1235.0, x = 24.0, y = 0.1, yaw = -10.0, see = 260.0, cl = 150.0},
	{n = "y_denizev", m = 1450.0, x = -52.0, y = -0.4, yaw = 0.0, see = 460.0, cl = 130.0},
	{n = "y_carx", m = 1800.0, x = -31.0, y = -0.2, yaw = 8.0, see = 760.0, cl = 125.0},
	{n = "y_alov", m = 2500.0, x = 430.0, y = 90.0, yaw = -20.0, see = 2600.0, cl = 105.0, k = 4.0},
	{n = "y_bayraq", m = 2600.0, x = -120.0, y = 0.0, yaw = 180.0, see = 1300.0, cl = 110.0, k = 2.0},
	{n = "y_son", m = 1984.0, x = 0.0, y = 0.0, yaw = 0.0, see = 180.0, cl = 180.0}]

## Alov qüllələri təpədədir, yolun lap uzaq oxunda görünür: yavaş yaxınlaşır, 28 Mayda binaların arxasına keçir
static func alov(m: float) -> Vector4: # x, y, məsafə, miqyas
	var far := 760.0 - (m - 1400.0) * 0.28; var ang := 0.085 + maxf(0.0, m - 2330.0) * 0.0016; var k := lerpf(170.0, 100.0, clampf((m - 1410.0) / 260.0, 0.0, 1.0)) / far
	return Vector4(-ang * far * k, 34.0 * k, far * k, 2.2 * k)

static func part(m: float) -> int: return clampi(int(m / PART), 0, 3 if bul else 5)
static func type_at(idx: int) -> int: # seqment nömrəsi (40 m) -> növ
	if bul: return 15 + part(idx * 40.0 + 20.0) * 2 + posmod(idx, 2)
	if idx >= 75: return 12
	if idx == 2: return 13                 # dairənin yeri boşdur
	if idx in [55, 59, 60, 61]: return 14  # Qız qalası və Hökumət evi meydanları
	return part(idx * 40.0 + 20.0) * 2 + posmod(idx, 2)
static func last_part(ty: int) -> int: return (ty - 15) / 2 if ty >= 15 else 9 if ty == 12 else 0 if ty == 13 else 4 if ty == 14 else ty / 2
static func types_ahead(m: float, span: float) -> Array:
	var r := []
	for i in range(int(m / 40.0), int((m + span) / 40.0) + 1):
		if i <= last_seg() and not type_at(i) in r: r.append(type_at(i))
	return r
## günün vaxtı yolla dəyişir: Lökbatanda günorta, Bayılda qürub, 28 Mayda gecə (World.KEYS)
static func tod(m: float) -> float:
	if bul: return lerpf(0.10, 0.34, m / 1200.0) if m < 1200.0 else lerpf(0.34, 0.505, clampf((m - 1200.0) / 750.0, 0.0, 1.0)) # səhər → qürub → fənərlər yanır
	var k := [[0.0, 0.08], [1100.0, 0.30], [1700.0, 0.43], [2050.0, 0.47], [2500.0, 0.55], [3000.0, 0.62]]
	for i in k.size() - 1:
		if m <= k[i + 1][0]: return lerpf(k[i][1], k[i + 1][1], clampf((m - k[i][0]) / (k[i + 1][0] - k[i][0]), 0.0, 1.0))
	return 0.62
## sürət: 1-ci səviyyənin sonundakı sürətdən başlayır, hər 500 metrdən bir artır
static func cruise(m: float) -> float: return 18.0 + part(m) * 1.4 if bul else 18.0 + part(m) + clampf((m - part(m) * PART) / 120.0, 0.0, 1.0) * 0.5
