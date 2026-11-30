# Barkod Sayım — Android Offline İnventar Sayımı

Mağaza, anbar və marketlərdə məhsul sayımı üçün **100% internetsiz** işləyən Android proqramı.
Kotlin + Jetpack Compose (Material 3) + Room + MVVM. Android 8.0 (API 26) və yuxarı.

- Hazır APK: [`apk/BarkodSayim-1.2.0-debug.apk`](apk/BarkodSayim-1.2.0-debug.apk)
- Test üçün nümunə Excel: [`sample/numune_mehsullar.xlsx`](sample/numune_mehsullar.xlsx)

---

## 1. Telefona quraşdırma

1. `BarkodSayim-1.2.0-debug.apk` faylını telefona köçürün (USB kabel, Telegram, WhatsApp "Saxlanılanlar" və s.).
2. Fayla toxunun. Telefon "Naməlum mənbələrdən quraşdırma" icazəsi istəsə, açın
   (*Ayarlar → Təhlükəsizlik → Naməlum proqramları quraşdır*).
3. **Quraşdır** düyməsini basın. Proqram "Barkod Sayım" adı ilə görünəcək.
4. İlk dəfə sayım ekranı açılanda kamera icazəsi istənilir. **İcazə ver** düyməsini basın.

> Proqramın internet icazəsi ümumiyyətlə yoxdur. Telefon "Uçuş rejimi"ndə olanda da tam işləyir.

## 2. Məhsulları Excel-dən yükləmək

1. Əsas ekranda **Excel import** → **Fayl seç** düyməsini basın və `.xlsx`, `.xls` və ya `.csv` faylını seçin.
2. Proqram sütunları başlıq adlarına görə avtomatik tanıyır:

   | Barkod | Məhsul adı | Məhsul kodu | Qiymət | Sistem üzrə miqdar (istəyə görə) |
   |---|---|---|---|---|
   | 4761234567890 | Coca-Cola 500ml | CC500 | 1.20 | 48 |

   Başlıqlar fərqlidirsə (məs. "Ştrix kod", "Artikul", "Цена"), hər sahə üçün sütunu siyahıdan özünüz seçin.
3. İmport rejimini seçin:
   - **Yenilə və əlavə et** — mövcud barkodlar yenilənir, yeniləri əlavə olunur;
   - **Yalnız yeniləri əlavə et** — bazada olan barkodlara toxunulmur;
   - **Bazanı əvəz et** — köhnə məhsullar silinir, fayl təzədən yüklənir.
4. **Davam et**. Faylda təkrar barkod varsa, proqram siyahı ilə xəbərdarlıq edir (sonuncu sətir götürülür).
5. Sonda neçə məhsulun əlavə/yeniləndiyi göstərilir.

Məhsullar həmişə **adı ilə** saxlanılır. Başlıq adı tanınmasa, proqram mətn olan sütunu avtomatik "Məhsul adı"
seçir; "Məhsul adı" sütunu seçilmədən import başlamır. Adı boş olan sətirlər "Adsız məhsul" kimi düşür.

Hər məhsulun yanında **barkoduna uyğun barkod şəkli** göstərilir (Məhsullar siyahısı, məhsul kartı, skan nəticəsi).
Şəkil telefonda, internetsiz yaradılır: düzgün yoxlama rəqəmli 13 rəqəmli kod → EAN-13, 8 → EAN-8,
12 → UPC-A, qalanları → Code 128. Şəkil skan edilə biləndir — ekrandakı barkodu başqa scanner ilə oxutmaq olar.

Barkodlar həmişə mətn kimi saxlanılır: `0012345678905` kimi sıfırla başlayan barkodlar qorunur
(Excel-də xana rəqəm formatında olsa belə, `0000000000000` formatı tanınır).

## 3. Sayım aparmaq

1. Əsas ekranda **SAYIMA BAŞLA** → sayıma ad verin (məs. *30.11.2026 – Market əsas sayım*) → **Başla**.
2. Barkodu oxudun. Bunun üç yolu var:
   - **Kamera** — ekranın üst hissəsində kamera daim açıqdır, ardıcıl oxuyur. 🔦 düyməsi fənəri yandırır;
   - **Bluetooth scanner** — scanner-i telefonla klaviatura (HID) rejimində cütləşdirin;
   - **USB OTG scanner** — OTG adapterlə telefona taxın.
   Scanner-lər əlavə ayar istəmir: sayım ekranı açıq olanda oxunan barkod avtomatik qəbul olunur.
3. Hər skan məhsulun sayını **+1** artırır (50 dəfə skan = 50). Uğurlu skan qısa səs + vibrasiya verir,
   tapılmayan barkod isə fərqli səs və qırmızı **"Bu barkod bazada yoxdur"** xəbərdarlığı.
4. Düymələr:
   - **Geri al** — son əməliyyatı (səhv skanı) ləğv edir. Bir neçə dəfə basmaq olar;
   - **Əl ilə** — barkodu klaviatura ilə daxil etmək;
   - **Axtar** — məhsulu adına/koduna görə tapıb +1 əlavə etmək (barkodsuz məhsullar üçün də);
   - **Kamera** — kameranı açıb-bağlamaq.
5. **Siyahı** tabında hər məhsulun yanında **−** / **+** düymələri var. Rəqəmə toxunsanız, sayı əl ilə yaza,
   **Sıfırla** və ya **Sil** edə bilərsiniz. Siyahıda axtarış və sıralama (son skan, ad, miqdar, məbləğ, barkod) var.
   Son skan olunan məhsul yaşıl rənglə vurğulanır.
6. **Tapılmayan** tabında bazada olmayan barkodlar saxlanılır. **Məhsul yarat** ilə həmin barkoddan dərhal yeni
   məhsul yaradılır və onun bütün skanları sayıma köçürülür.
7. **Tarixçə** tabında bütün skanlar vaxtı və mənbəyi (kamera/scanner/əl ilə) ilə görünür.
8. Yuxarıdakı ⏸ düyməsi sayımı **dayandırır**, ▶ isə **davam etdirir**. ⋮ menyusunda: adı dəyiş,
   bütün sayları sıfırla, **Sayımı tamamla**.

Hər skan dərhal telefonun yaddaşına yazılır. Proqram bağlansa, telefon söndürülsə və ya yenidən başlasa,
yarımçıq sayım itmir — əsas ekranda "Aktiv sayım" kartı görünür, **SAYIMA BAŞLA** → **Davam et**.

## 4. Sayımlar və tarixçə

- **Sayımlar** — bütün sessiyalar: davam et, adını dəyiş, tamamla, yenidən aç, sil.
- **Sayım tarixçəsi** — tamamlanmış sayımlar və yekun statistikası.

## 5. Nəticələri ixrac etmək (Excel / CSV / PDF)

1. **Excel export** → sayımı seçin (və ya sayım ekranında ⋮ → *Nəticə və ixrac*).
2. Seçim edin: **Yalnız skan edilənlər** və ya **Bütün məhsullar** (skan edilməyənlər 0 ilə).
3. **Excel-ə ixrac et**, **CSV** və ya **PDF** düyməsini basın.
4. Açılan pəncərədə: **Paylaş** (WhatsApp, Telegram, e-poçt…), **Saxla** (telefonun yaddaşına) və ya **Aç**.

Excel faylındakı sütunlar: *Məhsul adı, Barkod, Məhsul kodu, Sistem üzrə miqdar, Faktiki say, Fərq, Qiymət,
Ümumi məbləğ, Sayım tarixi*, sonda **CƏMİ** sətri. Əlavə vərəqlər: *Tapılmayan barkodlar* və *Məlumat* (statistika).

> "Sistem üzrə miqdar" import faylında həmin sütun olduqda doldurulur; "Fərq" = faktiki − sistem.

## 6. Qiymət çapı (etiketlər)

1. Sayım ekranında ⋮ → **Qiymət çapına köçür**. Seçimlər:
   - **Hər məhsula 1 etiket** və ya **Sayılan miqdar qədər etiket**;
   - **Köçürdükdən sonra bu sayımdan çıxar** (məhsullar sayım siyahısından çıxarılıb çap bölməsinə keçir).
   Tək məhsul üçün: siyahıda rəqəmə toxunun → **Qiymət çapına əlavə et**.
2. Əsas ekranda **Qiymət çapı** bölməsi açılır: hər məhsulun adı, qiyməti, barkod şəkli və etiket sayı (− / +).
   Məhsula toxunub qiyməti dəyişə bilərsiniz (istəsəniz bazada da yenilənir). + ilə bazadan məhsul əlavə etmək olar.
3. Etiket ölçüsünü seçin: termal printer üçün 58×40, 40×30, 58×30 mm və ya A4 vərəqdə 24 / 40 etiket.
4. **Printerə göndər** — etiketlər Bluetooth termal printerə birbaşa göndərilir (aşağıya bax).
   **Android çap** — sistem çap xidməti (printer plagini və ya "PDF kimi saxla"). **PDF** — faylı paylaşmaq üçün.
5. Məhsula toxunaraq **adını, barkodunu (kamera ilə də), kodunu, qiymətini və etiket sayını** dəyişə bilərsiniz.
   "Dəyişiklikləri məhsul bazasında da saxla" seçili olduqda məhsul bazası və açıq sayımlar da yenilənir.
   Sayım ekranında da: rəqəmə toxunun → **Məhsulu redaktə et**.

### Bluetooth termal printer

1. Printeri yandırın və telefonun **Bluetooth ayarlarında** cütləşdirin (PIN adətən `0000` və ya `1234`).
2. **Qiymət çapı** → **Printer: Ayarla** → siyahıdan printeri seçin (Android 12+ "Yaxındakı cihazlar" icazəsi istəyir).
3. **Printer dilini** seçin:
   - **TSPL** — etiket printerləri (Xprinter XP-365B/420B/236B, HPRT, Gprinter, iDPRT və s.). Etiketlər arası boşluğu (adətən 2 mm) və qaralığı ayarlayın;
   - **ESC/POS** — çek printerləri (58 mm → 384 nöqtə, 80 mm → 576 nöqtə);
   - **ZPL** — Zebra printerləri.
4. Etiket ölçüsünü printerdəki etiketə uyğun seçin (məs. 58×40 mm) və **Test çapı** edin.
   Etiket tam qara çıxarsa — "Rəngləri tərs çevir"i seçin; etiketlər sürüşürsə — boşluq (gap) dəyərini düzəldin.
5. **Yadda saxla** → **Printerə göndər**. Hər məhsul seçilən sayda etiketlə çap olunur.

Çap internet tələb etmir — telefon printerə birbaşa Bluetooth ilə qoşulur.

Hər etiketdə: məhsulun adı, iri şriftlə qiymət (₼), barkod şəkli və rəqəmləri, istəyə görə məhsul kodu.

## 7. Ayarlar

- Tema: Sistem / Açıq / Qaranlıq; sayım zamanı ekranın sönməməsi.
- Səs və vibrasiya; kameranın avtomatik açılması.
- Kamera: ikiqat yoxlama (iki ardıcıl kadrda eyni nəticə — səhv oxunmaya qarşı) və eyni barkodu təkrar
  saymaq üçün fasilə (məhsulu kameranın qarşısında saxladıqda dəfələrlə sayılmasın).
- Scanner: Enter göndərməyən scanner-lər üçün avtomatik tamamlama; Zebra/Honeywell/Urovo kimi daxili
  scanner-li terminallar üçün **Broadcast Intent** (action və extra açarı).
- **Backup** — bütün məhsul və sayımları bir `.db` faylına yazır. **Bərpa et** — həmin fayldan bərpa edir
  (proqram yenidən başladılır).

## 8. Scanner qeydləri

- Scanner klaviatura rejimində olmalı və barkoddan sonra **Enter** (CR) göndərməlidir (əksər scanner-lərdə standartdır).
- Klaviatura dili/registri: scanner-in "US keyboard" rejimi tövsiyə olunur.
- Terminallarda (məs. Zebra DataWedge) "Keystroke output" rejimi əlavə ayar tələb etmir; "Intent output" istifadə
  edirsinizsə, eyni action adını Ayarlarda yazın.

---

## Texniki məlumat (proqramçılar üçün)

**Build:** Android Studio (Ladybug və ya daha yeni) ilə layihəni açın və ya:

```bash
./gradlew :app:assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
./gradlew :app:testDebugUnitTest    # Robolectric testləri
./gradlew :app:assembleRelease      # kiçildilmiş (R8) APK, debug açarı ilə imzalanır
```

GitHub-a hər push-da `.github/workflows/android.yml` APK-nı build edir və artefakt kimi yükləyir.

**Strukturu:**

```
app/src/main/java/az/sayim/barkod/
├── data/db/        Room: Entities, DAO-lar, AppDatabase (WAL)
├── data/repo/      ProductRepository, CountRepository (skan, geri al, sessiyalar), SettingsRepository (DataStore)
├── excel/          XlsxReader (axın əsaslı), XlsReader (JExcelAPI), CsvReader, XlsxWriter
├── importer/       ImportService: sütun xəritələmə, dublikat yoxlaması, 500-lük toplu yazma
├── export/         ExportService: XLSX / CSV / PDF (android.graphics.pdf)
├── scanner/        CameraBarcodeAnalyzer (ML Kit), CameraScanGate, HardwareScanner (HID), ScanFeedback
├── backup/         BackupManager (lokal .db backup/restore)
├── ui/             Compose ekranları, tema, komponentlər
├── AppContainer.kt Sadə DI konteyneri
└── MainActivity.kt Scanner klaviatura hadisələrini Activity səviyyəsində tutur
```

**Offline zəmanəti:** `AndroidManifest.xml`-də `INTERNET` və `ACCESS_NETWORK_STATE` icazələri
`tools:node="remove"` ilə məcburi silinir — kitabxanalar əlavə etsə belə, proqram şəbəkəyə qoşula bilməz.
ML Kit-in *bundled* versiyası istifadə olunur (model APK daxilindədir, Google Play Services tələb etmir).
`allowBackup=false` — məlumatlar Google buluduna da köçürülmür. Firebase, analitika, reklam yoxdur.

**Excel kitabxanası seçimi:** Apache POI (OOXML) Android-də böyük ölçü, `java.awt`/StAX asılılıqları və yavaş
işləmə səbəbindən istifadə edilməyib. Əvəzində `.xlsx` üçün öz axın (streaming) oxuyucu/yazıcımız var —
100.000+ sətri az yaddaşla oxuyur. Köhnə `.xls` üçün yüngül JExcelAPI istifadə olunur.

**Performans:** barkod üzrə unikal indeks (O(log n) axtarış), skanlar ardıcıl növbə ilə emal olunur
(heç bir skan itmir), məhsul siyahısı Paging 3 ilə, import 500 sətirlik tranzaksiyalarla, ixrac 2000 sətirlik
hissələrlə aparılır.

**Testlər** (`app/src/test`): xlsx/xls/csv oxuma-yazma və baş sıfırların qorunması, 2500 sətirlik import +
dublikatlar, 50 skan → 50, UPC/EAN uyğunluğu, geri al (skan, düzəliş, silmə), tapılmayandan məhsul yaratma,
Excel ixracı, həmçinin bütün əsas ekranları açıb USB/Bluetooth scanner klaviatura girişini simulyasiya edən UI testi.
