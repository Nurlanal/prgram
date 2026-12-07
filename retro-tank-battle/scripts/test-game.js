/*
 * Avtomatik brauzer testi (Playwright + Chromium): bütün ekranları, oyun axınını,
 * səviyyə keçidini, Game Over, redaktoru və mobil görünüşü yoxlayır; konsol xətalarını toplayır.
 * İstifadə: npm run serve (ayrı terminalda), sonra npm test
 *   SHOTS=qovluq  — ekran görüntülərini saxlamaq üçün
 */
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright quraşdırılmayıb: npm i -D playwright'); process.exit(1); }
const URL = process.env.URL || 'http://localhost:8080/';
const SHOTS = process.env.SHOTS || null;
const path = require('path');

let failed = 0;
function check(name, ok, extra) { console.log((ok ? '  ✔ ' : '  ✘ ') + name + (extra ? ' — ' + extra : '')); if (!ok) failed++; }
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => {
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  };

  // ---------- Masaüstü ----------
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  watch(page);
  await page.goto(URL);
  await page.waitForFunction(() => window.RTB && RTB.ready, null, { timeout: 8000 });
  await page.evaluate(() => localStorage.clear());
  console.log('Menyu');
  check('Əsas menyu görünür', await page.isVisible('#scr-menu.active'));
  for (const s of ['levels', 'records', 'settings', 'about', 'editor']) {
    await page.click('#scr-menu [data-act="' + s + '"]');
    await page.waitForTimeout(150);
    check('Ekran açılır: ' + s, await page.isVisible('#scr-' + s + '.active'));
    await shot(page, 'screen-' + s);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    check('ESC ilə menyuya qayıdış: ' + s, await page.isVisible('#scr-menu.active'));
  }

  console.log('Səviyyə generasiyası');
  const gen = await page.evaluate(() => {
    const out = [];
    for (let n = 1; n <= 40; n++) {
      const lv = RTB.Levels.get(n);
      const okSize = lv.tiles.length === 13 && lv.tiles.every(r => r.length === 13);
      const reach = lv.spawns.every(s => RTB.Levels.reachable(lv.tiles, s, lv.base));
      out.push({ n, okSize, reach, q: lv.queue.length });
    }
    return out;
  });
  check('40 səviyyənin hamısı 13x13', gen.every(g => g.okSize));
  check('Bütün səviyyələrdə bazaya yol var', gen.every(g => g.reach), gen.filter(g => !g.reach).map(g => g.n).join(','));
  check('Hər səviyyədə 20 düşmən', gen.every(g => g.q === 20));

  console.log('1 oyunçu oyunu');
  await page.click('[data-act="mode1"]');
  await page.click('[data-act="start"]');
  await page.waitForTimeout(3000);
  check('Oyun başladı', await page.evaluate(() => RTB.UI.current === 'game' && RTB.UI.game.state === 'play'));
  // Oyunçu hərəkəti
  const before = await page.evaluate(() => { const t = RTB.UI.game.players[0].tank; return t && [t.x, t.y]; });
  await page.keyboard.down('KeyW'); await page.waitForTimeout(600); await page.keyboard.up('KeyW');
  const after = await page.evaluate(() => { const t = RTB.UI.game.players[0].tank; return t && [t.x, t.y]; });
  check('Tank WASD ilə hərəkət edir', before && after && after[1] < before[1], JSON.stringify([before, after]));
  const shots0 = await page.evaluate(() => RTB.UI.game.shots || 0);
  await page.keyboard.down('Space'); await page.waitForTimeout(300);
  const shots1 = await page.evaluate(() => RTB.UI.game.shots || 0);
  await page.keyboard.up('Space');
  check('Space ilə atəş', shots1 > shots0, shots0 + '→' + shots1);
  // Kərpic dağılması
  const brick = await page.evaluate(() => {
    const g = RTB.UI.game, w = g.world;
    const n0 = Array.from(w.cells).filter(c => c === 1).length;
    w.impact(12 * 8, 3 * 8 + 6, 0, 0);
    return [n0, Array.from(w.cells).filter(c => c === 1).length];
  });
  check('Kərpic hissə-hissə dağılır', brick[1] < brick[0] && brick[0] - brick[1] <= 2, JSON.stringify(brick));
  await page.waitForTimeout(4000);
  check('Düşmənlər meydana çıxır', await page.evaluate(() => RTB.UI.game.tanks.filter(t => !t.isPlayer).length > 0));
  await shot(page, 'game-play');

  // Pauza
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(200);
  check('P ilə fasilə', await page.isVisible('#scr-pause.active') && await page.evaluate(() => RTB.UI.game.paused));
  await shot(page, 'game-pause');
  await page.click('[data-act="resume"]');
  check('Davam et', await page.evaluate(() => !RTB.UI.game.paused && RTB.UI.current === 'game'));

  // Bonuslar
  const bon = await page.evaluate(() => {
    const g = RTB.UI.game, p = g.players[0];
    const res = {};
    for (const type of RTB.C.BONUS_TYPES) {
      if (!p.tank) return { err: 'tank yoxdur' };
      g.bonus = { type, x: p.tank.x, y: p.tank.y, t: 0 };
      const lives = p.lives, w = p.weapon;
      g.update(1 / 60);
      res[type] = { taken: g.bonus === null, lives: p.lives - lives, weapon: p.weapon - w };
    }
    res.freeze = g.freezeT > 0; res.shield = p.tank.shield > 5; res.shovel = g.world.shovelT > 0;
    return res;
  });
  check('Bonuslar işləyir', bon.star && bon.star.weapon === 1 && bon.tank.lives === 1 && bon.freeze && bon.shield && bon.shovel, JSON.stringify(bon));

  // Bonus daşıyan düşmən vurulanda bonus yaranır
  const carrier = await page.evaluate(() => {
    const g = RTB.UI.game;
    g.bonus = null;
    g.makeEnemy('armor', 96, 96, true);
    const e = g.tanks[g.tanks.length - 1];
    g.hitEnemy(e, 0);
    const r = { bonus: !!g.bonus, hp: e.hp, alive: e.alive };
    g.hitEnemy(e, 0); g.hitEnemy(e, 0); g.hitEnemy(e, 0);
    r.dead = !e.alive;
    return r;
  });
  check('Yanıb-sönən tank bonus verir, zirehli 4 zərbəyə dözür', carrier.bonus && carrier.hp === 3 && carrier.alive && carrier.dead, JSON.stringify(carrier));

  // Səviyyəni bitir → nəticə ekranı → 2-ci səviyyə
  await page.evaluate(() => {
    const g = RTB.UI.game;
    g.queueIndex = g.queue.length; g.spawnAnims = g.spawnAnims.filter(a => a.kind !== 'enemy');
    g.tanks.forEach(t => { if (!t.isPlayer) t.alive = false; });
    g.killed = g.queue.length;
  });
  await page.waitForTimeout(3500);
  check('Nəticə (tally) ekranı', await page.evaluate(() => RTB.UI.game.state === 'tally'));
  await shot(page, 'game-tally');
  await page.waitForTimeout(4800);
  const lv2 = await page.evaluate(() => ({ n: RTB.UI.game.levelNum, score: RTB.UI.game.players[0].score, w: RTB.UI.game.players[0].weapon }));
  check('2-ci səviyyə açıldı, xal və silah saxlanıldı', lv2.n === 2 && lv2.score > 0 && lv2.w >= 1, JSON.stringify(lv2));

  // Game Over: baza məhv edilir
  await page.waitForTimeout(2500);
  await page.evaluate(() => RTB.UI.game.destroyBase());
  await page.waitForTimeout(1500);
  await shot(page, 'game-over-anim');
  await page.waitForTimeout(2600);
  check('Baza vurulanda Game Over', await page.isVisible('#scr-over.active'));
  await shot(page, 'game-over');
  check('Rekord saxlanıldı', await page.evaluate(() => RTB.Store.get('records', []).length > 0));
  await page.click('#scr-over [data-act="again"]');
  await page.waitForTimeout(300);
  check('Yenidən oyna', await page.evaluate(() => RTB.UI.current === 'game' && RTB.UI.game.levelNum === 1));
  await page.keyboard.press('Escape');
  await page.click('[data-act="quit"]');
  await page.click('#dialog-yes');
  check('Fasilədən əsas menyuya', await page.isVisible('#scr-menu.active'));

  // Oyunçunun ölməsi və canların azalması
  await page.click('[data-act="start"]');
  await page.waitForTimeout(3000);
  const death = await page.evaluate(() => {
    const g = RTB.UI.game, p = g.players[0];
    p.tank.shield = 0;
    const l = p.lives;
    g.destroyPlayer(p.tank);
    return [l, p.lives];
  });
  check('Tank məhv olanda can azalır', death[1] === death[0] - 1, JSON.stringify(death));
  await page.keyboard.press('Escape');
  await page.click('[data-act="quit"]');
  await page.click('#dialog-yes');

  console.log('2 oyunçu');
  await page.click('[data-act="mode2"]');
  await page.click('[data-act="start"]');
  await page.waitForTimeout(3000);
  const two = await page.evaluate(() => RTB.UI.game.players.map(p => p.tank && [p.tank.x, p.tank.y]));
  await page.keyboard.down('ArrowUp'); await page.keyboard.down('KeyD'); await page.waitForTimeout(500);
  await page.keyboard.up('ArrowUp'); await page.keyboard.up('KeyD');
  const two2 = await page.evaluate(() => RTB.UI.game.players.map(p => p.tank && [p.tank.x, p.tank.y]));
  check('İki oyunçu ayrıca idarə olunur', two[0] && two[1] && two2[0][0] !== two[0][0] && two2[1][1] < two[1][1], JSON.stringify([two, two2]));
  await shot(page, 'game-2p');
  await page.keyboard.press('Escape');
  await page.click('[data-act="quit"]');
  await page.click('#dialog-yes');
  await page.click('[data-act="mode1"]');

  console.log('Redaktor');
  await page.click('[data-act="editor"]');
  await page.waitForTimeout(200);
  const box = await page.locator('#ed-canvas').boundingBox();
  const cell = box.width / 13;
  await page.click('[data-tool="@"]');
  await page.mouse.move(box.x + cell * 2.5, box.y + cell * 5.5);
  await page.mouse.down();
  await page.mouse.move(box.x + cell * 10.5, box.y + cell * 5.5, { steps: 12 });
  await page.mouse.up();
  await page.click('[data-tool="~"]');
  await page.mouse.click(box.x + cell * 6.5, box.y + cell * 8.5);
  await page.click('[data-tool="spawn"]');
  await page.mouse.click(box.x + cell * 6.5, box.y + cell * 0.5); // orta çıxışı sil
  await page.fill('#ed-name', 'TEST XƏRİTƏ');
  const ed = await page.evaluate(() => ({ row: RTB.Editor.data.tiles[5].join(''), w: RTB.Editor.data.tiles[8][6], sp: RTB.Editor.data.spawns.length }));
  check('Siçanla çəkmə işləyir', ed.row === '..@@@@@@@@@..' && ed.w === '~' && ed.sp === 2, JSON.stringify(ed));
  await page.click('[data-ed="save"]');
  check('Səviyyə localStorage-da saxlandı', await page.evaluate(() => RTB.Levels.Custom.list().length === 1 && RTB.Levels.Custom.list()[0].name === 'TEST XƏRİTƏ'));
  await page.click('[data-ed="preview"]');
  await page.waitForTimeout(300);
  await shot(page, 'editor-preview');
  check('Önizləmə açılır', await page.isVisible('#ed-preview'));
  await page.click('[data-ed="preview-close"]');
  await shot(page, 'editor');
  await page.click('[data-ed="list"]');
  check('Saxlanılanlar siyahısı', await page.locator('#ed-list-items .item').count() === 1);
  await page.click('#ed-list-items [data-a="play"]');
  await page.waitForTimeout(3000);
  const cust = await page.evaluate(() => { const g = RTB.UI.game; return { custom: !!g.custom, row: Array.from(g.world.cells.slice(26 * 10, 26 * 11)).join('') }; });
  check('Fərdi səviyyə oynanılır', cust.custom && cust.row.includes('2222'), JSON.stringify(cust));
  await shot(page, 'game-custom');
  await page.evaluate(() => { const g = RTB.UI.game; g.queueIndex = 20; g.killed = 20; g.spawnAnims = []; g.tanks.forEach(t => { if (!t.isPlayer) t.alive = false; }); });
  await page.waitForTimeout(7500);
  check('Fərdi səviyyə qələbəsi', await page.isVisible('#scr-over.active') && (await page.textContent('#over-title')) === 'QƏLƏBƏ!');
  await page.click('#over-editor');
  await page.click('[data-ed="list"]');
  await page.click('#ed-list-items [data-a="del"]');
  await page.click('#dialog-yes');
  check('Səviyyə silinir', await page.evaluate(() => RTB.Levels.Custom.list().length === 0));
  await page.click('[data-ed="list-close"]');
  await page.click('[data-ed="back"]');

  console.log('Parametrlər');
  await page.click('[data-act="settings"]');
  await page.click('[data-set="difficulty"]');
  await page.click('[data-set="sound"]');
  const set = await page.evaluate(() => JSON.parse(localStorage.getItem('rtb_settings')));
  check('Parametrlər saxlanılır', set.difficulty === 'hard' && set.sound === false, JSON.stringify(set));
  await page.click('[data-set="sound"]');
  await page.click('[data-set="difficulty"]'); await page.click('[data-set="difficulty"]');
  await page.keyboard.press('Escape');
  await page.click('[data-act="records"]');
  await shot(page, 'records');
  check('Rekord cədvəli', await page.locator('#records-table tr').count() >= 2);
  await page.keyboard.press('Escape');
  await page.click('[data-act="levels"]');
  check('Səviyyə seçimi (5+)', await page.locator('#level-grid .btn').count() >= 5);
  await page.click('#level-grid .btn:nth-child(5)');
  await page.waitForTimeout(500);
  check('5-ci səviyyədən başlamaq', await page.evaluate(() => RTB.UI.game.levelNum === 5));
  await page.waitForTimeout(2000);
  await shot(page, 'level5');

  // Uzun AI testi: 20 saniyə oyun, qalxanlı oyunçu, xəta olmamalıdır
  console.log('AI stres testi');
  await page.evaluate(() => { const g = RTB.UI.game; g.players[0].lives = 99; });
  const t0 = Date.now();
  const stats = await page.evaluate(async () => {
    const g = RTB.UI.game;
    let baseHits = 0;
    g.destroyBase = () => { baseHits++; };   // test üçün baza ölməz
    let maxB = 0, stuckFrames = 0, moved = 0;
    const last = new Map();
    for (let i = 0; i < 60 * 90; i++) {
      if (g.players[0].tank) g.players[0].tank.shield = 1;
      g.update(1 / 60);
      maxB = Math.max(maxB, g.bullets.length);
      for (const t of g.tanks) {
        if (t.isPlayer || g.freezeT > 0) continue;
        const l = last.get(t.id);
        if (l && l[0] === t.x && l[1] === t.y) stuckFrames++; else moved++;
        last.set(t.id, [t.x, t.y]);
        // tanklar bir-birinin içinə girməməlidir
      }
    }
    let overlaps = 0;
    for (const a of g.tanks) for (const b of g.tanks) if (a !== b && RTB.overlap(a.x, a.y, 16, 16, b.x, b.y, 16, 16)) overlaps++;
    return { killed: g.killed, baseHits, maxB, stuckRatio: stuckFrames / (stuckFrames + moved), overlaps, base: g.world.base.alive, state: g.state };
  });
  check('AI 90 saniyə simulyasiya xətasız', true, JSON.stringify(stats) + ' (' + (Date.now() - t0) + 'ms)');
  check('Düşmənlər ilişib qalmır (hərəkət nisbəti)', stats.stuckRatio < 0.5, stats.stuckRatio.toFixed(2));
  check('Tanklar üst-üstə düşmür', stats.overlaps === 0);
  await page.close();

  // ---------- Mobil (landscape, sensor) ----------
  console.log('Mobil');
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const m = await ctx.newPage();
  watch(m);
  await m.goto(URL);
  await m.waitForFunction(() => window.RTB && RTB.ready);
  await shot(m, 'mobile-menu');
  await m.tap('[data-act="start"]');
  await m.waitForTimeout(3000);
  check('Sensor düymələr görünür', await m.isVisible('#dpad') && await m.isVisible('#tfire'));
  // Multi-touch: eyni anda hərəkət və atəş (CDP ilə iki barmaq)
  const cdp = await ctx.newCDPSession(m);
  const dp = await m.locator('#dpad .up').boundingBox();
  const fb = await m.locator('#tfire').boundingBox();
  const y0 = await m.evaluate(() => RTB.UI.game.players[0].tank.y);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: dp.x + dp.width / 2, y: dp.y + dp.height / 2, id: 1 }, { x: fb.x + fb.width / 2, y: fb.y + fb.height / 2, id: 2 }] });
  await m.waitForTimeout(500);
  const mt = await m.evaluate(() => ({ y: RTB.UI.game.players[0].tank.y, c: RTB.Input.get(0), b: RTB.UI.game.bullets.length }));
  await shot(m, 'mobile-game');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check('Multi-touch: hərəkət + atəş eyni anda', mt.c.dir === 0 && mt.c.fire && mt.y < y0, JSON.stringify(mt) + ' y0=' + y0);
  await m.waitForTimeout(100);
  check('Toxunuş buraxılanda dayanır', await m.evaluate(() => RTB.Input.get(0).dir === -1 && !RTB.Input.get(0).fire));
  await m.tap('#tpause');
  await m.waitForTimeout(200);
  check('Sensor pauza düyməsi', await m.isVisible('#scr-pause.active'));
  await m.tap('[data-act="resume"]');
  const cv = await m.locator('#game').boundingBox();
  check('Canvas ekrana sığır', cv.height <= 390 && cv.width <= 844, JSON.stringify(cv));
  await m.tap('[data-act="mute"]').catch(() => {});
  await ctx.close();

  await browser.close();
  console.log('\nKonsol xətaları: ' + (errors.length ? '\n' + errors.join('\n') : 'yoxdur'));
  if (errors.length) failed++;
  console.log(failed ? '\nNƏTİCƏ: ' + failed + ' YOXLAMA UĞURSUZ' : '\nNƏTİCƏ: BÜTÜN YOXLAMALAR UĞURLU');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
