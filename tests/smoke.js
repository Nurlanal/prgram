// Smoke test: loads the game in a phone-sized landscape viewport, walks menus, plays.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp/shots';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../web/index.html'));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: out + '/01-menu.png' });
  await page.click('#m-play');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: out + '/02-level1.png' });
  // tap to shoot a few times
  for (let i = 0; i < 6; i++) { await page.touchscreen.tap(200 + i * 80, 100); await page.waitForTimeout(250); }
  await page.waitForTimeout(800);
  await page.screenshot({ path: out + '/03-shots.png' });
  const info = await page.evaluate(() => { const g = OT.UI.game; return { state: g.state, score: g.score, balls: g.chains.map(c => c.balls.length), shots: g.stats.shots }; });
  console.log(JSON.stringify(info));
  console.log('ERRORS', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
