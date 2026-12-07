/*
 * Retro Tank Battle — xəritə modeli.
 * 13x13 xana, hər xana 2x2 alt-xanaya (8x8 piksel) bölünür => 26x26 hüceyrə.
 * Kərpic güllə ilə hüceyrə-hüceyrə (hissə-hissə) dağılır.
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C;
  const EMPTY = 0, BRICK = 1, STEEL = 2, WATER = 3, BUSH = 4;
  const N = C.CELLS;

  class World {
    constructor(level) {
      this.cells = new Uint8Array(N * N);
      this.level = level;
      const fill = (cx, cy, t) => { if (cx >= 0 && cy >= 0 && cx < N && cy < N) this.cells[cy * N + cx] = t; };
      level.tiles.forEach((row, r) => {
        for (let c = 0; c < 13; c++) {
          const ch = row[c] || '.';
          const x = c * 2, y = r * 2;
          const all = (t) => { fill(x, y, t); fill(x + 1, y, t); fill(x, y + 1, t); fill(x + 1, y + 1, t); };
          switch (ch) {
            case '#': all(BRICK); break;
            case '@': all(STEEL); break;
            case '~': all(WATER); break;
            case '%': all(BUSH); break;
            case 'T': fill(x, y, BRICK); fill(x + 1, y, BRICK); break;
            case 'B': fill(x, y + 1, BRICK); fill(x + 1, y + 1, BRICK); break;
            case 'L': fill(x, y, BRICK); fill(x, y + 1, BRICK); break;
            case 'R': fill(x + 1, y, BRICK); fill(x + 1, y + 1, BRICK); break;
            default: break;
          }
        }
      });
      // Baza (qartal) 16x16
      const b = level.base;
      this.base = { x: b.c * 16, y: b.r * 16, w: 16, h: 16, alive: true };
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) fill(b.c * 2 + dx, b.r * 2 + dy, EMPTY);
      // Bazanın ətrafında kərpic halqa
      this.ring = [];
      for (let cy = b.r * 2 - 1; cy <= b.r * 2 + 2; cy++) {
        for (let cx = b.c * 2 - 1; cx <= b.c * 2 + 2; cx++) {
          if (cx < 0 || cy < 0 || cx >= N || cy >= N) continue;
          if (cx >= b.c * 2 && cx <= b.c * 2 + 1 && cy >= b.r * 2 && cy <= b.r * 2 + 1) continue;
          this.ring.push(cy * N + cx);
        }
      }
      // Düşmən çıxış nöqtələrini təmizlə
      this.spawns = level.spawns.map(s => ({ x: s.c * 16, y: s.r * 16 }));
      for (const s of level.spawns) this.clearTile(s.c, s.r);
      // Oyunçuların doğulma yerləri: bazanın sol və sağ tərəfində ən yaxın boş xana
      this.playerSpawns = [this.findFreeTile(b.c - 2, b.r, -1), this.findFreeTile(b.c + 2, b.r, 1)];
      for (const p of this.playerSpawns) this.clearTile(p.x / 16, p.y / 16);
      for (const i of this.ring) this.cells[i] = BRICK;
      this.shovelT = 0;
    }

    clearTile(c, r) {
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const cx = c * 2 + dx, cy = r * 2 + dy;
        if (cx >= 0 && cy >= 0 && cx < N && cy < N) this.cells[cy * N + cx] = EMPTY;
      }
    }

    /** Bazaya yaxın, bazanın özü və çıxış nöqtələri olmayan boş xana tapır. */
    findFreeTile(c0, r0, pref) {
      const b = this.level.base;
      const taken = (c, r) => (c === b.c && r === b.r) || this.level.spawns.some(s => s.c === c && s.r === r) ||
        Math.abs(c - b.c) <= 1 && Math.abs(r - b.r) <= 1;
      const good = (c, r) => c >= 0 && r >= 0 && c < 13 && r < 13 && !taken(c, r);
      for (let d = 0; d < 13; d++) {
        const opts = [];
        for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
          const c = c0 + dc, r = r0 + dr;
          if (good(c, r)) {
            const t = this.tileType(c, r);
            opts.push({ c, r, score: (t === EMPTY ? 0 : 5) + Math.abs(dr) * 2 + (dc * pref < 0 ? 1 : 0) });
          }
        }
        if (opts.length) { opts.sort((a, z) => a.score - z.score); return { x: opts[0].c * 16, y: opts[0].r * 16 }; }
      }
      return { x: 0, y: 12 * 16 };
    }

    tileType(c, r) { return this.cells[(r * 2) * N + c * 2]; }
    get(cx, cy) { return (cx < 0 || cy < 0 || cx >= N || cy >= N) ? -1 : this.cells[cy * N + cx]; }
    set(cx, cy, t) { if (cx >= 0 && cy >= 0 && cx < N && cy < N) this.cells[cy * N + cx] = t; }

    /** Tank üçün düzbucaqlı bölgə bağlıdırmı (kərpic, polad, su, sahə kənarı)? */
    blockedForTank(x, y, w, h) {
      if (x < 0 || y < 0 || x + w > C.FIELD || y + h > C.FIELD) return true;
      const x0 = Math.floor(x / 8), x1 = Math.floor((x + w - 0.001) / 8);
      const y0 = Math.floor(y / 8), y1 = Math.floor((y + h - 0.001) / 8);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const t = this.cells[cy * N + cx];
        if (t === BRICK || t === STEEL || t === WATER) return true;
      }
      return false;
    }

    /** Güllə üçün maneə yoxlaması. */
    bulletHits(x, y, w, h) {
      const x0 = Math.floor(x / 8), x1 = Math.floor((x + w - 0.001) / 8);
      const y0 = Math.floor(y / 8), y1 = Math.floor((y + h - 0.001) / 8);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const t = this.get(cx, cy);
        if (t === BRICK || t === STEEL) return true;
      }
      return false;
    }

    /**
     * Güllənin zərbəsi: güllənin hərəkət istiqamətinə perpendikulyar 8 piksellik zolaqda
     * ön sıradakı kərpic hüceyrələri dağıdılır. Qaytarır: {brick, steel} — nəyə dəydi.
     */
    impact(cx, cy, dir, power) {
      const res = { brick: false, steel: false };
      const cells = [];
      if (dir === 0 || dir === 2) {
        const fy = dir === 0 ? cy - 2 : cy + 2 - 0.001;
        const row = Math.floor(fy / 8);
        for (let x = Math.floor((cx - 4) / 8); x <= Math.floor((cx + 4 - 0.001) / 8); x++) cells.push([x, row]);
      } else {
        const fx = dir === 3 ? cx - 2 : cx + 2 - 0.001;
        const col = Math.floor(fx / 8);
        for (let y = Math.floor((cy - 4) / 8); y <= Math.floor((cy + 4 - 0.001) / 8); y++) cells.push([col, y]);
      }
      for (const [x, y] of cells) {
        const t = this.get(x, y);
        if (t === BRICK) { this.set(x, y, EMPTY); res.brick = true; }
        else if (t === STEEL) {
          res.steel = true;
          if (power >= 3) { this.set(x, y, EMPTY); res.brick = true; }
        }
      }
      return res;
    }

    /** Kürək bonusu: bazanın ətrafı müvəqqəti polad olur. */
    fortify(seconds) {
      this.shovelT = seconds;
      this.setRing(STEEL);
    }

    /** Halqanı verilən növə çevirir; içində tank olan hüceyrələrə toxunmur (tank ilişməsin). */
    setRing(t) {
      for (const i of this.ring) {
        if (this.occupied && this.occupied(i % N, Math.floor(i / N))) continue;
        this.cells[i] = t;
      }
    }

    update(dt) {
      if (this.shovelT > 0) {
        this.shovelT -= dt;
        if (this.shovelT <= 0) { this.setRing(BRICK); this.shovelT = 0; }
        else if (this.shovelT < 3) {
          // Son 3 saniyədə polad↔kərpic yanıb-sönür (xəbərdarlıq)
          const t = Math.floor(this.shovelT * 4) % 2 ? STEEL : BRICK;
          this.setRing(t);
        }
      }
    }
  }

  World.EMPTY = EMPTY; World.BRICK = BRICK; World.STEEL = STEEL; World.WATER = WATER; World.BUSH = BUSH;
  RTB.World = World;
})();
