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
| `elders.gd` | Yol kənarında skamyada oturan üç ağsaqqal: söhbət, çay, Mirişə əl eləmək |
| Səs səviyyəsi | Altı qrup (`Save.LEVELS`, 0–10, 7 = adi): `Sfx.group()` səsi qrupa bağlayır, `Sfx.gain()` gücü hesablayır. Pəncərə: `hud.show_sound` (Ayarlar, pauza) |
| Hava | `world.WX`: günəşli, buludlu, dumanlı, yağışlı, tufan (ildırım, göy gurultusu), qarlı. Seçim: baş menyu → Hava, Ayarlar və pauza (`hud.show_weather`); `Save.weather`, `Save.time_mode`. Qar `snow` qlobal şeyder parametri ilə səthləri örtür |
| `vehicle.gd` | Qarşıdan gələnlər: traktor (tək/arabalı), velosipedli oğlan, qız və yaşlı kişi; toqquşanda velosipedli yıxılmır, yana keçir. Sürət `main.cruise()` (9→23 m/s), düzülüş sıxlığı `spawner.tempo()`, çətin düzülüşlər 350/800/1500 m-dən əlavə olunur |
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
- Masaüstü ölçüsü: yüksək keyfiyyətdə təxminən 330–420 draw call və 330–470 min üçbucaq (kölgə keçidi daxil); aşağıda 210 və 200 min. Real telefonda FPS hələ ölçülməyib.
- Veb demo iki paketdir: kompüter üçün S3TC, telefon üçün ETC2 teksturalar; brauzer birini yükləyir.

## İşıq və materiallar
İşıq modeli: günəş + yarımkürə ambienti (`amb_sky`, `amb_gnd`), ACES tonemap, zəif parıltı (aşağı keyfiyyətdə yoxdur). Daş, yol, ağac, suvaq və ot – foto teksturalar və normal xəritələr. Səma – gündüz və qürub fotoları, gecə və yağış şeyderdə hesablanır.

## Oflayn
Şəbəkə kodu, reklam, analitika, giriş yoxdur. Android preset-ində `INTERNET` icazəsi söndürülüb.

## Geyim və aydın görüntü
- `dress.gd` (Dress): geyimlərin cədvəli (`ITEMS`), otaq səhnəsi, papaq modelləri. Pencək, şalvar və ayaqqabı ayrıca tekstura deyil: `skin.gdshader` `miris_m.png` maskası ilə rəngi və naxışı dəyişir. Papaqlar (`h_papaq`, `h_hesir`) baş sümüyünə bağlanır – `tools/geyim.py` ilə yaradılır; maska `tools/miris.py`-dən çıxır.
- `dress_panel.gd`: ekran. Toxunmaq yalnız yoxlamaqdır; almaq və geymək ayrıca düymədədir. `Save.worn` və `Save.owned` yaddaşda qalır, zədəli yaddaş `_fix_dress()` ilə düzəlir.
- `post.gdshader`: orta və yüksək keyfiyyətdə son keçid (itiləşdirmə, rəng dərinliyi, yumşaq kənar). Orta keyfiyyət tam ölçüdə çəkilir; kadr sayı 40-dan aşağı düşəndə avto rejim əvvəl ölçünü 0.82-yə endirir, sonra keyfiyyət pilləsini.
- Sınaq: `tools/dev/test_geyim.gd`; şəkil: `tools/dev/geyim.gd`.

## Gəlin və gül buketi
- `tools/gelin.py` modeli qurur: CC0 MakeHuman bədəni (üzü heç bir real adamın deyil), kodla çəkilmiş krujeva, ətək, qırmızı lent, duvaq (`gelin_duvaq`) və buket. `gelin.json` buketin əldəki yeridir.
- `scripts/bride.gd` (`Bride`): oyunun əvvəlində, vaxtaşırı və hər 500 metrdən əvvəl yaxınlaşır (`NEAR`), qalan vaxt kameranın arxasındadır (`FAR`). Hər `EVERY` (500) metrdə buketi Mirişin həmin andakı zolağına atır; qırmızı halqa düşəcəyi yerdir.
- Qayda: zolağı dəyişsən +50 xal; dəysə can getmir, Miriş büdrəyib yavaşıyır (`main.bouquet_hit`). Çay gücü qoruyur.
- Sınaq: `tools/dev/test_gelin.gd`; şəkillər: `tools/dev/gelin.gd`, `tools/dev/film_gelin.gd`.

## Sıx modellər, lak qatı, sürət bulanıqlığı, ACES
- `tools/lib.py: dense()` hissələri hamar əyri ilə sıxlaşdırır, iti künclər iti qalır; `env.S.HD` / `S.BV` maneə və bonusların sıxlığı və taxta kənarlarının yumruluğudur. Uzaqda Godot-un avtomatik LOD-u üçbucaqları azaldır (`mesh_lod_threshold`).
- Lak qatı: `common.gdshaderinc: coat_refl()` + CLEARCOAT; `paint` (`coat`), sikkə (`special`, kind 5), laklı geyimlər (`skin`). Traktorun boyası `Mats.named("lak")`.
- Sürət bulanıqlığı: `post.gdshader` (`blur`, `ctr`, `hero`, `bride`), hər kadr `main._blur()` verir; Miriş və gəlin aydın qalır. Ayarlar → “Sürət bulanıqlığı” (`Save.blur`). Aşağı keyfiyyətdə son keçid yoxdur, bulanıqlıq da olmur.
- Tonlama: `world.gd`, ACES filmic (`TONE_MAPPER_ACES`).
- Veb paketi 24 MB-lıq hissələrdədir (`game_0.bin`…), `tools/web/index.html` onları ardıcıl birləşdirir. Şəkillər: `tools/dev/keyfiyyet.gd`.

## PBR, planar əks, həcmli duman, bloom, rəng korreksiyası, yağış
- `tools/pbr.py` hər səth üçün `<ad>_p.png` yaradır (R kələ-kötürlük, G AO, B hündürlük). `tex` və `road` şeyderləri istifadə edir; yaşda su əvvəl çuxurlara yığılır, yolda yüngül relyef sürüşməsi var. Heyvan və insanlarda (`skin`) ayrıca PBR xəritəsi yoxdur.
- `scripts/fx.gd` (`Fx`) hamısını idarə edir. Planar əks: `SubViewport` + yol səthinə görə güzgülənmiş kamera, yalnız yol yaş olanda (`mirrored()`); 2-ci qat (yol, yağış, duman) güzgüdə çəkilmir. `bent()` güzgü kamerasında (y < 0) yolun şaquli əyilməsini tərsinə çevirir ki, əks yerinə düşsün.
- Həcmli duman: `common.gdshaderinc` içində `vfog()`; hər səth öz dumanını hesablayır (orta 3, yüksək 5 addım), dərinlik teksturası istifadə olunmur. Kölgə almır.
- Qara səhnə qoruyucusu: `scripts/guard.gd`. Bir telefonda “düymələr var, 3D qaradır” halı bildirilib, dəqiq səbəb burada təkrarlanmayıb. Qaçış başlayanda və hava dəyişəndə ekran oxunur, qaradırsa effektlər 4 pillədə söndürülür və `Save.safe`-də qalır; qrafika ayarını dəyişmək onu sıfırlayır. Ayarlarda ekran kartının adı və rejim yazılır.
- Bloom: `Environment.glow`, gecə güclənir; pəncərə, fənər və traktor farası (`special`, kind 6) işıq saçır.
- Rəng korreksiyası: `Fx.DAY/DUSK/NIGHT/RAINY/MIST/FROST` → `post.gdshader`.
- Yağış: gölməçə halqaları (`road.ripple`), sıçrantı (`splash.gdshader`), ekran kənarında seyrək damcılar (`post`, `drops`).
- “Aşağı” keyfiyyətdə bunların ağırları sönür. Sınaq: `tools/dev/test_fx.gd`; şəkillər: `tools/dev/hava_fx.gd`.

## 2-ci səviyyə: Bakıya qaçış
- Marşrut `game/scripts/route.gd` faylındadır: 3000 m, 6 hissə (Lökbatan dairəsi → 28 May küçəsi), seqment növləri, tanınan yerlər (sonda 28 Mall, sahibin fotosu əsasında), günün vaxtı və sürət. Əsl yoldan qısadır, tikililər sadələşdirilib.
- Kənd 1500 m-dən sonra bitir: `World.turn()` şəhər yolunun başlanğıcını (`gate`) qoyur, `Main._enter_city()` səviyyəni dəyişir. Menyuda hər iki səviyyə açıqdır.
- Yaddaş: yalnız indiki və növbəti hissənin seqmentləri saxlanılır (`_ready_next`, `_drop`); şəhər maneələri `prewarm_town` ilə kadr-kadr hazırlanır.
- Uzaq tikililər (bayraq, məscid, Alov qüllələri) kiçildilib yaxında göstərilir: perspektiv eynidir, duman onları tam örtmür.
- Yoxlama nöqtəsi hər 500 m-dədir. 
- Finiş yoxdur: 28 Mall-ın qabağında (`main.gd` `_meet`) Miriş ayaq üstə duran ağsaqqalla (`dede.gd`) üz-üzə görüşür, 500 ₼ alır (birinci dəfə şəhər kostyumu və şlyapa da), `TALK` cədvəli ilə danışırlar (səs, yazı, hərəkət), sonra `_next_lap` yolu kənddən yenidən başladır. Xal, can və ümumi yol davam edir, hər dövrə sürət və çətinlik artır.
- Söhbətin səsi sahibin göndərdiyi yazıdandır (`m_dede`, `a_boyuk`, `m_he`; `tools/voices.sh`) və repoda saxlanılmır; olmasa, səhnə yazı ilə gedir.
- Modellər: `tools/baku.py`; səthlər: `tools/seher_tex.py`; lövhələr, palma və üfüq: `tools/seher_atlas.py`.
- Sınaq: `tools/dev/test_baki.gd`; şəkillər: `tools/dev/baki.gd`, `tools/dev/baki_menu.gd`.

## Realizm keçidi
- Keyfiyyət pillələri: Aşağı, Orta, Yüksək, Ultra (Ultra: 1.25x render, 4096 kölgə xəritəsi, 60 m kölgə, daha iti güzgü əksi, dumanda 8 addım). "Avto" Ultra seçmir.
- `paint.gdshader`: ləkə, axıntı izi, yol tozu, pas və metalda səma əksi; naxış obyektin öz koordinatındadır.
- `contact.gd`: təmas kölgəsi, bir çəkiliş; `head_look.gd`: başın və boynun dönməsi; `vehicle.gd` `_suspend`: yaylı asqı; `Sfx.play_at`: heyvan və maşın səsi öz yerindən gəlir; addım səsi qaçış animasiyasına bağlıdır.
- `gl_compatibility` renderində yoxdur: SSAO, SDFGI (qlobal işıq). Əvəzi: modellərə əvvəlcədən hesablanmış AO, səma/yer işığı və təmas kölgəsi.
- Şəkil çəkəndə `Save.safe = 0` və `guard.set_process(false)` lazımdır, yoxsa qoruyucu boş kadrı qara səhnə sayıb effektləri söndürür.

## Demo keçidləri

Veb demo açılanda `demo.gd` siyahısı görünür. Yeni hissə yazılanda siyahının başına əlavə edin: demo birinci sətirdən başlayır. APK-da bu siyahı yoxdur.

## Telefonda açılış

`boot.gd` yükləmə şəklini göstərir, şeyderləri kadr-kadr hazırlayır və mərhələni `user://acilis.txt`-ə yazır. Qəza olsa, növbəti açılışda telefonun qəza qeydi (`report.gd`) göstərilir, çökən şeyder `sade.gdshader` ilə əvəz olunur, qalan hallarda sadə rejim açılır. Telefonda örtmə sistemi (Embree) və Avto keyfiyyətdə MSAA işlədilmir. Sınaq: `test_acilis.gd -- --boot`.

### Telefon üçün şeyder səviyyələri
`Mats.src` işıqlanan şeyderləri `Save.lvl`-ə görə verir: 0 tam (kompüter, veb), 1 yüngül mətn (`YUNGUL`: dumanda döngü yoxdur, yol qısadır), 2 `unshaded` – günəş işığını `common.gdshaderinc`-dəki `SON` özü hesablayır, gerçək kölgə yoxdur, 3 `sade.gdshader`. Android 1-dən, Adreno 8xx 2-dən başlayır: Adreno 830-da mühərrikin işıq kodu olan ilk şeyderdə (yol) proses yaddaş çatışmazlığı ilə bağlanırdı (dəqiq səbəb drayverdə təsdiqlənməyib). Şeyderdə çöküş səviyyəni bir pillə qaldırır; yeni versiya köhnə çöküş izini sıfırlayır (`Boot.fresh`).

## Skeyt
Yoldan götürülən `i_skeyt` 12 saniyə verir (`main.gd: SKATE`). İdarə tam oyunçudadır: aşağı sürüşdürəndə Miriş taxtaya uzanır (`Lie`, 1 saniyə), yuxarı sürüşdürəndə hoppanır. Uzanmış halda hündür və asılı şeylərin (`under()`: tir, ip, araba, iri heyvan, maşın) altından keçir; maneə `under` işarəsi alır, altından çıxana qədər qalxmır (`player.pinned`). Vaxtında uzanmasa və ya hoppanmasa yıxılır: skeyt də, bir can da gedir (vaxtı bitəndə can getmir; yandan toxunma yalnız geri itələyir). Kamera hündür maşının üstündən baxır (`over_h`). `Skate`/`Lie` hərəkətləri `tools/miris.py`-də, taxta `tools/env.py`-də, təkər səsi `tools/skeyt_ses.py`-dədir. Sınaq: `tools/dev/test_skeyt.gd`.

## 3-cü səviyyə: Dənizkənarı Bulvar
Dövrə: kənd → Bakı → 28 Mallda görüş → Bulvar (2000 m) → kənd (`lap` + 1). Menyudan ayrıca da seçilir, rekordu `record3`-dür. Marşrut cədvəli Bakı ilə birdir: `Route.bul` bulvar rejimini açır, onu yalnız `World.reset(m0, bulvar)` qoyur. Sonunda `_bulvar_end` +300 ₼ verir və ekran qaralanda `_next_lap` işləyir.
Modellər: `tools/bulvar.py` (8 hissə `b15`–`b22`, tanınan yerlər `y_*`, maneələr `v_*`), lövhələr `tools/bulvar_atlas.py`. Yeni şeyder yoxdur.

### Miniklər (`ride.gd`)
Hər üçü 12 saniyəlikdir, idarə oyunçudadır. Maneəyə dəyəndə minik də, can da gedir; vaxtı bitəndə can getmir. Skuter və velosiped yalnız bulvarda çıxır.
- Skeyt: aşağı – uzanıb hündür şeylərin altından keçir.
- Skuter: sürət +2,5 m/s, xal 2×; aşağı – çömbəlir.
- Velosiped: yuxarı – 2,7 m hoppanır, dondurma arabasının və bulvar qatarının üstündən keçir; aşağı – sükana yatır.

### Tarazlıq və fəndlər (`stunt.gd`)
Velosipeddə “Önü qaldır” düyməsi: basanda ön qalxır, buraxanda enir. Yaşıl zonada 5 saniyə toplayana +1000 ₼ (hər velosipedə bir dəfə). Ön enəndə yenidən cəhd etmək olur; 76°-dən çox qalxanda Miriş arxası üstə yıxılır, velosiped də, can da gedir. Tarazlıq vaxtı minikin vaxtı dayanır, velosipeddən sonra 290 m yolu tam kəsən maneə çıxmır.
Skuterdə üç düymə: 360°, Fırfıra (göyərtə fırlanır), Salto. Yerə düşəndə +100 ₼, yarımçıq fəndə pul verilmir. Düymələr `main._unhandled_input`-da barmaq nömrəsi ilə tutulur, ona görə o biri barmaqla zolaq dəyişmək olur. Sınaq: `tools/dev/test_fend.gd`.

Miniklərin ölçüləri və Mirişin duruşu bir yerdədir (`tools/surus.py`), ona görə əl sükanda, ayaq pedalda qalır. Sınaq: `tools/dev/test_bulvar.gd`.

## Gündəlik tapşırıqlar
`quest.gd`: hər gün üç fərqli tapşırıq (asan 40, orta 80, çətin 150 ₼), tarixdən hesablanır, internet lazım deyil. Oyun hadisələri `Quest.add(növ, n)` ilə sayılır (`main.gd`), bitən tapşırıq ekranda yazılır, mükafat “Tapşırıqlar” səhifəsində alınır (menyu, fasilə, oyun sonu). Üçü də bitəndə +100 ₼, hər ardıcıl gün üçün +20 (ən çoxu 220). Gün yalnız menyuda və qaçış başlayanda dəyişir; alınması unudulan mükafat özü verilir. Yaddaş: `Save.q_*`. Sınaq: `tools/dev/test_tapsiriq.gd`.

## Canlılıq (canli.gd)
- Prosedur instansinq: ot, gül, uçan ləçək və kəpənək, quşlar, fənər hüzmələri – beş `MultiMesh`, hər biri bir çəkiliş. Ot və güllər 5 m-lik xanalara düzülür, yerləri xananın nömrəsindən hesablanır; qaçdıqca yalnız keçilən xana təzələnir. Quş və ləçəkləri şeyder özü hərəkət etdirir (`qus`, `ucan`).
- Həcmli işıq: `huzme.gdshader` (fənərin altındakı hüzmə, yerləri `tools/lampalar.py` → `models/lampalar.json`; bulvar və ya şəhər modelləri dəyişəndə onu yenidən işlədin) və `post.gdshader` `ray` (günəş şüaları, gücü `Fx._rays`).
- Planar əks: bulvarda quru havada da işləyir (`cila` – cilalı daş, `Canli.sea` – dəniz), yalnız `Save.lvl == 0`. Quru havada güzgü 2–3 kadrdan bir çəkilir. `bent_at` güzgüdə y < 0 hissəni yastılayır ki, sahil divarı əksin qabağını kəsməsin.
- Rəng: `Fx.SAHIL` bulvarın gündüz korreksiyasıdır. Bulvar qaranlıqda bitir, fənərlər yanır.
- Sınaq: `tools/dev/test_canli.gd`.
