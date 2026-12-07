// Headless gameplay simulation: a bot plays levels/modes via the game API and checks chain invariants.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '../web/index.html'));
  await page.waitForTimeout(500);
  const cases = JSON.parse(process.argv[2] || '[]');
  const res = await page.evaluate(async (cases) => {
    const out = [];
    const D = OT.BALL_D;
    for (const cs of cases) {
      const events = { win: 0, over: 0, life: 0 };
      const g = new OT.Game({ onWin: () => events.win++, onGameOver: (r) => { events.over++; events.reason = r.reason; }, onLifeLost: () => events.life++, vibrate() {} });
      g.start(cs);
      let t = 0, shotT = 0, viol = null, maxCombo = 0;
      const dt = 1 / 60;
      while (t < cs.maxT && g.state !== 'over' && !(g.state === 'won' && g.wonShown)) {
        g.update(dt); t += dt; shotT -= dt;
        if (g.state === 'play' && shotT <= 0) {
          shotT = cs.rate;
          // bot: prefer a visible ball of current colour whose neighbour also matches
          let best = null, bestScore = -1;
          for (const c of g.chains) for (let i = 0; i < c.balls.length; i++) {
            const b = c.balls[i];
            if (b.s < 30 || b.grow < 1) continue;
            let sc = 0;
            if (b.color === g.cur) sc += 1; else continue;
            if (c.balls[i + 1] && c.balls[i + 1].color === g.cur) sc += 2;
            if (c.balls[i - 1] && c.balls[i - 1].color === g.cur) sc += 2;
            sc += b.s / c.path.len; // prefer balls closer to the pit
            if (sc > bestScore) { bestScore = sc; best = b; }
          }
          // line of sight: the first ball hit along the ray must have the shot colour
          const firstHit = (b) => {
            const a = Math.atan2(b.y - OT.CY, b.x - OT.CX), ca = Math.cos(a), sa = Math.sin(a);
            for (let d = OT.MOUTH; d < 1500; d += 6) {
              const x = OT.CX + ca * d, y = OT.CY + sa * d;
              for (const c of g.chains) for (const o of c.balls) {
                if (o.s < OT.BALL_R * 0.5) continue;
                const dx = x - o.px, dy = y - o.py;
                if (dx * dx + dy * dy < (D * 0.9) ** 2) return o;
              }
            }
            return null;
          };
          if (cs.los) {
            const cands = [];
            for (const c of g.chains) for (let i = 0; i < c.balls.length; i++) {
              const b = c.balls[i];
              if (b.s < 30 || b.grow < 1 || b.color !== g.cur) continue;
              let sc = (c.balls[i + 1] && c.balls[i + 1].color === g.cur ? 2 : 0) + (c.balls[i - 1] && c.balls[i - 1].color === g.cur ? 2 : 0) + b.s / c.path.len * 2;
              cands.push([sc, b]);
            }
            cands.sort((x, y) => y[0] - x[0]);
            best = null;
            for (const [, b] of cands.slice(0, 12)) { const h = firstHit(b); if (h && h.color === g.cur) { best = h; break; } }
          }
          if (!best) { g.swap(); }
          else { g.aimAngle = Math.atan2(best.y - OT.CY, best.x - OT.CX); g.fire(); }
        }
        // invariants
        for (const c of g.chains) for (let i = 1; i < c.balls.length; i++) {
          const a = c.balls[i - 1], b = c.balls[i];
          const req = (D * a.grow + D * b.grow) / 2;
          if (b.s < a.s + req - 0.01 && !viol) viol = 'overlap t=' + t.toFixed(2) + ' i=' + i + ' ' + (b.s - a.s).toFixed(2) + '<' + req.toFixed(2);
          if (!isFinite(b.s) && !viol) viol = 'nan';
        }
        maxCombo = Math.max(maxCombo, g.stats.bestCombo);
      }
      out.push({ cs: cs.mode + ':' + (cs.levelIndex ?? cs.stage ?? ''), t: +t.toFixed(1), state: g.state, events, score: g.score, levelScore: g.levelScore, stars: g.result && g.result.stars,
        destroyed: g.stats.destroyed, shots: g.stats.shots, bestCombo: g.stats.bestCombo, bestStreak: g.stats.bestStreak, viol, targets: g.starTargets() });
    }
    return out;
  }, cases);
  for (const r of res) console.log(JSON.stringify(r));
  console.log('ERRORS', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})();
