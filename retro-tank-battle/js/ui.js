/*
 * Retro Tank Battle — istifadəçi interfeysi: menyular, ekranlar, parametrlər, rekordlar,
 * fasilə, Game Over, sensor düymələr, ekran ölçüsünə uyğunlaşma və "Geri" düyməsi.
 */
(function () {
  'use strict';
  const RTB = window.RTB;
  const C = RTB.C;
  const $ = (id) => document.getElementById(id);

  const SET_LABELS = {
    sound: () => 'SƏS: ' + (RTB.Settings.sound ? 'AÇIQ' : 'BAĞLI'),
    volume: () => 'SƏS SƏVİYYƏSİ: ' + Math.round(RTB.Settings.volume * 100) + '%',
    difficulty: () => 'ÇƏTİNLİK: ' + C.DIFFICULTY[RTB.Settings.difficulty].label,
    touch: () => 'SENSOR DÜYMƏLƏR: ' + ({ auto: 'AVTO', on: 'AÇIQ', off: 'BAĞLI' })[RTB.Settings.touch],
    touchSize: () => 'DÜYMƏ ÖLÇÜSÜ: ' + ({ small: 'KİÇİK', medium: 'ORTA', large: 'BÖYÜK' })[RTB.Settings.touchSize],
    showFps: () => 'FPS GÖSTƏR: ' + (RTB.Settings.showFps ? 'BƏLİ' : 'XEYR'),
    fullscreen: () => 'TAM EKRAN: ' + (document.fullscreenElement ? 'AÇIQ' : 'BAĞLI')
  };
  const CYCLE = {
    difficulty: ['easy', 'normal', 'hard'],
    touch: ['auto', 'on', 'off'],
    touchSize: ['small', 'medium', 'large']
  };

  const UI = {
    current: 'menu',
    game: null,
    lastOpts: null,
    canvas: null, ctx: null, k: 1, scale: 1,

    init() {
      this.canvas = $('game');
      this.ctx = this.canvas.getContext('2d');
      $('ver').textContent = C.VERSION;

      document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]');
        if (b) { RTB.Audio.unlock(); RTB.Audio.play('click'); this.act(b.dataset.act); }
        const s = e.target.closest('[data-set]');
        if (s) { RTB.Audio.unlock(); this.changeSetting(s.dataset.set, 1); RTB.Audio.play('click'); }
      });
      document.addEventListener('pointerdown', () => RTB.Audio.unlock(), { passive: true });

      // Canvas-a toxunuş: "MENYU" düyməsi, nəticə ekranını keçmək
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.current !== 'game' || !this.game) return;
        const r = this.canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * C.W, y = (e.clientY - r.top) / r.height * C.H;
        const m = RTB.Render.MENU_BTN;
        if (x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) { this.pause(); return; }
        this.game.skip();
      });

      RTB.Input.bindTouch($('dpad'), $('tfire'), $('tpause'));
      RTB.Input.onAction((a) => this.onInput(a));

      $('dialog-yes').addEventListener('click', () => this.closeDialog(true));
      $('dialog-no').addEventListener('click', () => this.closeDialog(false));

      window.addEventListener('resize', () => this.layout());
      window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 200));
      document.addEventListener('fullscreenchange', () => { this.layout(); this.renderSettings(); });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { if (this.current === 'game') this.pause(); RTB.Audio.suspend(); }
        else RTB.Audio.resume();
      });

      RTB.Editor.init();
      this.applyTouchSize();
      this.show('menu');
    },

    // ------------------------------------------------------------------
    // Ekranlar
    // ------------------------------------------------------------------
    show(name) {
      this.current = name;
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      const inGame = name === 'game' || name === 'pause';
      $('stage').classList.toggle('hidden', !inGame);
      document.body.classList.toggle('ingame', inGame);
      RTB.Input.gameActive = name === 'game';
      $('touch').classList.toggle('hidden', !(name === 'game' && this.touchOn()));
      if (name !== 'game' && name !== 'pause') RTB.Audio.setEngine('off');
      if (name !== 'game') {
        const el = $('scr-' + name);
        if (el) el.classList.add('active');
      }
      if (name === 'menu' || name === 'levels') this.refreshMode();
      if (name === 'levels') this.renderLevels();
      if (name === 'records') this.renderRecords();
      if (name === 'settings') this.renderSettings();
      if (name === 'pause') $('pause-mute').textContent = SET_LABELS.sound();
      this.refreshMute();
      if (name === 'game') { if (document.activeElement) document.activeElement.blur(); }
      else this.focusFirst();
      this.layout();
    },

    container() {
      if (!$('dialog').classList.contains('hidden')) return $('dialog');
      if (this.current === 'editor') {
        if (!$('ed-list').classList.contains('hidden')) return $('ed-list');
        if (!$('ed-preview').classList.contains('hidden')) return $('ed-preview');
      }
      return $('scr-' + this.current);
    },

    focusables(root) {
      root = root || this.container();
      if (!root) return [];
      return Array.from(root.querySelectorAll('.btn, input')).filter(b => b.offsetParent !== null && !b.closest('.modal.hidden'));
    },

    focusFirst(root) {
      if (matchMedia('(pointer: coarse)').matches && !root) return; // telefonda fokus halqası lazımsızdır
      const f = this.focusables(root);
      const pick = f.find(b => b.tagName !== 'INPUT') || f[0];
      if (pick) pick.focus({ preventScroll: false });
    },

    act(a) {
      switch (a) {
        case 'start': this.startGame({ level: 1 }); break;
        case 'mode1': case 'mode2':
          RTB.Settings.mode = a === 'mode1' ? 1 : 2; RTB.saveSettings(); this.refreshMode(); break;
        case 'levels': case 'records': case 'settings': case 'about': case 'menu': case 'editor':
          this.show(a); break;
        case 'mute': RTB.Audio.toggle(); this.refreshMute(); $('pause-mute').textContent = SET_LABELS.sound(); break;
        case 'clear-records':
          this.confirm('BÜTÜN REKORDLAR SİLİNSİN?', () => { RTB.Store.set('records', []); this.renderRecords(); });
          break;
        case 'resume': this.resume(); break;
        case 'restart': if (this.game) { this.game.paused = false; this.game.restartLevel(); this.show('game'); } break;
        case 'quit': this.confirm('OYUN DAYANDIRILSIN VƏ MENYUYA QAYIDILSIN?', () => { this.game = null; this.show('menu'); }); break;
        case 'again': if (this.lastOpts) this.startGame(this.lastOpts); break;
      }
    },

    refreshMode() {
      document.querySelectorAll('[data-act="mode1"]').forEach(b => b.classList.toggle('on', RTB.Settings.mode === 1));
      document.querySelectorAll('[data-act="mode2"]').forEach(b => b.classList.toggle('on', RTB.Settings.mode === 2));
    },
    refreshMute() { $('mute-btn').textContent = '♪ ' + (RTB.Settings.sound ? 'SƏS AÇIQ' : 'SƏS BAĞLI'); },

    // ------------------------------------------------------------------
    // Oyun
    // ------------------------------------------------------------------
    startGame(opts) {
      this.lastOpts = opts;
      const players = RTB.Settings.mode;
      RTB.Input.setMode(players);
      RTB.Audio.unlock();
      this.game = new RTB.Game({ players, level: opts.level || 1, custom: opts.custom || null });
      this.game.onGameOver = (r) => this.gameEnded(r);
      this.game.onCustomWin = (r) => this.gameEnded(r);
      this.show('game');
      this.tryFullscreen();
    },

    pause() {
      if (this.current !== 'game' || !this.game || this.game.state === 'done') return;
      this.game.paused = true;
      RTB.Audio.setEngine('off');
      RTB.Audio.play('pause');
      this.show('pause');
    },

    resume() {
      if (!this.game) return;
      this.game.paused = false;
      this.show('game');
    },

    gameEnded(res) {
      const isRec = res.custom ? false : this.saveRecords(res);
      $('over-title').textContent = res.win ? 'QƏLƏBƏ!' : 'GAME OVER';
      $('over-title').classList.toggle('win', !!res.win);
      const lines = [];
      lines.push('<div>' + (res.custom ? 'ÖZ SƏVİYYƏ' : 'SƏVİYYƏ: <span class="hl">' + res.level + '</span>') + '</div>');
      res.players.forEach((p, i) => {
        lines.push('<div>' + (i ? 'II' : 'I') + ' OYUNÇU — XAL: <span class="hl">' + p.score + '</span> · MƏHV EDİLƏN DÜŞMƏN: <span class="hl">' + p.totalKills + '</span></div>');
      });
      const k = { basic: 0, fast: 0, power: 0, armor: 0 };
      res.players.forEach(p => { for (const t in k) k[t] += p.kills[t]; });
      lines.push('<div class="dim">' + C.ENEMY_ORDER.map(t => C.ENEMY[t].name + ': ' + k[t]).join(' · ') + '</div>');
      $('over-stats').innerHTML = lines.join('');
      $('over-record').classList.toggle('hidden', !isRec);
      $('over-editor').classList.toggle('hidden', !(this.lastOpts && this.lastOpts.fromEditor));
      this.game = null;
      this.show('over');
    },

    // ------------------------------------------------------------------
    // Rekordlar
    // ------------------------------------------------------------------
    saveRecords(res) {
      const recs = RTB.Store.get('records', []);
      let best = false;
      const top = recs.length ? recs[0].score : 0;
      res.players.forEach((p, i) => {
        if (p.score <= 0) return;
        recs.push({ score: p.score, level: res.level, kills: p.totalKills, mode: res.mode, player: i + 1, date: Date.now() });
        if (p.score > top) best = true;
      });
      recs.sort((a, b) => b.score - a.score);
      RTB.Store.set('records', recs.slice(0, 10));
      return best;
    },

    renderRecords() {
      const recs = RTB.Store.get('records', []);
      const t = $('records-table');
      let h = '<tr><th>#</th><th>XAL</th><th>SƏVİYYƏ</th><th>MƏHV</th><th>REJİM</th><th>TARİX</th></tr>';
      if (!recs.length) h += '<tr><td colspan="6" class="empty">HƏLƏ REKORD YOXDUR</td></tr>';
      recs.forEach((r, i) => {
        const d = new Date(r.date);
        const ds = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
        h += '<tr><td>' + (i + 1) + '</td><td>' + r.score + '</td><td>' + r.level + '</td><td>' + r.kills + '</td><td>' + (r.mode === 2 ? '2P-' + (r.player === 2 ? 'II' : 'I') : '1P') + '</td><td>' + ds + '</td></tr>';
      });
      t.innerHTML = h;
    },

    // ------------------------------------------------------------------
    // Səviyyə seçimi
    // ------------------------------------------------------------------
    renderLevels() {
      const grid = $('level-grid');
      grid.innerHTML = '';
      const max = Math.max(RTB.Levels.count, RTB.Store.get('max_level', 1));
      for (let n = 1; n <= max; n++) {
        const b = document.createElement('button');
        b.className = 'btn';
        b.textContent = n;
        b.title = n <= RTB.Levels.count ? RTB.Levels.BUILTIN[n - 1].name : 'SƏVİYYƏ ' + n;
        b.addEventListener('click', () => { RTB.Audio.play('click'); this.startGame({ level: n }); });
        grid.appendChild(b);
      }
      const cg = $('custom-grid');
      cg.innerHTML = '';
      const all = RTB.Levels.Custom.list();
      if (!all.length) cg.innerHTML = '<div class="empty">REDAKTORDA YARADILAN SƏVİYYƏLƏR BURADA GÖRÜNƏCƏK</div>';
      all.forEach(lv => {
        const it = document.createElement('div');
        it.className = 'item';
        it.innerHTML = '<span class="name"></span><span class="meta"></span><button class="btn small">OYNA</button>';
        it.querySelector('.name').textContent = lv.name;
        it.querySelector('.meta').textContent = 'ÇƏTİNLİK ' + (lv.difficulty || 1);
        it.querySelector('button').addEventListener('click', () => { RTB.Audio.play('click'); this.startGame({ custom: lv }); });
        cg.appendChild(it);
      });
    },

    // ------------------------------------------------------------------
    // Parametrlər
    // ------------------------------------------------------------------
    renderSettings() {
      document.querySelectorAll('[data-set]').forEach(b => { b.textContent = SET_LABELS[b.dataset.set](); });
    },

    changeSetting(key, dir) {
      const S = RTB.Settings;
      if (key === 'sound') { RTB.Audio.toggle(); }
      else if (key === 'volume') { S.volume = Math.round(((S.volume * 10 + dir + 11) % 11)) / 10; RTB.Audio.applyVolume(); RTB.Audio.play('bonus'); }
      else if (key === 'showFps') S.showFps = !S.showFps;
      else if (key === 'fullscreen') { this.toggleFullscreen(); }
      else if (CYCLE[key]) {
        const arr = CYCLE[key];
        S[key] = arr[(arr.indexOf(S[key]) + dir + arr.length) % arr.length];
      }
      RTB.saveSettings();
      this.applyTouchSize();
      this.renderSettings();
      this.refreshMute();
    },

    applyTouchSize() {
      document.documentElement.style.setProperty('--ctl', ({ small: 0.8, medium: 1, large: 1.2 })[RTB.Settings.touchSize] || 1);
    },

    touchOn() {
      const t = RTB.Settings.touch;
      if (t === 'on') return true;
      if (t === 'off') return false;
      return matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    },

    // ------------------------------------------------------------------
    // Dialoq
    // ------------------------------------------------------------------
    confirm(text, yes, no) {
      this.dlg = { yes, no };
      $('dialog-text').textContent = text;
      $('dialog-no').classList.remove('hidden');
      $('dialog-yes').textContent = 'BƏLİ';
      $('dialog').classList.remove('hidden');
      this.focusFirst($('dialog'));
    },
    alert(text) {
      this.dlg = {};
      $('dialog-text').textContent = text;
      $('dialog-no').classList.add('hidden');
      $('dialog-yes').textContent = 'OLDU';
      $('dialog').classList.remove('hidden');
      this.focusFirst($('dialog'));
    },
    closeDialog(ok) {
      $('dialog').classList.add('hidden');
      const d = this.dlg || {};
      this.dlg = null;
      RTB.Audio.play('click');
      if (ok && d.yes) d.yes(); else if (!ok && d.no) d.no();
      if (!$('dialog').classList.contains('hidden')) return;
      if (this.current !== 'game') this.focusFirst();
    },

    // ------------------------------------------------------------------
    // Geri düyməsi (Android Back, ESC, gamepad SELECT/B)
    // ------------------------------------------------------------------
    back() {
      if (!$('dialog').classList.contains('hidden')) { this.closeDialog(false); return; }
      switch (this.current) {
        case 'game': this.pause(); break;
        case 'pause': this.resume(); break;
        case 'editor': RTB.Editor.back(); break;
        case 'menu':
          if (RTB.native) this.confirm('OYUNDAN ÇIXILSIN?', () => RTB.exitApp());
          break;
        default: this.show('menu');
      }
    },

    onInput(a) {
      if (a === 'pause') { if (this.current === 'game') this.pause(); else if (this.current === 'pause') this.resume(); return; }
      if (a === 'back') { this.back(); return; }
      if (a === 'mute') { if (!(document.activeElement && document.activeElement.tagName === 'INPUT')) this.act('mute'); return; }
      if (this.current === 'game') return;
      const list = this.focusables();
      if (!list.length) return;
      const cur = list.indexOf(document.activeElement);
      if (a === 'confirm') { (cur >= 0 ? list[cur] : list[0]).click(); return; }
      if ((a === 'nav-left' || a === 'nav-right') && cur >= 0 && list[cur].dataset.set) {
        this.changeSetting(list[cur].dataset.set, a === 'nav-left' ? -1 : 1);
        return;
      }
      const step = (a === 'nav-up' || a === 'nav-left') ? -1 : 1;
      const next = cur < 0 ? 0 : (cur + step + list.length) % list.length;
      list[next].focus();
      RTB.Audio.play('tally');
    },

    // ------------------------------------------------------------------
    // Ekran ölçüsü və tam ekran
    // ------------------------------------------------------------------
    layout() {
      const vw = window.innerWidth, vh = window.innerHeight;
      let scale = Math.min(vw / C.W, vh / C.H);
      if (this.current === 'game' && this.touchOn()) {
        const ctl = ({ small: 0.8, medium: 1, large: 1.2 })[RTB.Settings.touchSize] || 1;
        const side = Math.max(120, vh * 0.42 * ctl) + vw * 0.04;
        const avail = vw - side * 2;
        scale = Math.min(scale, Math.max(avail / C.W, (vw * 0.5) / C.W));
      }
      const dpr = window.devicePixelRatio || 1;
      const k = Math.max(1, Math.min(4, Math.ceil(scale * dpr)));
      this.canvas.style.width = Math.floor(C.W * scale) + 'px';
      this.canvas.style.height = Math.floor(C.H * scale) + 'px';
      if (this.canvas.width !== C.W * k) { this.canvas.width = C.W * k; this.canvas.height = C.H * k; }
      this.k = k; this.scale = scale;
      this.ctx.setTransform(k, 0, 0, k, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    },

    tryFullscreen() {
      if (RTB.native || !this.touchOn()) return;
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        }).catch(() => {});
      }
    },

    toggleFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  RTB.UI = UI;
})();
