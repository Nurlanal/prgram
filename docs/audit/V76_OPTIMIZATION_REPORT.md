# DİRƏNİŞ v76 – optimallaşdırma hesabatı

Müqayisə: **v75** (commit `dc2ddb5`) ↔ **v76**. Əsas: `docs/audit/` içindəki dörd audit hesabatı.

## 0. Ölçmə harada aparılıb

| Mühit | Nə ölçülüb |
|---|---|
| Kompüter: Chromium, proqram renderi (SwiftShader), 4 nüvə | bu hesabatdakı **bütün rəqəmlər** |
| Android 9 emulyatoru (sürətləndirməsiz, WebView 66) | yalnız quraşdırma və açılış |
| **Real telefon** | **v76 heç bir real telefonda sınanmayıb** |

Ona görə FPS artımı haqqında rəqəm verilmir. Kompüterdə ölçülən millisaniyələr telefonda eyni olmayacaq. Çəkmə əmrlərinin sayı və yaddaş isə cihazdan az asılıdır.

Səhnələr eynidir: eyni toxum, eyni yer, eyni zombi sayı. "Zəif" – zəif çip rejimi + Aşağı, "Yüksək" – Yüksək keyfiyyət.

## 1. Əsas nəticə

### Kadra düşən çəkmə əmrləri

| Səhnə | Zəif v75 → v76 | Yüksək v75 → v76 |
|---|---|---|
| Küçə döyüşü | 238 → 168 (−29 %) | 425 → 320 (−25 %) |
| Küçədə qaçış | 168 → 136 (−19 %) | 298 → 244 (−18 %) |
| Ulduz Market | 312 → 206 (−34 %) | 510 → 350 (−31 %) |
| Xəstəxana həyəti | 350 → 240 (−31 %) | 604 → 429 (−29 %) |

### Əsas axın (oyun hesabı + çəkmənin hazırlanması, ms; GL sürücüsünün xərci daxil deyil)

| Səhnə | Zəif v75 → v76 | Yüksək v75 → v76 |
|---|---|---|
| Küçə döyüşü | 4,14 → 4,01 (−3 %) | 6,57 → 6,10 (−7 %) |
| Küçədə qaçış | 4,12 → 3,94 (−4 %) | 5,15 → 4,70 (−9 %) |
| Ulduz Market | 3,54 → 3,62 (+2 %) | 6,17 → 5,14 (−16 %) |
| Xəstəxana həyəti | 4,12 → 3,56 (−14 %) | 7,17 → 5,77 (−19 %) |
| **Orta** | **−5 %** | **−13 %** |

Hər rəqəm iki ölçünün ortasıdır. Ölçülər arasında fərq 10 %-ə çatır, ona görə zəif rejimdəki −5 % səs-küy həddindədir: **zəif rejimdə JavaScript tərəfdə böyük qazanc yoxdur**. Orada gözlənilən fayda əmrlərin azalması (sürücü xərci) və yaddaşdır.

### Yaddaş (zəif rejim, tam yükləmədən sonra)

| | v75 | v76 |
|---|---|---|
| Massivlər (ArrayBuffer) | 219,9 MB | **88,4 MB** (−131,5 MB) |
| JavaScript yığını | 38,0 MB | 33,8 MB |
| Zibil yığımına gedən vaxt (Yüksək) | 0,12 ms/kadr | 0,02 ms/kadr |

### Görüntü

8 yerdə (küçə, market, xəstəxana, İçərişəhər, şəhər mərkəzi və s.) v75 və v76 şəkilləri piksel-piksel tutuşdurulub: Yüksəkdə fərq **0**, Zəifdə 7 yerdə **0**, şəhər mərkəzində ən böyük fərq 255-dən 5. Bu şəkillərdə zombi yoxdur. Uzaq zombilər ayrıca, gözlə tutuşdurulub (bax §4).

## 2. Mərhələ 1 – ölçmə (`src/bench.js`)

5 dəqiqəlik test indi əlavə olaraq göstərir:
- oyun hesabı, çəkmə və ümumi əsas axın vaxtı ayrı-ayrı;
- **videoçip vaxtı** (`EXT_disjoint_timer_query_webgl2`, gözləmədən oxunur). Brauzer icazə vermirsə, bu açıq yazılır. Məntiq saxta cavabla yoxlanıb, real videoçipdə hələ yox;
- görünən cisim sayı, ən yavaş 1 % kadrın ortası, 50 və 100 ms-dən uzun kadrlar, WebView və Android versiyası;
- hər səhnə üçün dar boğaz: CPU hesabı, CPU çəkmə, GPU, yaddaş. GPU vaxtı ölçülməyibsə, nəticəyə "ehtimal" yazılır;
- səhnələr sabit toxumla başlayır, yəni zombilərin seçimi təkrarlana biləndir. Kadr sürəti fərqlənəndə gediş tam eyni olmaya bilər.

## 3. Mərhələ 2 – çəkmə

- **Birləşdirmə (`src/batch.js`, yeni).** Eyni materiallı hərəkətsiz parçalar ortaq buferdədir və bir əmrlə (`WEBGL_multi_draw`) çəkilir. Hər parça **əvvəlki kimi ayrıca** yoxlanır: məsafə, Frustum, Occlusion, əks olunma. Heç bir yoxlama söndürülməyib. Genişlənmə olmayan telefonda ehtiyat yol işləyir, görüntüsü 5 yerdə eynidir.
- **Frustum:** hərəkətsiz obyektin dünya kürəsi hazır saxlanır, hər yoxlamada matrisə vurulmur.
- **Render hədəfləri:** ölçü və format dəyişməyibsə, yenidən yaradılmır.
- **Dəyişdirilmədi:** `weakSort`, `zBk`, `pgId`. Profildə 0,05 ms-dən azdır, düzəliş əsaslı deyil.

## 4. Mərhələ 3 – zombilər

- **Uzaq zombilər (`src/crowd.js`, yeni).** Hədd: Aşağı/zəif 15 m, Orta 24 m, Yüksək 32 m, Ultra 44 m. Uzaqdakılar bir əmrlə, sadələşdirilmiş həndəsə (orta ~1000 üçbucaq, əvvəl ~1900) və ortaq toxuma ilə çəkilir. Nişangahla yaxınlaşanda hədd də uzaqlaşır. Yaralı, ölən, yanan və nəhəng zombi həmişə tam modeldir.
- 16 uzaq zombi olan səhnədə fərq: 393 → 378 əmr (zəif), 640 → 610 (yüksək).
- **GPU Instancing əvəzinə bu üsul seçildi:** zombilər 19 fərqli modeldir, instancing hər model üçün ayrı əmr istəyərdi.
- **Animasiya:** uzaqda poza 2 kadrdan, 40 m-dən sonra 3 kadrdan bir hesablanır. Köhnə səhv düzəldi: buraxılan kadrların vaxtı itirdi və uzaq zombinin addımı yavaş görünürdü.
- **Matrislər:** kadrdan kənar və yerdə hərəkətsiz qalan zombinin sümükləri yenidən hesablanmır.
- **Məkan şəbəkəsi:** 14–24 zombidə fərq yoxdur, 40 zombidə 11 → 4 mikrosaniyə. Fayda çox kiçikdir.
- Zombi sayı, canı, sürəti, hücumu və missiyalar dəyişməyib.

## 5. Mərhələ 4 – yaddaş

- Hərəkətsiz həndəsə, işıq xəritələri (17 MB) və model oxuyucuları videoçipə ötürüləndən sonra RAM-dan silinir.
- Həndəsə yükləmə ekranında ötürülür, oyunda ilk baxışda ötürmə gecikməsi olmur. Əvəzi: kompüterdə yükləmə 22,9 → 24,2 s çıxıb (bir ölçü).
- **KTX2/Basis əlavə edilmədi:** oyunda artıq ETC2 sıxma var (126 → 41 MB, əvvəlki ölçü). Basis açıcısı əlavə kod və yükləmə vaxtıdır, fayl isə 32 MB həddinə yaxındır. Ayrıca sınanmayıb.
- **Xəritənin hissə-hissə yüklənməsi və toxumaların gec yüklənməsi əlavə edilmədi:** əsas artıq yaddaş RAM nüsxələri idi, onlar silindi. Telefon hesabatı yaddaşı hələ dar boğaz göstərsə, növbəti addım budur.

## 6. Mərhələ 5 – əsas axın

| | v75 | v76 |
|---|---|---|
| Yol sahəsi (`Field.compute`) | hər 0,33 s-də bir kadrda | 1–3 kadra bölünür, yer dəyişməyibsə hesablanmır |
| Qapı açılanda xəritə (`buildNav`) | bir kadrda, 8,0 ms (ən çox 11,5) | 4–5 kadra bölünür, ən uzun hissə 6,3 ms |
| `navSeal` | 10 ms | 4,8 ms |

Nəticələr köhnə alqoritmlə xana-xana tutuşdurulub: yol sahəsində 8 nöqtədə, xəritədə 23 halda **0 fərq**.

**Web Worker rədd edildi:** cədvəlləri göndərmək əsas axında 1,2–4,8 ms çəkir, hesabın özü isə 0,2–0,8 ms.

## 7. Mərhələ 6 – kiçik düzəlişlər

- `radar()` göstəriləcək heç nə olmayanda kətana toxunmur; HUD üslubu və yazısı yalnız dəyişəndə yazılır.
- `ik0()`, `mateFire()`, `updLights()` vektor və massivləri təkrar istifadə edir.
- `openDoor()` yol hesabını gözləmir.
- Oyun gedərkən silah şəkli videoçipi gözlətmədən oxunur. Lobbi və yükləmədə köhnə üsul qalır.

## 8. Mərhələ 7 – Android cihazları

Cihaz tanınması və pillələr olduğu kimi qalıb, bu dəyişikliklər hamısına aiddir. Güclü telefonlarda keyfiyyət parametrləri azaldılmayıb.

| Cihaz | v76 | Son real hesabat |
|---|---|---|
| Honor LAB-LX1 | **sınanmayıb** | v73: orta 19,9 FPS, 336 donma |
| Galaxy A52 | **sınanmayıb** | v69 (Yüksək): 24 FPS, 65 donma |
| Galaxy S25 | **sınanmayıb** | v72: 60 FPS, 0 donma |
| Galaxy A14, A53, Redmi Note 13 | **sınanmayıb** | hesabat yoxdur |

LAB-LX1-də sabit 30 FPS **təsdiqlənməyib**. Üçbucaq sayı demək olar dəyişmədiyi üçün dar boğaz videoçipdirsə, artım kiçik ola bilər. Yeni hesabat bunu birbaşa göstərəcək.

## 9. Mərhələ 8 – yoxlama

| Yoxlama | Nəticə |
|---|---|
| Hekayə, bot başdan sona | qalib (adi rejim 2/2; zəif rejim 6 cəhddən 5 qalibiyyət, 1 məğlubiyyət; v75 zəif 2/2) |
| Sığınacaq, sonsuz rejim (740 s), lobbi (35 yoxlama) | xəta 0 |
| Maşın, böyük xəritə, GPS, joystik, qumbara (Chrome 95) | işləyir |
| Keyfiyyətin oyun içində dəyişməsi (6 keçid) | qara ekran yoxdur |
| 30 dəqiqə **oyun vaxtı**, 4 dəfə yenidən başlama | xəta 0, görünməyən zombi 0, JS 38,1 → 38,4 MB, massivlər 97,4 MB sabit |
| APK | yığılıb, imza v75 ilə eynidir, `file://` ilə internetsiz açılır |

30 dəqiqəlik sınaq sürətləndirilmiş və şəkil çəkilmədən aparılıb: istilik və videoçip yükünü göstərmir.
Məğlubiyyət təsadüfi gedişə oxşayır, amma 6 cəhd bunu sübut etmək üçün azdır. Zombi sayı və çətinlik kodu dəyişməyib.

## 10. Növbəti addım

LAB-LX1-də Parametrlər › Video › Statistika › Başlat. "Dar boğaz" sətri CPU yoxsa GPU olduğunu deyəcək, sonrakı iş ona görə seçilməlidir.
