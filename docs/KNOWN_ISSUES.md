# Məlum çatışmazlıqlar
- Real Android cihazında sınanmayıb: FPS, istilik, yaddaş, sürücü uyğunluğu bilinmir.
- SSR, AO və həcmli duman yalnız Forward+ rejimindədir (Qrafika menyusu, yenidən başlama tələb edir, güclü cihaz üçündür). Mobile rejimində yaş zolaq səma əksi və parıltı ilə göstərilir, planar (güzgü) əks heç bir rejimdə yoxdur: səhnəni ikinci dəfə çəkmək telefon üçün çox bahadır.
- Occlusion culling yoxdur; frustum culling, LOD və instancing işləyir.
- Körpülər ayrıca 3D model deyil, yol relyefin üstündən keçir.
- Bina fasadları ümumidir; tanınan tikililər (Alov Qüllələri və s.) fərdi modellənməyib.
- Kokpit Airbus, Boeing və Embraer üslubunda üç variantdır, tip üzrə dəqiq surət deyil. Overhead paneldəki açarlar dekorativdir; idarə ekran düymələrindədir. Radio işləkdir, amma cavablar mətnlədir. Açıq kataloqda yalnız Bakı, Gəncə və Naxçıvanın tezlikləri var; digər limanlar üçün tezlik uydurulmayıb.
- Səsli xəbərdarlıqlar AI sintezidir (Higgsfield), səs effektləri proqramla yaradılıb.
- Hava trafiki, dispetçer dialoqu və sərnişin personajları yoxdur; perrondakı təyyarə və texnika hərəkətsizdir.
- Region paketləri üçün oxuyucu var (`user://regions/`), yükləmə interfeysi yoxdur; bütün xəritə APK-nın içindədir.

- Brauzer demosu (`tools/build_web.sh`) yalnız Bakı–Qəbələ sahəsidir, WebGL2 və "Aşağı" keyfiyyətlə işləyir; real telefon brauzerində FPS ölçülməyib.
