# Google Play səhifəsi: hazır mətnlər və cavablar

## Əsas məlumat
- **Ad (30 işarəyə qədər):** Dirəniş: Zombi Sağqalma
- **Dil:** Azərbaycan (az-AZ)
- **Növ:** Oyun · **Kateqoriya:** Aksiyon · **Qiymət:** Pulsuz (pulsuz buraxılandan sonra pullu etmək olmur)

**Qısa təsvir (80 işarəyə qədər):**

> Bakı küçələrində zombilərə qarşı oflayn 3D döyüş. Komandanı qoru, sağ qal!

**Tam təsvir:**

> Şəhəri yoluxmuşlar ələ keçirib. Murad, Elvin və Ayseli götür, xəstəxananın həyətinə çat və təxliyə helikopterini gözlə.
>
> Dirəniş Bakının küçələrindən ilhamlanan, birinci şəxsdən oynanılan 3D sağqalma oyunudur. İnternet lazım deyil.
>
> • Hekayə rejimi: küçələr, market, yeraltı dayanacaq, metro və xəstəxana həyəti
> • Sonsuz sağqalma rejimi: qida, su və dərman topla, sığınacağı qoru
> • İçərişəhər və şəhər mərkəzi xəritəyə birləşib
> • Üç yoldaş: onlara izlə, gözlə və kömək et əmri ver
> • Tapança, avtomat, tüfəng, balta, qumbara və molotov, silah təkmilləşdirmə
> • Maşın sür, xəritədə naviqasiya ilə hədəfə çat
> • Azərbaycan dilində səsləndirmə və yazılar
> • Yerini və ölçüsünü özün dəyişə bildiyin düymələr
> • Zəif telefondan güclüyə qədər uyğunlaşan qrafika
>
> Oyunda reklam və alış yoxdur. Zorakılıq və qan səhnələri var.
>
> Android 5.0 və yuxarı, OpenGL ES 3.0 lazımdır. Android System WebView və Chrome yenilənmiş olsun.

**Bu versiyada yenilik (500 işarəyə qədər):**

> İlk buraxılış: hekayə, sonsuz sağqalma, İçərişəhər və şəhər mərkəzi.

## Şəkillər (`play-store` qovluğunda)
- `ikon-512.png` – tətbiq ikonu
- `banner-1024x500.png` – tanıtım şəkli
- `ekran-1 … 7.jpg` – 1920×1080, telefon üçün

## "App content" bölməsi
| Sual | Cavab |
|---|---|
| Privacy policy | `docs/play/MEXFILIK.md` faylının açıq linki |
| Ads | Yoxdur |
| App access | Bütün funksiyalar giriş olmadan açıqdır |
| Data safety: məlumat toplanır və ya paylaşılırmı? | Xeyr |
| Target audience | Yalnız 18 və yuxarı (uşaq siyasətinin tələbləri düşməsin) |
| News, health, financial, government | Xeyr |
| Advertising ID | İstifadə olunmur |

## Yaş reytinqi sorğusu (IARC)
| Sual | Cavab |
|---|---|
| Kateqoriya | Oyun |
| Zorakılıq | Var: insanabənzər yoluxmuşlara odlu silahla, tez-tez |
| Qan | Var, bədən hissələrinin zədələnməsi görünür |
| Qorxu | Var |
| Cinsi məzmun, söyüş, qumar | Yoxdur |
| Narkotik, alkoqol | Təşviq yoxdur. Molotov butulkası və dərman əşyaları var, sual düşsə, bunu yaz |
| İstifadəçilərin ünsiyyəti, yer paylaşma, alış | Yoxdur |

Cavablar doğru olmalıdır: qanı gizlətmək oyunun silinməsinə səbəb ola bilər.

## Addımlar
1. Play Console hesabı aç (birdəfəlik ödəniş, şəxsiyyətin təsdiqi).
2. **Create app**, yuxarıdakı məlumatları yaz.
3. **Internal testing**-ə `direnis.aab` faylını yüklə, Play App Signing-i qəbul et, öz telefonunda yoxla.
4. **App content** və **Store listing** bölmələrini doldur.
5. Yeni şəxsi hesabdırsa: **Closed testing** aç, ən azı 12 nəfər 14 gün fasiləsiz testdə qalsın, sonra **Production access** istə.
6. Təsdiqdən sonra **Production**-a çıxar.

## Yığmaq
```
python3 tools/build.py play
ANDROID_JAR=…/android-36/android.jar BUNDLETOOL=…/bundletool-all.jar AAPT2=…/aapt2 android/build-aab.sh
```
Hər yeniləmədə `android/AndroidManifest.xml`-də `versionCode` artmalıdır və **eyni yükləmə açarı** işlənməlidir.

## Mağaza versiyasında olmayanlar
Lisenziyası bilinməyən, qeyri-kommersiya və ya "Sketchfab Standard" olan modellər, silahlar və maşınlar; menyu videosu; yükləmə musiqisi; freesound zombi səsləri; ElevenLabs qışqırığı. Yerlərində açıq lisenziyalı və ya kodla yaradılan variantlar var.
