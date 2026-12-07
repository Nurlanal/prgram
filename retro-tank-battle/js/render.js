/*
 * Retro Tank Battle — çəkmə (render): xəritə, tanklar, effektlər, sağ panel, keçid ekranları.
 * Bütün koordinatlar məntiqi pikseldədir (288x224); canvas ekrana uyğun miqyaslanır.
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C, S = RTB.Sprites, T = RTB.Text, World = RTB.World;
  const N = C.CELLS;

  // Naxışlar (pattern) hər canvas konteksti üçün ayrıca yaradılır
  const pats = new WeakMap();
  function pattern(ctx, name) {
    let m = pats.get(ctx);
    if (!m) { m = {}; pats.set(ctx, m); }
    if (!m[name]) m[name] = ctx.createPattern(S[name], 'repeat');
    return m[name];
  }

  /** Xəritənin alt qatı: döşəmə, su, kərpic, polad, baza. */
  function drawWorldBelow(ctx, w, time) {
    ctx.fillStyle = pattern(ctx, 'floor');
    ctx.fillRect(0, 0, C.FIELD, C.FIELD);
    const wf = S.water[Math.floor(time * 1.6) % 2];
    const cells = w.cells;
    for (let cy = 0; cy < N; cy++) {
      for (let cx = 0; cx < N; cx++) {
        const t = cells[cy * N + cx];
        if (!t || t === World.BUSH) continue;
        const sx = (cx & 1) * 8, sy = (cy & 1) * 8;
        if (t === World.BRICK) ctx.drawImage(S.brick, sx, sy, 8, 8, cx * 8, cy * 8, 8, 8);
        else if (t === World.STEEL) ctx.drawImage(S.steel, cx * 8, cy * 8);
        else if (t === World.WATER) ctx.drawImage(wf, sx, sy, 8, 8, cx * 8, cy * 8, 8, 8);
      }
    }
    const b = w.base;
    ctx.drawImage(b.alive ? S.eagle : S.eagleDead, b.x, b.y);
  }

  /** Üst qat: kollar (tankları örtür). */
  function drawWorldAbove(ctx, w) {
    const cells = w.cells;
    for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
      if (cells[cy * N + cx] === World.BUSH) ctx.drawImage(S.bush, (cx & 1) * 8, (cy & 1) * 8, 8, 8, cx * 8, cy * 8, 8, 8);
    }
  }

  function tankSkin(t, g, time) {
    if (t.isPlayer) {
      if (t.frozen > 0 && Math.floor(time * 10) % 2) return 'frozen';
      return t.pid === 0 ? 'p1' : 'p2';
    }
    if (g && g.freezeT > 0 && (g.freezeT > 2 || Math.floor(time * 8) % 2)) return 'frozen';
    if (t.bonus && Math.floor(time * 7) % 2) return 'red';
    if (t.type === 'armor') return t.hp >= 4 ? 'armor4' : t.hp === 3 ? 'armor3' : t.hp === 2 ? 'armor2' : 'silver';
    return 'silver';
  }

  function drawTank(ctx, t, g, time) {
    const skin = tankSkin(t, g, time);
    const x = Math.round(t.x), y = Math.round(t.y);
    ctx.drawImage(S.tankBody(t.type, skin, t.dir, t.moving ? t.frame : 0), x, y);
    ctx.save();
    ctx.translate(x + 8, y + 8);
    ctx.rotate(t.turret);
    ctx.drawImage(S.tankTurret(t.type, skin), -8, -8);
    ctx.restore();
    if (t.shield > 0) ctx.drawImage(S.shield[Math.floor(time * 12) % 2], x - 1, y - 1);
  }

  function drawBullet(ctx, b) {
    const col = b.team === 'P' ? '#fff2a0' : '#e8ecf0';
    for (let i = 1; i < b.trail.length; i++) {
      ctx.globalAlpha = 0.35 * (1 - i / b.trail.length);
      ctx.fillStyle = b.team === 'P' ? '#ffb040' : '#9ab4ff';
      ctx.fillRect(Math.round(b.trail[i].x) - 1, Math.round(b.trail[i].y) - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
    const x = Math.round(b.x), y = Math.round(b.y);
    ctx.fillStyle = '#202020';
    if (b.dir & 1) ctx.fillRect(x - 3, y - 2, 6, 4); else ctx.fillRect(x - 2, y - 3, 4, 6);
    ctx.fillStyle = col;
    if (b.dir & 1) ctx.fillRect(x - 2, y - 1, 4, 2); else ctx.fillRect(x - 1, y - 2, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + C.DX[b.dir] - (b.dir & 1 ? 0 : 1) + (b.dir === 3 ? -1 : 0), y + C.DY[b.dir] - (b.dir & 1 ? 1 : 0) + (b.dir === 0 ? -1 : 0), b.dir & 1 ? 1 : 2, b.dir & 1 ? 2 : 1);
  }

  function drawExplosion(ctx, e) {
    if (e.t < 0) return;
    let f;
    if (e.big) { const seq = [0, 1, 2, 3, 4, 3, 2]; f = seq[Math.min(seq.length - 1, Math.floor(e.t / 0.065))]; }
    else f = Math.min(2, Math.floor(e.t / 0.07));
    ctx.drawImage(S.explosion[f], Math.round(e.x) - 16, Math.round(e.y) - 16);
  }

  /** Bütün oyun səhnəsi. */
  function drawGame(ctx, g, time, fps) {
    // Fon: daş çərçivə və qara panel
    ctx.fillStyle = pattern(ctx, 'stone');
    ctx.fillRect(0, 0, C.PANEL_X, C.H);
    ctx.fillStyle = '#000';
    ctx.fillRect(C.PANEL_X, 0, C.W - C.PANEL_X, C.H);

    if (g.state === 'tally') { drawTally(ctx, g, time); return; }

    ctx.save();
    ctx.translate(C.FX, C.FY);
    ctx.beginPath(); ctx.rect(0, 0, C.FIELD, C.FIELD); ctx.clip();
    drawWorldBelow(ctx, g.world, time);
    for (const a of g.spawnAnims) {
      const f = [0, 1, 2, 3, 2, 1][Math.floor(a.t * 14) % 6];
      ctx.drawImage(S.spawn[f], a.x, a.y);
    }
    for (const t of g.tanks) if (t.alive) drawTank(ctx, t, g, time);
    for (const b of g.bullets) drawBullet(ctx, b);
    drawWorldAbove(ctx, g.world);
    for (const e of g.explosions) drawExplosion(ctx, e);
    if (g.bonus) {
      const bt = g.bonus.t, left = C.BONUS_LIFETIME - bt;
      const rate = left < 3 ? 10 : 4;
      if ((bt * rate) % 1 < 0.7) ctx.drawImage(S.icons[g.bonus.type], g.bonus.x - 1, g.bonus.y - 1);
    }
    for (const p of g.popups) T.draw(ctx, p.text, p.x, Math.round(p.y), p.color || '#ffffff', { align: 'center', shadow: '#000' });
    if (g.state === 'over') {
      const k = Math.min(1, (3.5 - g.stateT) / 1.6);
      const y = 214 - k * 120;
      T.draw(ctx, 'GAME', C.FIELD / 2, y, '#ff4a4a', { align: 'center', scale: 2, shadow: '#400' });
      T.draw(ctx, 'OVER', C.FIELD / 2, y + 22, '#ff4a4a', { align: 'center', scale: 2, shadow: '#400' });
    }
    if (g.state === 'intro') drawCurtain(ctx, g);
    ctx.restore();

    drawPanel(ctx, g, time);
    if (fps) T.draw(ctx, fps + ' FPS', 2, 0, '#7f7', { shadow: '#000' });
  }

  function drawCurtain(ctx, g) {
    const open = g.stateT > 0.6 ? 0 : 1 - g.stateT / 0.6;
    const h = (C.FIELD / 2) * (1 - open);
    ctx.fillStyle = '#5a5a5e';
    ctx.fillRect(0, 0, C.FIELD, h);
    ctx.fillRect(0, C.FIELD - h, C.FIELD, h);
    ctx.fillStyle = '#3a3a3e';
    ctx.fillRect(0, h - 2, C.FIELD, 2);
    ctx.fillRect(0, C.FIELD - h, C.FIELD, 2);
    if (open < 0.2) {
      const lv = g.level;
      T.draw(ctx, lv.custom ? 'ÖZ SƏVİYYƏ' : 'SƏVİYYƏ ' + g.levelNum, C.FIELD / 2, 80, '#ffd84a', { align: 'center', scale: 2, shadow: '#000' });
      T.draw(ctx, lv.name, C.FIELD / 2, 110, '#ffffff', { align: 'center', shadow: '#000' });
      T.draw(ctx, g.mode === 2 ? '2 OYUNÇU' : '1 OYUNÇU', C.FIELD / 2, 128, '#9ad8ff', { align: 'center', shadow: '#000' });
    }
  }

  /** Sağ panel: qalan düşmənlər, canlar, xallar, səviyyə, menyu düyməsi. */
  function drawPanel(ctx, g, time) {
    const X = C.PANEL_X;
    const left = g.queue.length - g.queueIndex;
    const remain = g.queue.length - g.killed;
    T.draw(ctx, 'DÜŞMƏN', X + 4, 2, '#9a9ea4');
    T.draw(ctx, String(remain), C.W - 3, 2, '#ffffff', { align: 'right' });
    for (let i = 0; i < 20; i++) {
      if (i >= left) break;
      const col = i % 2, row = Math.floor(i / 2);
      ctx.drawImage(S.enemyIcon, X + 14 + col * 20, 15 + row * 11, 10, 10);
    }
    let y = 128;
    g.players.forEach((p, i) => {
      ctx.drawImage(i === 0 ? S.lifeIcon : S.life2Icon, X + 4, y, 12, 12);
      for (let s = 0; s < p.weapon; s++) T.draw(ctx, '★', X + 18 + s * 6, y + 1, '#ffd84a');
      T.draw(ctx, String(Math.max(0, p.lives)), C.W - 3, y + 1, '#ffffff', { align: 'right' });
      T.draw(ctx, String(p.score), C.W - 3, y + 13, i === 0 ? '#f8dc78' : '#a8f5c8', { align: 'right' });
      y += 28;
    });
    ctx.drawImage(S.flag, X + 4, 186);
    T.draw(ctx, String(g.levelNum), C.W - 3, 187, '#ffffff', { align: 'right' });
    if (g.freezeT > 0) T.draw(ctx, 'SAAT ' + Math.ceil(g.freezeT), X + 4, 172, '#7ab8f0');
    drawMenuButton(ctx);
  }

  const MENU_BTN = { x: 226, y: 203, w: 60, h: 19 };
  function drawMenuButton(ctx) {
    const b = MENU_BTN;
    ctx.fillStyle = '#8a6410'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#d4a52a'; ctx.fillRect(b.x, b.y, b.w - 1, b.h - 1);
    ctx.fillStyle = '#f8dc78'; ctx.fillRect(b.x, b.y, b.w - 1, 1);
    T.draw(ctx, 'MENYU', b.x + b.w / 2, b.y + 4, '#2a1a04', { align: 'center' });
  }

  function drawTally(ctx, g, time) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, C.W, C.H);
    const ty = g.tally;
    T.draw(ctx, 'SƏVİYYƏ ' + g.levelNum + ' TAMAMLANDI', C.W / 2, 10, '#ffd84a', { align: 'center' });
    const two = g.players.length > 1;
    const p1 = g.players[0], p2 = g.players[1];
    T.draw(ctx, 'I OYUNÇU', 72, 30, '#ff6a4a', { align: 'center' });
    T.draw(ctx, String(p1.score), 72, 42, '#f8dc78', { align: 'center' });
    if (two) {
      T.draw(ctx, 'II OYUNÇU', 216, 30, '#ff6a4a', { align: 'center' });
      T.draw(ctx, String(p2.score), 216, 42, '#a8f5c8', { align: 'center' });
    }
    let tot1 = 0, tot2 = 0;
    C.ENEMY_ORDER.forEach((type, i) => {
      const y = 64 + i * 24;
      const pts = C.ENEMY[type].points;
      const k1 = p1.levelKills[type], k2 = two ? p2.levelKills[type] : 0;
      tot1 += k1; tot2 += k2;
      ctx.drawImage(S.tankIcon(type, type === 'armor' ? 'armor4' : 'silver', 0), C.W / 2 - 8, y);
      if (i < ty.shown) {
        T.draw(ctx, (k1 * pts) + ' XAL', 92, y + 4, '#ffffff', { align: 'right' });
        T.draw(ctx, k1 + '◀', 128, y + 4, '#ffffff', { align: 'right' });
        if (two) {
          T.draw(ctx, '▶' + k2, 160, y + 4, '#ffffff');
          T.draw(ctx, (k2 * pts) + ' XAL', 196, y + 4, '#ffffff');
        }
      }
    });
    ctx.fillStyle = '#fff'; ctx.fillRect(84, 160, 120, 1);
    if (ty.shown >= 4) {
      T.draw(ctx, 'CƏMİ', C.W / 2, 166, '#ffd84a', { align: 'center' });
      T.draw(ctx, String(tot1), 110, 166, '#ffffff', { align: 'right' });
      if (two) T.draw(ctx, String(tot2), 178, 166, '#ffffff');
    }
    if (Math.floor(time * 2) % 2) T.draw(ctx, 'DAVAM ÜÇÜN TOXUN / ATƏŞ', C.W / 2, 196, '#9ad8ff', { align: 'center' });
  }

  /** Redaktor və önizləmə üçün statik xəritə. */
  function drawPreview(ctx, world, time, opts) {
    opts = opts || {};
    drawWorldBelow(ctx, world, time);
    if (opts.tanks) {
      world.playerSpawns.forEach((p, i) => ctx.drawImage(S.tankIcon('player', i ? 'p2' : 'p1', 0), p.x, p.y));
      world.spawns.forEach(s => ctx.drawImage(S.tankIcon('basic', 'silver', 2), s.x, s.y));
    }
    drawWorldAbove(ctx, world);
  }

  RTB.Render = { drawGame, drawPreview, drawWorldBelow, drawWorldAbove, MENU_BTN };
})();
