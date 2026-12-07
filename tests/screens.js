// Screenshots of key screens on several device sizes + frame-time measurement.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp';
(async () => {
  const browser = await chromium.launch();
  const sizes = [['phone-small', 640, 360], ['phone', 915, 412], ['tablet', 1024, 768]];
  for (const [name, w, h] of sizes) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + path.resolve(__dirname, '../web/index.html'));
    await page.evaluate(() => { OT.lang = 'az'; OT.UI.applyLang(); OT.Save.data.unlocked = 23; OT.Save.data.stars = OT.Save.data.stars.map((_, i) => i < 22 ? (i % 3) + 1 : 0); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${name}-menu.png` });
    await page.click('#m-levels'); await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}/${name}-levels.png` });
    await page.click('#scr-levels [data-back]');
    await page.click('#m-modes'); await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}/${name}-modes.png` });
    await page.click('#scr-modes [data-back]');
    await page.evaluate(() => { OT.Save.data.tutorialDone = true; OT.UI.startClassic(21); });
    await page.waitForTimeout(7000);
    await page.screenshot({ path: `${out}/${name}-game.png` });
    // frame timing (update+draw) on a busy board
    const ms = await page.evaluate(() => {
      const g = OT.UI.game, r = OT.renderer; const N = 120; const t0 = performance.now();
      for (let i = 0; i < N; i++) { g.update(1 / 60); r.draw(g); }
      return (performance.now() - t0) / N;
    });
    console.log(name, 'avg frame ms (software raster):', ms.toFixed(2), 'balls:', await page.evaluate(() => OT.UI.game.chains.reduce((a, c) => a + c.balls.length, 0)), 'errors:', errors.length);
    await page.close();
  }
  await browser.close();
})();
