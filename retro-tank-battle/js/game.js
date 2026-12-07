/*
 * Retro Tank Battle — oyun məntiqi: tanklar, güllələr, süni intellekt, bonuslar, səviyyələr.
 * Fizika sabit addımla (1/60 san) yenilənir, render ayrıca (render.js).
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C, World = RTB.World;
  const DX = C.DX, DY = C.DY;
  const rand = RTB.rand, overlap = RTB.overlap;

  let uid = 0;

  class Tank {
    constructor(o) {
      this.id = ++uid;
      this.x = o.x; this.y = o.y;
      this.dir = o.dir || 0;
      this.type = o.type;                 // 'player' | basic | fast | power | armor
      this.isPlayer = !!o.isPlayer;
      this.pid = o.pid === undefined ? -1 : o.pid;
      this.team = this.isPlayer ? 'P' : 'E';
      this.hp = o.hp || 1;
      this.speed = o.speed;
      this.bulletSpeed = o.bulletSpeed;
      this.maxBullets = o.maxBullets || 1;
      this.power = o.power || 0;
      this.bonus = !!o.bonus;
      this.alive = true;
      this.shield = o.shield || 0;
      this.frozen = 0;
      this.bullets = 0;
      this.cool = 0;
      this.turret = this.dir * Math.PI / 2;
      this.animT = 0; this.frame = 0; this.moving = false;
      // AI
      this.aiT = rand(0.5, 1.5); this.fireT = rand(0.5, 1.5); this.stuck = 0; this.fireRange = o.fireRange || [1, 2];
    }
  }

  class Game {
    /**
     * @param {object} opts {players: 1|2, level: başlanğıc səviyyə nömrəsi, custom: redaktor səviyyəsi}
     */
    constructor(opts) {
      this.mode = opts.players || 1;
      this.diff = C.DIFFICULTY[RTB.Settings.difficulty] || C.DIFFICULTY.normal;
      this.custom = opts.custom || null;
      this.players = [];
      for (let i = 0; i < this.mode; i++) {
        this.players.push({
          id: i, lives: this.diff.lives, score: 0, weapon: 0, out: false, tank: null, respawnT: 0,
          kills: { basic: 0, fast: 0, power: 0, armor: 0 }, levelKills: null, totalKills: 0, nextLife: C.EXTRA_LIFE_EVERY
        });
      }
      this.onGameOver = null;   // UI tərəfindən təyin olunur
      this.onCustomWin = null;
      this.onLevelChange = null;
      this.paused = false;
      this.loadLevel(opts.level || 1);
    }

    // ------------------------------------------------------------------
    // Səviyyə idarəsi
    // ------------------------------------------------------------------
    loadLevel(n) {
      this.levelNum = n;
      this.level = this.custom ? RTB.Levels.fromCustom(this.custom) : RTB.Levels.get(n);
      this.world = new World(this.level);
      this.world.occupied = (cx, cy) => this.tanks.some(t => t.alive && overlap(t.x, t.y, 16, 16, cx * 8, cy * 8, 8, 8));
      this.tanks = [];
      this.bullets = [];
      this.explosions = [];
      this.popups = [];
      this.spawnAnims = [];
      this.bonus = null;
      this.queue = this.level.queue.slice();
      this.queueIndex = 0;
      this.killed = 0;
      this.freezeT = 0;
      this.spawnT = 1.0;
      this.spawnCursor = 0;
      this.maxEnemies = this.mode === 2 ? 6 : 4;
      this.spawnInterval = Math.max(0.9, 2.8 - n * 0.15);
      this.state = 'intro';
      this.stateT = 2.0;
      this.time = 0;
      this.tally = null;
      // Yenidən başlatmaq üçün oyunçuların səviyyə əvvəlki vəziyyəti
      this.snapshot = this.players.map(p => ({ lives: p.lives, score: p.score, weapon: p.weapon, kills: Object.assign({}, p.kills), totalKills: p.totalKills, nextLife: p.nextLife, out: p.out }));
      this.players.forEach(p => {
        p.tank = null;
        p.levelKills = { basic: 0, fast: 0, power: 0, armor: 0 };
        p.respawnT = 0;
        if (!p.out) this.spawnPlayer(p, true);
      });
      RTB.Audio.play('start');
      if (this.onLevelChange) this.onLevelChange(n);
    }

    restartLevel() {
      this.players.forEach((p, i) => {
        const s = this.snapshot[i];
        Object.assign(p, { lives: s.lives, score: s.score, weapon: s.weapon, kills: Object.assign({}, s.kills), totalKills: s.totalKills, nextLife: s.nextLife, out: s.out });
      });
      this.loadLevel(this.levelNum);
    }

    nextLevel() {
      // Oyunçuların xalı və silah səviyyəsi saxlanılır
      this.players.forEach(p => { if (p.out && p.lives <= 0 && this.players.some(q => !q.out)) { /* düşmüş oyunçu çıxışda qalır */ } });
      const best = Math.max(RTB.Store.get('max_level', 1), this.levelNum + 1);
      RTB.Store.set('max_level', best);
      this.loadLevel(this.levelNum + 1);
    }

    // ------------------------------------------------------------------
    // Yaradılma
    // ------------------------------------------------------------------
    playerStats(p) {
      const w = p.weapon;
      return { speed: C.PLAYER.speed, bulletSpeed: C.PLAYER.bullet[w], maxBullets: C.PLAYER.maxBullets[w], power: w };
    }

    spawnPlayer(p, instant) {
      const sp = this.world.playerSpawns[p.id];
      this.spawnAnims.push({ x: sp.x, y: sp.y, t: instant ? 0.3 : 0, dur: 0.8, kind: 'player', p });
    }

    makePlayerTank(p, x, y) {
      const st = this.playerStats(p);
      const t = new Tank(Object.assign({ x, y, dir: 0, type: 'player', isPlayer: true, pid: p.id, shield: C.PLAYER.shieldSpawn }, st));
      p.tank = t;
      this.tanks.push(t);
    }

    makeEnemy(type, x, y, bonus) {
      const d = C.ENEMY[type];
      const sm = this.level.speedMul * this.diff.enemySpeed;
      const fm = this.level.fireMul * this.diff.enemyFire;
      const t = new Tank({
        x, y, dir: 2, type, hp: d.hp, speed: d.speed * sm, bulletSpeed: d.bullet * Math.min(1.25, sm),
        maxBullets: 1, power: 0, bonus, fireRange: [d.fire[0] / fm, d.fire[1] / fm]
      });
      this.tanks.push(t);
    }

    regionFree(x, y) { return !this.tanks.some(t => t.alive && overlap(x, y, 16, 16, t.x, t.y, 16, 16)); }

    updateSpawning(dt) {
      this.spawnT -= dt;
      const alive = this.tanks.filter(t => t.alive && !t.isPlayer).length;
      const pending = this.spawnAnims.filter(s => s.kind === 'enemy').length;
      if (this.queueIndex < this.queue.length && alive + pending < this.maxEnemies && this.spawnT <= 0) {
        const sps = this.world.spawns;
        for (let k = 0; k < sps.length; k++) {
          const sp = sps[(this.spawnCursor + k) % sps.length];
          if (this.regionFree(sp.x, sp.y) && !this.spawnAnims.some(a => a.x === sp.x && a.y === sp.y)) {
            const idx = this.queueIndex++;
            this.spawnAnims.push({ x: sp.x, y: sp.y, t: 0, dur: 1.0, kind: 'enemy', type: this.queue[idx], bonus: C.BONUS_CARRIERS.includes(idx) });
            this.spawnCursor = (this.spawnCursor + k + 1) % sps.length;
            this.spawnT = this.spawnInterval;
            break;
          }
        }
        if (this.spawnT <= 0) this.spawnT = 0.3; // hamısı doludur, bir az gözlə
      }
      for (let i = this.spawnAnims.length - 1; i >= 0; i--) {
        const a = this.spawnAnims[i];
        a.t += dt;
        if (a.t >= a.dur && this.regionFree(a.x, a.y)) {
          this.spawnAnims.splice(i, 1);
          if (a.kind === 'enemy') this.makeEnemy(a.type, a.x, a.y, a.bonus);
          else this.makePlayerTank(a.p, a.x, a.y);
        }
      }
    }

    // ------------------------------------------------------------------
    // Hərəkət və toqquşma
    // ------------------------------------------------------------------
    free(t, nx, ny) {
      if (this.world.blockedForTank(nx, ny, 16, 16)) return false;
      const b = this.world.base;
      if (overlap(nx, ny, 16, 16, b.x, b.y, 16, 16)) return false;
      for (const o of this.tanks) {
        if (o === t || !o.alive) continue;
        // Artıq üst-üstə olan tanklar bir-birindən uzaqlaşa bilsin (ilişməsin)
        if (overlap(nx, ny, 16, 16, o.x, o.y, 16, 16) && !overlap(t.x, t.y, 16, 16, o.x, o.y, 16, 16)) return false;
      }
      return true;
    }

    /** Perpendikulyar dönüşdə tank 8 piksellik şəbəkəyə düzlənir — dar keçidlərə rahat girmək üçün. */
    turn(t, dir) {
      if (dir === t.dir) return;
      if ((dir & 1) !== (t.dir & 1)) {
        if (dir & 1) {
          const sy = Math.round(t.y / 8) * 8;
          if (sy !== t.y && this.free(t, t.x, sy)) t.y = sy;
        } else {
          const sx = Math.round(t.x / 8) * 8;
          if (sx !== t.x && this.free(t, sx, t.y)) t.x = sx;
        }
      }
      t.dir = dir;
    }

    moveTank(t, dir, dist) {
      this.turn(t, dir);
      const dx = DX[dir], dy = DY[dir];
      let moved = 0, rem = dist;
      while (rem > 1e-6) {
        const s = Math.min(1, rem);
        const nx = t.x + dx * s, ny = t.y + dy * s;
        if (this.free(t, nx, ny)) { t.x = nx; t.y = ny; moved += s; rem -= s; }
        else {
          // maneəyə qədər tam piksele yaxınlaş
          const tx = dx > 0 ? Math.floor(t.x + s) : dx < 0 ? Math.ceil(t.x - s) : t.x;
          const ty = dy > 0 ? Math.floor(t.y + s) : dy < 0 ? Math.ceil(t.y - s) : t.y;
          if ((tx !== t.x || ty !== t.y) && this.free(t, tx, ty)) { moved += Math.abs(tx - t.x) + Math.abs(ty - t.y); t.x = tx; t.y = ty; }
          break;
        }
      }
      if (Math.abs(t.x - Math.round(t.x)) < 1e-3) t.x = Math.round(t.x);
      if (Math.abs(t.y - Math.round(t.y)) < 1e-3) t.y = Math.round(t.y);
      if (moved > 0) {
        t.animT += moved;
        if (t.animT > 2) { t.animT = 0; t.frame ^= 1; }
      }
      return moved;
    }

    canMoveDir(t, d) {
      let x = t.x, y = t.y;
      if ((d & 1) !== (t.dir & 1)) { if (d & 1) y = Math.round(y / 8) * 8; else x = Math.round(x / 8) * 8; }
      return this.free(t, x + DX[d] * 1, y + DY[d] * 1) && (x === t.x && y === t.y || this.free(t, x, y));
    }

    brickAhead(t) {
      const cx = t.x + 8 + DX[t.dir] * 10, cy = t.y + 8 + DY[t.dir] * 10;
      const w = this.world;
      const cells = (t.dir & 1) ? [[cx, t.y + 2], [cx, t.y + 13]] : [[t.x + 2, cy], [t.x + 13, cy]];
      return cells.some(([x, y]) => w.get(Math.floor(x / 8), Math.floor(y / 8)) === World.BRICK);
    }

    fire(t) {
      if (t.bullets >= t.maxBullets || t.cool > 0) return false;
      const d = t.dir;
      this.bullets.push({
        x: t.x + 8 + DX[d] * 6, y: t.y + 8 + DY[d] * 6, dir: d, speed: t.bulletSpeed,
        owner: t, team: t.team, power: t.power, alive: true, trail: []
      });
      t.bullets++;
      this.shots = (this.shots || 0) + 1;
      t.cool = t.isPlayer ? 0.12 : 0.25;
      RTB.Audio.play(t.isPlayer ? 'shoot' : 'shootEnemy');
      return true;
    }

    // ------------------------------------------------------------------
    // Süni intellekt
    // ------------------------------------------------------------------
    /** Oyunçu tankı eyni sıra/sütundadırsa və arada divar yoxdursa, ona tərəf istiqaməti qaytarır. */
    lineOfSight(t) {
      const cx = t.x + 8, cy = t.y + 8;
      for (const p of this.players) {
        const o = p.tank;
        if (!o || !o.alive) continue;
        const ox = o.x + 8, oy = o.y + 8;
        if (Math.abs(ox - cx) < 7 && this.clearPath(cx, cy, cx, oy, true)) return oy < cy ? 0 : 2;
        if (Math.abs(oy - cy) < 7 && this.clearPath(cx, cy, ox, cy, true)) return ox < cx ? 3 : 1;
      }
      return -1;
    }

    /** Bazaya tərəf atəş xətti (kərpic maneə sayılmır — onu dağıtmaq olar). */
    baseLine(t) {
      const b = this.world.base;
      if (!b.alive) return -1;
      const cx = t.x + 8, cy = t.y + 8, bx = b.x + 8, by = b.y + 8;
      if (Math.abs(bx - cx) < 8 && this.clearPath(cx, cy, cx, by, false)) return by < cy ? 0 : 2;
      if (Math.abs(by - cy) < 8 && this.clearPath(cx, cy, bx, cy, false)) return bx < cx ? 3 : 1;
      return -1;
    }

    clearPath(x0, y0, x1, y1, brickBlocks) {
      const w = this.world;
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 4);
      for (let i = 1; i < n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        const c = w.get(Math.floor(x / 8), Math.floor(y / 8));
        if (c === World.STEEL || (brickBlocks && c === World.BRICK)) return false;
      }
      return true;
    }

    towards(t, tx, ty) {
      const dx = tx - t.x, dy = ty - t.y;
      const h = dx > 0 ? 1 : 3, v = dy > 0 ? 2 : 0;
      return Math.abs(dx) > Math.abs(dy) ? [h, v] : [v, h];
    }

    chooseDir(t) {
      const opts = [0, 1, 2, 3].filter(d => this.canMoveDir(t, d));
      const r = Math.random();
      let prefs = null;
      if (r < this.level.chase) {
        const alive = this.players.filter(p => p.tank && p.tank.alive);
        if (alive.length) {
          alive.sort((a, b) => Math.hypot(a.tank.x - t.x, a.tank.y - t.y) - Math.hypot(b.tank.x - t.x, b.tank.y - t.y));
          prefs = this.towards(t, alive[0].tank.x, alive[0].tank.y);
        }
      } else if (r < this.level.chase + 0.22) {
        prefs = this.towards(t, this.world.base.x, this.world.base.y);
      }
      if (prefs) {
        for (const d of prefs) {
          if (opts.includes(d)) return this.turn(t, d);
          // yolda kərpic varsa həmin istiqamətə dönüb onu dağıtsın
          const save = t.dir; this.turn(t, d);
          if (this.brickAhead(t)) return;
          t.dir = save;
        }
      }
      if (opts.length) {
        const pool = opts.slice();
        if (opts.includes(2)) pool.push(2); // aşağıya (bazaya) bir az üstünlük
        if (opts.length > 1) { const back = (t.dir + 2) % 4; const i = pool.indexOf(back); if (i >= 0 && Math.random() < 0.6) pool.splice(i, 1); }
        this.turn(t, pool[Math.floor(Math.random() * pool.length)]);
      } else {
        this.turn(t, Math.floor(Math.random() * 4));
      }
    }

    updateEnemy(t, dt) {
      if (this.freezeT > 0) { t.moving = false; return; }
      t.aiT -= dt; t.fireT -= dt;
      let want = false;
      const los = this.lineOfSight(t);
      if (los >= 0) {
        if (Math.random() < dt * 4) { this.turn(t, los); want = true; }
      } else {
        const bl = this.baseLine(t);
        if (bl >= 0 && Math.random() < dt * 0.4) { this.turn(t, bl); want = true; }
      }
      const step = t.speed * dt;
      const moved = this.moveTank(t, t.dir, step);
      t.moving = moved > 0;
      if (moved < step * 0.5) {
        t.stuck += dt;
        if (this.brickAhead(t) && Math.random() < dt * 3) want = true;
      } else t.stuck = 0;
      if (t.stuck > 0.35 || t.aiT <= 0) {
        this.chooseDir(t);
        t.aiT = rand(0.8, 2.6);
        t.stuck = 0;
      }
      if (t.bullets < t.maxBullets && (t.fireT <= 0 || (want && t.fireT < t.fireRange[0] * 0.7))) {
        if (this.fire(t)) t.fireT = rand(t.fireRange[0], t.fireRange[1]);
      }
    }

    // ------------------------------------------------------------------
    // Güllələr
    // ------------------------------------------------------------------
    killBullet(b, boom) {
      if (!b.alive) return;
      b.alive = false;
      b.owner.bullets = Math.max(0, b.owner.bullets - 1);
      if (boom) this.explosions.push({ x: b.x, y: b.y, t: 0, big: false });
    }

    bulletStep(b) {
      const w = this.world;
      if (b.x < 0 || b.y < 0 || b.x > C.FIELD || b.y > C.FIELD) {
        b.x = RTB.clamp(b.x, 0, C.FIELD); b.y = RTB.clamp(b.y, 0, C.FIELD);
        this.killBullet(b, true);
        if (b.team === 'P') RTB.Audio.play('steel');
        return true;
      }
      const bx = b.x - 2, by = b.y - 2;
      if (w.bulletHits(bx, by, 4, 4)) {
        const res = w.impact(b.x, b.y, b.dir, b.power);
        this.killBullet(b, true);
        if (b.team === 'P' || Math.random() < 0.4) RTB.Audio.play(res.brick ? 'brick' : 'steel');
        return true;
      }
      const base = w.base;
      if (base.alive && overlap(bx, by, 4, 4, base.x, base.y, 16, 16)) {
        this.killBullet(b, false);
        this.destroyBase();
        return true;
      }
      for (const t of this.tanks) {
        if (!t.alive || t === b.owner) continue;
        if (!overlap(bx, by, 4, 4, t.x, t.y, 16, 16)) continue;
        if (b.team === 'E' && !t.isPlayer) continue;          // düşmən gülləsi düşməndən keçir
        this.killBullet(b, false);
        if (t.isPlayer) {
          if (t.shield > 0) { RTB.Audio.play('steel'); return true; }
          if (b.team === 'P') { t.frozen = 2; RTB.Audio.play('freeze'); return true; } // yoldaş atəşi: donma
          this.destroyPlayer(t);
        } else this.hitEnemy(t, b.owner.pid);
        return true;
      }
      for (const o of this.bullets) {
        if (o === b || !o.alive || o.team === b.team) continue;
        if (overlap(bx - 1, by - 1, 6, 6, o.x - 3, o.y - 3, 6, 6)) {
          this.killBullet(b, false); this.killBullet(o, false);
          return true;
        }
      }
      return false;
    }

    updateBullets(dt) {
      for (const b of this.bullets) {
        if (!b.alive) continue;
        const dist = b.speed * dt;
        const n = Math.ceil(dist / 2);
        for (let i = 0; i < n; i++) {
          b.x += DX[b.dir] * dist / n;
          b.y += DY[b.dir] * dist / n;
          if (this.bulletStep(b)) break;
        }
        b.trail.unshift({ x: b.x, y: b.y });
        if (b.trail.length > 5) b.trail.pop();
      }
      this.bullets = this.bullets.filter(b => b.alive);
    }

    // ------------------------------------------------------------------
    // Zərbə nəticələri
    // ------------------------------------------------------------------
    hitEnemy(t, pid) {
      if (t.bonus) { t.bonus = false; this.spawnBonus(); }
      t.hp--;
      if (t.hp > 0) { RTB.Audio.play('armorHit'); return; }
      this.destroyEnemy(t, pid, true);
    }

    destroyEnemy(t, pid, points) {
      t.alive = false;
      this.killed++;
      this.explosions.push({ x: t.x + 8, y: t.y + 8, t: 0, big: true });
      RTB.Audio.play('explode');
      if (points && pid >= 0 && this.players[pid]) {
        const p = this.players[pid];
        const pts = C.ENEMY[t.type].points;
        p.kills[t.type]++; p.levelKills[t.type]++; p.totalKills++;
        this.addScore(p, pts);
        this.popups.push({ text: String(pts), x: t.x + 8, y: t.y + 4, t: 0 });
      }
    }

    destroyPlayer(t) {
      t.alive = false;
      const p = this.players[t.pid];
      this.explosions.push({ x: t.x + 8, y: t.y + 8, t: 0, big: true });
      RTB.Audio.play('explode');
      p.tank = null;
      p.lives--;
      p.weapon = 0;
      if (p.lives > 0) p.respawnT = 1.2;
      else {
        p.out = true;
        if (this.players.every(q => q.out)) this.gameOver();
      }
    }

    destroyBase() {
      const b = this.world.base;
      if (!b.alive) return;
      b.alive = false;
      this.explosions.push({ x: b.x + 8, y: b.y + 8, t: 0, big: true });
      this.explosions.push({ x: b.x + 4, y: b.y + 10, t: -0.15, big: true });
      RTB.Audio.play('explode');
      this.gameOver();
    }

    gameOver() {
      if (this.state === 'over' || this.state === 'done') return;
      this.state = 'over';
      this.stateT = 3.5;
      setTimeout(() => RTB.Audio.play('gameOver'), 600);
    }

    addScore(p, pts) {
      p.score += pts;
      while (p.score >= p.nextLife) {
        p.nextLife += C.EXTRA_LIFE_EVERY;
        p.lives++;
        if (p.out) { p.out = false; this.spawnPlayer(p); }
        RTB.Audio.play('life');
      }
    }

    // ------------------------------------------------------------------
    // Bonuslar
    // ------------------------------------------------------------------
    spawnBonus() {
      const w = this.world;
      let x = 0, y = 0;
      for (let tries = 0; tries < 60; tries++) {
        x = Math.floor(Math.random() * 25) * 8;
        y = Math.floor(Math.random() * 25) * 8;
        if (overlap(x, y, 16, 16, w.base.x - 8, w.base.y - 8, 32, 32)) continue;
        if (!w.blockedForTank(x, y, 16, 16) || tries > 40) break;
      }
      const type = C.BONUS_TYPES[Math.floor(Math.random() * C.BONUS_TYPES.length)];
      this.bonus = { type, x, y, t: 0 };
      RTB.Audio.play('bonusAppear');
    }

    applyBonus(p, type) {
      const t = p.tank;
      switch (type) {
        case 'star':
          p.weapon = Math.min(3, p.weapon + 1);
          Object.assign(t, this.playerStats(p));
          break;
        case 'grenade':
          this.tanks.forEach(e => { if (e.alive && !e.isPlayer) this.destroyEnemy(e, -1, false); });
          break;
        case 'clock': this.freezeT = C.CLOCK_TIME; RTB.Audio.play('freeze'); break;
        case 'helmet': t.shield = C.PLAYER.shieldHelmet; break;
        case 'shovel': this.world.fortify(C.SHOVEL_TIME); break;
        case 'tank': p.lives++; RTB.Audio.play('life'); break;
      }
      this.addScore(p, 500);
      this.popups.push({ text: C.BONUS_NAMES[type], x: this.bonus.x + 8, y: this.bonus.y, t: 0, color: '#ffd84a' });
      this.popups.push({ text: '500', x: this.bonus.x + 8, y: this.bonus.y + 10, t: 0 });
      RTB.Audio.play('bonus');
    }

    // ------------------------------------------------------------------
    // Əsas yeniləmə
    // ------------------------------------------------------------------
    update(dt) {
      if (this.paused) return;
      this.time += dt;
      if (this.state === 'intro') {
        this.stateT -= dt;
        if (this.stateT <= 0) this.state = 'play';
        return;
      }
      if (this.state === 'tally') { this.updateTally(dt); return; }
      if (this.state === 'done') return;
      this.simulate(dt);
      if (this.state === 'play' && this.killed >= this.queue.length && !this.tanks.some(t => t.alive && !t.isPlayer) && !this.spawnAnims.some(a => a.kind === 'enemy')) {
        this.state = 'won';
        this.stateT = 2.5;
      }
      if (this.state === 'won') {
        this.stateT -= dt;
        if (this.stateT <= 0) this.startTally();
      }
      if (this.state === 'over') {
        this.stateT -= dt;
        if (this.stateT <= 0) {
          this.state = 'done';
          RTB.Audio.setEngine('off');
          if (this.onGameOver) this.onGameOver(this.result(false));
        }
      }
    }

    simulate(dt) {
      this.world.update(dt);
      if (this.freezeT > 0) this.freezeT -= dt;
      if (this.state === 'play') this.updateSpawning(dt);
      else this.spawnAnims.forEach(a => { a.t += dt; });

      let anyMoving = false;
      for (const p of this.players) {
        if (p.out) continue;
        if (!p.tank) {
          if (p.respawnT > 0) { p.respawnT -= dt; if (p.respawnT <= 0) this.spawnPlayer(p); }
          continue;
        }
        const t = p.tank;
        if (t.shield > 0) t.shield -= dt;
        if (t.cool > 0) t.cool -= dt;
        if (t.frozen > 0) { t.frozen -= dt; t.moving = false; continue; }
        if (this.state === 'over') { t.moving = false; continue; }
        const c = RTB.Input.get(p.id);
        if (c.dir >= 0) { const m = this.moveTank(t, c.dir, t.speed * dt); t.moving = true; if (m > 0) anyMoving = true; }
        else t.moving = false;
        if (c.fire) this.fire(t);
        // bonus götürmə
        if (this.bonus && overlap(t.x, t.y, 16, 16, this.bonus.x, this.bonus.y, 16, 16)) {
          this.applyBonus(p, this.bonus.type);
          this.bonus = null;
        }
      }
      RTB.Audio.setEngine(anyMoving ? 'move' : 'idle');

      for (const t of this.tanks) {
        if (!t.alive) continue;
        if (!t.isPlayer) { if (t.cool > 0) t.cool -= dt; this.updateEnemy(t, dt); }
        // qüllənin hamar fırlanması
        const target = t.dir * Math.PI / 2;
        let diff = target - t.turret;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const rs = 16 * dt;
        t.turret = Math.abs(diff) <= rs ? target : t.turret + Math.sign(diff) * rs;
      }
      this.updateBullets(dt);
      this.tanks = this.tanks.filter(t => t.alive);

      if (this.bonus) {
        this.bonus.t += dt;
        if (this.bonus.t > C.BONUS_LIFETIME) this.bonus = null;
      }
      for (const e of this.explosions) e.t += dt;
      this.explosions = this.explosions.filter(e => e.t < (e.big ? 0.45 : 0.2));
      for (const p of this.popups) { p.t += dt; p.y -= dt * 8; }
      this.popups = this.popups.filter(p => p.t < 1.2);
    }

    // ------------------------------------------------------------------
    // Səviyyə nəticəsi (hesablama ekranı)
    // ------------------------------------------------------------------
    startTally() {
      this.state = 'tally';
      this.tally = { t: 0, shown: 0, done: false };
      RTB.Audio.setEngine('off');
      RTB.Audio.play('levelUp');
    }

    updateTally(dt) {
      const ty = this.tally;
      ty.t += dt;
      const target = Math.min(4, Math.floor(ty.t / 0.6));
      if (target > ty.shown) { ty.shown = target; RTB.Audio.play('tally'); }
      if (ty.t > 4.2 && !ty.done) this.finishTally();
    }

    finishTally() {
      if (!this.tally || this.tally.done) return;
      this.tally.done = true;
      if (this.custom) {
        this.state = 'done';
        if (this.onCustomWin) this.onCustomWin(this.result(true));
      } else this.nextLevel();
    }

    /** Tally ekranında düyməyə basanda sürətləndir. */
    skip() {
      if (this.state === 'tally') {
        if (this.tally.t < 2.5) this.tally.t = 2.5; else this.finishTally();
      } else if (this.state === 'intro') this.stateT = Math.min(this.stateT, 0.5);
    }

    result(win) {
      return {
        win,
        mode: this.mode,
        level: this.levelNum,
        custom: !!this.custom,
        players: this.players.map(p => ({ id: p.id, score: p.score, kills: Object.assign({}, p.kills), totalKills: p.totalKills }))
      };
    }
  }

  RTB.Tank = Tank;
  RTB.Game = Game;
})();
