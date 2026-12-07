/* Orb Temple - core gameplay: chains, shots, matching, combos, power-ups, modes */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const { W, H, CX, CY, BALL_D: D, BALL_R: R } = OT;
  const tmp = { x: 0, y: 0, a: 0 };
  const MOUTH = 44;           // distance from frog centre to the orb in its mouth
  const SHOT_SPEED = 1250;
  const POWERS = ['bomb', 'slow', 'reverse', 'aim'];
  let ballId = 1;

  const eff = (b) => D * b.grow;
  const touching = (a, b) => b.s - a.s <= (eff(a) + eff(b)) / 2 + 1.2;

  class Game {
    constructor(host) {
      this.host = host;          // UI/host callbacks
      this.state = 'idle';
      this.particles = [];
      this.texts = [];
      this.shots = [];
      this.chains = [];
      this.paused = false;
      this.aimAngle = -Math.PI / 2;
      this.time = 0;
    }

    // ------------------------------------------------------------------ setup
    /**
     * cfg: { mode, levelIndex, stage, demo }
     */
    start(cfg) {
      this.cfg = cfg;
      this.mode = cfg.mode;
      this.demo = !!cfg.demo;
      let L, track, total, speed, colors, cluster, power, theme;
      if (this.mode === 'classic' || this.demo) {
        L = OT.LEVELS[cfg.levelIndex || 0];
        track = OT.levelTrack(L.id - 1);
        total = L.count; speed = L.speed; colors = L.colors; cluster = L.cluster; power = L.power; theme = L.theme;
      } else if (this.mode === 'arcade') {
        const st = cfg.stage || 1;
        const fam = OT.TRACK_FAMILIES[(st * 3 + 1) % OT.TRACK_FAMILIES.length];
        track = OT.getTrack(fam, 50000 + st * 104729);
        total = Math.min(150, 45 + st * 8); speed = Math.min(70, 26 + st * 3.2);
        colors = Math.min(7, 4 + Math.floor((st - 1) / 2)); cluster = Math.max(0.25, 0.45 - st * 0.02);
        power = 0.1; theme = (st - 1) % 5;
      } else if (this.mode === 'time') {
        const fam = OT.TRACK_FAMILIES[Math.floor(Math.random() * OT.TRACK_FAMILIES.length)];
        track = OT.getTrack(fam, 70000 + Math.floor(Math.random() * 40) * 7);
        total = Infinity; speed = 30; colors = 5; cluster = 0.4; power = 0.06; theme = Math.floor(Math.random() * 5);
      } else { // endless
        const fam = ['spiral', 'square', 'flower', 'rows'][Math.floor(Math.random() * 4)];
        track = OT.getTrack(fam, 90000 + Math.floor(Math.random() * 40) * 13);
        total = Infinity; speed = 24; colors = 4; cluster = 0.42; power = 0.05; theme = Math.floor(Math.random() * 5);
      }
      this.level = L || null;
      this.track = track;
      this.paths = track.paths;
      this.theme = theme;
      this.baseSpeed = speed;
      this.speedMul = 1;
      this.numColors = colors;
      this.cluster = cluster;
      this.powerChance = power;
      this.totalBalls = total;
      const per = this.paths.length;
      this.chains = this.paths.map((p, i) => ({
        path: p, balls: [], toSpawn: total === Infinity ? Infinity : Math.ceil(total / per) - (i && total % per ? 1 : 0),
        rushing: true, lastColor: -1, run: 0, idx: i,
      }));
      this.initialBalls = this.chains.reduce((a, c) => a + c.toSpawn, 0);
      this.destroyedThisLevel = 0;
      this.shots = []; this.particles = []; this.texts = []; this.pending = [];
      this.effects = { slow: 0, reverse: 0, aim: 0 };
      this.combo = 0; this.streak = 0; this.levelScore = 0;
      if (!cfg.keepScore) this.score = 0;
      if (cfg.lives != null) this.lives = cfg.lives;
      else if (this.lives == null || !cfg.keepScore) this.lives = (this.mode === 'classic' || this.mode === 'arcade') ? 3 : 1;
      this.nextLifeAt = this.nextLifeAt && cfg.keepScore ? this.nextLifeAt : 10000;
      this.elapsed = 0;
      this.timeLeft = this.mode === 'time' ? 120 : 0;
      this.cooldown = 0;
      this.recoil = 0;
      this.shake = 0;
      this.dangerT = 0;
      this.warnTimer = 0;
      this.loseT = 0;
      this.state = 'play';
      this.paused = false;
      this.cur = this.randomColor();
      this.next = this.randomColor();
      this.introT = 0;
      this.stats = { shots: 0, hits: 0, destroyed: 0, bestCombo: 0, bestStreak: 0 };
      this.demoShotT = 1.5;
    }

    // ------------------------------------------------------------------ colours
    presentColors() {
      const set = new Set();
      for (const c of this.chains) for (const b of c.balls) set.add(b.color);
      return set;
    }
    randomColor() {
      const set = this.presentColors();
      const arr = set.size ? Array.from(set) : null;
      if (arr) return arr[Math.floor(Math.random() * arr.length)];
      return Math.floor(Math.random() * this.numColors);
    }
    spawnColor(chain) {
      let c;
      if (chain.lastColor >= 0 && chain.run < 3 && Math.random() < this.cluster) c = chain.lastColor;
      else {
        do { c = Math.floor(Math.random() * this.numColors); } while (c === chain.lastColor && this.numColors > 1 && Math.random() < 0.6);
      }
      chain.run = c === chain.lastColor ? chain.run + 1 : 1;
      chain.lastColor = c;
      return c;
    }

    // ------------------------------------------------------------------ input
    aimAt(wx, wy) { this.aimAngle = Math.atan2(wy - CY, wx - CX); }
    fire() {
      if (this.state !== 'play' || this.paused || this.cooldown > 0) return false;
      const a = this.aimAngle;
      const sp = SHOT_SPEED * (this.effects.aim > 0 ? 1.7 : 1);
      this.shots.push({ x: CX + Math.cos(a) * MOUTH, y: CY + Math.sin(a) * MOUTH, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color: this.cur });
      this.cur = this.next;
      this.next = this.randomColor();
      this.cooldown = 0.16;
      this.recoil = 1;
      this.stats.shots++;
      OT.Audio.sfx('shoot');
      return true;
    }
    swap() {
      if (this.state !== 'play' || this.paused) return;
      const t = this.cur; this.cur = this.next; this.next = t;
      this.swapAnim = 1;
      OT.Audio.sfx('swap');
    }

    // ------------------------------------------------------------------ update
    update(dt) {
      if (this.paused || this.state === 'idle') return;
      this.time += dt;
      this.updateFx(dt);
      if (this.state === 'play') {
        this.elapsed += dt;
        if (!this.demo) this.introT += dt;
        for (const k in this.effects) if (this.effects[k] > 0) this.effects[k] = Math.max(0, this.effects[k] - dt);
        this.cooldown = Math.max(0, this.cooldown - dt);
        this.recoil = Math.max(0, this.recoil - dt * 6);
        if (this.swapAnim) this.swapAnim = Math.max(0, this.swapAnim - dt * 5);

        if (this.mode === 'endless') {
          this.speedMul = Math.min(2.6, 1 + this.elapsed / 100);
          this.numColors = Math.min(7, 4 + Math.floor(this.elapsed / 50));
        }
        if (this.mode === 'time') {
          this.speedMul = Math.min(1.9, 1 + this.elapsed / 150);
          this.timeLeft -= dt;
          if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish('timeup'); return; }
        }
        this.updateShots(dt);
        for (const c of this.chains) this.updateChain(c, dt);
        this.processPending();

        // shooter colours must exist in the chain
        const present = this.presentColors();
        if (present.size) {
          if (!present.has(this.cur)) this.cur = this.randomColor();
          if (!present.has(this.next)) this.next = this.randomColor();
        }
        // danger / lose
        let worst = 0;
        for (const c of this.chains) {
          const n = c.balls.length;
          if (n) worst = Math.max(worst, c.balls[n - 1].s / c.path.len);
          if (n && c.balls[n - 1].s >= c.path.len) {
            if (this.demo) { c.balls.length = 0; c.rushing = true; continue; }
            this.startLose(); return;
          }
        }
        this.danger = worst;
        if (worst > 0.82 && !this.demo) {
          this.warnTimer -= dt;
          if (this.warnTimer <= 0) { OT.Audio.sfx('warn'); this.warnTimer = 1.1 - (worst - 0.82) * 3; }
        }
        // win
        if (this.totalBalls !== Infinity && !this.demo) {
          let left = this.shots.length;
          for (const c of this.chains) left += c.balls.length + c.toSpawn;
          if (left === 0) this.win();
        }
        if (this.demo) this.demoAI(dt);
      } else if (this.state === 'losing') {
        this.loseT += dt;
        for (const c of this.chains) {
          for (const b of c.balls) b.s += (700 + this.loseT * 2200) * dt;
          c.balls = c.balls.filter((b) => b.s < c.path.len);
        }
        this.shots.length = 0;
        if (this.loseT > 0.4 && this.chains.every((c) => c.balls.length === 0)) this.afterLose();
      } else if (this.state === 'won') {
        this.wonT += dt;
        if (this.wonT > 1.4 && !this.wonShown) { this.wonShown = true; this.host.onWin(this.result); }
      }
    }

    demoAI(dt) {
      this.demoShotT -= dt;
      if (this.demoShotT > 0) return;
      this.demoShotT = 0.9 + Math.random() * 0.6;
      // aim at a visible ball with the same colour
      const cands = [];
      for (const c of this.chains) for (const b of c.balls) if (b.color === this.cur && b.s > 40 && b.grow >= 1) cands.push(b);
      if (!cands.length) { this.swap(); return; }
      const b = cands[Math.floor(Math.random() * cands.length)];
      this.aimAngle = Math.atan2(b.y - CY, b.x - CX);
      this.fire();
    }

    newBall(color, s, chain) {
      const b = { id: ballId++, color, s, grow: 1, pull: 0, comboLevel: 0, chain, power: null, powerT: 0, x: 0, y: 0, a: 0, ix: 0, iy: 0, fromShot: false };
      if (this.powerChance && Math.random() < this.powerChance) { b.power = POWERS[Math.floor(Math.random() * POWERS.length)]; b.powerT = 16; }
      return b;
    }

    updateChain(c, dt) {
      const balls = c.balls, path = c.path;
      // spawn new balls at the gate
      let guard = 0;
      while (c.toSpawn > 0 && (balls.length === 0 || balls[0].s >= D) && guard++ < 4) {
        const s = balls.length === 0 ? 0 : (balls[0].s < 2 * D ? balls[0].s - D : 0);
        balls.unshift(this.newBall(this.spawnColor(c), s, c));
        c.toSpawn--;
      }
      const n = balls.length;
      if (!n) return;
      // growth of inserted balls
      for (const b of balls) {
        if (b.grow < 1) {
          b.grow = Math.min(1, b.grow + dt / 0.13);
          if (b.grow >= 1) this.pending.push({ ball: b, combo: 1, shot: true });
        }
        if (b.power) { b.powerT -= dt; if (b.powerT <= 0) b.power = null; }
      }
      // speed of the pushing (rear) segment
      const head = balls[n - 1];
      const frac = head.s / path.len;
      let v = this.baseSpeed * this.speedMul;
      if (c.rushing) {
        v = this.demo ? 140 : 380;
        if (frac >= (this.level ? this.level.rush : 0.28) || (c.toSpawn === 0 && !this.demo)) c.rushing = false;
      } else {
        if (this.effects.slow > 0) v *= 0.35;
        if (frac > 0.88) v *= 0.6;
        if (this.effects.reverse > 0) v = -Math.max(70, this.baseSpeed * 2);
      }
      // segments (record first ball of each segment)
      const firsts = [];
      let k = 0;
      while (k + 1 < n && touching(balls[k], balls[k + 1])) k++;
      for (let j = 0; j <= k; j++) {
        balls[j].s += v * dt;
        if (j > 0) { balls[j].pull = 0; balls[j].comboLevel = 0; }
      }
      balls[0].pull = 0;
      let start = k + 1;
      while (start < n) {
        let end = start;
        while (end + 1 < n && touching(balls[end], balls[end + 1])) end++;
        const first = balls[start], prev = balls[start - 1];
        for (let j = start + 1; j <= end; j++) { balls[j].pull = 0; balls[j].comboLevel = 0; }
        if (first.color === prev.color && first.grow >= 1 && prev.grow >= 1) {
          first.pull = Math.min(first.pull + 1500 * dt, 650);
          for (let j = start; j <= end; j++) balls[j].s -= first.pull * dt;
        } else first.pull = 0;
        firsts.push(first);
        start = end + 1;
      }
      // resolve overlaps (push forward)
      for (let j = 1; j < n; j++) {
        const a = balls[j - 1], b = balls[j];
        const req = (eff(a) + eff(b)) / 2;
        if (b.s < a.s + req) b.s = a.s + req;
      }
      // joins
      for (const f of firsts) {
        const i = balls.indexOf(f);
        if (i > 0 && touching(balls[i - 1], f)) {
          const pulled = f.pull > 0;
          this.pending.push({ ball: f, combo: pulled ? Math.max(1, f.comboLevel) : 1, join: true });
          if (pulled) OT.Audio.sfx('insert');
          f.pull = 0; f.comboLevel = 0;
        }
      }
      // positions
      for (const b of balls) {
        path.at(b.s, tmp);
        b.px = tmp.x; b.py = tmp.y; b.a = tmp.a;
        if (b.grow < 1) {
          const t = OT.easeOutCubic(b.grow);
          b.x = b.ix + (tmp.x - b.ix) * t; b.y = b.iy + (tmp.y - b.iy) * t;
        } else { b.x = tmp.x; b.y = tmp.y; }
      }
    }

    updateShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const sh = this.shots[i];
        const dist = Math.hypot(sh.vx, sh.vy) * dt;
        const steps = Math.max(1, Math.ceil(dist / 8));
        let hit = null;
        for (let st = 0; st < steps && !hit; st++) {
          sh.x += sh.vx * dt / steps; sh.y += sh.vy * dt / steps;
          let best = (D * 0.9) * (D * 0.9);
          for (const c of this.chains) {
            for (let bi = 0; bi < c.balls.length; bi++) {
              const b = c.balls[bi];
              if (b.s < R * 0.5 || b.s > c.path.len) continue;
              const dx = sh.x - b.px, dy = sh.y - b.py, d2 = dx * dx + dy * dy;
              if (d2 < best) { best = d2; hit = { c, bi }; }
            }
          }
        }
        if (hit) { this.shots.splice(i, 1); this.insertShot(sh, hit.c, hit.bi); continue; }
        if (sh.x < -60 || sh.x > W + 60 || sh.y < -60 || sh.y > H + 60) {
          this.shots.splice(i, 1);
          if (!this.demo) this.streak = 0;
        }
      }
    }

    insertShot(sh, c, bi) {
      const balls = c.balls, b = balls[bi];
      c.path.at(b.s, tmp);
      const forward = (sh.x - tmp.x) * Math.cos(tmp.a) + (sh.y - tmp.y) * Math.sin(tmp.a) > 0;
      const ins = forward ? bi + 1 : bi;
      const prev = balls[ins - 1], next = balls[ins];
      let s;
      if (prev && next && touching(prev, next)) s = (prev.s + next.s) / 2;
      else if (forward) s = b.s + D / 2;
      else s = b.s - D / 2;
      const nb = this.newBall(sh.color, s, c);
      nb.power = null;
      nb.grow = 0; nb.ix = sh.x; nb.iy = sh.y; nb.x = sh.x; nb.y = sh.y; nb.px = sh.x; nb.py = sh.y;
      nb.fromShot = true;
      balls.splice(ins, 0, nb);
      this.stats.hits++;
      OT.Audio.sfx('insert');
    }

    processPending() {
      let guard = 0;
      while (this.pending.length && guard++ < 100) {
        const p = this.pending.shift();
        const ball = p.ball, c = ball.chain;
        const balls = c.balls;
        const idx = balls.indexOf(ball);
        if (idx < 0) continue;
        let a = idx, b = idx;
        const col = ball.color;
        while (a > 0 && balls[a - 1].color === col && balls[a - 1].grow >= 1 && touching(balls[a - 1], balls[a])) a--;
        while (b < balls.length - 1 && balls[b + 1].color === col && balls[b + 1].grow >= 1 && touching(balls[b], balls[b + 1])) b++;
        const count = b - a + 1;
        if (count >= 3) {
          if (p.shot) { this.streak++; this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak); }
          this.removeRun(c, a, b, p.join ? p.combo : 1, !!p.shot);
        } else if (p.shot && ball.fromShot) {
          this.streak = 0;
        }
        ball.fromShot = false;
      }
    }

    addScore(pts) {
      if (this.demo) return;
      this.score += pts; this.levelScore += pts;
      if ((this.mode === 'classic' || this.mode === 'arcade') && this.score >= this.nextLifeAt) {
        this.nextLifeAt += 10000;
        this.lives++;
        this.floatText(CX, CY - 90, OT.t('extraLife'), '#7dff8a', 34);
        OT.Audio.sfx('life');
      }
    }

    removeRun(c, a, b, combo, byShot) {
      const balls = c.balls;
      const removed = balls.splice(a, b - a + 1);
      let mx = 0, my = 0;
      for (const r of removed) { this.burst(r.x, r.y, r.color, 10); mx += r.x; my += r.y; }
      mx /= removed.length; my /= removed.length;
      const n = removed.length;
      let pts = n * 10 * combo + (n > 3 ? (n - 3) * 20 : 0) + (combo > 1 ? combo * 50 : 0);
      if (byShot && this.streak >= 3) pts += this.streak * 10;
      this.addScore(pts);
      this.destroyedThisLevel += n;
      this.stats.destroyed += n;
      this.stats.bestCombo = Math.max(this.stats.bestCombo, combo);
      this.floatText(mx, my - 10, '+' + pts, OT.COLORS[removed[0].color].light, 26);
      if (combo >= 2) {
        this.floatText(mx, my - 44, OT.t('combo') + ' x' + combo, '#ffe066', 30 + Math.min(combo, 6) * 3);
        if (this.mode === 'time') { this.timeLeft += 2; this.floatText(mx, my + 26, '+2s', '#9ff', 24); }
      } else if (byShot && this.streak >= 3 && this.streak % 3 === 0) {
        this.floatText(mx, my - 44, OT.t('streak') + ' ' + this.streak, '#8af', 28);
      }
      if (this.mode === 'time' && n >= 5) this.timeLeft += 1;
      OT.Audio.sfx('match', combo);
      this.host.vibrate(combo > 1 ? 40 : 18);
      // power-ups
      for (const r of removed) if (r.power) this.activatePower(r.power, r.x, r.y, combo);
      // set up chain reaction across the gap
      const left = c.balls[a - 1], right = c.balls[a];
      if (left && right && left.color === right.color) right.comboLevel = combo + 1;
    }

    activatePower(kind, x, y, combo) {
      if (this.demo) return;
      OT.Audio.sfx(kind === 'bomb' ? 'bomb' : 'power');
      this.floatText(x, y - 70, OT.t(kind), '#fff', 30);
      if (kind === 'bomb') {
        this.shake = 0.5;
        this.ring(x, y, 110, '#ffb040');
        let cnt = 0;
        for (const c of this.chains) {
          for (let i = c.balls.length - 1; i >= 0; i--) {
            const b = c.balls[i];
            if (Math.hypot(b.x - x, b.y - y) < 110 && b.s > 0) {
              c.balls.splice(i, 1); cnt++;
              this.burst(b.x, b.y, b.color, 8);
            }
          }
          for (let i = 1; i < c.balls.length; i++) {
            const l = c.balls[i - 1], r = c.balls[i];
            if (!touching(l, r) && l.color === r.color) r.comboLevel = combo + 1;
          }
        }
        this.destroyedThisLevel += cnt; this.stats.destroyed += cnt;
        this.addScore(cnt * 10);
        this.host.vibrate(120);
      } else {
        this.effects[kind] = kind === 'aim' ? 10 : kind === 'slow' ? 7 : 2.5;
        this.ring(x, y, 80, kind === 'slow' ? '#9fe7ff' : kind === 'reverse' ? '#fff' : '#ff6060');
      }
    }

    startLose() {
      this.state = 'losing';
      this.loseT = 0;
      OT.Audio.sfx('lose');
      this.host.vibrate(300);
    }
    afterLose() {
      if (this.state !== 'losing') return;
      this.lives--;
      this.state = 'over';
      if ((this.mode === 'classic' || this.mode === 'arcade') && this.lives > 0) this.host.onLifeLost(this.lives);
      else this.finish('dead');
    }
    finish(reason) {
      this.state = 'over';
      this.result = { reason, score: this.score, levelScore: this.levelScore, elapsed: this.elapsed, stats: this.stats, mode: this.mode };
      this.host.onGameOver(this.result);
    }
    win() {
      this.state = 'won';
      this.wonT = 0; this.wonShown = false;
      // time bonus: finishing faster than the par time
      let bonus = 0;
      if (this.mode === 'classic' || this.mode === 'arcade') {
        const par = this.initialBalls * 1.5 + 20;
        if (this.elapsed < par) bonus = Math.round((par - this.elapsed) * 5 / 10) * 10;
      }
      this.addScore(bonus);
      let stars = 1;
      const tgt = this.starTargets();
      if (this.levelScore >= tgt[0]) stars = 2;
      if (this.levelScore >= tgt[1]) stars = 3;
      this.result = { reason: 'win', score: this.score, levelScore: this.levelScore, bonus, stars, elapsed: this.elapsed, stats: this.stats, mode: this.mode };
      OT.Audio.sfx('win');
      this.host.vibrate(80);
      for (const p of this.paths) for (let i = 0; i < 4; i++) this.ring(p.xs[p.len], p.ys[p.len], 40 + i * 30, '#ffd24a');
      for (let i = 0; i < 60; i++) this.burst(CX + (Math.random() - 0.5) * 600, CY + (Math.random() - 0.5) * 400, Math.floor(Math.random() * 7), 2);
    }
    starTargets() {
      const n = this.initialBalls === Infinity ? 100 : this.initialBalls;
      return [Math.round(n * 16 / 10) * 10, Math.round(n * 26 / 10) * 10];
    }

    // ------------------------------------------------------------------ effects
    burst(x, y, color, n) {
      const col = OT.COLORS[color] || OT.COLORS[0];
      for (let i = 0; i < n; i++) {
        if (this.particles.length > 700) break;
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 260;
        this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, t: 0, size: 3 + Math.random() * 5, color: i % 3 ? col.base : col.light, type: 0 });
      }
      if (this.particles.length < 700) this.particles.push({ x, y, vx: 0, vy: 0, life: 0.3, t: 0, size: R * 1.6, color: col.light, type: 1 });
    }
    ring(x, y, r, color) { this.particles.push({ x, y, vx: 0, vy: 0, life: 0.6, t: 0, size: r, color, type: 2 }); }
    floatText(x, y, text, color, size) { this.texts.push({ x, y, text, color, size, t: 0, life: 1.3 }); }
    updateFx(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.t += dt;
        if (p.t >= p.life) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.t += dt; t.y -= 40 * dt;
        if (t.t >= t.life) this.texts.splice(i, 1);
      }
      this.shake = Math.max(0, this.shake - dt);
    }

    remainingFraction() {
      if (this.totalBalls === Infinity) return 1;
      let left = 0;
      for (const c of this.chains) left += c.balls.length + c.toSpawn;
      return Math.min(1, left / Math.max(1, this.initialBalls));
    }

    /** Ray-march the aim line until it would hit a ball (for the aim power-up). */
    aimHit() {
      const ca = Math.cos(this.aimAngle), sa = Math.sin(this.aimAngle);
      let x = CX + ca * MOUTH, y = CY + sa * MOUTH;
      for (let d = 0; d < 1600; d += 8) {
        x += ca * 8; y += sa * 8;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break;
        for (const c of this.chains) for (const b of c.balls) {
          if (b.s < R * 0.5) continue;
          const dx = x - b.px, dy = y - b.py;
          if (dx * dx + dy * dy < (D * 0.9) * (D * 0.9)) return { x, y };
        }
      }
      return { x, y };
    }
  }
  OT.Game = Game;
  OT.MOUTH = MOUTH;
})();
