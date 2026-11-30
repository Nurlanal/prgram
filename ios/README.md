# Qiymət Çap — iOS (iPhone / iPad)

Android versiyası ilə eyni funksiyalar: Excel import, kamera ilə barkod skan, lokal (offline) baza, çap siyahısı, etiket çapı, PDF, backup.
Native **SwiftUI** proqramıdır, minimum **iOS 16**.

> ⚠ Bu kod **Mac olmadan** (Linux mühitində) yazılıb və hələ kompilyasiya edilməyib.
> İlk dəfə Xcode-da açanda kiçik kompilyasiya xətaları ola bilər. Onları Xcode göstərəcək, düzəltmək asandır.

## Necə açmaq və telefona yükləmək
1. Mac-da **Xcode 15+** quraşdırın (App Store-dan pulsuzdur).
2. `ios/QiymetCap.swiftpm` qovluğuna iki dəfə klikləyin. Xcode-da açılacaq. (iPad-də **Swift Playgrounds** ilə də açılır.)
3. Xcode-da: **Signing & Capabilities → Team** bölməsində Apple ID-nizi seçin.
4. iPhone-u kabellə qoşun, yuxarıda cihazı seçin və ▶ **Run** düyməsini basın.
   - Pulsuz Apple ID ilə proqram telefonda **7 gün** işləyir, sonra yenidən Run etmək lazımdır.
   - Uzunmüddətli paylamaq üçün (TestFlight / App Store) **Apple Developer Program** hesabı lazımdır (illik 99 $).
5. iPhone-da ilk dəfə: **Parametrlər → Ümumi → VPN və cihaz idarəetməsi** bölməsində developer-ə etibar edin.

## Android-dən fərqlər
| | Android | iOS |
|---|---|---|
| Excel | .xlsx, .xls, .csv | .xlsx, .csv (**.xls yoxdur**: faylı Excel-də .xlsx kimi saxlayın) |
| Bluetooth printer | Klassik Bluetooth (SPP) | **Yalnız BLE (Bluetooth 4.0+)**. Apple klassik SPP printerlərə icazə vermir |
| USB OTG printer | var | yoxdur (iOS imkan vermir) |
| Sistem çapı | Android çap xidməti | **AirPrint** |
| Barkod tanıma | ML Kit | Apple AVFoundation (daxili, offline) |

Printer dilləri eynidir: **ESC/POS** (çek printerləri) və **TSPL** (etiket printerləri). Wi-Fi printer (RAW TCP 9100) də işləyir.
Backup faylı (JSON) Android və iOS arasında uyğundur. Android-də yaradılan backup-ı iPhone-da bərpa etmək olar.

## Fayllar (`Sources/AppModule`)
- `App.swift`: giriş nöqtəsi və naviqasiya
- `HomeView.swift`: ana səhifə (yaşıl dizayn, statistika, menyu, alt panel)
- `Scanner.swift`: kamera skaneri (fasiləsiz "siyahıya əlavə et" rejimi ilə)
- `ProductViews.swift`: nəticə, məhsullar, redaktə, tarixçə, etiket önizləmə
- `QueueView.swift`: çap siyahısı (Qiymət çapı)
- `ImportView.swift`, `ImportParser.swift`, `Spreadsheet.swift`: Excel import (xlsx parser, sütunların avtomatik tanınması, əl ilə seçim)
- `Label.swift`: etiket şəkli, EAN-13/EAN-8/UPC-A/Code128, ESC/POS, TSPL, PDF
- `Printer.swift`: BLE, Wi-Fi, AirPrint
- `Database.swift`: SQLite baza
- `SettingsView.swift`: parametrlər, backup/bərpa
