class_name Missions
## Altı missiya. Hekayə uydurmadır; real əməliyyat, yer və ya itki sayı göstərilmir.
## Addım: t – tapşırıq mətni; go/use [x, z, radius]; foes – [[patrul nöqtələri]...]; cp – nəzarət nöqtəsi [x, z, dönmə]
const N := [[-20, -168], [0, -172], [22, -168], [-46, -142], [48, -144], [-38, -158], [40, -160]]
const M := [
	{n = "SÜKUT", d = "Dağ məntəqəsində sakit gecə. Hərəkət, kamera və silahla tanışlıq.", start = [0, 139, 0], crick = .5, mus = "", battle = 0.0,
	steps = [
		{t = "Ətrafa bax", look = 1, cp = [0, 139, 0], say = [["Qərargah", "Qartal, mən Qərargah. Sinə kamerası qoşuldu, görüntü gəlir."], ["Gizir", "Eşidirəm, Qərargah. Hava sakitdir."]]},
		{t = "Radionun yanına get", go = [-4.6, 129.2, 2.4], say = [["Qərargah", "Növbəni qəbul et. Radio masanın üstündədir."]]},
		{t = "Radionu yoxla", use = [-5.3, 128.2, 2.4], act = "Radionu yoxla", hold = 1.2, done = ["Qərargah", "Əlaqə təmizdir. Silahını götür, səngərə keç."]},
		{t = "Avtomatı götür", use = [-3.1, 127.2, 2.3], act = "Avtomatı götür", hold = .5},
		{t = "Səngərə en", go = [-12, 108, 3.0], give = "rifle", say = [["Gizir", "Silah yanımdadır. Səngərə enirəm."]]},
		{t = "Çömbəl", stance = 1, say = [["Qərargah", "Başını aşağı tut. Burada vərdiş sonra həyat qurtarır."]]},
		{t = "Üç metal hədəfi vur", targets = 1, say = [["Qərargah", "Səngərin qabağında üç lövhə var. Nişangahı yoxla."]], done = ["Qərargah", "Dəqiq atışdır, gizir."]},
		{t = "Fənəri yandır və cığıra çıx", torch = 1, go = [-10, 99, 4.0], say = [["Qərargah", "Şimal postu bir saatdır səs vermir. Cığırla yuxarı qalx."], ["Gizir", "Anladım. Gedirəm."]]},
		{t = "Cığırla irəlilə", go = [-26, 76, 5.0], say = [["Gizir", "Ana həmişə deyərdi: dağda sükut danışır. Bu gecə çox danışır."]]}]},
	{n = "İTİRİLMİŞ ƏLAQƏ", d = "Radio əlaqəsi qəfil kəsilir. Atılmış mövqeni araşdır.", start = [-27, 74, 25], crick = .25, mus = "mus_tense", battle = 0.0,
	items = [["ammo", -58.5, 6.5], ["med", -66.5, 8]],
	steps = [
		{t = "Şimal postuna get", go = [-50, 34, 5.0], cp = [-27, 74, 25], say = [["Qərargah", "Qartal, post hələ susur. Ehtiyatlı—"], ["…", "—eşi… qar… təkrar…"], ["Gizir", "Qərargah? Qərargah, cavab ver."]]},
		{t = "Mövqeyə daxil ol", go = [-55, 17, 5.0], say = [["Gizir", "Əlaqə yoxdur. Çadırda işıq var, adam yoxdur."]]},
		{t = "Maşını yoxla", use = [-51.4, 2.2, 2.6], act = "Maşını yoxla", hold = 1.5, cp = [-54, 16, 10], done = ["Gizir", "Mühərrik hələ istidir. Tələsik çıxıblar."]},
		{t = "Binadakı radionu yoxla", use = [-62.5, 5.8, 3.6], act = "Radionu yoxla", hold = 2.0, done = ["Gizir", "Kabel kəsilib. Bu, qəza deyil."]},
		{t = "Qeyd dəftərini oxu", use = [-60.2, 8.2, 2.2], act = "Dəftəri oxu", hold = 1.5, done = ["Gizir", "“Dərədə işıqlar görünür. Saylarını bilmirik.” Son qeyd budur."]},
		{t = "Dinlə", wait = 7.0, battle = .35, say = [["Gizir", "Bu nə səsdir… Dərədən gəlir."]]},
		{t = "Dərəyə enən keçidə get", go = [-50, -6, 4.0], say = [["Gizir", "Geri qayıtsam, yol açıq qalacaq. Gedirəm."]]}]},
	{n = "QARANLIQ", d = "Dərədə tək qalırsan. Fənəri söndür, dinlə, gözlə.", start = [-50, -4, -50], crick = .15, mus = "mus_tense", battle = .25,
	items = [["ammo", -14.2, -26.2], ["med", -23.5, -22]],
	steps = [
		{t = "Dərəyə gizlicə en", go = [-34, -17, 5.0], cp = [-50, -4, -50], foes = [[[-14, -24], [-22, -28], [-8, -28]], [[-4, -33], [4, -40], [-10, -34]], [[-18, -30]]], say = [["Gizir", "Silahlı adamlar. Nişansızdırlar."], ["Gizir", "Çömbəl, işığı söndür. Əvvəl görmək, sonra görünmək."]]},
		{t = "Dərəni təmizlə", clear = 1, say = [["Gizir", "Başqa keçid yoxdur."]], done = ["Gizir", "Sakitdir. Hələlik."]},
		{t = "Generatoru söndür", use = [-13.2, -27.6, 2.6], act = "Generatoru söndür", hold = 2.0, cp = [-18, -23, -60], done = ["Gizir", "Projektor qaldı, amma radio boğucusu zəiflədi."]},
		{t = "Gələn qrupu dayandır", clear = 1, foes = [[[14, -44]], [[18, -47]], [[8, -42]], [[24, -44]], [[12, -52]]], say = [["…", "—tal… şimal yamacı… çoxdur…"], ["Gizir", "Eşitdilər. Gəlirlər."]]},
		{t = "Yamaca qalx", go = [6, -40, 4.0], say = [["Gizir", "Səngər onların əlindədir. Oradan keçməliyəm."]]}]},
	{n = "TƏKBAŞINA", d = "Ələ keçirilmiş səngər və düşərgə. Kömək yoxdur.", start = [0, -38, -70], crick = .1, mus = "mus_tense", battle = .4,
	items = [["ammo", 13, -50], ["shotgun", 27.2, -52.4], ["med", 36.6, -61.8], ["ammo", 33, -58.6], ["ammo", 20, -92]],
	steps = [
		{t = "Səngərin birinci xəttini al", clear = 1, cp = [0, -38, -70], foes = [[[14, -44]], [[22, -41]], [[18, -52], [26, -50]], [[30, -45]]], say = [["Gizir", "Dörd nəfər. Bəlkə də beş."], ["Gizir", "Sığınacaqdan sığınacağa. Tələsmə."]]},
		{t = "Düşərgəyə gir", clear = 1, cp = [14, -50, -60], foes = [[[36, -57], [30, -60]], [[42, -62]], [[30, -68], [24, -58]], [[40, -70]], [[48, -56]]], say = [["Gizir", "Qüllədə projektor var. Vurub söndürmək olar."]]},
		{t = "Radio boğucusunu söndür", use = [48.6, -58.4, 3.2], act = "Kabeli ayır", hold = 2.5, cp = [36, -60, -90], done = ["Qərargah", "Qartal! Nəhayət… Səni eşidirik!"]},
		{t = "Dinlə", wait = 9.0, say = [["Gizir", "Qərargah, postda heç kim yoxdur. Dərə ilə böyük qüvvə gəlir."], ["Qərargah", "Kömək sübhə çatacaq. Yuxarıdakı mövqe boşdur. Geri çəkilə bilərsən, gizir."], ["Gizir", "Çəkilsəm, yol açıqdır. Yuxarı qalxıram."]]},
		{t = "Yüksəkliyə çıx", go = [6, -104, 5.0], cp = [34, -72, 10], foes = [[[22, -90], [14, -96]], [[28, -84]], [[10, -100], [18, -92]]], clear = 1}]},
	{n = "SON MÖVQE", d = "Sübhə qədər yüksəkliyi saxla.", start = [0, -109, 0], crick = .15, mus = "mus_last", battle = .5,
	items = [["ammo", -4.6, -111.8], ["ammo", 5, -111.8], ["med", 2.2, -115.6], ["shotgun", -1.6, -114.2]],
	steps = [
		{t = "Bunkerə gir", go = [.4, -116, 2.6], cp = [0, -109, 0], say = [["Gizir", "Bura qədər. Bundan o yana ev var."]]},
		{t = "Radioya cavab ver", use = [-2.4, -115.6, 2.4], act = "Cavab ver", hold = 1.0, done = ["Gizir", "Qərargah, mövqedəyəm. Sübhə qədər buradayam."]},
		{t = "Sübhə qədər mövqeni saxla", cp = [.4, -115, 0], say = [["Qərargah", "Eşidildi, Qartal. Sən tək deyilsən. Hamımız dinləyirik."]], waves = [
			{n = 4, sec = 45, from = N, say = ["Gizir", "Şimal yamacı. Gəlirlər."]},
			{n = 5, sec = 50, from = N, say = ["Gizir", "Yenə. Sağdan da dolanırlar."], items = [["ammo", -8, -121]]},
			{n = 5, sec = 55, from = N, say = ["Qərargah", "Kömək yoldadır. Dayan, gizir."], items = [["med", 7, -121], ["ammo", 9, -120]]},
			{n = 6, sec = 60, from = N, say = ["Gizir", "Anama deyin… yox. Özüm deyəcəyəm."], items = [["ammo", 0, -111]]},
			{n = 6, sec = 60, from = N, say = ["Gizir", "Göy ağarır. Bir az da."], items = [["med", -3, -111], ["ammo", 3, -111]]}]},
		{t = "Bayrağın yanına get", go = [5.5, -112, 3.2], mus = "mus_memory", battle = 0.0, say = [["Gizir", "Günəş çıxdı."], ["Qərargah", "Qartal, kömək dərədədir. Cavab ver."]]},
		{t = "", wait = 9.0, say = [["Gizir", "Mövqe bizdədir."], ["Qərargah", "…Eşidildi, gizir. Mövqe bizdədir."]]}]},
	{n = "XATİRƏ", d = "Xatirə lövhəsi.", start = [0, 139, 0], memorial = true, steps = []}]
