# Miriş – Azərbaycan Kənd Macərası

Azərbaycan kəndində keçən, tam oflayn 3D qaçış oyunu (Android, portret, Godot 4.5.1).

| Qovluq | Məzmun |
|---|---|
| `game/` | Godot layihəsi: skriptlər, şeyderlər, modellər (GLB), teksturalar, səslər |
| `tools/` | Modelləri, animasiyaları, teksturaları və səsləri yaradan Python kodu, sınaq skriptləri |
| `docs/` | [Memarlıq](docs/MEMARLIQ.md) |

**Vəziyyət:** demo hazırdır, APK demo təsdiqindən sonra yığılacaq.

## Açmaq və işlətmək
1. [Godot 4.5.1](https://godotengine.org/download/archive/4.5.1-stable/) (standart versiya) yükləyin.
2. *Import* → `game/project.godot` → **F5**.

İdarə: sürüşdürmə və ya oxlar / WASD, `Esc` – fasilə.

## Sınaqlar
```
cd game
godot --headless --fixed-fps 60 -s ../tools/dev/test.gd                      # düymələr, jestlər, maneələr, heyvanlar, rekord
godot --headless --fixed-fps 60 -s ../tools/dev/soak.gd -- --bot 1 300       # bot 300 saniyə oynayır
```

## Veb demo
`tools/web/build.sh` → `build/demo/`. Brauzer sınağı: `node tools/web/test.js <şəkil_qovluğu>`.

## Modelləri yenidən yaratmaq
Python 3 və `pip install bpy numpy pillow scipy fonttools`, səslər üçün `ffmpeg`:
```
cd tools
python miris.py ../game            # Miriş + 10 animasiya
python animals.py ../game          # 10 heyvan
python env.py ../game items        # maneələr, bonuslar;  props | 0..7 – kənd seqmentləri
python textures.py ../game/textures
python audio.py ../game/audio miris|animals|fx|beds|music
```

> **Qeyd:** repo açıq olduğu üçün Mirişin üzü olan fayllar (`.gitignore`-un sonundakı siyahı) buraya daxil edilməyib. Onlarsız oyun açılmır. Yaratmaq üçün personaj vərəqini `tools/ref/miris_sheet.png` kimi qoyub `tools/miris.py` işlədin; ikon üçün `tools/dev/icon.gd` və `icon.py`.
