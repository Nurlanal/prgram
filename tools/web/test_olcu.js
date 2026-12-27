// Səhifə ölçüsü sınağı: yüzlərlə ekran ölçüsündə kətan sabit qalmalı və pəncərəni aşmamalıdır (mühərriksiz, sürətli).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, 'index.html'), 'utf8').replace('__SIZES__', "{pc:{gz:1,raw:1,files:[]},mobil:{gz:1,raw:1,files:[]},'index.wasm':{gz:1,raw:1,files:[]}}").replace('<script src="index.js"></script>', '<script>class Engine{constructor(){}startGame(){return Promise.resolve()}}</script>');
(async () => {
  const b = await chromium.launch(); let bad = [], n = 0;
  await Promise.all([1, 1.5, 2, 2.625, 3].map(async dpr => {
    const p = await (await b.newContext({ deviceScaleFactor: dpr })).newPage(); await p.setContent(html);
    for (let i = 0; i < 60; i++) {
      const W = 300 + (i * 97) % 1100, H = 300 + (i * 61 + Math.round(dpr * 13)) % 700; await p.setViewportSize({ width: W, height: H });
      const r = await p.evaluate(async () => { const c = document.getElementById('canvas'), w = k => new Promise(f => { const g = () => k-- ? requestAnimationFrame(g) : f(); g(); }); await w(4); const a = [c.width, c.height]; await w(5); return { a, b: [c.width, c.height], h: c.clientHeight }; });
      n++; if (r.a + '' !== r.b + '' || r.h !== H) bad.push(`${W}x${H}@${dpr} ${r.a}->${r.b}`);
    }
  }));
  console.log(`ÖLÇÜ sınaq:${n} səhv:${bad.length}`, bad.slice(0, 4)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
