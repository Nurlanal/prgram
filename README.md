# İşPOS

PlayStation klubu, kafe, çap xidməti və aksesuar satışı üçün offline masaüstü POS və idarəetmə proqramı. Dil Azərbaycan dilidir, valyuta AZN.

## Quraşdırma (istifadəçi üçün)

| Fayl | Nə üçündür |
|---|---|
| `IsPOS-Setup-1.0.0-x64.exe` | 64-bit Windows 7 SP1 / 8 / 8.1 / 10 / 11 |
| `IsPOS-Setup-1.0.0-ia32.exe` | 32-bit Windows (köhnə kompüterlər) |

1. Setup faylını açın və addımları izləyin (inzibatçı hüququ lazımdır).
2. Masaüstündə **İşPOS** qısayolu yaranır, Start menyusunda isə əlavə olaraq silmə qısayolu olur.
3. İlk açılışda müəssisənin adı və **admin hesabı** yaradılır.
4. Proqramı silmək üçün: Start → İşPOS → "İşPOS – sil", ya da İdarəetmə paneli → Proqramlar.

### Windows 7 üçün tələblər

- **Service Pack 1** quraşdırılmalıdır. Quraşdırıcı bunu özü yoxlayır.
- SHA-2 yeniləməsi **KB4474419** və **KB2533623** tövsiyə olunur. Bunlar Windows Update ilə və ya Microsoft Update Catalog-dan yüklənir.
- Proqram Electron 22 üzərində qurulub. Bu, Windows 7/8-i rəsmi dəstəkləyən **son** Electron versiyasıdır. Bütün asılılıqlar saf JavaScript və ya WebAssembly-dir (sql.js, xlsx, pdf.js), native modul yoxdur.
- Köhnə video kartlarda ekran ağ qalarsa və ya titrəyirsə, Start menyusundakı **"İşPOS (köhnə video kart rejimi)"** qısayolundan istifadə edin. Bu qısayol proqramı `--disable-gpu` ilə açır.

### Məlumatlar harada saxlanılır

- Verilənlər bazası: `%APPDATA%\IsPOS\ispos.db`. Hər yazılışdan sonra diskə atomik olaraq yazılır və bir əvvəlki nüsxə `ispos.db.prev` kimi saxlanılır.
- Ehtiyat nüsxələr: `%APPDATA%\IsPOS\backups`. Bunlar avtomatik (hər N saatdan bir və çıxışda) və ya əl ilə yaradılır. Ayarlar → Ehtiyat bölməsindən əlavə qovluğa (məsələn, fləş kart) da yazmaq olar.
- Proqram silinəndə **məlumatlar silinmir**.
- Baza zədələnərsə, proqram açılışda ən son ehtiyat nüsxəni avtomatik bərpa edir.

## Modullar

- **İdarə paneli.** Günün gəliri, aktiv masalar, açıq sifarişlər, az qalan mallar.
- **PlayStation masaları.**
  - PS3/PS4/PS5 masaları üçün saatlıq tarif və minimum dəqiqə.
  - Başlat, pauza, davam, masa köçürmə və hesabı bağlama.
  - Masa hesabına menyu sifarişi əlavə etmək.
- **Menyu və sifarişlər.** Kateqoriyalar, sifarişi gözlətmə və mətbəx printerinə göndərmə.
- **Çap xidməti.** Windows printerləri, PDF və şəkil çapı, səhifə × nüsxə × qiymət hesabı və çap tarixçəsi.
- **Aksesuar satışı.** Barkod skaneri ilə satış; mal satılanda anbardan avtomatik çıxılır.
- **Anbar.**
  - Təchizatçılar, mədaxil və məxaric, inventar düzəlişi.
  - Minimum qalıq xəbərdarlığı.
  - Orta maya dəyəri və mənfəət.
- **Kassa.**
  - Növbəni açmaq və bağlamaq.
  - Nağd, kart və qarışıq ödəniş.
  - Mədaxil, məxaric və xərclər.
  - Unikal qəbz nömrələri (`YYMMDD-NNNN`).
- **Qəbzlər.** 58 mm, 80 mm və A4. Qəbz yenidən çap edilə və ləğv edilə bilər (ləğv zamanı mallar anbara qaytarılır).
- **Hesabatlar.** Gündəlik, həftəlik, aylıq və ya istənilən dövr üçün. Excel (.xlsx) və PDF ixracı.
- **İdarəetmə.** İstifadəçilər və rollar (admin, kassir, ofisiant), fərdi icazələr və audit jurnalı.
- **Görünüş.** Tünd və açıq Metro mövzusu. Proqram 1366×768 və daha böyük ekranlar üçündür; F11 tam ekran rejimini açır.

## Tərtibatçı üçün

```bash
npm install
npm start           # proqramı açır
npm test            # 43 biznes məntiqi testi (taymer, sifariş, anbar, kassa, ehtiyat nüsxə...)
npm run dist:win    # dist/IsPOS-Setup-<ver>-x64.exe və -ia32.exe
npm run dist:win64  # yalnız 64-bit
npm run dist:win32  # yalnız 32-bit
```

`scripts/build-win.js` quraşdırıcını Windows, Linux və macOS-da yığır, wine tələb etmir:

1. `electron-builder --dir` hər arxitektura üçün tətbiq qovluğunu hazırlayır.
2. `resedit` EXE faylına ikonu və versiya məlumatını yazır.
3. `makensis` `build/installer/installer.nsi` faylından Azərbaycan dilində quraşdırıcı yaradır. Dil faylları `build/installer/`-dədir.

GitHub Actions-da `Windows quraşdırıcısı` workflow-u (əl ilə və ya `v*` teqi ilə işə düşür) quraşdırıcını Windows-da yığır və artefakt kimi yükləyir.

### Struktur

```
src/main/        Electron əsas prosesi: baza, xidmətlər, API, çap, ehtiyat nüsxə
src/main/db/     sql.js (SQLite) qatı və sxem miqrasiyaları
src/main/services/  masalar, sifarişlər, satış, anbar, kassa, hesabatlar...
src/shared/      icazələr və qəbz şablonları
src/renderer/    interfeys (HTML/CSS/JS, framework yoxdur)
tests/           Node.js testləri
build/           ikon, lisenziya, NSIS skripti və dil faylları
```

Bütün icazə yoxlamaları əsas prosesdə aparılır. Pul qəpiklə (tam ədəd), vaxt isə millisaniyə ilə saxlanılır.
