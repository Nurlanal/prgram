# Maaş Hesablayıcı

Tam offline işləyən Android maaş hesablama tətbiqi (Kotlin + Jetpack Compose).

## Xüsusiyyətlər
- Aylıq maaş, iş saatı, iş günləri, gecikmə, əlavə iş, bonus və digər tutulmalar
- Avtomatik hesablama: ümumi iş saatı, saatlıq/dəqiqəlik maaş, ümumi gecikmə, tutulmalar, yekun maaş
- Bütün pul hesablamaları `BigDecimal` ilə; hər komponent bir dəfə bölünür və 2 rəqəmə yuvarlaqlaşdırılır,
  yekun maaş isə göstərilən sətirlərin dəqiq cəmidir
- İş günləri təqvimi: ay/il seçimi, işlənmiş/işlənməyən günlər, hər gün üçün ayrıca gecikmə
- Aylıq tarixçə, redaktə, silmə
- Nəticəni mətn və ya PDF kimi paylaşmaq
- JSON ehtiyat nüsxəsi (çıxarmaq/bərpa etmək), bütün məlumatları silmək
- Tünd / açıq / sistem rejimi, Azərbaycan dili, AZN
- İnternet icazəsi yoxdur; məlumatlar telefonda atomik fayl yazılışı ilə saxlanılır

## Formullar
```
Ümumi iş saatı      = İş saatı × İş günləri
Saatlıq maaş        = Aylıq maaş / Ümumi iş saatı
Gecikmə saatı       = (Gündəlik gecikmə × İş günləri) / 60
Gecikmə tutulması   = Saatlıq maaş × Gecikmə saatı
Yekun maaş          = Aylıq maaş − Gecikmə tutulması + Əlavə iş ödənişi + Bonus − Digər tutulmalar
```
Təqvim rejimində gecikmələr yalnız işlənmiş günlərdən toplanır; plan iş günlərindən az işlənmiş
günlər üçün `Aylıq maaş × buraxılmış gün / iş günləri` çıxılır.

## Quraşdırma (build)
```
./gradlew testReleaseUnitTest assembleRelease
```
APK: `app/build/outputs/apk/release/app-release.apk`

GitHub Actions (`.github/workflows/android.yml`) hər push-da APK yığır və `MaasHesablayici-apk`
artefaktı kimi yükləyir. Öz açarınızla imzalamaq üçün repo secrets-ə `MAAS_KEYSTORE_BASE64`,
`MAAS_KEYSTORE_PASSWORD`, `MAAS_KEY_ALIAS`, `MAAS_KEY_PASSWORD` əlavə edin; əks halda APK
debug açarı ilə imzalanır (quraşdırıla bilir).
