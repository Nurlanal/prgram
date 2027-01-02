# DİRƏNİŞ v80 (mağaza versiyası): səhvlərin siyahısı

Brauzerdə, telefon ölçülü ekranlarda yoxlanıb. Real telefonda yoxlanmayıb. **1–7 v81-də düzəldilib** (brauzerdə yoxlanıb: 8/8 hədəf çatılandır). 8–10 açıqdır.

## Kritik
1. **İçərişəhərdən əsas xəritəyə yol bağlıdır** (mağaza və açıq versiya; tam versiyada açıqdır). `src/city.js:38`: küçə modeli olmayanda `cw(-1,-186.2,25.4,-186.2)` hasarı Qoşa Qala yolunu kəsir. Əsas xəritədəki 8 hədəfin 0-ı çatılandır, sonsuz rejim 4-cü tapşırıqda ilişir (bot 12 dəqiqə irəliləmədi). Hasarda keçid açılmış sınaq nüsxəsində rejim davam etdi.

## Orta
2. **Çatılmayan hədəf üçün ehtiyat plan səhvdir** (`src/endless.js`, `enPlace`): yol tapılmayanda tapşırıq oyunçunun durduğu yerdə qurulur, adı "baza" olur, vaxt 2400 saniyədən çox göstərilir.
3. **640×360 ekranda düymələr yazıların üstünə düşür:** Qumbara radio altyazısını, Kamera bildirişi, Yaxın döyüş 7-ci silah yuvasını örtür.
4. **Market lövhəsinin yaxınlığında (≈10 m) ekranı qırmızı duman örtür** (yüksək qrafika, hər iki versiya).

## Kiçik
5. 780×360 və 915×412: uzun radio altyazısının sonu Qumbara düyməsinin altına girir (8–12 piksel).
6. Hədəf nişanı aşağı düşəndə silah sırasının və can zolağının üstünə çıxır.
7. 1280×800 planşetdə oyun içi yazılar çox kiçik görünür.

## Real telefonda açıq qalanlar
8. Honor LAB-LX1: 19,9 FPS, Honor 90: 30,1 FPS (v73, aşağı qrafika). Galaxy A52: 24 FPS, 65 donma (v69, yüksək). Sonrakı versiyalarla yeni ölçü yoxdur.
9. Poco X5 Pro: yükləmədən sonra qara ekran. v77-də qoruma əlavə olunub, nəticə təsdiqlənməyib.

## Play Store
10. Ağ xokkey maskası yükləmə şəklində və menyu videosunda var (hüquq riski).
11. Yükləmə musiqisi v82-də qaytarılıb (Pixabay).

## Problemsiz keçənlər
Hekayənin 1-ci və 2-ci hissəsi, boss, dalğa rejimi, maşın, silahlar və qumbara, joystik və çoxtoxunuş, sağ düymələr, lobbi, 113 replikanın səsi, təkrar başlatmada yaddaş, kod xətası (0).
