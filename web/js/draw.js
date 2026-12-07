/* Orb Temple - frame renderer */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const { W, H, CX, CY, BALL_D: D, BALL_R: R } = OT;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.view = { k: 1, ox: 0, oy: 0, css: 1, cssOx: 0, cssOy: 0, dpr: 1 };
      this.bg = null; this.bgKey = '';
    }
    resize() {
      const dpr = Math.min(globalThis.devicePixelRatio || 1, 2.5);
      const cw = Math.max(1, Math.round(innerWidth * dpr)), ch = Math.max(1, Math.round(innerHeight * dpr));
      this.canvas.width = cw; this.canvas.height = ch;
      this.canvas.style.width = innerWidth + 'px'; this.canvas.style.height = innerHeight + 'px';
      const css = Math.min(innerWidth / W, innerHeight / H);
      const k = css * dpr;
      this.view = { k, ox: (cw - W * k) / 2, oy: (ch - H * k) / 2, css, cssOx: (innerWidth - W * css) / 2, cssOy: (innerHeight - H * css) / 2, dpr };
      const px = Math.ceil(D * k);
      this.orbs = OT.makeOrbSprites(px);
      this.icons = OT.makePowerIcons(Math.ceil(D * 0.7 * k));
      this.frog = OT.makeFrogSprite(Math.ceil(140 * k));
      this.bgKey = '';
      this.gateTheme = -1;
    }
    toWorld(clientX, clientY) {
      const v = this.view;
      return { x: (clientX - v.cssOx) / v.css, y: (clientY - v.cssOy) / v.css };
    }
    ensureBackground(game) {
      const key = game.theme + '|' + game.track.spec.f + '|' + game.paths[0].len + '|' + this.canvas.width + 'x' + this.canvas.height;
      if (key === this.bgKey) return;
      this.bgKey = key;
      this.bg = OT.makeBackground(this.canvas.width, this.canvas.height, this.view, game.theme, game.paths, 7 + game.theme * 31 + Math.round(game.paths[0].len));
      if (this.gateTheme !== game.theme) { this.gate = OT.makeGateSprite(Math.ceil(80 * this.view.k), game.theme); this.gateTheme = game.theme; }
    }

    draw(game) {
      const g = this.ctx, v = this.view;
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (!game || !game.paths) { g.fillStyle = '#0d1f10'; g.fillRect(0, 0, this.canvas.width, this.canvas.height); return; }
      this.ensureBackground(game);
      g.drawImage(this.bg, 0, 0);
      let sx = 0, sy = 0;
      if (game.shake > 0) { sx = (Math.random() - 0.5) * 12 * game.shake; sy = (Math.random() - 0.5) * 12 * game.shake; }
      const k = v.k, ox = v.ox + sx * k, oy = v.oy + sy * k;
      g.setTransform(k, 0, 0, k, ox, oy);

      // danger glow over the end pits
      if (game.danger > 0.75 && !game.demo) {
        const a = (game.danger - 0.75) * 4 * (0.6 + 0.4 * Math.sin(game.time * 10));
        for (const p of game.paths) {
          const ex = p.xs[p.len], ey = p.ys[p.len];
          const gr = g.createRadialGradient(ex, ey, 10, ex, ey, 90);
          gr.addColorStop(0, 'rgba(255,40,20,' + Math.min(0.7, a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,40,20,0)');
          g.fillStyle = gr; g.fillRect(ex - 90, ey - 90, 180, 180);
        }
      }

      // orbs
      const orbs = this.orbs, F = OT.ROLL_FRAMES;
      const circ = Math.PI * D;
      for (const c of game.chains) {
        const len = c.path.len;
        for (const b of c.balls) {
          if (b.s < -R) continue;
          const o = orbs[b.color];
          let x = b.x, y = b.y;
          let scale = 1;
          if (b.s > len - R) scale = Math.max(0.2, 1 - (b.s - (len - R)) / D);
          const r = R * scale;
          g.setTransform(k, 0, 0, k, ox, oy);
          if (b.power) {
            const pulse = 0.5 + 0.5 * Math.sin(game.time * 8);
            g.fillStyle = 'rgba(255,255,220,' + (0.25 + 0.3 * pulse).toFixed(3) + ')';
            g.beginPath(); g.arc(x, y, r + 5, 0, Math.PI * 2); g.fill();
          }
          g.drawImage(o.base, x - r - scale, y - r - scale, (D + 2) * scale, (D + 2) * scale);
          let fi = Math.floor(((b.s % circ + circ) % circ) / circ * F) % F;
          const ca = Math.cos(b.a) * k * scale, sa = Math.sin(b.a) * k * scale;
          g.setTransform(ca, sa, -sa, ca, ox + x * k, oy + y * k);
          g.drawImage(o.frames[fi], -R - 1, -R - 1, D + 2, D + 2);
          g.setTransform(k, 0, 0, k, ox, oy);
          g.drawImage(o.spec, x - r - scale, y - r - scale, (D + 2) * scale, (D + 2) * scale);
          if (b.power && this.icons[b.power]) {
            const s = D * 0.7 * scale;
            g.drawImage(this.icons[b.power], x - s / 2, y - s / 2, s, s);
          }
        }
      }
      g.setTransform(k, 0, 0, k, ox, oy);
      // gates over the start of each path
      if (this.gate) {
        for (const p of game.paths) {
          const a = p.ang[0];
          const ca = Math.cos(a) * k, sa = Math.sin(a) * k;
          g.setTransform(ca, sa, -sa, ca, ox + p.xs[0] * k, oy + p.ys[0] * k);
          g.drawImage(this.gate, -40, -40, 80, 80);
        }
        g.setTransform(k, 0, 0, k, ox, oy);
      }

      // shots in flight
      for (const s of game.shots) {
        const o = orbs[s.color];
        g.drawImage(o.base, s.x - R - 1, s.y - R - 1, D + 2, D + 2);
        g.drawImage(o.spec, s.x - R - 1, s.y - R - 1, D + 2, D + 2);
      }

      // aim guide
      const aimA = game.aimAngle;
      if (game.state === 'play' && !game.demo) {
        const ca = Math.cos(aimA), sa = Math.sin(aimA);
        const col = OT.COLORS[game.cur].base;
        if (game.effects.aim > 0) {
          const hit = game.aimHit();
          g.strokeStyle = 'rgba(255,80,80,0.7)'; g.lineWidth = 3; g.setLineDash([10, 8]);
          g.lineDashOffset = -game.time * 60;
          g.beginPath(); g.moveTo(CX + ca * 60, CY + sa * 60); g.lineTo(hit.x, hit.y); g.stroke();
          g.setLineDash([]);
        } else {
          for (let i = 0; i < 5; i++) {
            const d = 70 + i * 20 + ((game.time * 40) % 20);
            g.globalAlpha = 0.65 - i * 0.12;
            g.fillStyle = col;
            g.beginPath(); g.arc(CX + ca * d, CY + sa * d, 4 - i * 0.4, 0, Math.PI * 2); g.fill();
          }
          g.globalAlpha = 1;
        }
      }

      // frog idol
      const rec = game.recoil || 0;
      const fx = CX - Math.cos(aimA) * rec * 6, fy = CY - Math.sin(aimA) * rec * 6;
      const ca = Math.cos(aimA) * k, sa = Math.sin(aimA) * k;
      g.setTransform(ca, sa, -sa, ca, ox + fx * k, oy + fy * k);
      g.drawImage(this.frog, -70, -70, 140, 140);
      if (game.state === 'play' || game.demo) {
        // next orb in the back socket
        const no = orbs[game.next];
        const ns = 22;
        g.drawImage(no.base, -26 - ns / 2, -ns / 2, ns, ns);
        g.drawImage(no.spec, -26 - ns / 2, -ns / 2, ns, ns);
        // current orb in the mouth
        const co = orbs[game.cur];
        const sw = game.swapAnim ? 1 - game.swapAnim * 0.5 : 1;
        const cs = D * (1 - rec * 0.6) * sw;
        g.drawImage(co.base, OT.MOUTH - cs / 2, -cs / 2, cs, cs);
        g.drawImage(co.spec, OT.MOUTH - cs / 2, -cs / 2, cs, cs);
      }
      g.setTransform(k, 0, 0, k, ox, oy);

      // particles
      for (const p of game.particles) {
        const t = p.t / p.life;
        if (p.type === 0) {
          g.globalAlpha = 1 - t;
          g.fillStyle = p.color;
          g.beginPath(); g.arc(p.x, p.y, p.size * (1 - t * 0.6), 0, Math.PI * 2); g.fill();
        } else if (p.type === 1) {
          g.globalAlpha = (1 - t) * 0.8;
          g.fillStyle = p.color;
          g.beginPath(); g.arc(p.x, p.y, p.size * (0.6 + t), 0, Math.PI * 2); g.fill();
        } else {
          g.globalAlpha = 1 - t;
          g.strokeStyle = p.color; g.lineWidth = 6 * (1 - t) + 1;
          g.beginPath(); g.arc(p.x, p.y, p.size * (0.3 + t * 0.9), 0, Math.PI * 2); g.stroke();
        }
      }
      g.globalAlpha = 1;
      // floating texts
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const t of game.texts) {
        const u = t.t / t.life;
        const pop = u < 0.15 ? OT.easeOutBack(u / 0.15) : 1;
        g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
        g.font = '900 ' + Math.round(t.size * pop) + 'px "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
        g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.75)';
        g.strokeText(t.text, t.x, t.y);
        g.fillStyle = t.color; g.fillText(t.text, t.x, t.y);
      }
      g.globalAlpha = 1;

      // slow / reverse tint
      if (game.effects && (game.effects.slow > 0 || game.effects.reverse > 0)) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = game.effects.reverse > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(120,200,255,0.08)';
        g.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }
  OT.Renderer = Renderer;
})();
