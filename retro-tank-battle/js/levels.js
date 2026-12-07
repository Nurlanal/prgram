/*
 * Retro Tank Battle — səviyyələr.
 * Simvollar:  .  boş   #  kərpic   @  polad   ~  su   %  kol
 *             T/B/L/R  yarım kərpic (yuxarı/aşağı/sol/sağ yarı)
 * Baza (qartal) və onun ətrafındakı kərpic halqa avtomatik qurulur.
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C;

  const DEFAULT_SPAWNS = [{ c: 0, r: 0 }, { c: 6, r: 0 }, { c: 12, r: 0 }];
  const DEFAULT_BASE = { c: 6, r: 12 };

  const BUILTIN = [
    {
      name: 'KƏRPİC ŞƏHƏR',
      mix: [18, 2, 0, 0],
      tiles: [
        '.............',
        '.##..#.#..##.',
        '.##..#.#..##.',
        '.....#@#.....',
        '.###.....###.',
        '.....%.%.....',
        '##.#.%%%.#.##',
        '...#.....#...',
        '.#.#.###.#.#.',
        '.#.........#.',
        '.#..#...#..#.',
        '.............',
        '.............'
      ]
    },
    {
      name: 'ÇAY SAHİLİ',
      mix: [13, 5, 2, 0],
      tiles: [
        '.............',
        '.#.#.@.@.#.#.',
        '.#.#.....#.#.',
        '.#.#.###.#.#.',
        '.....#.#.....',
        '~~.~~...~~.~~',
        '..%%.....%%..',
        '#.%%.@.@.%%.#',
        '..#.#...#.#..',
        '.##.#.#.#.##.',
        '.....###.....',
        '.#.........#.',
        '.............'
      ]
    },
    {
      name: 'POLAD QALA',
      mix: [9, 5, 4, 2],
      tiles: [
        '.............',
        '..@..#.#..@..',
        '.###.#.#.###.',
        '.#.........#.',
        '.#.@@.#.@@.#.',
        '.............',
        '%%#.##@##.#%%',
        '%%#.......#%%',
        '...#.%%%.#...',
        '.@.#.%#%.#.@.',
        '.@.........@.',
        '...BB...BB...',
        '.............'
      ]
    },
    {
      name: 'SIX MEŞƏ',
      mix: [6, 6, 4, 4],
      tiles: [
        '.............',
        '.%%%.#.#.%%%.',
        '.%#%.#.#.%#%.',
        '.%%%.....%%%.',
        '...#.%%%.#...',
        '##.#.%@%.#.##',
        '%%...%%%...%%',
        '%%.@.....@.%%',
        '.#.#.###.#.#.',
        '.#.~~...~~.#.',
        '.#.........#.',
        '...%%...%%...',
        '.............'
      ]
    },
    {
      name: 'LABİRİNT',
      mix: [3, 5, 6, 6],
      tiles: [
        '.............',
        '.@##.###.##@.',
        '.#.........#.',
        '.#.#@#.#@#.#.',
        '...#.....#...',
        '@#.#.~~~.#.#@',
        '...#.....#...',
        '.###.#@#.###.',
        '.....#.#.....',
        '~~.#.....#.~~',
        '.%.#.@.@.#.%.',
        '.%.........%.',
        '.............'
      ]
    }
  ];

  function shuffle(arr, r) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  /** Səviyyə üçün 20 düşmənin növ ardıcıllığını qurur; çətin tanklar daha çox sona yaxın gəlir. */
  function buildQueue(mix, seed) {
    const r = RTB.rng(seed);
    const q = [];
    C.ENEMY_ORDER.forEach((t, i) => { for (let k = 0; k < mix[i]; k++) q.push(t); });
    while (q.length < C.ENEMIES_PER_LEVEL) q.push('basic');
    q.length = C.ENEMIES_PER_LEVEL;
    shuffle(q, r);
    // Yüngül sıralama: ilk 4 tankda zirehli az olsun
    const rank = { basic: 0, fast: 1, power: 2, armor: 3 };
    for (let i = 0; i < 4; i++) {
      let best = i;
      for (let j = i; j < q.length; j++) if (rank[q[j]] < rank[q[best]]) best = j;
      if (r() < 0.6) { const t = q[i]; q[i] = q[best]; q[best] = t; }
    }
    return q;
  }

  /** Səviyyəyə görə düşmən qarışığı (5-dən sonrakılar üçün). */
  function mixFor(n) {
    if (n <= BUILTIN.length) return BUILTIN[n - 1].mix;
    const k = n - BUILTIN.length;
    const armor = Math.min(12, 6 + Math.floor(k / 2));
    const power = Math.min(6, 5 + (k % 2));
    const fast = Math.min(6, 5 + Math.floor(k / 3));
    const basic = Math.max(0, 20 - armor - power - fast);
    return [basic, fast, power, armor];
  }

  /** Xəritədə yolun olub-olmadığını yoxlayır (kərpic dağıdıla bildiyi üçün keçilən sayılır). */
  function reachable(tiles, from, to) {
    const ok = (c, r) => c >= 0 && r >= 0 && c < 13 && r < 13 && '@~'.indexOf(tiles[r][c]) < 0;
    const seen = new Set([from.c + ',' + from.r]);
    const q = [from];
    while (q.length) {
      const p = q.shift();
      if (Math.abs(p.c - to.c) + Math.abs(p.r - to.r) <= 1) return true;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = p.c + dc, r = p.r + dr, k = c + ',' + r;
        if (!seen.has(k) && ok(c, r)) { seen.add(k); q.push({ c, r }); }
      }
    }
    return false;
  }

  /** 5-ci səviyyədən sonra simmetrik, getdikcə çətinləşən xəritələr yaradır. */
  function generate(n) {
    const r = RTB.rng(n * 7919 + 13);
    const k = n - BUILTIN.length;
    const density = Math.min(0.55, 0.3 + 0.025 * k);
    const steelW = Math.min(0.28, 0.12 + 0.015 * k);
    const g = [];
    for (let y = 0; y < 13; y++) g.push('.............'.split(''));
    for (let y = 1; y <= 11; y++) {
      for (let x = 0; x <= 6; x++) {
        if (r() > density) continue;
        const p = r();
        let t = '#';
        if (p < steelW) t = '@';
        else if (p < steelW + 0.1) t = '~';
        else if (p < steelW + 0.25) t = '%';
        g[y][x] = t; g[y][12 - x] = t;
        if (r() < 0.35 && y < 11) { g[y + 1][x] = t; g[y + 1][12 - x] = t; }
      }
    }
    // Qorunan sahələr: çıxış nöqtələri, baza ətrafı, oyunçuların doğulma yerləri
    const clear = (c, r2) => { if (c >= 0 && c < 13 && r2 >= 0 && r2 < 13) g[r2][c] = '.'; };
    for (const s of DEFAULT_SPAWNS) { clear(s.c, 0); clear(s.c, 1); }
    for (let c = 3; c <= 9; c++) { clear(c, 11); clear(c, 12); }
    let tiles = g.map(row => row.join(''));
    // Əlaqəlilik: yol yoxdursa maneələri kərpicə çevir
    let guard = 0;
    while (guard++ < 200) {
      const bad = DEFAULT_SPAWNS.find(s => !reachable(tiles, s, { c: 6, r: 10 }));
      if (!bad) break;
      const cand = [];
      tiles.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === '@' || ch === '~') cand.push({ x, y }); }));
      if (!cand.length) break;
      const p = cand[Math.floor(r() * cand.length)];
      g[p.y][p.x] = '#'; g[p.y][12 - p.x] = '#';
      tiles = g.map(row => row.join(''));
    }
    return { name: 'SƏVİYYƏ ' + n, tiles, generated: true };
  }

  /** n-ci səviyyənin tam məlumatı. */
  function get(n) {
    const src = n <= BUILTIN.length ? BUILTIN[n - 1] : generate(n);
    return {
      number: n,
      name: src.name,
      tiles: src.tiles.slice(),
      base: DEFAULT_BASE,
      spawns: DEFAULT_SPAWNS,
      queue: buildQueue(mixFor(n), n * 101),
      speedMul: 1 + Math.min(0.35, (n - 1) * 0.04),
      fireMul: 1 + Math.min(0.5, (n - 1) * 0.06),
      chase: Math.min(0.6, 0.2 + n * 0.04)
    };
  }

  /** Redaktorda yaradılmış səviyyəni oyuna hazırlayır. */
  function fromCustom(lv) {
    const d = RTB.clamp(lv.difficulty || 1, 1, 10);
    const base = get(d);
    return {
      number: d,
      name: lv.name || 'ÖZ SƏVİYYƏM',
      custom: true,
      customId: lv.id,
      tiles: lv.tiles.slice(),
      base: lv.base || DEFAULT_BASE,
      spawns: (lv.spawns && lv.spawns.length) ? lv.spawns : DEFAULT_SPAWNS,
      queue: base.queue,
      speedMul: base.speedMul, fireMul: base.fireMul, chase: base.chase
    };
  }

  // ---- Fərdi səviyyələrin saxlanması ----
  const Custom = {
    list() { return RTB.Store.get('custom_levels', []); },
    save(lv) {
      const all = Custom.list();
      if (!lv.id) lv.id = 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
      lv.updated = Date.now();
      const i = all.findIndex(x => x.id === lv.id);
      if (i >= 0) all[i] = lv; else all.push(lv);
      RTB.Store.set('custom_levels', all);
      return lv;
    },
    remove(id) { RTB.Store.set('custom_levels', Custom.list().filter(x => x.id !== id)); },
    find(id) { return Custom.list().find(x => x.id === id); }
  };

  RTB.Levels = { BUILTIN, DEFAULT_SPAWNS, DEFAULT_BASE, get, generate, fromCustom, reachable, Custom, count: BUILTIN.length };
})();
