/*
 * Retro Tank Battle — prosedur yolla yaradılan 8-bit piksel qrafika.
 * Heç bir xarici şəkil faylı yoxdur: bütün spritelar başlanğıcda offscreen canvas-lara çəkilir.
 */
(function () {
  'use strict';
  const RTB = window.RTB;

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return c;
  }
  function px(ctx, x, y, color) { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); }

  /** Simvollu piksel-art sətirlərini canvas-a çevirir. */
  function fromStrings(rows, pal) {
    const h = rows.length, w = rows[0].length;
    const c = mk(w, h), ctx = c.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (pal[ch]) px(ctx, x, y, pal[ch]);
    }
    return c;
  }

  /** 90°-lik dönmə (piksel-art üçün itkisiz). */
  function rotate(src, dir) {
    if (!dir) return src;
    const c = mk(src.width, src.height), ctx = c.getContext('2d');
    ctx.translate(src.width / 2, src.height / 2);
    ctx.rotate(dir * Math.PI / 2);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
  }

  // ------------------------------------------------------------------
  // Rəng palitraları (istinad şəklinə uyğun: qızılı oyunçu, gümüşü düşmən)
  // ------------------------------------------------------------------
  const SKINS = {
    p1:     { 1: '#8a6410', 2: '#d4a52a', 3: '#f8dc78', 4: '#4a3a10', 5: '#a88428', 6: '#1a1206' },
    p2:     { 1: '#167a4a', 2: '#34c27a', 3: '#a8f5c8', 4: '#0e3a24', 5: '#2a9a60', 6: '#03140b' },
    silver: { 1: '#6a6e76', 2: '#c4c8cc', 3: '#ffffff', 4: '#34363a', 5: '#9a9ea4', 6: '#101114' },
    red:    { 1: '#8a1414', 2: '#e04848', 3: '#ffb0b0', 4: '#401010', 5: '#b03a3a', 6: '#180404' },
    armor4: { 1: '#4a2a7a', 2: '#9a64e0', 3: '#e0c8ff', 4: '#24143a', 5: '#7a50b0', 6: '#0c0614' },
    armor3: { 1: '#8a5010', 2: '#e0922a', 3: '#ffd89a', 4: '#402408', 5: '#b07020', 6: '#140a02' },
    armor2: { 1: '#6a7010', 2: '#c8d040', 3: '#f4f8b0', 4: '#30340a', 5: '#a0a830', 6: '#101204' },
    frozen: { 1: '#2a5a8a', 2: '#7ab8f0', 3: '#e8f6ff', 4: '#14283a', 5: '#5a90c0', 6: '#04080c' }
  };

  // ------------------------------------------------------------------
  // Tank gövdəsi və qülləsi (yuxarı baxan), sonra 4 istiqamətə döndərilir
  // ------------------------------------------------------------------
  function tankBodyMap(type, frame) {
    const m = new Uint8Array(256);
    const set = (x, y, v) => { if (x >= 0 && x < 16 && y >= 0 && y < 16) m[y * 16 + x] = v; };
    const tw = type === 'fast' ? 3 : 4;
    const ty0 = type === 'armor' ? 0 : 1;
    // Tırtıllar (hərəkət zamanı 2 kadr animasiya)
    for (let y = ty0; y <= 15; y++) {
      for (let k = 0; k < tw; k++) {
        const link = ((y + frame * 2) % 4 === 0);
        let v = link ? 4 : 5;
        if (k === 0) v = link ? 6 : 4;
        set(k, y, v);
        set(15 - k, y, k === 0 ? v : (link ? 4 : 5));
      }
    }
    // Gövdə
    const x0 = tw, x1 = 15 - tw;
    let y0 = 3, y1 = 14;
    if (type === 'fast') { y0 = 4; y1 = 13; }
    if (type === 'armor') { y0 = 2; y1 = 15; }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let v = 2;
      if (x === x0 || y === y0) v = 3;
      if (x === x1 || y === y1) v = 1;
      set(x, y, v);
    }
    if (type === 'armor') { for (let x = x0 + 1; x < x1; x++) { set(x, y0 + 2, 1); set(x, y1 - 2, 1); } }
    if (type === 'fast') { for (let y = y0 + 1; y < y1; y++) set(8, y, 3); }
    if (type === 'player') { for (let x = x0 + 1; x < x1; x++) set(x, y1 - 1, 1); }
    if (type === 'power') { set(x0 + 1, y1 - 1, 1); set(x1 - 1, y1 - 1, 1); }
    return m;
  }

  function tankTurretMap(type) {
    const m = new Uint8Array(256);
    const set = (x, y, v) => { if (x >= 0 && x < 16 && y >= 0 && y < 16) m[y * 16 + x] = v; };
    let a = 5, b = 10, bt = 1;            // qüllə kvadratı [a..b], lülənin başlanğıcı bt
    if (type === 'fast') { a = 6; b = 9; bt = 2; }
    if (type === 'armor') { a = 4; b = 11; bt = 1; }
    if (type === 'basic') bt = 2;
    if (type === 'power') bt = 0;
    for (let y = a; y <= b; y++) for (let x = a; x <= b; x++) {
      if ((x === a || x === b) && (y === a || y === b)) continue; // yumru künclər
      let v = 2;
      if (x === a || y === a) v = 3;
      if (x === b || y === b) v = 1;
      set(x, y, v);
    }
    set(7, 7, 1); set(8, 7, 1); set(7, 8, 1); set(8, 8, 3); // lyuk
    for (let y = bt; y < a + 1; y++) { set(7, y, 3); set(8, y, 2); }
    if (type === 'power' || type === 'armor' || type === 'player') { set(6, bt, 1); set(9, bt, 1); set(7, bt, 2); set(8, bt, 1); }
    if (type === 'power') { set(6, bt + 1, 1); set(9, bt + 1, 1); }
    // Kontur (oxunaqlılıq üçün tünd kənar)
    const out = m.slice();
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (m[y * 16 + x]) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && m[ny * 16 + nx];
      });
      if (n) out[y * 16 + x] = 6;
    }
    return out;
  }

  function paintMap(map, pal) {
    const c = mk(16, 16), ctx = c.getContext('2d');
    for (let i = 0; i < 256; i++) if (map[i]) px(ctx, i % 16, (i / 16) | 0, pal[map[i]]);
    return c;
  }

  const cache = new Map();
  function tankBody(type, skin, dir, frame) {
    const key = 'b|' + type + skin + dir + frame;
    let s = cache.get(key);
    if (!s) { s = rotate(paintMap(tankBodyMap(type, frame), SKINS[skin]), dir); cache.set(key, s); }
    return s;
  }
  function tankTurret(type, skin) {
    const key = 't|' + type + skin;
    let s = cache.get(key);
    if (!s) { s = paintMap(tankTurretMap(type), SKINS[skin]); cache.set(key, s); }
    return s;
  }
  /** Tam tank (gövdə + qüllə) — ikonlar üçün. */
  function tankIcon(type, skin, dir) {
    const key = 'i|' + type + skin + (dir || 0);
    let s = cache.get(key);
    if (!s) {
      s = mk(16, 16);
      const ctx = s.getContext('2d');
      ctx.drawImage(tankBody(type, skin, dir || 0, 0), 0, 0);
      ctx.drawImage(rotate(tankTurret(type, skin), dir || 0), 0, 0);
      cache.set(key, s);
    }
    return s;
  }

  // ------------------------------------------------------------------
  // Xəritə teksturaları
  // ------------------------------------------------------------------
  function brickTexture(p) {
    const c = mk(16, 16), ctx = c.getContext('2d');
    const r = RTB.rng(p.seed || 7);
    const variants = [];
    for (let i = 0; i < 40; i++) variants.push(r() < 0.2);
    for (let y = 0; y < 16; y++) {
      const row = y >> 2, ry = y & 3;
      for (let x = 0; x < 16; x++) {
        const off = (row & 1) * 4;
        const bx = (x + off) & 7;
        const id = row * 3 + (((x + off) >> 3) % 3);
        let col;
        if (ry === 3 || bx === 7) col = p.mortar;
        else {
          col = variants[id] ? p.alt : p.main;
          if (ry === 0) col = variants[id] ? p.main : p.light;
          if (ry === 2 && bx > 0) col = p.dark;
        }
        px(ctx, x, y, col);
      }
    }
    return c;
  }

  function steelTexture() {
    const c = mk(8, 8), ctx = c.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const a = x & 3, b = y & 3;
      let col = '#a8acb2';
      if (a === 3 || b === 3) col = '#4a4c52';
      else if (a === 0 || b === 0) col = '#f2f4f6';
      else if (a === 2 && b === 2) col = '#6c7078';
      px(ctx, x, y, col);
    }
    return c;
  }

  function waterTexture(frame) {
    const c = mk(16, 16), ctx = c.getContext('2d');
    ctx.fillStyle = '#1a3c9c'; ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      for (let x = 0; x < 16; x++) {
        const w = Math.round(Math.sin((x + frame * 4 + y) * Math.PI / 4) * 1);
        px(ctx, x, (y + 1 + w + 16) % 16, '#4a7ae0');
        if ((x + frame * 3 + y) % 8 === 0) px(ctx, x, (y + w + 16) % 16, '#a8c8ff');
      }
    }
    return c;
  }

  function bushTexture() {
    const c = mk(16, 16), ctx = c.getContext('2d');
    const r = RTB.rng(31);
    const cols = ['#1d5a1d', '#2e8b2e', '#3fae3f', '#62d062'];
    for (let i = 0; i < 70; i++) {
      const x = (r() * 16) | 0, y = (r() * 16) | 0, s = 1 + ((r() * 3) | 0);
      ctx.fillStyle = cols[(r() * 3) | 0];
      for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
        if ((dx === 0 || dx === s - 1) && (dy === 0 || dy === s - 1) && s > 2) continue;
        ctx.fillRect((x + dx) % 16, (y + dy) % 16, 1, 1);
      }
      px(ctx, x, y, cols[3]);
    }
    // Kiçik boşluqlar (tankın kölgəsi bir az görünsün)
    for (let i = 0; i < 10; i++) ctx.clearRect((r() * 16) | 0, (r() * 16) | 0, 1, 1);
    return c;
  }

  /** Tünd daş döşəmə (Voronoi əsaslı, kəsintisiz təkrarlanan). */
  function floorTexture() {
    const S = 32, c = mk(S, S), ctx = c.getContext('2d');
    const r = RTB.rng(99);
    const pts = [];
    for (let i = 0; i < 9; i++) pts.push({ x: r() * S, y: r() * S, c: ['#2a2a2c', '#2e2e30', '#272729', '#313133'][(r() * 4) | 0] });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9, best = null;
      for (const p of pts) {
        let dx = Math.abs(x - p.x), dy = Math.abs(y - p.y);
        if (dx > S / 2) dx = S - dx;
        if (dy > S / 2) dy = S - dy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) { d2 = d1; d1 = d; best = p; } else if (d < d2) d2 = d;
      }
      px(ctx, x, y, d2 - d1 < 1.1 ? '#1c1c1e' : best.c);
    }
    return c;
  }

  // ------------------------------------------------------------------
  // Qartal (baza) və bonus ikonları
  // ------------------------------------------------------------------
  const EAGLE = [
    '................',
    'hh....hhhh....hh',
    'whh..hwwdwh..hhw',
    'wwwh.hwwwwh.hwww',
    'dwwwwhwwwwhwwwwd',
    '.dwwwwwwwwwwwwd.',
    '..dwwwhwwhwwwd..',
    '...dwwwhhwwwd...',
    '....dwwwwwwd....',
    '.....dwwwwd.....',
    '....hwwddwwh....',
    '...hwd.ww.dwh...',
    '..hwd..ww..dwh..',
    '......w..w......',
    '..kkkkkkkkkkkk..',
    '.kkkkkkkkkkkkkk.'
  ];

  const ICONS = {
    star: [
      '................', '.......yy.......', '.......yy.......', '......yyyy......',
      '......ywyy......', 'yyyyyyywyyyyyyyy', '.yyyyyyyyyyyyyy.', '..yyyyyyyyyyyy..',
      '...yyyyyyyyyy...', '....yyyyyyyy....', '....yyyyyyyy....', '...yyyyyyyyyy...',
      '...yyyy..yyyy...', '..yyy......yyy..', '..yy........yy..', '................'],
    grenade: [
      '................', '........kk......', '.......k..k.....', '......kkkk......',
      '.....gggggg.....', '....gwgdgdgd....', '...gwggggggdg...', '...gdgdgdgdgd...',
      '...gggggggggd...', '...gdgdgdgdgd...', '...gggggggggd...', '....gdgdgdgd....',
      '.....gggggd.....', '......dddd......', '................', '................'],
    clock: [
      '................', '.....kkkkkk.....', '....kwwwwwwk....', '...kwwwrwwwwk...',
      '..kwwwwrwwwwwk..', '..kwwwwrwwwwwk..', '..kwwwwrwwwwwk..', '..kwwwwrrrrwwk..',
      '..kwwwwwwwwwwk..', '..kwwwwwwwwwwk..', '...kwwwwwwwwk...', '....kwwwwwwk....',
      '.....kkkkkk.....', '....kk....kk....', '................', '................'],
    helmet: [
      '................', '................', '......bbbb......', '....bbhhbbbb....',
      '...bhhbbbbbbb...', '..bhbbbbbbbbbb..', '..bhbbbbbbbbbd..', '..bbbbbbbbbbbd..',
      '..bbbbbbbbbbbd..', '..dddddddddddd..', '.dddbbbbbbbbddd.', '.dd..........dd.',
      '................', '................', '................', '................'],
    shovel: [
      '................', '.......ww.......', '......wwww......', '......w..w......',
      '......wwww......', '.......ww.......', '.......ww.......', '.......ww.......',
      '......ssss......', '.....shssss.....', '.....shssss.....', '.....shssss.....',
      '.....ssssss.....', '......ssss......', '.......ss.......', '................']
  };
  const ICON_PAL = {
    y: '#ffd84a', w: '#ffffff', g: '#3ec05a', d: '#1d6a2a', k: '#2a2a2a', r: '#e03030',
    b: '#5ab4ff', h: '#e8f6ff', s: '#c8ccd2'
  };
  ICON_PAL.w = '#ffffff';

  function outline(src, color) {
    const c = mk(src.width + 2, src.height + 2), ctx = c.getContext('2d');
    ctx.fillStyle = color;
    const d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
    for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
      if (d[(y * src.width + x) * 4 + 3]) ctx.fillRect(x, y, 3, 3);
    }
    ctx.drawImage(src, 1, 1);
    return c;
  }

  // ------------------------------------------------------------------
  // Partlayış, doğulma ulduzu, qalxan
  // ------------------------------------------------------------------
  function explosionFrame(radius, seed) {
    const S = 32, c = mk(S, S), ctx = c.getContext('2d');
    const r = RTB.rng(seed);
    const cols = ['#ffffff', '#fff2a0', '#ffc840', '#ff8a20', '#e04010', '#7a1a30'];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - 15.5, dy = y - 15.5;
      const d = Math.sqrt(dx * dx + dy * dy) + (r() - 0.5) * radius * 0.6;
      if (d < radius) {
        const t = d / radius;
        px(ctx, x, y, cols[Math.min(5, (t * 6) | 0)]);
      } else if (d < radius + 3 && r() < 0.15) px(ctx, x, y, cols[4 + ((r() * 2) | 0)]);
    }
    return c;
  }

  function spawnFrame(size) {
    const c = mk(16, 16), ctx = c.getContext('2d');
    for (let i = -size; i <= size; i++) {
      const col = Math.abs(i) < 2 ? '#ffffff' : '#9ad8ff';
      px(ctx, 8 + i, 8, col); px(ctx, 8, 8 + i, col);
      if (Math.abs(i) <= size / 2) { px(ctx, 8 + i, 8 + i, '#5ab4ff'); px(ctx, 8 + i, 8 - i, '#5ab4ff'); }
    }
    return c;
  }

  function shieldFrame(f) {
    const c = mk(18, 18), ctx = c.getContext('2d');
    for (let i = 0; i < 18; i++) {
      if ((i + f * 2) % 4 < 2) {
        px(ctx, i, 0, '#ffffff'); px(ctx, 17 - i, 17, '#ffffff');
        px(ctx, 0, 17 - i, '#9ad8ff'); px(ctx, 17, i, '#9ad8ff');
      }
    }
    return c;
  }

  // ------------------------------------------------------------------
  // Piksel şrift ilə canvas mətni (keşlənmiş)
  // ------------------------------------------------------------------
  const textCache = new Map();
  const Text = {
    width(str) { return RTB.FONT.normalize(str).length * RTB.FONT.ADV - 1; },
    render(str, color, shadow) {
      const key = str + '|' + color + '|' + (shadow || '');
      let c = textCache.get(key);
      if (c) return c;
      const F = RTB.FONT, s = F.normalize(str), chars = Array.from(s);
      const so = shadow ? 1 : 0;
      c = mk(Math.max(1, chars.length * F.ADV + so), F.H + so);
      const ctx = c.getContext('2d');
      const draw = (ox, oy, col) => {
        ctx.fillStyle = col;
        chars.forEach((ch, i) => {
          const rows = F.rows(ch);
          for (let y = 0; y < F.H; y++) for (let x = 0; x < F.W; x++) {
            if (rows[y][x] === 'X') ctx.fillRect(ox + i * F.ADV + x, oy + y, 1, 1);
          }
        });
      };
      if (shadow) draw(1, 1, shadow);
      draw(0, 0, color);
      if (textCache.size > 600) textCache.clear();
      textCache.set(key, c);
      return c;
    },
    /** align: 'left' | 'center' | 'right'. y = vurğu sətrinin üstü (gövdə y+2-dən başlayır). */
    draw(ctx, str, x, y, color, opts) {
      opts = opts || {};
      const scale = opts.scale || 1;
      const c = this.render(str, color || '#fff', opts.shadow);
      let dx = x;
      if (opts.align === 'center') dx = x - (c.width * scale) / 2;
      else if (opts.align === 'right') dx = x - c.width * scale;
      ctx.drawImage(c, Math.round(dx), Math.round(y), c.width * scale, c.height * scale);
    }
  };
  RTB.Text = Text;

  // ------------------------------------------------------------------
  const S = RTB.Sprites = {
    mk, rotate, fromStrings, SKINS,
    tankBody, tankTurret, tankIcon,
    init() {
      S.brick = brickTexture({ main: '#c0601a', light: '#e08a3a', dark: '#8a3e10', alt: '#9a4a14', mortar: '#4a200a', seed: 7 });
      S.stone = brickTexture({ main: '#6a6a6e', light: '#8a8a8e', dark: '#505054', alt: '#5e5e62', mortar: '#3a3a3c', seed: 3 });
      S.steel = steelTexture();
      S.water = [waterTexture(0), waterTexture(1)];
      S.bush = bushTexture();
      S.floor = floorTexture();
      S.eagle = fromStrings(EAGLE, { h: '#ffd860', w: '#e0a020', d: '#8a5a10', k: '#6a6a6e' });
      S.eagleDead = fromStrings(EAGLE, { h: '#5a5a5a', w: '#3a3a3a', d: '#7a1a1a', k: '#4a4a4e' });
      S.icons = {};
      for (const k in ICONS) S.icons[k] = outline(fromStrings(ICONS[k], ICON_PAL), '#101010');
      S.icons.tank = outline(tankIcon('player', 'p1', 0), '#101010');
      S.explosion = [explosionFrame(4, 1), explosionFrame(7, 2), explosionFrame(10, 3), explosionFrame(14, 4), explosionFrame(16, 5)];
      S.spawn = [spawnFrame(2), spawnFrame(4), spawnFrame(6), spawnFrame(7)];
      S.shield = [shieldFrame(0), shieldFrame(1)];
      S.lifeIcon = tankIcon('player', 'p1', 0);
      S.life2Icon = tankIcon('player', 'p2', 0);
      S.enemyIcon = tankIcon('basic', 'silver', 0);
      S.flag = fromStrings([
        '.k..........', '.kRRRRRR....', '.kRRRRRRRR..', '.kRRRRRRRRRR', '.kRRRRRRR...',
        '.kRRRR......', '.k..........', '.k..........', '.k..........', '.k..........',
        'kkk.........', 'kkkk........'], { k: '#c8ccd2', R: '#e04040' });
    }
  };
})();
