/* Orb Temple - persistent save data (Android SharedPreferences bridge, localStorage fallback) */
(function () {
  'use strict';
  const OT = globalThis.OT;
  const KEY = 'orbtemple.save.v1';

  function defaults() {
    return {
      v: 1,
      settings: { music: true, sfx: true, vib: true, lang: null },
      unlocked: 1,
      stars: new Array(50).fill(0),
      levelBest: new Array(50).fill(0),
      high: { classic: 0, arcade: 0, time: 0, endless: 0 },
      stats: {
        games: 0, wins: 0, totalScore: 0, destroyed: 0, shots: 0, hits: 0,
        bestCombo: 0, bestStreak: 0, playTime: 0, bestSurvive: 0,
      },
      tutorialDone: false,
    };
  }

  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (!(k in src)) continue;
      if (Array.isArray(base[k])) {
        if (Array.isArray(src[k])) for (let i = 0; i < base[k].length; i++) if (typeof src[k][i] === 'number') base[k][i] = src[k][i];
      } else if (base[k] && typeof base[k] === 'object') merge(base[k], src[k]);
      else if (typeof src[k] === typeof base[k] || base[k] === null) base[k] = src[k];
    }
    return base;
  }

  const bridge = () => (globalThis.AndroidApp && typeof AndroidApp.saveData === 'function') ? AndroidApp : null;

  const Save = {
    data: defaults(),
    load() {
      let raw = null;
      try {
        const b = bridge();
        raw = b ? b.loadData() : globalThis.localStorage && localStorage.getItem(KEY);
      } catch (e) { raw = null; }
      let parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = null; }
      this.data = merge(defaults(), parsed);
      return this.data;
    },
    save() {
      const json = JSON.stringify(this.data);
      try {
        const b = bridge();
        if (b) b.saveData(json); else if (globalThis.localStorage) localStorage.setItem(KEY, json);
      } catch (e) { /* storage full or unavailable: ignore */ }
    },
    reset() {
      const lang = this.data.settings.lang;
      const settings = Object.assign({}, this.data.settings, { lang });
      this.data = defaults();
      this.data.settings = settings;
      this.save();
    },
    totalStars() { return this.data.stars.reduce((a, b) => a + b, 0); },
  };
  OT.Save = Save;
})();
