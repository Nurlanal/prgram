# Son Müqavimət — DEMO V1.0

Brauzerdə işləyən 3D birinci şəxs zombi sağqalma oyunu (Three.js + WebGL). `index.html` faylını açmaq kifayətdir: internet lazım deyil.

- `src/` — oyun kodu (dünya, səs, effektlər, personajlar, silahlar, oyun məntiqi, interfeys)
- `assets/` — personaj modelləri və şrift
- `tools/build.py` — hamısını tək `index.html` faylına yığır
- `tools/chars.py`, `tools/mhp.py` — personaj modellərini MakeHuman məlumatından hazırlayan alətlər (yollar yerli mühitə görədir)
- `tests/run.mjs` — Playwright yoxlamaları: `node tests/run.mjs tests/bot.js`

Lisenziyalar: Three.js (MIT); personajların əsas şəbəkəsi, geyim və saç — MakeHuman (CC0); şrift — Barlow Condensed (OFL). Silahlar, xəritə, teksturalar və səslər bu layihə üçün kodla yaradılıb.
