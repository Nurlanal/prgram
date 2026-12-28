# Quraşdırma

1. `Miris-1.0.10.apk` faylını telefona endir.
2. Fayla toxun. Telefon "naməlum mənbə" soruşsa: **Parametrlər → Bu mənbəyə icazə ver**, geri qayıt, **Quraşdır**.
3. Play Protect xəbərdarlıq etsə: **Ətraflı → Yenə də quraşdır** (oyun Play Store-dan gəlmədiyi üçün soruşur).
4. Uçuş rejimini aç və oyunu işə sal: internet lazım deyil, icazə də istənilmir.

Tələb: Android 7.0 və yuxarı, təxminən 400 MB boş yer.

## APK-nı yığmaq

Godot 4.5.1, Android ixrac şablonları, JDK 17+, `apksigner` və `adb` lazımdır. İmza açarı repoda saxlanılmır:

```bash
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH=... GODOT_ANDROID_KEYSTORE_RELEASE_USER=miris GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD=...
cd game && godot --headless --export-release "Android" ../build/miris.apk
```

Yeni versiyada `game/export_presets.cfg` içində `version/code` artırılmalı, həmin açarla imzalanmalıdır.
