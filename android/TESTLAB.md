# Avtomatik performans testi

Test 10 səhnədən ibarətdir (hərəsi 30 saniyə, cəmi 5 dəqiqə): qaçış, küçə döyüşü, market, dayanacaq, xəstəxana həyəti, partlayışlar, alov, zombi axını, şəhər mərkəzi, İçərişəhər. Oyunçu özü qaçır və atəş açır. Oyunçunun yaddaşdakı irəliləyişi dəyişmir.

## Telefonda
- Oyunda: Parametrlər › Video › Statistika › **Performans testi › Başlat**.
- Kompüterdən: `adb shell am start -n az.prgram.sonmuqavimet/.MainActivity -a com.google.intent.action.TEST_LOOP -t application/javascript --ei scenario 1`
- Hesabat: `adb pull /sdcard/Android/data/az.prgram.sonmuqavimet/files/benchmark.txt` (`benchmark.json` da var) və ya `adb logcat -s DirenisBench`.

## Firebase Test Lab (Game Loop)
Öz Firebase layihən və `gcloud` girişi lazımdır. Ssenari 1: 5 dəqiqə, ssenari 2: 1 dəqiqəlik qısa yoxlama.

```bash
gcloud firebase test android models list          # əlçatan telefonlar
gcloud firebase test android run --type game-loop --app android/build/son-muqavimet.apk \
  --scenario-numbers 1 --timeout 15m --device model=MODEL_ID,version=ANDROID_VERSIYASI,orientation=landscape
```
Nəticə Test Lab qovluğunda oyunun yazdığı JSON faylındadır: `min`, `avg` (FPS), hər səhnə üçün kadr vaxtı (`p50/p95/p99/max`), `cpu`, `pss` (RAM, MB), `gpu`, və `freezes` (donmanın səhnəsi, vaxtı, səbəbi).

## Ölçmənin hüdudları
- CPU və RAM oyunun əsas prosesinə aiddir (videoçip axını da buradadır). JavaScript ayrıca qorunan prosesdə işləyir, onun vaxtı hesabatda `js` (ms/kadr) kimi verilir.
- GPU faizi yalnız telefon bu faylı oxumağa icazə verəndə yazılır; əks halda `null`.
