/*
 * Retro Tank Battle — səviyyə redaktoru.
 * 13x13 xəritə, siçan və sensor ekranla çəkmə, baza və çıxış nöqtələri, localStorage-da saxlama.
 */
(function () {
  'use strict';
  const RTB = window.RTB;

  const Editor = {
    tool: '#',
    data: null,
    dirty: false,
    painting: false,
    el: {},

    init() {
      const $ = (id) => document.getElementById(id);
      this.el = { canvas: $('ed-canvas'), name: $('ed-name'), diff: $('ed-diff'), hint: $('ed-hint'), list: $('ed-list'), listItems: $('ed-list-items'), preview: $('ed-preview'), pcanvas: $('ed-preview-canvas'), tools: $('ed-tools') };
      this.ctx = this.el.canvas.getContext('2d');
      this.pctx = this.el.pcanvas.getContext('2d');
      this.newLevel(true);

      this.el.tools.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tool]');
        if (b) this.setTool(b.dataset.tool);
      });
      document.getElementById('scr-editor').addEventListener('click', (e) => {
        const b = e.target.closest('[data-ed]');
        if (b) { RTB.Audio.play('click'); this.action(b.dataset.ed, b); }
      });
      this.el.name.addEventListener('input', () => { this.data.name = this.el.name.value.toUpperCase(); this.dirty = true; });

      // Siçan və toxunuşla çəkmə (pointer events — hər ikisini dəstəkləyir)
      const cv = this.el.canvas;
      const at = (e) => {
        const r = cv.getBoundingClientRect();
        return { c: Math.floor((e.clientX - r.left) / r.width * 13), r: Math.floor((e.clientY - r.top) / r.height * 13) };
      };
      cv.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        RTB.Audio.unlock();
        this.painting = true;
        try { cv.setPointerCapture(e.pointerId); } catch (er) { /* yox */ }
        this.last = null;
        this.apply(at(e), true);
      });
      cv.addEventListener('pointermove', (e) => { if (this.painting) this.apply(at(e), false); });
      ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { this.painting = false; }));
    },

    newLevel(silent) {
      const tiles = [];
      for (let r = 0; r < 13; r++) tiles.push('.............'.split(''));
      this.data = { id: null, name: 'YENİ SƏVİYYƏ', tiles, base: { c: 6, r: 12 }, spawns: RTB.Levels.DEFAULT_SPAWNS.map(s => ({ c: s.c, r: s.r })), difficulty: 1 };
      this.dirty = false;
      this.sync();
      if (!silent) this.hint('YENİ XƏRİTƏ YARADILDI');
    },

    load(lv) {
      this.data = {
        id: lv.id, name: lv.name, difficulty: lv.difficulty || 1,
        tiles: lv.tiles.map(row => row.split('')),
        base: Object.assign({}, lv.base), spawns: lv.spawns.map(s => Object.assign({}, s))
      };
      this.dirty = false;
      this.sync();
      this.hint('"' + lv.name + '" REDAKTƏ OLUNUR');
    },

    sync() {
      this.el.name.value = this.data.name;
      this.el.diff.textContent = 'ÇƏTİNLİK: ' + this.data.difficulty;
      this.setTool(this.tool);
    },

    setTool(t) {
      this.tool = t;
      this.el.tools.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('sel', b.dataset.tool === t));
      const h = { base: 'BAZANI YERLƏŞDİRMƏK ÜÇÜN XANAYA TOXUN', spawn: 'ÇIXIŞ NÖQTƏSİ ƏLAVƏ ET / SİL (1-3)' }[t];
      this.hint(h || 'XANALARA TOXUN VƏ SÜRÜŞDÜR');
    },

    hint(t) { this.el.hint.textContent = t; },

    isSpawn(c, r) { return this.data.spawns.findIndex(s => s.c === c && s.r === r); },

    apply(p, first) {
      if (p.c < 0 || p.r < 0 || p.c > 12 || p.r > 12) return;
      if (this.last && this.last.c === p.c && this.last.r === p.r) return;
      this.last = p;
      const d = this.data;
      const isBase = d.base.c === p.c && d.base.r === p.r;
      if (this.tool === 'base') {
        if (!first || this.isSpawn(p.c, p.r) >= 0) return;
        d.base = { c: p.c, r: p.r };
        d.tiles[p.r][p.c] = '.';
      } else if (this.tool === 'spawn') {
        if (!first || isBase) return;
        const i = this.isSpawn(p.c, p.r);
        if (i >= 0) {
          if (d.spawns.length <= 1) { this.hint('ƏN AZI 1 ÇIXIŞ NÖQTƏSİ LAZIMDIR'); return; }
          d.spawns.splice(i, 1);
        } else {
          if (d.spawns.length >= 3) { this.hint('MAKSİMUM 3 ÇIXIŞ NÖQTƏSİ'); return; }
          d.spawns.push({ c: p.c, r: p.r });
          d.tiles[p.r][p.c] = '.';
        }
      } else {
        if (isBase || this.isSpawn(p.c, p.r) >= 0) return;
        d.tiles[p.r][p.c] = this.tool;
      }
      this.dirty = true;
      RTB.Audio.play('tally');
    },

    /** Redaktor məlumatını oyun səviyyəsi formatına çevirir. */
    toLevel() {
      const d = this.data;
      return { id: d.id, name: (d.name || 'ÖZ SƏVİYYƏM').trim().toUpperCase() || 'ÖZ SƏVİYYƏM', tiles: d.tiles.map(r => r.join('')), base: Object.assign({}, d.base), spawns: d.spawns.map(s => Object.assign({}, s)), difficulty: d.difficulty };
    },

    validate() {
      const lv = this.toLevel();
      if (!lv.spawns.length) return 'ƏN AZI 1 ÇIXIŞ NÖQTƏSİ SEÇİN';
      const bad = lv.spawns.some(s => !RTB.Levels.reachable(lv.tiles, s, lv.base));
      return bad ? 'WARN' : null;
    },

    action(a) {
      const UI = RTB.UI;
      switch (a) {
        case 'diff':
          this.data.difficulty = this.data.difficulty % 10 + 1;
          this.el.diff.textContent = 'ÇƏTİNLİK: ' + this.data.difficulty;
          this.dirty = true;
          break;
        case 'new':
          if (this.dirty) UI.confirm('YADDA SAXLANMAMIŞ DƏYİŞİKLİKLƏR SİLİNSİN?', () => this.newLevel());
          else this.newLevel();
          break;
        case 'save': {
          const v = this.validate();
          if (v && v !== 'WARN') { UI.alert(v); break; }
          const lv = RTB.Levels.Custom.save(this.toLevel());
          this.data.id = lv.id;
          this.dirty = false;
          this.hint('"' + lv.name + '" YADDA SAXLANDI');
          RTB.Audio.play('bonus');
          if (v === 'WARN') UI.alert('XƏBƏRDARLIQ: DÜŞMƏNLƏR BAZAYA ÇATA BİLMƏYƏ BİLƏR (POLAD/SU YOLU BAĞLAYIR). SƏVİYYƏ SAXLANDI.');
          break;
        }
        case 'play': {
          const v = this.validate();
          if (v && v !== 'WARN') { UI.alert(v); break; }
          this.el.preview.classList.add('hidden');
          UI.startGame({ custom: this.toLevel(), fromEditor: true });
          break;
        }
        case 'preview': this.openPreview(); break;
        case 'preview-close': this.el.preview.classList.add('hidden'); UI.focusFirst(); break;
        case 'list': this.openList(); break;
        case 'list-close': this.el.list.classList.add('hidden'); UI.focusFirst(); break;
        case 'back': this.back(); break;
      }
    },

    back() {
      if (!this.el.list.classList.contains('hidden')) { this.el.list.classList.add('hidden'); return; }
      if (!this.el.preview.classList.contains('hidden')) { this.el.preview.classList.add('hidden'); return; }
      if (this.dirty) RTB.UI.confirm('YADDA SAXLANMAMIŞ DƏYİŞİKLİKLƏR VAR. ÇIXILSIN?', () => { this.dirty = false; RTB.UI.show('menu'); });
      else RTB.UI.show('menu');
    },

    openPreview() {
      document.getElementById('ed-preview-title').textContent = 'ÖNİZLƏMƏ: ' + this.toLevel().name;
      this.el.preview.classList.remove('hidden');
      RTB.UI.focusFirst(this.el.preview);
    },

    openList() {
      const box = this.el.listItems;
      box.innerHTML = '';
      const all = RTB.Levels.Custom.list();
      if (!all.length) box.innerHTML = '<div class="empty">HƏLƏ SAXLANILAN SƏVİYYƏ YOXDUR</div>';
      all.forEach(lv => {
        const it = document.createElement('div');
        it.className = 'item';
        const date = new Date(lv.updated || Date.now());
        it.innerHTML = '<span class="name"></span><span class="meta"></span>' +
          '<button class="btn small" data-a="play">OYNA</button><button class="btn small" data-a="edit">REDAKTƏ</button><button class="btn small danger" data-a="del">SİL</button>';
        it.querySelector('.name').textContent = lv.name;
        it.querySelector('.meta').textContent = 'Ç' + (lv.difficulty || 1) + ' · ' + date.toLocaleDateString('az');
        it.addEventListener('click', (e) => {
          const b = e.target.closest('[data-a]');
          if (!b) return;
          RTB.Audio.play('click');
          if (b.dataset.a === 'play') { this.el.list.classList.add('hidden'); RTB.UI.startGame({ custom: lv, fromEditor: true }); }
          if (b.dataset.a === 'edit') { this.load(lv); this.el.list.classList.add('hidden'); RTB.UI.focusFirst(); }
          if (b.dataset.a === 'del') RTB.UI.confirm('"' + lv.name + '" SİLİNSİN?', () => { RTB.Levels.Custom.remove(lv.id); if (this.data.id === lv.id) this.data.id = null; this.openList(); });
        });
        box.appendChild(it);
      });
      this.el.list.classList.remove('hidden');
      RTB.UI.focusFirst(this.el.list);
    },

    /** Hər kadrda redaktor canvas-ını çəkir. */
    render(time) {
      const lv = Object.assign(this.toLevel(), { queue: [] });
      let world;
      try { world = new RTB.World(lv); } catch (e) { console.error(e); return; }
      const k = this.scaleFor(this.el.canvas);
      const ctx = this.ctx;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.imageSmoothingEnabled = false;
      RTB.Render.drawPreview(ctx, world, time, { tanks: false });
      // şəbəkə xətləri
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 1; i < 13; i++) { ctx.fillRect(i * 16, 0, 0.5, 208); ctx.fillRect(0, i * 16, 208, 0.5); }
      // çıxış nöqtələri
      this.data.spawns.forEach((s, i) => {
        const f = Math.floor(time * 8 + i) % 4;
        ctx.drawImage(RTB.Sprites.spawn[f], s.c * 16, s.r * 16);
        RTB.Text.draw(ctx, String(i + 1), s.c * 16 + 1, s.r * 16 - 1, '#9ad8ff', { shadow: '#000' });
      });
      // oyunçuların doğulma yerləri
      world.playerSpawns.forEach((p, i) => {
        ctx.globalAlpha = 0.6;
        ctx.drawImage(RTB.Sprites.tankIcon('player', i ? 'p2' : 'p1', 0), p.x, p.y);
        ctx.globalAlpha = 1;
      });
      if (!this.el.preview.classList.contains('hidden')) {
        const pk = this.scaleFor(this.el.pcanvas);
        this.pctx.setTransform(pk, 0, 0, pk, 0, 0);
        this.pctx.imageSmoothingEnabled = false;
        RTB.Render.drawPreview(this.pctx, world, time, { tanks: true });
      }
    },

    /** Canvas-ın daxili ölçüsünü ekrandakı ölçüyə uyğunlaşdırır (kəskin piksellər). */
    scaleFor(cv) {
      const r = cv.getBoundingClientRect();
      const k = Math.max(1, Math.min(4, Math.round((r.width || 208) * (window.devicePixelRatio || 1) / 208)));
      if (cv.width !== 208 * k) { cv.width = 208 * k; cv.height = 208 * k; }
      return k;
    }
  };

  RTB.Editor = Editor;
})();
