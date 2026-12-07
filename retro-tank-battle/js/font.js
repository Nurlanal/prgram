/*
 * Retro Tank Battle — piksel şrifti (bitmap font)
 * Hər simvol 5x7 piksel "gövdə" + yuxarıda vurğu sətri (Ö, Ü, İ, Ğ) + aşağıda
 * quyruq sətri (Ç, Ş) = cəmi 10 sətir. Eyni məlumat həm canvas-da mətn çəkmək,
 * həm də scripts/make-font.js ilə TTF şrift faylı yaratmaq üçün istifadə olunur.
 */
(function (root) {
  'use strict';
  const G = {};
  function g(ch, body, acc, desc) { G[ch] = { body: body, acc: acc || null, desc: desc || null }; }
  const E = '.....';

  // ---- Hərflər ----
  g('A', ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X']);
  g('B', ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.']);
  g('C', ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.']);
  g('D', ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.']);
  g('E', ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX']);
  g('F', ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....']);
  g('G', ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX']);
  g('H', ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X']);
  g('I', ['.XXX.', '..X..', '..X..', '..X..', '..X..', '..X..', '.XXX.']);
  g('J', ['..XXX', '...X.', '...X.', '...X.', '...X.', 'X..X.', '.XX..']);
  g('K', ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X']);
  g('L', ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX']);
  g('M', ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X']);
  g('N', ['X...X', 'X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X']);
  g('O', ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.']);
  g('P', ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....']);
  g('Q', ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X']);
  g('R', ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X']);
  g('S', ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.']);
  g('T', ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..']);
  g('U', ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.']);
  g('V', ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..']);
  g('W', ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'X.X.X', '.X.X.']);
  g('X', ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X']);
  g('Y', ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..']);
  g('Z', ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX']);
  // Azərbaycan hərfləri
  g('Ə', ['.XXX.', 'X...X', '....X', 'XXXXX', 'X...X', 'X...X', '.XXX.']);
  g('Ç', G.C.body, null, '..X..');
  g('Ş', G.S.body, null, '..X..');
  g('Ö', G.O.body, '.X.X.');
  g('Ü', G.U.body, '.X.X.');
  g('İ', G.I.body, '..X..');
  g('Ğ', G.G.body, '.XXX.');

  // ---- Rəqəmlər ----
  g('0', ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.']);
  g('1', ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.']);
  g('2', ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX']);
  g('3', ['XXXXX', '...X.', '..X..', '...X.', '....X', 'X...X', '.XXX.']);
  g('4', ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.']);
  g('5', ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.']);
  g('6', ['..XX.', '.X...', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.']);
  g('7', ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...']);
  g('8', ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.']);
  g('9', ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '...X.', '.XX..']);

  // ---- İşarələr ----
  g(' ', [E, E, E, E, E, E, E]);
  g('.', [E, E, E, E, E, E, '..X..']);
  g(',', [E, E, E, E, E, '..X..', '..X..'], null, '.X...');
  g(':', [E, '..X..', E, E, E, '..X..', E]);
  g(';', [E, '..X..', E, E, E, '..X..', '..X..'], null, '.X...');
  g('!', ['..X..', '..X..', '..X..', '..X..', '..X..', E, '..X..']);
  g('?', ['.XXX.', 'X...X', '....X', '...X.', '..X..', E, '..X..']);
  g('-', [E, E, E, '.XXX.', E, E, E]);
  g('+', [E, '..X..', '..X..', 'XXXXX', '..X..', '..X..', E]);
  g('/', ['....X', '...X.', '...X.', '..X..', '.X...', '.X...', 'X....']);
  g('(', ['...X.', '..X..', '.X...', '.X...', '.X...', '..X..', '...X.']);
  g(')', ['.X...', '..X..', '...X.', '...X.', '...X.', '..X..', '.X...']);
  g("'", ['..X..', '..X..', E, E, E, E, E]);
  g('"', ['.X.X.', '.X.X.', E, E, E, E, E]);
  g('%', ['XX..X', 'XX..X', '...X.', '..X..', '.X...', 'X..XX', 'X..XX']);
  g('*', [E, 'X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X', E]);
  g('=', [E, E, 'XXXXX', E, 'XXXXX', E, E]);
  g('<', ['...X.', '..X..', '.X...', 'X....', '.X...', '..X..', '...X.']);
  g('>', ['.X...', '..X..', '...X.', '....X', '...X.', '..X..', '.X...']);
  g('_', [E, E, E, E, E, E, 'XXXXX']);
  g('#', ['.X.X.', '.X.X.', 'XXXXX', '.X.X.', 'XXXXX', '.X.X.', '.X.X.']);
  g('×', [E, 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', E]);
  g('▶', ['X....', 'XX...', 'XXX..', 'XXXX.', 'XXX..', 'XX...', 'X....']);
  g('◀', ['....X', '...XX', '..XXX', '.XXXX', '..XXX', '...XX', '....X']);
  g('▲', [E, E, '..X..', '.XXX.', 'XXXXX', E, E]);
  g('▼', [E, E, 'XXXXX', '.XXX.', '..X..', E, E]);
  g('♥', [E, '.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..', E]);
  g('★', ['..X..', '..X..', 'XXXXX', '.XXX.', '.XXX.', '.X.X.', 'X...X']);
  g('♪', ['..XX.', '..X.X', '..X..', '..X..', '.XX..', 'XXX..', '.X...']);

  const LOWER = { 'i': 'İ', 'ı': 'I', 'ə': 'Ə', 'ç': 'Ç', 'ş': 'Ş', 'ö': 'Ö', 'ü': 'Ü', 'ğ': 'Ğ' };

  /** Mətni şriftin dəstəklədiyi böyük hərflərə çevirir (Azərbaycan qaydası ilə i→İ). */
  function normalize(str) {
    let out = '';
    for (const ch of String(str)) {
      let c = LOWER[ch] || ch.toUpperCase();
      if (!G[c]) c = '?';
      out += c;
    }
    return out;
  }

  /** Simvolun 10 sətirlik tam bitmapı. */
  function rows(ch) {
    const gl = G[ch] || G['?'];
    return [gl.acc || E, E].concat(gl.body, [gl.desc || E]);
  }

  const FONT = { W: 5, H: 10, ADV: 6, LINE: 12, glyphs: G, rows: rows, normalize: normalize, LOWER: LOWER };
  root.RTB = root.RTB || {};
  root.RTB.FONT = FONT;
  if (typeof module !== 'undefined' && module.exports) module.exports = FONT;
})(typeof window !== 'undefined' ? window : globalThis);
