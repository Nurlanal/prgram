# Retro Tank Battle

8-bit piksel qrafikalı, klassik "qartalı qoru" üslubunda tank döyüşü oyunu.
Tamamilə **offline** işləyir: bütün qrafika, şrift və səslər proqram daxilində yaradılır,
internetdən heç bir kitabxana, şəkil və ya səs yüklənmir.

- **Platformalar:** HTML5 brauzer + Android APK (Capacitor 7)
- **Mühərrik:** HTML5 Canvas + saf JavaScript (heç bir framework yoxdur)
- **Dil:** Azərbaycan dili

## Tez başlanğıc (brauzer)

`index.html` faylını brauzerdə birbaşa açmaq kifayətdir. Və ya lokal server ilə:

```bash
npm install
npm run serve        # http://localhost:8080
```

## Android APK

### Variant 1 — GitHub Actions (avtomatik)
Repoya push edildikdə `.github/workflows/android-apk.yml` APK-nı build edir.
GitHub → **Actions → Android APK** → son işə daxil olun → **RetroTankBattle-apk** artefaktını yükləyin.

### Variant 2 — Lokal (Android Studio)
Tələblər: Node.js 18+, JDK 21, Android SDK 35 (Android Studio ilə gəlir).

```bash
npm install
npm run cap:sync          # build/ qovluğunu yaradır və android/ layihəsinə köçürür
npm run android:open      # Android Studio-da açır → Run ▶ və ya Build > Build APK(s)
# və ya terminaldan:
npm run apk:debug         # android/app/build/outputs/apk/debug/app-debug.apk
```

Release (imzalı) APK üçün Android Studio-da **Build → Generate Signed App Bundle / APK** seçin.

### Android xüsusiyyətləri
- İnternet icazəsi **yoxdur** (`tools:node="remove"` ilə hətta kitabxanalardan da silinir)
- Yalnız üfüqi (landscape) rejim, tam ekran, status bar və naviqasiya paneli gizlidir
- Ekran sönmür (`FLAG_KEEP_SCREEN_ON`)
- **Geri** düyməsi: oyunda → fasilə, fasilədə → davam, alt menyuda → əsas menyu,
  əsas menyuda → "Oyundan çıxılsın?" təsdiqi (tətbiq qəfil bağlanmır)
- Tətbiq adı: **Retro Tank Battle**, ikon: retro piksel tank (`assets/icon.png`)

## İdarəetmə

| | Hərəkət | Atəş |
|---|---|---|
| 1 oyunçu | WASD və ya oxlar | Space |
| 2 oyunçu — I | WASD | Space |
| 2 oyunçu — II | Oxlar | Enter |
| Gamepad (2 ədədə qədər) | Joystick / D-pad | A / B / X / Y |
| Telefon | Soldakı istiqamət düymələri | Sağdakı ATƏŞ düyməsi |

`P` / `Esc` / gamepad `START` / sağ paneldəki **MENYU** — fasilə, `M` — səs.

## Oyun

- 13×13 xəritə; hər xana 4 hissəyə bölünür — kərpic hissə-hissə dağılır
- Divarlar: kərpic, polad (yalnız 3 ulduzlu silahla dağılır), su (tank keçmir, güllə keçir), kol (gizlədir)
- Hər səviyyədə 20 düşmən; 3 çıxış nöqtəsindən növbə ilə gəlirlər
- Düşmənlər: **Adi**, **Sürətli**, **Güclü** (sürətli güllə, tez atəş), **Zirehli** (4 can, hər zərbədə rəng dəyişir)
- Qırmızı yanıb-sönən tanklar vurulanda bonus yaranır:
  ⭐ Ulduz, 💣 Qumbara, ⏱ Saat, 🪖 Dəbilqə, 🛡 Kürək, 🚀 Tank (+1 can)
- 5 hazır səviyyə, sonra davamlı çətinləşən avtomatik generasiya olunan xəritələr
- Xal və silah səviyyəsi növbəti səviyyəyə keçir; hər 20 000 xalda +1 can
- Səviyyə redaktoru: siçan və sensor ekranla çəkmə, baza və çıxış nöqtələri, önizləmə,
  localStorage-da saxlama, oynama, silmə və yenidən redaktə
- Rekordlar və parametrlər localStorage-da saxlanılır

## Fayl strukturu

```
retro-tank-battle/
├── index.html              Əsas HTML (bütün ekranlar)
├── manifest.json           Veb tətbiq manifesti
├── package.json            npm skriptləri və asılılıqlar
├── capacitor.config.json   Capacitor ayarları (webDir: build)
├── css/style.css           Neon retro dizayn, sensor düymələr
├── js/
│   ├── font.js             Piksel şrift (Azərbaycan hərfləri ilə)
│   ├── config.js           Sabitlər, parametrlər, localStorage
│   ├── sprites.js          Prosedur piksel-art (tanklar, divarlar, qartal, bonuslar, partlayışlar)
│   ├── audio.js            Web Audio API səs sintezi
│   ├── input.js            Klaviatura, Gamepad API, multi-touch
│   ├── levels.js           5 hazır səviyyə + generator + fərdi səviyyələr
│   ├── world.js            Xəritə modeli və toqquşma
│   ├── game.js             Oyun məntiqi, süni intellekt, bonuslar
│   ├── render.js           Canvas render, sağ panel, keçid ekranları
│   ├── editor.js           Səviyyə redaktoru
│   ├── ui.js               Menyular, parametrlər, rekordlar, geri düyməsi
│   └── main.js             Başlanğıc, Capacitor inteqrasiyası, oyun dövrü
├── assets/
│   ├── icon.png            Tətbiq ikonu (512×512)
│   └── fonts/pixel.ttf     Yaradılmış piksel şrift
├── scripts/                build, font, ikon generasiyası, server, avtomatik test
├── android/                Capacitor Android layihəsi (Android Studio ilə açılır)
└── build/                  `npm run build` nəticəsi (Capacitor webDir)
```

## Texniki

- `requestAnimationFrame` + sabit addımlı (1/60 san) delta-time akkumulyatoru — FPS-dən asılı olmayan fizika
- Canvas ekran ölçüsünə və `devicePixelRatio`-ya görə tam piksellə miqyaslanır
- Perpendikulyar dönüşdə 8 piksellik şəbəkəyə düzlənmə — dar keçidlərə rahat giriş
- Güllələr 2 piksellik alt-addımlarla hərəkət edir (divardan keçmə olmur)
- Tanklar bir-birinin içindən keçmir; artıq üst-üstə düşənlər ayrıla bilir (ilişmə olmur)

### Test

```bash
npm run serve &
npm test        # (əvvəlcə: npm i -D playwright) Playwright ilə 50+ avtomatik yoxlama (menyular, oyun, redaktor, mobil multi-touch)
```

### Yenidən generasiya
```bash
npm run font    # js/font.js → assets/fonts/pixel.ttf
npm run icons   # assets/icon.png + Android ikon/splash (server işləməlidir)
```
