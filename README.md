# Neon Tetris — internetsiz Android oyunu

Kotlin + Jetpack Compose (Canvas) ilə yazılmış, tam oflayn işləyən Tetris.
Reklam, server, analitika və ya INTERNET icazəsi yoxdur.

## Texniki məlumat

| | |
|---|---|
| Dil | Kotlin 2.0.21 |
| UI | Jetpack Compose + Canvas |
| Minimum Android | 7.0 (API 24) |
| Target SDK | 35 |
| Yaddaş | DataStore Preferences (rekordlar, statistika, tənzimləmələr) |
| Səs | Tətbiq daxilində sintez olunan WAV + SoundPool (xarici fayl yoxdur) |
| İstiqamət | Yalnız portret |

## APK necə yaradılır

### Variant 1 — Android Studio (ən asan)
1. Android Studio-nu açın → **File → Open** → `NeonTetris` qovluğunu seçin.
2. Gradle sinxronizasiyası bitənə qədər gözləyin (ilk dəfə internet lazımdır — yalnız kitabxanaları yükləmək üçün; oyunun özü internetsiz işləyir).
3. **Build → Generate App Bundles or APKs → Build APK(s)** və ya terminalda:
   ```
   ./gradlew assembleRelease
   ```
4. APK burada olacaq:
   ```
   app/build/outputs/apk/release/app-release.apk
   ```

### Variant 2 — GitHub (kompüterdə Android Studio olmadan)
1. Layihəni GitHub reposuna yükləyin.
2. **Actions** bölməsində "Build Release APK" avtomatik işə düşür (testlər + APK).
3. Bitdikdən sonra **Artifacts → NeonTetris-release-apk** faylını yükləyin.

### İmza haqqında
Öz açarınız yoxdursa, release APK avtomatik debug açarı ilə imzalanır və
telefona birbaşa quraşdırıla bilir. Google Play üçün öz açarınızı yaradın və
layihənin kökündə `keystore.properties` faylı əlavə edin:
```
storeFile=neon-tetris.jks
storePassword=PAROL
keyAlias=neon
keyPassword=PAROL
```

## Testlər
```
./gradlew testDebugUnitTest
```
13 unit test: divar toqquşması, SRS wall-kick, 1 və 4 xəttin silinməsi,
yuxarı sətirlərin düşməsi, Hold (fiqur başına bir dəfə), Pause zamanı
dayanma, Game Over, 500 hərəkətlik üst-üstə düşmə yoxlaması.

## Layihə strukturu
```
app/src/main/java/az/neontetris/
├── MainActivity.kt          — giriş nöqtəsi, arxa planda avtomatik pause
├── GameViewModel.kt         — oyun vəziyyəti, səs/vibrasiya, nəticələrin saxlanması
├── game/
│   ├── Tetromino.kt         — 7 fiqur, SRS dönmələri və wall-kick cədvəlləri
│   └── TetrisEngine.kt      — 10x20 sahə, 7-bag, gravity, lock delay, hold, xal
├── data/GameRepository.kt   — DataStore: Top 10, statistika, tənzimləmələr
├── audio/                   — SoundFx (sintez), Haptics (vibrasiya)
└── ui/                      — Menyu, Oyun, High Scores, Settings, About
```
