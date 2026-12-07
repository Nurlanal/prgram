/*
 * Retro Tank Battle — ümumi sabitlər, parametrlər və yaddaş (localStorage) köməkçiləri.
 */
(function () {
  'use strict';
  const RTB = window.RTB = window.RTB || {};

  const C = {
    VERSION: '1.0.0',
    TILE: 16,          // bir xana (tile) = 16 məntiqi piksel
    CELL: 8,           // xananın 1/4 hissəsi (kərpic hissəsi) = 8 piksel
    GRID: 13,          // 13x13 xəritə
    CELLS: 26,         // 26x26 alt-xana
    FIELD: 208,        // oyun sahəsi 208x208 piksel
    FX: 8, FY: 8,      // sahənin canvas daxilində sürüşməsi (daş çərçivə üçün)
    W: 288, H: 224,    // məntiqi canvas ölçüsü
    PANEL_X: 224,      // sağ məlumat panelinin başlanğıcı
    STEP: 1 / 60,      // sabit fizika addımı
    DX: [0, 1, 0, -1], // istiqamətlər: 0 yuxarı, 1 sağ, 2 aşağı, 3 sol
    DY: [-1, 0, 1, 0],
    ENEMIES_PER_LEVEL: 20,
    BONUS_CARRIERS: [3, 10, 17],   // bu sıradakı düşmənlər yanıb-sönür və bonus daşıyır
    EXTRA_LIFE_EVERY: 20000,

    // Düşmən tank növləri
    ENEMY: {
      basic: { name: 'ADİ', speed: 30, bullet: 150, fire: [1.1, 2.4], hp: 1, points: 100 },
      fast:  { name: 'SÜRƏTLİ', speed: 60, bullet: 170, fire: [0.9, 2.0], hp: 1, points: 200 },
      power: { name: 'GÜCLÜ', speed: 36, bullet: 280, fire: [0.35, 0.9], hp: 1, points: 300 },
      armor: { name: 'ZİREHLİ', speed: 30, bullet: 190, fire: [0.8, 1.8], hp: 4, points: 400 }
    },
    ENEMY_ORDER: ['basic', 'fast', 'power', 'armor'],

    PLAYER: { speed: 50, bullet: [180, 270, 270, 280], maxBullets: [1, 1, 2, 2], shieldSpawn: 3, shieldHelmet: 10 },

    BONUS_TYPES: ['star', 'grenade', 'clock', 'helmet', 'shovel', 'tank'],
    BONUS_NAMES: { star: 'ULDUZ', grenade: 'QUMBARA', clock: 'SAAT', helmet: 'DƏBİLQƏ', shovel: 'KÜRƏK', tank: '+1 CAN' },
    BONUS_LIFETIME: 15,
    CLOCK_TIME: 10,
    SHOVEL_TIME: 18,

    DIFFICULTY: {
      easy:   { lives: 5, enemySpeed: 0.85, enemyFire: 0.75, label: 'ASAN' },
      normal: { lives: 3, enemySpeed: 1.0, enemyFire: 1.0, label: 'NORMAL' },
      hard:   { lives: 2, enemySpeed: 1.12, enemyFire: 1.3, label: 'ÇƏTİN' }
    }
  };
  RTB.C = C;

  /** localStorage üçün təhlükəsiz köməkçi (xəta olsa oyun dayanmasın). */
  RTB.Store = {
    get(key, def) {
      try {
        const v = localStorage.getItem('rtb_' + key);
        return v === null ? def : JSON.parse(v);
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem('rtb_' + key, JSON.stringify(val)); } catch (e) { console.warn('Yadda saxlama alınmadı', e); }
    },
    remove(key) { try { localStorage.removeItem('rtb_' + key); } catch (e) { /* yox */ } }
  };

  const DEFAULT_SETTINGS = { sound: true, volume: 0.7, difficulty: 'normal', touch: 'auto', touchSize: 'medium', showFps: false, mode: 1 };
  RTB.Settings = Object.assign({}, DEFAULT_SETTINGS, RTB.Store.get('settings', {}));
  RTB.saveSettings = function () { RTB.Store.set('settings', RTB.Settings); };

  /** Təkrarlana bilən təsadüfi ədəd generatoru (səviyyə generasiyası üçün). */
  RTB.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  RTB.rand = (a, b) => a + Math.random() * (b - a);
  RTB.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  RTB.overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
})();
