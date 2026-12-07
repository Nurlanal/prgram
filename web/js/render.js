/* Orb Temple - procedural art: orb sprites, jade frog idol, temple backgrounds */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const { W, H, CX, CY, BALL_D: D } = OT;

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  OT.makeCanvas = canvas;

  // ------------------------------------------------------------------ orb sprites
  const ROLL_FRAMES = 16;
  OT.ROLL_FRAMES = ROLL_FRAMES;

  function glyph(g, kind, size) {
    g.beginPath();
    switch (kind) {
      case 0: g.arc(0, 0, size * 0.55, 0, Math.PI * 2); break;                 // ring
      case 1: for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; g.lineTo(Math.cos(a) * size * 0.7, Math.sin(a) * size * 0.7); } g.closePath(); break;
      case 2: g.rect(-size * 0.48, -size * 0.48, size * 0.96, size * 0.96); break;
      case 3: g.moveTo(0, -size * 0.72); g.lineTo(size * 0.55, 0); g.lineTo(0, size * 0.72); g.lineTo(-size * 0.55, 0); g.closePath(); break;
      case 4: for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? size * 0.32 : size * 0.72; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); break;
      case 5: g.moveTo(-size * 0.6, 0); g.lineTo(size * 0.6, 0); g.moveTo(0, -size * 0.6); g.lineTo(0, size * 0.6); break;
      case 6: for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62); } g.closePath(); break;
    }
  }

  /** px = pixel size of one ball diameter */
  OT.makeOrbSprites = function (px) {
    const r = px / 2;
    const out = [];
    OT.COLORS.forEach((col, ci) => {
      // static shaded sphere (lighting does not rotate)
      const base = canvas(px + 2, px + 2);
      let g = base.getContext('2d');
      g.translate(r + 1, r + 1);
      let grad = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
      grad.addColorStop(0, col.light);
      grad.addColorStop(0.45, col.base);
      grad.addColorStop(1, col.dark);
      g.fillStyle = grad;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      // rim light
      grad = g.createRadialGradient(r * 0.3, r * 0.35, r * 0.4, 0, 0, r);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.85, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(255,255,255,0.25)');
      g.fillStyle = grad; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();

      // specular highlight layer (drawn after the rolling glyph)
      const spec = canvas(px + 2, px + 2);
      g = spec.getContext('2d');
      g.translate(r + 1, r + 1);
      grad = g.createRadialGradient(-r * 0.38, -r * 0.42, 0, -r * 0.38, -r * 0.42, r * 0.5);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = Math.max(1, px * 0.03);
      g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, 0, Math.PI * 2); g.stroke();

      // rolling frames: engraved symbol travelling across the sphere (direction +x)
      const frames = [];
      for (let f = 0; f < ROLL_FRAMES; f++) {
        const c = canvas(px + 2, px + 2);
        g = c.getContext('2d');
        g.translate(r + 1, r + 1);
        g.save(); g.beginPath(); g.arc(0, 0, r * 0.98, 0, Math.PI * 2); g.clip();
        for (let k = 0; k < 2; k++) {
          const a = (f / ROLL_FRAMES) * Math.PI * 2 + k * Math.PI;
          const cz = Math.cos(a);
          if (cz <= 0.05) continue;
          const x = Math.sin(a) * r * 0.78;
          g.save();
          g.translate(x, 0);
          g.scale(Math.max(0.08, cz), 1);
          g.lineWidth = px * 0.075; g.lineJoin = 'round';
          g.strokeStyle = 'rgba(255,255,255,' + (0.55 * cz).toFixed(3) + ')';
          g.fillStyle = 'rgba(0,0,0,' + (0.22 * cz).toFixed(3) + ')';
          glyph(g, ci, r * 0.62);
          if (ci !== 5) g.fill();
          g.stroke();
          g.restore();
        }
        // equator band
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = px * 0.05;
        g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke();
        g.restore();
        frames.push(c);
      }
      out.push({ base, spec, frames });
    });
    return out;
  };

  // ------------------------------------------------------------------ power icons
  OT.makePowerIcons = function (px) {
    const icons = {};
    const mk = (draw) => { const c = canvas(px, px); const g = c.getContext('2d'); g.translate(px / 2, px / 2); g.scale(px / 100, px / 100); draw(g); return c; };
    const outline = (g) => { g.lineWidth = 7; g.strokeStyle = '#1a1206'; g.stroke(); };
    icons.bomb = mk((g) => {
      g.beginPath(); g.arc(0, 8, 30, 0, Math.PI * 2); g.fillStyle = '#222'; g.fill(); outline(g);
      g.beginPath(); g.moveTo(14, -16); g.quadraticCurveTo(28, -40, 40, -34); g.lineWidth = 7; g.strokeStyle = '#d9b26a'; g.stroke();
      g.beginPath(); g.arc(40, -36, 9, 0, Math.PI * 2); g.fillStyle = '#ffdf40'; g.fill();
      g.beginPath(); g.arc(-10, -2, 8, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
    });
    icons.slow = mk((g) => {
      g.beginPath(); g.moveTo(-28, -40); g.lineTo(28, -40); g.lineTo(4, 0); g.lineTo(28, 40); g.lineTo(-28, 40); g.lineTo(-4, 0); g.closePath();
      g.fillStyle = '#9fe7ff'; g.fill(); outline(g);
      g.beginPath(); g.moveTo(-16, 32); g.lineTo(16, 32); g.lineTo(0, 14); g.closePath(); g.fillStyle = '#e8c060'; g.fill();
    });
    icons.reverse = mk((g) => {
      g.lineWidth = 12; g.strokeStyle = '#fff';
      g.beginPath(); g.arc(0, 0, 28, Math.PI * 0.15, Math.PI * 1.45); g.stroke();
      g.beginPath(); g.moveTo(-44, -14); g.lineTo(-18, -38); g.lineTo(-6, -6); g.closePath(); g.fillStyle = '#fff'; g.fill();
      g.lineWidth = 5; g.strokeStyle = '#1a1206'; g.stroke();
    });
    icons.aim = mk((g) => {
      g.lineWidth = 9; g.strokeStyle = '#fff';
      g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-46, 0); g.lineTo(-14, 0); g.moveTo(14, 0); g.lineTo(46, 0); g.moveTo(0, -46); g.lineTo(0, -14); g.moveTo(0, 14); g.lineTo(0, 46); g.stroke();
      g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fillStyle = '#ff4040'; g.fill();
    });
    return icons;
  };

  // ------------------------------------------------------------------ jade frog idol (top-down, facing +x)
  OT.makeFrogSprite = function (px) {
    // world size 140x140 -> px
    const c = canvas(px, px);
    const g = c.getContext('2d');
    const k = px / 140;
    g.scale(k, k); g.translate(70, 70);

    const jade = (x, y, r) => {
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
      gr.addColorStop(0, '#9af0a8'); gr.addColorStop(0.5, '#2fa456'); gr.addColorStop(1, '#0d4d2a');
      return gr;
    };
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(4, 6, 58, 50, 0, 0, Math.PI * 2); g.fill();
    // legs
    const leg = (sx, sy, ang) => {
      g.save(); g.translate(sx, sy); g.rotate(ang);
      g.fillStyle = jade(0, 0, 26);
      g.beginPath(); g.ellipse(14, 0, 22, 11, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#0b3a1f'; g.lineWidth = 2.5; g.stroke();
      // toes
      for (let i = -1; i <= 1; i++) {
        g.beginPath(); g.arc(36, i * 8, 5.5, 0, Math.PI * 2); g.fillStyle = '#e2b84a'; g.fill(); g.strokeStyle = '#6b4a0c'; g.lineWidth = 1.5; g.stroke();
      }
      g.restore();
    };
    leg(-24, -30, -2.2); leg(-24, 30, 2.2); leg(18, -34, -1.1); leg(18, 34, 1.1);
    // body
    g.fillStyle = jade(-8, 0, 52);
    g.beginPath(); g.ellipse(-6, 0, 46, 40, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0b3a1f'; g.lineWidth = 3; g.stroke();
    // golden carved band on the back
    g.strokeStyle = '#e8c35a'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(-12, 0, 30, 26, 0, Math.PI * 0.55, Math.PI * 1.45); g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.6 + i * Math.PI * 0.8 / 6;
      g.beginPath(); g.arc(-12 + Math.cos(a) * 36, Math.sin(a) * 32, 2.6, 0, Math.PI * 2); g.fillStyle = '#f5d777'; g.fill();
    }
    // gem socket on back (next orb is drawn into it at runtime at (-26,0))
    g.beginPath(); g.arc(-26, 0, 13, 0, Math.PI * 2); g.fillStyle = '#3a2a0a'; g.fill();
    g.lineWidth = 4; g.strokeStyle = '#d9a93a'; g.stroke();
    // head
    g.fillStyle = jade(26, 0, 36);
    g.beginPath(); g.ellipse(26, 0, 30, 34, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0b3a1f'; g.lineWidth = 3; g.stroke();
    // eyes
    for (const sy of [-1, 1]) {
      g.beginPath(); g.arc(24, sy * 22, 11, 0, Math.PI * 2);
      const eg = g.createRadialGradient(21, sy * 22 - 3, 1, 24, sy * 22, 11);
      eg.addColorStop(0, '#fff6c0'); eg.addColorStop(0.6, '#f0b820'); eg.addColorStop(1, '#8a5a00');
      g.fillStyle = eg; g.fill(); g.strokeStyle = '#0b3a1f'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.ellipse(26, sy * 22, 3, 7, 0, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.arc(22, sy * 22 - 4, 2.5, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    }
    // mouth opening (current orb is drawn at (44,0))
    g.beginPath(); g.ellipse(44, 0, 15, 17, 0, 0, Math.PI * 2); g.fillStyle = '#5a1020'; g.fill();
    g.strokeStyle = '#e8c35a'; g.lineWidth = 3; g.stroke();
    return c;
  };

  // ------------------------------------------------------------------ backgrounds
  const THEMES = [
    { sky: ['#1c3a1e', '#0d1f10'], stone: [102, 104, 78], moss: 'rgba(70,140,50,', rim: '#8d8a68', groove: '#2a241a', accent: '#d9b04a', ray: 'rgba(255,240,170,', leaf: ['#2f8a34', '#46a83c', '#1f6a2a'] },
    { sky: ['#183732', '#0a1c1a'], stone: [70, 98, 92], moss: 'rgba(80,170,90,', rim: '#7aa098', groove: '#1a2624', accent: '#9fd8c0', ray: 'rgba(200,255,230,', leaf: ['#2a9a5a', '#3cc070', '#1a6a40'] },
    { sky: ['#4a3414', '#21160a'], stone: [168, 132, 78], moss: 'rgba(120,140,40,', rim: '#d0a860', groove: '#3a2810', accent: '#ffd25a', ray: 'rgba(255,220,130,', leaf: ['#5a8a2a', '#7aa834', '#3a6a1a'] },
    { sky: ['#1c2244', '#0a0d1e'], stone: [70, 76, 110], moss: 'rgba(80,110,170,', rim: '#9aa6d0', groove: '#151a30', accent: '#c8d4ff', ray: 'rgba(190,210,255,', leaf: ['#2a5a6a', '#3a7a8a', '#1a3a4a'] },
    { sky: ['#3a1410', '#140605'], stone: [72, 52, 48], moss: 'rgba(255,90,20,', rim: '#8a5a48', groove: '#1a0a06', accent: '#ff8a2a', ray: 'rgba(255,140,60,', leaf: ['#4a3a20', '#6a4a20', '#2a2010'] },
  ];
  OT.THEMES = THEMES;

  /**
   * Draws a full-screen background into a canvas of size cw x ch (device px).
   * view = {k, ox, oy}: world->device transform.
   */
  OT.makeBackground = function (cw, ch, view, theme, paths, seed) {
    const c = canvas(cw, ch);
    const g = c.getContext('2d');
    const T = THEMES[theme % THEMES.length];
    const r = OT.rng(seed || 1);
    // base gradient
    let gr = g.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);

    g.save();
    g.setTransform(view.k, 0, 0, view.k, view.ox, view.oy);
    // world-space extents visible on screen
    const x0 = -view.ox / view.k, y0 = -view.oy / view.k, x1 = (cw - view.ox) / view.k, y1 = (ch - view.oy) / view.k;

    // stone floor blocks
    const bh = 64;
    for (let y = Math.floor(y0 / bh) * bh; y < y1; y += bh) {
      const row = Math.round(y / bh);
      const bw = 96 + (row % 3) * 16;
      const off = (row % 2) * bw / 2;
      for (let x = Math.floor((x0 - off) / bw) * bw + off - bw; x < x1; x += bw) {
        const v = 0.78 + r() * 0.3;
        const [sr, sg, sb] = T.stone;
        g.fillStyle = 'rgb(' + (sr * v | 0) + ',' + (sg * v | 0) + ',' + (sb * v | 0) + ')';
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 2, y + 2, bw - 4, 4); g.fillRect(x + 2, y + 2, 4, bh - 4);
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 2, y + bh - 6, bw - 4, 4); g.fillRect(x + bw - 6, y + 2, 4, bh - 4);
        if (r() < 0.25) { // crack
          g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.beginPath();
          let cx = x + r() * bw, cy = y + 4; g.moveTo(cx, cy);
          for (let i = 0; i < 4; i++) { cx += (r() - 0.5) * 24; cy += r() * 16; g.lineTo(cx, cy); }
          g.stroke();
        }
        if (r() < 0.08) { // carved glyph
          g.save(); g.translate(x + bw / 2, y + bh / 2);
          g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 3;
          g.beginPath();
          for (let a = 0; a < Math.PI * 5; a += 0.2) { const rr = a * 2.2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          g.stroke(); g.restore();
        }
      }
    }
    // moss patches
    for (let i = 0; i < 40; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), rad = 30 + r() * 90;
      gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, T.moss + '0.35)'); gr.addColorStop(1, T.moss + '0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // central altar under the frog
    g.save(); g.translate(CX, CY);
    gr = g.createRadialGradient(0, 0, 20, 0, 0, 96);
    gr.addColorStop(0, 'rgba(0,0,0,0.0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.beginPath(); g.arc(0, 0, 92, 0, Math.PI * 2);
    g.fillStyle = 'rgb(' + T.stone.map((v) => (v * 1.1) | 0).join(',') + ')'; g.fill();
    g.fillStyle = gr; g.fill();
    g.lineWidth = 5; g.strokeStyle = T.accent; g.globalAlpha = 0.7; g.stroke(); g.globalAlpha = 1;
    g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.beginPath(); g.arc(0, 0, 76, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      g.beginPath(); g.moveTo(Math.cos(a) * 78, Math.sin(a) * 78); g.lineTo(Math.cos(a) * 90, Math.sin(a) * 90);
      g.strokeStyle = T.accent; g.lineWidth = 3; g.stroke();
    }
    g.restore();

    // tracks (grooves)
    const strokePath = (p) => {
      g.beginPath(); g.moveTo(p.xs[0], p.ys[0]);
      for (let s = 3; s <= p.len; s += 3) g.lineTo(p.xs[s], p.ys[s]);
      g.lineTo(p.xs[p.len], p.ys[p.len]);
    };
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const p of paths) {
      strokePath(p);
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = D + 18; g.stroke();
      g.strokeStyle = T.rim; g.lineWidth = D + 12; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = D + 6; g.stroke();
      g.strokeStyle = T.groove; g.lineWidth = D + 2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = D * 0.45; g.stroke();
    }
    // end pits (golden sun ring around a dark well)
    for (const p of paths) {
      const ex = p.xs[p.len], ey = p.ys[p.len];
      g.save(); g.translate(ex, ey);
      gr = g.createRadialGradient(0, 0, 4, 0, 0, 34);
      gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#120806'); gr.addColorStop(1, '#3a2410');
      g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
      g.lineWidth = 7; g.strokeStyle = T.accent; g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        g.beginPath(); g.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
        g.lineTo(Math.cos(a + 0.13) * 50, Math.sin(a + 0.13) * 50); g.lineTo(Math.cos(a + 0.26) * 38, Math.sin(a + 0.26) * 38);
        g.fillStyle = T.accent; g.fill();
      }
      g.restore();
    }

    // vines and leaves hanging from the top and climbing from the bottom
    const vine = (sx, sy, dir) => {
      g.strokeStyle = '#2a4a1a'; g.lineWidth = 4;
      let x = sx, y = sy;
      g.beginPath(); g.moveTo(x, y);
      const pts = [];
      const n = 6 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) {
        const nx = x + (r() - 0.5) * 60, ny = y + dir * (16 + r() * 18);
        g.quadraticCurveTo(x + (r() - 0.5) * 40, (y + ny) / 2, nx, ny);
        x = nx; y = ny; pts.push([x, y]);
      }
      g.stroke();
      for (const [lx, ly] of pts) leaf(lx, ly, r() * Math.PI * 2, 12 + r() * 10);
    };
    const leaf = (x, y, a, s) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = T.leaf[Math.floor(r() * 3)];
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.6, -s * 0.5, s * 1.6, 0); g.quadraticCurveTo(s * 0.6, s * 0.5, 0, 0); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 1.5, 0); g.stroke();
      g.restore();
    };
    for (let x = x0; x < x1; x += 70 + r() * 90) vine(x, y0 - 4, 1);
    for (let x = x0; x < x1; x += 120 + r() * 140) vine(x, y1 + 4, -1);
    // leafy clusters in the corners
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      for (let i = 0; i < 26; i++) leaf(cx + (r() - 0.5) * 140, cy + (r() - 0.5) * 140, r() * Math.PI * 2, 20 + r() * 22);
    }
    g.restore();

    // light rays
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = cw * (0.1 + r() * 0.8), w = cw * (0.04 + r() * 0.08);
      gr = g.createLinearGradient(x, 0, x - ch * 0.4, ch);
      gr.addColorStop(0, T.ray + '0.10)'); gr.addColorStop(1, T.ray + '0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - ch * 0.45, ch); g.lineTo(x - ch * 0.45, ch); g.closePath(); g.fill();
    }
    g.restore();
    // vignette
    gr = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    return c;
  };

  /** Stone gate drawn over the start of each track, facing along the tangent. */
  OT.makeGateSprite = function (px, theme) {
    const T = THEMES[theme % THEMES.length];
    const c = canvas(px, px);
    const g = c.getContext('2d');
    const k = px / 80; g.scale(k, k); g.translate(40, 40);
    // gate is oriented so the path leaves towards +x
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(-26, -34, 30, 70);
    const gr = g.createLinearGradient(-24, 0, 4, 0);
    gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0.0)');
    g.fillStyle = 'rgb(' + T.stone.map((v) => (v * 1.15) | 0).join(',') + ')';
    g.fillRect(-30, -36, 26, 72);
    g.fillStyle = gr; g.fillRect(-26, -22, 26, 44);
    g.strokeStyle = T.accent; g.lineWidth = 3; g.strokeRect(-30, -36, 26, 72);
    g.fillStyle = T.accent;
    for (const y of [-29, 29]) { g.beginPath(); g.arc(-17, y, 4, 0, Math.PI * 2); g.fill(); }
    return c;
  };
})();
