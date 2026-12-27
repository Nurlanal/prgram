# prgram — Səma: Azərbaycan Uçuş Simulyatoru

Android üçün offline 3D uçuş simulyatoru (Godot 4.5.1). Real relyef, real koordinatlar, 9 hava limanı, 5 təyyarə, real 3D kokpit.

> "Səma" adı, "Xəzər Səma" aviaşirkəti, loqo və rənglər **uydurmadır**. Layihə AZAL və ya hər hansı təyyarə istehsalçısı ilə bağlı deyil. Real uçuş təlimi üçün istifadə etməyin.

## İşə salma
- **Redaktorda:** Godot 4.5.1 ilə `game/project.godot` faylını açın, F5.
- **APK:** Android ixrac şablonlarını quraşdırın, Redaktor parametrlərində JDK, Android SDK və açar deposunu göstərin, sonra `tools/build_apk.sh`. Nəticə `build/sema-debug.apk` (~140 MB, arm64, Android 7.0+). APK repoya qoyulmur: GitHub-ın 100 MB fayl limitini keçir.
- Mağaza buraxılışı üçün öz release açarınız lazımdır; açarı repoya yazmayın.

## Quruluş
| Yol | Məzmun |
|---|---|
| `game/src/core` | koordinatlar, parametrlər, tərcümə (AZ/EN/RU), uçuş səhnəsi |
| `game/src/flight` | 6 sərbəstlik dərəcəli fizika, avtopilot, təyyarə rəqəmləri |
| `game/src/world` | relyef axını, bina/yol xanaları, hava limanları |
| `game/src/weather`, `aircraft`, `audio`, `ui` | hava, təyyarə və displeylər, səs, menyu/HUD/xəritə |
| `game/data` | dünya paketləri, aeroportlar, yer adları |
| `tools` | datanı, modelləri, teksturaları və səsləri yaradan skriptlər |
| `docs` | [məlumat mənbələri](docs/DATA_SOURCES.md) · [fizika](docs/PHYSICS.md) · [performans](docs/PERFORMANCE_BUDGET.md) · [məlum çatışmazlıqlar](docs/KNOWN_ISSUES.md) · [yol xəritəsi](docs/ROADMAP.md) |

## Testlər (`game` qovluğundan)
```
godot --headless -s tests/check_all.gd                                   # bütün skriptlər yüklənir
godot --headless -s tests/test_geo.gd                                    # koordinatlar pyproj ilə
tests/run_flights.sh                                                     # 8 reys, yalnız fizika + avtopilot
godot --headless --fixed-fps 20 res://tests/scene_flight.tscn -- ac=a320 to=UBBQ wx=rain   # tam səhnə, real relyef
xvfb-run godot res://tests/e2e.tscn                                      # bütün düymələr real toxunuşla
```
