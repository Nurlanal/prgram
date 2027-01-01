# DİRƏNİŞ: performans auditi

**Versiya:** v75, commit `dc2ddb5`. **Oyun kodu dəyişdirilməyib.** Fayl adları `src/` qovluğuna nisbətəndir.

## Əsas nəticə

- Güclü telefonda problem yoxdur: S25-də v72 ilə 60 FPS, 0 donma.
- Zəif telefonda əsas məhdudiyyət **CPU-dur**: oyun məntiqi və GPU əmrlərinin hazırlanması bir axındadır.
- Ən vacib boşluq koddan çox **ölçüdədir**: v74 və v75-in heç bir real telefondan hesabatı yoxdur.
- Yaddaş sızması tapılmadı, amma uzun (30 dəqiqəlik) sınaq aparılmayıb.

## 1. Ölçülər

### Real telefon hesabatları (istifadəçi göndərib)

| Telefon | Versiya, rejim | Orta FPS | Donma | Qeyd |
|---|---|---|---|---|
| Samsung S25 | v72 | 60 | 0 | Ən aşağı 58 |
| Honor REA-NX9 | v73, Aşağı | 30,1 | 0 | 30 FPS həddinə çatır |
| Honor LAB-LX1 | v73, Aşağı | 19,9 | 336 | Ən aşağı 10,8; JS 28–30 ms; RAM təxminən 900 MB |
| Samsung A52 | v69, Yüksək | 24 | 65 | Sonra dəyişikliklər olub |

LAB-LX1-də üçbucaq sayı ilə FPS bağlıdır: 126–185 min üçbucaqda 26–27 FPS, 382–444 min üçbucaqda 15–18 FPS.

A53 (yükləmədə ilişmə), A14 (zəif görüntü) və Redmi Note 13 (donma) şikayətləri köhnə versiyalardandır. Onlardan rəqəmli hesabat yoxdur.

### Kompüter ölçüləri (telefon nəticəsi deyil)

| Ölçü | Nəticə |
|---|---|
| Yol sahəsi, `Field.compute` | orta 0,6 ms, ən çox 1,2 ms; saniyədə təxminən 3 dəfə |
| Naviqasiya torunun yenidən qurulması, `buildNav` | orta 1,5 ms, ən çox 3,1 ms; qapı açılanda |
| 37 zombinin AI-si, `updZ` | orta 0,5 ms, ən çox 2,5 ms |
| Mini xəritə, `updMap` | çəkildiyi kadrda ən çox 2 ms |
| İşıq seçimi, `updLights` | orta 0,1 ms, ən çox 1,7 ms |
| Yeni oyun/menyu dövrü, 4 dəfə, 800 zombi | JS yaddaşı 41,5 → 41,6 MB; tekstura, işıq, DOM sayı sabit |
| Küçə səhnəsi (Aşağı / Çox aşağı / Ən aşağı) | 311 / 270 / 210 min üçbucaq; 415 / 372 / 258 çəkmə əmri |
| v73 → v74 üçbucaq sayı, küçə döyüşü | 412 → 303 min |

Telefonda bu vaxtlar daha uzundur, neçə dəfə olduğu ölçülməyib.

## 2. Təsdiqlənmiş problemlər

### CRITICAL

**C1. Ən zəif telefonda donma, düzəlişin nəticəsi ölçülməyib**
- **Sübut:** LAB-LX1, v73: 19,9 FPS, 336 donma. JS 28–30 ms, yəni 30 FPS üçün olan 33 ms-in demək olar hamısı.
- **Sonra nə edilib:** v74 uzaq binaları sadələşdirir (`lodInit` lod.js:30), v75 «Çox aşağı» və «Ən aşağı» pillələr əlavə edir (`qxOver` cihaz.js).
- **Nə qalıb:** həmin telefonda v75 hesabatı. Onsuz problemin həll olunub-olunmadığını demək olmaz.

### HIGH

**H1. Oyun məntiqi bir axındadır**
- **Sübut:** Web Worker yoxdur; `tick` game.js:477 və `draw` game.js:136 eyni axındadır. Kompüter ölçüsündə JS vaxtının çoxunu `draw` tutur.
- **Təsir:** zəif nüvəli telefonda FPS düşür, ayırdetməni azaltmaq kömək etmir.

**H2. Bütün xəritə və teksturalar həmişə yaddaşdadır**
- **Sübut:** `buildWorld`, İçərişəhər və şəhər mərkəzi açılışda qurulur; `warmTex` perf.js:63 hamısını yükləyir. Tekstura yaddaşı kompüter hesabına görə sıxılmamış 812 MB-a qədər, sıxılmış 126 MB, yarım ölçülü 41 MB.
- **Təsir:** az RAM-lı telefonda sistem WebView prosesini bağlaya bilər. Bərpa kodu var (`MainActivity.java`), amma bu, səbəbi aradan qaldırmır.

**H3. Açılış əsas axını uzun tutur**
- **Sübut:** 32,7 MB-lıq HTML, köhnə WebView-da məlumat JavaScript ilə açılır (data.js), xəritə, LOD (kompüterdə təxminən 2 s) və şeyderlər `boot` game.js:490 daxilində ardıcıl hazırlanır.
- **Təsir:** zəif telefonda yükləmə uzun çəkir. Telefondakı müddət ölçülməyib.

**H4. Yüksək rejim orta sinif telefonda ağırdır**
- **Sübut:** A52, v69, Yüksək: 24 FPS, 65 donma.
- **Səbəb ola bilən keçidlər:** səhnənin əks olunma üçün ikinci dəfə çəkilməsi (`drawReflection` game.js:106), həcmli işıq (`drawVol` game.js:113), kölgə, bloom.
- **Sonra nə edilib:** orta çipdə Yüksək yüngülləşdirilib (`applyQ` game.js:152). Nəticəsi həmin telefonda ölçülməyib.

### MEDIUM

| № | Problem | Sübut | Təsir |
|---|---|---|---|
| M1 | Çox sayda çəkmə əmri: zombi, silah və detallar ayrıca çəkilir, dynamic batching yoxdur | Küçədə 258–415 əmr (kompüter) | CPU yükü |
| M2 | Zombi itələşməsi hər cütü yoxlayır (O(n²)) | `updZ` actors.js:39, actors.js:60 | Az; say rejimə görə 28-dən çox artmır, boss və dalğalar istisna ola bilər |
| M3 | Qapı açılanda bütün naviqasiya toru yenidən qurulur | `openDoor` game.js:302, `buildNav` world.js:193 | Bir kadrda qısa sıçrayış |
| M4 | Kadr içində müvəqqəti obyekt ayrılması | `ik0` actors.js:158, `mateFire` actors.js:152, `updLights` fx.js:58, `radar` game.js:383 | Tez-tez GC; GC fasiləsi ölçülməyib |
| M5 | Silah ikonu GPU-dan sinxron oxunur | `gunIcons` minimap.js:33 | Yeni silah götürəndə qısa gözləmə. Əsas ikonlar açılışda hazırlanır |
| M6 | HUD hər kadr üslub yazır, təhlükə radarı hər kadr 260×260 kətanı təmizləyir | `upd` game.js:374, `radar` game.js:383 | Kiçik, daimi yük |
| M7 | Hər səs 2–3 yeni WebAudio düyünü yaradır | `sound` audio.js:77 | Sıx döyüşdə GC; say 34-lə məhduddur, bitəndə silinir |
| M8 | Ayırdetmə dəyişəndə render hədəfləri yenidən yaradılır | `adSet` perf.js:31, `sizePost` game.js:100 | Həmin kadrda sıçrayış; buna görə addımlar seyrəkdir |

### LOW

| № | Problem | Sübut |
|---|---|---|
| L1 | 12 funksiya heç vaxt işləmir | [ALL_FUNCTIONS.md](ALL_FUNCTIONS.md#istifadə-olunmayan-funksiyalar) |
| L2 | Eyni köməkçi funksiyalar təkrar yazılıb: təsadüfi ədəd `R` (cars, details, alov, icheri, town, market, shelter), base64 oxuyan `B` (cars, city, chars, props), `mk` (meta.js:29, shelter.js:205), `hz` (audio.js:61, :66) | Yaddaşa təsiri cüzi, saxlanması çətinləşir |
| L3 | İki oxşar yol axtarışı: `Field.compute` world.js:222 və `navFlood` navi.js:6 | İkincisi kadrlara bölünüb |
| L4 | Eyni funksiya bir neçə faylda bükülür, ona görə hansı nüsxənin işlədiyini görmək çətindir | `updMission`: game.js:319, icheri.js:223, endless.js:74, town.js:135 |
| L5 | Açar tapılanda həyəcan siqnalı `setInterval` ilə çalınır | `onKey` game.js:301; 7 siqnaldan sonra özü dayanır, problem yaratmır |

## 3. Şübhəli, təsdiqlənməyən səbəblər

| Şübhə | Niyə şübhəlidir | Necə yoxlamaq olar |
|---|---|---|
| İlk dəfə görünən obyektdə şeyder yığılması donma yaradır | Bəzi şeyderlər yalnız nadir hadisədə görünür; keşi sürücü idarə edir | Cihaz hesabatındakı «donma» sətirləri |
| Uzun oyunda istiləşmə FPS-i salır | Yüksək və Ultra 60 FPS və çoxlu GPU keçidi işlədir | 30 dəqiqəlik sınaq, temperatur sütunu |
| Uzun sessiyada yaddaş yavaş artır | 4 dövrdə hər dəfə 1 həndəsə artıb (568 → 572); JS yaddaşı dəyişməyib, mənbəyi tapılmayıb | 30–60 dəqiqəlik sınaq |
| GC fasilələri kiçik titrəmə yaradır | M4 və M7-dəki ayırmalar | Telefonda Chrome performans yazısı |
| Android 10-dan köhnə telefonda istilik nəzarəti işləmir | Sistem bu məlumatı vermir | Android 9 telefonda uzun sınaq |

## 4. Yoxlanan və problem tapılmayanlar

| Yoxlama | Nəticə |
|---|---|
| Sonsuz dövr | Tapılmadı. `for(;;)` yalnız data.js:13 və compat.js:66-da var, ikisi də məlumat bitəndə çıxır. `firstBench` tune.js:78 Aşağı rejimdə dayanır |
| Event listener yığılması | Yeni oyun dövrlərində DOM sayı sabit qalıb (1009) |
| Səs düyünü sızması | Bitəndə ayrılır: audio.js:80 |
| İşıq və səhnə obyekti sızması | 4 dövrdə sabit: 636 işıq, 5506 obyekt |
| GPU konteksti itkisi | Tutulur, oyun saxlanıb yenidən açılır: `ctxGuard` perf.js:74 |
| Hər kadrda sinxron GPU oxuması | Yoxdur; `whiteGuard` game.js:463 asinxrondur və 8 yoxlama ilə bitir |

## 5. Hər kadr işləyən ən ağır hissələr

Sıra koda, çağırış sayına və kompüter ölçülərinə əsaslanır, telefon vaxtı deyil.

| Hissə | Yük | Funksiya |
|---|---|---|
| Səhnənin çəkilməsi | CPU və GPU | `draw` game.js:136 |
| Əks olunma (Orta və yuxarı) | CPU və GPU | `drawReflection` game.js:106 |
| Həcmli işıq (Orta və yuxarı) | GPU | `drawVol` game.js:113 |
| Kölgə (Orta və yuxarı) | CPU və GPU | `shadowTurn` perf.js:57 |
| Zombi AI və toqquşma | CPU | `updZ` actors.js:39, `resolve` world.js:167 |
| Zombi animasiyası | CPU | `animZ` actors.js:76, `mocapZ` motion.js:31 |
| Görünmə yoxlaması | CPU | `F.intersectsObject` perf.js:90 (kadrda 1100-dən çox çağırış) |
| Yağış və şəffaf səthlər | GPU | fx.js:53 |

Zəif çipdə `zBk` tune.js:64, `pgId` tune.js:64 və `weakSort` tune.js:65 kadrda 1800–3700 dəfə çağırılır. Hər biri çox qısadır, məqsədi GPU yükünü azaltmaqdır; qazanc-itki nisbəti telefonda ayrıca ölçülməyib.

## 6. Android uyğunluğu

| Məsələ | Dərəcə | İzah |
|---|---|---|
| Köhnə WebView | MEDIUM | Chrome 58-dən köhnədə oyun açılmır, yeniləmə təlimatı göstərir. Uyğunluq kodu: compat.js |
| OpenGL ES 3.0 | LOW | Olmayan telefonlarda quraşdırılmır |
| Android 5 | MEDIUM | Emulyatorda açılıb; enerji qənaəti və yaddaş siqnalı müşahidə olunmayıb |
| Android 12 emulyatoru | ⚪ | WebView boş tətbiqdə də çökdü, ona görə oyun barədə nəticə yoxdur |
| `largeHeap` | LOW | Java yaddaşına aiddir, WebView-un öz yaddaşını artırmır |

## 7. İstiləşmə

Yük yaradanlar: Yüksək və Ultra rejimdə 60 FPS, çoxlu GPU keçidi, ekranın daim açıq qalması. Qoruma var: istilik orta həddə çatanda ayırdetmə və effektlər azalır, 30 FPS qoyulur, 60 saniyə sakitlikdən sonra geri qayıdır (`thUpd` tune.js:75). Real telefonda uzun istilik sınağı aparılmayıb.
