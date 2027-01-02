# SON MÖVQE

Azərbaycanın Milli Qəhrəmanı **Mübariz İbrahimovun əziz xatirəsinə** həsr olunmuş, sinə kamerasından görünən gecə hərbi oyunu. Android, oflayn, tək oyunçu.

Oyun bədii əsərdir. Baş qəhrəman adsız, uydurma gizirdir; döyüş yeri, hadisələr və rəqib dəstə də uydurmadır. Real mövqe, koordinat və ya itki məlumatı yoxdur.

## Quruluş

| Qovluq | Nə var |
|---|---|
| `game/` | Godot 4.5.1 layihəsi (GL Compatibility, Jolt) |
| `game/scripts/core` | tənzimləmələr və yadda saxlama, materiallar, səs |
| `game/scripts/game` | dünya, oyunçu, silahlar, rəqib Sİ-si, effektlər, missiyalar |
| `game/scripts/ui` | HUD, toxunma düymələri, menyu |
| `game/scripts/dev` | testlər (APK-ya düşmür) |
| `game/shaders` | sinə kamerası, yer, göy, ot, bayraq |
| `tools/` | aktivləri hazırlayan skriptlər: model çevirmə, relyef, səs, naviqasiya |

Missiya məzmunu bir faylda yazılıb: `game/scripts/game/missions.gd`.

## APK yığmaq

1. Godot 4.5.1 və onun Android ixrac şablonlarını, JDK 17+ və Android SDK-nı (build-tools 35) quraşdırın.
2. Godot-da **Editor Settings → Export → Android** bölməsində Java və SDK yollarını göstərin.
3. Öz imza açarınızı yaradın və repoya **əlavə etməyin**:

```sh
keytool -genkeypair -keystore ~/son_movqe.keystore -alias sonmovqe -keyalg RSA -keysize 2048 -validity 10000
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH=~/son_movqe.keystore
export GODOT_ANDROID_KEYSTORE_RELEASE_USER=sonmovqe
export GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD=...
mkdir -p build
godot --headless --path game --import
godot --headless --path game --export-release Android ../build/SonMovqe.apk
```

Yeni versiya köhnənin üstünə yalnız eyni açarla imzalananda quraşdırılır.

## Testlər

```sh
godot --headless --path game --fixed-fps 60 --audio-driver Dummy -- --dev --touch --do=unit     # mexanika
godot --headless --path game --fixed-fps 60 --audio-driver Dummy -- --dev --touch --do=ui       # menyu və toxunma
godot --headless --path game --fixed-fps 60 --audio-driver Dummy -- --dev --touch --do=bot --m=1  # missiyanı bot oynayır (1–5)
godot --path game -- --dev --touch --do=perf                                                    # çəkiliş sayı, üçbucaq, yaddaş
```

Testlər `user://` qovluğundakı yadda saxlanan oyunu dəyişir; öz irəliləyişinizi qorumaq üçün Linux-da əvvəlcə `XDG_DATA_HOME` dəyişənini boş qovluğa yönəldin.

`tools/terrain.py` işlədiləndən sonra naviqasiya yenidən hesablanmalıdır: `godot --headless --path game -s ../tools/bake_nav.gd`.

## Mənbələr

Model, səs və şriftlərin müəllifləri və lisenziyaları: [`game/data/credits.txt`](game/data/credits.txt). Eyni siyahı oyunun «Haqqında» səhifəsindədir.
