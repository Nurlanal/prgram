# DİRƏNİŞ: texniki hesabat

**Versiya:** v75, commit `dc2ddb5`. **Oyun kodu dəyişdirilməyib**, yalnız oxunub və işlədilib.

Digər fayllar: [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md) · [ALL_FUNCTIONS.md](ALL_FUNCTIONS.md) · [MISSING_OPTIMIZATIONS.md](MISSING_OPTIMIZATIONS.md)

## Necə yoxlanıb

| Üsul | Nə verir | Nə vermir |
|---|---|---|
| Kodun avtomatik təhlili (AST) | Bütün adlı funksiyalar, çağırış yerləri | İcranı sübut etmir |
| Kompüterdə icra sayğacı (Chromium, telefon ölçülü ekran) | Hansı funksiyanın həqiqətən və kadrda neçə dəfə işlədiyi | Telefon sürəti |
| İstifadəçinin göndərdiyi cihaz hesabatları | Real FPS və donma sayı | v74 və v75 üçün hesabat yoxdur |

Əsas oyunun 1581 adlı funksiyasından 1544-nün icrası müşahidə olunub. Köhnə WebView uyğunluğu və yükləmə musiqisi ayrı skriptdir, bu saya daxil deyil.

### İşarələr

✅ var və aktivdir · 🟡 qisməndir · 🔴 yoxdur · ⚠️ var, amma problemlidir · ⚪ yoxlana bilmədi · 🔵 mühərrikin (three.js, WebView, sürücü) öz imkanı · ➖ tətbiq olunmur

**Mənbə sütunu:** «Öz kodu» layihədə yazılıb, «three.js» kitabxananın imkanıdır, «Hər ikisi» kitabxananın imkanı layihədə uyğunlaşdırılıb. Fayl adları `src/` qovluğuna nisbətəndir.

## 1. Mühərrik və texnologiyalar

| Hissə | Nəticə | Sübut |
|---|---|---|
| Oyun mühərriki | Hazır mühərrik (Unity, Unreal, Godot) yoxdur. three.js üzərində öz oyun kodu | `frame` game.js:473, `tick` game.js:477 |
| Dillər | JavaScript, GLSL, HTML/CSS, Java. Yığım alətləri: Python, C++, Bash | `src/`, `android/`, `tools/` |
| Kitabxana | Yalnız three.js r188 (MIT), bir faylda | `vendor/three.min.js`, `vendor/three-entry.js` |
| Three.js əlavələri | BufferGeometryUtils, UnrealBloomPass, RoundedBoxGeometry, GLTFLoader | `vendor/three-entry.js` |
| UI çərçivəsi | Yoxdur: təmiz DOM və CSS | `index.src.html` |
| Render mühərriki | three.js `WebGLRenderer` + öz post-processing zənciri | `initRender` game.js:32, `draw` game.js:136 |
| Qrafika API | WebGL 2 (OpenGL ES 3.0). Vulkan və WebGPU işlədilmir | `AndroidManifest.xml`: `glEsVersion 0x00030000` |
| Fizika | Hazır fizika mühərriki yoxdur. Öz toqquşma, şüa, maşın və ragdoll kodu | `resolve` world.js:167, `raycast` world.js:171, `carUpd` vehicles.js:49, `ragStep` motion.js:101 |
| Səs | WebAudio. Effektlərin çoxu kodla sintez olunur, dublyaj və bəzi səslər yazıdır | `initAudio` audio.js:12, `sound` audio.js:77 |
| Modul sistemi | Yoxdur: fayllar bir skriptdə birləşir və ortaq görünmə sahəsini paylaşır | `tools/build.py` |
| Quraşdırılıb, işlədilməyən kitabxana | Tapılmadı | — |

### APK arxitekturası

| Hissə | Nəticə |
|---|---|
| Quruluş | Bir `MainActivity` + sistem `WebView` + `AndroidApp` adlı JavaScript körpüsü |
| Android versiyası | `minSdk 21` (Android 5.0), `targetSdk 34` |
| Native kitabxana (`.so`) | Yoxdur: 32 və 64 bitlik telefonlarda eyni APK işləyir |
| İcazələr | Yalnız `VIBRATE`. İnternet icazəsi yoxdur |
| Tərkib | `index.html` 32,7 MB, forma modeli 8,5 MB, menyu videoları 1,8 MB, yükləmə musiqisi 0,2 MB, `classes.dex` 23 KB |
| APK ölçüsü | 34,0 MB |
| Çökmədən bərpa | WebView prosesi dayansa, oyun yüngül rejimdə yenidən açılır; ardıcıl 3 dəfə olsa izah ekranı çıxır |
| Yığım | Gradle yoxdur: `aapt`, `dx`, `zipalign`, `apksigner` (`android/build.sh`) |
| AAB (Google Play formatı) | 🔴 Yığılmır |

## 2. Qrafika və render

| Xüsusiyyət | Vəziyyət | Mənbə | Sübut və izah |
|---|---|---|---|
| PBR Materials | ✅ | Hər ikisi | `MeshStandardMaterial`; rəng + normal + AO/pürüzlülük/metallıq: `photoSet` world.js:75. Zəif çipdə sadələşir: `weakShade` perf.js |
| Frustum Culling | ✅ | Hər ikisi | `frustumInit` perf.js:90 three.js yoxlamasını dəqiqləşdirir, kölgə keçidi üçün ayrıca: `frcShadow` perf.js:89. Bütün telefonlarda |
| Occlusion Culling | 🟡 | Öz kodu | GPU sorğuları: `ocInit` tune.js:52, `ocRun` tune.js:57. Yalnız telefonda, Aşağı və Orta rejimdə; şəhər mərkəzində söndürülüb |
| Distance Culling | ✅ | Öz kodu | `cullChunks` game.js:455, 12 kadrda bir; `Q.cull` rejimə görə 84–175 m |
| Backface Culling | 🔵 ✅ | three.js | Standart `FrontSide`. İkitərəfli materiallar 29 yerdə verilib (bitki, parça və s.) |
| LOD System | 🟡 | Öz kodu | Personajlar: `Rig.setLod` actors.js:16; detallar: `ldU` world.js:386; UAZ: `uazLod` cars.js:68. Binaların LOD-u yalnız zəif çipdə: `lodInit` lod.js:30 |
| GPU Instancing | 🟡 | Hər ikisi | Hissəcik: fx.js:26, parçalar: gore.js:7, şəhər əşyaları: `inst` town.js:115, yağış. Zombilər instancing deyil |
| Static Batching | ✅ | Öz kodu | `flushWorld` world.js:387 statik həndəsəni material və sahəyə görə birləşdirir; kölgə üçün `shadowGroups` perf.js:46 |
| Dynamic Batching | 🔴 | — | Hərəkətli obyektlər ayrıca çəkilir |
| Texture Compression | 🟡 | Öz kodu | ETC2 telefonda GPU ilə hesablanır: `texZip` tune.js:34. Yalnız zəif/orta çip və ya RAM 7000 MB-dan az olanda. Fayldakı şəkillər WebP-dir |
| Texture Streaming | 🔴 | — | Bütün teksturalar açılışda yüklənir: `warmTex` perf.js:63 |
| Mipmapping | ✅ | Hər ikisi | three.js yaradır; sıxılmış teksturalar üçün öz kodu tune.js:34. Anizotropiya 4 və ya 8 |
| Dynamic Resolution | ✅ | Öz kodu | `adapt` perf.js:34, `adSet` perf.js:31; 6 pillə: 100–50 % |
| Anti-Aliasing | ✅ | Öz kodu | FXAA tipli keçid son şeyderdə: `initPost` game.js:58. MSAA yalnız kompüterdə (Orta və yuxarı) |
| Real-Time Shadows | ✅ | Hər ikisi | Ay işığı və fənər kölgəsi: `initRender` game.js:32. Aşağı rejimdə söndürülür |
| Baked Lighting | ✅ | Öz kodu | Lightmap və 3D light probe: light.js:22; bişirən alət `tools/bake.cpp` |
| Bloom | ✅ | Hər ikisi | `UnrealBloomPass` öz süzgəci ilə: `sizePost` game.js:100. Aşağı rejimdə yoxdur |
| Motion Blur | 🔴 | — | Bilərəkdən yoxdur (istifadəçi istəyi) |
| SSAO | ✅ | Öz kodu | Yalnız Yüksək və Ultra; yük artanda söndürülür: `draw` game.js:136 |
| SSR | 🔴 | — | Əvəzində planar əks olunma var: `drawReflection` game.js:106 (Orta və yuxarı; zəif çipdə yalnız Yüksək) |
| Volumetric Fog | ✅ | Öz kodu | Ray-march işıq və duman: `drawVol` game.js:113 (Orta və yuxarı; zəif çipdə yalnız Yüksək). Aşağıda adi `FogExp2` |
| ACES Filmic Tone Mapping | ✅ | Hər ikisi | Son keçiddə, Aşağıda material şeyderində: `initRender` game.js:32 |
| Color Grading | ✅ | Öz kodu | Zonaya görə rəng cədvəli: `GRADE` game.js:111 |
| Particle Systems | ✅ | Öz kodu | `PSys` fx.js:5; yağış GPU-da hərəkət edir |
| Post Processing | ✅ | Öz kodu | AO → həcmli işıq → bloom → ACES/rəng → linza/FXAA/kəskinlik: `draw` game.js:136 |

### Qrafika rejimləri (v75)

| Rejim | Görünüş məsafəsi | Kölgə | Zombi həddi | Post | Əks olunma | Həcmli işıq |
|---|---|---|---|---|---|---|
| Ən aşağı / Çox aşağı | 84 m | yox | 14 (zəif çip: 11) | yalnız son keçid | yox | yox |
| Aşağı | 95 m | yox | 14 (zəif çip: 11) | yalnız son keçid | yox | yox |
| Orta | 105 m | ay | 20 | ✅ | ✅ | ✅ |
| Yüksək | 135 m | ay + fənər | 26 | ✅ + SSAO | ✅ | ✅ |
| Ultra | 175 m | ay + fənər | 28 | ✅ + SSAO | ✅ hər kadr | ✅ |

Zəif çipdə Orta və Yüksək ayrıca yüngülləşir: `applyQ` game.js:152. Aşağı rejimdə «yalnız son keçid» bodycam görünüşü açıq olanda işləyir.

## 3. Performans sistemləri

| Xüsusiyyət | Vəziyyət | Mənbə | Sübut və izah |
|---|---|---|---|
| Object Pooling | ✅ | Öz kodu | Zombilər: `prebuild` actors.js:25 (ən çox 56), hissəciklər fx.js:5, işıqlar fx.js:44. Səs düyünləri hovuzda deyil |
| Memory Management | ✅ | Öz kodu | Videoya ötürülən şəkil RAM-dan silinir: `warmTex` perf.js:63; yaddaş siqnalı: cihaz.js:28 |
| Garbage Collection Optimization | 🟡 | Öz kodu | Ortaq vektorlar var, amma bəzi kadr funksiyaları yenə obyekt ayırır (bax PERFORMANCE_AUDIT M4) |
| Draw Call Optimization | ✅ | Öz kodu | Statik birləşdirmə, kölgə qrupları, sıralama: `weakSort` tune.js:65 |
| Spatial Partitioning | ✅ | Öz kodu | Toqquşma üçün hash tor: world.js:162; naviqasiya toru world.js:193 |
| Map Streaming | 🔴 | — | Bütün xəritə açılışda qurulur |
| Chunk Loading | 🟡 | Öz kodu | Xəritə parçalara bölünüb, amma parçalar yüklənmir, yalnız göstərilir və gizlədilir |
| Asynchronous Loading | 🟡 | Hər ikisi | `boot` game.js:490 addım-addım işləyir, şəkil açılışı asinxrondur. Məlumat açılışı və xəritə qurulması əsas axındadır |
| Shader Caching | 🔵 | three.js, WebView | Sessiya daxilində three.js; diskdəki keş WebView-dan asılıdır, kod onu idarə etmir |
| Shader Prewarming | ✅ | Hər ikisi | `compileAsync` game.js:497 + 4 isidici kadr; rejim dəyişəndə `qWarm` tune.js:68 |
| Frame Pacing | ✅ | Öz kodu | `due` game.js:472 ekranın ölçülmüş yenilənmə müddətinə uyğunlaşır |
| FPS Limiter | ✅ | Öz kodu | `fLim` tune.js:5: telefonda Aşağı/Orta 30, Yüksək/Ultra 60; istilikdə və enerji qənaətində 30 |
| Adaptive Performance | ✅ | Öz kodu | `adapt` perf.js:34: ayırdetmə, əks olunma, həcmli işıq, məsafə pillələri |
| Automatic Device Detection | ✅ | Öz kodu | GPU adı: `gpuRank` game.js:15; RAM: game.js:13; ilk açılışda ölçü: `firstBench` tune.js:78 |
| Thermal Management | ✅ | Öz kodu | `thUpd` tune.js:75, 5 saniyədə bir. Android 10+ lazımdır; köhnədə ➖ |
| Multi-threading | 🟡 | Java, WebView | Oyun məntiqi bir axındadır. Java-da yalnız ölçü və yükləmə musiqisi axınları var |
| Web Workers | 🔴 | — | `Worker`, `OffscreenCanvas`, `AudioWorklet` kodda yoxdur |
| CPU Optimization | ✅ | Öz kodu | AI növbəli düşünür: `updZ` actors.js:39; görünməyən animasiya 3 dəfə seyrək: `animZ` actors.js:76; gizli matrislər atlanır: `matUpd` tune.js:62 |
| GPU Optimization | ✅ | Öz kodu | Zəif çip şeyderi, yığcam render hədəfi, öndən-arxaya sıralama |

## 4. Oyun sistemləri

| Sistem | Vəziyyət | Sübut və izah |
|---|---|---|
| Player Movement | ✅ | `updPlayer` game.js:232; sürüş: `slide` game.js:215; aşma: `vault` game.js:223. Yorulma söndürülüb (istifadəçi istəyi) |
| Camera Controller | ✅ | 1-ci şəxs, bodycam: `bodyCam` game.js:127, maşın və oturma kameraları: `tpCam` tps.js:9 |
| Mobile Touch Controls | ✅ | `touchUI` game.js:436: 360° joystik, çoxtoxunuş, yeri və ölçüsü dəyişən düymələr |
| Weapon System | ✅ | `WP` weapons.js:4; əlavə silahlar: `arsInit` arsenal.js:33 |
| Shooting Mechanics | ✅ | `shoot` game.js:188, şüa ilə (hitscan). Adi zombi 3 güllə. Qumbara qövs üzrə: qumbara.js |
| Reload System | ✅ | `reload` game.js:185; animasiya: `updVM` weapons.js:117 |
| Zombie AI | ✅ | `updZ` actors.js:39: görmə, səs, hücum, xüsusi növlər, boss: `bossUpd` direnis.js:59 |
| Zombie Pathfinding | ✅ | Ortaq flow field: `Field.compute` world.js:222, saniyədə təxminən 3 dəfə |
| AI Optimization | ✅ | Hər zombi 0,25–0,45 saniyədə bir düşünür; zombi sayı rejimə görə məhduddur |
| Collision Detection | ✅ | `resolve` world.js:167 |
| Animation System | ✅ | Hərəkət yazıları: `initMotion` motion.js:5, `mocapZ` motion.js:31; ragdoll: `ragStep` motion.js:101; əl IK: `armIK` viewmodel.js:76 |
| Mission System | ✅ | `STG` game.js:289 (hekayə), shelter.js:57 (sığınacaq), endless.js:63 (sonsuz) |
| GPS Navigation | ✅ | `navUpd` navi.js:22; yol axtarışı kadrlara bölünüb: `navFlood` navi.js:6 |
| Radio Communication | ✅ | `radioTail` voice.js:33, `speak` voice.js:43. Yalnız oyundaxili dublyaj; oyunçular arası canlı rabitə yoxdur |
| Inventory System | 🟡 | Çəkili çanta yalnız sığınacaq missiyasında: `invDraw` shelter.js:205. Digər rejimlərdə yalnız silah yuvaları |
| Save and Load System | ✅ | `saveRun` meta.js:8, `contRun` meta.js:14. `localStorage`, yoxlama nöqtəsi üzrə; bulud yaddaşı yoxdur |
| Audio System | ✅ | `sound` audio.js:77: 3D səs, eyni anda təxminən 34 səs həddi |
| Weather System | 🟡 | Yağış, duman, ildırım həmişə var: `zoneFx` game.js:456. Hava növü dəyişmir |
| Day and Night Cycle | ✅ | 24 saatlıq dövr: `dayUpd` direnis.js:46; işıq: `dayFx` shelter.js:199. Gecə zombilər güclənir |

## 5. Kod inventarı

Tam siyahı: [ALL_FUNCTIONS.md](ALL_FUNCTIONS.md). Hər funksiya üçün sətir, məqsəd, çağırış yeri, kadrdakı icra sayı, təsir və vəziyyət göstərilib.

| Hissə | Say |
|---|---|
| Əsas oyun (JavaScript) | 1615 |
| Demo faylları | 67 |
| Yığım alətləri (JavaScript, Python, C++) | 223 |
| Android (Java) | 50 |
| HTML, shell və sınaq skriptləri | 10 |
| **Cəmi adlı funksiya** | **1965** |
| Əsas oyunda istifadə olunmayan | 12 |
| Çağırış yolu olan, amma icrası görünməyən | 13 |

Demo faylları (`demo.js`, `newyear.js`, `tree.js`, `range.js`) əsas oyuna daxil deyil.

## 6. Performans problemləri

Kritik və yüksək dərəcəlilər aşağıdadır. Hamısı sübutla [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md) faylındadır.

| Dərəcə | Problem | Status |
|---|---|---|
| CRITICAL | Ən zəif telefonda donma (v73: 19,9 FPS, 336 donma). v74 və v75 bunun üçündür, nəticəsi ölçülməyib | Təsdiqlənib (v73) |
| HIGH | Bütün oyun bir CPU axınındadır | Təsdiqlənib |
| HIGH | Bütün xəritə və teksturalar həmişə yaddaşdadır | Təsdiqlənib |
| HIGH | Açılışda uzun əsas-axın yükü | Təsdiqlənib |
| HIGH | Yüksək rejimdə orta sinif telefon 24 FPS (A52, v69) | Təsdiqlənib (v69) |

## 7. Texniki olmayan, amma vacib tapıntılar

| Tapıntı | Dərəcə | Sübut |
|---|---|---|
| `README.md` köhnəlib: «gecə-gündüz dövrü və sürülən maşın yoxdur» yazır, halbuki ikisi də var | LOW | `README.md`, «Məlum məhdudiyyətlər» |
| `android/build.sh` imza açarı üçün standart parol saxlayır və repo açıqdır. Açarın özü git-də deyil | MEDIUM | `android/build.sh` |
| Google Play üçün AAB yoxdur; `targetSdk 34` Play-in cari tələbinə görə yoxlanmalıdır | MEDIUM | `AndroidManifest.xml` |
| Lazımsız fayl git-dədir | LOW | `tools/extra/__pycache__/glb.cpython-313.pyc` |
| Məxfi modellərin lisenziyası hamısı üçün təsdiqlənməyib; mağazaya çıxmazdan əvvəl yoxlanmalıdır | HIGH (mağaza üçün) | `assets/private/` repoda yoxdur |
