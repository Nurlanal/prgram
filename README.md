# Dirəniş — DEMO V1.0

Brauzerdə işləyən 3D birinci şəxs zombi sağqalma oyunu (Three.js + WebGL). `index.html` faylını açmaq kifayətdir: internet lazım deyil.

- `src/` — oyun kodu (dünya, səs, effektlər, personajlar, silahlar, oyun məntiqi, interfeys)
- `src/gore.js` — qan damcıları, iş geyimli yoluxmuşun qan sıçraması (`BOOM` modeli yalnız şəxsi yığımdadır)
- `src/direnis.js` — hekayənin davamı, zireh, silah təkmilləşdirmə, boss, gündüz–gecə, dalğa rejimi
- `assets/` — personaj modelləri və şrift
- `tools/build.py` — hamısını tək `index.html` faylına yığır
- `tools/chars.py`, `tools/mhp.py` — personaj modellərini MakeHuman məlumatından hazırlayan alətlər (yollar yerli mühitə görədir)
- `tools/people/` — ana xarakter və üç zombini USDZ-dən oyunun skeletinə köçürür
- `tools/side/`, `tools/city/`, `tools/extra/` — küçə əşyaları, ağac, ot, bankomat, fənər və enerji silahını sadələşdirib paketləyir
- `assets/private/` — repoda **yoxdur**: lisenziyası açıq yayımlamağa icazə verməyən və ya məlum olmayan modellər. Qovluq varsa, `build.py` əlavə olaraq onlarla birgə `son-muqavimet.html` yazır; yoxdursa oyun onlarsız işləyir (enerji silahının sadə öz modeli var)
- `tools/uaz/` — UAZ modelini USDZ-dən sadələşdirib `assets/models/`-ə yazır
- `tools/bake.mjs` (`bake.cpp`, `bake_pack.py`) — statik işığı hesablayır: `python3 tools/build.py && node tools/bake.mjs 80 && python3 tools/build.py`. **Xəritənin həndəsəsi, işıqları və ya `src/light.js`-dəki yerləşmə dəyişəndə yenidən işə salınmalıdır**; saylar uyğun gəlməsə, oyun köhnə (canlı) işığa qayıdır
- `tests/run.mjs` — Playwright yoxlamaları: `node tests/run.mjs tests/bot.js`

Lisenziyalar: Three.js (MIT); personajların əsas şəbəkəsi, geyim və saç — MakeHuman (CC0); şrift — Barlow Condensed (OFL). Səki daşı (PavingStones152) və ofis fasadı (Facade023B) — ambientCG (CC0). Asfalt (asphalt_02), suvaq (damaged_plaster) kafel (floor_tiles_06), beton (concrete_wall_007), metal (green_metal_rust, rusty_metal_04) və taxta (old_planks_02) — Poly Haven (CC0). Qumbara: «M67» — Firewarden, [Sketchfab](https://sketchfab.com/3d-models/m67-52dc34ff97984927b0322326e3171467), CC BY 4.0, dəyişdirilib. UAZ: «Red Expedition (UAZ Hunter)» — tafooR, [Sketchfab](https://sketchfab.com/3d-models/red-expedition-uaz-hunter-01de3d58f22c4f34b056c03cadb4e7d0), CC BY 4.0, dəyişdirilib (`assets/models/SOURCE.txt`; müəllif qeydi əsas menyuda qalmalıdır). Silahlar, digər maşınlar, xəritə, qalan teksturalar və səslər bu layihə üçün kodla yaradılıb. Ana xarakter — “Cyberpunk character”, 4d_Bob; zombilər — “Zombie”, pxltiger, “Zombie”, DJMaesen, “Zombie Woman”, samsikua; təcili yardım — “Ambulance”, mk2design; Zaporojets — “Car Scene”, toivo; küçə əşyaları — “Sidewalk”, Kadre (hamısı CC BY 4.0, dəyişdirilib; bağlantılar `assets/characters/SOURCE.txt` və `assets/models/SOURCE.txt` fayllarında).

## Sığınacaq missiyası

Menyudakı «Sığınacaq missiyası» ayrıca kampaniyadır: market (8 qida, 4 su) → aptek (2 ilk yardım, 4 bint, 2 dərman) → 9 mərtəbəli bina (yalnız pilləkənlə) → mənzilin qapısını bağlayıb kilidləmək → dincəlmək, yemək, yatmaq → səhər. Aclıq, susuzluq, yorğunluq, ortaq çanta (hər kəsə 8 kq) və avtomatik yadda saxlama var. Çanta: I / Tab və ya telefonda çanta düyməsi. Kod: `src/tower.js`, `src/shelter.js`.

## Android APK

`android/` — oyunu tam oflayn göstərən kiçik Java tətbiqi (WebView, Android 5.0+, üfüqi, tam ekran, internet icazəsi yoxdur).

Yığmaq (Ubuntu/Debian):

    sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange default-jdk
    python3 tools/build.py
    android/build.sh            # index.html ilə; başqa fayl: android/build.sh oyun.html

Nəticə: `android/build/son-muqavimet.apk`. İmza açarı `android/key.jks` ilk yığımda yaranır və git-ə düşmür.
Yeniləmələrin köhnə versiyanın üstünə quraşdırılması üçün həmin açarı saxla (`KEYSTORE`, `KEYPASS` ilə öz açarını ver).

Quraşdırmaq: faylı telefona köçür, aç və “naməlum mənbədən quraşdırmağa” icazə ver; və ya `adb install -r android/build/son-muqavimet.apk`.
WebGL 2 (OpenGL ES 3.0) və WebView / Chrome 58+ lazımdır. Daha köhnə WebView-da oyun yeniləmə təlimatını göstərir. `src/compat.js` köhnə mühərrikdə çatışmayan funksiyaları və üslubu tamamlayır; yeni sintaksisi `build.py` esbuild ilə çevirir (bir dəfə: `npm i --prefix tools/compat`).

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

İçərişəhər ərazisi (`src/icheri.js`): bina konturları və küçələr © OpenStreetMap contributors, ODbL 1.0 (Overture Maps vasitəsilə); hündürlük və fasadlar təxminidir. Ərazi əsas xəritəyə birləşib (Qoşa Qala qapısı), plan 180° dönüb.
