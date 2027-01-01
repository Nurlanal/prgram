# DİRƏNİŞ: çatışmayan optimallaşdırmalar

**Versiya:** v75, commit `dc2ddb5`. Bu siyahı təklifdir: **heç biri tətbiq olunmayıb.** Gözlənilən qazanc rəqəmlə yazılmır, çünki telefonda ölçülməyib.

## Tövsiyə etdiyim sıra

1. **Ölçü:** LAB-LX1, A52, A53, A14 və Redmi Note 13-də v75 hesabatı.
2. **Uzun sınaq:** bir telefonda 30 dəqiqə (yaddaş və istilik).
3. Hesabat CPU məhdudiyyətini təsdiqləsə, aşağıdakı 1-ci və 2-ci bənd.
4. Hesabat yaddaş çatışmazlığını göstərsə, 3-cü bənd.

## Tam çatışmayanlar

| № | Optimallaşdırma | Vəziyyət | Hansı problemi həll edir | Çətinlik | Risk | Tövsiyə |
|---|---|---|---|---|---|---|
| 1 | Uzaq zombilər üçün instancing və ya sadə model | 🔴 | Çəkmə əmrləri, sümük hesabı (M1) | Orta | Uzaqda animasiya sadələşir | ✅ Birinci |
| 2 | Yol sahəsi və naviqasiya torunu Web Worker-ə keçirmək | 🔴 | Qısa sıçrayışlar (H1, M3) | Orta | `file://` ünvanında Worker işə düşməyə bilər: əvvəl WebView-da yoxlanmalıdır | Ölçüdən sonra |
| 3 | Xəritəni hissə-hissə yükləmək və boşaltmaq | 🔴 | Yaddaş, açılış vaxtı (H2, H3) | Yüksək | Yeni hissəyə keçəndə donma | Yaddaş təsdiqlənsə |
| 4 | Texture streaming | 🔴 | Tekstura yaddaşı (H2) | Yüksək | Bulanıq görünən anlar | 3 ilə birgə |
| 5 | Hazır sıxılmış tekstura (KTX2/Basis) | 🔴 | Açılışda telefonda sıxışdırma işi (H3) | Orta | Fayl ölçüsü arta bilər | Ölçüdən sonra |
| 6 | Dynamic batching | 🔴 | Kiçik obyektlərin əmrləri | Orta | CPU-da birləşdirmə əksinə ağır ola bilər | ❌ Lazım deyil, 1 daha yaxşıdır |
| 7 | OffscreenCanvas ilə ayrı render axını | 🔴 | Bir axın problemi (H1) | Çox yüksək | Oyunun böyük hissəsi yenidən yazılmalıdır | ❌ |
| 8 | SSR | 🔴 | Yalnız görüntü | Yüksək | GPU yükünü artırır | ❌ Planar əks olunma bəsdir |
| 9 | Motion Blur | 🔴 | — | — | İstifadəçi istəmir | ❌ |
| 10 | AAB yığımı | 🔴 | Google Play | Aşağı | Yox | Mağazaya çıxanda |

## Qismən olanlar

| Optimallaşdırma | İndi | Nə çatmır |
|---|---|---|
| Occlusion Culling | Telefonda Aşağı və Orta | Yüksək rejim və şəhər mərkəzi |
| LOD | Personaj, detal, UAZ; zəif çipdə binalar | Orta çipli telefonda binalar |
| Texture Compression | Zəif/orta çip və az RAM | Güclü telefonlar (yaddaş qənaəti üçün) |
| GPU Instancing | Hissəcik, yağış, şəhər əşyaları | Zombilər |
| Asynchronous Loading | Addımlı açılış | Məlumatın başqa axında açılması |
| GC Optimization | Ortaq vektorlar, hovuzlar | M4-dəki funksiyalar |
| Object Pooling | Zombi, hissəcik, işıq | Səs düyünləri, atılan qumbara modeli |
| Multi-threading | Java köməkçi axınları | Oyun məntiqi |
| Chunk Loading | Göstər/gizlət | Yaddaşdan boşaltma |

## Kiçik və təhlükəsiz düzəlişlər

| Düzəliş | Yer | Fayda |
|---|---|---|
| 12 ölü funksiyanı silmək | [ALL_FUNCTIONS.md](ALL_FUNCTIONS.md#istifadə-olunmayan-funksiyalar) | Təmiz kod, sürətə təsirsiz |
| Təhlükə radarını yalnız göstəriləcək şey olanda çəkmək | `radar` game.js:383 | Hər kadr kiçik qənaət |
| `ik0` və `mateFire` daxilində ortaq vektor | `ik0` actors.js:158, `mateFire` actors.js:152 | Az GC |
| İşıq siyahısını təkrar istifadə etmək | `updLights` fx.js:58 | Az GC |
| Qapı açılanda torun yalnız həmin hissəsini yeniləmək | `openDoor` game.js:302 | Sıçrayışsız qapı |
| Təkrar köməkçiləri (`R`, `B`, `mk`) bir yerə yığmaq | data.js | Təmiz kod |
| `README.md` məhdudiyyətlərini yeniləmək | `README.md` | Düzgün sənəd |
| `build.sh`-dəki standart parolu çıxarmaq | `android/build.sh` | Təhlükəsizlik |

## Aparılmamış sınaqlar

| Sınaq | Niyə vacibdir |
|---|---|
| v75 real telefonda | v74 və v75 düzəlişlərinin nəticəsi məlum deyil |
| 30–60 dəqiqəlik fasiləsiz oyun | Yaddaş artımı və istiləşmə |
| Oyunu arxa plana atıb qayıtmaq, zəng gəlməsi | Görüntü və səsin bərpası |
| Tam APK-nın Android 12–15-də sınağı | Emulyatorda mümkün olmadı |
| İlk açılış müddəti zəif telefonda | H3-ün real ölçüsü |

## Əlavə oluna bilən parametrlər

- Ayrıca görünüş məsafəsi və kölgə məsafəsi.
- Bir düymə ilə «Performans rejimi».
- Cihaz hesabatına şeyder xətalarının yazılması.
