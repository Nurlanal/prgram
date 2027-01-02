class_name WeaponDB
## Silah göstəriciləri. Adlar uydurmadır. rec: [yuxarı, yana] radian
const W := {
	rifle = {n = "QARTAL-556", tp = "Avtomat", mag = 30, max = 240, dmg = 36.0, head = 3.2, rof = .092, auto = true, spread = .016, ads = .0022, rec = [.0125, .0055], range = 220.0, noise = 75.0, snd = "rifle", pel = 1, kick = 1.0, d = "Orta və uzaq məsafə üçün əsas avtomat. 30 patronluq daraq.", st = [70, 85, 85, 60]},
	pistol = {n = "TUFAN-9", tp = "Tapança", mag = 15, max = 90, dmg = 27.0, head = 3.0, rof = .15, auto = false, spread = .016, ads = .0035, rec = [.018, .006], range = 90.0, noise = 48.0, snd = "pistol", pel = 1, kick = 1.15, d = "Ehtiyat silah. Cəld çıxarılır, yaxın məsafədə etibarlıdır.", st = [45, 50, 65, 95]},
	shotgun = {n = "XƏZRİ-12", tp = "Pompalı tüfəng", mag = 7, max = 42, dmg = 15.0, head = 1.7, rof = .78, auto = false, spread = .045, ads = .034, rec = [.05, .014], range = 45.0, noise = 80.0, snd = "shotgun", pel = 9, kick = 2.1, d = "Səngər və bina içi üçün. Patronlar bir-bir doldurulur.", st = [95, 20, 40, 55]}}
const ORDER := ["rifle", "pistol", "shotgun"]
