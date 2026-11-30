# Qiymət Çap

Marketlər üçün **tam offline** Android proqramı: Excel-dəki məhsulları telefona import edin, barkodu kamera ilə skan edib qiyməti görün və termal printerdə qiymət etiketi çap edin.

🍏 **iOS versiyası:** [`ios/`](ios/README.md). İmzasız IPA GitHub Actions ilə avtomatik yığılır və `ios-build` budağına yazılır (Sideloadly ilə quraşdırılır).

📦 **Hazır APK:** [`apk/QiymetCap-debug.apk`](apk/QiymetCap-debug.apk) (Android 7.0+)

| Ana səhifə | Məhsul tapıldı | Tapılmadı | Çap | Tünd rejim |
|---|---|---|---|---|
| ![](docs/screenshots/01_home.png) | ![](docs/screenshots/03_found.png) | ![](docs/screenshots/04_not_found.png) | ![](docs/screenshots/08_print.png) | ![](docs/screenshots/11_home_dark.png) |

![Etiketlər](docs/screenshots/etiketler.png)

## Quraşdırma
1. `apk/QiymetCap-debug.apk` faylını telefona köçürün.
2. Faylı açın → "Naməlum mənbələrdən quraşdırmaya icazə ver" → Quraşdır.
3. İlk skan zamanı kamera icazəsi verin.

## İmkanlar
- **Excel import**: `.xlsx`, `.xls`, `.csv`. Başlıq sətri avtomatik tanınır (az/en/ru adları: *Məhsul adı, Barkod, Qiymət / Satış qiyməti, Məhsul kodu, Kateqoriya*), başlıq birinci sətirdə olmaya da bilər. Barkodlar mətn kimi saxlanılır. Excel-in itirdiyi öndəki sıfırlar (UPC/EAN) bərpa olunur. Qiymət `2.50`, `2,50`, `2,50 AZN` yazıla bilər.
  - Sütunlar başlıq adlarına görə tanınır. Başlıq tanınmazsa, **xanaların məzmununa görə** tanınır (barkod, qiymət, ad sütunları). Avtomatik seçim düz olmasa, önizləmədə **"Sütunları dəyiş"** düyməsi ilə faylın ilk sətirlərinə baxıb Ad / Barkod / Qiymət / Kod / Kateqoriya sütunlarını və başlıq sətrini əl ilə seçmək olar (seçim yadda saxlanılır).
  - Importdan əvvəl önizləmə: yeni, yenilənən, dəyişməyən, təkrar barkodlar, xətalı sətirlər (sətir nömrəsi və səbəbi ilə).
  - Rejimlər: **Yenilə** (köhnə məhsullar qalır) və ya **Bütün bazanı əvəz et**.
  - Nümunə fayl: [`numune/mehsullar_numune.xlsx`](numune/mehsullar_numune.xlsx)
- **Barkod skaner** (CameraX və ML Kit, model APK-nın içindədir, internet lazım deyil): EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, QR. Çərçivə, fənər, səs/vibrasiya, barkodu əl ilə daxil etmək. Eyni barkod ardıcıl iki dəfə oxunmur.
- **Məhsul tapıldıqda**: tam ekran, böyük qiymət, barkod, kod, kateqoriya. Düymələr: **QİYMƏT ÇAP**, **YENİ SKAN**.
- **Tapılmadıqda**: barkod göstərilir, oradaca yeni məhsul əlavə etmək olur.
- **Məhsullar**: axtarış (ad, barkod, kod; Azərbaycan hərfləri nəzərə alınır), əlavə etmə, redaktə, silmə, qiyməti və barkodu dəyişmək (barkodu kamera ilə də oxutmaq olar).
- **Son skanlar**: tarix və saat ilə, lokal bazada saxlanılır.
- **Çap siyahısı (Qiymət çapı)**: skan edilən məhsullar avtomatik siyahıya düşür (Parametrlərdən söndürmək olar). Hər məhsul üçün barkod şəkli, qiymət və etiket sayı (− / +) görünür. **ÇAP ET** bütün etiketləri bir bağlantı ilə printerə göndərir. **Android çap** və **PDF** (paylaşmaq) da var. Siyahıdakı "+" düyməsi fasiləsiz skan rejimini açır: kamera bağlanmır, hər skan edilən məhsul siyahıya əlavə olunur və altda kartda göstərilir.
- **Qiymət çap**: etiketin önizləməsi, nüsxə sayı. Ölçülər: 40×30, 50×30, 58 mm, 80 mm və xüsusi ölçü. Etiketdə mağaza adı, məhsul adı, qiymət (AZN), barkod və onun rəqəmləri, istəyə görə məhsul kodu və tarix olur.
- **Parametrlər**: mağaza adı, valyuta, mövzu (sistem/ağ/tünd), etiket ölçüsü və formatı, printer, Excel sütunları, backup yaratmaq və bərpa etmək (JSON).

## Offline və məxfilik
- Məlumatlar yalnız telefondakı SQLite (Room) bazasında saxlanılır. Server, hesab və analitika yoxdur.
- `INTERNET` icazəsi **yalnız** lokal şəbəkədəki Wi-Fi printerə (TCP 9100) qoşulmaq üçündür.
- ML Kit-in Google-a statistika göndərən backend-i manifestdə söndürülüb.
- Android-in avtomatik bulud backup-ı söndürülüb (`allowBackup=false`).
- ⚠ **Proqram silinərsə baza itir.** Bu barədə ilk açılışda və Parametrlərdə xəbərdarlıq var. *Parametrlər → Backup yarat* ilə faylı kompüterdə saxlayın.

## Printerlər (vacib qeyd)
Printer modeli məlum olmadığı üçün çap modulu iki hissədən ibarətdir və hər hissə ayrıca seçilir. Hissələr bir-birindən asılı deyil:

| Bağlantı | Qeyd |
|---|---|
| Bluetooth (SPP) | Printer əvvəlcə telefonun Bluetooth parametrlərində cütləşdirilməlidir |
| Wi-Fi / LAN | RAW TCP, adətən port 9100. Telefon və printer eyni şəbəkədə olmalıdır |
| USB OTG | Telefon USB host rejimini dəstəkləməlidir |
| Android çap | Sistemin çap xidməti (Mopria, HP, Canon və s. və ya PDF) |

| Printer dili | Printerlər |
|---|---|
| **ESC/POS** | 58/80 mm çek printerləri (Xprinter XP-58/80, Goojprt, Rongta, Epson TM və s.) |
| **TSPL** | Etiket printerləri (Xprinter XP-365B/360B, TSC, Gprinter, HPRT) |

**Printer modelindən asılı olan məqamlar:**
- Printer hansı dili dəstəkləyir (ESC/POS və ya TSPL). Səhv seçilsə printer mənasız simvollar çıxarar və ya heç nə çap etməz. Bəzi etiket printerləri hər iki rejimdə işləyir (düymə ilə dəyişdirilir).
- DPI: əksəriyyəti 203, bəziləri 300.
- Etiketlər arası boşluq (*GAP*) və tündlük. Çek printerlərində kağız kəsici olmaya bilər.
- ZPL (Zebra) və CPCL dilləri hələ yoxdur. Yeni dil əlavə etmək üçün `print/Protocols.kt` faylında `PrinterProtocol` interfeysini, yeni bağlantı növü üçün isə `print/Connections.kt` faylında `PrinterConnection` interfeysini implementasiya etmək kifayətdir.
- Çap kodu real cihazda sınanmayıb (aşağıya baxın). İlk dəfə **Parametrlər → Test çapı** düyməsi ilə yoxlayın.

## Texnologiyalar
Kotlin, Jetpack Compose (Material 3), Room (SQLite), CameraX, ML Kit Barcode (bundled), ZXing (etiket barkodu), JExcelApi (.xls), xlsx üçün daxili yüngül parser, ESC/POS və TSPL. minSdk 24, targetSdk 35.

## Build
Android Studio ilə açın və ya:
```bash
./gradlew assembleDebug          # app/build/outputs/apk/debug/app-debug.apk
./gradlew testDebugUnitTest      # unit testlər və Robolectric UI testləri
```

## Yoxlanılanlar
- `assembleDebug` uğurlu oldu. APK `apksigner verify` ilə yoxlanıldı (debug imza), paket `az.qiymetcap`, minSdk 24.
- 27 test keçdi: xlsx/xls/csv import, başlığın və sütunların avtomatik tanınması (naməlum başlıqlar, başlıqsız fayl, fərqli sütun sırası), təkrar barkodlar və xətalı sətirlər, barkod məntiqi, qiymət parse, ESC/POS və TSPL kodlaması, çap siyahısı məntiqi, köhnə bazadan (v1) yeniləmədə məhsulların saxlanması. Robolectric-də proqramın özü işə salınaraq ekran axınları və Room bazası yoxlanıldı, ekran şəkilləri də oradan çıxarıldı.
- Fiziki telefonda quraşdırma, real kamera ilə skan və real printerdə çap bu mühitdə sınanmayıb (emulyator/cihaz yox idi). Bunları telefonda yoxlamaq lazımdır.
