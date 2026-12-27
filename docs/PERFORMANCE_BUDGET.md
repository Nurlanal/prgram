# Performans
**Heç bir rəqəm real telefonda ölçülməyib.** Aşağıdakılar proqram renderində (lavapipe) səhnə statistikasıdır.

| Göstərici | Müşahidə | Orta telefon üçün hədəf |
|---|---|---|
| Çəkiliş çağırışı | 80–550 | < 400 |
| Primitiv, Orta/Yüksək | 0,5–1,3 mln | < 0,8 mln |
| Video yaddaş | 280–410 MB | < 400 MB |
| CPU yaddaşı (başsız) | ~200 MB | < 600 MB |

Vasitələr: relyef LOD ağacı, MultiMesh bina/ağac, fon axınında yükləmə, dinamik ayırdetmə, adaptiv keyfiyyət (FPS düşdükdə azaldır). Dünya paketlərinin uzantısı `.jet`-dir, çünki Godot yalnız bəzi uzantıları APK-da sıxmadan saxlayır; sıxılmış faylda `seek` bütün paketi yenidən açır.

Cihazda ilk yoxlanacaq: 720p/Aşağı/Orta üçün FPS, 20 dəqiqədən sonra istilik, soyuq yükləmə müddəti.
