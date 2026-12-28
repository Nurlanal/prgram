class_name Demo
## Yalnız veb demoda (və --demo ilə): açılan kimi ən yeni hissəyə keçid. APK-da görünmür.
## QAYDA: yeni nəsə yazılanda siyahının BAŞINA əlavə olunur; demo həmişə birinci sətri təklif edir.
## ad, səviyyə (-1 = Tapşırıqlar, 0 = Geyim səhifəsi, Miriş gülür), metr, (istəyə görə) ilk çıxan düzülüş
const SPOTS := [
	["Canlı bulvar: şüalar, əks, quşlar", 3, 1380.0],
	["Tarazlıq +1000, fəndlər +100", 3, 60.0, "fend"],
	["Bulvar: skuter, skeyt, velosiped", 3, 60.0, "minik"],
	["Gündəlik tapşırıqlar", -1, 0.0],
	["İpdə asılmış köynəklər", 1, 60.0, "wash"],
	["Ağsaqqalla görüş, 28 Mall", 2, 2970.0],
	["Gəlin gül buketi atır", 1, 430.0],
	["Kənddən Bakıya keçid", 1, 1330.0]]
static func quests() -> void: # demoda mükafatın necə alındığı görünsün: birinci bitmiş, ikinci yarımçıq
	var a: Array = Save.q_list
	if Quest.finished() == 0: a[0][3] = float(a[0][1]); a[1][3] = maxf(a[1][3], floorf(a[1][1] * 0.6))
static func on() -> bool: return OS.has_feature("web") or "--demo" in OS.get_cmdline_user_args()
