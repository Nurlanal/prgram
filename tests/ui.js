// UI test: every menu button, settings, language, save persistence, pause/resume, result flows.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp';
const URL = 'file://' + path.resolve(__dirname, '../web/index.html');
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForTimeout(600);
  const vis = (sel) => page.isVisible(sel);
  const scr = () => page.evaluate(() => OT.UI.screen);

  ok(await vis('#scr-menu'), 'menu visible');
  ok(!(await vis('#m-resume')), 'resume hidden without a game');
  // language -> English for checks
  await page.click('#m-settings'); ok(await scr() === 'settings', 'settings opens');
  await page.click('#s-langs button:nth-child(1)'); ok((await page.textContent('#scr-settings h2')) === 'Parametrlər', 'Azerbaijani applied');
  await page.click('#s-langs button:nth-child(2)'); ok((await page.textContent('#scr-settings h2')) === 'Ayarlar', 'Turkish applied');
  await page.click('#s-langs button:nth-child(3)'); ok((await page.textContent('#scr-settings h2')) === 'Settings', 'English applied');
  for (const id of ['s-music', 's-sfx', 's-vib']) {
    const before = await page.getAttribute('#' + id, 'class');
    await page.click('#' + id);
    const after = await page.getAttribute('#' + id, 'class');
    ok(before !== after, id + ' toggles');
    await page.click('#' + id);
  }
  await page.screenshot({ path: out + '/ui-settings.png' });
  await page.click('#scr-settings [data-back]'); ok(await scr() === 'menu', 'settings back');
  await page.click('#m-stats'); ok(await scr() === 'stats', 'stats opens');
  ok((await page.$$eval('#stats-table tr', (r) => r.length)) > 10, 'stats rows');
  await page.screenshot({ path: out + '/ui-stats.png' });
  await page.click('#scr-stats [data-back]');
  await page.click('#m-levels'); ok(await scr() === 'levels', 'levels opens');
  ok((await page.$$eval('#level-grid .lv', (r) => r.length)) === 50, '50 level buttons');
  ok((await page.$$eval('#level-grid .lv.locked', (r) => r.length)) === 49, '49 locked initially');
  await page.click('#level-grid .lv:nth-child(5)'); ok(await scr() === 'levels' && await vis('#toast'), 'locked level shows toast');
  await page.screenshot({ path: out + '/ui-levels.png' });
  await page.click('#level-grid .lv:nth-child(1)'); ok(await scr() === 'game', 'level 1 starts');
  await page.waitForTimeout(1500);
  // pause flow
  await page.click('#btn-pause'); ok(await scr() === 'pause', 'pause opens');
  await page.click('#p-settings'); ok(await scr() === 'settings', 'pause->settings');
  await page.click('#scr-settings [data-back]'); ok(await scr() === 'pause', 'settings back to pause');
  await page.click('#p-continue'); ok(await scr() === 'game' && !(await page.evaluate(() => OT.UI.game.paused)), 'continue');
  await page.click('#btn-pause'); await page.click('#p-menu'); ok(await scr() === 'menu', 'pause->menu');
  ok(await vis('#m-resume'), 'resume button shown');
  await page.click('#m-resume'); ok(await scr() === 'game', 'resume returns to game');
  await page.click('#btn-pause'); await page.click('#p-restart'); ok(await vis('#dialog'), 'restart confirm');
  await page.click('#d-no'); ok(!(await vis('#dialog')) && await scr() === 'pause', 'restart cancel');
  await page.click('#p-restart'); await page.click('#d-yes'); ok(await scr() === 'game', 'restart yes');
  // swap button (wait until the chain shows at least two colours)
  await page.waitForFunction(() => OT.UI.game.presentColors().size >= 2);
  const before = await page.evaluate(() => { const g = OT.UI.game; const cs = Array.from(g.presentColors()); g.cur = cs[0]; g.next = cs[1]; return [g.cur, g.next]; });
  await page.tap('#btn-swap');
  const after = await page.evaluate(() => [OT.UI.game.cur, OT.UI.game.next]);
  ok(before[0] === after[1] && before[1] === after[0], 'swap button swaps');
  // tap on frog swaps
  const vp = page.viewportSize();
  const fr = await page.evaluate(() => { const v = OT.renderer.view; return { x: v.cssOx + OT.CX * v.css, y: v.cssOy + OT.CY * v.css }; });
  const b2 = await page.evaluate(() => { const g = OT.UI.game; const cs = Array.from(g.presentColors()); g.cur = cs[1]; g.next = cs[0]; return [g.cur, g.next]; });
  await page.touchscreen.tap(fr.x, fr.y);
  const a2 = await page.evaluate(() => [OT.UI.game.cur, OT.UI.game.next]);
  ok(b2[0] === a2[1] && b2[1] === a2[0], 'tap on frog swaps');
  // tap elsewhere shoots
  const shots0 = await page.evaluate(() => OT.UI.game.stats.shots);
  await page.touchscreen.tap(100, 300);
  ok((await page.evaluate(() => OT.UI.game.stats.shots)) === shots0 + 1, 'tap shoots');
  // force a win
  await page.evaluate(() => { const g = OT.UI.game; for (const c of g.chains) { c.balls.length = 0; c.toSpawn = 0; } g.shots.length = 0; });
  await page.waitForTimeout(2600);
  ok(await scr() === 'result', 'win -> result');
  await page.screenshot({ path: out + '/ui-result.png' });
  ok(await page.evaluate(() => OT.Save.data.unlocked) === 2, 'level 2 unlocked');
  await page.click('#r-next'); ok(await page.evaluate(() => OT.UI.game.level.id) === 2 && await scr() === 'game', 'next level');
  // force a loss with lives -> life lost -> restart
  await page.evaluate(() => { const g = OT.UI.game; const c = g.chains[0]; for (const b of c.balls) b.s += c.path.len; });
  await page.waitForTimeout(4500);
  ok(await page.evaluate(() => OT.UI.game.lives) === 2 && await page.evaluate(() => OT.UI.game.state) === 'play', 'life lost then level restarts');
  await page.evaluate(() => { OT.UI.game.lives = 1; const c = OT.UI.game.chains[0]; for (const b of c.balls) b.s += c.path.len; });
  await page.waitForTimeout(3200);
  ok(await scr() === 'result' && !(await vis('#r-next')), 'game over result');
  await page.click('#r-retry'); ok(await scr() === 'game' && await page.evaluate(() => OT.UI.game.lives) === 3, 'retry');
  await page.click('#btn-pause'); await page.click('#p-menu');
  // modes
  for (const m of ['arcade', 'time', 'endless']) {
    await page.click('#m-modes'); ok(await scr() === 'modes', 'modes opens');
    await page.click('.mode-card[data-mode=' + m + ']');
    ok(await scr() === 'game' && await page.evaluate(() => OT.UI.game.mode) === m, m + ' starts');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: out + '/ui-mode-' + m + '.png' });
    if (m === 'time') {
      await page.evaluate(() => { OT.UI.game.score = 1234; OT.UI.game.timeLeft = 0.01; });
      await page.waitForTimeout(1200);
      ok(await scr() === 'result' && (await page.textContent('#r-title')) === "Time's up!", 'time up result');
      ok(await page.evaluate(() => OT.Save.data.high.time) === 1234, 'time high score saved');
      await page.click('#r-menu');
    } else { await page.click('#btn-pause'); await page.click('#p-menu'); }
  }
  await page.click('#m-modes'); await page.click('.mode-card[data-mode=classic]'); ok(await scr() === 'levels', 'classic card -> level select');
  await page.click('#scr-levels [data-back]');
  // Play button continues from highest unlocked
  await page.click('#m-play'); ok(await page.evaluate(() => OT.UI.game.level.id) === 2, 'Play starts highest unlocked level');
  await page.click('#btn-pause'); await page.click('#p-menu');
  // back key behaviour
  await page.evaluate(() => window.onAndroidBack()); ok(await vis('#dialog'), 'back on menu asks to exit');
  await page.click('#d-no');
  await page.click('#m-exit'); ok(await vis('#dialog'), 'exit confirm'); await page.click('#d-no');
  // persistence across reload
  await page.reload(); await page.waitForTimeout(500);
  ok(await page.evaluate(() => OT.Save.data.unlocked) === 2 && await page.evaluate(() => OT.lang) === 'en', 'save persists after reload');
  // reset progress
  await page.click('#m-settings'); await page.click('#s-reset'); await page.click('#d-yes');
  ok(await page.evaluate(() => OT.Save.data.unlocked) === 1 && await page.evaluate(() => OT.Save.data.high.time) === 0, 'reset progress');
  console.log('ERRORS', errors.length ? errors.join('\n') : 'none');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  await browser.close();
  process.exit(fails || errors.length ? 1 : 0);
})();
