# Miriş – Azərbaycan Kənd Macərası

Azərbaycan kəndində keçən, tam oflayn 3D qaçış oyunu (Android, portret, Godot 4.5.1).

| Qovluq | Məzmun |
|---|---|
| `game/` | Godot layihəsi: skriptlər, şeyderlər, modellər (GLB), teksturalar, səslər |
| `tools/` | Modelləri, animasiyaları, teksturaları və səsləri yaradan Python kodu, sınaq skriptləri |
| `docs/` | [Memarlıq](docs/MEMARLIQ.md) |

**Vəziyyət:** APK 1.0.10 yığılıb. Quraşdırma: [docs/QURASDIRMA.md](docs/QURASDIRMA.md).

## Açmaq və işlətmək
1. [Godot 4.5.1](https://godotengine.org/download/archive/4.5.1-stable/) (standart versiya) yükləyin.
2. *Import* → `game/project.godot` → **F5**.

İdarə: sürüşdürmə və ya oxlar / WASD, `Esc` – fasilə.

## Sınaqlar
```
cd game
godot --headless --fixed-fps 60 -s ../tools/dev/test.gd                      # düymələr, jestlər, maneələr, heyvanlar, rekord
godot --headless --fixed-fps 60 -s ../tools/dev/test_vehicles.gd             # traktor, velosipedlilər, sürət və çətinlik
godot --headless --fixed-fps 60 -s ../tools/dev/test_weather.gd              # hava və günün vaxtı: menyu, pauza, avto
godot --headless --fixed-fps 60 -s ../tools/dev/test_sound.gd                # səs səviyyələri
godot --headless --fixed-fps 60 -s ../tools/dev/test_geyim.gd                # geyim otağı
godot --headless --fixed-fps 60 -s ../tools/dev/test_gelin.gd                # gəlin və gül buketi
godot --headless --fixed-fps 60 -s ../tools/dev/test_real.gd                 # Ultra, effektlər, təmas kölgəsi, asqı, məkan səsi
godot --headless --fixed-fps 60 -s ../tools/dev/test_baki.gd                 # 2-ci səviyyə: Bakıya qaçış
godot --headless --fixed-fps 60 -s ../tools/dev/soak.gd -- --bot 7 200 2    # bot 2-ci səviyyəni sona qədər qaçır
godot --headless --fixed-fps 60 -s ../tools/dev/test_keyfiyyet.gd           # sıx modellər, lak, bulanıqlıq, ACES
godot --headless --fixed-fps 60 -s ../tools/dev/test_fx.gd                  # PBR, əks, duman, bloom, rəng, yağış
node tools/web/test_olcu.js                                                    # veb səhifə: 300 ekran ölçüsündə kətan sabit qalır (qara ekran sınağı)
godot --headless --fixed-fps 60 -s ../tools/dev/soak.gd -- --bot 1 300       # bot 300 saniyə oynayır
```

## Veb demo
`tools/web/build.sh` → `build/demo/`. Brauzer sınağı: `node tools/web/test.js <şəkil_qovluğu>`.

## Modelləri yenidən yaratmaq
Python 3 və `pip install bpy numpy pillow scipy fonttools`, səslər üçün `ffmpeg`:
```
cd tools
./fetch.sh                         # açıq mənbə bədən, foto-tekstura və yarpaq faylları (npm)
python miris.py ../game            # Miriş + 13 animasiya
python animals.py ../game          # 10 heyvan
python textures.py ../game/textures # hesablanan teksturalar (səs-küy, dəmir hissələr, saman)
python photo.py ../game stone road_stone road_dirt grass roof planks planks_grey bark plaster tin leaf leaf_dark needle flower tuft carpet sky_day sky_dusk && python foto.py ../game && python env.py ../game elders && for i in 1 2 3; do AGSAQQAL=$i python miris.py ../game; done && AGSAQQAL=1 DURAN=1 python miris.py ../game  # foto-materiallar, textures.py-dən SONRA
python env.py ../game items        # maneələr, bonuslar;  0..7 – kənd seqmentləri;  sonda: houses
python bulvar_atlas.py ../game        # bulvarın lövhələri
python bulvar.py ../game minik     # skuter, velosiped; həmçinin: mane | yer | seg 0..7
python skeyt_ses.py ../game/audio/skeyt.ogg  # skeyt təkərləri
python audio.py ../game/audio miris|animals|fx|beds|music
./voices.sh                        # real heyvan səsləri (tools/ref/voices), audio.py-dən SONRA
```
Mənbələr və lisenziyalar: `docs/MENBELER.md`.

> **Qeyd:** repo açıq olduğu üçün Mirişin üzü olan fayllar (`.gitignore`-un sonundakı siyahı) buraya daxil edilməyib. Onlarsız oyun açılmır. Yaratmaq üçün personaj vərəqini `tools/ref/miris_sheet.png` kimi qoyub `tools/miris.py` işlədin; ikon üçün `tools/dev/icon.gd` və `icon.py`.
