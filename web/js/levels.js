/* Orb Temple - 50 level definitions with progressive difficulty */
(function () {
  'use strict';
  const OT = globalThis.OT;

  // Family rotation so consecutive levels feel different.
  const ORDER = ['spiral', 'rows', 'square', 'cols', 'flower', 'spiral', 'twinCols', 'square', 'rows', 'twinSpiral'];

  const LEVELS = [];
  for (let i = 0; i < 50; i++) {
    const lv = i + 1;
    const family = ORDER[i % ORDER.length];
    LEVELS.push({
      id: lv,
      family,
      seed: 1000 + lv * 7919,
      theme: Math.floor(i / 10) % 5,
      colors: lv <= 5 ? 4 : lv <= 15 ? 5 : lv <= 35 ? 6 : 7,
      count: Math.round((38 + lv * 1.5) * (family.startsWith('twin') ? 0.8 : 1)), // balls in the chain
      speed: (20 + lv * 0.5) * (family.startsWith('twin') ? 0.62 : 1), // world units per second
      cluster: Math.max(0.22, 0.5 - lv * 0.0055),  // chance a ball repeats previous colour
      power: lv < 3 ? 0 : 0.035 + Math.min(0.03, lv * 0.0006),
      rush: family.startsWith('twin') ? 0.2 : 0.3,
    });
  }
  OT.LEVELS = LEVELS;

  const cache = {};
  OT.getTrack = function (family, seed) {
    const key = family + ':' + seed;
    if (!cache[key]) cache[key] = OT.buildTrack(family, seed);
    return cache[key];
  };
  OT.levelTrack = function (idx) {
    const L = LEVELS[idx];
    return OT.getTrack(L.family, L.seed);
  };
})();
