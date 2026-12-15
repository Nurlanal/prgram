# Mənim Büdcəm

Tamamilə **offline** işləyən Android şəxsi maliyyə (gəlir/xərc) idarəetmə tətbiqi.
Azərbaycan dilində, AZN (₼) valyutası ilə. İnternet, server, API, Firebase və bulud yoxdur –
bütün məlumatlar yalnız telefonun daxili yaddaşında (Room/SQLite) saxlanılır.

| İşıqlı | Tarixçə | Statistika | Xərc əlavə et | Qaranlıq |
|---|---|---|---|---|
| ![](docs/screenshots/01_home_light.png) | ![](docs/screenshots/03_history.png) | ![](docs/screenshots/04_stats.png) | ![](docs/screenshots/07_add_expense.png) | ![](docs/screenshots/08_home_dark.png) |

## Hazır APK

| Fayl | Təsvir |
|---|---|
| [`apk/MenimBudcem-1.0.0-release.apk`](apk/MenimBudcem-1.0.0-release.apk) | Release (kiçildilmiş, imzalanmış, ~2,4 MB) – **telefona bunu quraşdırın** |
| [`apk/MenimBudcem-1.0.0-debug.apk`](apk/MenimBudcem-1.0.0-debug.apk) | Debug versiya (ayrıca tətbiq kimi quraşdırılır: `az.menimbudcem.app.debug`) |

Quraşdırma: APK-nı telefona köçürün → açın → "Naməlum mənbələrdən quraşdırma"ya icazə verin.
Minimum Android 8.0 (API 26).

## İmkanlar

- **Ana səhifə:** ümumi balans (böyük göstərici), bugünkü gəlir/xərc, bu ayki gəlir/xərc,
  ümumi qalıq (borclar nəzərə alınmaqla), hesablar üzrə balans, bugünkü vəziyyət kartı.
- **Gəlir əlavə et:** məbləğ, ad, kateqoriya, tarix, qeyd.
- **Xərc əlavə et** (ayrıca böyük qırmızı düymə): məbləğ, kateqoriya, harada xərclənib, tarix və saat, qeyd.
  Tarix və saat avtomatik götürülür, istəyə görə dəyişdirilə bilər.
- **Kateqoriyalar:** Market, Yemək, Yanacaq, Nəqliyyat, Geyim, Kommunal, Telefon və internet, Əyləncə,
  Sağlamlıq, Ev xərcləri, Digər + öz kateqoriyanızı (ikon və rənglə) yaratmaq.
- **Günlük hesabat:** günün əvvəlindəki pul, gəlir, xərc, nəyə xərclənib (diaqram), günün sonunda qalan.
  Tarix seçərək əvvəlki günlərə baxmaq.
- **Tarixçə:** bütün əməliyyatlar tarixə görə, günlərə qruplaşdırılmış; axtarış və filtrlər;
  redaktə və silmə (təsdiqlə). Balans avtomatik yenidən hesablanır.
- **Statistika:** günlük / həftəlik / aylıq xərc qrafikləri, kateqoriyalar üzrə halqa diaqramı,
  gəlir-xərc müqayisəsi, qənaət dərəcəsi.
- **Borclar:** kimə borc vermişəm / kimdən almışam, məbləğ, ödəniş tarixi, qalan borc,
  hissə-hissə ödəniş. Borclar gəlir/xərc kimi yazılmır → balansda iki dəfə hesablanmır.
- **Pul kisələri:** Nağd pul, Bank kartı, Digər hesab; hesablar arası köçürmə (ümumi balans dəyişmir).
- **Təhlükəsizlik:** PIN kod (PBKDF2 heşi ilə saxlanılır, 5 səhv cəhddən sonra gözləmə), barmaq izi ilə açılış,
  30 saniyədən çox arxa planda qaldıqda avtomatik kilid.
- **Ehtiyat nüsxə:** JSON backup yaratmaq, telefondakı fayldan bərpa etmək, CSV ixracı (Excel üçün, UTF-8).
- **Dizayn:** Material 3, Dark/Light/Sistem teması, yaşıl = gəlir, qırmızı = xərc,
  aşağı menyu (Ana səhifə, Tarixçə, Statistika, Hesabım) və ortada böyük **+** düyməsi.

## Hesablama qaydaları

```
Ümumi balans = Σ hesabların başlanğıc balansı + bütün gəlirlər − bütün xərclər
               − verilən borclar + geri alınan borc ödənişləri
               + alınan borclar − ödənilən borclar
Ümumi qalıq  = Ümumi balans + mənə qaytarılacaq borclar − mənim borclarım
```

- Köçürmə bir hesabdan çıxır, digərinə girir – ümumi balansa və statistikaya təsir etmir.
- Borcun verilməsi/qaytarılması gəlir və ya xərc sayılmır (iki dəfə hesablanmır).
  Tətbiqdən əvvəlki köhnə borcu qeyd edərkən "Balansa təsir etsin" söndürülə bilər.
- Məbləğlər qəpiklə tam ədəd (`Long`) kimi saxlanılır – yuvarlaqlaşdırma xətası yoxdur.
- Sıfır, mənfi və düzgün olmayan məbləğlər qəbul edilmir.
- Eyni əməliyyat (eyni növ, məbləğ, hesab, kateqoriya, ad, qeyd, ±1 dəqiqə) ikinci dəfə yazılmır;
  saxlama zamanı düymə bloklanır.
- İlk açılışda heç bir demo məlumat yaradılmır – istifadəçi öz başlanğıc balansını daxil edir.

## Offline zəmanəti

- `AndroidManifest.xml`-də `INTERNET` icazəsi yoxdur; kitabxanalardan gələ biləcək
  `INTERNET`/`ACCESS_NETWORK_STATE` icazələri `tools:node="remove"` ilə silinir.
- `allowBackup="false"` və `data_extraction_rules.xml` – məlumatlar Google buluduna da köçürülmür.
- Backup/CSV faylları Android-in fayl seçicisi (Storage Access Framework) ilə istifadəçinin seçdiyi
  yerə yazılır, əlavə yaddaş icazəsi tələb olunmur.

## Texnologiyalar

Kotlin 2.1 · Jetpack Compose (Material 3) · Room 2.6 · Navigation Compose · AndroidX Biometric ·
kotlinx.serialization · minSdk 26 / targetSdk 35 · Gradle 8.14 / AGP 8.9.

## Layihənin quruluşu

```
app/src/main/java/az/menimbudcem/app/
├── data/model        Room cədvəlləri (Wallet, Category, Transaction, Debt, DebtPayment)
├── data/db           DAO-lar və AppDatabase
├── data/repo         BudgetRepository – bütün yazma əməliyyatları, yoxlamalar, dublikat qoruması
├── data/backup       JSON backup/bərpa və CSV ixracı
├── data/prefs        Tema, PIN, barmaq izi parametrləri
├── domain            Money (AZN format), BalanceCalculator, Reports, Stats, Validation
├── security          PIN heşləmə (PBKDF2)
└── ui                Compose ekranları, qrafiklər, naviqasiya, tema
```

## Testlər

```bash
./gradlew testDebugUnitTest
```

35 avtomatik test (cihaz/emulyator tələb etmir):

- `MoneyTest`, `BalanceCalculatorTest`, `StatsTest`, `ValidationAndSecurityTest` – balans, gündəlik/aylıq
  hesablamalar, köçürmə, borclar, statistikalar, AZN formatı, PIN heşi, JSON/CSV.
- `RepositoryTest` (Robolectric + real Room) – əlavə/redaktə/silmədə balansın yenilənməsi,
  dublikatın rədd edilməsi, sıfır/mənfi məbləğ, hissə-hissə borc ödənişi, backup → silmə → bərpa,
  verilənlər bazası bağlanıb yenidən açıldıqda məlumatların qalması.
- `AppFlowTest` – real `MainActivity` ilə uçdan-uca ssenari: ilk quraşdırma → xərc → gəlir → redaktə →
  təsdiqlə silmə → borc → balansın yoxlanması.
- `ScreenshotTest` – ekran şəkillərini `app/build/screenshots/` qovluğuna yazır.

## Özünüz yığmaq (build)

1. Android Studio ilə layihəni açın (və ya `local.properties`-də `sdk.dir` göstərin).
2. Debug: `./gradlew assembleDebug` → `app/build/outputs/apk/debug/app-debug.apk`
3. Release: layihənin kökündə `keystore.properties` yaradın:
   ```properties
   storeFile=/yol/menim-budcem-release.jks
   storePassword=...
   keyAlias=menimbudcem
   keyPassword=...
   ```
   sonra `./gradlew assembleRelease` → `app/build/outputs/apk/release/app-release.apk`.
   `keystore.properties` və `*.jks` faylları `.gitignore`-dadır və heç vaxt commit edilməməlidir.

> Vacib: tətbiqi yeniləyərkən eyni açar (keystore) ilə imzalanmış APK quraşdırılmalıdır,
> əks halda Android köhnə versiyanı silməyi tələb edəcək. Açarı itirməyin və yeniləmədən əvvəl
> JSON backup yaradın.
