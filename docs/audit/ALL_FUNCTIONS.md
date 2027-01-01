# DİRƏNİŞ: bütün funksiyaların siyahısı

**Versiya:** v75 (commit `dc2ddb5`). **Oyun kodu dəyişdirilməyib.**

## Necə oxumaq lazımdır

- **Siyahı koddan avtomatik çıxarılıb** (JavaScript AST təhlili), ona görə adlı funksiyaların heç biri buraxılmayıb. Sətir nömrələri `dc2ddb5` vəziyyətinə uyğundur.
- **Haradan çağırılır:** çağıran funksiya və ilk çağırış sətri. 4-dən çox yer varsa, qalanların sayı yazılıb. Tapılmayan statik çağırış üçün çağırış mexanizmi göstərilib (düymə, three.js, Java və s.).
- **Hər kadr?** Real icra sayğacıdır. Oyun kompüterdə, brauzerdə işlədilib, 4 oyun yerində və menyuda hər funksiyanın bir kadra düşən çağırış sayı yazılıb. Mötərizədəki ədəd ən yüksək ortadır. Bu, çağırış **sayıdır**, vaxt deyil.
- **Performans təsiri:** koda və çağırış sayına əsaslanan **qiymətləndirmədir**, millisaniyə ölçüsü deyil.
- **Hissələrə bölünmüş funksiyalar:** bəzi fayllar eyni adlı funksiyanı bükür (`startAt`, `updMission`, `G.hurt` və s.). Hər nüsxə ayrıca sətirdir və zəncir boyu çağırılır.

### Vəziyyət işarələri

| İşarə | Mənası | Say |
|---|---|---|
| ✅ Aktiv | Sınaqda icrası müşahidə olunub | 1544 |
| ⚪ | Çağırış yolu kodda var, sınaqlarda icrası görünməyib | 13 |
| 🟡 Şərti | Yalnız köhnə WebView-da və ya yükləmə musiqisi olan yığımda | 34 |
| 🟡 Ehtiyat | Hazır 3D model açılmasa işləyir | 12 |
| 🔴 İstifadə olunmur | Çağırılmır və ya tam əvəz olunub | 12 |
| ➖ Demo | Yalnız ayrıca demo yığımlarında | 67 |
| 🛠 | Yığım aləti (APK-ya düşmür) | 224 |

### Cəmi

| Hissə | Say |
|---|---|
| Əsas oyun (JavaScript, adlı) | 1615 |
| Demo faylları (JavaScript, adlı) | 67 |
| Yığım alətləri (JavaScript, adlı) | 29 |
| Yığım alətləri (Python) | 172 |
| Yığım alətləri (C++) | 22 |
| Android (Java metodları) | 50 |
| HTML daxili skript, shell və sınaq skriptləri | 10 |
| **Adlı funksiyaların cəmi** | **1965** |
| Adsız callback-lər (ayrıca sətir verilmir) | 935 |

Adsız callback-lər `forEach(x=>…)` tipli yerli ifadələrdir. Adları olmadığı üçün onları saxlayan funksiyanın bir hissəsi sayılırlar; fayl üzrə sayları aşağıdakı modul cədvəlindədir.

## Siniflər

| Sinif | Fayl | Məqsəd |
|---|---|---|
| `Rig` | src/actors.js:6 | Personaj skeleti (SkinnedMesh nüsxəsi) |
| `PSys` | src/fx.js:5 | Hissəcik hovuzu |
| `Field` | src/world.js:221 | Yol sahəsi (flow field) |
| `BP`, `LP` | src/audio.js:7, :8 | Səs süzgəcləri |
| `MainActivity` | android/src/az/prgram/sonmuqavimet/MainActivity.java:21 | Android tətbiqinin yeganə Activity-si |
| `MainActivity.Bridge` | android/src/az/prgram/sonmuqavimet/MainActivity.java:317 | JavaScript ↔ Java körpüsü (`AndroidApp`) |
| `RenderProcessGoneDetail` | android/stub/android/webkit/RenderProcessGoneDetail.java | Yalnız kompilyasiya üçün boş sinif (APK-ya düşmür) |
| `Mesh` | tools/chars.py | Mesh yığıcısı (yığım aləti) |

## Modullar

`src/*.js` faylları ayrıca modul deyil: `tools/build.py` onları bir skriptdə birləşdirir və hamısı eyni görünmə sahəsini paylaşır.

| Fayl | Məqsəd | Adlı | Adsız | İcrası görünən |
|---|---|---|---|---|
| `src/actors.js` | Zombilər, yoldaşlar, qəhrəman | 48 | 8 | 48 |
| `src/alov.js` | Alov Qüllələri | 8 | 2 | 8 |
| `src/arsenal.js` | Əlavə silahlar və anbar | 21 | 15 | 21 |
| `src/audio.js` | Səs | 39 | 59 | 39 |
| `src/bench.js` | Performans testi | 22 | 18 | 22 |
| `src/cars.js` | Dayanmış avtomobillər | 26 | 3 | 26 |
| `src/chars.js` | Personaj modelləri | 8 | 5 | 8 |
| `src/cihaz.js` | Cihaz parametrləri, xəta jurnalı | 16 | 13 | 15 |
| `src/city.js` | Yeni şəhər və metro | 26 | 4 | 25 |
| `src/compat.js` | Köhnə WebView uyğunluğu | 29 | 39 | 0 |
| `src/data.js` | Gömülü məlumatın açılması | 11 | 4 | 10 |
| `src/details.js` | Xırda detallar | 33 | 15 | 33 |
| `src/direnis.js` | Təkmilləşdirmə, boss, dalğa, gecə/gündüz | 48 | 8 | 48 |
| `src/endless.js` | Sonsuz rejim | 60 | 18 | 60 |
| `src/forma.js` | Forma və çanta | 19 | 8 | 19 |
| `src/fx.js` | Effektlər və işıqlar | 25 | 12 | 25 |
| `src/gait.js` | Addım və yaxın döyüş | 7 | 1 | 7 |
| `src/game.js` | Əsas oyun, render, UI | 200 | 131 | 188 |
| `src/gore.js` | Parçalanma və zədə | 21 | 3 | 21 |
| `src/hands.js` | 1-ci şəxs əllərinin tutuşu | 18 | 8 | 12 |
| `src/icheri.js` | İçərişəhər | 110 | 87 | 110 |
| `src/light.js` | Lightmap və light probe | 14 | 6 | 14 |
| `src/loadmus.js` | Yükləmə musiqisi | 5 | 12 | 0 |
| `src/lobby.js` | 3D lobbi və menyu | 76 | 30 | 75 |
| `src/lod.js` | LOD | 12 | 7 | 12 |
| `src/market.js` | Market | 47 | 14 | 46 |
| `src/meta.js` | Yaddaş, profil, parametrlər | 55 | 27 | 54 |
| `src/minimap.js` | Xəritə və HUD | 18 | 17 | 17 |
| `src/motion.js` | Animasiya və ragdoll | 28 | 10 | 28 |
| `src/navi.js` | GPS naviqasiya | 11 | 0 | 11 |
| `src/perf.js` | Performans və culling | 31 | 9 | 31 |
| `src/props.js` | Hazır əşyalar və bitkilər | 19 | 3 | 19 |
| `src/qumbara.js` | Əl qumbarası | 22 | 5 | 22 |
| `src/shelter.js` | Sığınacaq hissəsi | 91 | 62 | 90 |
| `src/solid.js` | Çatışmayan toqquşmalar | 1 | 0 | 1 |
| `src/tower.js` | 9 mərtəbəli bina və aptek | 64 | 18 | 63 |
| `src/town.js` | Şəhər mərkəzi | 54 | 33 | 54 |
| `src/tps.js` | 3-cü şəxs və oturma | 11 | 3 | 11 |
| `src/tune.js` | Cihaza uyğunlaşma | 25 | 16 | 23 |
| `src/vehicles.js` | Sürülən maşın və texnika | 27 | 2 | 27 |
| `src/viewmodel.js` | Silah/qol modelləri | 44 | 26 | 44 |
| `src/voice.js` | Dublyaj və ratsiya | 22 | 11 | 22 |
| `src/weapons.js` | Silahlar və poza | 37 | 13 | 30 |
| `src/world.js` | Xəritə, materiallar, toqquşma, naviqasiya toru | 106 | 25 | 105 |
| `src/demo.js` | Yoxlama demosu | 17 | 25 | 0 |
| `src/newyear.js` | Yeni il geyimi (demo) | 28 | 11 | 0 |
| `src/range.js` | Atış meydanı (demo) | 17 | 9 | 0 |
| `src/tree.js` | Yolka (demo) | 5 | 1 | 0 |
| `tools/bake.mjs` | Yığım aləti | 4 | 13 | — |
| `tools/cars/pack.mjs` | Yığım aləti | 2 | 5 | — |
| `tools/city/pack.mjs` | Yığım aləti | 2 | 1 | — |
| `tools/load/squad.js` | Yığım aləti | 8 | 14 | — |
| `tools/load/team.js` | Yığım aləti | 5 | 7 | — |
| `tools/people/bags.mjs` | Yığım aləti | 2 | 17 | — |
| `tools/people/pack.mjs` | Yığım aləti | 5 | 18 | — |
| `tools/uaz/pack.mjs` | Yığım aləti | 1 | 1 | — |

## İstifadə olunmayan funksiyalar

| Funksiya | Yer | Səbəb |
|---|---|---|
| `ormFrom` | src/world.js:63 | heç yerdə çağırılmır |
| `G0` | src/tower.js:114 | heç yerdə çağırılmır |
| `act.tour` | src/game.js:412 | heç bir ekranda `data-a="tour"` düyməsi yoxdur |
| `act.shel` | src/game.js:412 | heç bir ekranda düyməsi yoxdur |
| `act.sheln` | src/game.js:412 | heç bir ekranda düyməsi yoxdur |
| `act.full` | src/game.js:412 | heç bir ekranda düyməsi yoxdur |
| `act.start` | src/game.js:412 | `LACT.start` (lobby.js:116) onu örtür: işləyici əvvəl LACT-a baxır (game.js:413) |
| `act.cont` | src/game.js:412 | `LACT.cont` (lobby.js:116) onu örtür (game.js:413) |
| `menuCam` | src/game.js:402 | lobby.js-dəki `menuCam` onu çağırmadan tam əvəz edir |
| `GUNS.rifle` | src/weapons.js:32 | weapons.js:46 onu çağırmadan əvəz edir |
| `mapBig` | src/minimap.js:28 | town.js:22 onu çağırmadan tam əvəz edir |
| `gearCalc` | src/game.js:165 | boş ilkin qiymət; direnis.js əvəz edir |

## JavaScript funksiyaları

### `src/actors.js` — Zombilər, yoldaşlar, qəhrəman (48)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `setE` | 5 | Sümüyün dönməsini (YXZ Euler) təyin edir | Rig.torso (actors.js:11); Rig.armDir (actors.js:13); Rig.legs (actors.js:14); animZ (actors.js:79); +3 yer | Hə (72×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.constructor` | 7 | Skinned personaj nüsxəsi yaradır: skelet, qol/ayaq uzunluqları, hamarlama vəziyyəti | lodVar (lod.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `Rig.constructor › J` | 7 | Sümüyün bağlanma nöqtəsi (joint) | Rig.constructor (actors.js:8) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `Rig.constructor › T` | 7 | Sümüyün uc nöqtəsi (tail) | Rig.constructor (actors.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `Rig.torso` | 11 | Gövdə, onurğa, boyun və başın dönməsini verir | animM (actors.js:162); seatPose (tps.js:34) | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.armDir` | 13 | Qolu model məkanında verilmiş istiqamətlərə çevirir | animM (actors.js:162); holdGun (actors.js:179); mocapZ (motion.js:44); pickM (shelter.js:103); +1 yer | Hə (9,6×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.legs` | 14 | Ayaq sümüklərinin bucaqlarını verir | updHero (actors.js:118); animM (actors.js:167); seatPose (tps.js:34) | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.ground` | 15 | Ayaq bucaqlarına görə gövdənin enmə hündürlüyü | animM (actors.js:166); crPress (game.js:209); proneOn (game.js:211); moveKeys (game.js:213); +4 yer | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.ground › y` | 15 | Bir ayağın şaquli uzunluğu | Rig.ground (actors.js:15) | Hə (8×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Rig.setLod` | 16 | Personajın tam/yüngül həndəsəsini dəyişir (LOD) | animZ (actors.js:76); animM (actors.js:161); seatPose (tps.js:33) | Hə (22×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `prebuild` | 25 | Zombi hovuzunu (Object Pool) yükləmə vaxtı qurur | boot (game.js:493); modul səviyyəsi (newyear.js:76); modul səviyyəsi (tree.js:5) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prebuild › mk` | 25 | Hovuz üçün n ədəd zombi nüsxəsi yaradır | prebuild (actors.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `spawnZ` | 27 | Hovuzdan zombi götürüb səhnəyə qoyur; hovuz boşdursa ən köhnə cəsədi təkrar istifadə edir | bnBot (bench.js:19); bossSpawn (direnis.js:52); director.spawn (game.js:281); ambient (game.js:286); +3 yer | Hərdən (~0,35×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `recycle` | 32 | Zombini hovuza qaytarır, materialı və baş zədəsini sıfırlayır | spawnZ (actors.js:28); updZ (actors.js:42); modul səviyyəsi (direnis.js:54); stayScene (direnis.js:73); +8 yer | Hərdən (~0,28×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `liveZ` | 33 | Diri zombilərin sayı | bnBot (bench.js:19); waveUpd (direnis.js:86); ENT.upd (endless.js:30); director.upd (game.js:282) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `huntZ` | 35 | Zombini ov rejiminə keçirir (hönkürüb qaçır) | updZ (actors.js:47); bnBot (bench.js:19) | Hərdən (~0,8×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `paceZ` | 36 | Zombinin cari sürəti: ləng gəzinti, donma, qaçış | updZ (actors.js:62) | Hə (23×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `alertZ` | 37 | Radius daxilindəki zombiləri ayıldır | updZ (actors.js:48); waveUpd (direnis.js:89) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updZ` | 39 | Bütün zombilərin AI-ı: hədəf, yol, hücum, ayrılma, toqquşma, animasiya çağırışı | tick (game.js:478); modul səviyyəsi (range.js:14) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: zombi sayına görə artır (kompüterdə 37 zombi ilə orta 0,5 ms) | ✅ Aktiv |
| `turn` | 73 | Bucağı ən qısa yolla hədəfə döndərir | updZ (actors.js:53); updM (actors.js:147); animM (actors.js:163); stayUpd (direnis.js:74); +6 yer | Hə (26×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `directFree` | 74 | İki nöqtə arasındakı düz yol keçid torunda açıqdırmı | updZ (actors.js:56); updM (actors.js:138); bossUpd (direnis.js:65) | Hə (3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `animZ` | 76 | Zombi animasiyası; uzaq və kadrdan kənar olanı seyrək yeniləyir | updZ (actors.js:42); menuCam (game.js:405) | Hə (23×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟠 Orta: zombi sayına görə artır | ✅ Aktiv |
| `initAsh` | 83 | Külə çevrilmə materialları (10 ədəd) hazırlayır | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `initAsh › m.onBeforeCompile` | 84 | Kül effektini material şeyderinə əlavə edir | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAsh › m.customProgramCacheKey` | 85 | Kül şeyderinin keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ashZ` | 86 | Enerji silahı ilə vurulan zombini külə çevirir | hurtZ (actors.js:92) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ashUpd` | 87 | Kül effektinin gedişini yeniləyir | updZ (actors.js:42) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `hurtZ` | 92 | Zombiyə zərər: 3 güllə qaydası, hissə (baş/bədən), ölüm, qan | updZ (actors.js:43); mateFire (actors.js:153); melUpd (gait.js:21); shoot (game.js:193); +5 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `segDist` | 97 | Şüa ilə parça arasında ən yaxın məsafə | hitZ (actors.js:101) | Hə (12×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `bonePos` | 99 | Sümüyün dünya mövqeyi | hitZ (actors.js:101); shoot (game.js:190); headHit (gore.js:44); armHit (gore.js:54) | Hə (19×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `hitZ` | 100 | Şüanın hansı zombiyə və hansı hissəyə dəydiyini tapır | mateFire (actors.js:153); shoot (game.js:192); updThrown (game.js:204); tick (game.js:484); +3 yer | Hərdən (~0,88×/kadr) | 🟢 Aşağı: yalnız atəşdə | ✅ Aktiv |
| `hitZ › aw` | 105 | Nişan köməyi ilə namizəd seçimi şərti | hitZ (actors.js:106) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildMates` | 113 | 3 yoldaşı (Murad, Elvin, Aysel) və silahlarını yaradır | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHero` | 116 | Ana xarakterin 3D bədənini yaradır | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `heroLayer` | 117 | Ana xarakterin render təbəqəsini dəyişir (1-ci şəxsdə gizlətmək üçün) | updHero (actors.js:118); stayScene (direnis.js:73); uniWear (forma.js:22); clearWorld (game.js:355); +4 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updHero` | 118 | Ana xarakterin bədənini oyunçu ilə uyğunlaşdırır | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `mateSay` | 119 | Yoldaşın replikası (təkrara qarşı fasilə ilə) | updZ (actors.js:45); updM (actors.js:128); mateFire (actors.js:153); modul səviyyəsi (demo.js:8); +15 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updAlone` | 122 | Oyunçu qrupdan uzaqlaşıbmı (təklik vəziyyəti) | updM (actors.js:123) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `updM` | 123 | Yoldaşların AI-ı: hədəf, izləmə, kömək, müalicə, atəş | modul səviyyəsi (demo.js:16); tick (game.js:478); modul səviyyəsi (range.js:9) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: 3 yoldaş × los | ✅ Aktiv |
| `mateWarp` | 151 | İlişən və ya çox uzaq yoldaşı görünməyən yaxın nöqtəyə keçirir | updM (actors.js:140) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mateFire` | 152 | Yoldaşın atəşi: şüa, zərər, izli güllə, səs | updM (actors.js:148) | Hərdən (~0,4×/kadr) | 🟢 Aşağı; hər qırmada vektor nüsxəsi (GC) | ✅ Aktiv |
| `ik` | 156 | İki sümüklü IK, barmaq payı düzəlişi ilə iki dəfə həll edir | animM (actors.js:174); holdGun (actors.js:179); pickM (shelter.js:103); seatPose (tps.js:35) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ik0` | 158 | İki sümüklü IK-nın əsas hesabı | ik (actors.js:156); holdGun (actors.js:179) | Hə (8×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı; hər çağırışda vektor nüsxəsi (GC) | ✅ Aktiv |
| `shPos` | 160 | Çiyin oynaqlarının model məkanında yeri | animM (actors.js:169); seatPose (tps.js:34) | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `animM` | 161 | Yoldaş/qəhrəman animasiyası: addım, nişan, doldurma, yıxılma | updHero (actors.js:118); updM (actors.js:124); stayUpd (direnis.js:74); uniGo (forma.js:32); +6 yer | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `animM › kn` | 164 | Addım fazasına görə dizin bükülməsi | animM (actors.js:165) | Hə (8×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `HB` | 177 | Əlin silah dəstəyinə görə oriyentasiyasını qurur | modul səviyyəsi (actors.js:178) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `holdGun` | 179 | Əli silahın verilmiş nöqtəsinə IK ilə bağlayır | animM (actors.js:175) | Hə (8×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |

### `src/alov.js` — Alov Qüllələri (8)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `alvGeo` | 8 | Alov Qülləsinin əyri həndəsəsini qurur | alvInit (alov.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvGeo › at` | 8 | Hündürlüyə görə profil eni (interpolyasiya) | alvGeo (alov.js:9) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvHill` | 17 | Yamac və ətəkdəki işıqlı binaların şəklini çəkir | alvInit (alov.js:40) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvHill › R` | 17 | Təkrarlanan təsadüfi ədəd (LCG) | alvHill (alov.js:18) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvHill › top` | 17 | Yamacın üst xəttinin hündürlüyü | alvHill (alov.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvInit` | 21 | Alov Qüllələri qrupunu və şeyderlərini yaradır | zoneFx (alov.js:41) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `alvInit › mat` | 21 | Qüllə şeyder materialı | alvInit (alov.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `zoneFx` | 41 | Əvvəlki zoneFx-i bükür: uzaqdakı Alov Qüllələrini kameraya görə yerləşdirir | modul səviyyəsi (alov.js:41); tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/arsenal.js` — Əlavə silahlar və anbar (21)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `arsInit` | 33 | Əlavə silah paketini oyuna qoşur (paket yoxdursa silahları siyahıdan çıxarır) | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsInit › GUNS[k]` | 33 | Paket silahının model qurucusu (arsGun çağırır) | weapons.js: gunDef (ad üzrə `GUNS[k]()`) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsMat` | 34 | Paket silahının materialı | arsGun (arsenal.js:36); vmGun (weapons.js:89) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `triSplit` | 35 | Həndəsəni şərtə görə iki üçbucaq qrupuna bölür (sürgü, maqazin) | arsGun (arsenal.js:40) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsGun` | 36 | Paket silahının modelini ölçüb hissələrə ayırır | GUNS[k] (arsenal.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsGun › c` | 40 | Santimetr → metr | arsGun (arsenal.js:40); Y (arsenal.js:40); X (arsenal.js:40) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsGun › Y` | 40 | Şaquli yerləşmə köməkçisi | arsGun (arsenal.js:40) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsGun › X` | 40 | Uzununa yerləşmə köməkçisi | arsGun (arsenal.js:40) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsGroup` | 43 | Silahın yuva qrupu (eyni yuvada bir silah) | arsSwap (arsenal.js:44) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `arsSwap` | 44 | Eyni yuvadakı köhnə silahı yerə qoyur | take (game.js:179) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `arsReset` | 45 | Yerə atılmış silahları səhnədən silir | clearWorld (game.js:355) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `arsPlace` | 48 | Silahları xəritədə və anbarda yerləşdirir | buildItems (game.js:173); modul səviyyəsi (qumbara.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables` | 54 | Silah anbarı otağını və rəfləri qurur | buildCity (city.js:65) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › RB` | 55 | Yumru künclü qutu həndəsəsi | rb (arsenal.js:55) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › rb` | 55 | Yumru qutunu dünya həndəsəsinə əlavə edir | kase (arsenal.js:81); arsTables (arsenal.js:85); V_ (arsenal.js:99) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › wl` | 58 | Anbar divarı | arsTables (arsenal.js:59) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › u` | 68 | Yerli koordinat → dünya koordinatı | B (arsenal.js:68); arsTables (arsenal.js:70) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › B` | 68 | Dönmüş qutu hissəsi | arsTables (arsenal.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › kase` | 81 | Yaşıl silah qutusu qoyur | arsTables (arsenal.js:83) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kase › L` | 81 | Qutunun yerli → dünya nöqtəsi | kase (arsenal.js:81) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `arsTables › V_` | 99 | Dünya nöqtəsi (Vector3) | arsTables (arsenal.js:99) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/audio.js` — Səs (39)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `synth` | 5 | Proqramla səs buferi yaradır və normallaşdırır | gunBuf (audio.js:9); voice (audio.js:10); initAudio (audio.js:20); click (audio.js:23); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `nz` | 6 | Ağ küy nümunəsi | gunBuf (audio.js:9); voice (audio.js:10); initAudio (audio.js:17); click (audio.js:23); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `BP.constructor` | 7 | Zolaq süzgəci (band-pass) yaradır | lodVar (lod.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `BP.set` | 7 | Zolaq süzgəcinin tezliyini dəyişir | BP.constructor (audio.js:7) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `BP.p` | 7 | Zolaq süzgəcindən bir nümunə keçirir | PSys.constructor (fx.js:5); PSys.add (fx.js:7); PSys.upd (fx.js:8) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LP.constructor` | 8 | Aşağı tezlik süzgəci (low-pass) yaradır | lodVar (lod.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LP.p` | 8 | Aşağı tezlik süzgəcindən bir nümunə keçirir | PSys.constructor (fx.js:5); PSys.add (fx.js:7); PSys.upd (fx.js:8) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `gunBuf` | 9 | Atəş səsini sintez edir | initAudio (audio.js:19) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `voice` | 10 | Formant üsulu ilə səs (qışqırıq, hönkürtü) sintez edir | initAudio (audio.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `env` | 11 | Səsin qalxma/sönmə zərfi | initAudio (audio.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio` | 12 | AudioContext, kanallar, bütün sintez səslər və fon dövrələri | bnStart (bench.js:8); dmGo (demo.js:32); modul səviyyəsi (demo.js:47); waveStart (direnis.js:83); +10 yer | Yox | 🟠 İlk toxunuşda/yükləmədə: səs sintezi | ✅ Aktiv |
| `initAudio › click` | 23 | Mexaniki klik səsi | initAudio (audio.js:27) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › step` | 28 | Addım səsi | initAudio (audio.js:29) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › gw` | 38 | Hönkürtü üçün formant tezlikləri | initAudio (audio.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 39 | Səsin ton əyrisi | initAudio (audio.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 40 | Səsin ton əyrisi | initAudio (audio.js:40) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 41 | Səsin ton əyrisi | initAudio (audio.js:41) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › w` | 41 | Səsin formant əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 42 | Səsin ton əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › w` | 42 | Səsin formant əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 43 | Səsin ton əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 44 | Səsin ton əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › w` | 44 | Səsin formant əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › f` | 45 | Səsin ton əyrisi | initAudio (audio.js:45) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › w` | 45 | Səsin formant əyrisi | voice() arqumenti kimi | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › hz` | 61 | MIDI notu → tezlik | initAudio (audio.js:61) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › hz` | 66 | MIDI notu → tezlik | initAudio (audio.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initAudio › loop` | 70 | Dövri fon səsi başladır və səviyyə idarəsini qaytarır | initAudio (audio.js:71) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `setVol` | 73 | Parametrlərdən səs səviyyələrini tətbiq edir | initAudio (audio.js:17); resume (game.js:397); toMenu (game.js:398); buildUI (game.js:418); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `duck` | 76 | Danışıq vaxtı digər səsləri azaldır | callHelp (audio.js:89); helpOff (audio.js:90); voCut (voice.js:37); speak (voice.js:44); +1 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `sound` | 77 | 3D səs çalır; eyni vaxtda 34 səs həddi var | huntZ (actors.js:35); updZ (actors.js:52); ashZ (actors.js:86); hurtZ (actors.js:93); +90 yer | Hərdən (~0,68×/kadr) | 🟢 Aşağı; hər səsdə 2–3 düyün ayrılır | ✅ Aktiv |
| `sound › s.onended` | 80 | Bitən səsin düyünlərini ayırır və sayğacı azaldır | WebAudio: səs bitəndə | Hərdən (~0,35×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `loadHelp` | 82 | Kömək qışqırığı yazısını açır | initAudio (audio.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadZs` | 84 | Zombi səs yazılarını açır | initAudio (audio.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadSn` | 87 | CC0 səs yazılarını açır (zəif telefonda uzun fonlar 22 kHz) | initAudio (audio.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `callHelp` | 89 | Oyunçu yıxılanda kömək çağırışı | G.hurt (game.js:265) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `helpOff` | 90 | Kömək çağırışını söndürür | callHelp (audio.js:89); G.revive (game.js:267); clearWorld (game.js:355) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updSiren` | 94 | Ambulans sireninin məsafəyə görə səviyyəsi | zoneFx (game.js:459) | Hərdən (~0,2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `listener` | 103 | Dinləyicini kameraya bağlayır | zoneFx (game.js:459) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/bench.js` — Performans testi (22)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `bnMem` | 5 | RAM, CPU, GPU, temperatur göstəricilərini oxuyur | bnStart (bench.js:8); bnNext (bench.js:10); bnPre (bench.js:16); bnClose (bench.js:27) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnLock` | 7 | Test vaxtı localStorage yazısını bağlayır | bnStart (bench.js:8); bnEnd (bench.js:30) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnLock › P_.removeItem` | 7 | Test vaxtı boş əvəzləyici | bnLock (bench.js:7) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnStart` | 8 | 5 dəqiqəlik performans testini başladır | bnBoot (bench.js:37) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnNext` | 9 | Testin növbəti səhnəsinə keçir | bnStart (bench.js:8); bnPre (bench.js:13) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnPut` | 11 | Oyunçunu test nöqtəsinə qoyur | bnNext (bench.js:10) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnPre` | 13 | Hər kadrda ölçü yazır və donmanın səbəbini qeyd edir | frame (game.js:473) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnBot` | 18 | Testdə oyunçunu idarə edən bot | bnPre (bench.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnQ` | 26 | Faiz dilimi (percentile) | bnClose (bench.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnA` | 26 | Ədədi orta | bnClose (bench.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnMax` | 26 | Massivdə ən böyük qiymət | bnClose (bench.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnClose` | 27 | Səhnənin statistikasını bağlayır | bnNext (bench.js:9) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnEnd` | 29 | Testi bitirir, hesabatı saxlayır, səhifəni yenidən yükləyir | bnNext (bench.js:9) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnV` | 31 | Boş qiymət üçün tire | bnText (bench.js:33) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnText` | 32 | Hesabatın mətnini düzəldir | bnEnd (bench.js:30); bnShow (bench.js:35) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnShow` | 35 | Son hesabatı ekranda göstərir | bnBoot (bench.js:37) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `statDev` | 36 | Parametrlərdə cihaz məlumatını yazır | settInfo (meta.js:95) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnBoot` | 37 | Test düymələrini qurur, Test Lab ssenarisini yoxlayır | boot (game.js:497) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bnBoot › $().onclick` | 38 | Hesabat pəncərəsinin düyməsi (bağla / kopyala) | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bnBoot › $().onclick` | 38 | Hesabat pəncərəsinin düyməsi (bağla / kopyala) | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `$().onclick › ok` | 38 | "Kopyalandı" yazısı | old (bench.js:38); $().onclick (bench.js:38) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `$().onclick › old` | 38 | Köhnə brauzerdə mətn kopyalama | $().onclick (bench.js:38) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/cars.js` — Dayanmış avtomobillər (26)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `crackTex` | 4 | Çatlamış şüşə teksturası çəkir | carMats (cars.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `crackTex › R` | 4 | Təkrarlanan təsadüfi ədəd (LCG) | crackTex (cars.js:4) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carMats` | 7 | Avtomobil materialları | buildMaterials (world.js:107) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cge` | 11 | Həndəsəni açara görə keşləyir | carTyre (cars.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carTyre` | 12 | Təkər həndəsəsi | tyreG (world.js:232) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uazGeo` | 17 | UAZ/ambulans/model həndəsəsini açıb keşləyir | uaz (cars.js:27); mdl (cars.js:46); amb (cars.js:63); buildVehicles (vehicles.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uazGeo › B` | 17 | Base64 → tipli massiv | uazGeo (cars.js:17) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uazMat` | 19 | UAZ materialı (rəngə görə keşlənir) | uaz (cars.js:27) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uazMat › m.onBeforeCompile` | 21 | UAZ boyası, çirk və yaşlanma şeyder əlavəsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `uazMat › m.customProgramCacheKey` | 26 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `uaz` | 27 | UAZ-ı 2 detal səviyyəsi ilə yerləşdirir | auto (cars.js:51); buildWorld (world.js:319) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mdlD` | 34 | Avtomobil modelinin verilənini açır | uazGeo (cars.js:17); mdl (cars.js:45) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `hasM` | 34 | Model bu yığımda varmı | auto (cars.js:51); police (cars.js:52); buildUI (game.js:426) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mdlMat` | 35 | Avtomobil materialı (rəng, yanmış variant) | mdl (cars.js:45); buildVehicles (vehicles.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mdlMat › m.onBeforeCompile` | 36 | Avtomobil boyası şeyder əlavəsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,4×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mdlMat › m.customProgramCacheKey` | 44 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,4×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mdl` | 45 | Avtomobil modelini 2 detal səviyyəsi ilə yerləşdirir | auto (cars.js:51); zaz (cars.js:52) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `auto` | 51 | Model yoxdursa ehtiyat modellə avtomobil qoyur | rusty (cars.js:52); police (cars.js:52); buildCity (city.js:67); icBuild (icheri.js:171); +3 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `zaz` | 52 | ZAZ yerləşdirir | buildCity (city.js:67); buildWorld (world.js:318) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rusty` | 52 | Paslı avtomobil yerləşdirir | buildWorld (world.js:318) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `police` | 52 | Polis avtomobili yerləşdirir | buildWorld (world.js:320) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ambMat` | 55 | Ambulans materialı | amb (cars.js:66) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ambMat › m.onBeforeCompile` | 56 | Sirena işığının yanıb-sönməsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ambMat › m.customProgramCacheKey` | 62 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `amb` | 63 | Ambulans yerləşdirir | buildWorld (world.js:319) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uazLod` | 68 | Avtomobillərin yaxın/uzaq detal səviyyəsini və görünməsini seçir | cullChunks (game.js:455) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/chars.js` — Personaj modelləri (8)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `b64buf` | 2 | Base64 → ArrayBuffer | loadZs (audio.js:84); loadSn (audio.js:87); loadChar (chars.js:21); bagMesh (forma.js:9); +6 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadTex` | 3 | Personaj teksturasını açır | loadChar (chars.js:28); bagMesh (forma.js:10); treeBuild (tree.js:15) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitHands` | 6 | Əl sümüklərini silah tutuşuna uyğunlaşdırır | loadChar (chars.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitHands › V` | 6 | Massiv → Vector3 | fitHands (chars.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadChar` | 20 | Personaj verilənini (skinned mesh, LOD, tekstura) açır | boot (game.js:492) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadChar › take` | 21 | İkilik blokdan növbəti massivi götürür | loadChar (chars.js:22) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadChar › mk` | 26 | İndeks siyahısından həndəsə yaradır | loadChar (chars.js:31) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `makeChar` | 33 | Skelet və SkinnedMesh nüsxəsi yaradır | Rig.constructor (actors.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/cihaz.js` — Cihaz parametrləri, xəta jurnalı (16)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `qxOver` | 5 | "Çox aşağı / Ən aşağı" pilləsinin əlavə yüngülləşdirmələri | applyQ (game.js:152) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `adFl` | 8 | İstilik, enerji qənaəti və pillədən aşağı hədd seçir | pwUpd (cihaz.js:11); adReset (perf.js:30); thUpd (tune.js:75) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `pwUpd` | 11 | Enerji qənaəti rejimini yoxlayır | cihazUI (cihaz.js:36); thUpd (tune.js:75) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `hzNeed` | 14 | FPS həddinə uyğun ekran tezliyini tapır | hzUpd (cihaz.js:15) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `hzNeed › ok` | 14 | Tezlik həddə tam bölünürmü | hzNeed (cihaz.js:14) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `hzUpd` | 15 | Android-ə ekran tezliyi sifarişi | buildUI (game.js:426); thUpd (tune.js:75) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `hzOpts` | 17 | FPS həddi seçimlərini ekranın imkanına görə qurur | buildUI (game.js:426) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `jlog` | 20 | Xəta jurnalına yazır (yalnız telefonda) | modul səviyyəsi (cihaz.js:22); jlBoot (cihaz.js:25); window.__trim (cihaz.js:28); frame (game.js:473); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `jlText` | 21 | Jurnalın mətni | bnText (bench.js:34); jlShow (cihaz.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `jlBoot` | 25 | Əvvəlki açılışdakı bağlanma səbəbini jurnala köçürür | boot (game.js:490) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `jlShow` | 26 | Xəta jurnalını göstərir | cihazUI (cihaz.js:38) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `window.__trim` | 28 | Android yaddaş xəbərdarlığında keşləri boşaldır | Java: MainActivity (evaluateJavascript) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `qCust` | 30 | Fərdi qrafika parametri varmı | dr (game.js:416) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `txHalf` | 32 | Teksturaların yarıya endirilməsi lazımdırmı | warmTex (perf.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bmRedo` | 34 | Telefonun gücünü yenidən ölçməyi planlayır | cihazUI (cihaz.js:38) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `cihazUI` | 35 | Cihaz və performans parametrlərinin düymələri | buildUI (game.js:426) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/city.js` — Yeni şəhər və metro (26)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `pkHas` | 6 | Model paketi bu yığımda varmı | arsInit (arsenal.js:33); arsTables (arsenal.js:54); buildCity (city.js:24); put (city.js:43); +8 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `pkGeo` | 8 | Paketdən həndəsəni açır və yerinə hopdurur | arsGun (arsenal.js:36); cPut (city.js:13); buildFlora (props.js:24); g (qumbara.js:15); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `pkGeo › B` | 8 | Base64 → tipli massiv | pkGeo (city.js:8) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cMat` | 12 | Şəhər materialı (keşlənir) | buildCity (city.js:37); cs (city.js:43); buildMetro (city.js:80); kitRoom (tower.js:83); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cPut` | 13 | Paket modelini səhnəyə qoyur | buildCity (city.js:37); cs (city.js:43); buildMetro (city.js:80) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `meshCol` | 15 | Görünən həndəsədən toqquşma qutuları çıxarır | buildCity (city.js:64) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `meshCol › key` | 15 | Şəbəkə xanasının açarı | meshCol (city.js:16); row (city.js:17); col (city.js:17) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `meshCol › row` | 17 | Sətir tam doludurmu | meshCol (city.js:18) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `meshCol › col` | 17 | Sütun tam doludurmu | meshCol (city.js:18) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `inPlaza` | 20 | Nöqtə ticarət mərkəzi meydanındadırmı | inCity (city.js:20); cityEv (game.js:317); carOk (vehicles.js:22) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `inWest` | 20 | Nöqtə yeni şəhərin qərb hissəsindədirmi | inCity (city.js:20); cityEv (game.js:316) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `inCity` | 20 | Nöqtə yeni şəhərdədirmi | navSeal (world.js:209); inBounds (world.js:215) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `inMet` | 21 | Nöqtə metrodadırmı | metY (city.js:22); navSeal (world.js:209) | Hə (41×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `metY` | 22 | Metroda döşəmə hündürlüyü | groundY (world.js:164) | Hə (41×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `buildCity` | 24 | Yeni şəhər ərazisini qurur | buildWorld (world.js:357) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › T` | 24 | Çevirmə matrisi köməkçisi | buildCity (city.js:37); put (city.js:43) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › it` | 25 | Əşya əlavə edir | buildCity (city.js:73) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › cw` | 31 | Beton hasar parçası | buildCity (city.js:32) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › cs` | 43 | Dəst binasının bir hissəsi | put (city.js:43); buildCity (city.js:45) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › put` | 43 | Binanı hissələri və toqquşması ilə qoyur | buildCity (city.js:44) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › c` | 47 | Kəsim şərti (kənar hissələr atılır) | buildCity (city.js:47) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildCity › isl` | 55 | Yol ayırıcı yaşıllıq adacığı | buildCity (city.js:56) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `metOpen` | 78 | Metro modelində girişi bağlayan üçbucaqları atır | buildMetro (city.js:80) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMetro` | 79 | Metro stansiyasını qurur | buildCity (city.js:63) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMetro › f` | 81 | Döşəmə hissələri | buildMetro (city.js:81) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `buildMetro › fl` | 90 | Kafel döşəmə zolağı | buildMetro (city.js:90) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/compat.js` — Köhnə WebView uyğunluğu (29)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `def` | 3 | Metod yoxdursa əlavə edir (polyfill) | modul səviyyəsi (compat.js:6) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `at` | 5 | Array/String at() əvəzləyicisi | modul səviyyəsi (compat.js:6) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.FinalizationRegistry` | 18 | Köhnə WebView üçün boş əvəzləyici | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `FinalizationRegistry.prototype.register` | 18 | Boş əvəzləyici | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `FinalizationRegistry.prototype.unregister` | 18 | Boş əvəzləyici | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.WeakRef` | 19 | WeakRef əvəzləyicisi | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `WeakRef.prototype.deref` | 19 | WeakRef əvəzləyicisinin oxunması | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.AbortController` | 20 | AbortController əvəzləyicisi | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.AbortController › this.signal.addEventListener` | 20 | Boş əvəzləyici | modul səviyyəsi (compat.js:17) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.AbortController › this.signal.removeEventListener` | 20 | Boş əvəzləyici | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `AbortController.prototype.abort` | 20 | Ləğv bayrağını qoyur | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `HTMLCanvasElement.prototype.getContext` | 23 | WebGL2 kontekstini açanda sRGB düzəlişini qoşur | modul səviyyəsi (compat.js:23) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `fixSRGB` | 24 | Köhnə WebView-da sRGB mipmap xətasını aşır | HTMLCanvasElement.prototype.getContext (compat.js:23) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `fixSRGB › g.texStorage2D` | 28 | Köhnə Chrome-da sRGB tekstura yaddaşı düzəlişi | fixSRGB (compat.js:25) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `fixSRGB › g.texSubImage2D` | 29 | sRGB tekstura ötürülməsi düzəlişi | fixSRGB (compat.js:25) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `fixSRGB › g.texStorage3D` | 31 | sRGB massiv teksturası düzəlişi | fixSRGB (compat.js:26) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `sup` | 33 | CSS xüsusiyyəti dəstəklənirmi | modul səviyyəsi (compat.js:34) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `sel` | 33 | CSS seçicisi dəstəklənirmi | modul səviyyəsi (compat.js:34); selr (compat.js:62) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `end` | 41 | Bağlanan mötərizəni tapır | math (compat.js:49); is (compat.js:59) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `split` | 42 | CSS mətnini ayırıcıya görə bölür | math (compat.js:51); decl (compat.js:53); is (compat.js:59); selr (compat.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `num` | 44 | CSS vahidlərini (vmin, env) piksellə əvəz edir | math (compat.js:49); run (compat.js:74) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `math` | 49 | clamp/min/max ifadəsini hesablayır | decl (compat.js:54) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `decl` | 53 | CSS elanlarını köhnə sintaksisə çevirir | proc (compat.js:68) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `is` | 59 | :is()/:where() seçicisini açır | selr (compat.js:62) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `selr` | 62 | Seçici siyahısını çevirir | proc (compat.js:69) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `gap` | 63 | flex gap-ı margin ilə əvəz edir | proc (compat.js:69) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `proc` | 66 | Bütün CSS-i köhnə WebView üçün çevirir | run (compat.js:74); W.CMP.css (compat.js:76) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `run` | 74 | Ölçü dəyişəndə CSS-i yenidən çevirir | modul səviyyəsi (compat.js:75) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |
| `W.CMP.css` | 76 | Çevrilmiş CSS mətni (sınaq üçün) | kitabxana kodu (yalnız köhnə WebView) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız köhnə WebView/Chrome |

### `src/data.js` — Gömülü məlumatın açılması (11)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `b64u` | 4 | Base64 → bayt massivi | dbuf (data.js:24); b64 (light.js:14) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `inflate` | 5 | Deflate sıxılmasını açır (xüsusi JS dekoder) | dbuf (data.js:24) | Yox (əsasən yükləmədə) | 🔴 Yükləmədə: JS-də açma, əsas axında | ✅ Aktiv |
| `inflate › bits` | 7 | Axından n bit oxuyur | inflate (data.js:11) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `inflate › mk` | 9 | Huffman cədvəli qurur | inflate (data.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `inflate › sym` | 10 | Növbəti Huffman simvolunu oxuyur | inflate (data.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `imReady` | 18 | Şəklin açılmasını gözləyir (eyni vaxtda ən çox 6) | loadTex (chars.js:3); lmPixels (light.js:15); loadPhotos (world.js:70) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `imReady › im.onerror` | 18 | Şəkil oxunmayanda xəta verir | DOM: şəkil xətası | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `dEl` | 20 | Gömülü data elementini tapır | dbuf (data.js:24); djson (data.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `b85u` | 23 | Base85 → baytlar | dbuf (data.js:24) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `dbuf` | 24 | Gömülü bloku bayt kimi verir və DOM-dan silir | loadHelp (audio.js:82); djson (data.js:25); loadGLB (viewmodel.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `djson` | 25 | Gömülü bloku JSON kimi verir və DOM-dan silir | uazGeo (cars.js:17); mdlD (cars.js:34); pkGeo (city.js:8); buildMetro (city.js:80); +5 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/details.js` — Xırda detallar (33)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `grafAtlas` | 5 | Divar yazıları atlasını çəkir | detailMats (details.js:45) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `grafAtlas › R` | 6 | Təkrarlanan təsadüfi ədəd (LCG) | grafAtlas (details.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `grafAtlas › cell` | 6 | Atlasın bir xanasını çəkir | grafAtlas (details.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `roomMat` | 25 | Arxasında otaq görünən pəncərə materialı (interior mapping) | detailMats (details.js:46) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `roomMat › m.onBeforeCompile` | 26 | Otaq şüa kəsişməsi şeyder əlavəsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `roomMat › m.customProgramCacheKey` | 40 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `windowRoom` | 42 | İşıqlı pəncərə əlavə edir | facade (world.js:251) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ROOMG` | 43 | Pəncərə müstəvisi (keşlənir) | windowRoom (details.js:42) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `detailMats` | 44 | Detal materialları | buildDetails (details.js:73) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `graf` | 50 | Divar yazısı çıxartması | buildDetails (details.js:75) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `wire` | 51 | Nöqtələr üzrə naqil | buildDetails (details.js:97); lights4 (market.js:80); ac (market.js:103); bulb (market.js:104); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `sag` | 52 | Sallanan naqilin nöqtələri | buildDetails (details.js:97); tape (details.js:104) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `SHG` | 53 | Şüşə qırığı həndəsələri (keşlənir) | shards (details.js:54) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `shards` | 54 | Yerə şüşə qırıqları səpir | buildDetails (details.js:88); buildAptek (tower.js:182) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `BTG` | 55 | Butulka həndəsəsi (keşlənir) | debris (details.js:59) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `CLG` | 56 | Parça/bez həndəsəsi (keşlənir) | debris (details.js:61) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `debris` | 57 | Yerə xırda zibil səpir | buildDetails (details.js:90) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `leaves` | 65 | Yerə yarpaq səpir | buildDetails (details.js:91) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LFG` | 66 | Yarpaq həndəsəsi (keşlənir) | leaves (details.js:65) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tyre` | 67 | Yerə təkər qoyur | buildDetails (details.js:93) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `trolley` | 68 | Market arabası | buildDetails (details.js:94) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `trolley › at` | 68 | Arabanın bir hissəsi | trolley (details.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `manhole` | 71 | Quyu qapağı | buildDetails (details.js:92) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `pipeRun` | 72 | Divar borusu | buildDetails (details.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails` | 73 | Bütün xırda detalları xəritəyə düzür | buildWorld (world.js:377) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › post` | 85 | Divar elanı | buildDetails (details.js:86) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › bench` | 102 | Skamya | buildDetails (details.js:103) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › post2` | 104 | Lent dirəyi | buildDetails (details.js:105) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › tape` | 104 | Xəbərdarlıq lenti | buildDetails (details.js:105) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › bed` | 107 | Xəstəxana çarpayısı | buildDetails (details.js:108) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bed › at` | 107 | Çarpayının bir hissəsi | bed (details.js:107) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › iv` | 109 | Damcı dayağı | buildDetails (details.js:109) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildDetails › mbox` | 110 | Tibbi qutu | buildDetails (details.js:110) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/direnis.js` — Təkmilləşdirmə, boss, dalğa, gecə/gündüz (48)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `snapNav` | 5 | Ən yaxın keçilə bilən xananı tapır | bnPut (bench.js:11); bnBot (bench.js:19); prBuild (direnis.js:97); mateIn (direnis.js:108); +4 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gearCalc` | 9 | Geyim/çanta/zireh əmsallarını hesablayır | take (direnis.js:17); prBuild (direnis.js:100); uniReset (forma.js:23); $().onclick (forma.js:43); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `itemMesh` | 13 | Əvvəlki itemMesh-i bükür: zireh, hissə və s. əşyaların modeli | modul səviyyəsi (direnis.js:13); itemPut (game.js:173) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `itemMesh › a` | 13 | Əşyaya hissə əlavə edir | itemMesh (direnis.js:14) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `take` | 17 | Əvvəlki take-i bükür: zireh, silah hissəsi və yeni əşyalar | modul səviyyəsi (direnis.js:17); interactables (game.js:308); tick (game.js:482) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `skinSet` | 20 | Formanın rəng variantını tətbiq edir | take (direnis.js:17); prBuild (direnis.js:100); $().onclick (forma.js:43); LACT.lsui (lobby.js:120) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `G.hurt` | 22 | Əvvəlki G.hurt-u bükür: geyim, zireh və gecə əmsalı | updZ (actors.js:54); modul səviyyəsi (direnis.js:22); bossWave (direnis.js:57); bossUpd (direnis.js:63); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upSave` | 26 | Təkmilləşdirmələri saxlayır | upPart (direnis.js:27); e.onclick (direnis.js:40); waveUpd (direnis.js:91); metaKill (direnis.js:105); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upAble` | 26 | Silah təkmilləşdirilə bilərmi | upList (direnis.js:38); upOpen (direnis.js:42); prBuild (direnis.js:100); lobWeap (lobby.js:106) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `upCan` | 26 | Bu hissə bu silaha uyğundurmu | upVis (direnis.js:32); upDraw (direnis.js:40) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upPart` | 27 | Silah hissəsi əlavə edir | take (direnis.js:17); metaKill (direnis.js:105) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upApply` | 28 | Təkmilləşdirməni silah göstəricilərinə tətbiq edir | e.onclick (direnis.js:40); prBuild (direnis.js:100) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `upVis` | 30 | Səsboğan və optikanı silahda göstərir | upApply (direnis.js:28); vmGun (direnis.js:37) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `upVis › add` | 30 | Silaha hissə əlavə edir | upVis (direnis.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vmGun` | 37 | Əvvəlki vmGun-u bükür: təkmilləşdirmə hissələri ilə | modul səviyyəsi (direnis.js:37); warmExtra (tune.js:48); buildVM (weapons.js:83); updVM (weapons.js:117) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `upList` | 38 | Təkmilləşdirilə bilən silahların siyahısı | upDraw (direnis.js:39); upStep (direnis.js:43) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upDraw` | 39 | Təkmilləşdirmə ekranını çəkir | e.onclick (direnis.js:40); upOpen (direnis.js:42); upStep (direnis.js:43); LACT.wUp (lobby.js:121) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upDraw › e.onclick` | 40 | Hissəni al və quraşdır | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upOpen` | 42 | Təkmilləşdirmə ekranını açır | $().onclick (forma.js:43); act.upg (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `upStep` | 43 | Növbəti/əvvəlki silah | act.upl (game.js:412); act.upr (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `dayUpd` | 46 | Oyun saatı: gecə/gündüz və ona bağlı əmsallar | startAt (direnis.js:102); prUpd (direnis.js:109); startAt (endless.js:72) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `bossSpawn` | 52 | Bossu (Qəssab) çıxarır | bossUpd (direnis.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `recycle` | 54 | Əvvəlki recycle-ı bükür: boss materialı və vəziyyəti | spawnZ (actors.js:28); updZ (actors.js:42); modul səviyyəsi (direnis.js:54); stayScene (direnis.js:73); +8 yer | Hərdən (~0,28×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bossOn` | 55 | Boss döyüşü gedirmi | waveUpd (direnis.js:89); STG[4].o (direnis.js:92); STG[4].w (direnis.js:92); updMission (game.js:324); +2 yer | Hərdən (~0,2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bossWave` | 56 | Bossun yerə zərbə dalğası | bossUpd (direnis.js:59) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rockThrow` | 58 | Boss daş atır | bossUpd (direnis.js:64) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bossUpd` | 59 | Boss AI-ı: daşlar, zərbə, qaçış hücumu | prUpd (direnis.js:109) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `bossUpd › go` | 65 | Bossun xüsusi hücumunu başladır | bossUpd (direnis.js:65) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `stayScene` | 72 | Final səhnəsi: komanda qalır | updMission (game.js:327) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `stayUpd` | 74 | Final səhnəsini yeniləyir | updCine (game.js:352) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `winNext` | 76 | Qələbədən sonra sığınacaq hissəsinə yazı hazırlayır | updCine (game.js:352) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shRestart` | 77 | Sığınacaq hissəsini başdan başladır | act.restart (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shWin` | 78 | Əvvəlki shWin-i bükür: final mətni | modul səviyyəsi (direnis.js:78); restStage (shelter.js:135) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `waveStart` | 83 | Dalğa rejimini başladır | act.restart (game.js:412); act.ck (game.js:412); act.wave (game.js:412); lobStart (lobby.js:112) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `wavePrep` | 84 | Dalğa rejiminin ilkin hazırlığı | startAt (direnis.js:102) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `baseHit` | 85 | Radio bazasına zərər | G.hurt (direnis.js:22); waveUpd (direnis.js:86) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `waveUpd` | 86 | Dalğa rejiminin gedişi | prUpd (direnis.js:109) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[4].o` | 92 | 4-cü mərhələnin tapşırıq mətni (boss/dalğa ilə genişləndirilmiş) | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[4].w` | 92 | 4-cü mərhələnin hədəf nöqtəsi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `waveBtn` | 93 | Menyuda dalğa rekordunu yazır | toMenu (direnis.js:104) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `prBuild` | 97 | Əlavə əşyaları (zireh, hissə) xəritəyə qoyur | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `checkpoint` | 101 | Əvvəlki checkpoint-i bükür: saat, zireh, boss yazılır | winNext (direnis.js:76); modul səviyyəsi (direnis.js:101); enDone (endless.js:52); modul səviyyəsi (endless.js:69); +9 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `startAt` | 102 | Əvvəlki startAt-ı bükür: dalğa/boss vəziyyətini sıfırlayır | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toMenu` | 104 | Əvvəlki toMenu-nu bükür: dalğa/boss bağlanır | modul səviyyəsi (demo.js:19); modul səviyyəsi (direnis.js:104); modul səviyyəsi (endless.js:73); buildUI (game.js:412); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `metaKill` | 105 | Əvvəlki metaKill-i bükür: silah hissəsi mükafatı | modul səviyyəsi (direnis.js:105); modul səviyyəsi (endless.js:76); G.onKill (game.js:274) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `fillStats` | 106 | Əvvəlki fillStats-ı bükür: dalğa nəticəsi | modul səviyyəsi (direnis.js:106); modul səviyyəsi (endless.js:79); G.over (game.js:275); updCine (game.js:352); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mateIn` | 108 | Mənzilə girə bilməyən yoldaşı içəri keçirir | prUpd (direnis.js:109) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `prUpd` | 109 | Hər kadr: gün dövrü, boss, dalğa, zireh göstəricisi | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |

### `src/endless.js` — Sonsuz rejim (60)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `enL` | 9 | Xəritəyə görə nöqtə siyahısı | enNew (endless.js:47); enPlace (endless.js:49) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enK` | 12 | Günə görə çətinlik əmsalı | enHorde (endless.js:22); enUpd (endless.js:62); director.upd (endless.js:77) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enF` | 12 | Sonsuz rejimin yol sahəsi (tənbəl yaradılır) | enPlace (endless.js:49) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enSay` | 19 | Radio replikası | enSayMod (endless.js:19); ENT.int (endless.js:40); enNew (endless.js:47); enDone (endless.js:50); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enSayMod` | 19 | Günün xüsusiyyətini radio ilə deyir | enDay (endless.js:57); startAt (endless.js:72) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enPt` | 20 | Siyahı nöqtəsini keçilə bilən yerə oturdur | ENT.pos (endless.js:39); enPlace (endless.js:49) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enD` | 21 | İki nöqtə arasında məsafə (mərtəbə fərqi ilə) | ENT.w (endless.js:33); ENT.upd (endless.js:37); enPlace (endless.js:49); enUpd (endless.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enHorde` | 22 | Zombi axını sifariş edir | ENT.arr (endless.js:30); ENT.int (endless.js:34); ENT.upd (endless.js:37) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enBox` | 24 | Tapşırıq qutusunu yaradır və ya keşdən verir | enShow (endless.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enHide` | 25 | Bütün tapşırıq qutularını gizlədir | enDone (endless.js:50); startAt (endless.js:70); toMenu (endless.js:73) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enShow` | 26 | Qutunu nöqtədə göstərir | ENT.pos (endless.js:32) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.t` | 29 | Tapşırığın mətni | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:28); recycle (actors.js:32); huntZ (actors.js:35); +111 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.go` | 30 | Tapşırığın başlanğıc hesabı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enNew (endless.js:47); restStage (shelter.js:128) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.arr` | 30 | Yerə çatanda baş verən hadisə | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); ENT.t (endless.js:29); ENT.upd (endless.js:30); enUpd (endless.js:60); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.upd` | 30 | Tapşırığın hər kadr yoxlanışı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.t` | 31 | Tapşırığın mətni | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:28); recycle (actors.js:32); huntZ (actors.js:35); +111 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.go` | 32 | Tapşırığın başlanğıc hesabı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enNew (endless.js:47); restStage (shelter.js:128) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.pos` | 32 | Tapşırıq əşyalarını yerləşdirir | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); director.spawn (game.js:281) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.arr` | 33 | Yerə çatanda baş verən hadisə | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); ENT.t (endless.js:29); ENT.upd (endless.js:30); enUpd (endless.js:60); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.w` | 33 | Tapşırığın hədəf nöqtəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); +92 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.int` | 34 | Tapşırığın qarşılıqlı əlaqəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); interactables (endless.js:75); tick (game.js:480) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.upd` | 34 | Tapşırığın hər kadr yoxlanışı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.t` | 35 | Tapşırığın mətni | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:28); recycle (actors.js:32); huntZ (actors.js:35); +111 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.go` | 36 | Tapşırığın başlanğıc hesabı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enNew (endless.js:47); restStage (shelter.js:128) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.pos` | 36 | Tapşırıq əşyalarını yerləşdirir | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); director.spawn (game.js:281) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.int` | 36 | Tapşırığın qarşılıqlı əlaqəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); interactables (endless.js:75); tick (game.js:480) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.upd` | 37 | Tapşırığın hər kadr yoxlanışı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.t` | 38 | Tapşırığın mətni | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:28); recycle (actors.js:32); huntZ (actors.js:35); +111 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.go` | 39 | Tapşırığın başlanğıc hesabı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enNew (endless.js:47); restStage (shelter.js:128) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.pos` | 39 | Tapşırıq əşyalarını yerləşdirir | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); director.spawn (game.js:281) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.w` | 40 | Tapşırığın hədəf nöqtəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); +92 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.int` | 40 | Tapşırığın qarşılıqlı əlaqəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); interactables (endless.js:75); tick (game.js:480) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.upd` | 41 | Tapşırığın hər kadr yoxlanışı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.t` | 42 | Tapşırığın mətni | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:28); recycle (actors.js:32); huntZ (actors.js:35); +111 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.go` | 42 | Tapşırığın başlanğıc hesabı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enNew (endless.js:47); restStage (shelter.js:128) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.w` | 42 | Tapşırığın hədəf nöqtəsi | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); +92 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ENT.upd` | 42 | Tapşırığın hər kadr yoxlanışı | endless.js: enUpd/enNew (ad üzrə `ENT[k]`); enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enSee` | 43 | Oyunçu nöqtəyə baxır və yaxındadırmı | ENT.int (endless.js:34) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enNew` | 46 | Yeni tapşırıq seçir | enUpd (endless.js:58) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enPlace` | 49 | Tapşırığın yerini dəqiqləşdirir | enNew (endless.js:47); enUpd (endless.js:59) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enDone` | 50 | Tapşırığı bitirir, mükafat verir | enUpd (endless.js:61) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enSup` | 53 | Sursat payı verir | enDone (endless.js:51); enDay (endless.js:55) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enMod` | 54 | Günün xüsusiyyətini seçir | enDay (endless.js:55); startAt (endless.js:70) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enDay` | 55 | Yeni gün başlayır | enDone (endless.js:52) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enUpd` | 58 | Sonsuz rejimin hər kadr gedişi | updMission (endless.js:74) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[5].o` | 63 | Sonsuz rejimin tapşırıq mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[5].w` | 64 | Sonsuz rejimin hədəf nöqtəsi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enSave` | 66 | Sonsuz rejim yazısını oxuyur | enStart (endless.js:67); enBtn (endless.js:68); lobDraw (lobby.js:89); lobStart (lobby.js:112); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enStart` | 67 | Sonsuz rejimi başladır və ya davam etdirir | act.endl (game.js:412); lobEnd (lobby.js:113) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enBtn` | 68 | Menyuda gün/rekord yazısı | toMenu (endless.js:73); menuInfo (endless.js:81) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `checkpoint` | 69 | Əvvəlki checkpoint-i bükür: gün və tapşırıq sayı | winNext (direnis.js:76); modul səviyyəsi (direnis.js:101); enDone (endless.js:52); modul səviyyəsi (endless.js:69); +9 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `startAt` | 70 | Əvvəlki startAt-ı bükür: sonsuz rejim vəziyyəti | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toMenu` | 73 | Əvvəlki toMenu-nu bükür: sonsuz rejim bağlanır | modul səviyyəsi (demo.js:19); modul səviyyəsi (direnis.js:104); modul səviyyəsi (endless.js:73); buildUI (game.js:412); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updMission` | 74 | Əvvəlki updMission-u bükür: enUpd əlavə olunur | modul səviyyəsi (endless.js:74); tick (game.js:478); modul səviyyəsi (icheri.js:223); modul səviyyəsi (town.js:135) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `interactables` | 75 | Əvvəlki interactables-i bükür: tapşırıq əşyaları | modul səviyyəsi (endless.js:75); tick (game.js:480); modul səviyyəsi (town.js:133) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `metaKill` | 76 | Əvvəlki metaKill-i bükür: tapşırıq sayğacı | modul səviyyəsi (direnis.js:105); modul səviyyəsi (endless.js:76); G.onKill (game.js:274) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `director.upd` | 77 | Əvvəlki director.upd-u bükür: günə görə zombi həddi | enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `G.hurt` | 78 | Əvvəlki G.hurt-u bükür: günə görə zərər artımı | updZ (actors.js:54); modul səviyyəsi (direnis.js:22); bossWave (direnis.js:57); bossUpd (direnis.js:63); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fillStats` | 79 | Əvvəlki fillStats-ı bükür: gün nəticəsi | modul səviyyəsi (direnis.js:106); modul səviyyəsi (endless.js:79); G.over (game.js:275); updCine (game.js:352); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `menuInfo` | 81 | Əvvəlki menuInfo-nu bükür: gün yazısı | modul səviyyəsi (endless.js:81); toMenu (game.js:398); modul səviyyəsi (lobby.js:85) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/forma.js` — Forma və çanta (19)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `uniBuild` | 5 | Hərbi forma bədənini və otaqdakı geyimi qurur | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagMesh` | 9 | Çanta modelini açır (keşlənir) | bagOn (forma.js:13) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagMesh › t` | 9 | İkilik blokdan növbəti massivi götürür | bagMesh (forma.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagOn` | 13 | Çantanı kürəyə bağlayır | uniBuild (forma.js:5); bagsBuild (forma.js:16) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagsBuild` | 16 | Qəhrəman və yoldaşlara çanta verir | uniBuild (forma.js:5) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagHide` | 17 | Çantanı gizlədir/göstərir | seatPose (tps.js:33); seatOff (tps.js:36) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `gunIcon` | 18 | Silah şəklini (ikonu) verir, yoxdursa çəkir | upDraw (direnis.js:39); mk (forma.js:36); LDR.ltec (lobby.js:96) | Yox | 🟢 Keşlənir | ✅ Aktiv |
| `uniSave` | 20 | Geyim vəziyyətini saxlayır | take (direnis.js:17); uniGo (forma.js:30); $().onclick (forma.js:43); LACT.lsui (lobby.js:120) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `uniWear` | 22 | Ana xarakterin bədənini (forma/köhnə geyim) dəyişir | uniReset (forma.js:23); $().onclick (forma.js:43); LACT.lsui (lobby.js:120) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `uniReset` | 23 | Yeni oyunda geyim vəziyyətini sıfırlayır | startAt (game.js:356); toMenu (game.js:398) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updUni` | 24 | Forma səhnəsi: Murad formanı götürür (yoxlama) | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `uniGo` | 25 | Muradın formaya getməsi və götürməsi | updM (actors.js:124) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagOwn` | 34 | Çanta hissəsi həmişə varmı | mk (forma.js:36); bagDraw (forma.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagShow` | 35 | Çanta ekranında canlı qəhrəmanı göstərir | show (game.js:389); modul səviyyəsi (lobby.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagDraw` | 36 | Çanta ekranının düymələrini çəkir | bagShow (forma.js:35); bagInit (forma.js:43); $().onclick (forma.js:43) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagDraw › mk` | 36 | Bir əşya düyməsi yaradır | bagDraw (forma.js:37) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagCam` | 40 | Çanta ekranının kamerası | tick (game.js:486) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagInit` | 43 | Çanta ekranının toxunma hadisələri | buildUI (game.js:427) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bagInit › $().onclick` | 43 | Formanı geyin/çıxart düyməsi | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/fx.js` — Effektlər və işıqlar (25)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `PSys.constructor` | 5 | Hissəcik hovuzu (ring buffer) və GPU buferləri | lodVar (lod.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `PSys.add` | 7 | Hissəcik əlavə edir (ən köhnəsinin yerinə) | mk (actors.js:25); buildMates (actors.js:113); buildHero (actors.js:116); shPos (actors.js:160); +124 yer | Hə (11×/kadr: döyüş, menyu, parametrlər, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `PSys.upd` | 8 | Bütün hissəcikləri CPU-da yeniləyir, buferi GPU-ya ötürür | enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); tick (game.js:478) | Hə (2×/kadr) | 🟠 Orta: CPU hissəcikləri + bufer ötürülməsi | ✅ Aktiv |
| `initFX` | 9 | Bütün effektləri hazırlayır: qan, od, tüstü, yağış, deşik, işıq hovuzu | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `initFX › FX.blood` | 15 | Qan damcıları | hurtZ (actors.js:93); mateFire (actors.js:153); FX.gore (fx.js:16); shoot (game.js:193); +5 yer | Hərdən (~0,23×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.gore` | 16 | Çoxlu qan və parça | boomZ (gore.js:13) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › FX.impact` | 17 | Güllənin divara dəymə qığılcımı | mateFire (actors.js:153); shoot (game.js:194); meleeHit (game.js:200); fragBoom (qumbara.js:45); +2 yer | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › fr` | 18 | Od hissəciyinin parametrləri | FX.fire (fx.js:19) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.fire` | 19 | Od hissəciyi | updZ (actors.js:43); updFX (fx.js:65); updThrown (game.js:204); updVM (weapons.js:147) | Hə (5,3×/kadr: döyüş, menyu, parametrlər, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.smoke` | 20 | Tüstü hissəciyi | updFX (fx.js:65); updThrown (game.js:205); menuCam (game.js:404); menuCam (lobby.js:72); +1 yer | Hərdən (~0,72×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.gsmoke` | 20 | Lülədən çıxan tüstü | shoot (game.js:191); avFire (vehicles.js:95) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › FX.ember` | 21 | Uçan qığılcım | ashZ (actors.js:86); FX.ash (fx.js:23); updFX (fx.js:65); menuCam (game.js:404); +1 yer | Hərdən (~0,6×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.ash` | 23 | Kül hissəciyi | ashUpd (actors.js:88) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › im` | 26 | Effekt üçün InstancedMesh yaradır | initFX (fx.js:28) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `initFX › FX.hole` | 31 | Güllə dəliyi (70 yerlik dövri hovuz) | FX.impact (fx.js:17) | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.pool` | 32 | Yerdə qan ləkəsi (46 yer) | hurtZ (actors.js:94); boomZ (gore.js:13); updGore (gore.js:63) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.pile` | 33 | Kül topası (24 yer) | ashUpd (actors.js:89) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › FX.beam` | 36 | Enerji şüasını göstərir | shoot (game.js:194) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › FX.beamUpd` | 36 | Enerji şüalarını söndürür | updFX (fx.js:62) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.shell` | 39 | Giliz atır (28 yer) | eject (weapons.js:154) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initFX › FX.tracer` | 41 | İzli güllə (14 yer) | mateFire (actors.js:153); shoot (game.js:194); avFire (vehicles.js:96) | Hərdən (~0,23×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initFX › FX.mflash` | 43 | Lülə alovu işığı | ashZ (actors.js:86); mateFire (actors.js:154); shoot (game.js:191); boomZ (gore.js:13); +2 yer | Hərdən (~0,4×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `under` | 57 | Nöqtə yerin altındadırmı | updLights (fx.js:58) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updLights` | 58 | Lampaların titrəməsi və ən vacib N işığın seçilməsi | tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı; hər 0,22 s siyahı ayırır (GC) | ✅ Aktiv |
| `updFX` | 62 | Hissəcik, giliz, izli güllə, od effektlərinin hər kadr yenilənməsi | tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı–orta | ✅ Aktiv |

### `src/gait.js` — Addım və yaxın döyüş (7)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `gaPh` | 6 | Addım klipinin başlanğıc fazasını tapır | heroLegs (gait.js:7); animM (gait.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `heroLegs` | 7 | Ayaqları motion capture addımı ilə yerə basdırır | animM (actors.js:167) | Hə (1×/kadr: döyüş) | 🟢 Aşağı | ✅ Aktiv |
| `legW` | 12 | Mocap addımının qarışma payı | animM (actors.js:167); animM (gait.js:28) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `melM` | 15 | Yaxın döyüş zərbəsini başladır | melUpd (gait.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `melUpd` | 16 | Yoldaşın yaxın döyüş qərarı və zərbəsi | animM (gait.js:26) | Hə (3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `melPose` | 24 | Yaxın döyüş pozasını qarışdırır | animM (gait.js:26) | Hə (3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `animM` | 26 | Əvvəlki animM-i bükür: mocap addım və yaxın döyüş | updHero (actors.js:118); updM (actors.js:124); stayUpd (direnis.js:74); uniGo (forma.js:32); +6 yer | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |

### `src/game.js` — Əsas oyun, render, UI (200)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `$` | 4 | id ilə DOM elementi | loadHelp (audio.js:82); loadZs (audio.js:84); loadSn (audio.js:87); bnStart (bench.js:8); +125 yer | Hə (16×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `btnSize` | 8 | Ekran düymələrinin ölçüsü | buildUI (game.js:417); r.onclick (meta.js:94) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `saveSet` | 10 | Parametrləri localStorage-a yazır | bmRedo (cihaz.js:34); modul səviyyəsi (game.js:21); camSet (game.js:122); b.onclick (game.js:416); +9 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LSN` | 12 | localStorage-dan ədəd oxuyur/yazır | bnBoot (bench.js:39); qxOver (cihaz.js:5); pwUpd (cihaz.js:11); jlBoot (cihaz.js:25); +9 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gpuRank` | 15 | GPU adından güc səviyyəsi (1 zəif, 2 orta, 3 güclü) | modul səviyyəsi (game.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `autoQ` | 24 | Avtomatik keyfiyyət rejimi | adapt (perf.js:38); curQ (tune.js:3) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `stage` | 27 | Oyun sahəsi elementi | resize (game.js:154) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `msCap` | 31 | GPU-nun dəstəklədiyi MSAA nümunə sayı | msDepth (game.js:99); sizePost (game.js:100); gunIcons (minimap.js:33) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initRender` | 32 | WebGLRenderer, şeyder dəyişiklikləri, səhnə, kamera, ay və fənər işığı | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildSky` | 46 | Göy, üfüq silueti və environment xəritəsi | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildSky › eb` | 49 | Ətraf işığı üçün parlaq qutu | buildSky (game.js:49) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildSky › mn` | 53 | Üfüqdə minarə silueti | buildSky (game.js:53) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildSky › ring.material.onBeforeCompile` | 55 | Üfüq halqasını dumana qarışdırır | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `initPost` | 58 | Bütün post-processing şeyderləri (AO, həcmli işıq, final, linza, ekspozisiya) | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `RH` | 97 | Render hədəfinin hündürlüyü | bagCam (forma.js:41); sizePost (game.js:103); resize (game.js:155); updPlayer (game.js:246); +3 yer | Hə (1,3×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `msDepth` | 99 | MSAA dərinliyinin köçürülməsi işləyirmi (sınaq) | sizePost (game.js:100) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `sizePost` | 100 | Render hədəflərini miqyasa görə yenidən yaradır | resize (game.js:155); adSet (perf.js:31) | Hərdən (~0,03×/kadr) | 🟠 Render hədəflərini yenidən yaradır: çağırılan kadrda sıçrayış | ✅ Aktiv |
| `fs` | 105 | Tam ekran şeyder keçidi | fillStats (direnis.js:106); fillStats (endless.js:79); drawVol (game.js:117); draw (game.js:140) | Hə (5×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `drawReflection` | 106 | Yerin planar əks olunmasını çəkir | draw (game.js:137) | Hə (1×/kadr) | 🔴 Yüksək: səhnəni ikinci dəfə çəkir (Orta və yuxarı) | ✅ Aktiv |
| `drawVol` | 113 | Həcmli işıq keçidi və onun bulanıqlaşdırılması | draw (game.js:141) | Hə (1×/kadr: döyüş) | 🔴 Yüksək: GPU ray-march (Orta və yuxarı) | ✅ Aktiv |
| `BC.on` | 119 | Bodycam linzası aktivdirmi | BC.two (game.js:119); lensK (game.js:120); bodyCam (game.js:127); updVM (weapons.js:130) | Hə (8×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `BC.two` | 119 | Sinə kamerası aktivdirmi | draw (game.js:143); updVM (weapons.js:129) | Hə (2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `lensK` | 120 | Linza əyriliyinin gücü | lensFov (game.js:120); lensPt (game.js:125); draw (game.js:143); HUD.upd (game.js:381); +1 yer | Hə (6×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `lensFov` | 120 | Linzaya uyğun baxış bucağı | updPlayer (game.js:246); carUpd (vehicles.js:70); drawVM (viewmodel.js:131) | Hə (2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `camId` | 121 | Seçilmiş kameranın nömrəsi | camNext (game.js:123); buildUI (game.js:426) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `camSet` | 122 | Kamera görünüşünü dəyişir | camNext (game.js:123); buildUI (game.js:426) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `camNext` | 123 | Növbəti kamera | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lensPt` | 125 | Nöqtənin linzadan sonrakı ekran yeri | HUD.upd (game.js:382) | Hə (1×/kadr: döyüş, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `bodyCam` | 127 | Kameranın addım, dönmə və nəfəs yellənməsi | updPlayer (game.js:245) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `bodyCam › n` | 127 | Hamar küy | bodyCam (game.js:131) | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `draw` | 136 | Bir kadrın bütün render ardıcıllığı | frame (game.js:476); boot (game.js:497); ctWarm (town.js:126); warmDraw (tune.js:72); +1 yer | Hə (1×/kadr) | 🔴 Yüksək: kadrın bütün render xərci buradan keçir | ✅ Aktiv |
| `glitchUpd` | 147 | Kənar glitch effektinin gedişi | draw (game.js:144) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `vmMats` | 151 | 1-ci şəxs silahı üçün ayrıca material düzəlişi | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `vmMats › VM.fix` | 151 | Materialın silah variantını verir (keşlənir) | upVis (direnis.js:30); pickW (game.js:392); vmGun (weapons.js:89) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `VM.fix › m.onBeforeCompile` | 151 | Silaha fənər işığını söndürən şeyder əlavəsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `VM.fix › m.customProgramCacheKey` | 151 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `applyQ` | 152 | Keyfiyyət rejimini bütün sistemlərə tətbiq edir | camSet (game.js:122); startAt (game.js:356); buildUI (game.js:417); st (game.js:425); +4 yer | Yox | 🟠 Çağırılanda sıçrayış: şeyder/hədəf dəyişikliyi | ✅ Aktiv |
| `resize` | 154 | Ekran ölçüsü və render ölçüsü | applyQ (game.js:153); buildUI (game.js:417); boot (game.js:491); adSet (perf.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `boltSnd` | 161 | İldırım səsi | zoneFx (game.js:458) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `gearCalc` | 165 | Boş ilkin funksiya; direnis.js əvəz edir | take (direnis.js:17); prBuild (direnis.js:100); uniReset (forma.js:23); $().onclick (forma.js:43); +1 yer | Yox | Yoxdur | 🔴 İstifadə olunmur: boş ilkin qiymət; direnis.js əvəz edir |
| `ammo0` | 167 | İlkin sursat | resetPlayer (game.js:168); startAt (game.js:356); put (lobby.js:37); rgGo (range.js:24) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `resetPlayer` | 168 | Oyunçunu ilkin vəziyyətə qaytarır | startAt (game.js:356); boot (game.js:496); modul səviyyəsi (qumbara.js:13) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `itemMesh` | 171 | Yerdəki əşyanın modeli | modul səviyyəsi (direnis.js:13); itemPut (game.js:173) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `itemMesh › h` | 171 | Materialın rəngi | itemMesh (game.js:171) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildItems` | 173 | Xəritədəki əşyaları yaradır | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildItems › itemPut` | 173 | Bir əşyanı səhnəyə qoyur | direnis.js, qumbara.js (`itemPut`) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `take` | 176 | Əşyanı götürür | modul səviyyəsi (direnis.js:17); interactables (game.js:308); tick (game.js:482) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `equip` | 183 | Silahı dəyişir | bnNext (bench.js:10); bnBot (bench.js:24); take (game.js:179); cycle (game.js:184); +8 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `cycle` | 184 | Növbəti/əvvəlki silah | buildUI (game.js:423) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `reload` | 185 | Doldurmanı başladır | bnBot (bench.js:24); updWeapon (game.js:262); buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shoot` | 188 | Atəş: şüalar, zərər, geri təpmə, səs, effekt | updWeapon (game.js:262) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `melee` | 198 | Soyuq silahla zərbəni başladır | quickMelee (game.js:226); updQuick (game.js:229); updWeapon (game.js:262) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `meleeHit` | 199 | Zərbənin kimə dəydiyini hesablayır | updWeapon (game.js:255) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `throwMolotov` | 202 | Molotov atır | bnBot (bench.js:25); updWeapon (game.js:260) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updThrown` | 204 | Atılmış molotovun uçuşu və partlaması | tick (game.js:478); modul səviyyəsi (qumbara.js:56) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `crPress` | 209 | Çömbəl düyməsi: çömbəl, uzan, sürüş | press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `proneOn` | 211 | Yerə uzanır | crPress (game.js:209); buildUI (game.js:421) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `moveKeys` | 212 | Basıb saxlama, tullanma və sürüş məntiqi | updPlayer (game.js:237) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `slide` | 215 | Sürüşmə hərəkəti | updPlayer (game.js:238) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vaultAt` | 219 | Qarşıda aşıla bilən maneə varmı | vaultOn (game.js:222); tipUpd (game.js:432) | Hərdən (~0,13×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `vaultOn` | 222 | Maneənin üstündən aşmağı başladır | updPlayer (game.js:239) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vault` | 223 | Aşma hərəkəti | updPlayer (game.js:238) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `quick` | 225 | Silahı müvəqqəti dəyişib əməliyyat edir | quickMelee (game.js:226); quickThrow (game.js:227) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `quickMelee` | 226 | Sürətli yaxın döyüş | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `quickThrow` | 227 | Sürətli qumbara atışı | tkPress (qumbara.js:8) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updQuick` | 228 | Sürətli əməliyyatın gedişi | updWeapon (game.js:254) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updPlayer` | 232 | Oyunçunun hərəkəti, kamerası, toqquşması, addım səsləri | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı–orta | ✅ Aktiv |
| `edgeKeep` | 252 | Oyunçunu keçilə bilən sahədə saxlayır | updPlayer (game.js:240) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `updWeapon` | 254 | Nişan, atəş, doldurma, atma vəziyyəti | updPlayer (game.js:249) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `G.hurt` | 264 | Oyunçuya/yoldaşa zərər | updZ (actors.js:54); modul səviyyəsi (direnis.js:22); bossWave (direnis.js:57); bossUpd (direnis.js:63); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `G.revive` | 267 | Yıxılanı qaldırır | updM (actors.js:137); waveUpd (direnis.js:90); enDay (endless.js:55); interactables (game.js:307); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rayKill` | 270 | Seriya sayğacı (enerji silahı mükafatı) | G.onKill (game.js:274) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rayOn` | 271 | Seriya mükafatını aktiv edir | rayKill (game.js:270); modul səviyyəsi (lobby.js:43) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rayOff` | 272 | Enerji silahını söndürür | updRay (game.js:273); clearWorld (game.js:355) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updRay` | 273 | Seriya və enerji silahının vaxtı | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `G.onKill` | 274 | Zombi öldürüləndə hesab və hadisələr | hurtZ (actors.js:92) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `G.over` | 275 | Məğlubiyyət ekranı | baseHit (direnis.js:85); updPlayer (game.js:236); G.hurt (game.js:265) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `director.horde` | 279 | Zombi axını sifariş edir | updZ (actors.js:53); onKey (game.js:301); interactables (game.js:312); updMission (game.js:320); +2 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `director.pos` | 280 | Görünməyən uyğun çıxış nöqtəsi axtarır | bossUpd (direnis.js:67); enPlace (endless.js:49); director.spawn (game.js:281) | Hərdən (~0,12×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `director.spawn` | 281 | Nöqtədə zombi çıxarır | bossSpawn (direnis.js:52); waveUpd (direnis.js:87); ENT.upd (endless.js:37); enUpd (endless.js:62); +4 yer | Hərdən (~0,12×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `director.upd` | 282 | Rejissor: gərginliyə görə zombi sayı | enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `ambient` | 286 | Sahəyə sakit zombilər səpir | enter (game.js:297); cityEv (game.js:316); toMenu (game.js:398); icAmb (icheri.js:224); +2 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `STG.w` | 290 | Mərhələnin hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG.w` | 291 | Mərhələnin hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Hə (2,3×/kadr: döyüş) | 🟢 Aşağı | ✅ Aktiv |
| `STG.o` | 292 | Mərhələnin tapşırıq mətni | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `STG.w` | 292 | Mərhələnin hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Hə (2,3×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `STG.o` | 293 | Mərhələnin tapşırıq mətni | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG.w` | 293 | Mərhələnin hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG.o` | 294 | Mərhələnin tapşırıq mətni | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG.w` | 294 | Mərhələnin hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enter` | 296 | Mərhələyə giriş hadisələri | interactables (game.js:310); updMission (game.js:320); enterStart (game.js:363); modul səviyyəsi (game.js:365); +2 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `onKey` | 301 | Market açarı götürüləndə siqnal və axın | take (game.js:178) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `openDoor` | 302 | Qapını açır və keçid torunu yenidən qurur | enter (game.js:297); updMission (game.js:321); shEnter (shelter.js:72) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `closeDoors` | 303 | Bütün qapıları bağlayır | startAt (game.js:356); toMenu (game.js:398) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updDoors` | 304 | Qapı açılma animasiyası | tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `interactables` | 305 | Qarşılıqlı əlaqə namizədini seçir | modul səviyyəsi (endless.js:75); tick (game.js:480); modul səviyyəsi (town.js:133) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `interactables › chk` | 305 | Nöqtə yaxındadır və baxılırmı | interactables (game.js:306) | Hə (37×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `cityEv` | 316 | Yeni məhəllələrə ilk giriş hadisələri | updMission (game.js:323); modul səviyyəsi (town.js:20) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updMission` | 319 | Hekayə missiyasının gedişi | modul səviyyəsi (endless.js:74); tick (game.js:478); modul səviyyəsi (icheri.js:223); modul səviyyəsi (town.js:135) | Hə (1×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `buildHeli` | 330 | Təxliyə helikopterini qurur | boot (game.js:493); modul səviyyəsi (town.js:120) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHeli › loft` | 331 | Kəsiklərdən gövdə həndəsəsi | buildHeli (game.js:334) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loft › q` | 331 | Superellips forması | loft (game.js:331) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHeli › uvf` | 332 | Həndəsəyə UV əlavə edir | add (game.js:333) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHeli › add` | 333 | Helikopterə hissə əlavə edir | buildHeli (game.js:334) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `heliCol` | 346 | Helikopterin toqquşma qutuları | modul səviyyəsi (demo.js:29); updHeli (game.js:351); updCine (game.js:352); clearWorld (game.js:355) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updHeli` | 348 | Helikopterin gəlişi və enməsi | updMission (game.js:326); updCine (game.js:352) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updCine` | 352 | Final kinematik səhnəsi | tick (game.js:486) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `clearWorld` | 355 | Zombi, effekt, əşya və səsləri təmizləyir | startAt (game.js:356); toMenu (game.js:398); modul səviyyəsi (qumbara.js:57) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `startAt` | 356 | Mərhələni başladır və ya yaddaşdan davam etdirir | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tourGo` | 362 | Yeni şəhərdə maşının yanından başlama | startAt (game.js:360) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `enterStart` | 363 | Mərhələnin giriş replikası | startAt (game.js:360) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `checkpoint` | 364 | Yoxlama nöqtəsinin məlumatını yığır | winNext (direnis.js:76); modul səviyyəsi (direnis.js:101); enDone (endless.js:52); modul səviyyəsi (endless.js:69); +9 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `enter` | 365 | enter-i bükür: avtomatik yoxlama nöqtəsi | interactables (game.js:310); updMission (game.js:320); enterStart (game.js:363); modul səviyyəsi (game.js:365); +2 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `HUD.say` | 369 | Altyazı və səsləndirmə | updZ (actors.js:52); mateSay (actors.js:119); updM (actors.js:137); bossSpawn (direnis.js:53); +19 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `HUD.note` | 370 | Qısa bildiriş | updAlone (actors.js:122); updM (actors.js:123); bnBoot (bench.js:37); pwUpd (cihaz.js:11); +49 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `HUD.prog` | 370 | Basıb saxlama göstəricisi | updM (actors.js:137); updPlayer (game.js:236); updWeapon (game.js:261); tick (game.js:480) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `HUD.timer` | 371 | Vaxt zolağı | bossUpd (direnis.js:68); waveUpd (direnis.js:87); metaKill (direnis.js:105); ENT.upd (endless.js:37); +3 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `HUD.splat` | 372 | Ekrana qan ləkəsi çəkir | bloodOn (gore.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `HUD.zone` | 373 | Yerin adını göstərir | bossSpawn (direnis.js:53); wavePrep (direnis.js:84); waveUpd (direnis.js:87); metaKill (direnis.js:105); +9 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `HUD.hit` | 373 | Dəymə nişanı | shoot (game.js:195); meleeHit (game.js:199) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `HUD.dmg` | 373 | Zərər istiqaməti və qırmızı ekran | G.hurt (game.js:264); bloodOn (gore.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `HUD.upd` | 374 | HUD-un hər kadr yenilənməsi | tick (game.js:484) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: hər kadr DOM yazıları | ✅ Aktiv |
| `HUD.radar` | 383 | Nişangah ətrafında təhlükə qövsləri | HUD.upd (game.js:382) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: hər kadr 260×260 kətan təmizlənir | ✅ Aktiv |
| `HUD.radar › arc` | 383 | Bir qövs çəkir | HUD.radar (game.js:384) | Hə (2×/kadr: döyüş) | 🟢 Aşağı | ✅ Aktiv |
| `fillStats` | 385 | Nəticə cədvəli | modul səviyyəsi (direnis.js:106); modul səviyyəsi (endless.js:79); G.over (game.js:275); updCine (game.js:352); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `show` | 389 | Ekranlar arasında keçid | bnNext (bench.js:9); bnPre (bench.js:13); bnShow (bench.js:35); $().onclick (bench.js:38); +18 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `pickW` | 391 | Silah ekranında silahın modeli və göstəriciləri | show (game.js:389); buildUI (game.js:413); modul səviyyəsi (lobby.js:107) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `back` | 393 | Əvvəlki ekrana qayıdır | buildUI (game.js:412); window.__back (meta.js:86) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `go` | 394 | Yeni ekran açır | upOpen (direnis.js:42); act.weap (game.js:412); act.bag (game.js:412); act.set (game.js:412); +14 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `relInput` | 395 | Bütün girişləri buraxır | bnEnd (bench.js:29); dmGo (demo.js:32); DM.list (demo.js:46); startAt (game.js:356); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `pause` | 396 | Fasilə | modul səviyyəsi (game.js:410); buildUI (game.js:421); press (game.js:437); window.__pause (meta.js:84); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `resume` | 397 | Oyuna qayıdış | buildUI (game.js:412); window.__back (meta.js:86); a.onclick (shelter.js:208) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toMenu` | 398 | Menyuya qayıdış | modul səviyyəsi (demo.js:19); modul səviyyəsi (direnis.js:104); modul səviyyəsi (endless.js:73); buildUI (game.js:412); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `menuCrew` | 401 | Menyuda komandanın düzülüşü | bagShow (forma.js:35); toMenu (game.js:398); toMenu (lobby.js:66) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `menuCam` | 402 | Menyu kamerası (lobby.js əvəz edir) | tick (game.js:486) | Yox | Yoxdur | 🔴 İstifadə olunmur: lobby.js-dəki `menuCam` onu çağırmadan tam əvəz edir |
| `lock` | 407 | Siçanı tutur / telefonda tam ekran | startAt (game.js:360); resume (game.js:397); act.stay (game.js:412); buildUI (game.js:423) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `unlock` | 408 | Siçanı buraxır | DM.list (demo.js:46); G.over (game.js:275); updMission (game.js:327); pause (game.js:396); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `goFull` | 409 | Tam ekran və üfüqi kilid | lock (game.js:407); act.full (game.js:412); lobGo (lobby.js:109); settUI (meta.js:93) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI` | 411 | Menyu, parametrlər, klaviatura və siçan hadisələri | boot (game.js:496); modul səviyyəsi (lobby.js:129) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildUI › act.start` | 412 | Düymə: yeni oyun | UI: `data-a="start"` klik işləyicisi (game.js:413); loop (audio.js:70); sound (audio.js:80); updSiren (audio.js:95); +1 yer | Yox | Yoxdur | 🔴 İstifadə olunmur: `LACT.start` (lobby.js:116) onu örtür: işləyici əvvəl LACT-a baxır (game.js:413) |
| `buildUI › act.tour` | 412 | Düymə: yeni şəhər turu | UI: `data-a="tour"` klik işləyicisi (game.js:413); startAt (game.js:356); saveRun (lobby.js:16); startAt (lobby.js:39); +1 yer | Yox | Yoxdur | 🔴 İstifadə olunmur: heç bir ekranda `data-a="tour"` düyməsi yoxdur |
| `buildUI › act.restart` | 412 | Düymə: başdan başla | UI: `data-a="restart"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.ck` | 412 | Düymə: yoxlama nöqtəsindən | UI: `data-a="ck"` klik işləyicisi (game.js:413); enter (game.js:296); misMax (lobby.js:14); saveRun (lobby.js:16); +6 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.wave` | 412 | Düymə: dalğa rejimi | UI: `data-a="wave"` klik işləyicisi (game.js:413); dayUpd (direnis.js:46); bossSpawn (direnis.js:52); bossUpd (direnis.js:68); +19 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.endl` | 412 | Düymə: sonsuz rejim | UI: `data-a="endl"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.next` | 412 | Düymə: növbəti hissə | UI: `data-a="next"` klik işləyicisi (game.js:413); meshCol (city.js:17); cycle (game.js:184); updQuick (game.js:228); +6 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.upg` | 412 | Düymə: təkmilləşdirmə | UI: `data-a="upg"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.upl` | 412 | Düymə: əvvəlki silah | UI: `data-a="upl"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.upr` | 412 | Düymə: növbəti silah | UI: `data-a="upr"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.weap` | 412 | Düymə: silahlar | UI: `data-a="weap"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.bag` | 412 | Düymə: çanta | UI: `data-a="bag"` klik işləyicisi (game.js:413); uniBuild (forma.js:5); bagHide (forma.js:17); gaitZ (motion.js:24); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.set` | 412 | Düymə: parametrlər | UI: `data-a="set"` klik işləyicisi (game.js:413); setE (actors.js:5); spawnZ (actors.js:29); updZ (actors.js:46); +216 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.ctl` | 412 | Düymə: idarəetmə | UI: `data-a="ctl"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.cont` | 412 | Düymə: davam et | UI: `data-a="cont"` klik işləyicisi (game.js:413) | Yox | Yoxdur | 🔴 İstifadə olunmur: `LACT.cont` (lobby.js:116) onu örtür (game.js:413) |
| `buildUI › act.shel` | 412 | Düymə: sığınacaq | UI: `data-a="shel"` klik işləyicisi (game.js:413); misMax (lobby.js:14); misDone (lobby.js:15) | Yox | Yoxdur | 🔴 İstifadə olunmur: heç bir ekranda düyməsi yoxdur |
| `buildUI › act.sheln` | 412 | Düymə: sığınacaq yenidən (heç bir ekranda düyməsi yoxdur) | UI: `data-a="sheln"` klik işləyicisi (game.js:413) | Yox | Yoxdur | 🔴 İstifadə olunmur: heç bir ekranda düyməsi yoxdur |
| `buildUI › act.stay` | 412 | Düymə: final sonrası qal | UI: `data-a="stay"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `buildUI › act.achv` | 412 | Düymə: nailiyyətlər | UI: `data-a="achv"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.cred` | 412 | Düymə: müəlliflər | UI: `data-a="cred"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.exit` | 412 | Düymə: çıxış ekranı | UI: `data-a="exit"` klik işləyicisi (game.js:413); act.quit (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.quit` | 412 | Düymə: oyunu bağla | UI: `data-a="quit"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.again` | 412 | Düymə: yenidən aç | UI: `data-a="again"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › act.full` | 412 | Düymə: tam ekran (heç bir ekranda düyməsi yoxdur) | UI: `data-a="full"` klik işləyicisi (game.js:413) | Yox | Yoxdur | 🔴 İstifadə olunmur: heç bir ekranda düyməsi yoxdur |
| `buildUI › seg` | 416 | Seçim düymələri qrupu qurur | buildUI (game.js:417) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `seg › op` | 416 | Açılan siyahını açır/bağlayır | b.onclick (game.js:416); cu.onclick (game.js:416); seg (game.js:416) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `seg › b.onclick` | 416 | Seçimi tətbiq edir | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `seg › dr` | 416 | Seçilmiş variantı işarələyir | b.onclick (game.js:416); seg (game.js:416) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `seg › cu.onclick` | 416 | Siyahını açır | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › wq` | 417 | Zəif telefonda xəbərdarlıq mətni | buildUI (game.js:417) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildUI › sh` | 418 | Sürgünün qiymətini yazır | buildUI (game.js:418); SEG[id] (game.js:418); e.oninput (game.js:418) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildUI › SEG[id]` | 418 | Sürgünü parametrlə sinxronlaşdırır | `SEG` üzrə: ekran açılanda | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › e.oninput` | 418 | Sürgü dəyişəndə tətbiq və yazı | DOM: sürgü | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › ax` | 420 | Klaviatura → hərəkət oxları | buildUI (game.js:421) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildUI › ds` | 425 | Parametrin standart qiyməti ilə oxunuşu | buildUI (game.js:426) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildUI › st` | 425 | Parametri yazıb tətbiq edən funksiya | buildUI (game.js:426) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tipUse` | 430 | Düymə izahının sayğacı | vaultOn (game.js:222); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tipInit` | 431 | Düymə izahlarını yaradır | touchUI (game.js:436) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tipUpd` | 432 | Uyğun anda qısa göstəriş | updWeapon (game.js:254) | Hərdən (~0,13×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `torch` | 435 | Fənəri yandırır/söndürür | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI` | 436 | Çoxtoxunuşlu idarəetmə: joystik, baxış, düymələr | buildUI (game.js:427) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `touchUI › loc` | 436 | Çevrilmiş ekranda toxunma koordinatı | touchUI (game.js:448) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › press` | 437 | Düymənin basılması/buraxılması | pairT (game.js:440); touchUI (game.js:448); end (game.js:450) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › mid` | 439 | Toxunuşdan düymə mərkəzinə məsafə | pairT (game.js:440) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `touchUI › pairT` | 440 | Qonşu düymələr arasında sürüşmə | touchUI (game.js:449) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `touchUI › spr` | 442 | Qaçışı açır/söndürür | set (game.js:445); joyEnd (game.js:446) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › set` | 443 | Joystikin vəziyyəti | touchUI (game.js:448) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › joyEnd` | 446 | Joystik buraxıldı | touchUI (game.js:448); end (game.js:450) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › joyHit` | 447 | Toxunuş joystikə düşürmü | touchUI (game.js:448) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `touchUI › end` | 450 | Toxunuşun sonu | touchUI (game.js:450) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `cullChunks` | 455 | Distance Culling: uzaq, örtülü və başqa mərtəbədəki hissələri gizlədir | bnPut (bench.js:11); zoneFx (game.js:456); icGo (icheri.js:226); modul səviyyəsi (town.js:109); +2 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı: 12 kadrda bir | ✅ Aktiv |
| `zoneFx` | 456 | Zona üzrə işıq, duman, rəng, yağış, səs səviyyələri | modul səviyyəsi (alov.js:41); tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `zoneFx › s` | 459 | Səs səviyyəsini yumşaq dəyişir | zoneFx (game.js:456) | Hə (1,6×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `whiteGuard` | 463 | Ağ ekran qoruması (asinxron piksel oxuma) | frame (game.js:476) | Hə (1×/kadr) | 🟢 Aşağı: asinxron oxuma, ən çox 8 yoxlama | ✅ Aktiv |
| `dropQ` | 467 | Keyfiyyəti bir pillə endirir | whiteGuard (game.js:464) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rafTick` | 471 | Ekranın real tezliyini ölçür | frame (game.js:473) | Hə (1×/kadr, real dövr) | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `due` | 472 | FPS həddi: bu kadr çəkilməlidirmi | frame (game.js:473) | Hə (1×/kadr, real dövr) | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `frame` | 473 | Əsas dövr (requestAnimationFrame) | boot (game.js:497) | Hə (1×/kadr, real dövr) | 🔴 Yüksək: əsas dövr | ✅ Aktiv |
| `tick` | 477 | Oyun məntiqinin bir addımı | frame (game.js:476); boot (game.js:497) | Hə (1×/kadr) | 🔴 Yüksək: bütün oyun məntiqi buradan keçir | ✅ Aktiv |
| `boot` | 490 | Bütün yükləmə ardıcıllığı | modul səviyyəsi (game.js:499) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `boot › bar` | 490 | Yükləmə zolağı | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/gore.js` — Parçalanma və zədə (21)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `initGore` | 5 | Parça hovuzu (110 InstancedMesh nüsxəsi) | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `initGore › geo` | 5 | Parça həndəsəsi | initGore (gore.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `initGore › mt` | 6 | Parça materialı | initGore (gore.js:7) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `chunk` | 8 | Bir parça atır | boomZ (gore.js:12); headHit (gore.js:44); wSpray (gore.js:55) | Hərdən (~0,87×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `boomZ` | 11 | İş geyimli zombinin qan partlayışı | hurtZ (actors.js:93) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `headDim` | 17 | Başın ölçülərini modeldən çıxarır | headHit (gore.js:40); bellyHit (gore.js:47); nyHead (newyear.js:51) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headDim › q` | 18 | Massivin faiz dilimi | m (gore.js:18) | Hərdən (~0,2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headDim › m` | 18 | Orta və yarım ölçü | headDim (gore.js:18) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headMat` | 19 | Zombi materialına baş/qarın/qol zədəsi şeyderi əlavə edir | boot (game.js:493); modul səviyyəsi (newyear.js:75) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `headMat › m.onBeforeCompile` | 19 | Zədə şeyderi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,27×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headMat › m.customProgramCacheKey` | 37 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,27×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headRig` | 38 | Zombi skeletinə zədə məlumatı üçün əlavə sümüklər qoşur | mk (actors.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `headHit` | 40 | Başın bir tərəfini dağıdır | wound (gore.js:57); modul səviyyəsi (newyear.js:78) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bellyHit` | 47 | Qarın nahiyəsini dağıdır | wound (gore.js:57) | Hərdən (~0,07×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `armHit` | 53 | Qolu dirsəkdən aşağı dağıdır | wound (gore.js:57) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `wSpray` | 55 | Zədədən qan sıçraması | bellyHit (gore.js:47); armHit (gore.js:54) | Hərdən (~0,15×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `wound` | 57 | Hissəyə görə zədə seçir | hurtZ (actors.js:92) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `headClear` | 58 | Zədələri silir | recycle (actors.js:32); modul səviyyəsi (newyear.js:79) | Hərdən (~0,28×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updGore` | 60 | Parçaların uçuşu və yerə düşməsi | updFX (fx.js:62); modul səviyyəsi (newyear.js:80) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bloodOn` | 67 | Partlayış qanı oyunçuya dəyir | updGore (gore.js:62) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `clearGore` | 68 | Bütün parçaları silir | clearWorld (game.js:355); rgSet (range.js:20) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/hands.js` — 1-ci şəxs əllərinin tutuşu (18)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `hAnch` | 8 | Ovucun yeri və dönməsi | gripsFor (hands.js:58); handPose (shelter.js:174); gripsArm (viewmodel.js:112) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `handGeo` | 9 | Əl modelini açır (ehtiyat əllər) | buildHands (hands.js:31) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `sleeveGeo` | 16 | Qol (rukav) həndəsəsi | buildHands (hands.js:31) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `sleeveGeo › R` | 17 | Qolun qırış forması | sleeveGeo (hands.js:18) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `buildHands` | 21 | 1-ci şəxs əllərini qurur | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHands › at` | 24 | Döşənən teksturadan oxuma | buildHands (hands.js:25) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `buildHands › rg` | 24 | Qırış xətti profili | buildHands (hands.js:25) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `setCurl` | 32 | Barmaqların bükülməsi (ehtiyat əllər) | placeHand (hands.js:74) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `gunPts` | 34 | Silah səthindən nöqtələr | gripsFor (hands.js:57); gripsArm (viewmodel.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FR` | 35 | Barmaq radiusu | hit (hands.js:41); fitThumb (hands.js:46) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fingerPts` | 36 | Barmaq nöqtələri | hit (hands.js:41); fitThumb (hands.js:47); fitWrap (hands.js:52); handObst (hands.js:55) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitHand` | 39 | Barmaqları silaha oturdur | gripsFor (hands.js:65); gripsArm (viewmodel.js:113) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitHand › hit` | 41 | Barmaq səthə dəyirmi | fitHand (hands.js:43) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitThumb` | 46 | Baş barmağı oturdur | fitHand (hands.js:44) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fitWrap` | 51 | Yumruq tutuşu (soyuq silah) | gripsArm (viewmodel.js:113) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `handObst` | 55 | Sağ əl sol əl üçün maneədir | gripsFor (hands.js:67); gripsArm (viewmodel.js:119) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gripsFor` | 57 | Silah üçün tutuş pozaları | vmGun (weapons.js:86) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `placeHand` | 74 | Əli silaha yerləşdirir | handPose (shelter.js:174); wristMax (weapons.js:110); updVM (weapons.js:150) | Hə (2×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |

### `src/icheri.js` — İçərişəhər (110)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `icRoad` | 8 | Nöqtə İçərişəhərə gedən yoldadırmı | inBounds (icheri.js:103) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadPhotos` | 9 | Əvvəlki loadPhotos-u bükür: İçərişəhər verilənləri | boot (game.js:491); modul səviyyəsi (icheri.js:9); modul səviyyəsi (town.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icB` | 12 | 52 m-lik parça üçün həndəsə yığıcısı | icQ (icheri.js:15); icG (icheri.js:20); wall (icheri.js:60); icMaid (icheri.js:74); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icC` | 13 | Rəng → massiv | icX (icheri.js:18); icG (icheri.js:20); sh (icheri.js:59); icBuild (icheri.js:125); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icQ` | 15 | Dördbucaq əlavə edir | f (icheri.js:18); led (icheri.js:61); bw (icheri.js:65); bl (icheri.js:66); +7 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icU` | 16 | Atlas xanasının UV-si | f (icheri.js:18); icG (icheri.js:20); D (icheri.js:138); win (icheri.js:147); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icX` | 18 | Qutu əlavə edir | minar (icheri.js:55); icMaid (icheri.js:71); icFort (icheri.js:86); icBurc (icheri.js:88); +8 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icX › F` | 18 | Yerli → dünya nöqtəsi | icX (icheri.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icX › f` | 18 | Qutunun bir üzü | icX (icheri.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icG` | 20 | Hazır həndəsəni yığıcıya əlavə edir | dome (icheri.js:54); minar (icheri.js:55); icMaid (icheri.js:70); icBurc (icheri.js:88); +9 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas` | 24 | Pəncərə/qapı atlası | icMats (icheri.js:44) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › R` | 24 | Təkrarlanan təsadüfi ədəd (LCG) | grain (icheri.js:26); planks (icheri.js:26); icAtlas (icheri.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › at` | 25 | Atlas xanası | icAtlas (icheri.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › arch` | 25 | Tağ konturu | frame (icheri.js:27); icAtlas (icheri.js:36) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › grain` | 26 | Dənəvərlik | frame (icheri.js:27); icAtlas (icheri.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › planks` | 26 | Taxtalar | icAtlas (icheri.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › frame` | 27 | Çərçivə | icAtlas (icheri.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icAtlas › glass` | 28 | Şüşə | icAtlas (icheri.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icPlates` | 43 | Küçə lövhələri atlası | icMats (icheri.js:45) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMats` | 44 | İçərişəhər materialları | icBuild (icheri.js:121) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMats › A` | 44 | Daş materialı | icMats (icheri.js:44) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icArch` | 49 | Şərq tağı konturu | icTrim (icheri.js:50); icFill (icheri.js:51); icGate (icheri.js:90) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icK` | 50 | Həndəsə keşi | icTrim (icheri.js:50); icFill (icheri.js:51); icDome (icheri.js:53); dome (icheri.js:54); +6 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icTrim` | 50 | Tağ haşiyəsi | icMaid (icheri.js:78); icGate (icheri.js:91); icBuild (icheri.js:133); door (icheri.js:147) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icFill` | 51 | Tağ içi | icMaid (icheri.js:78); icGate (icheri.js:91); icBuild (icheri.js:133); door (icheri.js:147) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icTow` | 52 | Qüllə gövdəsi | dome (icheri.js:54); minar (icheri.js:55); icBurc (icheri.js:88) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icDome` | 53 | Günbəz həndəsəsi | dome (icheri.js:54) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `dome` | 54 | Günbəz qoyur | minar (icheri.js:55); topD (icheri.js:147); icBuild (icheri.js:149) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `minar` | 55 | Minarə qoyur | icBuild (icheri.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid` | 59 | Qız qalasını qurur | icBuild (icheri.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › rad` | 59 | Qalanın radiusu | icMaid (icheri.js:68) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › sh` | 59 | Rəng əmsalı | wall (icheri.js:60); led (icheri.js:61); bw (icheri.js:65); bl (icheri.js:66); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › wall` | 60 | Silindrik divar | icMaid (icheri.js:68) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `wall › P` | 60 | Çevrədə nöqtə | wall (icheri.js:60) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › led` | 61 | Halqa pillə | icMaid (icheri.js:68) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `led › P` | 61 | Çevrədə nöqtə | led (icheri.js:61) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › ins` | 64 | Konturu içəri çəkir | bw (icheri.js:65); bl (icheri.js:66); icMaid (icheri.js:74) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › bw` | 65 | Çıxıntı divarı | icMaid (icheri.js:73) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › bl` | 66 | Çıxıntı pilləsi | icMaid (icheri.js:73) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › ty` | 66 | Hündürlüyə görə maillik | icMaid (icheri.js:73) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaid › at` | 76 | Çevrədə nöqtə | icMaid (icheri.js:76) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaidMat` | 84 | Qız qalasının projektor işığı şeyderi | icMats (icheri.js:44) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaidMat › m.onBeforeCompile` | 84 | Projektor işığı şeyderi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icMaidMat › m.customProgramCacheKey` | 84 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icFort` | 86 | Qala divarı | wl (icheri.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icFort › at` | 86 | Divar boyu nöqtə | icFort (icheri.js:86) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBurc` | 88 | Bürc | icBuild (icheri.js:155) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icGate` | 90 | Qala darvazası | icBuild (icheri.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icGate › at` | 90 | Darvaza nöqtəsi | icGate (icheri.js:92) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icPlate` | 93 | Küçə lövhəsi | icMaid (icheri.js:80); icBuild (icheri.js:133); door (icheri.js:147) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icPlate › F` | 93 | Lövhə nöqtəsi | icPlate (icheri.js:93) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icLamp` | 94 | Divar fənəri | icBuild (icheri.js:164) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icLamp › F` | 94 | Fənər nöqtəsi | icLamp (icheri.js:94) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icPool` | 95 | Yerdə işıq ləkəsi | icMaid (icheri.js:82); icLamp (icheri.js:94); icPost (icheri.js:180); T.stall (icheri.js:194); +3 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icNav` | 99 | Keçid torunu İçərişəhərə genişləndirir | icBuild (icheri.js:175) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icFree` | 102 | Nöqtə keçilə biləndirmi | inBounds (icheri.js:103) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `inBounds` | 103 | Əvvəlki inBounds-u bükür: İçərişəhər sərhədi | buildDetails (details.js:75); modul səviyyəsi (icheri.js:103); carOk (vehicles.js:22); put (vehicles.js:27); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `icOpen` | 105 | Darvaza taylarını açır | buildCity (city.js:37) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild` | 111 | Bütün İçərişəhəri OSM planından qurur | solidFix (icheri.js:213) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə | ✅ Aktiv |
| `icBuild › q10` | 111 | 10-a bölünmüş koordinatları açır | icBuild (icheri.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › R` | 111 | Təkrarlanan təsadüfi ədəd (LCG) | icBuild (icheri.js:123); rec (icheri.js:169) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › IC.q` | 112 | Plan X → dünya X | director.horde (game.js:279); director.upd (game.js:282); minar (icheri.js:55); icMaid (icheri.js:80); +13 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › IC.r` | 112 | Plan Z → dünya Z | BP.set (audio.js:7); BP.p (audio.js:7); minar (icheri.js:55); icMaid (icheri.js:80); +12 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › cell` | 113 | Rastr xanası | line (icheri.js:117); inB (icheri.js:118); free (icheri.js:118); icBuild (icheri.js:168) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › fill` | 114 | Poliqonu rastra doldurur | icBuild (icheri.js:115) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › line` | 117 | Xətti rastra yazır | sol (icheri.js:120); icBuild (icheri.js:125); wl (icheri.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › inB` | 118 | Nöqtə binadadırmı | icBuild (icheri.js:126); pc (icheri.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › free` | 118 | Nöqtə açıqdırmı | icBuild (icheri.js:169) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › near` | 119 | Ən yaxın küçə | icBuild (icheri.js:119); door (icheri.js:147) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › seg` | 120 | Polixəttin parçaları | icBuild (icheri.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › sol` | 120 | Toqquşma qutusu və rastr | icBuild (icheri.js:133); pc (icheri.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › P` | 125 | Divar boyu nöqtə | icBuild (icheri.js:126) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › D` | 138 | Divara atlas şəkli | icBuild (icheri.js:140) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › topD` | 147 | Dama günbəz | icBuild (icheri.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › door` | 147 | Qapı | icBuild (icheri.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › win` | 147 | Pəncərə sırası | icBuild (icheri.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › bwOf` | 150 | Pəncərə aralığı | icBuild (icheri.js:136) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › icBal` | 151 | Balkon | icBuild (icheri.js:142) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › wl` | 154 | Qala divarı və rastr | icBuild (icheri.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › pc` | 159 | Divar parçası | icBuild (icheri.js:160) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icBuild › rec` | 169 | Ağac budaqları (rekursiya) | icBuild (icheri.js:169) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icPost` | 180 | Dirək/fənər qoyur | post (icheri.js:188) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares` | 181 | Meydanları doldurur | icBuild (icheri.js:172) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › R` | 181 | Təkrarlanan təsadüfi ədəd (LCG) | bags (icheri.js:190); T.stall (icheri.js:194); T.car (icheri.js:204); icSquares (icheri.js:208) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › clr` | 184 | Dairə boşdurmu | icSquares (icheri.js:208) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › face` | 186 | Küçəyə baxan istiqamət | icSquares (icheri.js:208) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › kit` | 187 | Yerli çərçivə köməkçiləri | T.stall (icheri.js:194); T.kiosk (icheri.js:196); T.bench (icheri.js:198); T.tent (icheri.js:200); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kit › at` | 187 | Yerli → dünya | kit (icheri.js:187); b (icheri.js:187); t (icheri.js:187); s (icheri.js:187) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kit › b` | 187 | Yerli qutu | qaytarılan obyektin metodu kimi (F.b, K.b) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kit › t` | 187 | Mail qutu | qaytarılan obyektin metodu kimi (F.t, K.t) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kit › s` | 187 | Toqquşma | at (icheri.js:187) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › post` | 188 | Fənər dirəyi | T.bench (icheri.js:198); icSquares (icheri.js:210) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › crate` | 189 | Yeşik | T.kiosk (icheri.js:196); T.tent (icheri.js:200); T.barr (icheri.js:202); T.car (icheri.js:204) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › bags` | 190 | Qum kisələri | T.barr (icheri.js:202); T.car (icheri.js:204) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.stall` | 194 | Piştaxta | icSquares daxilində `T[...]` üzrə | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.kiosk` | 196 | Köşk | icSquares daxilində `T[...]` üzrə | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.bench` | 198 | Skamya | icSquares daxilində `T[...]` üzrə | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.tent` | 200 | Çadır | icSquares daxilində `T[...]` üzrə | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.barr` | 202 | Barrikada | icSquares daxilində `T[...]` üzrə | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icSquares › T.car` | 204 | Maşın | $().onclick (meta.js:82); ctCars (town.js:107) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `solidFix` | 213 | Əvvəlki solidFix-i bükür: icBuild çağırılır | boot (game.js:491); modul səviyyəsi (icheri.js:213); modul səviyyəsi (town.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `icVis` | 215 | İçərişəhər parçalarının məsafəyə görə görünməsi | ctVis (town.js:108) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `icName` | 217 | Cari küçə/abidə adı | zoneName (icheri.js:220) | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `icIn` | 219 | Oyunçu İçərişəhərdədirmi | updMission (icheri.js:223) | Hə (1×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `zoneName` | 220 | Əvvəlki zoneName-i bükür | modul səviyyəsi (icheri.js:220); updMap (minimap.js:25); mapBig (minimap.js:28); modul səviyyəsi (town.js:21); +1 yer | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `dayFx` | 222 | Əvvəlki dayFx-i bükür: İçərişəhərdə gecə | tick (game.js:487); modul səviyyəsi (icheri.js:222) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updMission` | 223 | Əvvəlki updMission-u bükür: İçərişəhərə giriş | modul səviyyəsi (endless.js:74); tick (game.js:478); modul səviyyəsi (icheri.js:223); modul səviyyəsi (town.js:135) | Hə (1×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `icAmb` | 224 | İçərişəhər zombiləri | updMission (icheri.js:223) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `icGo` | 226 | Oyunu İçərişəhərdə başladır | bnNext (bench.js:10); startAt (endless.js:72); modul səviyyəsi (lobby.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `startAt` | 227 | Əvvəlki startAt-ı bükür: İçərişəhər vəziyyəti sıfırlanır | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/light.js` — Lightmap və light probe (14)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `LM.baked` | 7 | Lampa bişmiş işığa daxildirmi | loadLight (light.js:23) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmQuads` | 9 | Lightmap dördbucaqlarını siyahılayır | loadLight (light.js:17) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmQuads › P` | 9 | Künc koordinatı | lmQuads (light.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmPack` | 11 | Dördbucaqları atlasa yerləşdirir | loadLight (light.js:17) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmPack › f` | 11 | Ölçü → piksel | lmPack (light.js:11) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmAttr` | 13 | Lightmap UV-lərini yazır | loadLight (light.js:17) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `b64` | 14 | Base64 → baytlar | B (cars.js:17); B (city.js:8); loadLight (light.js:17); B (props.js:6) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lmPixels` | 15 | Lightmap şəklini piksellərə açır | loadLight (light.js:18) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLight` | 16 | Bişmiş işığı yükləyir | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLight › t` | 20 | DataTexture yaradır | loadLight (light.js:23) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLight › t3` | 22 | 3D tekstura (probe həcmi) yaradır | loadLight (light.js:23) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bakeLit` | 26 | Materiala bişmiş işığı qoşur | boot (game.js:491); shLegs (shelter.js:55) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bakeLit › m.onBeforeCompile` | 27 | Lightmap və probe işığını şeyderə əlavə edir | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hə (2,2×/kadr: döyüş) | 🟢 Aşağı | ✅ Aktiv |
| `bakeLit › m.customProgramCacheKey` | 52 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hə (14×/kadr: döyüş, menyu, parametrlər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |

### `src/loadmus.js` — Yükləmə musiqisi (5)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `fin` | 2 | Yükləmə bitəndə çağırış | modul səviyyəsi (loadmus.js:6) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız tam yığımda, yükləmə vaxtı |
| `hint` | 9 | "Toxun" göstərişi | modul səviyyəsi (loadmus.js:9); end (loadmus.js:13) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız tam yığımda, yükləmə vaxtı |
| `go` | 11 | Musiqini davam etdirir | vis (loadmus.js:11); modul səviyyəsi (loadmus.js:12); end (loadmus.js:13) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız tam yığımda, yükləmə vaxtı |
| `vis` | 11 | Səhifə gizlənəndə dayandırır | end (loadmus.js:13); modul səviyyəsi (loadmus.js:14) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız tam yığımda, yükləmə vaxtı |
| `end` | 13 | Musiqini söndürür | modul səviyyəsi (loadmus.js:14) | Yox | 🟢 Aşağı (hadisə) | 🟡 Şərti: yalnız tam yığımda, yükləmə vaxtı |

### `src/lobby.js` — 3D lobbi və menyu (76)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `loSave` | 6 | Lobbi seçimlərini saxlayır | loPick (lobby.js:108); LACT.lbg (lobby.js:116); LACT.lmode (lobby.js:116); LACT.lmis (lobby.js:117); +3 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mkE` | 9 | DOM elementi yaradır | lobDraw (lobby.js:87); card (lobby.js:92); LDR.ltec (lobby.js:96); LDR.lper (lobby.js:100); +2 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `LSVG` | 10 | SVG ikon mətni | card (lobby.js:92); LDR.lmis (lobby.js:94); LDR.lmap (lobby.js:95); LDR.lper (lobby.js:98); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `misMax` | 14 | Açılmış ən uzaq missiya | misDone (lobby.js:15); mapOpenable (lobby.js:26); loFix (lobby.js:33); LDR.lmis (lobby.js:94) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `misNm` | 15 | Missiyanın adı | lobDraw (lobby.js:88); LDR.lmis (lobby.js:94); lobStart (lobby.js:111) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `misDone` | 15 | Missiya tamamlanıbmı | LDR.lmis (lobby.js:94) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `misIdx` | 15 | Missiyanın sıra nömrəsi | lobDraw (lobby.js:88) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `saveRun` | 16 | Əvvəlki saveRun-u bükür: missiya yazıları | toMenu (game.js:398); modul səviyyəsi (lobby.js:16); updMeta (meta.js:25); ctxGuard (perf.js:74) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `contRun` | 18 | Əvvəlki contRun-u bükür: çətinlik seçimi | shRestart (direnis.js:77); act.next (game.js:412); act.cont (game.js:412); act.shel (game.js:412); +3 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `misStart` | 19 | Seçilmiş missiyanı başladır | f (lobby.js:111) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mapList` | 26 | Rejim üçün xəritə siyahısı | mapCur (lobby.js:27); LDR.lmap (lobby.js:95) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mapOpenable` | 26 | Xəritə açıqdırmı | LDR.lmap (lobby.js:95) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mapCur` | 27 | Seçilmiş xəritə | lobDraw (lobby.js:86); LDR.lmap (lobby.js:95); lobStart (lobby.js:111); lobCont (lobby.js:114) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `icGo` | 28 | Əvvəlki icGo-nu bükür: başqa xəritədə keçmir | bnNext (bench.js:10); startAt (endless.js:72); modul səviyyəsi (lobby.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loSlot` | 31 | Silahın təchizat yuvası | loFix (lobby.js:33); loSee (lobby.js:34); put (lobby.js:37); LDR.ltec (lobby.js:96); +2 yer | Hərdən (~0,13×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `loHas` | 32 | Silah əldə edilibmi | loFix (lobby.js:33); loSee (lobby.js:34); LDR.ltec (lobby.js:96); lobWeap (lobby.js:106); +1 yer | Hərdən (~0,07×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `loFix` | 33 | Yanlış təchizat seçimini düzəldir | toMenu (lobby.js:66); lobInit (lobby.js:127) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loSee` | 34 | Tapılan silahı profilə yazır | updMeta (lobby.js:35) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updMeta` | 35 | Əvvəlki updMeta-nı bükür: loSee | frame (game.js:476); modul səviyyəsi (lobby.js:35) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `loGive` | 37 | Seçilmiş təchizatı verir | startAt (lobby.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loGive › put` | 37 | Silahı yuvasına verir | loGive (lobby.js:38) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `startAt` | 39 | Əvvəlki startAt-ı bükür: təchizat və menyu obyektləri | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `rayOn` | 43 | Əvvəlki rayOn-u bükür: seçilmiş seriya mükafatı | rayKill (game.js:270); modul səviyyəsi (lobby.js:43) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `eyeInit` | 48 | Göz almalarını modeldə tapır | lobInit (lobby.js:127) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `eyeInit › f` | 49 | Birləşmə (union-find) | eyeInit (lobby.js:49) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `eyeSet` | 54 | Gözləri çevirir | startAt (lobby.js:39); lobGaze (lobby.js:81) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mvUpd` | 59 | Menyu videosunun vəziyyəti | frame (game.js:476); modul səviyyəsi (lobby.js:58); show (lobby.js:104); LACT.lbg (lobby.js:116) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LB.fire` | 65 | Lobbi tonqallarını açır/söndürür | startAt (lobby.js:39); toMenu (lobby.js:66) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toMenu` | 66 | Əvvəlki toMenu-nu bükür: lobbi səhnəsi | modul səviyyəsi (demo.js:19); modul səviyyəsi (direnis.js:104); modul səviyyəsi (endless.js:73); buildUI (game.js:412); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagShow` | 67 | Əvvəlki bagShow-u bükür | show (game.js:389); modul səviyyəsi (lobby.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lerpK` | 68 | Həddi 1 olan interpolyasiya | menuCam (lobby.js:69); lobGaze (lobby.js:81) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `menuCam` | 69 | 3D lobbi kamerası (game.js-dəkini tam əvəz edir) | tick (game.js:486) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobGaze` | 79 | Qəhrəmanın baxışı və göz hərəkəti | menuCam (lobby.js:76) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobDragOn` | 82 | Qəhrəmanı barmaqla döndərmə | lobInit (lobby.js:123) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lobDragOn › X` | 82 | Sürüşmə koordinatı | lobDragOn (lobby.js:82) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `contBtn` | 85 | Əvvəlki contBtn-i bükür | winNext (direnis.js:76); buildUI (game.js:427); modul səviyyəsi (lobby.js:85); saveRun (meta.js:8); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `menuInfo` | 85 | Əvvəlki menuInfo-nu bükür | modul səviyyəsi (endless.js:81); toMenu (game.js:398); modul səviyyəsi (lobby.js:85) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobDraw` | 86 | Lobbi yazılarını yeniləyir | modul səviyyəsi (lobby.js:58); toMenu (lobby.js:66); contBtn (lobby.js:85); menuInfo (lobby.js:85); +5 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `card` | 92 | Seçim kartı | LDR.lmis (lobby.js:94); LDR.lmap (lobby.js:95); LDR.ltec (lobby.js:96); LDR.lper (lobby.js:98); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LDR.lmis` | 94 | Missiyalar ekranı | lobby.js: lobPanel (ad üzrə `LDR[id]`) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LDR.lmap` | 95 | Xəritələr ekranı | lobby.js: lobPanel (ad üzrə `LDR[id]`) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LDR.ltec` | 96 | Təchizat ekranı | lobby.js: lobPanel (ad üzrə `LDR[id]`) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LDR.lper` | 98 | Personaj ekranı | lobby.js: lobPanel (ad üzrə `LDR[id]`) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LDR.lskl` | 101 | Seriya mükafatı ekranı | lobby.js: lobPanel (ad üzrə `LDR[id]`) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobPanel` | 103 | Lobbi ekranını yenidən çəkir | show (lobby.js:104); LACT.lms (lobby.js:118); LACT.lmp (lobby.js:118); LACT.lgun (lobby.js:119); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `show` | 104 | Əvvəlki show-u bükür: lobbi panelləri | bnNext (bench.js:9); bnPre (bench.js:13); bnShow (bench.js:35); $().onclick (bench.js:38); +18 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobWeap` | 106 | Silah ekranında təchizat düymələri | show (lobby.js:104); pickW (lobby.js:107); LACT.wEq (lobby.js:121) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `pickW` | 107 | Əvvəlki pickW-ni bükür | show (game.js:389); buildUI (game.js:413); modul səviyyəsi (lobby.js:107) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loPick` | 108 | Silahı təchizata qoyur | LACT.lgun (lobby.js:119); LACT.wEq (lobby.js:121) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobGo` | 109 | Qaralma ilə oyuna keçid | lobStart (lobby.js:111); lobCont (lobby.js:114); LACT.askY (lobby.js:122) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobAsk` | 110 | Təsdiq sualı | lobStart (lobby.js:111) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobStart` | 111 | "Başla" düyməsi | modul səviyyəsi (lobby.js:116) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobStart › f` | 111 | Təsdiqdən sonra başlatma | lobStart (lobby.js:111) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobStart › f` | 112 | Təsdiqdən sonra başlatma | lobStart (lobby.js:111) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobEnd` | 113 | Sonsuz rejimi seçilmiş xəritədə başladır | f (lobby.js:112); lobCont (lobby.js:114) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobCont` | 114 | "Davam et" düyməsi | modul səviyyəsi (lobby.js:116); LACT.askC (lobby.js:122) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `setTo` | 115 | Parametrlərin müəyyən bölməsini açan funksiya | modul səviyyəsi (lobby.js:122) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LACT.lbg` | 116 | Düymə: fon (şəkil/3D) | UI: `data-a="lbg"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lmode` | 116 | Düymə: rejim | UI: `data-a="lmode"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.ldiff` | 116 | Düymə: çətinlik | UI: `data-a="ldiff"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lmis` | 117 | Düymə: missiyalar | UI: `data-a="lmis"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lmap` | 117 | Düymə: xəritələr | UI: `data-a="lmap"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.ltec` | 117 | Düymə: təchizat | UI: `data-a="ltec"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lper` | 117 | Düymə: personaj | UI: `data-a="lper"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lskl` | 117 | Düymə: seriya mükafatı | UI: `data-a="lskl"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lms` | 118 | Düymə: missiya seçimi | UI: `data-a="lms"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lmp` | 118 | Düymə: xəritə seçimi | UI: `data-a="lmp"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lgun` | 119 | Düymə: silah seçimi | UI: `data-a="lgun"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lstk` | 119 | Düymə: mükafat seçimi | UI: `data-a="lstk"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.lsui` | 120 | Düymə: geyim seçimi | UI: `data-a="lsui"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.wEq` | 121 | Düymə: təchizata qoy | UI: `data-a="wEq"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.wUp` | 121 | Düymə: təkmilləşdir | UI: `data-a="wUp"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.askY` | 122 | Düymə: təsdiq | UI: `data-a="askY"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `LACT.askC` | 122 | Düymə: davam et | UI: `data-a="askC"` klik işləyicisi (game.js:413) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lobInit` | 123 | Lobbi ekranlarını və 3D fonu qurur | buildUI (lobby.js:129) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildUI` | 129 | Əvvəlki buildUI-ni bükür: lobInit | boot (game.js:496); modul səviyyəsi (lobby.js:129) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/lod.js` — LOD (12)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `lodKeys` | 6 | Sürətli hash cədvəli | lodWeld (lod.js:7); lodBuild (lod.js:17); lodVar (lod.js:24) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodKeys › id` | 6 | Açara nömrə verir | lodWeld, lodBuild, lodVar (metod) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodWeld` | 7 | Yaxın təpələri birləşdirir | lodBuild (lod.js:10); lodVar (lod.js:24) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodBuild` | 8 | Dünya parçası üçün 4 detal səviyyəsi qurur | lodInit (lod.js:30) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə, yalnız zəif çipdə | ✅ Aktiv |
| `lodBuild › f` | 10 | Birləşmə (union-find) | lodBuild (lod.js:11) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodVar` | 23 | Bütöv obyektin yüngül variantları | lodObjs (lod.js:28); go (lod.js:29) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə, yalnız zəif çipdə | ✅ Aktiv |
| `lodVar › q` | 25 | Uzun tərəfli üçbucaq şərti | lodVar (lod.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodObjs` | 27 | Maşın, bina və silah üçün LOD qurur | lodInit (lod.js:30) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodObjs › ok` | 27 | Obyekt LOD üçün yararlıdırmı | lodObjs (lod.js:28); go (lod.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodObjs › go` | 29 | Səhnə ağacını gəzir | lodObjs (lod.js:29) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lodInit` | 30 | LOD-u qurur (yalnız zəif telefonda) | boot (game.js:496) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə, yalnız zəif çipdə | ✅ Aktiv |
| `lodUpd` | 32 | Məsafəyə görə detal səviyyəsini dəyişir | draw (game.js:136) | Hə (1×/kadr) | 🟢 Aşağı: kadra 24 parça, 2 ötürmə | ✅ Aktiv |

### `src/market.js` — Market (47)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `prodAtlas` | 14 | Məhsul qablaşdırmaları atlasını çəkir | marketMats (market.js:36) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prodAtlas › F` | 14 | Şrift ölçüsü | T (market.js:14); prodAtlas (market.js:16) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prodAtlas › T` | 14 | Sığana qədər kiçilən yazı | prodAtlas (market.js:16) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prodAtlas › R` | 14 | Təkrarlanan təsadüfi ədəd (LCG) | prodAtlas (market.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prodAtlas › f` | 15 | Rəngli düzbucaqlı | prodAtlas (market.js:16) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prodAtlas › gr` | 15 | Xətti rəng keçidi | prodAtlas (market.js:16) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `marketMats` | 36 | Market materialları | buildMaterials (world.js:107) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `marketMats › at` | 40 | Döşənən küydən oxuma | mk (market.js:41); marketMats (market.js:43) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `marketMats › mk` | 41 | Piksel funksiyasından tekstura | marketMats (market.js:42) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `pgeo` | 47 | Atlas xanasına uyğun UV ilə həndəsə (keşlənir) | put (market.js:56); add (market.js:87); buildMarket (market.js:116); LB (market.js:147); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lathe` | 48 | Fırlanma həndəsəsi qurucusu | modul səviyyəsi (market.js:49); LB (market.js:147); L (shelter.js:20); buildShelterFlat (tower.js:162) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `PILL` | 50 | Yastıq formalı paket həndəsəsi | put (market.js:56) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `CSET.o` | 51 | Məhsul qabının xana ofseti | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `lx` | 53 | Uzaq variant üçün seyrək üçbucaqlar | modul səviyyəsi (market.js:54) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lx › v` | 53 | Təpə nömrəsi | lx (market.js:53) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `addLo` | 55 | Həndəsəni yaxın və uzaq variantı ilə əlavə edir | put (market.js:56); add (market.js:87) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `put` | 56 | Məhsul qoyur | put1 (market.js:65); chipStand (market.js:92); buildMarket (market.js:126) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `pbox` | 57 | Qutu formalı məhsul | put1 (market.js:65); wallRack (market.js:76); fruitBox (market.js:85); freezer (market.js:99); +3 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `row` | 64 | Bir rəf mərtəbəsini məhsulla doldurur | rackSide (market.js:70); fridge (market.js:97); buildMarket (market.js:123) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `row › put1` | 64 | Bir məhsul qoyur | row (market.js:66) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rackSide` | 68 | Rəfin bir üzü | gondola (market.js:74); wallRack (market.js:75) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rackSide › F` | 68 | Yerli → dünya koordinatı | rackSide (market.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gondola` | 72 | Orta rəf (iki üzlü) | buildMarket (market.js:111) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `wallRack` | 75 | Divar rəfi | buildMarket (market.js:113); buildWorld (world.js:292) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lights4` | 80 | Rəngli işıq zənciri | buildMarket (market.js:142) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `BULB` | 81 | Lampa həndəsəsi (keşlənir) | lights4 (market.js:80) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FRG` | 82 | Meyvə həndəsəsi (keşlənir) | fruitBox (market.js:89); bulb (market.js:104) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `BNG` | 82 | Banan həndəsəsi (keşlənir) | fruitBox (market.js:88) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fruitBox` | 85 | Meyvə yeşiyi | buildMarket (market.js:115) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fruitBox › at` | 85 | Yerli → dünya koordinatı | fruitBox (market.js:86) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fruitBox › add` | 87 | Bir meyvə əlavə edir | fruitBox (market.js:88) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `chipStand` | 92 | Çips stendi | buildMarket (market.js:118) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fridge` | 94 | Soyuducu vitrin | buildMarket (market.js:131) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fridge › at` | 94 | Yerli → dünya koordinatı | B (market.js:94); fridge (market.js:97) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fridge › B` | 94 | Soyuducu hissəsi | fridge (market.js:95) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `freezer` | 99 | Dondurucu | buildMarket (market.js:132) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `freezer › B` | 99 | Dondurucu hissəsi | freezer (market.js:99) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `candy` | 101 | Konfet qutusu | buildMarket (market.js:119) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `terminal` | 102 | Ödəniş terminalı | buildMarket (market.js:126) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `terminal › B` | 102 | Terminal hissəsi | terminal (market.js:102) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ac` | 103 | Kondisioner | buildMarket (market.js:140) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bulb` | 104 | Tavan lampası | buildMarket (market.js:138) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `basket` | 105 | Alış səbəti | buildMarket (market.js:145) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `basket › B` | 105 | Səbət hissəsi | basket (market.js:105) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMarket` | 106 | Marketin daxilini qurur | buildWorld (world.js:336) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMarket › g` | 121 | Məhsul qutusu qısaltması | buildMarket (market.js:121) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMarket › LB` | 147 | Yerə tökülmüş məhsullar | buildMarket (market.js:147) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/meta.js` — Yaddaş, profil, parametrlər (55)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `LS.get` | 4 | localStorage-dan JSON oxuyur | bnShow (bench.js:35); bnBoot (bench.js:37); jlog (cihaz.js:20); jlText (cihaz.js:21); +18 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `LS.set` | 4 | localStorage-a JSON yazır | BP.constructor (audio.js:7); bnEnd (bench.js:30); jlog (cihaz.js:20); upSave (direnis.js:26); +17 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `LS.del` | 4 | localStorage açarını silir | bnBoot (bench.js:39); bmRedo (cihaz.js:34); shWin (direnis.js:78); f (lobby.js:112); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `SK` | 7 | Cari rejimin yaddaş açarı | saveRun (lobby.js:16); saveRun (meta.js:8); clearRun (meta.js:9); contRun (meta.js:14) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `saveRun` | 8 | Oyunun gedişini saxlayır | toMenu (game.js:398); modul səviyyəsi (lobby.js:16); updMeta (meta.js:25); ctxGuard (perf.js:74) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `clearRun` | 9 | Yaddaşı silir | startAt (game.js:356); contRun (meta.js:14); metaWin (meta.js:28); shWin (shelter.js:195) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `contSrc` | 11 | Davam etdiriləcək yazını seçir | contRun (lobby.js:18); lobDraw (lobby.js:88); lobCont (lobby.js:114); contBtn (meta.js:12); +1 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `contBtn` | 12 | "Davam et" düyməsi | winNext (direnis.js:76); buildUI (game.js:427); modul səviyyəsi (lobby.js:85); saveRun (meta.js:8); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `menuInfo` | 13 | Menyuda nailiyyət sayı | modul səviyyəsi (endless.js:81); toMenu (game.js:398); modul səviyyəsi (lobby.js:85) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `contRun` | 14 | Yaddaşdan davam etdirir | shRestart (direnis.js:77); act.next (game.js:412); act.cont (game.js:412); act.shel (game.js:412); +3 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lvl` | 17 | Oyunçunun səviyyəsi | LDR.ltec (lobby.js:97); LDR.lskl (lobby.js:101); addXP (meta.js:21); perks (meta.js:26); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lvXp` | 17 | Səviyyə üçün lazım olan təcrübə | LDR.lskl (lobby.js:101); achScreen (meta.js:29) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lvName` | 17 | Səviyyənin adı | LDR.lskl (lobby.js:101); addXP (meta.js:21); achScreen (meta.js:30) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `saveProf` | 20 | Profili yazmağı planlayır | waveUpd (direnis.js:91); enDone (endless.js:52); saveRun (lobby.js:16); loSee (lobby.js:34); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `addXP` | 21 | Təcrübə xalı əlavə edir | waveUpd (direnis.js:91); metaKill (direnis.js:105); enDone (endless.js:51); ach (meta.js:22); +4 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ach` | 22 | Nailiyyət açır | e.onclick (direnis.js:40); waveUpd (direnis.js:91); metaKill (direnis.js:105); enDone (endless.js:52); +7 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toast` | 23 | Bildiriş növbəsi | enDay (endless.js:57); addXP (meta.js:21); ach (meta.js:22); shEnter (shelter.js:76) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updMeta` | 24 | Bildirişlər və profilin yazılması | frame (game.js:476); modul səviyyəsi (lobby.js:35) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `perks` | 26 | Səviyyə üstünlükləri | resetPlayer (game.js:168) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `metaKill` | 27 | Öldürmə statistikası və nailiyyətlər | modul səviyyəsi (direnis.js:105); modul səviyyəsi (endless.js:76); G.onKill (game.js:274) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `metaWin` | 28 | Qələbə mükafatı | updCine (game.js:352) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `achScreen` | 29 | Nailiyyətlər ekranı | act.achv (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `achScreen › mk` | 29 | DOM elementi yaradır | achScreen (meta.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `initNotes` | 40 | Kağız qeydlərin modelləri | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `noteVis` | 44 | Oxunmamış qeydləri göstərir | enStart (endless.js:67); startAt (game.js:356); contRun (meta.js:14) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `noteNear` | 45 | Uzaq qeydləri gizlədir | updMeta (meta.js:25) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `readNote` | 46 | Qeydi oxuyur | interactables (game.js:309) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fxOver` | 52 | Fərdi qrafika seçimləri | applyQ (game.js:152) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layEls` | 62 | Yeri dəyişdirilə bilən elementlər | layApply (meta.js:63); layHit (meta.js:68); layInit (meta.js:76) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layApply` | 63 | Düymələrin yer və ölçüsünü tətbiq edir | resize (game.js:154); buildUI (game.js:418); layFit (meta.js:67); $().onclick (meta.js:82); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layRect` | 65 | Elementin oyun koordinatında düzbucaqlısı | mid (game.js:439); joyHit (game.js:447); layFit (meta.js:67); layHit (meta.js:68); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layFit` | 67 | Elementi ekranda saxlayır | layInit (meta.js:78); size (meta.js:81) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layFit › f` | 67 | Kənara çıxma miqdarı | layFit (meta.js:67) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layHit` | 68 | Üst-üstə düşən düymələri işarələyir | layCar (meta.js:70); layInit (meta.js:78); size (meta.js:81); $().onclick (meta.js:82) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `laySel` | 69 | Düymə seçimi | layCar (meta.js:70); layClose (meta.js:72); layInit (meta.js:77); size (meta.js:81); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layCar` | 70 | Maşın/döyüş düymələri arasında keçid | layOpen (meta.js:71); $().onclick (meta.js:82) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layOpen` | 71 | Düymə redaktorunu açır | buildUI (game.js:412) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layClose` | 72 | Düymə redaktorunu bağlayır | buildUI (game.js:421); layInit (meta.js:82); window.__back (meta.js:86) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit` | 73 | Redaktorun sürüşdürmə hadisələri | buildUI (game.js:427) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `layInit › pt` | 73 | Toxunma koordinatı | layInit (meta.js:75) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › own` | 73 | Hadisə redaktora aiddirmi | stop (meta.js:73); layInit (meta.js:75) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › stop` | 73 | Hadisəni dayandırır | layInit (meta.js:74) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › f` | 80 | Kənara çıxma miqdarı | layInit (meta.js:80) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `layInit › size` | 81 | Düymənin ölçüsünü dəyişir | $().onclick (meta.js:82) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › $().onclick` | 82 | Redaktor paneli düyməsi | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › $().onclick` | 82 | Redaktor paneli düyməsi | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › $().onclick` | 82 | Redaktor paneli düyməsi | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `layInit › $().onclick` | 82 | Redaktor paneli düyməsi | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buzz` | 83 | Vibrasiya | meleeHit (game.js:199); proneOn (game.js:211); moveKeys (game.js:213); vaultOn (game.js:222); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `window.__pause` | 84 | Android onPause çağırışı | Java: MainActivity (evaluateJavascript) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `window.__back` | 86 | Android "geri" düyməsi | Java: MainActivity (evaluateJavascript) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `settTab` | 90 | Parametrlər bölməsi | setTo (lobby.js:115); settUI (meta.js:91) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `settUI` | 91 | Parametrlər ekranının hadisələri | buildUI (game.js:427) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `settUI › r.onclick` | 94 | Parametrləri sıfırlama (iki toxunuş) | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `settInfo` | 95 | Parametrlərdə canlı statistika | frame (game.js:476) | Hə (1×/kadr: parametrlər) | 🟢 Aşağı | ✅ Aktiv |

### `src/minimap.js` — Xəritə və HUD (18)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `mapImg` | 6 | Keçid torundan xəritə şəkli (keşlənir) | drawMap (minimap.js:15); d (town.js:128) | Hərdən (~0,67×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mmL` | 11 | Xəritə üçün mərtəbə | drawMap (minimap.js:13); zoneName (minimap.js:23) | Hərdən (~0,67×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `drawMap` | 13 | Xəritəni çəkir | updMap (minimap.js:25); mapBig (minimap.js:28); mapBig (town.js:22) | Hərdən (~0,33×/kadr) | 🟠 Orta: Canvas 2D, hər 3-cü kadr | ✅ Aktiv |
| `drawMap › to` | 13 | Dünya → xəritə pikseli | drawMap (minimap.js:17) | Hə (18×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `drawMap › cl` | 16 | Nişanı kənarda saxlayır | drawMap (minimap.js:20) | Hə (1,3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `zoneName` | 23 | Cari zonanın adı | modul səviyyəsi (icheri.js:220); updMap (minimap.js:25); mapBig (minimap.js:28); modul səviyyəsi (town.js:21); +1 yer | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mmFit` | 24 | Mini-xəritə canvas ölçüsü | updMap (minimap.js:25) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updMap` | 25 | Mini-xəritəni hər 3-cü kadr çəkir | HUD.upd (game.js:382) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `mapOpen` | 27 | Böyük xəritəni açır | buildUI (game.js:421); hudInit (minimap.js:50) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mapBig` | 28 | Böyük xəritəni çəkir | mapOpen (minimap.js:27); hudInit (minimap.js:50); modul səviyyəsi (town.js:22) | Yox | Yoxdur | 🔴 İstifadə olunmur: town.js:22 onu çağırmadan tam əvəz edir |
| `gunIcons` | 33 | Silah ikonlarını GPU-da çəkib oxuyur | gunIcon (forma.js:18); boot (game.js:497); drawSlots (minimap.js:37) | Yox | 🟠 Sinxron GPU oxuması: yeni silah ikonunda qısa donma | ✅ Aktiv |
| `drawSlots` | 37 | Silah sırası | HUD.upd (game.js:376); layOpen (meta.js:71) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `drawSlots › p2` | 37 | Tapança gizlədilməlidirmi | drawSlots (minimap.js:37) | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `squad` | 42 | Komanda əmrləri | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `muteUI` | 47 | Danışıq səsi düyməsinin görünüşü | muteVo (minimap.js:48); hudInit (minimap.js:50) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `muteVo` | 48 | Danışıq səsini söndürür/açır | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `hudInit` | 49 | HUD düymələrinin hadisələri | buildUI (game.js:427) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `hudInit › f` | 49 | Silah yuvasına toxunuş | hudInit (minimap.js:49) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/motion.js` — Animasiya və ragdoll (28)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `initMotion` | 5 | Motion capture kliplərini açır | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kitRig` | 7 | Skeleti aktyor skeletinə uyğunlaşdırır (keşlənir) | heroLegs (gait.js:7); mApply (motion.js:17); mSpd (motion.js:29); crawlZ (motion.js:53); +2 yer | Hə (29×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `kitRig › J` | 7 | Sümüyün yeri | kitRig (motion.js:7); D (motion.js:8) | Hərdən (~0,27×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `kitRig › D` | 8 | İki sümük arası istiqamət | kitRig (motion.js:8) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mSample` | 10 | Klipdən poza götürür | updHero (actors.js:118); gaPh (gait.js:6); heroLegs (gait.js:7); melPose (gait.js:24); +7 yer | Hə (25×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟠 Orta: klip interpolyasiyası | ✅ Aktiv |
| `mMix` | 13 | İki pozanı qarışdırır | melPose (gait.js:24); mocapZ (motion.js:34); crawlZ (motion.js:56); restM (shelter.js:143) | Hə (9,1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `mTurn` | 15 | Sümüyə əlavə dönmə | dragLeg (motion.js:28); mocapZ (motion.js:42); crawlZ (motion.js:60); restM (shelter.js:145) | Hə (176×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `mApply` | 17 | Pozanı sümüklərə yazır, ayağı yerə oturdur | mocapZ (motion.js:44); crawlZ (motion.js:62); poseBlend (shelter.js:107) | Hə (15×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟠 Orta: sümük kvaternionları | ✅ Aktiv |
| `gaitZ` | 24 | Zombiyə yeriş tərzi seçir | spawnZ (actors.js:31) | Hərdən (~0,32×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `dragLeg` | 27 | Sürünən ayaq | mocapZ (motion.js:35) | Hə (1,9×/kadr: döyüş) | 🟢 Aşağı | ✅ Aktiv |
| `mSpd` | 29 | Klipin təbii sürəti | spawnZ (actors.js:31); mocapZ (motion.js:33) | Hə (9,8×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `mInit` | 30 | Zombinin animasiya vəziyyəti | spawnZ (actors.js:31) | Hərdən (~0,35×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mocapZ` | 31 | Ayaq üstə zombinin animasiyası | animZ (actors.js:80) | Hə (12×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟠 Orta–yüksək: hər zombi üçün 17 sümük | ✅ Aktiv |
| `cH` | 47 | Topuq hündürlüyü interpolyasiyası | crawlZ (motion.js:56) | Hə (6,3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `cMean` | 49 | Klipin orta pozası (keşlənir) | cAmp (motion.js:51) | Hə (4,1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `cAmp` | 51 | Poza genişliyini artırır | heroLegs (gait.js:7); crawlZ (motion.js:56) | Hə (4,1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `crawlZ` | 53 | Sürünən zombinin animasiyası | animZ (actors.js:80) | Hə (3,1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟠 Orta: hər sürünən zombi üçün | ✅ Aktiv |
| `mAct` | 85 | Zərbə vuran qolu tapır (keşlənir) | crawlZ (motion.js:58) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ragInit` | 91 | Ölüm fizikasını (Verlet ragdoll) başladır | hurtZ (actors.js:94) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ragInit › L` | 92 | Sümük uzunluğu | ragInit (motion.js:93) | Hərdən (~0,72×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `rv` | 100 | İki nöqtə arası vektor | ragStep (motion.js:108); fr (motion.js:115); dirQ (motion.js:117) | Hə (35×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `ragStep` | 101 | Ragdoll-un bir addımı | deathZ (motion.js:121) | Hərdən (~0,83×/kadr) | 🟠 Orta: ölüm anında kadrda ən çox 5 addım | ✅ Aktiv |
| `ragStep › fix` | 103 | Məsafə məhdudiyyəti | ragStep (motion.js:105) | Hə (193×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `rfr` | 112 | İki oxdan matris | fr (motion.js:115) | Hə (1,7×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `ragPose` | 114 | Ragdoll-u sümüklərə yazır | deathZ (motion.js:121) | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ragPose › fr` | 115 | Gövdə oriyentasiyası | ragPose (motion.js:116) | Hərdən (~0,83×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ragPose › dirQ` | 117 | Ətrafın istiqaməti | ragPose (motion.js:118) | Hə (3,8×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `deathZ` | 121 | Ölüm fizikasının kadrı (ən çox 5 addım) | animZ (actors.js:78) | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/navi.js` — GPS naviqasiya (11)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `navFlood` | 6 | Yol axtarışı (generator, hissə-hissə işləyir) | navUpd (navi.js:26) | Hə (2,8×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı: kadra 1,6 ms büdcə ilə bölünüb | ✅ Aktiv |
| `navNear` | 12 | Oyunçuya ən yaxın açıq xana | navFlood (navi.js:9); navTrace (navi.js:14); navUpd (navi.js:27) | Hə (2,8×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `navOff` | 13 | Naviqasiyanı söndürür | navUpd (navi.js:22) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navTrace` | 14 | Yol xəttini və dönüşü çıxarır | navUpd (navi.js:28) | Hərdən (~0,1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navTrace › an` | 19 | İstiqamət bucağı | navTrace (navi.js:20) | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navTrace › df` | 19 | Bucaq fərqi | navTrace (navi.js:20) | Hərdən (~0,42×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navTrace › at` | 19 | Yol üzərində m metrdəki nöqtə | navTrace (navi.js:20) | Hərdən (~0,73×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navUpd` | 22 | Naviqasiyanı yeniləyir (kadra 1,6 ms büdcə) | updMap (minimap.js:25) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `navTxt` | 29 | Məsafə mətni | navBar (navi.js:36) | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navDraw` | 30 | Yolu xəritədə çəkir | drawMap (minimap.js:17) | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `navBar` | 33 | Dönüş oxu və qalan yol | drawMap (minimap.js:22) | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/perf.js` — Performans və culling (31)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `ktop` | 7 | Ən yüksək güzəşt pilləsi | window.__trim (cihaz.js:28); adapt (perf.js:36) | Hərdən (~0,07×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ms_` | 8 | Gözləmə vaxtı seçimi | adapt (perf.js:34) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `weakShade` | 11 | Zəif GPU üçün yüngül işıq düsturları | initRender (game.js:41) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `weakShade › body` | 11 | Şeyder funksiyasının gövdəsini əvəz edir | weakShade (perf.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `weakShade › pre` | 18 | Şeyder funksiyasına əlavə | weakShade (perf.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `weakMats` | 27 | Zəif GPU-da əlavə səth xəritələrini çıxarır | boot (game.js:496) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `weakMats › f` | 27 | Bir materialı yüngülləşdirir | weakMats (perf.js:28) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `adReset` | 30 | Adaptiv keyfiyyəti sıfırlayır | cihazUI (cihaz.js:36); applyQ (game.js:153); buildUI (game.js:426) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `adSet` | 31 | Dəqiqlik və güzəşt pilləsini tətbiq edir | pwUpd (cihaz.js:11); window.__trim (cihaz.js:28); adapt (perf.js:36); thUpd (tune.js:75); +1 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `adapt` | 34 | Adaptive Performance: kadr vaxtına görə qərar | frame (game.js:475) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ftAdd` | 42 | Kadr vaxtını yazır | frame (game.js:474) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ftGet` | 43 | FPS və ən pis 1% kadr | frame (game.js:474) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shadowGroups` | 46 | Statik kölgə həndəsəsini 20 m qruplara birləşdirir | boot (game.js:491) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə | ✅ Aktiv |
| `shadowGroups › sm.render` | 53 | Kölgə keçidində təbəqə 5-i açır | bnPre (bench.js:14); msDepth (game.js:99); fs (game.js:105); drawReflection (game.js:109); +7 yer | Hə (20×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `cullShadow` | 55 | Uzaq kölgə qruplarını gizlədir | cullChunks (game.js:455) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `shadowTurn` | 57 | Kölgə və əks olunmanı növbələyir | draw (game.js:136) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `noRefl` | 61 | Obyekti əks olunmadan çıxarır | itemPut (game.js:173) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `warmTex` | 63 | Teksturaları yükləmədə GPU-ya ötürür, mənbəni azad edir | boot (game.js:497) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə: uzun | ✅ Aktiv |
| `warmTex › add` | 63 | Materialdakı teksturaları yığır | warmTex (perf.js:64) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `warmTex › im_` | 66 | DOM şəkil mənbəyidirmi | warmTex (perf.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `warmTex › f` | 67 | Normal xəritələri işarələyir | warmTex (perf.js:67) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctxGuard` | 74 | GPU konteksti itəndə bərpa | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lazyMx` | 76 | Gizli qrupların matris hesabını söndürür | mk (actors.js:25); itemPut (game.js:173) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lazyMx › o.updateMatrixWorld` | 76 | Görünməyən qrupda matris hesablanmır | makeChar (chars.js:36); enShow (endless.js:26); uniBuild (forma.js:6); melPose (gait.js:25); +27 yer | Hə (96×/kadr) | 🟢 Aşağı: gizli qrupları atlayır | ✅ Aktiv |
| `mergeTint` | 78 | Eyni materiallı hissələri birləşdirir | itemMesh (game.js:171); door (world.js:379) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `frcFrame` | 86 | Kadrın frustum, duman və kölgə məlumatı | draw (game.js:136) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `frcSee` | 87 | Kürə kadrdadırmı | animZ (actors.js:76) | Hə (22×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `frcShadow` | 89 | Kölgə silindri kadra düşürmü | F.intersectsObject (perf.js:92) | Hə (65×/kadr: döyüş, menyu, parametrlər, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `frustumInit` | 90 | Dəqiq Frustum Culling-i qurur | boot (game.js:497) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `frustumInit › F.intersectsObject` | 90 | three.js yoxlamasına duman, kölgə və occlusion şərti əlavə edir | frustumInit (perf.js:90) | Hə (1142×/kadr) | 🟠 Orta: obyekt × keçid sayı qədər | ✅ Aktiv |
| `frustumInit › add` | 94 | Hərəkətsiz obyektə sərhəd qutusu | frustumInit (perf.js:95) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/props.js` — Hazır əşyalar və bitkilər (19)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `propLoad` | 5 | Əşya paketini açır | buildProps (props.js:31) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `propLoad › B` | 6 | Base64 → tipli massiv | propLoad (props.js:6) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `prop` | 11 | Paketdən əşya qoyur | buildProps (props.js:39) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora` | 14 | Ağac və otları qurur | buildProps (props.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora › mk` | 15 | Bitki materialı | buildFlora (props.js:15) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora › m.onBeforeCompile` | 17 | Yarpaq normalı düzəlişi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildFlora › m.customProgramCacheKey` | 17 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildFlora › h` | 18 | Hash küyü | T (props.js:18); G (props.js:25); buildFlora (props.js:26); strip (props.js:27) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora › T` | 18 | Ağac qoyur | buildFlora (props.js:20) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora › MAT.grz.customProgramCacheKey` | 24 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildFlora › G` | 25 | Ot dəstəsi qoyur | buildFlora (props.js:26); strip (props.js:27) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildFlora › strip` | 27 | Zolaq boyu ot | buildFlora (props.js:28) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildProps` | 30 | Hazır əşyaları xəritəyə düzür | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildProps › MAT.atmP.onBeforeCompile` | 32 | Bankomat ekranının işığı | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildProps › MAT.atmP.customProgramCacheKey` | 32 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildProps › std` | 34 | Standart material | buildProps (props.js:35) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildProps › r` | 36 | Şeyderdə UV düzbucaqlısı | MAT.cityP.onBeforeCompile (props.js:38); buildProps (props.js:39) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildProps › MAT.cityP.onBeforeCompile` | 38 | Şəhər əşyalarının işığı | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildProps › MAT.cityP.customProgramCacheKey` | 38 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/qumbara.js` — Əl qumbarası (22)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `tkN` | 4 | Qumbara növünün sayı | startAt (endless.js:71); quickThrow (game.js:227); updWeapon (game.js:254); tkCur (qumbara.js:4); +2 yer | Hə (1,3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `tkCur` | 4 | Cari atma silahı | quickThrow (game.js:227); updWeapon (game.js:254); buildUI (game.js:421); drawSlots (minimap.js:37); +1 yer | Hərdən (~0,2×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `tkBoth` | 5 | Hər iki növ varmı | buildUI (game.js:421); tkSwap (qumbara.js:6); tkPress (qumbara.js:8); tkUpd (qumbara.js:9) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `tkSwap` | 6 | Qumbara növünü dəyişir | tkUpd (qumbara.js:9) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tkPress` | 8 | Qumbara düyməsi | press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tkUpd` | 9 | Basıb saxlama vaxtı | frgUpd (qumbara.js:27) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `tkGive` | 10 | Qumbara verir | waveUpd (direnis.js:90); startAt (endless.js:71); take (game.js:176); rayOn (lobby.js:45) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `arsPlace` | 12 | Əvvəlki arsPlace-i bükür: qumbara yerləri | buildItems (game.js:173); modul səviyyəsi (qumbara.js:12) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `resetPlayer` | 13 | Əvvəlki resetPlayer-i bükür: ilkin qumbara | startAt (game.js:356); boot (game.js:496); modul səviyyəsi (qumbara.js:13) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `GUNS.frag` | 14 | Qumbara modeli | take (game.js:176); tkGive (qumbara.js:10); resetPlayer (qumbara.js:13); throwFrag (qumbara.js:24) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.frag › f` | 14 | Tekstura qısaltması | GUNS.frag (qumbara.js:14) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.frag › g` | 15 | Paketdən hissə | GUNS.frag (qumbara.js:15) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fragPose` | 17 | Atış pozası | updVM (weapons.js:146) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `throwFrag` | 21 | Qumbara atır | bnBot (bench.js:25); updWeapon (game.js:260) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `frgUpd` | 27 | Qumbaranın uçuşu və taymeri | updThrown (qumbara.js:56) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `frgHit` | 35 | Yerə dəymə səsi | frgUpd (qumbara.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fragBoom` | 37 | Partlayış: zərər, effekt, səs | bnBot (bench.js:25); frgUpd (qumbara.js:27) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fragBoom › n` | 39 | Hissəcik sayı | fragBoom (qumbara.js:40) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fragBoom › R` | 39 | Təsadüfi ədəd | fragBoom (qumbara.js:40) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `scorch` | 54 | Yanıq ləkəsi | fragBoom (qumbara.js:46); warmExtra (tune.js:48) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updThrown` | 56 | Əvvəlki updThrown-u bükür: frgUpd | tick (game.js:478); modul səviyyəsi (qumbara.js:56) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `clearWorld` | 57 | Əvvəlki clearWorld-ü bükür: qumbaralar | startAt (game.js:356); toMenu (game.js:398); modul səviyyəsi (qumbara.js:57) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/shelter.js` — Sığınacaq hissəsi (91)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `shN` | 11 | Mərhələdə lazım olan əşyalar | left (shelter.js:12); nd (shelter.js:12) | Hə (1×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `cnt` | 12 | Toplanmış əşya sayı | left (shelter.js:12); nd (shelter.js:12); pickM (shelter.js:102); handAct (shelter.js:180) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `left` | 12 | Hələ çatışmayanlar | nearIt (shelter.js:58); updShelter (shelter.js:92) | Hə (1×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `nd` | 12 | Ehtiyac mətni | STG[11].o (shelter.js:59); STG[12].o (shelter.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `bagW` | 13 | Çantanın çəkisi | putBag (shelter.js:15); putCheck (shelter.js:162); invDraw (shelter.js:206) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `total` | 13 | Əşyanın ümumi sayı | totG (shelter.js:13); tasks (shelter.js:65); shInter (shelter.js:153); bestFood (shelter.js:160); +3 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `totG` | 13 | Əşya qrupunun sayı | tasks (shelter.js:65); shInter (shelter.js:153); shareFood (shelter.js:165) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `takeFrom` | 14 | Çantadan götürür | restM (shelter.js:142); shareFood (shelter.js:165); useItem (shelter.js:169); giveItem (shelter.js:171) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `putBag` | 15 | Çantaya qoyur | pickM (shelter.js:102); handAct (shelter.js:180) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `uvBox` | 17 | Atlas UV-li qutu | simesh (shelter.js:23) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `whiteC` | 18 | Ağ təpə rəngi əlavə edir | uvBox (shelter.js:17); L (shelter.js:20); simesh (shelter.js:24) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `simesh` | 20 | Əşyanın modeli (keşlənir) | shItems (shelter.js:35); shInit (shelter.js:47); heldMesh (shelter.js:175) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `simesh › L` | 20 | Fırlanma hissəsi | simesh (shelter.js:22) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shItems` | 27 | Ərzaq və dərmanları rəflərə düzür | shInit (shelter.js:44) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shItems › R` | 27 | Təkrarlanan təsadüfi ədəd (LCG) | scan (shelter.js:28); mix (shelter.js:30) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shItems › scan` | 28 | Rəflərdə uyğun yer axtarır | shItems (shelter.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shItems › mix` | 30 | Siyahını qarışdırır | shItems (shelter.js:31) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shSnap` | 37 | Sığınacaq vəziyyətini yaddaş üçün yığır | checkpoint (game.js:364) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shReset` | 38 | Sığınacaq vəziyyətini sıfırlayır | dmCity (demo.js:13); toMenu (game.js:398); rgGo (range.js:21); shLoad (shelter.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shLoad` | 39 | Sığınacaq vəziyyətini yükləyir | startAt (game.js:358) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shInit` | 44 | Sığınacaq hissəsinin hazırlığı | shLoad (shelter.js:39) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shInit › mk` | 46 | Kürək çantası modeli | shInit (shelter.js:47) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mk › a` | 46 | Çanta hissəsi | mk (shelter.js:46) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shLegs` | 54 | Otura bilən ayaq materialı | uniWear (forma.js:22); shInit (shelter.js:53) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shLegs › m.onBeforeCompile` | 54 | Ayaq şeyderi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `shLegs › m.customProgramCacheKey` | 54 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `shLegs › m.customProgramCacheKey` | 55 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `STG[10].w` | 57 | Mərhələ 10-un hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Hə (2,3×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `nearIt` | 58 | Ən yaxın lazımi əşya | STG[11].w (shelter.js:59); STG[12].w (shelter.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[11].o` | 59 | Mərhələ 11-in mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[11].w` | 59 | Mərhələ 11-in hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[12].o` | 60 | Mərhələ 12-nin mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[12].w` | 60 | Mərhələ 12-nin hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[13].o` | 61 | Mərhələ 13-ün mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[13].w` | 61 | Mərhələ 13-ün hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `inHome` | 62 | Nöqtə mənzildədirmi | mateIn (direnis.js:108); allIn (shelter.js:62); STG[14].o (shelter.js:63); STG[14].w (shelter.js:64); +4 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `allIn` | 62 | Hamı mənzildədirmi | mateIn (direnis.js:108); STG[14].o (shelter.js:63); STG[14].w (shelter.js:64); shInter (shelter.js:154) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `roomN` | 62 | Yoxlanmış otaq sayı | mateIn (direnis.js:108); STG[14].o (shelter.js:63); STG[14].w (shelter.js:64); homeStage (shelter.js:111); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[14].o` | 63 | Mərhələ 14-ün mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[14].w` | 64 | Mərhələ 14-ün hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tasks` | 65 | Qalan ev işləri | STG[15].o (shelter.js:66); STG[15].w (shelter.js:66); shInter (shelter.js:158) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[15].o` | 66 | Mərhələ 15-in mətni | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `STG[15].w` | 66 | Mərhələ 15-in hədəfi | `STG[G.stage]` üzrə: HUD.upd, navUpd, drawMap | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `say` | 67 | Bir dəfəlik replika | shEnter (shelter.js:73); updShelter (shelter.js:94); homeStage (shelter.js:111); safeMode (shelter.js:121); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vox` | 69 | Cihazın səs sintezi ilə oxuma | say (shelter.js:67); restStage (shelter.js:134); shInter (shelter.js:159); sleepUpd (shelter.js:193) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shEnter` | 70 | Sığınacaq mərhələsinə giriş | enter (game.js:296); enterStart (game.js:363) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towCell` | 78 | Binada təsadüfi açıq yer | towEnc (shelter.js:79); towSpawn (shelter.js:80); homeStage (shelter.js:113) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towEnc` | 79 | Mərtəbəyə zombi qoyur | shLoad (shelter.js:42); updShelter (shelter.js:96) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towSpawn` | 80 | Binada çıxış nöqtəsi | director.pos (game.js:280) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updShelter` | 82 | Sığınacaq missiyasının gedişi | updMission (game.js:319) | Hə (1×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `updShelter › S` | 98 | Səs səviyyəsini dəyişir | updShelter (shelter.js:98) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mateSeek` | 99 | Yoldaş əşya axtarır | updShelter (shelter.js:93) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `pickM` | 102 | Yoldaş əşya götürür | updM (actors.js:150) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `poseBlend` | 107 | İki pozanı qarışdırır | updHero (actors.js:118); melPose (gait.js:25); animM (gait.js:28); pickM (shelter.js:103); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `homeStage` | 110 | Mənzilə sığınma mərhələsi | updShelter (shelter.js:97) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `lockHome` | 114 | Qapını kilidləyir | handAct (shelter.js:185) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `safeMode` | 120 | Təhlükəsiz rejim | shEnter (shelter.js:75) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `goRest` | 123 | Yoldaşı istirahət yerinə göndərir | restStage (shelter.js:128); restM (shelter.js:142); startSleep (shelter.js:190) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `restStage` | 124 | İstirahət mərhələsi | updShelter (shelter.js:97) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `restM` | 139 | Yoldaşın istirahət pozası | updM (actors.js:124) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `isBusy` | 150 | Əməliyyat gedirmi | shInter (shelter.js:151) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `shInter` | 151 | Sığınacaqda qarşılıqlı əlaqə | interactables (game.js:310) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bestFood` | 160 | Yeməyə uyğun əşya | shInter (shelter.js:153); shareFood (shelter.js:165) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `grab` | 161 | Əşyanı götürür | shInter (shelter.js:152) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `putCheck` | 162 | Çantada yer varmı | grab (shelter.js:161) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `standUp` | 163 | Ayağa qalxır | shInter (shelter.js:153); shPre (shelter.js:187) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `sitDown` | 164 | Oturur | shInter (shelter.js:156) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shareFood` | 165 | Yeməyi bölüşür | shInter (shelter.js:157) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `doAct` | 168 | Əl əməliyyatını başladır | shInter (shelter.js:154); grab (shelter.js:161); useItem (shelter.js:169) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `useItem` | 169 | Əşyanı istifadə edir | shInter (shelter.js:153); a.onclick (shelter.js:208) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `applyUse` | 170 | Əşyanın təsirini tətbiq edir | handAct (shelter.js:185) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `giveItem` | 171 | Əşyanı yoldaşa verir | b.onclick (shelter.js:208) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mixC` | 173 | Barmaq bükülməsini qarışdırır | handAct (shelter.js:179) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `handPose` | 174 | Əli verilmiş yerə qoyur | handAct (shelter.js:179) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `heldMesh` | 175 | Əldəki əşyanın modeli | handAct (shelter.js:178) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `handAct` | 176 | Əl əməliyyatlarının animasiyası | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `handAct › up` | 178 | Yer interpolyasiyası | handAct (shelter.js:181) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shPre` | 187 | Oturma vəziyyəti (oyunçudan əvvəl) | tick (game.js:478) | Hə (1×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `startSleep` | 190 | Yuxuya gedir | shInter (shelter.js:158) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `sleepUpd` | 191 | Yuxu səhnəsi | restStage (shelter.js:135) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `clkT` | 194 | Saat mətni | dayUpd (direnis.js:47); sleepUpd (shelter.js:191); shHud (shelter.js:210) | Hərdən (~0,07×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `shWin` | 195 | Sığınacaq hissəsinin sonu | modul səviyyəsi (direnis.js:78); restStage (shelter.js:135) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `fov105` | 197 | 105° baxış bucağı hesabı | updPlayer (game.js:246) | Hə (1×/kadr: sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `dayFx` | 199 | Gün işığı və səma | tick (game.js:487); modul səviyyəsi (icheri.js:222) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `dayOut` | 201 | Gündüz işığı parametrləri | dayFx (shelter.js:199) | Hə (1×/kadr: döyüş, şəhər mərkəzi) | 🟢 Aşağı | ✅ Aktiv |
| `invOpen` | 204 | Çanta ekranını açır | buildUI (game.js:421); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `invDraw` | 205 | Çanta ekranını çəkir | invOpen (shelter.js:204); b.onclick (shelter.js:208) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `invDraw › mk` | 205 | DOM elementi yaradır | invDraw (shelter.js:206) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `invDraw › a.onclick` | 208 | Düymə: istifadə et | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `invDraw › b.onclick` | 208 | Düymə: yoldaşa ver | DOM: klik | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `shHud` | 210 | Sığınacaq göstəriciləri (10 kadrda bir) | tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/solid.js` — Çatışmayan toqquşmalar (1)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `solidFix` | 5 | Görünən əşyalara çatışmayan toqquşma qutuları əlavə edir | boot (game.js:491); modul səviyyəsi (icheri.js:213); modul səviyyəsi (town.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/tower.js` — 9 mərtəbəli bina və aptek (64)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `inTow` | 5 | Nöqtə binadadırmı | edgeKeep (game.js:252); mmL (minimap.js:11); towVis (tower.js:12); groundY (world.js:164); +4 yer | Hə (52×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `stR` | 7 | Pilləkən nisbəti | STG[13].w (shelter.js:61); updShelter (shelter.js:96); towL (tower.js:8); towC (tower.js:9) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towL` | 8 | Mərtəbə nömrəsi | mmL (minimap.js:11); STG[13].o (shelter.js:61); STG[13].w (shelter.js:61); towSpawn (shelter.js:80); +4 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towC` | 9 | Mərtəbədə döşəmə hündürlüyü | towCell (shelter.js:78); towY (tower.js:10); navInit (world.js:190); navPatch (world.js:213) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towY` | 10 | Binada döşəmə hündürlüyü | groundY (world.js:164) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towVis` | 12 | Çəkiləcək mərtəbə | cullChunks (game.js:455); updTow (tower.js:79) | Hərdən (~0,22×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `medAtlas` | 16 | Aptek atlası | towMats (tower.js:27) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `medAtlas › T` | 16 | Sığana qədər kiçilən yazı | medAtlas (tower.js:18) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `medAtlas › C` | 17 | Atlas xanası | medAtlas (tower.js:18) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `medAtlas › rug` | 25 | Xalça naxışı | medAtlas (tower.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `towMats` | 27 | Bina materialları | buildTower (tower.js:114); buildAptek (tower.js:169) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mbox` | 31 | Atlas UV-li qutu | buildAptek (tower.js:181) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF` | 33 | Yerli çərçivə köməkçiləri | FN.sofa (tower.js:36); FN.chair (tower.js:37); FN.table (tower.js:38); FN.bed (tower.js:39); +15 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF › at` | 33 | Yerli → dünya koordinatı | LF (tower.js:33); b (tower.js:33); r (tower.js:33); y (tower.js:33); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF › b` | 33 | Yerli qutu | qaytarılan obyektin metodu kimi (F.b, K.b) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF › r` | 33 | Yerli yumru qutu | qaytarılan obyektin metodu kimi (F.r, K.r) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF › y` | 33 | Yerli silindr | LF (tower.js:33); b (tower.js:33); r (tower.js:33); c (tower.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `LF › c` | 33 | Yerli toqquşma qutusu | at (tower.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.sofa` | 36 | Divan | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:103) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.chair` | 37 | Stul | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:98); buildTower (tower.js:138) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.table` | 38 | Masa | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:98) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.bed` | 39 | Çarpayı | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:100) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.ward` | 40 | Şkaf | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:100) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.books` | 41 | Kitab rəfi | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:105) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.tv` | 42 | Televizor | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:104) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.kitchen` | 43 | Mətbəx mebeli | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:98) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.frig` | 47 | Soyuducu | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:98) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.wc` | 48 | Tualet | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.tub` | 49 | Vanna | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.basin` | 50 | Əlüzyuyan | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.rug` | 51 | Xalça | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:100) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.pic` | 52 | Şəkil | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:101) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.rad` | 53 | Radiator | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:109) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.curt` | 54 | Pərdə | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:109) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.rod` | 55 | Pərdə borusu | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:109) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `FN.box1` | 56 | Karton qutu | tower.js: flat (ad üzrə `FN[...]`); flat (tower.js:110); buildTower (tower.js:138); buildShelterFlat (tower.js:162) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tw` | 59 | Divar parçası | S (tower.js:61); buildTower (tower.js:122) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `wallH` | 61 | Qapı boşluqlu divar | wx (tower.js:90); wz (tower.js:90); buildTower (tower.js:120) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `wallH › S` | 61 | Divar parçası qısaltması | wallH (tower.js:61) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `sdoor` | 65 | Açılan qapı yaradır | flat (tower.js:112); buildTower (tower.js:148) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `sdoor › mk` | 65 | Qapı hissəsi | sdoor (tower.js:68) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `setDoor` | 77 | Qapını açır/bağlayır, keçid torunu yeniləyir | handAct (shelter.js:181) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updTow` | 78 | Bina qapıları, işıqları, görünən mərtəbə | tick (game.js:487) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `tlight` | 80 | Bina işığı | shInit (shelter.js:51); flat (tower.js:110); buildTower (tower.js:133); candle (tower.js:157); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kitRoom` | 83 | Sığınacaq mətbəxi | flat (tower.js:98) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kitRoom › kc` | 83 | Mətbəx toqquşma qutusu | kitRoom (tower.js:85) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `kitVis` | 86 | Mətbəxin görünməsi | updTow (tower.js:79) | Hərdən (~0,13×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `flat` | 89 | Bir mənzil qurur | buildTower (tower.js:143) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `flat › Z` | 89 | Yerli Z | wx (tower.js:90); wz (tower.js:90); flat (tower.js:92) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `flat › R` | 89 | Yerli dönmə | flat (tower.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `flat › wx` | 90 | X boyu divar | flat (tower.js:93) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `flat › wz` | 90 | Z boyu divar | flat (tower.js:93) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildTower` | 114 | 9 mərtəbəli binanı qurur | buildWorld (world.js:377) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildTower › G0` | 114 | Boş funksiya (x → x), heç yerdə çağırılmır | dinamik çağırış | Yox | Yoxdur | 🔴 İstifadə olunmur: heç yerdə çağırılmır |
| `buildTower › slab` | 117 | Döşəmə plitəsi | buildTower (tower.js:117) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildTower › P` | 141 | Suvaq parçası | buildTower (tower.js:141) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildTower › bx` | 149 | Giriş hissəsi | buildTower (tower.js:149) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildShelterFlat` | 157 | Sığınacaq mənzilinin əşyaları | buildTower (tower.js:154) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildShelterFlat › Z` | 157 | Yerli Z | buildShelterFlat (tower.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildShelterFlat › candle` | 157 | Şam | lan (tower.js:158); buildShelterFlat (tower.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildShelterFlat › lan` | 158 | Fənər | buildShelterFlat (tower.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `medRow` | 167 | Dərman rəfi sırası | medRack (tower.js:168); buildAptek (tower.js:176) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `medRack` | 168 | Dərman rəfi | buildAptek (tower.js:177) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildAptek` | 169 | Apteki qurur | buildWorld (world.js:377) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/town.js` — Şəhər mərkəzi (54)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `ctSide` | 9 | Nöqtə səkidədirmi | groundY (town.js:10) | Hə (15×/kadr: şəhər mərkəzi) | 🟢 Aşağı | ✅ Aktiv |
| `groundY` | 10 | Əvvəlki groundY-i bükür: mərkəz | spawnZ (actors.js:27); mateWarp (actors.js:151); arsPlace (arsenal.js:53); bnPut (bench.js:11); +67 yer | Hə (51×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `ctNav` | 11 | Mərkəzin keçid toru | ctSet (town.js:15); ctWarm (town.js:125) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ctSet` | 15 | Əsas xəritə ↔ mərkəz keçidi | mapWarm (town.js:128); ctTo (town.js:129); startAt (town.js:137); toMenu (town.js:138) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ctAt` | 18 | Hansı xəritədəyik | enNew (endless.js:47); enUpd (endless.js:59); STG[5].o (endless.js:63); STG[5].w (endless.js:64); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildNav` | 19 | Əvvəlki buildNav-ı bükür | dmAt (demo.js:10); wavePrep (direnis.js:84); openDoor (game.js:302); startAt (game.js:358); +7 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `cityEv` | 20 | Əvvəlki cityEv-i bükür | updMission (game.js:323); modul səviyyəsi (town.js:20) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `zoneName` | 21 | Əvvəlki zoneName-i bükür | modul səviyyəsi (icheri.js:220); updMap (minimap.js:25); mapBig (minimap.js:28); modul səviyyəsi (town.js:21); +1 yer | Hərdən (~0,33×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `mapBig` | 22 | Əvvəlki mapBig-i bükür | mapOpen (minimap.js:27); hudInit (minimap.js:50); modul səviyyəsi (town.js:22) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadPhotos` | 25 | Əvvəlki loadPhotos-u bükür | boot (game.js:491); modul səviyyəsi (icheri.js:9); modul səviyyəsi (town.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex` | 28 | 14+ qatlı fasad teksturası (DataArrayTexture) çəkir | ctMat (town.js:70) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › mk` | 28 | Kətan yaradır | ctTex (town.js:28) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › R` | 29 | Təkrarlanan təsadüfi ədəd (LCG) | win (town.js:33); brick (town.js:39); dirt (town.js:40); shop (town.js:45); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › r` | 29 | Düzbucaqlı | ph (town.js:30); win (town.js:33); ac (town.js:38); brick (town.js:39); +4 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › gl` | 29 | Parlaqlıq maskası | win (town.js:33) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › lg` | 29 | Xətti rəng keçidi | sh (town.js:31); win (town.js:33); ac (town.js:38); shop (town.js:42); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › ph` | 30 | Foto fon | cor (town.js:50); pl (town.js:52); ctTex (town.js:53) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › sh` | 31 | Kölgə zolağı | win (town.js:37); shop (town.js:49); cor (town.js:50); ctTex (town.js:60) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › win` | 33 | Pəncərə | shop (town.js:46); ctTex (town.js:57) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › ac` | 38 | Kondisioner | ctTex (town.js:57) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › brick` | 39 | Kərpic | ctTex (town.js:55) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › dirt` | 40 | Çirk | ctTex (town.js:53) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › shop` | 41 | Vitrin | ctTex (town.js:65) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › cor` | 50 | Karniz | ctTex (town.js:65) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › pl` | 52 | Suvaq fonu | ctTex (town.js:55) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTex › t.onUpdate` | 68 | Ötürüləndən sonra mənbəni azad edir | three.js: tekstura ötürüləndən sonra | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ctMat` | 70 | Mərkəzin materialı | ctBuild (town.js:101) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctMat › m.onBeforeCompile` | 73 | Qat seçən şeyder | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ctMat › m.customProgramCacheKey` | 100 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ctBuild` | 101 | Mərkəzin həndəsəsini qurur | buildHeli (town.js:120) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctBuild › t` | 101 | İkilik blokdan massiv | ctBuild (town.js:101) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctCars` | 106 | Mərkəzin maşınları | ctBuild (town.js:104) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctCars › R` | 106 | Təkrarlanan təsadüfi ədəd (LCG) | ctCars (town.js:107) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctVis` | 108 | Mərkəz parçalarının məsafəyə görə görünməsi | ctSet (town.js:16); cullChunks (town.js:109) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `cullChunks` | 109 | Əvvəlki cullChunks-ı bükür: ctVis | bnPut (bench.js:11); zoneFx (game.js:456); icGo (icheri.js:226); modul səviyyəsi (town.js:109); +2 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `row` | 111 | Küçə lampası sırası | modul səviyyəsi (town.js:111) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `solidFix` | 112 | Əvvəlki solidFix-i bükür: mərkəz toqquşması | boot (game.js:491); modul səviyyəsi (icheri.js:213); modul səviyyəsi (town.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctProps` | 115 | Küçə lampaları | ctBuild (town.js:104) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctProps › inst` | 115 | InstancedMesh yaradır (GPU Instancing) | ctProps (town.js:116) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctProps › A` | 115 | Lampa hissəsinin matrisi | ctProps (town.js:116) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildHeli` | 120 | Əvvəlki buildHeli-ni bükür: ctBuild | boot (game.js:493); modul səviyyəsi (town.js:120) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctFree` | 123 | Keçid icazəlidirmi | interactables (town.js:133) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ctWarm` | 125 | Mərkəz və İçərişəhəri GPU-ya əvvəlcədən ötürür | boot (game.js:497) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mapWarm` | 128 | Xəritə şəkillərini yükləmədə hazırlayır | boot (game.js:497) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `mapWarm › d` | 128 | Xəritə şəklini bir dəfə çəkir | mapWarm (town.js:128) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ctTo` | 129 | Metro ↔ mərkəz köçürülmə | bnNext (bench.js:9); lobEnd (lobby.js:113); updMission (town.js:135) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `ctGo` | 132 | Keçidi qaralma ilə başladır | interactables (town.js:133) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `interactables` | 133 | Əvvəlki interactables-i bükür: tunel | modul səviyyəsi (endless.js:75); tick (game.js:480); modul səviyyəsi (town.js:133) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `interactables › D` | 133 | Oyunçuya məsafə | interactables (town.js:133) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `updMission` | 135 | Əvvəlki updMission-u bükür: keçid | modul səviyyəsi (endless.js:74); tick (game.js:478); modul səviyyəsi (icheri.js:223); modul səviyyəsi (town.js:135) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `s.o` | 136 | Mərkəzdə tapşırıq mətni | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `s.w` | 136 | Mərkəzdə hədəf nöqtəsi | spawnZ (actors.js:31); updHero (actors.js:118); holdGun (actors.js:180); arsSwap (arsenal.js:44); +91 yer | Hə (2,3×/kadr: döyüş, şəhər mərkəzi, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `startAt` | 137 | Əvvəlki startAt-ı bükür | bnNext (bench.js:9); dmCity (demo.js:13); dmHome (demo.js:14); shRestart (direnis.js:77); +16 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `toMenu` | 138 | Əvvəlki toMenu-nu bükür | modul səviyyəsi (demo.js:19); modul səviyyəsi (direnis.js:104); modul səviyyəsi (endless.js:73); buildUI (game.js:412); +5 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/tps.js` — 3-cü şəxs və oturma (11)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `tpWant` | 6 | 3-cü şəxs kamerası istənilirmi | tpCam (tps.js:9) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `tpStop` | 7 | 3-cü şəxs görünüşünü söndürür | tick (game.js:486); tpCam (tps.js:9) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `layTo` | 8 | Xarakterin render təbəqəsi | clearWorld (game.js:355); tpStop (tps.js:7); tpCam (tps.js:20); seatPose (tps.js:33) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `tpCam` | 9 | 3-cü şəxs kamerası | tick (game.js:483) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `aimDir` | 22 | Nişan istiqaməti | enSee (endless.js:43); shoot (game.js:188); interactables (game.js:305) | Hərdən (~0,25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `heroGun` | 24 | Qəhrəmanın əlindəki silah modeli | updHero (actors.js:118); clearWorld (game.js:355); startAt (lobby.js:39); toMenu (lobby.js:66); +2 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `heroTP` | 25 | Qəhrəmanın 3-cü şəxs görünüşü | updHero (actors.js:118) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `heroPt` | 29 | Qəhrəmanın silahındakı nöqtə | shoot (game.js:191); eject (weapons.js:154) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `seatPose` | 33 | Maşında oturma pozası | carSeats (tps.js:37) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `seatOff` | 36 | Oturmadan çıxır | carExit (vehicles.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carSeats` | 37 | Maşındakı hamını yerləşdirir | carEnter (vehicles.js:24); carUpd (vehicles.js:66) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/tune.js` — Cihaza uyğunlaşma (25)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `curQ` | 3 | Cari keyfiyyət rejimi | bnStart (bench.js:8); bnEnd (bench.js:29); qxOver (cihaz.js:5); pwUpd (cihaz.js:11); +7 yer | Hərdən (~0,1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `fLim` | 5 | FPS həddi | bnPre (bench.js:15); bnEnd (bench.js:29); buildUI (game.js:426); frame (game.js:473); +2 yer | Hərdən (~0,07×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `andr` | 6 | Android körpüsündən JSON oxuyur | bnMem (bench.js:5); bnStart (bench.js:8); modul səviyyəsi (tune.js:7) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `etcInit` | 31 | ETC2 GPU sıxışdırıcısını hazırlayır | warmTex (perf.js:67) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `etcInit › s` | 31 | Şeyder yığır | etcInit (tune.js:31) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `texZip` | 34 | Teksturaları GPU-da ETC2-yə sıxışdırır | warmTex (perf.js:70) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə: GPU sıxışdırması | ✅ Aktiv |
| `warmExtra` | 48 | Az işlənən şeyderləri əvvəlcədən yığır | boot (game.js:497); warmDraw (tune.js:71) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ocInit` | 52 | Occlusion Culling sorğularını hazırlayır | boot (game.js:497) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ocInit › o.onBeforeRender` | 53 | Sorğunu başladır | three.js: obyekt çəkiləndə | Hə (7,7×/kadr: döyüş, menyu, parametrlər, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `ocInit › o.onAfterRender` | 53 | Sorğunu bitirir | three.js: obyekt çəkiləndə | Hə (7,7×/kadr: döyüş, menyu, parametrlər, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `ocSee` | 55 | Obyekt gizlidirmi | F.intersectsObject (perf.js:93) | Hə (324×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ocRun` | 57 | Sorğuları göndərir, cavabları oxuyur | draw (game.js:138) | Hə (1×/kadr) | 🟢 Aşağı: kadra 28 sorğu | ✅ Aktiv |
| `ocFrame` | 60 | Occlusion Culling-in kadr hazırlığı | draw (game.js:136) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `matUpd` | 62 | Sabit obyektlərin matris hesabını azaldır | draw (game.js:136) | Hə (1×/kadr) | 🟢 Yükü azaldır | ✅ Aktiv |
| `zBk` | 64 | Məsafə qatı | weakSort (tune.js:65) | Hə (3711×/kadr) | 🟢 Aşağı, amma minlərlə dəfə (yalnız zəif çip) | ✅ Aktiv |
| `pgId` | 64 | Şeyder proqramının nömrəsi | weakSort (tune.js:65) | Hə (2457×/kadr) | 🟢 Aşağı, amma minlərlə dəfə (yalnız zəif çip) | ✅ Aktiv |
| `weakSort` | 65 | Zəif GPU-da çəkiliş sırası | initRender (game.js:41) | Hə (1864×/kadr) | 🟠 Orta: yalnız zəif çipdə, sıralama müqayisəsi | ✅ Aktiv |
| `qwSig` | 67 | İşıq/kölgə quruluşunun imzası | boot (game.js:497); qWarm (tune.js:68) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `qWarm` | 68 | Rejim dəyişəndə şeyderləri pərdə arxasında yığır | applyQ (game.js:153) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `qWarm › w` | 68 | Gözləmə | qWarm (tune.js:69) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |
| `warmDraw` | 71 | Bütün material variantlarını bir dəfə çəkir | qWarm (tune.js:69) | Yox | 🔴 Yükləmədə/rejim dəyişəndə: bütün şeyderlər | ✅ Aktiv |
| `thUpd` | 75 | İstilik vəziyyətinə görə keyfiyyəti endirir | frame (game.js:473) | Hə (1×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `bmGet` | 77 | Saxlanmış telefon ölçüsünü oxuyur | bnEnd (bench.js:29); statDev (bench.js:36); firstBench (tune.js:78) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `firstBench` | 78 | İlk açılışda telefonun gücünü ölçüb rejim seçir | boot (game.js:497) | Yox (əsasən yükləmədə) | 🔴 Yalnız ilk açılışda: bilərəkdən sinxron ölçü | ✅ Aktiv |
| `firstBench › run` | 79 | Bir rejimdə GPU vaxtını ölçür | firstBench (tune.js:80) | Yox | 🟢 Aşağı (hadisə) | ⚪ Çağırış yolu var, sınaqda icrası görünməyib |

### `src/vehicles.js` — Sürülən maşın və texnika (27)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `vPart` | 5 | Maşın hissəsi | buildVehicles (vehicles.js:8); heliModel (vehicles.js:100) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildVehicles` | 6 | Sürülən maşını və zirehli texnikanı qurur | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carDir` | 18 | Maşının istiqaməti | carUpd (vehicles.js:54) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carPose` | 19 | Maşının yeri və dönməsi | carPark (vehicles.js:20); carUpd (vehicles.js:57) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carPark` | 20 | Maşını saxlayır, toqquşma qutusu qoyur | buildVehicles (vehicles.js:17); carExit (vehicles.js:26); carReset (vehicles.js:29) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carOk` | 22 | Maşın üçün yer keçilə biləndirmi | put (vehicles.js:27); carUpd (vehicles.js:54) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carEnter` | 23 | Maşına minmə | interactables (game.js:306) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carExit` | 26 | Maşından düşmə | dmGo (demo.js:32); interactables (game.js:305); rgGo (range.js:21); carReset (vehicles.js:29); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carExit › put` | 27 | Düşmə yeri seçir | carExit (vehicles.js:28) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carReset` | 29 | Maşını ilkin yerinə qaytarır | clearWorld (game.js:355) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carDash` | 32 | Sürət paneli | carEnter (vehicles.js:25); carUpd (vehicles.js:73) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carDash › t` | 32 | Dəyişən yazını yeniləyir | carDash (vehicles.js:32) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carEsp` | 33 | Sürüşmə nəzarəti | press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carCam` | 35 | Maşın kamerası | camNext (game.js:123); press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carThr` | 37 | Qaz səsi | carUpd (vehicles.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carThr › kill` | 37 | Səsi söndürür | carThr (vehicles.js:38) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carBrk` | 41 | Əyləc səsi | carUpd (vehicles.js:60) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carHorn` | 45 | Siqnal səsi | carUpd (vehicles.js:73) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carHush` | 47 | Maşın səslərini söndürür | carExit (vehicles.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carOut` | 48 | Düşmə düyməsi | press (game.js:437) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carUpd` | 49 | Maşının fizikası, kamerası, zombi vurması | updPlayer (game.js:232) | Hə (yalnız maşında) | 🟠 Orta: maşında hər kadr | ✅ Aktiv |
| `carHit` | 75 | Toqquşma səsi və zərər | carUpd (vehicles.js:55) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `avSeat` | 81 | Texnikada oturacaq nöqtəsi | avUpd (vehicles.js:90) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `avOff` | 82 | Yoldaş texnikadan düşür | avUpd (vehicles.js:85) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `avUpd` | 83 | Yoldaş pulemyotla atəş açır | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `avFire` | 92 | Pulemyot atəşi | avUpd (vehicles.js:91) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `heliModel` | 100 | Helikopter modeli | buildHeli (game.js:340) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |

### `src/viewmodel.js` — Silah/qol modelləri (44)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `glbData` | 6 | GLB şəkillərini data-URI edir | loadGLB (viewmodel.js:9) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadGLB` | 9 | GLB modeli oxuyur | loadLan (viewmodel.js:14); loadPs (viewmodel.js:18); loadLt (viewmodel.js:21); loadVM (viewmodel.js:23); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `vmTex` | 11 | Silah teksturasını kiçildir | loadLan (viewmodel.js:14); loadPs (viewmodel.js:18); loadLt (viewmodel.js:21); loadVM (viewmodel.js:24); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bakeGeo` | 12 | Həndəsəni hopdurur | loadLan (viewmodel.js:14); loadPs (viewmodel.js:18); loadLt (viewmodel.js:21); loadVM (viewmodel.js:24); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLan` | 14 | Fənər modeli | loadVM (viewmodel.js:23) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lantern` | 15 | Fənər qoyur | lan (tower.js:158); buildWorld (world.js:297) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `set` | 16 | Hissələri materiala görə qruplaşdırır | GUNS.pistol (viewmodel.js:19); GUNS.shotgun (viewmodel.js:22); GUNS.rifle (viewmodel.js:27) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadPs` | 18 | Tapança modeli | loadVM (viewmodel.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadPs › GUNS.pistol` | 19 | Tapança qurucusu | startAt (game.js:356); updVM (weapons.js:139) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLt` | 21 | Ov tüfəngi modeli | loadVM (viewmodel.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadLt › GUNS.shotgun` | 22 | Ov tüfəngi qurucusu | STG.w (game.js:290); STG[10].w (shelter.js:57) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadVM` | 23 | Silah və əl modellərini yükləyir | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadVM › GUNS.rifle` | 27 | M4 qurucusu | initAudio (audio.js:20); bnBot (bench.js:24) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadCarb` | 32 | Animasiyalı karabin | loadVM (viewmodel.js:26) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadCarb › c.at` | 33 | Klipi vaxta qoyur | updM (actors.js:135); animM (actors.js:170); sound (audio.js:80); bnText (bench.js:32); +18 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `loadCarb › bx` | 34 | Hissənin qutusu | loadCarb (viewmodel.js:34); at (viewmodel.js:36) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadCarb › at` | 36 | Hissənin mərkəzi | loadCarb (viewmodel.js:36); GUNS.carb (viewmodel.js:37) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadCarb › GUNS.carb` | 37 | Karabin qurucusu | boot (game.js:493); loadCarb (viewmodel.js:32); carbAnim (viewmodel.js:38); buildArms (viewmodel.js:59) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbAnim` | 38 | Karabinin klip vaxtı | updVM (weapons.js:140) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `buildArms` | 43 | Skeletli qolları qurur | buildHands (hands.js:21) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › wp` | 43 | Sümüyün yeri | fr (viewmodel.js:45); buildArms (viewmodel.js:46); H.rel (viewmodel.js:49) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › fr` | 45 | Ovuc çərçivəsi | buildArms (viewmodel.js:46) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › H.rel` | 49 | Sümüyün ovuca nisbəti | chain (viewmodel.js:51); buildArms (viewmodel.js:54); carbRig (viewmodel.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › chain` | 51 | Barmaq zənciri | buildArms (viewmodel.js:52) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › q` | 56 | Sümüyün dönməsi | buildArms (viewmodel.js:52) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildArms › bs` | 57 | Oxdan dönmə | buildArms (viewmodel.js:58) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `abas` | 67 | İki oxdan kvaternion | armTail (viewmodel.js:85) | Hə (4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `placeArm` | 68 | Qolu silaha yerləşdirir | placeHand (hands.js:74); carbArms (viewmodel.js:103) | Hə (2×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `armIK` | 76 | Çiyin-dirsək IK | placeArm (viewmodel.js:75); carbArms (viewmodel.js:109) | Hə (2×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `armIK › at` | 79 | Dirsəyin yeri | armIK (viewmodel.js:80) | Hə (32×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `armTail` | 84 | Qol sümüklərini yazır | armIK (viewmodel.js:82) | Hə (2×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `carbRig` | 92 | Karabin klipini yeni qollara bağlayır | buildArms (viewmodel.js:59) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbRig › q` | 93 | Sümüyün sakit dönməsi | carbRig (viewmodel.js:96) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbRig › p` | 93 | Sümüyün sakit yeri | carbRig (viewmodel.js:95) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbRig › fr` | 94 | Çərçivə dönməsi | carbRig (viewmodel.js:101) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbRig › H.cr.o` | 96 | Sümük axtarışı | upApply (direnis.js:28); upVis (direnis.js:30); modul səviyyəsi (direnis.js:92); HUD.upd (game.js:376); +11 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carbRig › ws` | 98 | Sümüyün dünya yeri | carbRig (viewmodel.js:98) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `carbArms` | 103 | Karabin qolları | updVM (weapons.js:150) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `carbArms › get` | 105 | Sümüyün yeri | carbArms (viewmodel.js:106) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `gripsArm` | 112 | Silah üçün tutuş pozası | gripsFor (hands.js:57) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fireCv` | 126 | Atəş geri təpmə əyrisi | updVM (weapons.js:124) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vmLayer` | 129 | Silahı ayrıca təbəqəyə qoyur | upVis (direnis.js:35); boot (game.js:493); heldMesh (shelter.js:175); handAct (shelter.js:180); +1 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `vmLights` | 130 | İşıqları silah təbəqəsinə açır | applyQ (game.js:153) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `drawVM` | 131 | Silahı ayrıca kamera ilə çəkir | draw (game.js:138) | Hə (1×/kadr) | 🟠 Orta: ayrıca render keçidi | ✅ Aktiv |

### `src/voice.js` — Dublyaj və ratsiya (22)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `voKey` | 19 | Mətn → səs yazısı açarı | voWait (voice.js:40); speak (voice.js:43) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `loadVoices` | 20 | Səs yazılarını qeydə alır | initAudio (audio.js:17) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `voHas` | 22 | Səs yazısı varmı | voWait (voice.js:40); speak (voice.js:43) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `voGet` | 23 | Səsi açıb verir (son yazılar keşdə) | speak (voice.js:45) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `voTrim` | 24 | Səs keşini kiçildir | window.__trim (cihaz.js:28); voGet (voice.js:23) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioChain` | 27 | Ratsiya səs zənciri | radioIn (voice.js:35) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `radioChain › f` | 27 | Süzgəc düyünü | radioChain (voice.js:29) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `radioBufs` | 31 | Xışıltı və çıqqıltı | radioIn (voice.js:35) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `radioBufs › mk` | 31 | Səs buferi | radioBufs (voice.js:32) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `radioBufs › n` | 31 | Ağ küy | radioBufs (voice.js:32) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `radioTail` | 33 | Ratsiyanın əvvəl və son səsi | speak (voice.js:45) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioTail › g` | 33 | Səviyyə düyünü | radioTail (voice.js:33) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioTail › S` | 33 | Mənbə düyünü | radioTail (voice.js:34) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioTail › n.onended` | 34 | Düyünü ayırır | WebAudio: səs bitəndə | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioTail › e.onended` | 34 | Düyünü ayırır | WebAudio: səs bitəndə | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `radioIn` | 35 | Ratsiya girişi (bir dəfə qurulur) | speak (voice.js:45) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `voOff` | 36 | Danışığı və növbəni söndürür | dmGo (demo.js:33); wavePrep (direnis.js:84); clearWorld (game.js:355); rgGo (range.js:24) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `voCut` | 37 | Cari replikanı kəsir | voOff (voice.js:36); speak (voice.js:43) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `voWait` | 40 | Replika növbəyə düşürmü | HUD.say (game.js:369) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `voNext` | 41 | Növbəti replika | HUD.say (game.js:369); off (voice.js:44) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `speak` | 43 | Replikanı səsləndirir | HUD.say (game.js:369) | Hərdən (~0,05×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `speak › off` | 44 | Replikanın sonu | speak (voice.js:45) | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |

### `src/weapons.js` — Silahlar və poza (37)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `isTK` | 17 | Atılan silahdırmı | ammo0 (game.js:167); equip (game.js:183); updWeapon (game.js:262); buildUI (game.js:421); +4 yer | Hə (1,8×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `isCon` | 17 | Sərf olunan əşyadırmı | equip (game.js:183); cycle (game.js:184); rayOff (game.js:272); boot (game.js:497); +4 yer | Hə (1,4×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `gunMats` | 19 | Silah materialları | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gunMats › one` | 22 | Tekstura nüsxəsi | gunMats (weapons.js:22) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ext` | 23 | Çəkilmiş profil | GUNS.pistol (weapons.js:29); GUNS.rifle (weapons.js:32); GUNS.smg (weapons.js:36); GUNS.shotgun (weapons.js:39); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rb` | 24 | Yumru qutu | GUNS.pistol (weapons.js:29); GUNS.rifle (weapons.js:32); GUNS.smg (weapons.js:36); GUNS.shotgun (weapons.js:39); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cz` | 25 | Z boyu silindr | arsGun (arsenal.js:41); GUNS.shotgun (viewmodel.js:22); GUNS.pistol (weapons.js:29); GUNS.rifle (weapons.js:32); +3 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ring` | 26 | Halqa | GUNS.rifle (weapons.js:34); GUNS.smg (weapons.js:37); GUNS.ray (weapons.js:72) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `GUNS.pistol` | 29 | Kodla qurulan tapança (ehtiyat) | startAt (game.js:356); updVM (weapons.js:139) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `GUNS.rifle` | 32 | Kodla qurulan tüfəng (ilk variant, aşağıda əvəz olunur) | initAudio (audio.js:20); bnBot (bench.js:24) | Yox | Yoxdur | 🔴 İstifadə olunmur: weapons.js:46 onu çağırmadan əvəz edir |
| `GUNS.smg` | 36 | Kodla qurulan pistolet-pulemyot (ilk variant) | modul səviyyəsi (weapons.js:65) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır model olmayan yığımda |
| `GUNS.shotgun` | 39 | Kodla qurulan ov tüfəngi (ehtiyat) | STG.w (game.js:290); STG[10].w (shelter.js:57) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `GUNS.axe` | 42 | Balta | weapons.js: gunDef (ad üzrə `GUNS[k]()`) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.molotov` | 43 | Molotov | wavePrep (direnis.js:84); startAt (endless.js:71); take (game.js:176); throwMolotov (game.js:202); +2 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.med` | 44 | Dərman qutusu | updM (actors.js:126); wavePrep (direnis.js:84); waveUpd (direnis.js:90); enSup (endless.js:53); +10 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.rifle` | 46 | Relsli karabin (ehtiyat model) | initAudio (audio.js:20); bnBot (bench.js:24) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `GUNS.rifle › bx` | 46 | Qutu hissə | GUNS.rifle (weapons.js:47); at (weapons.js:51) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `GUNS.rifle › at` | 51 | Rels hissəsi | GUNS.rifle (weapons.js:51) | Yox | Yoxdur | 🟡 Ehtiyat: yalnız hazır 3D model açılmayanda |
| `GUNS.smg` | 65 | Pistolet-pulemyot (hazır model və ya ehtiyat) | modul səviyyəsi (weapons.js:65) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.ray` | 67 | Enerji silahı | ammo0 (game.js:167); rayOff (game.js:272); checkpoint (game.js:364) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `GUNS.ray › part` | 68 | Hissənin rəngi | GUNS.ray (weapons.js:69) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `disc` | 74 | Disk | GUNS.rifle (weapons.js:34) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `cylShell` | 75 | Boru | GUNS.rifle (weapons.js:34) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `mergeSet` | 77 | Hissələri materiala görə birləşdirir | gunDef (weapons.js:78) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `gunDef` | 78 | Silah modeli (keşlənir) | throwFrag (qumbara.js:21); worldGun (weapons.js:79); vmGun (weapons.js:85) | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `worldGun` | 79 | Yerdə/əldə görünən silah nüsxəsi | buildMates (actors.js:113); buildHero (actors.js:116); itemMesh (game.js:172); throwMolotov (game.js:202); +3 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `buildVM` | 83 | 1-ci şəxs silahlarını qurur | boot (game.js:493) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `vmGun` | 85 | Bir silahın 1-ci şəxs modeli | modul səviyyəsi (direnis.js:37); warmExtra (tune.js:48); buildVM (weapons.js:83); updVM (weapons.js:117) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `vmFlash` | 90 | Lülə alovu | buildVM (weapons.js:83) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `K` | 91 | Açar kadrlar üzrə interpolyasiya | fragPose (qumbara.js:18); heroTP (tps.js:28); meleePose (weapons.js:114); updVM (weapons.js:137) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `gunPose` | 95 | Silahın nişan, yeriş, doldurma pozası | updVM (weapons.js:126) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `wristMax` | 110 | Biləyin bükülmə həddi | updVM (weapons.js:150) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `meleePose` | 111 | Yaxın döyüş pozası | updVM (weapons.js:145) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `meleePose › v` | 114 | Poza interpolyasiyası | meleePose (weapons.js:115) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `updVM` | 117 | 1-ci şəxs silahının hər kadr yenilənməsi | tick (game.js:478) | Hə (1×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı–orta | ✅ Aktiv |
| `updVM › to` | 136 | Əli nöqtəyə keçirir | updVM (weapons.js:140) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `eject` | 154 | Giliz atır | shoot (game.js:197); updWeapon (game.js:255) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |

### `src/world.js` — Xəritə, materiallar, toqquşma, naviqasiya toru (106)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `V3` | 4 | Vector3 qısaltması | modul səviyyəsi (actors.js:4); J (actors.js:7); T (actors.js:7); spawnZ (actors.js:30); +134 yer | Hə (1×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `clamp` | 5 | Qiyməti həddə saxlayır | spawnZ (actors.js:31); paceZ (actors.js:36); updZ (actors.js:65); ashUpd (actors.js:87); +94 yer | Hə (444×/kadr) | 🟠 Orta: çağırış sayı çoxdur | ✅ Aktiv |
| `lerp` | 5 | Xətti interpolyasiya | directFree (actors.js:74); animM (actors.js:164); kn (actors.js:164); at (alov.js:8); +42 yer | Hə (699×/kadr) | 🟠 Orta: çağırış sayı çoxdur | ✅ Aktiv |
| `sstep` | 5 | Hamar keçid | zoneFx (alov.js:41); dayUpd (direnis.js:46); initFX (fx.js:28); melPose (gait.js:24); +19 yer | Hə (25×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `srnd` | 6 | Xəritə üçün təkrarlanan təsadüfi ədəd | SHG (details.js:53); shards (details.js:54); debris (details.js:58); leaves (details.js:65); +24 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `sr` | 7 | Aralıqda təkrarlanan təsadüfi ədəd | shards (details.js:54); debris (details.js:58); leaves (details.js:65); buildDetails (details.js:75); +29 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rnd` | 7 | Təsadüfi ədəd | spawnZ (actors.js:29); huntZ (actors.js:35); updZ (actors.js:43); ashZ (actors.js:86); +66 yer | Hə (115×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `pick` | 7 | Siyahıdan təsadüfi element | updM (actors.js:128); mateFire (actors.js:153); sound (audio.js:77); bnBot (bench.js:19); +15 yer | Hə (1,6×/kadr: İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `noiseField` | 10 | Döşənən küy sahəsi | initFX (fx.js:28); buildHands (hands.js:22); marketMats (market.js:40); towMats (tower.js:28); +5 yer | Yox (əsasən yükləmədə) | 🟠 Yükləmədə: piksel dövrü | ✅ Aktiv |
| `mkTex` | 18 | Piksel funksiyasından tekstura | buildHands (hands.js:26); gunMats (weapons.js:19); normalFrom (world.js:22); ormFrom (world.js:66); +1 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `normalFrom` | 22 | Hündürlükdən normal xəritə | buildHands (hands.js:22); gunMats (weapons.js:19) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `canvasTex` | 23 | Kətandan tekstura (mipmap ilə) | alvHill (alov.js:17); arsTables (arsenal.js:64); crackTex (cars.js:4); buildMetro (city.js:88); +19 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `enhance` | 28 | Dünya materialı: çirk, yaşlıq, gölməçə, əks olunma | A (icheri.js:44); marketMats (market.js:42); buildMaterials (world.js:83) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `enhance › m.onBeforeCompile` | 29 | Dünya şeyderi əlavəsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,18×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `enhance › m.customProgramCacheKey` | 60 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26) | Hərdən (~0,18×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `ormFrom` | 63 | AO/pürüzlülük/metallıq xəritəsi (heç yerdə çağırılmır) | dinamik çağırış | Yox | Yoxdur | 🔴 İstifadə olunmur: heç yerdə çağırılmır |
| `pbr` | 67 | ORM xəritəli PBR material | photoSet (world.js:75); buildMaterials (world.js:91) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `loadPhotos` | 70 | Foto teksturaları açır | boot (game.js:491); modul səviyyəsi (icheri.js:9); modul səviyyəsi (town.js:25) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `phoS` | 71 | Foto teksturanın ölçüsü | photoTex (world.js:73); photoORM (world.js:77) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `photoTex` | 73 | Foto tekstura (mənbə paylaşılır) | arsMat (arsenal.js:34); uazMat (cars.js:19); mdlMat (cars.js:35); ambMat (cars.js:55); +11 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `photoSet` | 75 | Tam PBR dəsti | buildMaterials (world.js:83) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `photoPix` | 76 | Şəkli piksellərə açır | photoORM (world.js:77) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `photoORM` | 77 | ORM xəritəsi | photoSet (world.js:75); buildMaterials (world.js:91) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMaterials` | 78 | Bütün dünya materialları | boot (game.js:491) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildMaterials › MAT.office.onBeforeCompile` | 94 | Ofis pəncərələrinin işığı | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,02×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `signAtlas` | 116 | Lövhələr atlası | buildMaterials (world.js:110) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `paperAtlas` | 118 | Elanlar atlası | buildMaterials (world.js:112) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `markAtlas` | 119 | Yol nişanları atlası | buildMaterials (world.js:113) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `markAtlas › blob` | 126 | Ləkə | markAtlas (world.js:127) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `bucket` | 134 | Material və 20 m parça üzrə yığıcı | addLo (market.js:55); addGeo (world.js:136); box (world.js:142) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `addGeo` | 136 | Həndəsəni yığıcıya əlavə edir | rb (arsenal.js:55); arsTables (arsenal.js:65); uaz (cars.js:28); mdl (cars.js:47); +39 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `TR` | 139 | Çevirmə matrisi | rb (arsenal.js:55); arsTables (arsenal.js:65); uaz (cars.js:27); mdl (cars.js:45); +56 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `box` | 142 | Dünya ölçülü UV-li qutu | arsTables (arsenal.js:57); wl (arsenal.js:58); B (arsenal.js:68); L (arsenal.js:81); +45 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `quad` | 147 | Üfüqi dekal | flat (tower.js:110); buildTower (tower.js:132); litter (world.js:274); decal (world.js:275) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `signAt` | 150 | Lövhə | buildCity (city.js:35); buildMetro (city.js:98); buildMarket (market.js:148); buildWorld (world.js:294) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cylG` | 151 | Silindr həndəsəsi (keşlənir) | wire (details.js:51); trolley (details.js:70); buildMarket (market.js:116); cyl (world.js:152); +3 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `cyl` | 152 | Silindr qoyur | arsTables (arsenal.js:66); buildMetro (city.js:97); debris (details.js:60); manhole (details.js:71); +14 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rbox` | 153 | Yumru qutu qoyur | debris (details.js:62); buildDetails (details.js:97); iv (details.js:109); mbox (details.js:110); +9 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `collide` | 157 | Toqquşma qutusu əlavə edir | arsTables (arsenal.js:59); uaz (cars.js:29); mdl (cars.js:48); amb (cars.js:67); +47 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `uncollide` | 159 | Toqquşma qutusunu silir | heliCol (game.js:346); carPark (vehicles.js:20); carEnter (vehicles.js:23) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `hashEach` | 160 | Qutunun düşdüyü hash xanaları | collide (world.js:157); uncollide (world.js:159) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `near` | 162 | Nöqtənin hash xanası | vaultAt (game.js:220); supportY (world.js:165); resolve (world.js:167); navCell (world.js:214) | Hə (81×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `groundY` | 164 | Yerin hündürlüyü | spawnZ (actors.js:27); mateWarp (actors.js:151); arsPlace (arsenal.js:53); bnPut (bench.js:11); +67 yer | Hə (51×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `supportY` | 165 | Ayağın altındakı səth | updZ (actors.js:65); updM (actors.js:143); updPlayer (game.js:242); buildMarket (market.js:146); +4 yer | Hə (27×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `resolve` | 167 | Dairə–qutu toqquşmasını həll edir | updZ (actors.js:64); updM (actors.js:143); dmAt (demo.js:10); stayScene (direnis.js:72); +12 yer | Hə (27×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: toqquşma | ✅ Aktiv |
| `raycast` | 171 | Hash üzrə şüa (DDA) | mateFire (actors.js:153); bossUpd (direnis.js:59); shoot (game.js:192); meleeHit (game.js:200); +11 yer | Hə (6,2×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟠 Orta: los və atəş | ✅ Aktiv |
| `los` | 180 | İki nöqtə arası görünmə | updZ (actors.js:46); updM (actors.js:127); mateWarp (actors.js:151); bnBot (bench.js:22); +8 yer | Hə (4,2×/kadr: döyüş, İçərişəhər) | 🟠 Orta: şüa | ✅ Aktiv |
| `navSig` | 187 | Xananın toqquşma imzası | buildNav (world.js:195) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `navInit` | 189 | Keçid torunun keşi | buildNav (world.js:193) | Yox (əsasən yükləmədə) | 🔴 Çağırılan kadrda sıçrayış: bütün tor | ✅ Aktiv |
| `buildNav` | 193 | Keçid torunu qurur | dmAt (demo.js:10); wavePrep (direnis.js:84); openDoor (game.js:302); startAt (game.js:358); +7 yer | Yox | 🔴 Çağırılan kadrda sıçrayış: torun yenidən qurulması | ✅ Aktiv |
| `navCliff` | 206 | Metroda uçurum kənarları | buildNav (world.js:199) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `navSeal` | 207 | Çatılmayan sahələri bağlayır | buildNav (world.js:199) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `towI` | 212 | Binada xana nömrəsi | towCell (shelter.js:78); buildNav (world.js:202); navPatch (world.js:213); navI (world.js:219) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `navPatch` | 213 | Torun bir hissəsini yeniləyir | setDoor (tower.js:77); buildNav (world.js:200) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `navCell` | 214 | Bir xananın keçilməsi | ctNav (town.js:12); buildNav (world.js:195); navPatch (world.js:213) | Yox | 🟠 buildNav daxilində xana başına | ✅ Aktiv |
| `inBounds` | 215 | Xəritə sərhədi | buildDetails (details.js:75); modul səviyyəsi (icheri.js:103); carOk (vehicles.js:22); put (vehicles.js:27); +2 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `nvX` | 216 | Xananın X-i | navTrace (navi.js:15); nvN (world.js:218); Field.dir (world.js:230) | Hə (48×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `nvZ` | 216 | Xananın Z-i | navTrace (navi.js:15); Field.dir (world.js:230) | Hə (48×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `nvN` | 218 | Qonşu xana | navFlood (navi.js:8); navTrace (navi.js:15); Field.compute (world.js:225); Field.dir (world.js:227) | Hə (404×/kadr: döyüş, İçərişəhər, sığınacaq) | 🟠 Orta: ən çox çağırılan naviqasiya köməkçisi | ✅ Aktiv |
| `navI` | 219 | Nöqtənin xanası | directFree (actors.js:74); updM (actors.js:138); mateWarp (actors.js:151); snapNav (direnis.js:5); +10 yer | Hə (58×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `navB` | 220 | Əsas torda xana | edgeKeep (game.js:252); ctNav (town.js:14); navCliff (world.js:206); navSeal (world.js:207); +2 yer | Hə (59×/kadr: döyüş, şəhər mərkəzi, İçərişəhər, sığınacaq) | 🟢 Aşağı | ✅ Aktiv |
| `Field.constructor` | 221 | Yol sahəsinin massivləri | lodVar (lod.js:26) | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `Field.compute` | 222 | Hədəfdən məsafə sahəsi (Dial alqoritmi) | bnPut (bench.js:11); bnBot (bench.js:21); wavePrep (direnis.js:84); enPlace (endless.js:49); +10 yer | Hərdən (~0,1×/kadr) | 🔴 Yüksək: bütün tor üzrə yayılma, çağırılan kadrda sıçrayış | ✅ Aktiv |
| `Field.at` | 226 | Nöqtədə məsafə | updM (actors.js:135); animM (actors.js:170); sound (audio.js:80); bnText (bench.js:32); +18 yer | Yox | 🟢 Aşağı (hadisə) | ✅ Aktiv |
| `Field.dir` | 227 | Hədəfə istiqamət | updZ (actors.js:56); updM (actors.js:141); bnBot (bench.js:21); sdoor (tower.js:74); +1 yer | Hə (21×/kadr: döyüş, İçərişəhər) | 🟢 Aşağı | ✅ Aktiv |
| `tyreG` | 232 | Təkər həndəsəsi | tyre (details.js:67) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `light` | 235 | Lampa əlavə edir | arsTables (arsenal.js:66); buildCity (city.js:49); buildMetro (city.js:97); icLamp (icheri.js:94); +17 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `facade` | 238 | Bina fasadı | buildWorld (world.js:302); west (world.js:304); east (world.js:304) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `facade › P` | 239 | Fasadda nöqtə | bx (world.js:239); facade (world.js:244) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `facade › bx` | 239 | Fasad hissəsi | facade (world.js:243) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `DISH` | 259 | Peyk antenası həndəsəsi | facade (world.js:256) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `rubble` | 260 | Dağıntı | buildWorld (world.js:323) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ROCK` | 261 | Daş həndəsəsi (keşlənir) | rubble (world.js:260); litter (world.js:274) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lamp` | 262 | Küçə lampası | buildCity (city.js:58); buildWorld (world.js:325) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `lamp › at` | 262 | Lampa hissəsi | lamp (world.js:262) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tree` | 265 | Ağac | buildWorld (world.js:326) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tree › rec` | 265 | Budaqlanma (rekursiya) | tree (world.js:265) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `sandbags` | 266 | Qum kisələri | buildCity (city.js:70); buildWorld (world.js:328) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `SB` | 267 | Qum kisəsi həndəsəsi | sandbags (world.js:266) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `SB › s` | 267 | Superellips | SB (world.js:267) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `dumpster` | 268 | Zibil konteyneri | buildCity (city.js:71); buildWorld (world.js:310) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `trash` | 269 | Zibil torbaları | buildCity (city.js:71); buildWorld (world.js:310) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `BAG` | 270 | Zibil torbası həndəsəsi | trash (world.js:269) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `barrel` | 271 | Çəllək | buildCity (city.js:61); buildTower (tower.js:138); buildWorld (world.js:292) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `crate` | 272 | Yeşik | buildCity (city.js:71); buildWorld (world.js:292) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `fireAt` | 273 | Tonqal | buildCity (city.js:61); icBuild (icheri.js:171); T.barr (icheri.js:202); buildWorld (world.js:318) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `litter` | 274 | Kağız zibil | buildCity (city.js:71); buildMarket (market.js:148); buildAptek (tower.js:182); buildWorld (world.js:296) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `decal` | 275 | Yer dekalı | buildCity (city.js:28); buildMetro (city.js:101); buildDetails (details.js:112); buildMarket (market.js:148); +4 yer | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `tube` | 276 | Gün işığı lampası | buildMetro (city.js:99); buildAptek (tower.js:185); buildWorld (world.js:339) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld` | 279 | Bütün əsas xəritəni qurur | boot (game.js:491) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə | ✅ Aktiv |
| `buildWorld › W` | 282 | Divar | buildWorld (world.js:286) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › floor` | 283 | Döşəmə | buildWorld (world.js:285) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › ceil` | 284 | Tavan | buildWorld (world.js:285) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › west` | 304 | Qərb fasadı | buildWorld (world.js:306) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › east` | 304 | Şərq fasadı | buildWorld (world.js:307) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › skip` | 306 | Buraxılan pəncərə | facade() parametri kimi | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › view` | 306 | Görünüş pəncərəsi | facade() parametri kimi | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `buildWorld › it` | 371 | Əşya siyahıya | buildWorld (world.js:372) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `door` | 379 | Açılan qapı | boot (game.js:491); buildMarket (market.js:149); buildWorld (world.js:350) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `door › m.onBeforeCompile` | 379 | Boş şeyder əlavəsi (dünya şeyderini söndürür) | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +1 yer | Hərdən (~0,03×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `splitLo` | 382 | Yaxın/uzaq variantlı hissələrə bölür | flushWorld (world.js:387) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `splitLo › cell` | 382 | Xana açarı | splitLo (world.js:384) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `splitLo › vx` | 383 | Təpə köçürür | tri (world.js:384); splitLo (world.js:384) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `splitLo › tri` | 384 | Üçbucaq köçürür | splitLo (world.js:384) | Yox (əsasən yükləmədə) | Yükləmə vaxtı | ✅ Aktiv |
| `ldU` | 386 | Əşya detallarını məsafəyə görə dəyişir | cullChunks (game.js:455) | Hərdən (~0,08×/kadr) | 🟢 Aşağı | ✅ Aktiv |
| `flushWorld` | 387 | Yığılan həndəsəni mesh-lərə çevirir (Static Batching) | boot (game.js:491) | Yox (əsasən yükləmədə) | 🔴 Yalnız yükləmədə | ✅ Aktiv |

### `src/demo.js` — Yoxlama demosu (17)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `spawnZ` | 5 | Yoxlama demosunda zombi çıxışını söndürür | bnBot (bench.js:19); bossSpawn (direnis.js:52); director.spawn (game.js:281); ambient (game.js:286); +3 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `ambient` | 5 | Yoxlama demosunda fon zombilərini söndürür | enter (game.js:297); cityEv (game.js:316); toMenu (game.js:398); icAmb (icheri.js:224); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `towEnc` | 5 | Yoxlama demosunda bina qarşılaşmalarını söndürür | shLoad (shelter.js:42); updShelter (shelter.js:96) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `director.horde` | 5 | Yoxlama demosunda axını söndürür | updZ (actors.js:53); onKey (game.js:301); interactables (game.js:312); updMission (game.js:320); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `director.upd` | 5 | Yoxlama demosunda rejissoru söndürür | enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); tick (game.js:478) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `q` | 8 | Səssizlik müddəti davam edirmi | mateSay (demo.js:8); HUD.say (demo.js:8); HUD.note (demo.js:8) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `mateSay` | 8 | Keçiddən sonra replikaları susdurur | updZ (actors.js:45); updM (actors.js:128); mateFire (actors.js:153); modul səviyyəsi (demo.js:8); +15 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `HUD.say` | 8 | Keçiddən sonra altyazını susdurur | updZ (actors.js:52); mateSay (actors.js:119); updM (actors.js:137); modul səviyyəsi (demo.js:8); +20 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `HUD.note` | 8 | Keçiddən sonra bildirişi susdurur | updAlone (actors.js:122); updM (actors.js:123); bnBoot (bench.js:37); pwUpd (cihaz.js:11); +51 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `dmAt` | 10 | Oyunçunu və komandanı nöqtəyə qoyur | modul səviyyəsi (demo.js:20) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `dmCity` | 13 | Demoda yeni şəhəri açır | modul səviyyəsi (demo.js:20) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `dmHome` | 14 | Demoda sığınacağı açır | modul səviyyəsi (demo.js:30) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `updM` | 16 | Demoda yoldaşlar oyunçuya baxır | modul səviyyəsi (demo.js:16); tick (game.js:478); modul səviyyəsi (range.js:9) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `dmGo` | 32 | Demonun seçilmiş dayanacağına keçir | modul səviyyəsi (demo.js:45) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `dmMenu` | 36 | Demo menyusu | modul səviyyəsi (demo.js:19) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `tap` | 44 | Toxunma və siçan üçün eyni işləyici | modul səviyyəsi (demo.js:45) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `DM.list` | 46 | Dayanacaqlar siyahısını açır | modul səviyyəsi (demo.js:46) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |

### `src/newyear.js` — Yeni il geyimi (demo) (28)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `nyS` | 7 | Hamar keçid | nyGeo (newyear.js:12); nySkirt (newyear.js:73) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyGeo` | 9 | Geyim qalınlığı atributları | headMat (newyear.js:75); prebuild (newyear.js:76) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyGeo › V` | 9 | Sümük nöqtəsi | nyGeo (newyear.js:16) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyGeo › ax` | 10 | Ox üzrə məsafə | nyGeo (newyear.js:16) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyMat` | 21 | Şaxta baba geyimi materialı | headMat (newyear.js:75) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyMat › m.onBeforeCompile` | 22 | Geyim şeyderi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyMat › m.customProgramCacheKey` | 41 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); nyMat (newyear.js:21) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyM.onBeforeCompile` | 45 | Papaq şeyderi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyM.customProgramCacheKey` | 46 | Şeyder keş açarı | headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); nyMat (newyear.js:21) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyB` | 47 | Boş həndəsə yığıcısı | nyHead (newyear.js:55); nySkirt (newyear.js:68) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyGrid` | 48 | Parametrik səth | nyHead (newyear.js:57); nySkirt (newyear.js:70) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyEnd` | 49 | Həndəsəni bitirir | nyHead (newyear.js:64); nySkirt (newyear.js:73) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyR` | 50 | Hash küyü | fur (newyear.js:54); red (newyear.js:54); nyHead (newyear.js:58); fb (newyear.js:61); +1 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead` | 51 | Papaq həndəsəsi | nyGeo (newyear.js:20) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead › fur` | 54 | Xəz rəngi | nyHead (newyear.js:58) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead › red` | 54 | Qırmızı parça rəngi | nyHead (newyear.js:57) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead › tl` | 55 | Papağın mailliyi | nyHead (newyear.js:57) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead › cv` | 57 | Papaq əyrisi | nyHead (newyear.js:57) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nyHead › fb` | 61 | Ponpon rəngi | nyHead (newyear.js:62) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nySkirt` | 66 | Palto ətəyi | nyHead (newyear.js:64) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nySkirt › ex` | 66 | Gövdənin eni | nySkirt (newyear.js:68) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nySkirt › at` | 68 | Çevrə üzrə interpolyasiya | P_ (newyear.js:69) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `nySkirt › P_` | 69 | Ətəyin nöqtəsi | nySkirt (newyear.js:70) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `headMat` | 75 | Əvvəlki headMat-ı bükür | boot (game.js:493); modul səviyyəsi (newyear.js:75) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `prebuild` | 76 | Əvvəlki prebuild-i bükür | boot (game.js:493); modul səviyyəsi (newyear.js:76); modul səviyyəsi (tree.js:5) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `headHit` | 78 | Papağın uçması | wound (gore.js:57); modul səviyyəsi (newyear.js:78) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `headClear` | 79 | Papağın qayıtması | recycle (actors.js:32); modul səviyyəsi (newyear.js:79) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `updGore` | 80 | Uçan papaqlar | updFX (fx.js:62); modul səviyyəsi (newyear.js:80) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |

### `src/range.js` — Atış meydanı (demo) (17)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `ambient` | 5 | Atış meydanında söndürülür | enter (game.js:297); cityEv (game.js:316); toMenu (game.js:398); icAmb (icheri.js:224); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `towEnc` | 5 | Atış meydanında söndürülür | shLoad (shelter.js:42); updShelter (shelter.js:96) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `director.horde` | 5 | Atış meydanında söndürülür | updZ (actors.js:53); onKey (game.js:301); interactables (game.js:312); updMission (game.js:320); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `director.upd` | 5 | Atış meydanında söndürülür | enUpd (endless.js:61); modul səviyyəsi (endless.js:77); updFX (fx.js:62); tick (game.js:478) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `mateFire` | 8 | Komanda atmır | updM (actors.js:148) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `updM` | 9 | Komanda hədəf seçmir | modul səviyyəsi (demo.js:16); tick (game.js:478); modul səviyyəsi (range.js:9) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `hurtZ` | 10 | Yalnız oyunçunun zərəri keçir | updZ (actors.js:43); mateFire (actors.js:153); melUpd (gait.js:21); shoot (game.js:193); +5 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `G.hurt` | 11 | Oyunçu zərər almır | updZ (actors.js:54); modul səviyyəsi (direnis.js:22); bossWave (direnis.js:57); bossUpd (direnis.js:63); +5 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `mateSay` | 11 | Replikalar söndürülür | updZ (actors.js:45); updM (actors.js:128); mateFire (actors.js:153); modul səviyyəsi (demo.js:8); +15 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `HUD.note` | 12 | Artıq bildirişlər süzülür | updAlone (actors.js:122); updM (actors.js:123); bnBoot (bench.js:37); pwUpd (cihaz.js:11); +51 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `updZ` | 14 | Zombi dayanır və ya gəlir | tick (game.js:478); modul səviyyəsi (range.js:14) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `rgPut` | 16 | Zombini sıraya qoyur | rgFill (range.js:19) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `rgFill` | 19 | Ölənin yerinə yenisi | updZ (range.js:15) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `rgSet` | 20 | Dəsti dəyişir | rgGo (range.js:24); go (range.js:30) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `rgGo` | 21 | Atış meydanını açır | modul səviyyəsi (range.js:34) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `rgAm` | 25 | Sonsuz sursat | rgGo (range.js:24); modul səviyyəsi (range.js:35) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `go` | 30 | Panel düymələri | upOpen (direnis.js:42); act.weap (game.js:412); act.bag (game.js:412); act.set (game.js:412); +14 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |

### `src/tree.js` — Yolka (demo) (5)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `prebuild` | 5 | Əvvəlki prebuild-i bükür | boot (game.js:493); modul səviyyəsi (newyear.js:76); modul səviyyəsi (tree.js:5) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `treeBuild` | 6 | Yolka modelini qurur | prebuild (tree.js:5) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `treeBuild › bin` | 6 | Base64 → tipli massiv | treeBuild (tree.js:9) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `treeBuild › m.onBeforeCompile` | 13 | İşıqların yanıb-sönməsi | VM.fix (game.js:151); headMat (gore.js:19); icMaidMat (icheri.js:84); bakeLit (light.js:26); +2 yer | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |
| `treePut` | 25 | Yolkanı yerləşdirir | rgGo (range.js:24) | Yox | 🟢 Aşağı (hadisə) | ➖ Yalnız ayrıca demo yığımında; əsas oyunda yoxdur |

### `tools/bake.mjs` (4)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `window.__preflush` | 7 | Oyunun yığılmasını dayandırıb həndəsəni çıxarır | flushWorld (bişirmə rejimində) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `window.__preflush › avg` | 8 | Massivin ortası | window.__preflush (tools/bake.mjs:10) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `window.__preflush › skip` | 9 | Bişirməyə daxil olmayan material | window.__preflush (tools/bake.mjs:10) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `get` | 16 | Lokal serverdən fayl | modul səviyyəsi (tools/bake.mjs:17) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/cars/pack.mjs` (2)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `fd` | 6 | Float fayl oxuyur | modul səviyyəsi (tools/cars/pack.mjs:6) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `b` | 9 | Base64 yazır | modul səviyyəsi (tools/cars/pack.mjs:4) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/city/pack.mjs` (2)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `rd` | 4 | Fayl oxuyur | modul səviyyəsi (tools/city/pack.mjs:5) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `b64` | 4 | Base64 yazır | modul səviyyəsi (tools/city/pack.mjs:7) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/load/squad.js` (8)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `bake` | 5 | Skinned mesh-i pozada dondurur | modul səviyyəsi (tools/load/squad.js:8) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `rn` | 11 | Təsadüfi ədəd | grid (tools/load/squad.js:11) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `grid` | 11 | Küy toru | modul səviyyəsi (tools/load/squad.js:11) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `grid › g` | 11 | Küy sahəsi | grid (tools/load/squad.js:11) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `f` | 12 | Səthə küy tətbiq edir | modul səviyyəsi (tools/load/squad.js:12) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `L` | 15 | İşıq əlavə edir | modul səviyyəsi (tools/load/squad.js:16) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `mk` | 28 | Skinned mesh yaradır | modul səviyyəsi (tools/load/squad.js:29) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `f` | 28 | Səthə küy tətbiq edir | modul səviyyəsi (tools/load/squad.js:12) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/load/team.js` (5)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `bake` | 5 | Skinned mesh-i pozada dondurur | modul səviyyəsi (tools/load/team.js:12) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `L` | 8 | İşıq əlavə edir | modul səviyyəsi (tools/load/team.js:9) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `cm` | 10 | Kamera | modul səviyyəsi (tools/load/team.js:12) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `mk` | 17 | Skinned mesh yaradır | modul səviyyəsi (tools/load/team.js:18) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `f` | 17 | Obyekti gəzir | modul səviyyəsi (tools/load/team.js:18) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/people/bags.mjs` (2)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `p` | 5 | Fayl yolu | modul səviyyəsi (tools/people/bags.mjs:5) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `B` | 8 | Base64 yazır | modul səviyyəsi (tools/people/bags.mjs:8) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/people/pack.mjs` (5)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `rd` | 3 | Fayl oxuyur | simp (tools/people/pack.mjs:4) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `B` | 3 | Base64 yazır | modul səviyyəsi (tools/people/pack.mjs:8) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `simp` | 4 | Meshi sadələşdirir (LOD) | modul səviyyəsi (tools/people/pack.mjs:7) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `n8` | 6 | Normalları 8 bitə sıxır | modul səviyyəsi (tools/people/pack.mjs:8) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |
| `u16` | 6 | UV-ləri 16 bitə sıxır | modul səviyyəsi (tools/people/pack.mjs:8) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

### `tools/uaz/pack.mjs` (1)

| Funksiya | Sətir | Məqsəd | Haradan çağırılır | Hər kadr? | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `b` | 7 | Base64 yazır | modul səviyyəsi (tools/uaz/pack.mjs:4) | — | — | 🛠 Yığım aləti (oyunda yoxdur) |

## Android (Java): `android/src/az/prgram/sonmuqavimet/MainActivity.java` (50)

| Metod | Sətir | Məqsəd | Haradan çağırılır | Nə vaxt | Performans təsiri | Vəziyyət |
|---|---|---|---|---|---|---|
| `onAudioFocusChange` | 33 | Boş işləyici (səs fokusu dəyişəndə heç nə etmir) | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onCreate` | 37 | Pəncərə, WebView, körpü və musiqinin qurulması; index.html açılır | Android sistemi | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `uncaughtException` | 42 | Tutulmayan Java xətasını yaddaşa yazır | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `shouldOverrideUrlLoading` | 78 | Kənar keçidlərin açılmasını bloklayır | WebView | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onRenderProcessGone` | 84 | WebView prosesi ölsə, oyunu bərpa edir; 90 saniyədə 3 dəfə olsa dayanır | WebView (Android 8+) | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `noWebView` | 109 | "WebView işləmir" ekranı | onCreate, onRenderProcessGone | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onClick` | 124 | Mağaza düyməsi | noWebView | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `openStore` | 134 | WebView-un mağaza səhifəsini açır | onClick, updateWebView | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `startMusic` | 155 | Yükləmə musiqisini başladır | onCreate | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (startMusic)` | 176 | Musiqini arxa axında hazırlayır | startMusic | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `checkMusic` | 190 | Musiqi səslənirmi | startMusic | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `retryMusic` | 203 | Musiqini yenidən sınayır (ən çox 4 dəfə) | checkMusic | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (retryMusic)` | 207 | Gecikmiş təkrar | retryMusic | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `endMusic` | 214 | Musiqini söndürür | musicEnd, onDestroy | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (endMusic)` | 221 | Əsas axında söndürmə | endMusic | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `fadeMusic` | 227 | Səsi addım-addım azaldır | endMusic | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (fadeMusic)` | 239 | Növbəti addım | fadeMusic | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `immersive` | 245 | Tam ekran rejimi | onCreate, onWindowFocusChanged | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onWindowFocusChanged` | 253 | Fokus qayıdanda tam ekran | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (onWindowFocusChanged)` | 261 | Gecikmiş tam ekran | onWindowFocusChanged | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onBackPressed` | 269 | "Geri" düyməsi → window.__back() | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onPause` | 278 | Oyunu fasiləyə alır → window.__pause() | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onResume` | 288 | WebView-u davam etdirir | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onDestroy` | 296 | WebView-u və musiqini azad edir | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `note` | 306 | Qəza qeydini SharedPreferences-ə yazır | uncaughtException, onRenderProcessGone | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `onTrimMemory` | 312 | Yaddaş azalanda → window.__trim() | Android sistemi | hadisə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.lastCrash` | 319 | Son qəza səbəbi | cihaz.js: jlBoot | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.power` | 327 | Enerji qənaəti rejimi açıqdırmı | cihaz.js: pwUpd | 5 saniyədə bir | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.refreshRate` | 333 | Ekran tezliyi sifarişi | cihaz.js: hzUpd | dəyişəndə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (refreshRate)` | 336 | Pəncərə parametrini əsas axında dəyişir | refreshRate | dəyişəndə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.memory` | 349 | Telefonun RAM-ı (MB) | game.js: MEM | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.device` | 358 | Model, çip, nüvə, tezlik, Android versiyası (JSON) | tune.js: DEV | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.thermal` | 380 | İstilik vəziyyəti (Android 10+; köhnədə −1) | tune.js: thUpd | 5 saniyədə bir | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.stats` | 392 | RAM/CPU/GPU/batareya göstəriciləri | bench.js: bnMem | testdə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (stats)` | 398 | Göstəriciləri oxuyan arxa axın; 20 saniyə soruşulmasa yatır | stats | 5 saniyədə bir, yalnız testdə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.readStats` | 417 | /proc və /sys fayllarını oxuyur | stats axını | 5 saniyədə bir, yalnız testdə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.loopScenario` | 435 | Firebase Test Lab ssenarisinin nömrəsi | bench.js: bnBoot | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.saveReport` | 441 | Test hesabatını fayla yazır | bench.js: bnEnd | test sonunda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.loopEnd` | 461 | Test Lab ssenarisini bitirir | bench.js: bnEnd | test sonunda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.write` | 465 | Fayl yazır | saveReport | test sonunda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.readLong` | 473 | Fayldan ədəd oxuyur | readStats | testdə | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.updateWebView` | 487 | WebView yeniləmə səhifəsi | index.src.html (köhnə WebView ekranı) | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (updateWebView)` | 490 | Əsas axında açır | updateWebView | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.musicVolume` | 498 | Yükləmə musiqisinin səviyyəsi | loadmus.js | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (musicVolume)` | 501 | Əsas axında tətbiq | musicVolume | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.musicStatus` | 511 | Musiqinin vəziyyəti (diaqnostika) | loadmus.js | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.musicEnd` | 516 | Yükləmə bitdi, musiqi sönsün | loadmus.js | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (musicEnd)` | 519 | Əsas axında söndürmə | musicEnd | açılışda | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `Bridge.exit` | 526 | Tətbiqi bağlayır | game.js: act.quit | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |
| `run (exit)` | 529 | Əsas axında bağlayır | exit | toxunuş | 🟢 Aşağı | ✅ Çağırış yolu var (statik) |

Java metodlarının heç biri hər kadr çağırılmır. Statik təhlildir; körpünün bir hissəsi v75-də Android 9 emulyatorunda sınanıb.

## HTML, shell və sınaq skriptləri

| Funksiya | Yer | Məqsəd | Nə vaxt |
|---|---|---|---|
| `sync` | src/index.src.html:323 | Köhnə brauzer üçün sinif sinxronu (MutationObserver) | Yükləmədə bir dəfə |
| `one` | tools/cars/make.sh:4 | Bir avtomobil modelini hazırlayır | Əl ilə |
| `window.botRun` | tests/bot.js:4 | Oyunu özü oynayan sınaq botu | Yalnız sınaqda |
| `h` | tests/bot.js:14 | Zombinin nişan hündürlüyü | Yalnız sınaqda |
| `T` | tests/to.js:1 | Toxunuş hadisəsi göndərir | Yalnız sınaqda |
| `c` | tests/to.js:2 | Düymənin mərkəzini tapır | Yalnız sınaqda |
| `S` | tests/to.js:4 | İdarəetmə vəziyyətini mətn kimi qaytarır | Yalnız sınaqda |
| `snap` | tests/run.mjs:10 | Ekran şəkli çəkir | Yalnız sınaqda |
| `window.step` | tests/run.mjs:11 | Oyunu verilən müddət qədər irəli aparır | Yalnız sınaqda |
| `window.look` | tests/run.mjs:11 | Oyunçunu verilən yerə qoyur | Yalnız sınaqda |

## Yığım alətləri: C++ `tools/bake.cpp` (22)

| Funksiya | Sətir | Məqsəd |
|---|---|---|
| `dot` | 15 | Skalyar hasil |
| `cross` | 15 | Vektor hasili |
| `len` | 15 | Vektorun uzunluğu |
| `norm` | 15 | Vektoru normallaşdırır |
| `rd` | 19 | İkilik fayl oxuyur |
| `wr` | 20 | İkilik fayl yazır |
| `Box::add (V)` | 21 | Qutunu nöqtəyə genişləndirir |
| `Box::add (Tri)` | 21 | Qutunu üçbucağa genişləndirir |
| `Box::add (Box)` | 21 | Qutunu qutuya genişləndirir |
| `Box::area` | 21 | Qutunun səthi (BVH xərci) |
| `build` | 22 | BVH ağacını qurur |
| `trace` | 28 | BVH üzrə şüa |
| `Rng::f` | 33 | Təsadüfi ədəd |
| `onb` | 34 | Normal üzrə baza |
| `cosd` | 35 | Kosinus paylanmalı istiqamət |
| `sph` | 36 | Kürə üzərində nöqtə |
| `att` | 37 | İşığın sönməsi |
| `lit` | 39 | Lampadan gələn işıq |
| `moon` | 40 | Ay işığı |
| `path` | 43 | Dolayı işıq yolu (4 sıçrayış) |
| `par` | 47 | İşi bütün nüvələrə paylayır |
| `main` | 48 | Lightmap və probe həcmini hesablayır |

## Yığım alətləri: Python (172)

APK-ya düşmür, yalnız model/səs/tekstura hazırlayanda əl ilə işlədilir.

**`tools/amb/prep.py`** — `acc` :5 (glTF accessor oxuyur); `walk` :10 (Node ağacını gəzir); `im` :28 (Şəkil açır); `put` :32 (Atlasa yerləşdirir)

**`tools/build.py`** — `Z` :13 (Bloku sıxıb base85 edir); `ZJ` :18 (JSON-u ikiliyə açıb sıxır); `ZJ › f` :21 (Base64 parçanı ikiliyə köçürür); `U32` :28 (Köhnə şeyder üçün sabitləri yenidən yazır); `ES` :33 (Kodu Chrome 58 sintaksisinə çevirir); `write` :72 (HTML faylını yığır); `voDur` :111 (Səs yazılarının uzunluğu)

**`tools/cars/city_build.py`** — `load` :6 (Model oxuyur); `put` :12 (Həndəsəni qrupa əlavə edir); `flush` :14 (Faylları yazır); `text` :33 (Azərbaycanca yazı yazır); `cr` :59 (Kəsim koordinatı); `night` :61 (Gündüz işığını yumşaldır); `pc` :166 (Palitra rəngi); `Q` :171 (Oxları çevirir); `sign` :192 (Lövhə); `cl` :226 (Material sinfi)

**`tools/cars/prep.py`** — `acc` :11 (glTF accessor oxuyur); `img` :14 (Şəkil açır); `text` :34 (Yazı yazır); `cover` :47 (Köhnə yazını örtür); `walk` :51 (Node ağacını gəzir)

**`tools/cars/uni_build.py`** — `parts` :7 (Model hissələri); `put` :11 (Qrupa əlavə edir); `flush` :12 (Faylları yazır); `sign` :25 (Lövhə); `f` :85 (Union-find)

**`tools/cars/uni_cars.py`** — `open_` :24 (Tekstura açır)

**`tools/chars.py`** — `kept` :17 (Saxlanan sümük); `tgt` :28 (MakeHuman hədəfi); `body` :34 (Bədən forması); `joint` :38 (Oynaq yeri); `rotm` :39 (Dönmə matrisi); `pose_fingers` :42 (Barmaq pozası); `pose_fingers › visit` :60 (Sümük ağacını gəzir); `fit` :71 (Geyimi bədənə oturdur); `compf` :78 (Bağlı hissələr); `compf › fd` :80 (Union-find); `tris` :87 (Üçbucaqlara bölür); `normals` :89 (Normallar); `simplify` :93 (Mesh sadələşdirmə); `simplify › push` :104 (Növbəyə əlavə); `Mesh` :136 (Mesh yığıcısı (sinif)); `Mesh › __init__` :137 (Boş yığıcı); `Mesh › add` :138 (Hissə əlavə edir); `pack` :155 (UV yerləşdirmə); `nfromlum` :203 (Parlaqlıqdan normal); `noise` :207 (Küy); `finish` :214 (Tekstura və mesh-in sonu); `finish › enc` :257 (WebP kodlama); `visible_body` :264 (Görünən bədən hissəsi); `im` :272 (Şəkil açır); `grade` :276 (Rəng korreksiyası); `dye` :278 (Parça rəngi); `uvat` :281 (UV axtarışı); `zskin` :283 (Zombi dərisi); `zskin › blot` :289 (Ləkə); `paint` :308 (Boya); `wipe` :316 (Yazını silir); `wipe › f` :319 (Bulanıqlıq); `outfit2` :328 (Geyim variantı); `zeye` :335 (Zombi gözü); `char` :338 (Bir personaj yığır); `mac` :416 (MakeHuman parametrləri); `go` :422 (Seçilmiş personajı yığır)

**`tools/city/prep.py`** — `load` :13 (Tekstura açır); `txt` :15 (Yazı); `paint` :22 (Lövhə çəkir); `paint › grad` :48 (Rəng keçidi)

**`tools/extra/glb.py`** — `load` :3 (GLB oxuyur); `load › acc` :5 (Accessor); `load › node` :10 (Node ağacı)

**`tools/extra/prep.py`** — `wr` :11 (Faylları yazır); `weld` :14 (Təpələri birləşdirir); `F` :66 (Union-find); `tuft` :95 (Ot dəstəsi)

**`tools/extra/prep2.py`** — `wr` :9 (Faylları yazır)

**`tools/hands.py`** — `own` :18 (Sümüyün sahibi)

**`tools/karabin.py`** — `keep` :14 (İstifadə olunanları saxlayır); `refs` :22 (Tekstura istinadları)

**`tools/load/comp.py`** — `noise` :5 (Küy); `layer` :22 (Qat); `trees` :26 (Ağac silueti); `trees › d` :28 (Gövdə); `crane` :36 (Kran); `crane › lat` :37 (Qəfəs); `tower` :45 (Qüllə); `grass` :68 (Ot)

**`tools/mhp.py`** — `load` :4 (MakeHuman paketi oxuyur)

**`tools/mocap/bvh.py`** — `load` :3 (BVH oxuyur); `rot` :19 (Dönmə matrisi); `fk` :23 (İrəli kinematika)

**`tools/mocap/pack.py`** — `quat` :16 (Matris → kvaternion); `cont` :22 (İşarə davamlılığı); `feat` :32 (Poza xüsusiyyəti)

**`tools/people/bags.py`** — `az` :10 (Azərbaycan bayrağı çəkir); `out` :23 (Faylları yazır); `wrap` :28 (UV-ni [0,1]-ə gətirir); `atlas` :32 (Atlas)

**`tools/people/conv.py`** — `swing` :9 (İki vektor arası dönmə); `rot` :11 (Dönmə); `load` :13 (USD modeli oxuyur); `img` :28 (WebP); `dump` :30 (Mesh yazır); `retarget` :33 (Skeleti köçürür); `flipg` :53 (Normal xəritənin yaşıl kanalı); `two` :57 (İki şəkli yan-yana); `at` :106 (Atlas)

**`tools/people/fbx.py`** — `prop` :3 (FBX xassəsi); `node` :8 (FBX düyünü); `parse` :19 (FBX faylı)

**`tools/people/lib.py`** — `load` :4 (Personaj oxuyur); `load › t` :6 (Massiv); `comps` :12 (Bağlı hissələr); `comps › f` :14 (Union-find)

**`tools/people/mix_hero.py`** — `hidden` :38 (Gizli üçbucaqlar); `tr` :44 (Təpə süzgəci); `at` :62 (Atlas)

**`tools/people/suits.py`** — `acc` :10 (Accessor); `loc` :13 (Yerli matris); `walk` :17 (Node ağacı); `pic` :21 (Şəkil); `bone` :27 (Sümük adı uyğunlaşdırması); `person` :33 (Personaj yığır); `person › up` :36 (Üst sümük); `bone` :80 (Sümük adı uyğunlaşdırması)

**`tools/people/tara.py`** — `retarget` :7 (Skeleti köçürür); `person` :10 (Personaj yığır); `bone` :21 (Sümük adı uyğunlaşdırması); `frame` :32 (Çərçivə); `skin` :39 (Skinning); `near` :62 (Ən yaxın sümük); `uvc` :81 (UV xanası)

**`tools/people/zgirl.py`** — `bone` :6 (Sümük adı uyğunlaşdırması)

**`tools/people/zpack.py`** — `mixb` :8 (Mixamo sümük adları); `img_` :13 (Şəkil); `go` :15 (Zombi yığır); `dead` :22 (Zombi variantı); `cb` :42 (Sümük adı); `soldier` :51 (Əsgər zombi); `patch` :87 (Loqo silir); `atlas` :95 (Atlas)

**`tools/qol.py`** — `acc` :10 (Accessor); `local` :16 (Yerli matris); `world` :21 (Dünya matrisi); `nn` :27 (Sümük adı); `find` :59 (Union-find); `wp` :89 (WebP); `put` :92 (Bufer); `ac` :94 (Accessor yazır)

**`tools/side/prep.py`** — `im` :10 (Şəkil); `cards` :39 (Yarpaq kartları); `cards › f` :41 (Union-find)

**`tools/snd.py`** — `rd` :8 (Səs oxuyur); `lp` :12 (Süzgəc); `speed` :13 (Sürət); `onset` :14 (Səsin başlanğıcı); `fade` :16 (Sönmə); `level` :18 (Səviyyə); `out` :25 (MP3 yazır); `shots` :28 (Atəşləri kəsir); `cut` :36 (Parça kəsir); `one` :50 (Fayl tapır); `loop` :54 (Dövrə)

**`tools/town/facade.py`** — `rd` :9 (Massiv oxuyur); `comp` :16 (Bağlı hissələr); `has_win` :48 (Divarda pəncərə varmı)

**`tools/uaz/prep.py`** — `im` :10 (Şəkil açır)
