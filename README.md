# Son Müqavimət — DEMO V1.0

Brauzerdə işləyən 3D birinci şəxs zombi sağqalma oyunu (Three.js + WebGL). `index.html` faylını açmaq kifayətdir: internet lazım deyil.

- `src/` — oyun kodu (dünya, səs, effektlər, personajlar, silahlar, oyun məntiqi, interfeys)
- `assets/` — personaj modelləri və şrift
- `tools/build.py` — hamısını tək `index.html` faylına yığır
- `tools/chars.py`, `tools/mhp.py` — personaj modellərini MakeHuman məlumatından hazırlayan alətlər (yollar yerli mühitə görədir)
- `tools/bake.mjs` (`bake.cpp`, `bake_pack.py`) — statik işığı hesablayır: `python3 tools/build.py && node tools/bake.mjs 80 && python3 tools/build.py`. **Xəritənin həndəsəsi, işıqları və ya `src/light.js`-dəki yerləşmə dəyişəndə yenidən işə salınmalıdır**; saylar uyğun gəlməsə, oyun köhnə (canlı) işığa qayıdır
- `tests/run.mjs` — Playwright yoxlamaları: `node tests/run.mjs tests/bot.js`

Lisenziyalar: Three.js (MIT); personajların əsas şəbəkəsi, geyim və saç — MakeHuman (CC0); şrift — Barlow Condensed (OFL). Səki daşı (PavingStones152) və ofis fasadı (Facade023B) — ambientCG (CC0). Asfalt (asphalt_02), suvaq (damaged_plaster) və kafel (floor_tiles_06) — Poly Haven (CC0). Silahlar, xəritə, qalan teksturalar və səslər bu layihə üçün kodla yaradılıb.
