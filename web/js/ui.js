/* Orb Temple - menus, HUD, game flow and persistence of results */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const $ = (id) => document.getElementById(id);
  const t = (k) => OT.t(k);

  const UI = {
    screen: 'menu',
    returnTo: 'menu',
    game: null,       // the real game session (may be paused while in menus)
    demo: null,       // decorative attract-mode game behind the menus
    run: null,
    hudCache: {},
    tipQueue: [],

    init() {
      const host = {
        onWin: (r) => this.onWin(r),
        onGameOver: (r) => this.onGameOver(r),
        onLifeLost: (l) => this.onLifeLost(l),
        vibrate: (ms) => this.vibrate(ms),
      };
      this.game = new OT.Game(host);
      this.demo = new OT.Game({ onWin() {}, onGameOver() {}, onLifeLost() {}, vibrate() {} });
      this.startDemo();
      this.bind();
      this.applyLang();
      this.show('menu');
    },

    startDemo() {
      const lv = Math.floor(Math.random() * 50);
      this.demo.start({ mode: 'classic', levelIndex: lv, demo: true });
      this.demo.totalBalls = Infinity;
      for (const c of this.demo.chains) c.toSpawn = Infinity;
      this.demo.powerChance = 0;
    },

    /** The game shown on the canvas */
    activeGame() { return this.inGame() || this.screen === 'pause' || this.screen === 'result' || (this.screen === 'settings' && this.returnTo === 'pause') ? this.game : this.demo; },
    inGame() { return this.screen === 'game'; },

    // ------------------------------------------------------------------ binding
    bind() {
      const click = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); OT.Audio.unlock(); OT.Audio.sfx('button'); fn(e); });
      click('m-resume', () => this.resumeGame());
      click('m-play', () => this.startClassic(Math.min(OT.Save.data.unlocked, 50) - 1));
      click('m-levels', () => this.show('levels'));
      click('m-modes', () => this.show('modes'));
      click('m-settings', () => { this.returnTo = 'menu'; this.show('settings'); });
      click('m-stats', () => this.show('stats'));
      click('m-exit', () => this.confirm(t('exitConfirm'), () => this.exitApp()));
      document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); OT.Audio.sfx('button'); this.back(); }));
      document.querySelectorAll('.mode-card').forEach((b) => b.addEventListener('click', () => {
        OT.Audio.unlock(); OT.Audio.sfx('button');
        const m = b.dataset.mode;
        if (m === 'classic') this.show('levels'); else this.startMode(m);
      }));
      click('s-music', () => { const s = OT.Save.data.settings; s.music = !s.music; OT.Audio.setMusic(s.music); this.refreshSettings(); OT.Save.save(); });
      click('s-sfx', () => { const s = OT.Save.data.settings; s.sfx = !s.sfx; OT.Audio.setSfx(s.sfx); this.refreshSettings(); OT.Save.save(); });
      click('s-vib', () => { const s = OT.Save.data.settings; s.vib = !s.vib; this.refreshSettings(); OT.Save.save(); if (s.vib) this.vibrate(60); });
      click('s-reset', () => this.confirm(t('resetConfirm'), () => { OT.Save.reset(); this.toast(t('resetDone')); this.refreshSettings(); }));
      click('btn-pause', () => this.pause());
      $('btn-swap').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.game.swap(); });
      click('p-continue', () => this.resumeGame());
      click('p-restart', () => this.confirm(t('restartConfirm'), () => this.restartCurrent()));
      click('p-settings', () => { this.returnTo = 'pause'; this.show('settings'); });
      click('p-menu', () => this.show('menu'));
      click('r-next', () => this.next());
      click('r-retry', () => this.restartCurrent(true));
      click('r-menu', () => { this.game.state = 'idle'; this.run = null; this.show('menu'); });
      click('d-yes', () => { const f = this.dialogYes; this.closeDialog(); if (f) f(); });
      click('d-no', () => this.closeDialog());
    },

    // ------------------------------------------------------------------ screens
    show(name) {
      for (const s of ['menu', 'levels', 'modes', 'settings', 'stats', 'pause', 'result']) $('scr-' + s).classList.toggle('hidden', s !== name);
      $('hud').classList.toggle('hidden', !(name === 'game' || name === 'pause' || name === 'result'));
      this.screen = name;
      if (name === 'menu') {
        $('m-resume').classList.toggle('hidden', !this.canResume());
        OT.Audio.playMusic('menu');
      }
      if (name === 'levels') this.buildLevels();
      if (name === 'modes') this.refreshModes();
      if (name === 'settings') this.refreshSettings();
      if (name === 'stats') this.buildStats();
      if (name === 'game') OT.Audio.playMusic('game');
    },
    canResume() { return !!(this.run && this.game && this.game.state === 'play' && this.game.paused); },

    back() {
      if (!$('dialog').classList.contains('hidden')) { this.closeDialog(); return; }
      switch (this.screen) {
        case 'game': this.pause(); break;
        case 'pause': this.resumeGame(); break;
        case 'settings': this.show(this.returnTo === 'pause' ? 'pause' : 'menu'); break;
        case 'result': this.game.state = 'idle'; this.run = null; this.show('menu'); break;
        case 'menu': this.confirm(t('exitConfirm'), () => this.exitApp()); break;
        default: this.show('menu');
      }
    },

    applyLang() {
      document.documentElement.lang = OT.lang;
      document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
      this.hudCache = {};
      if (this.screen === 'settings') this.refreshSettings();
    },

    refreshSettings() {
      const s = OT.Save.data.settings;
      const set = (id, on) => { const b = $(id); b.classList.toggle('on', on); b.textContent = on ? t('on') : t('off'); };
      set('s-music', s.music); set('s-sfx', s.sfx); set('s-vib', s.vib);
      const box = $('s-langs');
      box.innerHTML = '';
      for (const [code, name] of OT.LANGS) {
        const b = document.createElement('button');
        b.textContent = name; b.className = code === OT.lang ? 'sel' : '';
        b.addEventListener('click', (e) => { e.stopPropagation(); OT.Audio.sfx('button'); OT.lang = code; s.lang = code; OT.Save.save(); this.applyLang(); this.refreshSettings(); });
        box.appendChild(b);
      }
    },

    buildLevels() {
      const grid = $('level-grid');
      grid.innerHTML = '';
      const d = OT.Save.data;
      $('lv-stars').textContent = OT.Save.totalStars();
      OT.LEVELS.forEach((L, i) => {
        const b = document.createElement('button');
        const locked = i + 1 > d.unlocked;
        b.className = 'lv t' + L.theme + (locked ? ' locked' : '');
        const st = d.stars[i];
        b.innerHTML = '<span>' + L.id + '</span>' + (locked ? '' : '<span class="st">' + '<i>' + '★'.repeat(st) + '</i>' + '★'.repeat(3 - st) + '</span>');
        b.title = t('themes')[L.theme];
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          OT.Audio.unlock();
          if (locked) { OT.Audio.sfx('tick'); this.toast(t('locked')); return; }
          OT.Audio.sfx('button');
          this.startClassic(i);
        });
        grid.appendChild(b);
      });
    },

    refreshModes() {
      const h = OT.Save.data.high;
      document.querySelectorAll('[data-best]').forEach((el) => { el.textContent = t('best') + ': ' + (h[el.dataset.best] || 0); });
    },

    buildStats() {
      const d = OT.Save.data, s = d.stats;
      const rows = [
        [t('gamesPlayed'), s.games], [t('wins'), s.wins], [t('totalScore'), s.totalScore], [t('ballsDestroyed'), s.destroyed],
        [t('shots'), s.shots], [t('accuracy'), s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '—'],
        [t('bestCombo'), 'x' + s.bestCombo], [t('bestStreak'), s.bestStreak],
        [t('levelsDone'), Math.min(50, d.unlocked - 1 + (d.stars[49] > 0 ? 1 : 0)) + ' / 50'], [t('totalStars'), OT.Save.totalStars() + ' / 150'],
        [t('playTime'), OT.fmtTime(s.playTime)], [t('bestSurvive'), OT.fmtTime(s.bestSurvive)],
        ['#' + t('highScores')],
        [t('classic'), d.high.classic], [t('arcade'), d.high.arcade], [t('time'), d.high.time], [t('endless'), d.high.endless],
      ];
      $('stats-table').innerHTML = rows.map((r) => r[0][0] === '#' ? '<tr class="h"><td colspan="2">' + r[0].slice(1) + '</td></tr>' : '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('');
    },

    confirm(text, yes) {
      $('d-text').textContent = text;
      this.dialogYes = yes;
      $('dialog').classList.remove('hidden');
    },
    closeDialog() { $('dialog').classList.add('hidden'); this.dialogYes = null; },
    toast(text) {
      const el = $('toast');
      el.textContent = text; el.classList.remove('hidden');
      clearTimeout(this.toastT);
      this.toastT = setTimeout(() => el.classList.add('hidden'), 1800);
    },
    banner(text, ms) {
      const el = $('banner');
      el.textContent = text; el.classList.remove('hidden');
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      clearTimeout(this.bannerT);
      this.bannerT = setTimeout(() => el.classList.add('hidden'), ms || 1500);
    },

    vibrate(ms) {
      if (!OT.Save.data.settings.vib) return;
      try {
        if (globalThis.AndroidApp && AndroidApp.vibrate) AndroidApp.vibrate(ms);
        else if (navigator.vibrate) navigator.vibrate(ms);
      } catch (e) { /* ignore */ }
    },
    exitApp() {
      OT.Save.save();
      if (globalThis.AndroidApp && AndroidApp.exitApp) AndroidApp.exitApp();
      else { try { window.close(); } catch (e) { /* ignore */ } this.toast('👋'); }
    },

    // ------------------------------------------------------------------ game flow
    countGame() { OT.Save.data.stats.games++; OT.Save.save(); },

    startClassic(i) {
      this.run = { mode: 'classic', levelIndex: i };
      this.game.lives = null;
      this.game.start({ mode: 'classic', levelIndex: i, lives: 3 });
      this.countGame();
      this.enterGame();
      this.banner(t('level') + ' ' + (i + 1), 1600);
      if (i === 0 && !OT.Save.data.tutorialDone) this.startTutorial();
    },
    startMode(m) {
      this.run = { mode: m, stage: 1 };
      this.game.lives = null;
      this.game.start({ mode: m, stage: 1 });
      this.countGame();
      this.enterGame();
      this.banner(m === 'arcade' ? t('stage') + ' 1' : t(m), 1600);
    },
    enterGame() {
      this.hudCache = {};
      if (!(this.run && this.run.mode === 'classic' && this.run.levelIndex === 0 && !OT.Save.data.tutorialDone)) { this.tipQueue = []; $('hud-tip').textContent = ''; }
      $('hud-time-box').classList.toggle('hidden', !(this.game.mode === 'time' || this.game.mode === 'endless'));
      $('hud-lives-box').classList.toggle('hidden', !(this.game.mode === 'classic' || this.game.mode === 'arcade'));
      this.show('game');
    },
    pause() {
      if (!this.inGame()) return;
      this.game.paused = true;
      this.show('pause');
    },
    resumeGame() {
      if (!this.run) { this.show('menu'); return; }
      this.game.paused = false;
      this.show('game');
    },
    restartCurrent(fromResult) {
      const r = this.run;
      if (!r) { this.show('menu'); return; }
      if (r.mode === 'classic') this.startClassic(r.levelIndex);
      else this.startMode(r.mode);
    },
    next() {
      const r = this.run, g = this.game;
      if (!r) return;
      if (r.mode === 'classic') {
        if (r.levelIndex >= 49) { this.show('menu'); return; }
        r.levelIndex++;
        g.start({ mode: 'classic', levelIndex: r.levelIndex, keepScore: true, lives: g.lives });
        this.enterGame();
        this.banner(t('level') + ' ' + (r.levelIndex + 1), 1600);
      } else if (r.mode === 'arcade') {
        r.stage++;
        g.start({ mode: 'arcade', stage: r.stage, keepScore: true, lives: g.lives });
        this.enterGame();
        this.banner(t('stage') + ' ' + r.stage, 1600);
      }
    },

    startTutorial() {
      this.tipQueue = [t('tut1'), t('tut2'), t('tut3')];
      this.tipT = 0;
      $('hud-tip').textContent = this.tipQueue.shift();
    },
    updateTutorial(dt) {
      const el = $('hud-tip');
      if (!el.textContent) return;
      this.tipT += dt;
      if (this.tipT > 4.5) {
        this.tipT = 0;
        const n = this.tipQueue.shift();
        el.textContent = n || '';
        if (!n) { OT.Save.data.tutorialDone = true; OT.Save.save(); }
      }
    },

    mergeStats(st) {
      const s = OT.Save.data.stats;
      s.shots += st.shots; s.hits += st.hits; s.destroyed += st.destroyed;
      s.bestCombo = Math.max(s.bestCombo, st.bestCombo);
      s.bestStreak = Math.max(s.bestStreak, st.bestStreak);
      st.shots = 0; st.hits = 0; st.destroyed = 0;
    },

    onWin(r) {
      const d = OT.Save.data, run = this.run, g = this.game;
      this.mergeStats(r.stats);
      d.stats.wins++;
      d.stats.totalScore += r.levelScore;
      let record = false;
      if (run.mode === 'classic') {
        const i = run.levelIndex;
        d.stars[i] = Math.max(d.stars[i], r.stars);
        if (r.levelScore > d.levelBest[i]) { d.levelBest[i] = r.levelScore; record = true; }
        d.unlocked = Math.min(50, Math.max(d.unlocked, i + 2));
        if (i === 49 && d.unlocked === 50) d.unlocked = 50;
        if (r.score > d.high.classic) d.high.classic = r.score;
      } else if (run.mode === 'arcade') {
        if (r.score > d.high.arcade) { d.high.arcade = r.score; record = true; }
      }
      OT.Save.save();
      const tg = g.starTargets();
      const lines = [
        t('score') + ': <b>' + r.levelScore + '</b>' + (r.bonus ? ' (' + t('timeBonus') + ' +' + r.bonus + ')' : ''),
        run.mode === 'classic' ? t('best') + ': <b>' + d.levelBest[run.levelIndex] + '</b> · ' + t('starsNeed') + ': ★★ ' + tg[0] + ' · ★★★ ' + tg[1] : t('score') + ' Σ: <b>' + r.score + '</b>',
      ];
      const last = run.mode === 'classic' && run.levelIndex >= 49;
      this.showResult(last ? t('allDone') : run.mode === 'arcade' ? t('stageClear') : t('levelComplete'), r.stars, lines, record, !last);
    },
    onLifeLost(lives) {
      const g = this.game, r = this.run;
      this.mergeStats(g.stats);
      this.banner(t('lifeLost') + ' ❤ ' + lives, 1700);
      setTimeout(() => {
        if (this.run !== r || g.state !== 'over') return;
        g.score -= g.levelScore;
        g.start(r.mode === 'classic' ? { mode: 'classic', levelIndex: r.levelIndex, keepScore: true, lives } : { mode: 'arcade', stage: r.stage, keepScore: true, lives });
        if (!this.inGame()) g.paused = true;
      }, 1800);
    },
    onGameOver(r) {
      const d = OT.Save.data, mode = this.run ? this.run.mode : r.mode;
      this.mergeStats(r.stats);
      d.stats.totalScore += r.levelScore;
      let record = false;
      if (r.score > (d.high[mode] || 0)) { d.high[mode] = r.score; record = r.score > 0; }
      if (mode === 'endless') d.stats.bestSurvive = Math.max(d.stats.bestSurvive, Math.floor(r.elapsed));
      OT.Save.save();
      const lines = [t('score') + ': <b>' + r.score + '</b>', t('best') + ': <b>' + d.high[mode] + '</b>'];
      if (mode === 'endless' || mode === 'time') lines.push(t('survived') + ': <b>' + OT.fmtTime(r.elapsed) + '</b>');
      setTimeout(() => this.showResult(r.reason === 'timeup' ? t('timeUp') : t('gameOver'), -1, lines, record, false), 600);
    },
    showResult(title, stars, lines, record, canNext) {
      $('r-title').textContent = title;
      const st = $('r-stars');
      st.classList.toggle('hidden', stars < 0);
      const spans = st.querySelectorAll('span');
      spans.forEach((s) => s.classList.remove('on'));
      for (let i = 0; i < Math.max(0, stars); i++) setTimeout(() => { spans[i].classList.add('on'); OT.Audio.sfx('star', i); }, 350 + i * 380);
      $('r-lines').innerHTML = lines.map((l) => '<div>' + l + '</div>').join('');
      $('r-record').classList.toggle('hidden', !record);
      $('r-next').classList.toggle('hidden', !canNext);
      this.show('result');
    },

    // ------------------------------------------------------------------ HUD
    setText(id, v) { if (this.hudCache[id] !== v) { this.hudCache[id] = v; $(id).textContent = v; } },
    updateHud(dt) {
      const g = this.game;
      if (!this.inGame() || !g.paths) return;
      this.setText('hud-score', String(g.score));
      this.setText('hud-lives', '❤'.repeat(Math.max(0, Math.min(g.lives, 9))));
      let title;
      if (g.mode === 'classic') title = t('level') + ' ' + g.level.id + ' · ' + t('themes')[g.level.theme];
      else if (g.mode === 'arcade') title = t('arcade') + ' · ' + t('stage') + ' ' + this.run.stage;
      else title = t(g.mode);
      this.setText('hud-title', title);
      let frac;
      if (g.mode === 'time') { frac = g.timeLeft / 120; this.setText('hud-time', '⏳ ' + OT.fmtTime(Math.ceil(g.timeLeft))); }
      else if (g.mode === 'endless') { frac = 1 - Math.min(1, g.danger || 0); this.setText('hud-time', '⏱ ' + OT.fmtTime(g.elapsed)); }
      else frac = g.remainingFraction();
      const w = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
      if (this.hudCache.bar !== w) { this.hudCache.bar = w; $('hud-bar').style.width = w; }
      const eff = g.effects || {};
      const ef = [['slow', '⏳'], ['reverse', '⟲'], ['aim', '◎']].filter(([k]) => eff[k] > 0).map(([k, ic]) => ic + ' ' + Math.ceil(eff[k])).join('|');
      if (this.hudCache.ef !== ef) { this.hudCache.ef = ef; $('hud-effects').innerHTML = ef ? ef.split('|').map((x) => '<div>' + x + '</div>').join('') : ''; }
      this.updateTutorial(dt);
    },
  };
  OT.UI = UI;
})();
