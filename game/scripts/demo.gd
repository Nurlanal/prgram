class_name Demo
## Yalnız veb demoda (və --demo ilə): açılan kimi ən yeni hissəyə keçid. APK-da görünmür.
## QAYDA: yeni nəsə yazılanda siyahının BAŞINA əlavə olunur; demo həmişə birinci sətri təklif edir.
## ad, səviyyə (0 = Geyim səhifəsi, Miriş gülür), metr, (istəyə görə) ilk çıxan düzülüş
const SPOTS := [
	["İpdə asılmış köynəklər", 1, 60.0, "wash"],
	["Mirişin üzü (təmizləndi)", 0, 0.0],
	["Ağsaqqalla görüş, 28 Mall", 2, 2970.0],
	["Gəlin gül buketi atır", 1, 430.0],
	["Kənddən Bakıya keçid", 1, 1330.0],
	["Bayıl, Bayraq meydanı", 2, 1500.0],
	["Neftçilər prospekti, gecə", 2, 2300.0]]
static func on() -> bool: return OS.has_feature("web") or "--demo" in OS.get_cmdline_user_args()
