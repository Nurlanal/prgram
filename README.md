# Dirəniş — DEMO V1.0

Brauzerdə işləyən 3D birinci şəxs zombi sağqalma oyunu (Three.js + WebGL). `index.html` faylını açmaq kifayətdir: internet lazım deyil.

- `src/` — oyun kodu (dünya, səs, effektlər, personajlar, silahlar, oyun məntiqi, interfeys)
- `src/gore.js` — qan damcıları, iş geyimli yoluxmuşun qan sıçraması (`BOOM` modeli yalnız şəxsi yığımdadır)
- `src/direnis.js` — hekayənin davamı, zireh, silah təkmilləşdirmə, boss, xilas edilənlər, gündüz–gecə, dalğa rejimi
- `assets/` — personaj modelləri və şrift
- `tools/build.py` — hamısını tək `index.html` faylına yığır
- `tools/chars.py`, `tools/mhp.py` — personaj modellərini MakeHuman məlumatından hazırlayan alətlər (yollar yerli mühitə görədir)
- `tools/people/` — ana xarakter və üç zombini USDZ-dən oyunun skeletinə köçürür
- `tools/side/`, `tools/city/`, `tools/extra/` — küçə əşyaları, ağac, ot, bankomat, fənər və enerji silahını sadələşdirib paketləyir
- `assets/private/` — repoda **yoxdur**: lisenziyası açıq yayımlamağa icazə verməyən və ya məlum olmayan modellər. Qovluq varsa, `build.py` əlavə olaraq onlarla birgə `son-muqavimet.html` yazır; yoxdursa oyun onlarsız işləyir (enerji silahının sadə öz modeli var)
- `tools/uaz/` — UAZ modelini USDZ-dən sadələşdirib `assets/models/`-ə yazır
- `tools/bake.mjs` (`bake.cpp`, `bake_pack.py`) — statik işığı hesablayır: `python3 tools/build.py && node tools/bake.mjs 80 && python3 tools/build.py`. **Xəritənin həndəsəsi, işıqları və ya `src/light.js`-dəki yerləşmə dəyişəndə yenidən işə salınmalıdır**; saylar uyğun gəlməsə, oyun köhnə (canlı) işığa qayıdır
- `tests/run.mjs` — Playwright yoxlamaları: `node tests/run.mjs tests/bot.js`

Lisenziyalar: Three.js (MIT); personajların əsas şəbəkəsi, geyim və saç — MakeHuman (CC0); şrift — Barlow Condensed (OFL). Səki daşı (PavingStones152) və ofis fasadı (Facade023B) — ambientCG (CC0). Asfalt (asphalt_02), suvaq (damaged_plaster) və kafel (floor_tiles_06) — Poly Haven (CC0). UAZ: «Red Expedition (UAZ Hunter)» — tafooR, [Sketchfab](https://sketchfab.com/3d-models/red-expedition-uaz-hunter-01de3d58f22c4f34b056c03cadb4e7d0), CC BY 4.0, dəyişdirilib (`assets/models/SOURCE.txt`; müəllif qeydi əsas menyuda qalmalıdır). Silahlar, digər maşınlar, xəritə, qalan teksturalar və səslər bu layihə üçün kodla yaradılıb. Ana xarakter — “Cyberpunk character”, 4d_Bob; zombilər — “Zombie”, pxltiger, “Zombie”, DJMaesen, “Zombie Woman”, samsikua; təcili yardım — “Ambulance”, mk2design; Zaporojets — “Car Scene”, toivo; küçə əşyaları — “Sidewalk”, Kadre (hamısı CC BY 4.0, dəyişdirilib; bağlantılar `assets/characters/SOURCE.txt` və `assets/models/SOURCE.txt` fayllarında).

## Kampaniya

«Başla» ardıcıl 12 missiyanı açır (`src/campaign.js`, `src/town.js`): sığınacaq → aptek (5 ilk yardım çantası) → Ulduz Market (10 qida, 4 su) → silah anbarı (2 silah, 4 sursat) → yeraltı metro (generator, qapı, 14 yoluxmuş, Qəssab) → şəhər mərkəzində 6 missiya (14 yoluxmuş, 3 yanacaq bidonu, 3 sağ qalan, 3 elektrik lövhəsi, 75 saniyə siqnal mayakı, karantin darvazasındakı nəhəng) → helikopter (120 saniyə müdafiə, bütün komandanın təxliyəsi). Növbəti missiya yalnız əvvəlki bitəndə açılır. Helikopter sağ qalan hamı minməyincə qalxmır; yaralı yoldaşı əvvəl qaldırmaq lazımdır. Sonda «MİSSİYA TAMAMLANDI» çıxır və 2-ci fəsil (hündür bina) açılır.

İrəliləyiş hər missiyada, əsas hadisələrdə və sakit anlarda avtomatik `sm-camp` açarına yazılır (mərhələ, saylar, hadisələr, son təhlükəsiz yer); köhnə yaddaşlar özü köçürülür.

Yoxlamalar: `tests/camp1.js` (ardıcıllıq, yaddaş), `tests/camp2.js` (təxliyə), `tests/camp3.js` (yoldaşların yolu), `tests/town.js` (şəhər mərkəzi), `tests/modes.js` (digər rejimlər).

## Sığınacaq missiyası

Menyudakı «Sığınacaq missiyası» ayrıca kampaniyadır: market (8 qida, 4 su) → aptek (2 ilk yardım, 4 bint, 2 dərman) → 9 mərtəbəli bina (yalnız pilləkənlə) → mənzilin qapısını bağlayıb kilidləmək → dincəlmək, yemək, yatmaq → səhər. Aclıq, susuzluq, yorğunluq, ortaq çanta (hər kəsə 8 kq) və avtomatik yadda saxlama var. Çanta: I / Tab və ya telefonda çanta düyməsi. Kod: `src/tower.js`, `src/shelter.js`.

## Android APK

`android/` — oyunu tam oflayn göstərən kiçik Java tətbiqi (WebView, Android 5.0+, OpenGL ES 3.0, üfüqi, tam ekran, internet icazəsi yoxdur).

Yığmaq (Ubuntu/Debian):

    sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange default-jdk
    python3 tools/build.py
    RES_JAR=/yol/android-34/android.jar android/build.sh   # platform-34 (dl.google.com); index.html ilə; başqa fayl: android/build.sh oyun.html

Nəticə: `android/build/son-muqavimet.apk`. İmza açarı `android/key.jks` ilk yığımda yaranır və git-ə düşmür.
Yeniləmələrin köhnə versiyanın üstünə quraşdırılması üçün həmin açarı saxla (`KEYSTORE`, `KEYPASS` ilə öz açarını ver).

Quraşdırmaq: faylı telefona köçür, aç və “naməlum mənbədən quraşdırmağa” icazə ver; və ya `adb install -r android/build/son-muqavimet.apk`.
WebGL 2 lazımdır, Android System WebView yenilənmiş olmalıdır.

## Zəif və köhnə telefonlar

`src/compat.js`: APK telefonun real yaddaşını bildirir (`AndroidApp.device()`); 5 GB-dan azdırsa «Yüngül» rejim özü seçilir. Chrome/WebView 88-dən köhnədirsə və ya WebGL 2 yoxdursa, izah və «Play Store-u aç» düyməsi görünür. Yükləmə iki dəfə yarımçıq qalarsa və ya WebView yaddaşa görə bağlanarsa, oyun yüngül rejimdə açılır. FPS uzun müddət aşağı qalarsa, keyfiyyət pillə-pillə enir. Frustum Culling: kürədən keçən hissələr öz qutusu ilə də yoxlanır.

Yoxlamalar: `tests/compat.js`, `tests/tour.js` (bütün mərhələlər seçilmiş keyfiyyətdə). Köhnə Chrome: `CHROME=/yol/chrome node tests/run.mjs tests/tour.js '{"q":"lite"}'`.

## Sürəti yoxlamaq

1. Parametrlər → “FPS göstəricisi” → Açıq, “Kadr limiti” → Limitsiz.
2. Eyni yerdə (küçə, 2-ci mərhələ) 30 saniyə gəz, kadr sayını yaz; Aşağı / Orta / Yüksək üçün təkrarla.
3. 30 dəqiqəlik sınaq: limit 60, Orta; istiləşmədən sonra düşürsə, ayırdetməni 70–80 % et.
4. `adb shell dumpsys gfxinfo az.prgram.sonmuqavimet` kadr vaxtlarını göstərir.

## Məlum məhdudiyyətlər

- Real telefonda sınaqdan keçirilməyib; yoxlamalar brauzer emulyasiyasında, proqram rendereri ilə aparılıb.
- Tekstura keyfiyyəti ayrıca parametr deyil: teksturalar faylın içindədir, bir ölçüdədir.
- Bir missiya var; açıq dünya, gecə-gündüz dövrü və sürülən maşın yoxdur.

## Hərəkət yazıları

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
