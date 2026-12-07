/* Orb Temple - shared helpers */
(function () {
  'use strict';
  const OT = (globalThis.OT = globalThis.OT || {});

  OT.W = 1280;            // virtual world width
  OT.H = 720;             // virtual world height
  OT.CX = 640;            // shooter position
  OT.CY = 360;
  OT.BALL_D = 34;         // ball diameter in world units
  OT.BALL_R = OT.BALL_D / 2;

  OT.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  OT.lerp = (a, b, t) => a + (b - a) * t;
  OT.easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  OT.easeOutBack = (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  // Deterministic PRNG (used for level/path/background generation)
  OT.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Ball colours: [base, light, dark]
  OT.COLORS = [
    { name: 'red', base: '#e8323c', light: '#ff9a8f', dark: '#7a0a14' },
    { name: 'yellow', base: '#ffcc22', light: '#fff4a8', dark: '#9a6a00' },
    { name: 'blue', base: '#2f78f0', light: '#9cc6ff', dark: '#0b2a78' },
    { name: 'green', base: '#33c44a', light: '#a8f5a0', dark: '#0c5a1c' },
    { name: 'purple', base: '#a448ee', light: '#ddb0ff', dark: '#46107a' },
    { name: 'orange', base: '#ff7d1a', light: '#ffc98a', dark: '#8a3200' },
    { name: 'cyan', base: '#22d6d6', light: '#b4ffff', dark: '#006a70' },
  ];

  OT.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const mm = (h ? String(m).padStart(2, '0') : String(m));
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  };
})();
