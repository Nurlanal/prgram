# Memarlıq

## Mühərrik seçimi: Godot
| | Godot 4.5 | Unity |
|---|---|---|
| Lisenziya | MIT, hesab və aktivasiya yoxdur | Hesab və lisenziya aktivasiyası lazımdır |
| Minimum APK | kiçik (təxminən 25–30 MB mühərrik) | oxşar və ya daha böyük |
| Oflayn yığılma | bir icra faylı + şablon | Editor, Hub, Gradle, SDK |
| Zəif telefon | GLES3 «Compatibility» renderi | URP, daha geniş profil alətləri |
| Zəif tərəfi | 3D alətləri daha azdır | Ağır layihə, telemetriya söndürülməlidir |

Bu oyun üçün üstünlük Godot-dadır: tam oflayn, açıq mənbə, bütün layihə mətn faylıdır.

## Skriptlər (`game/scripts`)
| Fayl | Vəzifə |
|---|---|
| `main.gd` | Vəziyyət maşını (menyu → giriş → qaçış → yıxılma → son), toqquşma, xal, kamera, hava, avtomatik keyfiyyət |
| `player.gd` | Zolaq, tullanma, sürüşmə, yıxılma, üz ifadələri |
| `animal.gd` | 10 növün AI-si |
| `spawner.gd` | Maneə, heyvan və bonus düzülüşü, object pooling |
| `world.gd` | Seqment hovuzu, səma, dağlar, gecə-gündüz, yağış, occluder-lər |
| `hud.gd`, `sfx.gd`, `save.gd` | İnterfeys, səs, yaddaş (`user://miris.cfg`) |
| `mats.gd`, `dust.gd` | Materiallar, toz |

## Heyvanların davranışı
Qoyun yolda durur və otlayır · quzular qaçıb yolu keçir · inək yavaş keçir · dana yortur · at qəfil kişnəyib çapır · eşşək ortada durub anqırır · keçi zolaqdan zolağa sıçrayır · toyuqlar dağılışır · xoruz banlayıb uçur · it qabaqda qaçır, sonra hürərək qovur.

## Optimallaşdırma
- Bütün yol 8 növ 40 m-lik hissədən yığılır, yalnız 5–6-sı səhnədədir; obyektlər silinmir, hovuza qayıdır.
- Avtomatik mesh LOD, frustum və occlusion culling (vebdə mühərrik occlusion-u dəstəkləmir).
- Bir istiqamətli işıq, 20–44 m kölgə; aşağı keyfiyyətdə kölgə yoxdur.
- «Avto» qrafika FPS 27-dən aşağı düşəndə keyfiyyəti endirir.
- Masaüstü ölçüsü: yüksək keyfiyyətdə təxminən 280–340 draw call və 280–320 min üçbucaq; aşağıda 180 və 170 min.

## Oflayn
Şəbəkə kodu, reklam, analitika, giriş yoxdur. Android preset-ində `INTERNET` icazəsi söndürülüb.
